import { createHash } from 'node:crypto';
import { z } from 'zod';
import { change, type Budget, type Goal, type Insight, type Settings } from '../shared/planning';
import { products } from '../shared/products';
import { db } from './database';
import { demoDate, type CustomerId } from './demo';
import { planningFigures } from './spending';
import { planningRules } from './planning-config';

type State = {
  revision: number;
  budgets: Budget[];
  goals: Goal[];
  settings: Settings;
  dismissed: string[];
};

db.exec(`CREATE TABLE IF NOT EXISTS customer_plans (
  owner TEXT PRIMARY KEY, state TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS offer_events (
  owner TEXT NOT NULL, day TEXT NOT NULL, visit TEXT NOT NULL, product TEXT NOT NULL,
  event TEXT NOT NULL, created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY(owner, day, product, event)
);`);
const read = db.prepare<[string], { state: string }>('SELECT state FROM customer_plans WHERE owner = ?');
const save = db.prepare('INSERT INTO customer_plans VALUES (?, ?) ON CONFLICT(owner) DO UPDATE SET state = excluded.state');
const events = db.prepare<[string], { day: string; visit: string; product: string; event: string }>(
  'SELECT day, visit, product, event FROM offer_events WHERE owner = ?');
const log = db.prepare('INSERT OR IGNORE INTO offer_events (owner, day, visit, product, event) VALUES (?, ?, ?, ?, ?)');
const seenRemoteInsights = new Map<CustomerId, Set<string>>();

function stateFor(owner: CustomerId): State {
  const row = read.get(owner);
  return row ? JSON.parse(row.state) : {
    revision: 0, budgets: [], goals: [], dismissed: [],
    settings: { marketing: true, personalized: true },
  };
}

export function hideHomeBalances(owner: CustomerId) {
  return stateFor(owner).settings.hideHomeBalances ?? false;
}

export function planningView(owner: CustomerId) {
  const state = stateFor(owner);
  const { salary, insights, ...figures } = planningFigures(owner, state.budgets, state.goals);
  return { ...figures, revision: state.revision, settings: state.settings,
    insights: insights.filter(insight => !state.dismissed.includes(insight.id)).sort((a, b) => b.priority - a.priority) };
}

export function visibleRemoteInsights(owner: CustomerId, insights: Insight[]) {
  const dismissed = new Set(stateFor(owner).dismissed);
  const visible = insights.filter(item => !dismissed.has(item.id)).sort((a, b) => b.priority - a.priority);
  const seen = seenRemoteInsights.get(owner) ?? new Set<string>();
  for (const item of visible) seen.add(item.id);
  seenRemoteInsights.set(owner, seen);
  return visible;
}

export function hasInsight(owner: CustomerId, id: string, remote: boolean) {
  if (!remote) return planningView(owner).insights.some(item => item.id === id);
  return seenRemoteInsights.get(owner)?.has(id) === true && !stateFor(owner).dismissed.includes(id);
}

const visitKey = (version: string) => createHash('sha256').update(version).digest('hex').slice(0, 16);
export const customerKey = (owner: CustomerId) => createHash('sha256').update('demo-' + owner).digest('hex').slice(0, 16);

export const suggestOffer = db.transaction((owner: CustomerId, version: string, requested?: string) => {
  const state = stateFor(owner);
  if (!state.settings.marketing || !state.settings.personalized || planningRules.sensitiveCustomers.includes(owner)) return null;
  const key = customerKey(owner);
  const visit = visitKey(version);
  const records = events.all(key);
  const today = records.filter(row => row.day === demoDate && row.event === 'impression');
  const current = today.find(row => row.visit === visit);
  if (current) return records.some(row => row.product === current.product && row.event !== 'impression') ? null : current.product;
  if (today.length >= planningRules.dailyOffers) return null;
  const { salary } = planningFigures(owner, state.budgets, state.goals);
  const eligible = products.filter(product => (!requested || product.id === requested) && product.minimumIncome <= salary &&
    !records.some(row => row.product === product.id && (row.day === demoDate || row.event !== 'impression')));
  const offer = eligible.sort((a, b) => b.priority - a.priority)[0];
  if (!offer) return null;
  log.run(key, demoDate, visit, offer.id, 'impression');
  console.info({ operation: 'recommendation', event: 'impression', customer: key, product: offer.id });
  return offer.id;
});

export const updateSchema = z.strictObject({ revision: z.number().int().nonnegative(), change });
export const updatePlan = db.transaction((owner: CustomerId, version: string, input: z.infer<typeof updateSchema>, remote = false) => {
  const state = stateFor(owner);
  if (state.revision !== input.revision) return 'Your plan changed. Refresh to see the latest version.';
  const edit = input.change;
  switch (edit.action) {
    case 'budget':
      if (state.budgets.some(item => item.id !== edit.item.id && item.category === edit.item.category))
        return 'Edit the existing budget for this category.';
      state.budgets = [...state.budgets.filter(item => item.id !== edit.item.id), edit.item];
      break;
    case 'goal':
      if (edit.item.date < demoDate) return 'Choose a target date on or after the demo date.';
      state.goals = [...state.goals.filter(item => item.id !== edit.item.id), edit.item];
      break;
    case 'remove':
      if (edit.kind === 'budgets') state.budgets = state.budgets.filter(item => item.id !== edit.id);
      else state.goals = state.goals.filter(item => item.id !== edit.id);
      break;
    case 'preferences':
      state.settings = { ...state.settings, ...edit.item };
      break;
    case 'dismiss':
      if (!hasInsight(owner, edit.id, remote)) return 'This insight is no longer available.';
      state.dismissed.push(edit.id);
      break;
    case 'feedback': {
      const key = customerKey(owner);
      const visit = visitKey(version);
      if (!events.all(key).some(row => row.product === edit.id && row.visit === visit && row.day === demoDate && row.event === 'impression'))
        return 'This offer is no longer available.';
      log.run(key, demoDate, visit, edit.id, edit.value);
      console.info({ operation: 'recommendation', event: edit.value, customer: key, product: edit.id });
      break;
    }
  }
  state.revision++;
  save.run(owner, JSON.stringify(state));
  return null;
});

export function resetPlanning(owner: CustomerId) {
  const revision = stateFor(owner).revision + 1;
  db.prepare('DELETE FROM customer_plans WHERE owner=?').run(owner);
  db.prepare('DELETE FROM offer_events WHERE owner=?').run(customerKey(owner));
  save.run(owner, JSON.stringify({ ...stateFor(owner), revision }));
  seenRemoteInsights.delete(owner);
}
