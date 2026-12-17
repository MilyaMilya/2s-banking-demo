import { readFile } from 'node:fs/promises';
import { formatAmount } from '../shared/contracts';
import type { Budget, Goal, Insight } from '../shared/planning';
import { planningRules } from './planning-config';
import type { ActivityQuery, ActivityResponse, AnalyticsResponse, DateRange, Period, Totals, Transaction } from '../shared/ledger';
import { getCategoryEdits } from './category-edits';
import { accountsPath, demoDate, fixturePath, getPeriod, monthLabel, monthStart, monthToDateRanges, shiftDays, yearStart,
  type AccountFixture, type CustomerId, type FixtureTransaction } from './demo';

async function readFixture(customerId: CustomerId): Promise<Transaction[]> {
  const rows: FixtureTransaction[] = JSON.parse(await readFile(fixturePath(customerId), 'utf8'));
  return rows.filter((row) => row.customerId === customerId).map(({ customerId: _owner, ...row }) => row);
}

const fixtures = { emiliia: await readFixture('emiliia'), oleg: await readFixture('oleg') };
const accounts: AccountFixture[] = JSON.parse(await readFile(accountsPath, 'utf8'));
const ownedAccounts = (customerId: CustomerId) => accounts.filter((account) => account.customerId === customerId);
const dateOf = (row: Transaction) => row.postingDate ?? row.transactionDate.slice(0, 10);
const debitOrCredit = (row: Transaction) => row.direction === 'credit' ? row.amountAedMinor : -row.amountAedMinor;
const completed = (row: Transaction) => row.status === 'completed' && row.postingDate !== null;
const inRange = (date: string, { start, end }: DateRange) => date >= start && date <= end;
const ledgerRange = { start: yearStart, end: demoDate };
const fullyCovered = ({ start, end }: DateRange) => start >= ledgerRange.start && end <= ledgerRange.end;

function getCoverage(range: DateRange): DateRange | null {
  const start = range.start > ledgerRange.start ? range.start : ledgerRange.start;
  const end = range.end < ledgerRange.end ? range.end : ledgerRange.end;
  return start <= end ? { start, end } : null;
}

const newestFirst = (a: Transaction, b: Transaction) => dateOf(b).localeCompare(dateOf(a)) || b.transactionDate.localeCompare(a.transactionDate)
  || b.transactionId.localeCompare(a.transactionId);

function getRows(customerId: CustomerId): Transaction[] {
  const edits = getCategoryEdits(customerId);
  return fixtures[customerId].filter((row) => dateOf(row) <= demoDate).map((row) => ({ ...row, ...edits.get(row.transactionId) }));
}

function netPurchase(row: Transaction) {
  if (!completed(row)) return 0;
  if (row.transactionType === 'purchase') return row.amountAedMinor;
  if (row.transactionType === 'refund') return -row.amountAedMinor;
  return 0;
}

function totalsFor(rows: Transaction[]): Totals {
  let spendingMinor = 0;
  let refundsMinor = 0;
  let feesMinor = 0;
  let salaryMinor = 0;
  let transfersInMinor = 0;
  for (const row of rows) {
    if (!completed(row)) continue;
    spendingMinor += netPurchase(row);
    if (row.transactionType === 'refund') refundsMinor += row.amountAedMinor;
    if (row.transactionType === 'fee') feesMinor += row.amountAedMinor;
    if (row.transactionType === 'salary') salaryMinor += row.amountAedMinor;
    if (row.transactionType === 'incoming-transfer') transfersInMinor += row.amountAedMinor;
  }
  const incomeMinor = salaryMinor + transfersInMinor;
  const outflowsMinor = spendingMinor + feesMinor;
  return { spendingMinor, refundsMinor, feesMinor, salaryMinor, transfersInMinor, incomeMinor, outflowsMinor,
    cashFlowMinor: incomeMinor - outflowsMinor };
}

function spendingFor(rows: Transaction[], range: DateRange) {
  return rows.reduce((amount, row) => amount + (inRange(dateOf(row), range) ? netPurchase(row) : 0), 0);
}

function breakdown(rows: Transaction[], group: (row: Transaction) => string) {
  const amounts = new Map<string, number>();
  for (const row of rows) {
    const amount = netPurchase(row);
    if (amount === 0) continue;
    const name = group(row);
    amounts.set(name, (amounts.get(name) ?? 0) + amount);
  }
  return Array.from(amounts, ([name, amountMinor]) => ({ name, amountMinor }))
    .sort((a, b) => b.amountMinor - a.amountMinor || a.name.localeCompare(b.name));
}

