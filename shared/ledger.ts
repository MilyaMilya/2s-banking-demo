import { z } from 'zod';

export const currencies = ['AED', 'USD', 'EUR', 'GBP'] as const;
export const transactionTypes = ['purchase', 'refund', 'fee', 'internal-transfer', 'salary', 'incoming-transfer'] as const;
export const typeLabels: Record<(typeof transactionTypes)[number], string> = {
  purchase: 'Purchase', refund: 'Refund', fee: 'Fee', 'internal-transfer': 'Internal transfer',
  salary: 'Salary', 'incoming-transfer': 'Incoming transfer',
};

export type Currency = (typeof currencies)[number];
export type DateRange = { start: string; end: string };
export type Transaction = {
  transactionId: string;
  accountId: string;
  cardId: string | null;
  transactionDate: string;
  postingDate: string | null;
  merchantName: string;
  description: string;
  transactionType: (typeof transactionTypes)[number];
  status: 'completed' | 'pending';
  direction: 'debit' | 'credit';
  relatedTransactionId: string | null;
  currency: Currency;
  amountMinor: number;
  amountAedMinor: number;
  exchangeRateToAed: number;
  category: string | null;
  subcategory: string | null;
  originalCategory: string | null;
  originalSubcategory: string | null;
  mcc: string | null;
  recurring: boolean;
  country: string;
  city: string;
  channel: 'card' | 'transfer' | 'bank';
};

export type BalancePoint = { date: string; amountMinor: number };
export type Account = {
  accountId: string;
  name: string;
  lastFour: string;
  cardLastFour: string | null;
  openingBalanceMinor: number;
  balanceMinor: number;
  pendingMinor: number;
  availableMinor: number;
};
export type AccountDetails = { account: Account; history: BalancePoint[] };
export type TransactionDetails = {
  transaction: Transaction;
  related: Transaction[];
  account: Account;
};
export type Breakdown = { name: string; amountMinor: number };
export type SpendingComparison = DateRange & { amountMinor: number; current: DateRange & { amountMinor: number } };
export type Totals = {
  spendingMinor: number; refundsMinor: number; feesMinor: number;
  salaryMinor: number; transfersInMinor: number; incomeMinor: number;
  outflowsMinor: number; cashFlowMinor: number;
};

export const periodOptions = {
  current: 'Current month', previous: 'Previous month', three: 'Last 3 completed months',
  six: 'Last 6 completed months', twelve: 'Last 12 completed months', ytd: 'Year to date', custom: 'Custom range',
} as const;
export type Period = keyof typeof periodOptions;

export const ledgerScopes = ['spending', 'income', 'outflows', 'largest', 'recurring'] as const;
export const sorts = ['newest', 'oldest', 'largest', 'smallest'] as const;
const shortText = z.string().trim().min(1).max(120);
const minorUnits = z.string().regex(/^\d{1,12}$/).transform(Number);
const dateRangeFields = { start: z.iso.date().optional(), end: z.iso.date().optional() };

export const activityQuery = z.strictObject({
  ...dateRangeFields,
  search: shortText.optional(), accountId: shortText.optional(), category: shortText.optional(),
  subcategory: shortText.optional(), merchant: shortText.optional(), currency: z.enum(currencies).optional(),
  type: z.enum(transactionTypes).optional(), status: z.enum(['completed', 'pending']).optional(),
  minMinor: minorUnits.optional(), maxMinor: minorUnits.optional(), sort: z.enum(sorts).optional(),
  scope: z.enum(ledgerScopes).optional(), page: z.string().regex(/^\d{1,4}$/).transform(Number).optional(),
}).refine(({ start, end }) => !start || !end || start <= end)
  .refine(({ minMinor, maxMinor }) => minMinor === undefined || maxMinor === undefined || minMinor <= maxMinor);

export const analyticsQuery = z.strictObject({
  ...dateRangeFields, period: z.enum(Object.keys(periodOptions) as Period[]).default('three'),
}).refine(({ period, start, end }) => period !== 'custom' || Boolean(start && end && start <= end));

export type ActivityQuery = z.infer<typeof activityQuery>;
export type ActivityResponse = {
  transactions: Transaction[]; count: number; page: number; pages: number; totals: Totals;
};
export type AnalyticsResponse = {
  range: DateRange;
  coverage: DateRange | null;
  hasTwelveMonths: boolean;
  totals: Totals;
  previous: SpendingComparison | null;
  categories: Breakdown[];
  merchants: Breakdown[];
  currencies: Breakdown[];
  months: (DateRange & { name: string; amountMinor: number })[];
};
