import { useEffect, useRef, useState, type FormEvent } from 'react';
import { createRoot } from 'react-dom/client';
import { ArrowRight, ArrowUp, ChevronRight, Eye, EyeOff, Home, List, LogOut, MessageCircle, Target, UserRound } from 'lucide-react';
import '@fontsource-variable/dm-sans/wght.css';
import '@fontsource/instrument-serif/latin-400.css';
import { chatResponse, formatAmount, suggestedQuestion, type ChatContext, type ChatResponse, type HomeResponse } from '../shared/contracts';
import { Activity } from './activity';
import { Analytics } from './analytics';
import { announceSessionChange, ApiError, errorMessage, loadHome, request, sendJson, setViewSession, watchSessionChanges } from './api';
import { AccountRow, Accounts, AccountView, TransactionView } from './ledger-details';
import { aed, Bars, dayLabel, Sparkline, TransactionRow } from './ledger-ui';
import { href, useLocation } from './navigation';
import './styles.css';
import './ledger.css';
import { Catalogue, PlanningView } from './planning';

const demoAccounts = [
  { name: 'Emiliia', email: 'emiliia.volynets@t1a.com' },
  { name: 'Oleg', email: 'oleg.mikhov@t1a.com' },
];

function Wordmark() {
  return <div className="wordmark" aria-label="NOUR">
    <span className="brand-mark" aria-hidden="true" />
    <span className="brand-latin">NOUR</span>
    <span className="brand-arabic" lang="ar" dir="rtl">نور</span>
  </div>;
}

function Login({ onSignIn }: { onSignIn: (home: HomeResponse) => void }) {
  const [email, setEmail] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const emailField = useRef<HTMLInputElement>(null);

  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError('');
    try {
      await sendJson('/api/session', 'POST', { email });
      announceSessionChange();
      window.history.replaceState(null, '', href('home'));
      onSignIn(await loadHome());
    } catch (error) {
      setError(errorMessage(error, 'Couldn’t sign in. Please try again.'));
    } finally {
      setPending(false);
    }
  }

  return <div className="login-screen scroll-region">
    <header className="topbar login-topbar">
      <Wordmark />
      <span className="demo-label"><span />Demo banking</span>
    </header>
    <main className="login-main">
      <div className="login-photo" aria-hidden="true" />
      <h1>Welcome to NOUR</h1>
      <p className="screen-intro">Sign in with your demo email.</p>
      <form className="login-form" onSubmit={signIn}>
        <label htmlFor="email">Email address</label>
        <input id="email" ref={emailField} type="email" name="email" value={email} required
          maxLength={254} autoComplete="email" autoCapitalize="none" placeholder="name@example.com"
          aria-invalid={error ? true : undefined} aria-describedby={error ? 'login-error' : undefined}
          onChange={(event) => { setEmail(event.target.value); setError(''); }} />
        {error && <p className="inline-error" id="login-error" role="alert">{error}</p>}
        <button className="primary-button" type="submit" disabled={pending}>
          <span>{pending ? 'Signing in…' : 'Continue'}</span><ArrowRight size={18} aria-hidden="true" />
        </button>
      </form>
      <div className="demo-accounts" aria-label="Demo accounts">
        <p>Use a demo account</p>
        <div className="account-options">
          {demoAccounts.map((account) => <button key={account.email} type="button" disabled={pending}
            aria-pressed={email === account.email} onClick={() => {
              setEmail(account.email);
              setError('');
              emailField.current?.focus();
            }}>{account.name}<ChevronRight size={15} aria-hidden="true" /></button>)}
        </div>
      </div>
    </main>
  </div>;
}

