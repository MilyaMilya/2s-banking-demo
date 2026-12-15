import { useEffect, useState, type FormEvent } from 'react';
import { ChevronRight, Plus, Sparkles, Target, Wallet } from 'lucide-react';
import { categoryNames, type Category } from '../shared/categories';
import type { Budget, Goal, Planning, Change, Insight, Settings } from '../shared/planning';
import { products } from '../shared/products';
import { DemoSettings } from './chat';
import { errorMessage, sendJson, useRead } from './api';
import { aed, dayLabel, PageHeading, rangeLabel, ReadStatus } from './ledger-ui';
import { href } from './navigation';
import './planning.css';

type Save = (change: Change) => Promise<boolean>;
type Editor = { kind: 'budget'; value?: Budget } | { kind: 'goal'; value?: Goal };

function PlanEditor({ editor, date, save, close }: {
  editor: Editor; date: string; save: Save; close: () => void;
}) {
  const budget = editor.kind === 'budget' ? editor.value : undefined;
  const goal = editor.kind === 'goal' ? editor.value : undefined;
  const [id] = useState(() => editor.value?.id ?? crypto.randomUUID());
  const [error, setError] = useState('');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const minor = (name: string) => Math.round(Number(values.get(name)) * 100);
    const name = String(values.get('name') ?? '').trim();
    if (editor.kind === 'goal' && (!name || minor('saved') > minor('target'))) {
      setError('Enter a goal name and a saved amount within the target.');
      return;
    }
    const edit: Change = editor.kind === 'budget'
      ? { action: 'budget', item: { id, category: (values.get('category') || null) as Category | null, limit: minor('limit') } }
      : { action: 'goal', item: { id, name, target: minor('target'), saved: minor('saved'), date: String(values.get('date')) } };
    if (await save(edit)) close();
  }

  const money = { type: 'number', step: '0.01', min: '0.01', max: '99999999.99', required: true };
  return <form className="ledger-panel plan-editor filter-grid" onSubmit={submit}>
    <h2>{editor.value ? 'Edit' : 'New'} {editor.kind === 'budget' ? 'monthly budget' : 'savings goal'}</h2>
    {editor.kind === 'budget' ? <>
      <label>Spending category<select name="category" defaultValue={budget?.category ?? ''}>
        <option value="">Overall spending</option>
        {categoryNames.map(name => <option key={name}>{name}</option>)}
      </select></label>
      <label>Monthly limit (AED)<input {...money} name="limit" defaultValue={budget && budget.limit / 100} /></label>
    </> : <>
      <label>Goal name<input name="name" maxLength={60} required defaultValue={goal?.name} /></label>
      <label>Target amount (AED)<input {...money} name="target" defaultValue={goal && goal.target / 100} /></label>
      <label>Target date<input type="date" name="date" min={date} required defaultValue={goal?.date} /></label>
      <label>Saved so far (AED)<input {...money} name="saved" min="0" defaultValue={goal ? goal.saved / 100 : 0} /></label>
      <p className="muted-copy">Update this amount to simulate progress. Your bank balance stays the same.</p>
    </>}
    {error && <p role="alert" className="inline-error">{error}</p>}
    <div className="plan-actions">
      <button className="primary-button">Save {editor.kind}</button>
      <button type="button" className="text-link" onClick={close}>Cancel</button>
    </div>
  </form>;
}

function Advice({ id }: { id: string }) {
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState('');
  async function ask() {
    setPending(true);
    try {
      const response = await sendJson('/api/assistant/budget', 'POST', { budgetId: id });
      setMessage(response.message);
    } catch (error) {
      setMessage(errorMessage(error, 'Try again in a moment.'));
    } finally { setPending(false); }
  }
  return <>
    <button type="button" className="text-link" disabled={pending} onClick={ask}>
      <Sparkles size={15} aria-hidden="true" />
      {pending ? 'Checking…' : 'Ask Noura for a suggested budget'}
    </button>
    {message && <p className="advice" role="status">{message}</p>}
  </>;
}