function summarizePeriod(rows: Transaction[], range: DateRange) {
  return { ...range, period: monthLabel(range.start), currency: 'AED' as const, amountMinor: spendingFor(rows, range) };
}

function lastMonthSpending(rows: Transaction[]) {
  const range = getPeriod('previous');
  const summary = summarizePeriod(rows, range);
  return { ...summary, amountMinor: fullyCovered(range) ? summary.amountMinor : null };
}

function summarizeAccount(account: AccountFixture, rows: Transaction[]) {
  const owned = rows.filter((row) => row.accountId === account.accountId);
  const balanceMinor = owned.filter(completed).reduce((total, row) => total + debitOrCredit(row), account.openingBalanceMinor);
  const pendingMinor = owned.filter((row) => row.status === 'pending' && row.direction === 'debit')
    .reduce((total, row) => total + row.amountAedMinor, 0);
  const { accountId, name, lastFour, cardLastFour, openingBalanceMinor } = account;
  return { accountId, name, lastFour, cardLastFour, openingBalanceMinor, balanceMinor, pendingMinor,
    availableMinor: balanceMinor - pendingMinor };
}

function balanceHistory(initialMinor: number, rows: Transaction[]) {
  const posted = rows.filter(completed);
  return [...new Set(Array.from({ length: 8 }, (_, index) => [shiftDays(demoDate, (index - 7) * 6), yearStart].sort()[1]))]
    .map((date) => ({ date, amountMinor: posted.reduce((sum, row) =>
      sum + (dateOf(row) <= date ? debitOrCredit(row) : 0), initialMinor) }));
}

export function getHomeLedger(customerId: CustomerId) {
  const rows = getRows(customerId);
  const current = getPeriod('current');
  const summaries = ownedAccounts(customerId).map((account) => summarizeAccount(account, rows));
  return {
    spending: lastMonthSpending(rows),
    currentSpending: summarizePeriod(rows, current),
    previousComparable: getComparison(rows, 'current', current),
    accounts: summaries,
    availableMinor: summaries.reduce((sum, account) => sum + account.availableMinor, 0),
    history: balanceHistory(summaries.reduce((sum, account) => sum + account.openingBalanceMinor, 0), rows),
    categories: breakdown(rows.filter((row) => inRange(dateOf(row), current)), (row) => row.category ?? 'Uncategorized'),
    recent: [...rows].sort(newestFirst).slice(0, 3),
  };
}

export function getAccount(customerId: CustomerId, accountId: string) {
  const account = ownedAccounts(customerId).find((account) => account.accountId === accountId);
  if (!account) return;
  const rows = getRows(customerId).filter((row) => row.accountId === accountId);
  return { account: summarizeAccount(account, rows), history: balanceHistory(account.openingBalanceMinor, rows) };
}

export function getTransaction(customerId: CustomerId, transactionId: string) {
  const rows = getRows(customerId);
  const transaction = rows.find((row) => row.transactionId === transactionId);
  if (!transaction) return;
  const account = ownedAccounts(customerId).find((account) => account.accountId === transaction.accountId);
  if (!account) return;
  return {
    transaction,
    related: rows.filter((row) => row.transactionId === transaction.relatedTransactionId || row.relatedTransactionId === transactionId),
    account: summarizeAccount(account, rows),
  };
}

const isPurchase = (row: Transaction) => ['purchase', 'refund'].includes(row.transactionType);
const scopeFilters: Record<NonNullable<ActivityQuery['scope']>, (row: Transaction) => boolean> = {
  spending: (row) => completed(row) && isPurchase(row),
  outflows: (row) => completed(row) && (isPurchase(row) || row.transactionType === 'fee'),
  income: (row) => completed(row) && ['salary', 'incoming-transfer'].includes(row.transactionType),
  recurring: (row) => row.recurring && row.transactionType === 'purchase' && completed(row),
  largest: (row) => row.transactionType === 'purchase' && completed(row),
};

