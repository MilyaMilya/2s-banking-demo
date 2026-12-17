import { z } from 'zod';
import type { Account, BalancePoint, Breakdown, Transaction } from './ledger';

export const northwindCall = z.object({
  path: z.enum(['/api/me', '/api/transactions']),
  status: z.number().int().min(100).max(599),
  reason: z.string().nullable(),
  time: z.iso.datetime(),
});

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
  customer: z.object({ firstName: z.string(), initials: z.string(), name: z.string(), contact: z.string() }),
  demoDate: z.string(),
  secondStackWidget: z.object({ applicationId: z.string(), agentId: z.string(), scriptUrl: z.url() }).nullable(),
  hideHomeBalances: z.boolean(),
  spending: spending.extend({ amountMinor: z.number().int().nullable() }),
  currentSpending: spending,
  previousComparable: spendingWindow.extend({ current: spendingWindow }).nullable(),
  accounts: z.custom<Account[]>(Array.isArray),
  availableMinor: z.number().int(),
  history: z.custom<BalancePoint[]>(Array.isArray),
  categories: z.custom<Breakdown[]>(Array.isArray),
  recent: z.custom<Transaction[]>(Array.isArray),
});

export type HomeResponse = z.infer<typeof homeResponse>;

const amountFormat = new Intl.NumberFormat('en-AE', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export const formatAmount = (amountMinor: number) => amountFormat.format(amountMinor / 100);
