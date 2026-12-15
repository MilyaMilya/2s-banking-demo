import { z } from 'zod';
import { categoryNames } from './categories';
import type { Account, BalancePoint, Breakdown, Transaction } from './ledger';

export const suggestedQuestion = 'How much did I spend last month?';

export const messageRequest = z.strictObject({
  conversationId: z.uuid().optional(),
  message: z.string().trim().min(1).max(500),
  context: z.discriminatedUnion('sourceScreen', [
    z.strictObject({ sourceScreen: z.literal('home') }),
    z.strictObject({ sourceScreen: z.literal('spending'), category: z.enum(categoryNames) }),
    z.strictObject({ sourceScreen: z.literal('budget'), budgetId: z.uuid() }),
    z.strictObject({ sourceScreen: z.literal('goal'), goalId: z.uuid() }),
    z.strictObject({ sourceScreen: z.literal('product'), productId: z.string().max(60) }),
    z.strictObject({ sourceScreen: z.literal('insight'), insightId: z.string().max(150) }),
    z.strictObject({ sourceScreen: z.literal('account'), accountId: z.string().min(1).max(120) }),
    z.strictObject({ sourceScreen: z.literal('transaction'), transactionId: z.string().min(1).max(120) }),
  ]).optional(),
});

export const agentFields = {
  requestId: z.uuid(), customerId: z.string().min(1), asOfDate: z.iso.date(),
  locale: z.literal('en-AE'), reportingCurrency: z.literal('AED'),
};
export const agentChatRequest = messageRequest.extend({ ...agentFields, conversationId: z.uuid() });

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

const label = z.string().trim().min(1).max(160);
const metric = { title: label, amountMinor: z.number().int(), currency: z.literal('AED') };
const component = z.discriminatedUnion('type', [
  z.object({ type: z.literal('metric'), ...metric }),
  z.object({ type: z.literal('projection'), ...metric }),
  z.object({ type: z.literal('budget'), ...metric, limit: z.number().int().positive() }),
  z.object({ type: z.literal('notice'), message: z.string().max(500) }),
  z.object({ type: z.literal('clarification'), options: z.array(label).max(5) }),
  z.object({ type: z.literal('product'), productId: label }),
  z.object({ type: z.literal('transactions'), ids: z.array(label).max(10) }),
  z.object({ type: z.literal('categories'), start: z.iso.date(), end: z.iso.date(),
    rows: z.array(z.object({ name: z.enum(categoryNames), amountMinor: z.number().int() })).max(10) }),
  z.object({ type: z.literal('navigation'), label, destination: z.enum(['transactions', 'accounts', 'plan', 'products', 'analytics']),
    filters: z.object({ month: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/) }).optional() }),
]);
const safeComponent = z.unknown().transform((value, ctx) => {
  const parsed = component.safeParse(value);
  if (parsed.success) return parsed.data;
  const type = z.object({ type: label }).safeParse(value);
  if (type.success && !component.options.some(option => option.shape.type.value === type.data.type)) {
    return { type: 'notice' as const, message: 'This item is unavailable in the demo.' };
  }
  ctx.addIssue({ code: 'custom', message: 'Invalid response component' });
  return z.NEVER;
});
export const chatResponse = z.object({
  requestId: z.uuid(),
  conversationId: z.uuid(),
  message: z.string().trim().min(1).max(4000),
  components: z.array(safeComponent).max(15).default([]),
  spending: spending.optional(),
});

export type HomeResponse = z.infer<typeof homeResponse>;
export type ChatResponse = z.infer<typeof chatResponse>;
export type Turn = { question: string; reply: ChatResponse; feedback: 'up' | 'down' | null };
export type Thread = { id: string; title: string; updated: string };
export type ChatContext = NonNullable<z.infer<typeof messageRequest>['context']>;

const amountFormat = new Intl.NumberFormat('en-AE', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export const formatAmount = (amountMinor: number) => amountFormat.format(amountMinor / 100);
