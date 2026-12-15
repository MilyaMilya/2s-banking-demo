import { z } from 'zod';
import type { Account, BalancePoint, Breakdown, Transaction } from './ledger';

export const suggestedQuestion = 'How much did I spend last month?';

export const messageRequest = z.strictObject({
  message: z.string().trim().min(1).max(500),
  context: z.discriminatedUnion('sourceScreen', [
    z.strictObject({ sourceScreen: z.literal('account'), accountId: z.string().min(1).max(120) }),
    z.strictObject({ sourceScreen: z.literal('transaction'), transactionId: z.string().min(1).max(120) }),
  ]).optional(),
});

export const mockChatRequest = messageRequest.extend({ requestId: z.uuid() });

const spending = z.object({
  amountMinor: z.number().int(),
  currency: z.literal('AED'),
  period: z.string(),
  start: z.iso.date(),
  end: z.iso.date(),
});
const spendingWindow = spending.pick({ start: true, end: true, amountMinor: true });

export const homeResponse = z.object({
  sessionVersion: z.uuid(),
  customer: z.object({ firstName: z.string(), initials: z.string() }),
  demoDate: z.string(),
  spending: spending.extend({ amountMinor: z.number().int().nullable() }),
  currentSpending: spending,
  previousComparable: spendingWindow.extend({ current: spendingWindow }).nullable(),
  accounts: z.custom<Account[]>(Array.isArray),
  availableMinor: z.number().int(),
  history: z.custom<BalancePoint[]>(Array.isArray),
  categories: z.custom<Breakdown[]>(Array.isArray),
  recent: z.custom<Transaction[]>(Array.isArray),
});

export const chatResponse = z.object({
  requestId: z.uuid(),
  message: z.string(),
  spending: spending.optional(),
});

export type HomeResponse = z.infer<typeof homeResponse>;
export type ChatResponse = z.infer<typeof chatResponse>;
export type ChatContext = NonNullable<z.infer<typeof messageRequest>['context']>;

const amountFormat = new Intl.NumberFormat('en-AE', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export const formatAmount = (amountMinor: number) => amountFormat.format(amountMinor / 100);
