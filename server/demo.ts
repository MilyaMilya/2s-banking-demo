import type { Currency, DateRange, Period, Transaction } from '../shared/ledger';

export const customers = {
  emiliia: { email: 'emiliia.volynets@t1a.com', firstName: 'Emiliia', initials: 'EV' },
  oleg: { email: 'oleg.mikhov@t1a.com', firstName: 'Oleg', initials: 'OM' },
} as const;

export type CustomerId = keyof typeof customers;
export type FixtureTransaction = Transaction & { customerId: CustomerId };
export type AccountFixture = {
  customerId: CustomerId;
  accountId: string;
  name: string;
  lastFour: string;
  cardId: string | null;
  cardLastFour: string | null;
  openingBalanceMinor: number;
};

export const exchangeRates: Record<Currency, number> = { AED: 1, USD: 3.6725, EUR: 4.05, GBP: 4.72 };
export const demoDate = process.env.DEMO_DATE ?? '2026-12-15';
const dateObject = (value: string) => new Date(`${value}T00:00:00Z`);
const localDay = (value: Date) => value.toISOString().slice(0, 10);
const date = dateObject(demoDate);

if (!/^\d{4}-\d{2}-\d{2}$/.test(demoDate) || !Number.isFinite(+date) || localDay(date) !== demoDate) {
  throw new Error('DEMO_DATE must be a calendar date in YYYY-MM-DD format.');
}

// Dates here are Dubai business dates. UTC arithmetic keeps date-only ranges stable.
export function shiftDays(value: string, days: number) {
  const shifted = dateObject(value);
  shifted.setUTCDate(shifted.getUTCDate() + days);
  return localDay(shifted);
}

export function monthStart(value: string, offset = 0) {
  const base = dateObject(value);
  return localDay(new Date(Date.UTC(base.getUTCFullYear(), base.getUTCMonth() + offset, 1)));
}

export const yearStart = `${demoDate.slice(0, 4)}-01-01`;
export const monthLabel = (value: string) => new Intl.DateTimeFormat('en-AE', {
  month: 'long', year: 'numeric', timeZone: 'Asia/Dubai',
}).format(dateObject(value));

export function getPeriod(period: Exclude<Period, 'custom'>): DateRange {
  const current = monthStart(demoDate);
  if (period === 'current' || period === 'ytd') return { start: period === 'current' ? current : yearStart, end: demoDate };
  const months = { previous: 1, three: 3, six: 6, twelve: 12 }[period];
  return { start: monthStart(demoDate, -months), end: shiftDays(current, -1) };
}

export function monthToDateRanges(range: DateRange) {
  const previousStart = monthStart(range.start, -1);
  const previousLast = shiftDays(range.start, -1);
  const days = Math.min(Number(range.end.slice(8)), Number(previousLast.slice(8)));
  return {
    current: { start: range.start, end: shiftDays(range.start, days - 1) },
    previous: { start: previousStart, end: shiftDays(previousStart, days - 1) },
  };
}

export const fixturePath = (customerId: CustomerId) => new URL(`../data/transactions-${customerId}.json`, import.meta.url);
export const accountsPath = new URL('../data/accounts.json', import.meta.url);