function Overview({ data, balanceHidden, onToggleBalance }: { data: HomeResponse; balanceHidden: boolean; onToggleBalance: () => void }) {
  const current = data.currentSpending;
  const previous = data.previousComparable;
  const change = previous ? previous.current.amountMinor - previous.amountMinor : null;
  const activityLink = (category?: string) => href('activity', { start: current.start, end: current.end, scope: 'spending', category });
  return <>
    <div className="greeting">
      <p className="demo-date">{dayLabel(data.demoDate)}</p>
      <h1>Welcome, {data.customer.firstName}</h1>
    </div>
    <section className="spending-card balance-card" aria-labelledby="balance-heading">
      <div className="spending-body">
        <div className="balance-heading"><h2 id="balance-heading">Total available balance</h2>
          <button type="button" onClick={onToggleBalance} aria-label={balanceHidden ? 'Show balances' : 'Hide balances'}>
            {balanceHidden ? <EyeOff size={19} /> : <Eye size={19} />}
          </button>
        </div>
        <p className="spending-amount"><span>AED</span> {balanceHidden ? '••••' : formatAmount(data.availableMinor)}</p>
        {!balanceHidden && <Sparkline history={data.history} />}
      </div>
      <a className="spending-note" href={href('accounts')}>View accounts <ChevronRight size={16} /></a>
    </section>
    <div className="ledger-panel transaction-list home-section">
      {data.accounts.map((account) => <AccountRow account={account} key={account.accountId} balanceHidden={balanceHidden} />)}
    </div>
    <section className="ledger-panel chart-panel home-section">
      <div className="section-title"><h2>Monthly spending</h2><a href={href('analytics', { period: 'current' })} className="text-link">Explore <ChevronRight size={15} /></a></div>
      <p className="muted-copy">Through {dayLabel(current.end)}</p>
      <a className="home-spending-number" href={activityLink()}>{aed(current.amountMinor)}</a>
      {previous && change !== null && <p className="comparison-copy">
        {change === 0 ? 'Matches' : `${aed(Math.abs(change))} ${change > 0 ? 'more' : 'less'} than`} the same days in {dayLabel(previous.start).split(' ')[1]}
        {previous.current.end !== current.end && `, through day ${Number(previous.current.end.slice(8))} of both months`}
      </p>}
      <Bars rows={data.categories.slice(0, 3)} label="Top spending categories this month" link={activityLink} />
      {data.spending.amountMinor === null ? <div className="prior-spending">
        <span>{data.spending.period}</span><strong>No transaction history</strong>
      </div> : <a className="prior-spending" href={href('activity', { start: data.spending.start, end: data.spending.end, scope: 'spending' })}>
        <span>{data.spending.period}</span><strong>{aed(data.spending.amountMinor)}</strong><ChevronRight size={15} />
      </a>}
    </section>
    <a className="ask-tile" href={href('noura')}>
      <span className="assistant-icon"><MessageCircle size={22} aria-hidden="true" /></span>
      <span className="ask-tile-copy"><strong>Ask Noura</strong><span>Ask about last month’s spending</span></span>
      <ChevronRight size={19} aria-hidden="true" />
    </a>
    <PlanningView view="home" name={data.customer.firstName} />
    <section className="home-section">
      <div className="section-title"><h2>Recent activity</h2><a href={href('activity')} className="text-link">See all <ChevronRight size={15} /></a></div>
      <div className="ledger-panel transaction-list">
        {data.recent.map((row) => <TransactionRow key={row.transactionId} row={row} back={href('home')} />)}
      </div>
    </section>
  </>;
}

