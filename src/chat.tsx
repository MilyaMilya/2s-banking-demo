import { useState } from 'react';
import { announceSessionChange, sendJson, useRead } from './api';
import type { HomeResponse } from '../shared/contracts';
import { PageHeading, ReadStatus } from './ledger-ui';
import { href } from './navigation';
import { SecondStackWidget } from './secondstack-widget';

type LiveChat = { config: NonNullable<HomeResponse['secondStackWidget']>; sessionVersion: string };

const itemKeys = ['accountId', 'transactionId', 'budgetId', 'goalId', 'category', 'productId', 'insightId'];

function selectedItem(params: URLSearchParams) {
  const key = itemKeys.find(name => params.get(name));
  if (!key) return;
  const item = new URLSearchParams({ [key]: params.get(key)! });
  if (key === 'category') {
    for (const name of ['start', 'end']) if (params.get(name)) item.set(name, params.get(name)!);
  }
  return item;
}

function DraftChat({ item, live }: { item: URLSearchParams; live: LiveChat }) {
  const { data, error, reload } = useRead<{ draft: string }>('/api/assistant/draft?' + item);
  if (data) return <SecondStackWidget {...live} initialDraft={data.draft} />;
  return <main className="overview scroll-region">
    <PageHeading title="Ask Noura" back={href('home')} />
    <ReadStatus error={error} onRetry={reload} />
  </main>;
}

export function Chat({ query, live }: { query: string; live?: LiveChat }) {
  if (!live) return <main className="overview scroll-region">
    <PageHeading title="Ask Noura" back={href('home')} />
    <p className="ledger-state">Chat isn’t set up. Add the SecondStack settings to .env and restart the app.</p>
  </main>;
  const item = selectedItem(new URLSearchParams(query));
  return item ? <DraftChat item={item} live={live} /> : <SecondStackWidget {...live} />;
}

export function DemoSettings({ date }: { date: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function reset() {
    if (!confirm('Reset your plans, categories, preferences and offers?')) return;
    setBusy(true);
    try {
      await sendJson('/api/demo/reset', 'POST', { confirm: true });
      announceSessionChange();
      window.location.replace(href('home'));
      window.location.reload();
    } catch { setError('Reset failed. Please try again.'); setBusy(false); }
  }
  return <section className="ledger-panel plan-card">
    <h3>Demo settings</h3>
    <p>Demo date · {date}</p>
    <button className="text-link danger" disabled={busy} onClick={reset}>Reset my demo data</button>
    {error && <p className="inline-error" role="alert">{error}</p>}
  </section>;
}