function Plan({ data, save }: { data: Planning; save: Save }) {
  const [editor, setEditor] = useState<Editor>();
  const close = () => setEditor(undefined);
  function actions(item: Editor) {
    return <div className="plan-actions">
      <button className="text-link" onClick={() => setEditor(item)}>Edit {item.kind}</button>
      <button className="text-link danger" onClick={() => {
        if (confirm('Delete this ' + item.kind + '?')) void save({
          action: 'remove', kind: item.kind === 'goal' ? 'goals' : 'budgets', id: item.value!.id,
        });
      }}>Delete {item.kind}</button>
    </div>;
  }
  if (editor) return <PlanEditor editor={editor} date={data.range.end} save={save} close={close} />;
  return <>
    <div className="section-title"><h2><Wallet size={18} />Budgets</h2>
      <button className="text-link" onClick={() => setEditor({ kind: 'budget' })}><Plus size={16} />Add budget</button>
    </div>
    {!data.budgets.length && <p className="plan-empty">Set a monthly limit for a category or all spending.</p>}
    {data.budgets.map(item => <article key={item.id} className="ledger-panel plan-card">
      <h3>{item.category ?? 'Overall spending'}</h3>
      <strong>{aed(item.actual)} of {aed(item.limit)}</strong>
      <progress aria-label="Budget used" value={Math.max(0, item.actual)} max={item.limit} />
      <p className={item.remaining < 0 ? 'danger' : ''}>{item.used}% used · {aed(Math.abs(item.remaining))} {item.remaining < 0 ? 'over budget' : 'left'}</p>
      <p>Month-end estimate · {item.forecast === null ? 'Unavailable' : aed(item.forecast)}</p>
      <div className="plan-actions">
        <a className="text-link" href={href('activity', { ...data.range, scope: 'spending', category: item.category ?? undefined })}>View spending</a>
        {data.history && <a className="text-link" href={href('activity', { ...data.history, scope: 'spending', category: item.category ?? undefined })}>Past months</a>}
      </div>
      <Advice id={item.id} />
      <a className="text-link" href={href('noura', { budgetId: item.id })}>Open budget in chat</a>
      {actions({ kind: 'budget', value: item })}
    </article>)}
    <div className="section-title"><h2><Target size={18} />Savings goals</h2>
      <button className="text-link" onClick={() => setEditor({ kind: 'goal' })}><Plus size={16} />Add goal</button>
    </div>
    {!data.goals.length && <p className="plan-empty">Choose a target and track simulated savings.</p>}
    {data.goals.map(item => <article key={item.id} className="ledger-panel plan-card">
      <h3>{item.name}</h3>
      <strong>{aed(item.saved)} of {aed(item.target)}</strong>
      <progress aria-label="Goal progress" value={item.saved} max={item.target} />
      <p>Target · {dayLabel(item.date)}</p>
      {item.saved === item.target ? <p>Goal reached</p> : <>
        <p>{item.required === null ? 'Monthly estimate unavailable' : aed(item.required) + ' per month starting next month'}</p>
        <p>{item.feasible === null ? 'Feasibility unavailable' : item.feasible ? 'Within your average monthly surplus' : 'Above your average monthly surplus'}</p>
        <p>Estimated completion · {item.projected ? dayLabel(item.projected) : 'Unavailable'}</p>
      </>}
      <a className="text-link" href={href('noura', { goalId: item.id })}>Ask Noura about this goal</a>
      {actions({ kind: 'goal', value: item })}
    </article>)}
    {data.history && data.monthlySurplus !== null && <p className="muted-copy">
      Estimated monthly surplus of {aed(data.monthlySurplus)} based on {rangeLabel(data.history)}.
      Each projection assumes the full surplus goes toward that goal.
    </p>}
  </>;
}

