import './env';
import { randomBytes, randomUUID } from 'node:crypto';
import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';
import express, { type ErrorRequestHandler, type RequestHandler } from 'express';
import session from 'express-session';
import { createServer as createViteServer } from 'vite';
import { z } from 'zod';
import { formatAmount } from '../shared/contracts';
import { insightResponse } from '../shared/planning';
import { categories, categoryNames, type Category } from '../shared/categories';
import { activityQuery, analyticsQuery } from '../shared/ledger';
import { saveCategoryEdit } from './category-edits';
import { hideHomeBalances, planningView, suggestOffer, updatePlan, updateSchema } from './planning';
import { products } from '../shared/products';
import { latestNorthwindCall, mintWidgetToken, secondStackWidget } from './secondstack';
import { resetCustomer } from './reset';
import { customers, demoDate, monthLabel, type CustomerId } from './demo';
import { getAccount, getActivity, getAnalytics, getHomeLedger, getTransaction } from './spending';
import agentTasks from './agent-tasks.json' with { type: 'json' };

declare module 'express-session' {
  interface SessionData {
    customerId: CustomerId;
    version: string;
  }
}

const port = Number(process.env.PORT ?? 8765);
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('PORT must be between 1 and 65535.');

const app = express();
const httpServer = createServer(app);
const cookieName = 'nour_session';

const loginSchema = z.strictObject({ email: z.string().trim().toLowerCase().max(254).pipe(z.email()) });
const customerIds = Object.keys(customers) as CustomerId[];

const demoSession = session({
  name: cookieName,
  secret: randomBytes(32).toString('hex'),
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: 'strict', maxAge: 4 * 60 * 60 * 1000 },
});

const requestContext: RequestHandler = (_req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
};

const requireCustomer: RequestHandler = (req, res, next) => {
  if (!req.session.customerId) {
    res.status(401).json({ error: 'Sign in with a demo email to continue.' });
    return;
  }
  next();
};

app.disable('x-powered-by');
app.use('/api', requestContext, express.json({ limit: '8kb' }), demoSession);
app.use('/api', (req, res, next) => {
  // This marker binds a browser view to the session that loaded it. The cookie still authenticates the request.
  const viewVersion = req.get('x-nour-session-version');
  if (viewVersion && viewVersion !== req.session.version) {
    res.status(req.session.customerId ? 409 : 401).json({
      code: 'SESSION_CHANGED', error: 'Your demo session changed. Reloading your account.',
    });
    return;
  }
  next();
});

app.post('/api/session', (req, res, next) => {
  const input = loginSchema.safeParse(req.body);
  if (!input.success) {
    res.status(400).json({ error: 'Enter a valid email address.' });
    return;
  }

  const customerId = customerIds.find((id) => customers[id].email === input.data.email);
  if (!customerId) {
    res.status(400).json({ error: 'Use one of the two demo email addresses below.' });
    return;
  }

  req.session.regenerate((error) => {
    if (error) return next(error);
    req.session.customerId = customerId;
    req.session.version = randomUUID();
    req.session.save((saveError) => {
      if (saveError) return next(saveError);
      res.sendStatus(204);
    });
  });
});

app.delete('/api/session', (req, res, next) => {
  req.session.destroy((error) => {
    if (error) return next(error);
    res.clearCookie(cookieName, { httpOnly: true, sameSite: 'strict' }).sendStatus(204);
  });
});

app.get('/api/spending/summary', requireCustomer, (req, res) => {
  if (Object.keys(req.query).length > 0) {
    res.status(400).json({ error: 'The session determines which spending summary is available.' });
    return;
  }
  const customerId = req.session.customerId!;
  const { firstName, initials } = customers[customerId];
  res.json({ sessionVersion: req.session.version, customer: { firstName, initials, name: firstName + (customerId === 'oleg' ? ' Mikhov' : ' Volynets'), contact: firstName[0] + '•••@t1a.com' },
    demoDate, secondStackWidget: secondStackWidget?.widget ?? null,
    hideHomeBalances: hideHomeBalances(customerId), ...getHomeLedger(customerId) });
});

