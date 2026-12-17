import { z } from 'zod';
import { categoryNames } from './categories';
import type { DateRange } from './ledger';

const amount = z.number().int().positive().max(9999999999);
const budget = z.strictObject({
  id: z.uuid(), category: z.enum(categoryNames).nullable(), limit: amount,
});
const goal = z.strictObject({
  id: z.uuid(), name: z.string().trim().min(1).max(60), target: amount,
  saved: amount.or(z.literal(0)), date: z.iso.date(),
}).refine(item => item.saved <= item.target);
const preferences = z.strictObject({ hideHomeBalances: z.boolean() });
export const change = z.discriminatedUnion('action', [
  z.strictObject({ action: z.literal('budget'), item: budget }),
  z.strictObject({ action: z.literal('goal'), item: goal }),
  z.strictObject({ action: z.literal('remove'), kind: z.enum(['budgets', 'goals']), id: z.uuid() }),
  z.strictObject({ action: z.literal('preferences'), item: preferences }),
  z.strictObject({ action: z.literal('dismiss'), id: z.string().min(1).max(150) }),
  z.strictObject({ action: z.literal('feedback'), id: z.string().max(60), value: z.enum(['dismiss', 'helpful', 'irrelevant']) }),
]);
export type Change = z.infer<typeof change>;
export type Budget = z.infer<typeof budget>;
export type Goal = z.infer<typeof goal>;
export type Settings = Partial<z.infer<typeof preferences>>;
export const insightResponse = z.strictObject({
  requestId: z.uuid(),
  insights: z.array(z.strictObject({
    id: z.string().min(1).max(150), type: z.enum(['budget', 'category', 'subscriptions']), priority: z.number(),
    title: z.string(), explanation: z.string(), range: z.object({ start: z.iso.date(), end: z.iso.date() }),
    category: z.string().optional(), nextStep: z.string(),
    evidence: z.strictObject({
      amountMinor: z.number().int(),
      transactionIds: z.array(z.string().min(1)).min(1).max(10),
    }).optional(),
  })),
});
export type Insight = z.infer<typeof insightResponse>['insights'][number];
export type Planning = {
  revision: number;
  settings: Settings;
  range: DateRange;
  history: DateRange | null;
  monthlySurplus: number | null;
  budgets: (Budget & { actual: number; forecast: number | null; remaining: number; used: number; average: number | null })[];
  goals: (Goal & { required: number | null; projected: string | null; feasible: boolean | null })[];
};