function Offer({ save }: { save: Save }) {
  const [id, setId] = useState<string>();
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    sendJson('/api/assistant/recommendations', 'POST', {}, controller.signal)
      .then(result => setId(result.product))
      .catch(() => { if (!controller.signal.aborted) setError('Couldn’t load suggestions.'); });
    return () => controller.abort();
  }, [attempt]);
  if (error) return <ReadStatus error={error} onRetry={() => { setError(''); setAttempt(attempt + 1); }} />;
  const product = products.find(item => item.id === id);
  if (!product) return null;
  return <article className="ledger-panel plan-card offer">
    <small>Suggested by Noura · Illustrative</small>
    <h3>{product.name}</h3><p>{product.copy}</p>
    <a href={href('product', { id: product.id })} className="text-link">View product <ChevronRight size={15} /></a>
    <div className="plan-actions">
      {(['helpful', 'irrelevant', 'dismiss'] as const).map(value => <button className="text-link" key={value}
        onClick={() => save({ action: 'feedback', id: product.id, value })}>
        {{ helpful: 'Helpful', irrelevant: 'Not relevant', dismiss: 'Dismiss offer' }[value]}
      </button>)}
    </div>
  </article>;
}

function Insights({ home, save }: { home: boolean; save: Save }) {
  const { data, error, reload } = useRead<{ insights: Insight[] }>('/api/assistant/insights');
  if (!data) return <ReadStatus error={error} onRetry={reload} />;
  const items = home ? data.insights.slice(0, 1) : data.insights;
  if (!items.length) return <p className="plan-empty">You’re caught up.</p>;
  return items.map(item => <InsightCard key={item.id} item={item} save={save} />);
}

function InsightCard({ item, save }: { item: Insight; save: Save }) {
  return <article className="ledger-panel plan-card">
    <small>{rangeLabel(item.range)}</small><h3>{item.title}</h3><p>{item.explanation}</p>
    <a className="text-link" href={href('activity', { ...item.range, scope: item.type === 'subscriptions' ? 'recurring' : 'spending', category: item.category })}>{item.nextStep} <ChevronRight size={14} /></a>
    <div className="plan-actions">
      <a className="text-link" href={href('noura', { insightId: item.id })}>Ask Noura</a>
      <button className="text-link" onClick={() => save({ action: 'dismiss', id: item.id })}>Dismiss insight</button>
    </div>
  </article>;
}

export function Catalogue({ id }: { id?: string }) {
  const product = products.find(item => item.id === id);
  if (product) return <>
    <PageHeading title={product.name} back={href('products')}>{product.type}</PageHeading>
    <article className="ledger-panel plan-card">
      <p>{product.description}</p><p>{product.benefits}</p>
      <dl className="detail-list">
        {(['fees', 'rate', 'eligibility', 'limits', 'terms'] as const).map(key =>
          <div key={key}><dt>{key}</dt><dd>{product[key]}</dd></div>)}
      </dl>
      <small>{product.disclaimer}</small>
      <a className="text-link" href={href('noura', { productId: product.id })}>Ask Noura about this product</a>
    </article>
  </>;
  return <>
    <PageHeading title="Products" back={href('profile')}>Illustrative demo catalogue</PageHeading>
    {products.map(item => <a key={item.id} className="ledger-panel plan-card" href={href('product', { id: item.id })}>
      <small>{item.type}</small><h3>{item.name} <ChevronRight size={16} /></h3><p>{item.description}</p>
    </a>)}
  </>;
}