export function getActivity(customerId: CustomerId, query: ActivityQuery): ActivityResponse {
  const search = query.search?.toLowerCase();
  const scopeFilter = query.scope && scopeFilters[query.scope];
  const rows = getRows(customerId).filter((row) => (
    (!search || `${row.merchantName} ${row.description}`.toLowerCase().includes(search))
    && (!query.start || dateOf(row) >= query.start) && (!query.end || dateOf(row) <= query.end)
    && (!query.accountId || row.accountId === query.accountId) && (!query.merchant || row.merchantName === query.merchant)
    && (!query.category || (row.category ?? 'Uncategorized') === query.category) && (!query.subcategory || row.subcategory === query.subcategory)
    && (!query.currency || row.currency === query.currency) && (!query.type || row.transactionType === query.type)
    && (!query.status || row.status === query.status) && (!scopeFilter || scopeFilter(row))
    && (query.minMinor === undefined || row.amountAedMinor >= query.minMinor)
    && (query.maxMinor === undefined || row.amountAedMinor <= query.maxMinor)
  ));
  const pageSize = 30;
  const pages = Math.max(1, Math.ceil(rows.length / pageSize));
  const page = Math.max(1, Math.min(query.page ?? 1, pages));
  const sort = query.sort ?? (query.scope === 'largest' ? 'largest' : 'newest');
  const largestFirst = (a: Transaction, b: Transaction) => b.amountAedMinor - a.amountAedMinor || newestFirst(a, b);
  const comparators = { newest: newestFirst, oldest: (a: Transaction, b: Transaction) => newestFirst(b, a),
    largest: largestFirst, smallest: (a: Transaction, b: Transaction) => a.amountAedMinor - b.amountAedMinor || newestFirst(a, b) };
  rows.sort(comparators[sort]);
  return { transactions: rows.slice((page - 1) * pageSize, page * pageSize), count: rows.length, page, pages, totals: totalsFor(rows) };
}

function comparisonRange(period: Exclude<Period, 'current'>, range: DateRange) {
  if (period === 'previous') return { start: monthStart(range.start, -1), end: shiftDays(range.start, -1) };
  const days = Math.round((Date.parse(range.end) - Date.parse(range.start)) / 86400000) + 1;
  return { start: shiftDays(range.start, -days), end: shiftDays(range.start, -1) };
}

function getComparison(rows: Transaction[], period: Period, range: DateRange) {
  const { current, previous } = period === 'current' ? monthToDateRanges(range)
    : { current: range, previous: comparisonRange(period, range) };
  if (!fullyCovered(current) || !fullyCovered(previous)) return null;
  return {
    ...previous,
    amountMinor: spendingFor(rows, previous),
    current: { ...current, amountMinor: spendingFor(rows, current) },
  };
}

export function getAnalytics(customerId: CustomerId, period: Period, custom?: DateRange): AnalyticsResponse {
  const range = period === 'custom' ? custom! : getPeriod(period);
  const coverage = getCoverage(range);
  const rows = getRows(customerId);
  const filtered = rows.filter((row) => inRange(dateOf(row), range));
  const months: AnalyticsResponse['months'] = [];
  if (coverage) {
    const { start, end } = coverage;
    for (let month = monthStart(start); month <= end; month = monthStart(month, 1)) {
      const interval = { start: month < start ? start : month, end: [end, shiftDays(monthStart(month, 1), -1)].sort()[0] };
      months.push({ ...interval, name: monthLabel(month), amountMinor: spendingFor(filtered, interval) });
    }
  }
  return {
    range, coverage, hasTwelveMonths: fullyCovered(getPeriod('twelve')),
    totals: totalsFor(filtered),
    previous: getComparison(rows, period, range),
    categories: breakdown(filtered, (row) => row.category ?? 'Uncategorized'),
    merchants: breakdown(filtered, (row) => row.merchantName),
    currencies: breakdown(filtered, (row) => row.currency),
    months,
  };
}

function forecast(rows: Transaction[], lastMonth: Transaction[]) {
  const elapsed = Number(demoDate.slice(8));
  const days = Number(shiftDays(monthStart(demoDate, 1), -1).slice(8));
  const variable = rows.filter(row => !row.recurring);
  const paid = rows.filter(row => row.recurring && completed(row));
  const outstanding = lastMonth.filter(row => row.recurring && row.transactionType === 'purchase'
    && row.merchantName !== 'Apple One' && elapsed < days && Number(row.postingDate!.slice(8)) > elapsed
    && !paid.some(payment => payment.merchantName === row.merchantName));
  return Math.round(totalsFor(variable).spendingMinor * days / elapsed)
    + totalsFor(paid).spendingMinor + totalsFor(outstanding).spendingMinor;
}

function projectGoal(goal: Goal, surplus: number | null) {
  const left = goal.target - goal.saved;
  const periods = (Number(goal.date.slice(0, 4)) - Number(demoDate.slice(0, 4))) * 12
    + Number(goal.date.slice(5, 7)) - Number(demoDate.slice(5, 7));
  const required = left === 0 ? 0 : periods > 0 ? Math.ceil(left / periods) : null;
  const feasible = required === null || surplus === null ? null : required <= surplus;
  const months = surplus && surplus > 0 ? Math.ceil(left / surplus) : null;
  const projected = left === 0 ? demoDate : months && months < 96000 ? monthStart(demoDate, months) : null;
  return { ...goal, required, feasible, projected };
}

