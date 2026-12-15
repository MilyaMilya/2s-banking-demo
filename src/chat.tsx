import { useEffect, useRef, useState } from 'react';
import { ArrowUp, History, Plus, Sparkles, ThumbsDown, ThumbsUp } from 'lucide-react';
import { announceSessionChange, errorMessage, sendJson, useRead } from './api';
import { chatResponse, messageRequest, suggestedQuestion, type Thread, type Turn, type ChatResponse } from '../shared/contracts';
import { products } from '../shared/products';
import type { TransactionDetails } from '../shared/ledger';
import { aed, Bars, PageHeading, ReadStatus, TransactionRow } from './ledger-ui';
import { href } from './navigation';
import './chat.css';

const base = '/api/assistant/';
const sources = {
  accountId: 'account', transactionId: 'transaction', budgetId: 'budget', goalId: 'goal',
  category: 'spending', productId: 'product', insightId: 'insight',
} as const;

function contextFrom(params: URLSearchParams) {
  for (const [key, sourceScreen] of Object.entries(sources)) {
    const value = params.get(key);
    if (value) return messageRequest.shape.context.safeParse({ sourceScreen, [key]: value }).data;
  }
  if (params.get('sourceScreen') === 'home') return { sourceScreen: 'home' as const };
}

function RelatedRow({ id }: { id: string }) {
  const { data, error, reload } = useRead<TransactionDetails>('/api/activity/' + encodeURIComponent(id));
  return data ? <TransactionRow row={data.transaction} /> : <ReadStatus error={error} onRetry={reload} />;
}

function RichReply({ reply, choose }: { reply: ChatResponse; choose: (message: string) => void }) {
  return <>{reply.components.map((item, index) => {
    switch (item.type) {
      case 'metric':
      case 'budget':
      case 'projection':
        return <div key={index} className="chat-metric">
          <small>{item.type === 'projection' && 'Estimate · '}{item.title}</small>
          <strong>{aed(item.amountMinor)}</strong>
          {item.type === 'budget' && <progress aria-label={item.title} max={item.limit} value={Math.max(0, item.amountMinor)} />}
        </div>;
      case 'categories':
        return <Bars key={index} label="Spending by category" rows={item.rows}
          link={category => href('activity', { category, start: item.start, end: item.end, scope: 'spending' })} />;
      case 'notice': return <p key={index} className="muted-copy">{item.message}</p>;
      case 'transactions': return <div key={index}>{item.ids.map(id => <RelatedRow id={id} key={id} />)}</div>;
      case 'clarification': return <div className="quick-views" key={index}>{item.options.map(option =>
        <button key={option} onClick={() => choose(option)}>{option}</button>)}</div>;
      case 'product': {
        const product = products.find(product => product.id === item.productId);
        return product && <a className="chat-metric" key={index} href={href('product', { id: product.id })}>
          <strong>{product.name}</strong>{product.description}<small>{product.disclaimer}</small></a>;
      }
      case 'navigation': {
        const month = item.filters?.month;
        const destination = item.destination === 'transactions' ? href('activity', month ? {
          scope: 'spending', start: month + '-01',
          end: new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5)), 0)).toISOString().slice(0, 10),
        } : {}) : href(item.destination);
        return <a key={index} className="text-link" href={destination}>{item.label}</a>;
      }
    }
  })}
    {reply.spending && <a className="text-link chat-evidence" href={href('activity', {
      start: reply.spending.start, end: reply.spending.end, scope: 'spending',
    })}>View transactions</a>}
  </>;
}

function Rating({ turn }: { turn: Turn }) {
  const [value, setValue] = useState(turn.feedback);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function rate(feedback: Turn['feedback']) {
    setBusy(true);
    setError('');
    try {
      await sendJson(base + 'feedback', 'POST', { requestId: turn.reply.requestId, feedback });
      setValue(feedback);
    } catch { setError('Couldn’t save feedback. Try again.'); }
    finally { setBusy(false); }
  }
  return <div className="chat-rating">
    {(['up', 'down'] as const).map(option => <button type="button" key={option}
      aria-label={option === 'up' ? 'Helpful' : 'Not helpful'} aria-pressed={option === value}
      disabled={busy} onClick={() => rate(option)}>
      {option === 'up' ? <ThumbsUp size={16} /> : <ThumbsDown size={16} />}
    </button>)}
    {error && <small role="alert">{error}</small>}
  </div>;
}

function HistoryView() {
  const { data, error, reload } = useRead<Thread[]>(base + 'conversations');
  return <main className="overview scroll-region">
    <PageHeading title="Conversations" back={href('profile')} />
    <a className="text-link" href={href('noura')}><Plus size={16} />New conversation</a>
    {!data ? <ReadStatus error={error} onRetry={reload} /> : data.length ? data.map(thread =>
      <a className="ledger-panel plan-card thread-link" key={thread.id} href={href('noura', { thread: thread.id })}>
        <small>{thread.updated} UTC</small>{thread.title}
      </a>) : <p className="ledger-state">Your saved conversations will appear here.</p>}
  </main>;
}

function SavedChat({ id, query, firstName }: { id: string; query: string; firstName: string }) {
  const { data, error, reload } = useRead<Turn[]>(base + 'conversations/' + encodeURIComponent(id));
  return data ? <Conversation firstName={firstName} initial={data} query={query} />
    : <ReadStatus error={error} onRetry={reload} />;
}

