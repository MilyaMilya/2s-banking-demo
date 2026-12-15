import { createHash } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { accountsPath, demoDate, exchangeRates, fixturePath, monthStart, shiftDays, yearStart,
  type AccountFixture, type CustomerId, type FixtureTransaction } from '../server/demo';
import type { Category } from '../shared/categories';
import type { Currency } from '../shared/ledger';

const seed = process.env.DEMO_SEED ?? 'nour-ledger-v1';
const fixtureKey = createHash('sha256').update(seed).digest('hex').slice(0, 8);
type Merchant = [name: string, category: Category, subcategory: string, mcc: string, low: number, high: number];

const markets: Merchant[] = [
  ['Spinneys', 'Groceries', 'Supermarkets', '5411', 24, 225],
  ['Carrefour', 'Groceries', 'Supermarkets', '5411', 16, 230],
  ['Waitrose', 'Groceries', 'Supermarkets', '5411', 25, 185],
];
const dining: Merchant[] = [
  ['Talabat', 'Food & dining', 'Food delivery', '5812', 34, 145],
  ['Kinoya', 'Food & dining', 'Restaurants', '5812', 80, 280],
  ['Arabica', 'Food & dining', 'Coffee shops', '5814', 14, 56],
  ['Deliveroo', 'Food & dining', 'Food delivery', '5812', 42, 130],
];
const transport: Merchant[] = [
  ['Careem', 'Transportation', 'Ride hailing', '4121', 18, 96],
  ['ADNOC', 'Transportation', 'Fuel', '5541', 55, 175],
  ['RTA', 'Transportation', 'Public transit', '4111', 5, 40],
  ['Salik', 'Transportation', 'Parking & tolls', '4784', 4, 24],
];
const stores: Merchant[] = [
  ['Namshi', 'Shopping', 'Clothing', '5651', 65, 390],
  ['Noon', 'Shopping', 'Online retail', '5399', 31, 320],
  ['Virgin Megastore', 'Shopping', 'Electronics', '5732', 65, 940],
  ['IKEA', 'Shopping', 'Home furnishings', '5712', 48, 375],
];
const other: Merchant[] = [
  ['Life Pharmacy', 'Health & wellness', 'Pharmacy', '5912', 17, 112],
  ['NStyle', 'Health & wellness', 'Personal care', '7230', 70, 230],
  ['Cinema Akil', 'Entertainment & subscriptions', 'Events', '7832', 40, 90],
  ['Kinokuniya', 'Education & professional services', 'Books', '5942', 35, 120],
  ['K4 Laundry', 'Other goods & services', 'Local services', '7210', 15, 74],
];
const billers: [Merchant, number][] = [
  [['Home rent', 'Housing & utilities', 'Rent', '6513', 0, 0], 3],
  [['DEWA', 'Housing & utilities', 'Electricity & water', '4900', 300, 450], 10],
  [['du', 'Housing & utilities', 'Telecom', '4814', 249, 249], 14],
  [['Netflix', 'Entertainment & subscriptions', 'Streaming', '4899', 56, 56], 6],
  [['Spotify', 'Entertainment & subscriptions', 'Streaming', '4899', 22, 22], 12],
  [['Fitness First', 'Health & wellness', 'Fitness', '7997', 205, 205], 18],
];

function accountFixtures(customerId: CustomerId): AccountFixture[] {
  const emiliia = customerId === 'emiliia';
  return [
    { customerId, accountId: `${customerId}-current`, name: 'Current account', lastFour: emiliia ? '0291' : '1946',
      cardId: `${customerId}-debit`, cardLastFour: emiliia ? '4821' : '7093', openingBalanceMinor: emiliia ? 3650000 : 2840000 },
    { customerId, accountId: `${customerId}-savings`, name: 'Savings account', lastFour: emiliia ? '7614' : '5092',
      cardId: null, cardLastFour: null, openingBalanceMinor: emiliia ? 8875000 : 4960000 },
  ];
}