app.post('/api/secondstack/client-token', requireCustomer, async (req, res) => {
  if (!secondStackWidget) { res.status(404).json({ error: 'The SecondStack widget is disabled.' }); return; }
  if (req.get('origin') !== 'http://127.0.0.1:8765' || req.get('x-nour-session-version') !== req.session.version) {
    res.status(403).json({ error: 'Open NOUR at http://127.0.0.1:8765/ to use the Northwind demo.' });
    return;
  }
  if (!secondStackWidget.tokenUrl) {
    res.status(503).json({ error: 'The SecondStack client-token URL has not been configured.' });
    return;
  }
  try {
    res.json(await mintWidgetToken(secondStackWidget, req.session.customerId!));
  } catch {
    res.status(502).json({ error: 'Couldn’t get a SecondStack client token. Please try again.' });
  }
});

app.get('/api/secondstack/northwind-call', requireCustomer, async (req, res) => {
  if (!secondStackWidget) { res.status(404).json({ error: 'The SecondStack widget is disabled.' }); return; }
  try {
    res.json(await latestNorthwindCall(secondStackWidget.widget.applicationId, req.session.customerId!));
  } catch {
    res.status(502).json({ error: 'Northwind diagnostics are temporarily unavailable.' });
  }
});

app.get('/api/spending/analytics', requireCustomer, (req, res) => {
  const input = analyticsQuery.safeParse(req.query);
  if (!input.success) {
    res.status(400).json({ error: 'Choose a valid spending period.' });
    return;
  }
  const { period, start, end } = input.data;
  res.json(getAnalytics(req.session.customerId!, period, start && end ? { start, end } : undefined));
});

app.get('/api/accounts/:accountId', requireCustomer, (req, res) => {
  const details = getAccount(req.session.customerId!, req.params.accountId);
  if (!details) { res.status(404).json({ error: 'Account not found.' }); return; }
  res.json(details);
});

app.get('/api/activity', requireCustomer, (req, res) => {
  const input = activityQuery.safeParse(req.query);
  if (!input.success) {
    res.status(400).json({ error: 'Check the date range, amount range, and other filters.' });
    return;
  }
  res.json(getActivity(req.session.customerId!, input.data));
});

app.get('/api/activity/:transactionId', requireCustomer, (req, res) => {
  const details = getTransaction(req.session.customerId!, req.params.transactionId);
  if (!details) { res.status(404).json({ error: 'Transaction not found.' }); return; }
  res.json(details);
});

const categoryEdit = z.strictObject({ category: z.enum(categoryNames), subcategory: z.string() })
  .refine(({ category, subcategory }) => categories[category as Category].includes(subcategory));

app.route('/api/activity/:transactionId/category').all(requireCustomer).all((req, res, next) => {
  const details = getTransaction(req.session.customerId!, req.params.transactionId);
  if (!details) { res.status(404).json({ error: 'Transaction not found.' }); return; }
  if (details.transaction.originalCategory === null) {
    res.status(400).json({ error: 'Choose a purchase or refund to edit its spending category.' });
    return;
  }
  next();
}).patch((req, res) => {
  const input = categoryEdit.safeParse(req.body);
  if (!input.success) {
    res.status(400).json({ error: 'Choose a valid category and subcategory.' });
    return;
  }
  saveCategoryEdit(req.session.customerId!, req.params.transactionId, input.data);
  res.sendStatus(204);
}).delete((req, res) => {
  saveCategoryEdit(req.session.customerId!, req.params.transactionId, null);
  res.sendStatus(204);
});

app.get('/api/plan', requireCustomer, (req, res) => {
  const { insights, ...plan } = planningView(req.session.customerId!);
  res.json(plan);
});

app.patch('/api/plan', requireCustomer, (req, res) => {
  const input = updateSchema.safeParse(req.body);
  if (!input.success) {
    res.status(400).json({ error: 'Check the amounts, category and target date.' });
    return;
  }
  const error = updatePlan.immediate(req.session.customerId!, req.session.version!, input.data);
  if (error) { res.status(409).json({ error }); return; }
  res.sendStatus(204);
});