function Chat({ firstName, active, context }: {
  firstName: string; active: boolean; context?: ChatContext;
}) {
  const [draft, setDraft] = useState('');
  const [pending, setPending] = useState('');
  const [exchange, setExchange] = useState<{ question: string; reply: ChatResponse } | null>(null);
  const [error, setError] = useState('');
  const messagePane = useRef<HTMLDivElement>(null);
  const requestController = useRef<AbortController | null>(null);

  useEffect(() => () => requestController.current?.abort(), []);

  useEffect(() => {
    if (active && messagePane.current) messagePane.current.scrollTop = messagePane.current.scrollHeight;
  }, [exchange, pending, error, active]);

  async function ask(question: string) {
    const message = question.trim();
    if (!message || requestController.current) return;
    const controller = new AbortController();
    requestController.current = controller;
    setPending(message);
    setError('');
    try {
      const reply = chatResponse.parse(await sendJson('/api/assistant/chat', 'POST', { message, context }, controller.signal));
      setExchange({ question: message, reply });
      setDraft('');
    } catch (error) {
      if (controller.signal.aborted) return;
      setDraft(message);
      setError(errorMessage(error, 'Noura couldn’t reply right now. Please try again.'));
    } finally {
      requestController.current = null;
      setPending('');
    }
  }

  return <main className="chat-screen" hidden={!active} aria-labelledby="chat-title">
    <div className="chat-scroll scroll-region" ref={messagePane}>
      <div className="chat-greeting">
        <span className="assistant-icon"><MessageCircle size={24} aria-hidden="true" /></span>
        <h1 id="chat-title">Ask Noura</h1>
        <p>Hi {firstName}. Ask me about your spending last month.</p>
        {context && <a className="text-link" href={context.sourceScreen === 'account'
          ? href('account', { id: context.accountId }) : href('transaction', { id: context.transactionId })}>
          {context.sourceScreen === 'account' ? 'Back to account' : 'Back to transaction'}
        </a>}
      </div>
      {(!exchange || !exchange.reply.spending) && <button type="button" className="suggested-question"
        disabled={Boolean(pending)} onClick={() => void ask(suggestedQuestion)}>
        <span>{suggestedQuestion}</span><ArrowUp size={17} aria-hidden="true" />
      </button>}
      <div className="conversation" role="log" aria-label="Conversation with Noura" aria-live="polite">
        {exchange && <>
          <p className="message user-message">{exchange.question}</p>
          <div className="message agent-message">
            <span className="message-author">Noura</span>
            <p>{exchange.reply.message}</p>
            {exchange.reply.spending && <a className="text-link chat-evidence" href={href('activity', {
              start: exchange.reply.spending.start, end: exchange.reply.spending.end, scope: 'spending',
            })}>View transactions <ChevronRight size={15} /></a>}
          </div>
        </>}
        {pending && <>
          <p className="message user-message">{pending}</p>
          <p className="message agent-message thinking" role="status">Noura is looking up your spending…</p>
        </>}
      </div>
      {error && <p className="inline-error" role="alert">{error}</p>}
    </div>
    <form className="composer" onSubmit={(event) => { event.preventDefault(); void ask(draft); }}>
      <label className="visually-hidden" htmlFor="message">Message Noura</label>
      <input id="message" value={draft} maxLength={500} onChange={(event) => setDraft(event.target.value)}
        placeholder="Message Noura" autoComplete="off" disabled={Boolean(pending)} />
      <button type="submit" aria-label="Send message" disabled={!draft.trim() || Boolean(pending)}>
        <ArrowUp size={21} aria-hidden="true" />
      </button>
    </form>
  </main>;
}

