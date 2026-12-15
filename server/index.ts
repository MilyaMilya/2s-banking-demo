import { randomBytes, randomUUID } from 'node:crypto';
import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';
import express, { type ErrorRequestHandler, type RequestHandler } from 'express';
import session from 'express-session';
import { createServer as createViteServer } from 'vite';
import { z } from 'zod';
import { chatResponse, formatAmount, messageRequest, mockChatRequest, suggestedQuestion } from '../shared/contracts';
import { categories, categoryNames, type Category } from '../shared/categories';
import { activityQuery, analyticsQuery } from '../shared/ledger';
import { saveCategoryEdit } from './category-edits';
import { planningView, suggestOffer, updatePlan, updateSchema } from './planning';
import { products } from '../shared/products';
import { insightResponse } from '../shared/planning';
import { customers, demoDate, type CustomerId } from './demo';
import { getAccount, getActivity, getAnalytics, getHomeLedger, getLastMonthSpending, getTransaction } from './spending';

declare module 'express-session' {
  interface SessionData {
    customerId: CustomerId;
    version: string;
  }
}

const port = Number(process.env.PORT ?? 5173);
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('PORT must be between 1 and 65535.');

const app = express();
const httpServer = createServer(app);
const cookieName = 'nour_session';
const mockKey = randomBytes(32).toString('hex');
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
app.use(['/api', '/mock-agents'], requestContext, express.json({ limit: '8kb' }), demoSession);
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
  res.json({ sessionVersion: req.session.version, customer: { firstName, initials }, demoDate, ...getHomeLedger(customerId) });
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
const adviceResponse = z.strictObject({ requestId: z.uuid(), message: z.string() });
const offerResponse = z.strictObject({ requestId: z.uuid(), product: z.enum(products.map(item => item.id)).nullable() });

app.get('/api/assistant/insights', requireCustomer, async (req, res) => {
  await forwardToMock(req, res, 'insights', {}, insightResponse);
});

app.post('/api/assistant/budget', requireCustomer, async (req, res) => {
  const input = adviceRequest.safeParse(req.body);
  if (!input.success) { res.status(400).json({ error: 'Choose a saved budget.' }); return; }
  await forwardToMock(req, res, 'budget', input.data, adviceResponse);
});
app.post('/api/assistant/recommendations', requireCustomer, async (req, res) => {
  await forwardToMock(req, res, 'recommendations', {}, offerResponse);
});

app.post('/api/assistant/chat', requireCustomer, async (req, res) => {
  const input = messageRequest.safeParse(req.body);
  if (!input.success) {
    res.status(400).json({ error: 'Send a message of up to 500 characters.' });
    return;
  }

  const { context } = input.data;
  const customerId = req.session.customerId!;
  if (context && (context.sourceScreen === 'account'
    ? !getAccount(customerId, context.accountId)
    : !getTransaction(customerId, context.transactionId))) {
    res.status(404).json({ error: 'That item isn’t available in this session.' });
    return;
  }

  await forwardToMock(req, res, 'chat', input.data, chatResponse);
});

async function forwardToMock(req: express.Request, res: express.Response, operation: string,
  payload: object, schema: z.ZodType<{ requestId: string }>) {
  const requestId = randomUUID();
  res.set('X-Request-Id', requestId);
  const startedAt = performance.now();

  try {
    // Only the loopback mock receives the demo session cookie and internal key.
    const reply = await fetch(`http://127.0.0.1:${port}/mock-agents/${operation}`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        cookie: req.headers.cookie ?? '',
        'x-nour-mock-key': mockKey,
      },
      body: JSON.stringify({ requestId, ...payload }),
      signal: AbortSignal.timeout(5000),
    });

    if (!reply.ok) throw new Error('Mock agent returned an error.');
    const result = schema.parse(await reply.json());
    if (result.requestId !== requestId) throw new Error('Mock agent request ID did not match.');

    console.info(`POST /api/assistant/${operation} 200 ${requestId} ${Math.round(performance.now() - startedAt)}ms`);
    res.json(result);
  } catch {
    console.warn(`POST /api/assistant/${operation} 502 ${requestId} ${Math.round(performance.now() - startedAt)}ms`);
    res.status(502).json({ error: 'Noura couldn’t reply right now. Please try again.' });
  }
}

const normalizeQuestion = (message: string) => message.toLowerCase().replace(/[?!.]+$/, '').trim();

app.use('/mock-agents', requireCustomer, (req, res, next) => {
  if (req.get('x-nour-mock-key') !== mockKey) {
    res.status(403).json({ error: 'The app server handles access to Noura.' });
    return;
  }
  next();
});

app.post('/mock-agents/insights', (req, res) => {
  const { requestId } = z.strictObject({ requestId: z.uuid() }).parse(req.body);
  res.json({ requestId, insights: planningView(req.session.customerId!).insights });
});

app.post('/mock-agents/recommendations', (req, res) => {
  const { requestId } = z.strictObject({ requestId: z.uuid() }).parse(req.body);
  res.json({ requestId, product: suggestOffer.immediate(req.session.customerId!, req.session.version!) });
});

app.post('/mock-agents/budget', (req, res) => {
  const { requestId, budgetId } = adviceRequest.extend({ requestId: z.uuid() }).parse(req.body);
  const budget = planningView(req.session.customerId!).budgets.find(item => item.id === budgetId);
  if (!budget) { res.sendStatus(404); return; }
  const suggestion = budget.average && budget.average > 0
    ? 'Based on completed months, try a limit of AED ' + formatAmount(budget.average) + '.'
    : 'There isn’t enough spending history to suggest a limit.';
  const guidance = budget.remaining < 0 ? 'Review the largest purchases before adjusting your limit.'
    : 'You have AED ' + formatAmount(budget.remaining) + ' left this month.';
  res.json({ requestId, message: suggestion + ' ' + guidance });
});

app.post('/mock-agents/chat', (req, res) => {
  const input = mockChatRequest.safeParse(req.body);
  if (!input.success) {
    res.status(400).json({ error: 'Invalid assistant request.' });
    return;
  }
  const { message, requestId } = input.data;

  console.info(`POST /mock-agents/chat 200 ${requestId}`);
  if (normalizeQuestion(message) !== normalizeQuestion(suggestedQuestion)) {
    res.json({ requestId, message: `Try asking: ${suggestedQuestion}` });
    return;
  }
  const spending = getLastMonthSpending(req.session.customerId!);
  if (spending.amountMinor === null) {
    res.json({ requestId, message: `I don’t have transaction history for ${spending.period}.` });
    return;
  }
  res.json({
    requestId,
    message: `You spent AED ${formatAmount(spending.amountMinor)} in ${spending.period}, after completed refunds.`,
    spending,
  });
});

app.use(['/api', '/mock-agents'], (_req, res) => {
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

httpServer.listen(port, '127.0.0.1', () => console.info(`NOUR is running at http://localhost:${port}/`));