function generate(customerId: CustomerId, [current, savings]: AccountFixture[]) {
  const emiliia = customerId === 'emiliia';
  const records: FixtureTransaction[] = [];
  let slot = 0;
  let cursor = 0;
  const draw = (min: number, max: number) => min + createHash('sha256')
    .update(`${seed}:${customerId}:${cursor++}`).digest().readUInt32BE(0) % (max - min + 1);
  const pick = <T,>(items: T[]) => items[draw(0, items.length - 1)];
  const profile = emiliia
    ? [...dining, ...dining, ...markets, ...transport, ...stores, ...other, ...other]
    : [...markets, ...transport, ...transport, ...stores, ...stores, ...dining, ...other];

  function add(day: string, merchantName: string, amountMinor: number, extra: Partial<FixtureTransaction> = {}) {
    const currency = extra.currency ?? 'AED';
    const exchangeRateToAed = exchangeRates[currency];
    const transaction: FixtureTransaction = {
      transactionId: `${customerId}-${yearStart.slice(0, 4)}-${fixtureKey}-${++slot}`,
      customerId, accountId: current.accountId, cardId: current.cardId,
      transactionDate: `${day}T${String(draw(8, 21)).padStart(2, '0')}:20:00+04:00`,
      postingDate: day, merchantName, description: merchantName, transactionType: 'purchase',
      status: 'completed', direction: 'debit', relatedTransactionId: null, currency, amountMinor,
      amountAedMinor: Math.round(amountMinor * exchangeRateToAed), exchangeRateToAed,
      category: null, subcategory: null, originalCategory: null, originalSubcategory: null, mcc: null,
      recurring: false, country: 'AE', city: 'Dubai', channel: 'card', ...extra,
    };
    if (day <= demoDate && (!transaction.postingDate || transaction.postingDate <= demoDate)) records.push(transaction);
    return transaction;
  }

  function purchase(day: string, merchant: Merchant, extra: Partial<FixtureTransaction> = {}) {
    const [name, category, subcategory, mcc, min, max] = merchant;
    const trend = emiliia && ['Shopping', 'Food & dining'].includes(category) ? Math.max(0, Number(day.slice(5, 7)) - 7) * 12 : 0;
    return add(day, name, 100 * (draw(min, max) + trend) + draw(0, 99), {
      description: `${name} · ${subcategory}`, category, subcategory, originalCategory: category,
      originalSubcategory: subcategory, mcc, ...extra,
    });
  }

  const onLedger = { cardId: null, channel: 'bank' } as const;
  for (let month = yearStart; month <= demoDate; month = monthStart(month, 1)) {
    const last = shiftDays(monthStart(month, 1), -1);
    const days = Number(last.slice(8));
    const onDay = (day: number) => shiftDays(month, day - 1);
    for (let index = 0; index < 76; index++) {
      const day = onDay(draw(1, days));
      const weekday = new Date(`${day}T00:00:00Z`).getUTCDay();
      const onWeekend = weekday === 0 || weekday === 6;
      purchase(day, pick(onWeekend && draw(1, 3) === 1 ? [...dining, ...stores] : profile));
    }
    for (const [merchant, day] of billers) {
      const rent = emiliia ? 5800 : 6900;
      purchase(onDay(day), day === 3 ? [merchant[0], merchant[1], merchant[2], merchant[3], rent, rent] : merchant,
        { recurring: true });
    }
    add(onDay(24), 'Monthly salary', emiliia ? 2450000 : 2790000,
      { ...onLedger, transactionType: 'salary', direction: 'credit', recurring: true });
    add(onDay(9), 'Incoming bank transfer', draw(21000, 72000),
      { ...onLedger, channel: 'transfer', transactionType: 'incoming-transfer', direction: 'credit' });
    const transfer = emiliia ? 185000 : 145000;
    const debit = add(onDay(25), 'Transfer to savings', transfer,
      { ...onLedger, channel: 'transfer', transactionType: 'internal-transfer', recurring: true });
    const credit = add(onDay(25), 'Transfer from current account', transfer,
      { ...onLedger, channel: 'transfer', transactionType: 'internal-transfer', direction: 'credit',
        accountId: savings.accountId, recurring: true, relatedTransactionId: debit.transactionId });
    debit.relatedTransactionId = credit.transactionId;
    add(onDay(26), 'Account service fee', 1050, { ...onLedger, transactionType: 'fee' });

    const purchaseToRefund = purchase(onDay(7), emiliia ? stores[0] : stores[1]);
    add(onDay(12), purchaseToRefund.merchantName, Number(month.slice(5, 7)) % 3 === 0
      ? purchaseToRefund.amountMinor : Math.min(5800, purchaseToRefund.amountMinor - 1), {
      description: 'Refund for ' + purchaseToRefund.merchantName, transactionType: 'refund', direction: 'credit',
      relatedTransactionId: purchaseToRefund.transactionId, category: purchaseToRefund.category, subcategory: purchaseToRefund.subcategory,
      originalCategory: purchaseToRefund.originalCategory, originalSubcategory: purchaseToRefund.originalSubcategory, mcc: purchaseToRefund.mcc,
    });

    if ([3, 7, 11].includes(Number(month.slice(5, 7)))) {
      purchase(onDay(4), ['Marriott', 'Travel', 'Hotels', '7011', 170, 410], { currency: 'USD', country: 'US', city: 'New York' });
      purchase(onDay(5), ['Louvre', 'Travel', 'Trip activities', '7991', 18, 55], { currency: 'EUR', country: 'FR', city: 'Paris' });
      purchase(onDay(6), ['British Airways', 'Travel', 'Airfare', '4511', 170, 370], { currency: 'GBP', country: 'GB', city: 'London' });
    }
    if (month.slice(5, 7) === '02') purchase(onDay(2), ['Apple One', 'Entertainment & subscriptions', 'Software', '5734', 360, 360], { recurring: true });
    if (month.slice(5, 7) === '11') {
      if (!emiliia) purchase(onDay(20), ['Apple Store', 'Shopping', 'Electronics', '5732', 4799, 4799]);
      const first = purchase(onDay(14), dining[0]);
      add(onDay(14), first.merchantName, first.amountMinor, {
        description: first.description, category: first.category, subcategory: first.subcategory,
        originalCategory: first.originalCategory, originalSubcategory: first.originalSubcategory, mcc: first.mcc,
      });
    }
  }

  for (let offset = 0; offset < 3; offset++) {
    const day = shiftDays(demoDate, -offset);
    if (day >= yearStart) purchase(day, dining[offset], { status: 'pending', postingDate: null });
  }
  return records.sort((a, b) => (a.postingDate ?? a.transactionDate).localeCompare(b.postingDate ?? b.transactionDate));
}

await mkdir(new URL('../data/', import.meta.url), { recursive: true });
const accounts = [];
for (const id of ['emiliia', 'oleg'] as const) {
  const owned = accountFixtures(id);
  accounts.push(...owned);
  const records = generate(id, owned);
  await writeFile(fixturePath(id), `${JSON.stringify(records, null, 2)}\n`);
  console.log(`Generated ${records.length} synthetic transactions for ${id}.`);
}
await writeFile(accountsPath, `${JSON.stringify(accounts, null, 2)}\n`);