function BankingApp({ initialData, onSignOut }: { initialData: HomeResponse; onSignOut: () => void }) {
  const [data, setData] = useState(initialData);
  const [balanceHidden, setBalanceHidden] = useState(false);
  const { path, query } = useLocation();
  const [signingOut, setSigningOut] = useState(false);
  const [error, setError] = useState('');
  const refreshController = useRef<AbortController | null>(null);
  useEffect(() => () => refreshController.current?.abort(), []);
  const params = new URLSearchParams(query);
  const id = params.get('id') ?? '';
  const rawBack = params.get('back');
  const back = rawBack && /^#\/(activity|home|transaction)(?:\?|$)/.test(rawBack) ? rawBack : href('activity');
  const accountId = params.get('accountId');
  const transactionId = params.get('transactionId');
  const context = path !== 'noura' ? undefined : accountId ? { sourceScreen: 'account' as const, accountId }
    : transactionId ? { sourceScreen: 'transaction' as const, transactionId } : undefined;
  const home = !['analytics', 'activity', 'accounts', 'account', 'transaction', 'noura', 'plan', 'profile', 'insights', 'products', 'product'].includes(path);

  async function signOut() {
    setSigningOut(true);
    setError('');
    try {
      await request('/api/session', { method: 'DELETE' });
      announceSessionChange();
      window.history.replaceState(null, '', href('home'));
      onSignOut();
    } catch (error) {
      setError(errorMessage(error, 'Couldn’t sign out. Please try again.'));
    } finally {
      setSigningOut(false);
    }
  }

  return <>
    <header className="topbar">
      <Wordmark />
      <div className="account-tools">
        <span className="profile-initials" aria-hidden="true">{data.customer.initials}</span>
        <button className="logout" type="button" onClick={signOut} disabled={signingOut} aria-label="Sign out" title="Sign out">
          <LogOut size={19} aria-hidden="true" />
        </button>
      </div>
    </header>
    {error && <p className="inline-error header-error" role="alert">{error}</p>}
    {path !== 'noura' && <main key={path === 'transaction' || path === 'account' ? `${path}:${id}` : path} className="overview scroll-region">
      {home && <Overview data={data} balanceHidden={balanceHidden} onToggleBalance={() => setBalanceHidden(!balanceHidden)} />}
      {path === 'accounts' && <Accounts accounts={data.accounts} />}
      {['plan', 'profile', 'insights'].includes(path) && <PlanningView view={path} name={data.customer.firstName} />}
      {['products', 'product'].includes(path) && <Catalogue id={id} />}
      {path === 'account' && <AccountView id={id} />}
      {path === 'analytics' && <Analytics key={query} query={query} demoDate={data.demoDate} />}
      {path === 'activity' && <Activity query={query} accounts={data.accounts} />}
      {path === 'transaction' && <TransactionView id={id} back={back} onEdited={() => {
        refreshController.current?.abort();
        const controller = new AbortController();
        refreshController.current = controller;
        loadHome(controller.signal).then((updated) => {
          if (!controller.signal.aborted) { setData(updated); setError(''); }
        }).catch((error) => {
          if (!controller.signal.aborted) setError(errorMessage(error, 'Refresh to see the updated overview.'));
        });
      }} />}
    </main>}
    <Chat firstName={data.customer.firstName} active={path === 'noura'} context={context} />
    <nav className="bottom-nav" aria-label="Main navigation">
      <a aria-current={home ? 'page' : undefined} href={href('home')}>
        <Home size={20} aria-hidden="true" />Home
      </a>
      <a aria-current={['activity', 'transaction'].includes(path) ? 'page' : undefined} href={href('activity')}>
        <List size={20} aria-hidden="true" />Activity
      </a>
      <a aria-current={path === 'noura' ? 'page' : undefined} href={href('noura')}>
        <MessageCircle size={20} aria-hidden="true" />Ask Noura
      </a>
      <a aria-current={path === 'plan' ? 'page' : undefined} href={href('plan')}>
        <Target size={20} aria-hidden="true" />Plan
      </a>
      <a aria-current={['profile', 'products', 'product'].includes(path) ? 'page' : undefined} href={href('profile')}>
        <UserRound size={20} aria-hidden="true" />Profile
      </a>
    </nav>
  </>;
}

function App() {
  const [home, setHome] = useState<HomeResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const initialRequest = useRef<AbortController | null>(null);

  useEffect(() => watchSessionChanges(() => {
    initialRequest.current?.abort();
    setViewSession();
    setHome(null);
    setError('');
    setLoading(true);
    window.history.replaceState(null, '', href('home'));
    setAttempt((previous) => previous + 1);
  }), []);

  useEffect(() => {
    const controller = new AbortController();
    initialRequest.current = controller;
    loadHome(controller.signal).then((data) => {
      if (controller.signal.aborted) return;
      setViewSession(data.sessionVersion);
      setHome(data);
    }).catch((error) => {
      if (controller.signal.aborted || (error instanceof ApiError && error.status === 401)) return;
      setError('Couldn’t load NOUR. Please try again.');
    }).finally(() => {
      if (!controller.signal.aborted) setLoading(false);
    });
    return () => controller.abort();
  }, [attempt]);

  return <div className="desktop-canvas">
    <div className="device">
      {loading && <div className="startup" role="status"><Wordmark /><p>Loading NOUR…</p></div>}
      {!loading && error && <div className="startup">
        <Wordmark /><p role="alert">{error}</p>
        <button type="button" className="primary-button" onClick={() => {
          setError(''); setLoading(true); setAttempt(attempt + 1);
        }}>Try again</button>
      </div>}
      {!loading && !error && (home
        ? <BankingApp key={home.sessionVersion} initialData={home} onSignOut={() => { setViewSession(); setHome(null); }} />
        : <Login onSignIn={(data) => { setViewSession(data.sessionVersion); setHome(data); }} />)}
    </div>
  </div>;
}

createRoot(document.getElementById('root')!).render(<App />);