export function PlanningView({ view, customer, onBalancePreference }: {
  view: string;
  customer: { name: string; contact: string };
  onBalancePreference?: (hidden: boolean) => void;
}) {
  const { data, reload, error } = useRead<Planning>('/api/plan');
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');
  const [notice, setNotice] = useState('');
  const [pendingSettings, setPendingSettings] = useState<Settings>();
  useEffect(() => {
    if (view === 'plan') return;
    window.addEventListener('focus', reload);
    return () => window.removeEventListener('focus', reload);
  }, [reload, view]);

  if (!data) return <ReadStatus error={error} onRetry={reload} />;
  const { revision } = data;
  const settings = pendingSettings ?? data.settings;
  async function save(change: Change) {
    if (busy) return false;
    setBusy(true);
    setProblem('');
    setNotice('');
    if (change.action === 'preferences') setPendingSettings(change.item);
    try {
      await sendJson('/api/plan', 'PATCH', { revision, change });
      if (change.action === 'preferences' && change.item.hideHomeBalances !== data?.settings.hideHomeBalances) {
        onBalancePreference?.(change.item.hideHomeBalances ?? false);
      }
      setNotice(change.action === 'feedback' ? 'Feedback saved.' : 'Changes saved.');
      reload();
      return true;
    } catch (error) {
      setProblem(errorMessage(error, 'Couldn’t save changes. Please try again.'));
      return false;
    } finally {
      setPendingSettings(undefined);
      setBusy(false);
    }
  }
  const first = data.budgets[0];
  const goal = data.goals[0];
  const insightsView = view === 'insights';
  return <fieldset disabled={busy} className="planning">
    {view !== 'home' && <PageHeading title={insightsView ? 'AI insights' : view === 'plan' ? 'Plan' : 'Profile'}
      back={insightsView ? href('home') : undefined}>
      {insightsView ? 'Spending patterns and recommendations from Noura.' : view === 'plan' ? rangeLabel(data.range) : null}
    </PageHeading>}
    {notice && <p className="muted-copy" role="status">{notice}</p>}
    {problem && <p className="inline-error" role="alert">{problem}</p>}
    {view === 'plan' && <Plan data={data} save={save} />}
    {view === 'home' && <>
      <div className="section-title">
        <h2><Sparkles size={16} aria-hidden="true" />AI insights</h2>
        <a className="text-link" href={href('insights')}>See all insights <ChevronRight size={15} /></a>
      </div>
      <Insights home save={save} />
      {(first || goal) && <a className="ledger-panel plan-card" href={href('plan')}>
        <h3>Your plan <ChevronRight size={16} /></h3>
        {first && <p>{first.category ?? 'Overall'} · {first.used}% of budget used</p>}
        {goal && <p>{goal.name} · {aed(goal.saved)} of {aed(goal.target)}</p>}
      </a>}
    </>}
    {insightsView && <>
      <Insights home={false} save={save} />
      {settings.marketing && settings.personalized && <Offer save={save} />}
      <a className="text-link" href={href('profile')}>Manage recommendations</a>
    </>}
    {view === 'profile' && <>
      <article className="ledger-panel plan-card">
        <h3>{customer.name}</h3><p>{customer.contact}</p><p>Reporting currency · AED</p>
        <label className="preference">
          Hide balances on Home by default
          <input type="checkbox" checked={!!settings.hideHomeBalances} onChange={() => save({
            action: 'preferences', item: { ...settings, hideHomeBalances: !settings.hideHomeBalances },
          })} />
        </label>
        <a className="text-link" href={href('products')}>Product catalogue <ChevronRight size={16} /></a>
      </article>
      <article className="ledger-panel plan-card">
        <h3>Recommendations</h3>
        {(['marketing', 'personalized'] as const).map(key => <label key={key} className="preference">
          {key === 'marketing' ? 'Marketing consent' : 'Personalized recommendations'}
          <input type="checkbox" checked={settings[key]} onChange={() => save({
            action: 'preferences', item: { ...settings, [key]: !settings[key] },
          })} />
        </label>)}
        <p className="muted-copy">Enable both to see eligible offers in Insights.</p>
        <a className="text-link" href={href('insights')}>View insights <ChevronRight size={16} /></a>
      </article>
      <DemoSettings date={dayLabel(data.range.end)} />
    </>}
  </fieldset>;
}