export function planningFigures(customerId: CustomerId, limits: Budget[], targets: Goal[]) {
  const rows = getRows(customerId).filter(completed);
  const range = getPeriod('current');
  const today = rows.filter(row => inRange(dateOf(row), range));
  const previous = rows.filter(row => inRange(dateOf(row), getPeriod('previous')));
  const months = Math.min(planningRules.historyMonths, Number(demoDate.slice(5, 7)) - 1);
  const history = months ? { start: monthStart(demoDate, -months), end: shiftDays(range.start, -1) } : null;
  const past = history ? rows.filter(row => inRange(dateOf(row), history)) : [];
  const enough = months > 0 && past.length >= planningRules.minimumTransactions;
  const monthlySurplus = enough ? Math.round(totalsFor(past).cashFlowMinor / months) : null;
  const budgets = limits.map(budget => {
    const matches = (row: Transaction) => !budget.category || row.category === budget.category;
    const selected = today.filter(matches);
    const evidence = past.filter(row => matches(row) && isPurchase(row));
    const reliable = months > 0 && evidence.length >= planningRules.minimumTransactions;
    const actual = totalsFor(selected).spendingMinor;
    return {
      ...budget, actual, remaining: budget.limit - actual, used: Math.round(actual * 100 / budget.limit),
      average: reliable ? Math.round(totalsFor(evidence).spendingMinor / months) : null,
      forecast: reliable && today.length ? forecast(selected, previous.filter(matches)) : null,
    };
  });
  const insights: Insight[] = [];
  const subscriptions = today.filter(row => scopeFilters.recurring(row) && row.category === 'Entertainment & subscriptions');
  if (subscriptions.length) {
    const amountMinor = totalsFor(subscriptions).spendingMinor;
    insights.push({
      id: range.start + '-subscriptions', priority: 60, type: 'subscriptions',
      title: 'Recurring entertainment payments',
      explanation: 'Completed recurring purchases this month.',
      range, category: 'Entertainment & subscriptions', nextStep: 'Review payments',
      evidence: { amountMinor, transactionIds: subscriptions.sort(newestFirst).slice(0, 10).map(row => row.transactionId) },
    });
  }
  for (const budget of budgets) {
    if (budget.remaining >= 0 && (budget.forecast ?? 0) <= budget.limit) continue;
    const over = budget.remaining < 0;
    insights.push({
      id: [range.start, budget.id, budget.category ?? 'all', over ? 'over' : 'forecast'].join('-'),
      priority: over ? 100 : 80, type: 'budget',
      title: (budget.category ?? 'Overall spending') + (over ? ' is over budget' : ' may exceed budget'),
      explanation: over ? 'You’re AED ' + formatAmount(-budget.remaining) + ' over your monthly limit.'
        : 'Estimated month-end spending is AED ' + formatAmount(budget.forecast!) + ' against AED ' + formatAmount(budget.limit) + '.',
      range, category: budget.category ?? undefined, nextStep: 'Review spending',
    });
  }
  const comparable = getComparison(rows, 'current', range);
  for (const item of breakdown(today, row => row.category ?? 'Uncategorized').slice(0, 3)) {
    const categoryRows = rows.filter(row => (row.category ?? 'Uncategorized') === item.name);
    const evidence = today.filter(row => scopeFilters.spending(row) && (row.category ?? 'Uncategorized') === item.name);
    const difference = comparable && comparable.current.end === range.end
      ? item.amountMinor - spendingFor(categoryRows, comparable) : 0;
    const trend = difference > 0 && comparable && past.filter(row => row.category === item.name).length >= planningRules.minimumTransactions
      ? ' That’s AED ' + formatAmount(difference) + ' more than the same days in ' + monthLabel(comparable.start) + '.' : '';
    insights.push({
      id: range.start + '-' + item.name, type: 'category', priority: trend ? 70 : 50,
      title: item.name, explanation: 'Net spending this month after completed refunds.' + trend,
      range, category: item.name, nextStep: 'Review transactions',
      evidence: { amountMinor: item.amountMinor, transactionIds: evidence.sort(newestFirst).slice(0, 10).map(row => row.transactionId) },
    });
  }
  const salary = months ? Math.floor(totalsFor(past).salaryMinor / months) : 0;
  return { budgets, goals: targets.map(goal => projectGoal(goal, monthlySurplus)), range, history, monthlySurplus, insights, salary };
}