const adviceRequest = z.strictObject({ budgetId: z.uuid() });
app.post('/api/demo/reset', requireCustomer, (req, res) => {
  const input = z.strictObject({ confirm: z.literal(true) }).safeParse(req.body);
  if (!input.success) { res.status(400).json({ error: 'Confirm the reset first.' }); return; }
  resetCustomer.immediate(req.session.customerId!);
  res.sendStatus(204);
});

app.get('/api/assistant/insights', requireCustomer, (req, res) => {
  const result = insightResponse.parse({ requestId: randomUUID(), insights: planningView(req.session.customerId!).insights });
  res.set('X-Request-Id', result.requestId).json(result);
});

app.post('/api/assistant/budget', requireCustomer, (req, res) => {
  const input = adviceRequest.safeParse(req.body);
  if (!input.success) { res.status(400).json({ error: 'Choose a saved budget.' }); return; }
  const budget = planningView(req.session.customerId!).budgets.find(item => item.id === input.data.budgetId);
  if (!budget) { res.status(404).json({ error: 'Budget unavailable.' }); return; }
  const suggestion = budget.average && budget.average > 0
    ? 'Based on completed months, try a limit of AED ' + formatAmount(budget.average) + '.'
    : 'There isn’t enough spending history to suggest a limit.';
  const guidance = budget.remaining < 0 ? 'Review the largest purchases before adjusting your limit.'
    : 'You have AED ' + formatAmount(budget.remaining) + ' left this month.';
  const requestId = randomUUID();
  res.set('X-Request-Id', requestId).json({ requestId, message: suggestion + ' ' + guidance });
});
app.post('/api/assistant/recommendations', requireCustomer, (req, res) => {
  const requestId = randomUUID();
  const product = suggestOffer.immediate(req.session.customerId!, req.session.version!);
  res.set('X-Request-Id', requestId).json({ requestId, product });
});

const planDate = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Dubai' });

// Question wording lives in agent-tasks.json. The code below only supplies the {placeholder} values.
function fillDraft(kind: 'budget' | 'goal' | 'account' | 'transaction' | 'category' | 'insight' | 'product', values: Record<string, string>) {
  return agentTasks[kind].draft.replace(/\{(\w+)\}/g, (placeholder, key: string) => values[key] ?? placeholder);
}

function planDraft(kind: 'budget' | 'goal', values: Record<string, string>, summary: string) {
  return `${fillDraft(kind, values)}\n\nNOUR demo figures: ${summary}\n\n${agentTasks[kind].instruction}`;
}

function planChatDraft(owner: CustomerId, query: { budgetId: string } | { goalId: string }) {
  const plan = planningView(owner);
  const aed = (amount: number) => 'AED ' + formatAmount(amount);
  if ('budgetId' in query) {
    const budget = plan.budgets.find(item => item.id === query.budgetId);
    if (!budget) return;
    const progress = budget.remaining < 0 ? `You’re ${aed(-budget.remaining)} over the limit.`
      : `You have ${aed(budget.remaining)} left.`;
    const forecast = budget.forecast === null ? 'A month-end estimate is unavailable.'
      : 'Estimated month-end spending is ' + aed(budget.forecast) + '.';
    const month = monthLabel(plan.range.start);
    const category = budget.category ?? 'overall spending';
    const summary = `${budget.category ?? 'Overall spending'} budget: ${aed(budget.actual)} spent through ${Number(plan.range.end.slice(8))} ${month} against a limit of ${aed(budget.limit)}. ${progress} ${forecast}`;
    return planDraft('budget', { month, category }, summary);
  }
  const goal = plan.goals.find(item => item.id === query.goalId);
  if (!goal) return;
  const remaining = goal.target - goal.saved;
  const progress = `${goal.name}: ${aed(goal.saved)} saved of ${aed(goal.target)} in this simulated goal.`;
  const fields = { name: goal.name, date: planDate.format(new Date(goal.date)) };
  if (remaining === 0) return planDraft('goal', fields, `${progress} You’ve reached the target.`);
  const required = goal.required === null ? 'A monthly contribution estimate is unavailable.'
    : `Estimated contribution: ${aed(goal.required)} per month through ${monthLabel(goal.date)}.`;
  const feasibility = goal.feasible === null ? '' : goal.feasible ? ' That’s within your historical monthly surplus.'
    : ' That’s above your historical monthly surplus.';
  return planDraft('goal', fields, `${progress} ${aed(remaining)} to go. ${required}${feasibility}`);
}