export function Chat({ query, firstName }: { query: string; firstName: string }) {
  const params = new URLSearchParams(query);
  if (params.has('history')) return <HistoryView />;
  const id = params.get('thread');
  return id ? <SavedChat id={id} query={query} firstName={firstName} />
    : <Conversation query={query} initial={[]} firstName={firstName} />;
}

function Conversation({ query, initial, firstName }: { query: string; initial: Turn[]; firstName: string }) {
  const [turns, setTurns] = useState(initial);
  const [draft, setDraft] = useState('');
  const [pending, setPending] = useState('');
  const [error, setError] = useState('');
  const pane = useRef<HTMLDivElement>(null);
  const controller = useRef<AbortController | null>(null);
  const params = new URLSearchParams(query);
  const context = contextFrom(params);
  const thread = params.get('thread');
  useEffect(() => () => controller.current?.abort(), []);
  useEffect(() => {
    if (pane.current) pane.current.scrollTop = pane.current.scrollHeight;
  }, [turns, pending, error]);

  async function ask(text: string) {
    const message = text.trim();
    if (!message || controller.current) return;
    const abort = new AbortController();
    controller.current = abort;
    setPending(message);
    setDraft('');
    setError('');
    try {
      const reply = chatResponse.parse(await sendJson(base + 'chat', 'POST',
        { message, context, conversationId: thread ?? undefined }, abort.signal));
      if (abort.signal.aborted) return;
      if (!thread) {
        params.set('thread', reply.conversationId);
        window.location.hash = href('noura', Object.fromEntries(params));
      } else setTurns(previous => [...previous, { reply, question: message, feedback: null }]);
    } catch (error) {
      if (abort.signal.aborted) return;
      setDraft(message);
      setError(errorMessage(error, 'Noura couldn’t reply. Try again.'));
    } finally {
      if (controller.current === abort) {
        controller.current = null;
        setPending('');
      }
    }
  }

  return <main className="chat-screen">
    <div className="chat-toolbar">
      <a className="text-link" href={href('noura', { history: '1' })}><History size={16} />History</a>
      <a className="text-link" href={href('noura')} onClick={() => {
        controller.current?.abort();
        controller.current = null;
        setDraft('');
        setError('');
        setPending('');
      }}><Plus size={16} />New conversation</a>
    </div>
    <div className="chat-scroll scroll-region" ref={pane}>
      <div className="chat-greeting">
        <div className="assistant-identity">
          <span className="assistant-icon"><Sparkles size={21} aria-hidden="true" /></span>
          <span className="assistant-label">AI banking assistant · Demo</span>
        </div>
        <h1>Ask Noura</h1>
        <p>Hi {firstName}. Ask me about last month’s spending across your accounts.</p>
        {context && <small>Opened from {context.sourceScreen === 'spending' ? context.category : context.sourceScreen}</small>}
      </div>
      <div className="conversation" role="log" aria-label="Conversation with Noura">
        {turns.map(turn => <div className="chat-turn" key={turn.reply.requestId}>
          <p className="message user-message">{turn.question}</p>
          <div className="message agent-message">
            <span className="message-author">Noura</span>
            <p>{turn.reply.message}</p>
            <RichReply reply={turn.reply} choose={setDraft} />
            <Rating turn={turn} />
          </div>
        </div>)}
        {pending && <><p className="message user-message">{pending}</p><p className="message agent-message" role="status">Noura is typing…</p></>}
      </div>
      {!pending && !error && (!turns.length || !turns.at(-1)?.reply.spending) && <button className="suggested-question"
        onClick={() => ask(suggestedQuestion)}>{suggestedQuestion}<ArrowUp size={16} /></button>}
      {error && <div role="alert" className="inline-error">{error} <button className="text-link" disabled={!draft.trim()} onClick={() => ask(draft)}>Retry</button></div>}
    </div>
    <form className="composer" onSubmit={event => { event.preventDefault(); void ask(draft); }}>
      <input aria-label="Message Noura" value={draft} maxLength={500} placeholder="Message Noura" disabled={!!pending}
        onChange={event => setDraft(event.target.value)} />
      <button type="submit" aria-label="Send message" disabled={!draft.trim() || !!pending}><ArrowUp size={21} /></button>
    </form>
  </main>;
}

export function DemoSettings({ date }: { date: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function reset(scope: 'chat' | 'all') {
    if (!confirm(scope === 'chat' ? 'Delete all your conversations and ratings?' :
      'Reset your plans, categories, preferences, offers, conversations and ratings?')) return;
    setBusy(true);
    try {
      await sendJson('/api/demo/reset', 'POST', { scope, confirm: true });
      announceSessionChange();
      window.location.replace(href('home'));
      window.location.reload();
    } catch { setError('Reset failed. Please try again.'); setBusy(false); }
  }
  return <section className="ledger-panel plan-card">
    <h3>Demo settings</h3>
    <p>Demo date · {date}</p>
    <a className="text-link" href={href('noura', { history: '1' })}>Conversation history</a>
    <button className="text-link danger" disabled={busy} onClick={() => reset('chat')}>Reset conversations</button>
    <button className="text-link danger" disabled={busy} onClick={() => reset('all')}>Reset my demo data</button>
    {error && <p className="inline-error" role="alert">{error}</p>}
  </section>;
}