const draftQuery = z.union([
  z.strictObject({ budgetId: z.uuid() }),
  z.strictObject({ goalId: z.uuid() }),
  z.strictObject({ accountId: z.string().min(1).max(120) }),
  z.strictObject({ transactionId: z.string().min(1).max(120) }),
  z.strictObject({ category: z.enum(categoryNames), start: z.iso.date().optional(), end: z.iso.date().optional() }),
  z.strictObject({ insightId: z.string().min(1).max(150) }),
  z.strictObject({ productId: z.string().min(1).max(60) }),
]);

const draftDate = (value: string) => planDate.format(new Date(value));

// The agent looks up balances and transactions itself. Plans, insights and products exist only in NOUR, so their details go in the message.
function chatDraft(owner: CustomerId, query: z.infer<typeof draftQuery>) {
  if ('budgetId' in query || 'goalId' in query) return planChatDraft(owner, query);
  if ('accountId' in query) {
    const account = getAccount(owner, query.accountId)?.account;
    return account && fillDraft('account', { account: account.name.toLowerCase(), lastFour: account.lastFour });
  }
  if ('transactionId' in query) {
    const row = getTransaction(owner, query.transactionId)?.transaction;
    return row && fillDraft('transaction', { merchant: row.merchantName, amount: `${row.currency} ${formatAmount(row.amountMinor)}`,
      date: draftDate(row.postingDate ?? row.transactionDate.slice(0, 10)) });
  }
  if ('category' in query) {
    const { category, start, end } = query;
    const period = start && end ? ` from ${draftDate(start)} to ${draftDate(end)}` : start ? ` since ${draftDate(start)}`
      : end ? ` up to ${draftDate(end)}` : '';
    return fillDraft('category', { category, period });
  }
  if ('insightId' in query) {
    const insight = planningView(owner).insights.find(item => item.id === query.insightId);
    const amount = insight?.evidence ? `AED ${formatAmount(insight.evidence.amountMinor)}. ` : '';
    return insight && fillDraft('insight', { title: insight.title, details: amount + insight.explanation,
      start: draftDate(insight.range.start), end: draftDate(insight.range.end) });
  }
  const product = products.find(item => item.id === query.productId);
  if (!product) return;
  const { priority, minimumIncome, ...details } = product;
  return fillDraft('product', details);
}

app.get('/api/assistant/draft', requireCustomer, (req, res) => {
  const input = draftQuery.safeParse(req.query);
  if (!input.success) { res.status(400).json({ error: 'Select one item to ask about.' }); return; }
  const draft = chatDraft(req.session.customerId!, input.data);
  if (!draft) {
    const error = 'budgetId' in input.data ? 'Budget unavailable' : 'goalId' in input.data ? 'Savings goal unavailable' : 'This item is unavailable';
    res.status(404).json({ error });
    return;
  }
  res.json({ draft });
});

app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'This route isn’t available.' });
});

if (process.argv.includes('--built')) {
  app.use(express.static(fileURLToPath(new URL('../dist/web/', import.meta.url))));
} else {
  const vite = await createViteServer({ server: { middlewareMode: true, hmr: { server: httpServer } } });
  app.use(vite.middlewares);
}

const handleError: ErrorRequestHandler = (error, _req, res, next) => {
  if (res.headersSent) return next(error);
  const status = error.status === 400 || error.status === 413 ? error.status : 500;
  const message = status === 500 ? 'Something went wrong. Please try again.' : 'Check your input and try again.';
  res.status(status).json({ error: message });
};
app.use(handleError);

httpServer.listen(port, '127.0.0.1', () => console.info(`NOUR is running at http://127.0.0.1:${port}/`));
