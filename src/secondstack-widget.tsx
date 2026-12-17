import { useEffect, useRef, useState } from 'react';
import { errorMessage, isViewSession, request, useRead } from './api';
import { northwindCall, type HomeResponse } from '../shared/contracts';
import './secondstack-widget.css';

type Widget = HTMLElement & {
  newConversation?: () => void;
  send?: (text: string) => void;
  configure(options: {
    getToken: () => Promise<string>;
    theme: { colorScheme: string; accent: string; radius: string };
    texts: { title: string };
    starterPrompts: string[];
    customCss?: string;
  }): void;
};

// The widget has no tab limit, so hide all but the five newest. An older chat reopened from history
// keeps its tab and takes the place of the fifth. Every chat stays in the widget's history.
const recentTabsCss = `
  .ss-tab:nth-last-child(n+6):not(:has([aria-selected=true])) { display: none; }
  .ss-tabs:has(.ss-tab:nth-last-child(n+6) [aria-selected=true]) .ss-tab:nth-last-child(5) { display: none; }
`;

// The widget sends no event when it has loaded, and a question sent before then can join the last open chat.
// Loading takes about 150 ms after the token arrives, so wait well past that before enabling Send.
const loadWaitMs = 1500;

type WidgetEvent = { kind?: string; sessionId?: string; turnId?: string; text?: string; status?: string };
type PendingQuestion = { text: string; newSessionId?: string; sessionId?: string; turnId?: string };

let widgetScript: Promise<void> | undefined;
function loadWidget(scriptUrl: string) {
  if (customElements.get('secondstack-agent')) return Promise.resolve();
  widgetScript ??= new Promise<void>((resolve, reject) => {
    const script = document.createElement('script');
    const fail = () => {
      script.remove();
      widgetScript = undefined;
      reject(new Error('Couldn’t load the SecondStack widget.'));
    };
    script.src = scriptUrl;
    script.async = true;
    script.onload = () => customElements.get('secondstack-agent') ? resolve() : fail();
    script.onerror = fail;
    document.head.append(script);
  });
  return widgetScript;
}

function NorthwindActivity() {
  const { data, error, reload } = useRead<unknown>('/api/secondstack/northwind-call');
  const result = northwindCall.nullable().safeParse(data);
  const call = result.data;
  const status = result.success ? 'No recent requests.' : 'Northwind diagnostics are temporarily unavailable.';

  return <>
    <p>Latest request for this demo account across all chats.</p>
    <div aria-live="polite">
      {call ? <>
        <p className={call.status >= 400 ? 'northwind-call-error' : undefined}>
          HTTP {call.status}{call.reason && ` · ${call.reason}`}
        </p>
        <p>GET {call.path} · <time dateTime={call.time}>{new Date(call.time).toLocaleString()}</time></p>
      </> : <p>{error ?? (data === undefined ? 'Loading…' : status)}</p>}
    </div>
    <button type="button" className="text-link" onClick={reload}>Refresh activity</button>
  </>;
}

export function SecondStackWidget({ config, sessionVersion, initialDraft }: {
  config: NonNullable<HomeResponse['secondStackWidget']>;
  sessionVersion: string;
  initialDraft?: string;
}) {
  const host = useRef<HTMLDivElement>(null);
  const widgetRef = useRef<Widget | null>(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [showActivity, setShowActivity] = useState(false);
  const [draft, setDraft] = useState(initialDraft ?? '');
  const [ready, setReady] = useState(false);
  const [sent, setSent] = useState(false);
  const [sendFailed, setSendFailed] = useState(false);
  const [joinedOldChat, setJoinedOldChat] = useState(false);
  const pending = useRef<PendingQuestion | null>(null);
  const { scriptUrl, applicationId, agentId } = config;
  useEffect(() => {
    const controller = new AbortController();
    let widget: Widget | undefined;
    let tokenRequest = 0;
    let loadTimer: number | undefined;
    setReady(false);
    // A question that never reached SecondStack went with the old widget, so show the form again.
    if (pending.current && !pending.current.turnId) {
      pending.current = null;
      setSent(false);
    }
    loadWidget(scriptUrl).then(() => {
      if (controller.signal.aborted || !host.current) return;
      widget = document.createElement('secondstack-agent') as Widget;
      if (initialDraft && (typeof widget.send !== 'function' || typeof widget.newConversation !== 'function')) {
        setError('This widget version cannot send a prepared question.');
        return;
      }
      widgetRef.current = widget;
      widget.setAttribute('application', applicationId);
      widget.setAttribute('agent', agentId);
      widget.setAttribute('mode', 'inline');
      // Follow only the prepared question. If it fails, bring the form back with the customer's edits.
      const onEvent = (name: string, handle: (question: PendingQuestion, detail: WidgetEvent) => void) =>
        widget!.addEventListener(`secondstack:${name}`, event => {
          if (!controller.signal.aborted && pending.current) handle(pending.current, (event as CustomEvent<WidgetEvent>).detail ?? {});
        });
      const isReply = (question: PendingQuestion, detail: WidgetEvent) =>
        question.turnId !== undefined && question.turnId === detail.turnId && question.sessionId === detail.sessionId;
      onEvent('session-created', (question, { sessionId }) => { question.newSessionId ??= sessionId; });
      onEvent('message-sent', (question, { sessionId, turnId, text }) => {
        if (question.turnId || text !== question.text) return;
        Object.assign(question, { sessionId, turnId });
        setSent(true);
        setSendFailed(false);
        setJoinedOldChat(question.newSessionId !== sessionId);
      });
      onEvent('turn-completed', (question, detail) => { if (isReply(question, detail)) pending.current = null; });
      onEvent('turn-failed', (question, detail) => {
        if (!isReply(question, detail)) return;
        pending.current = null;
        if (detail.status === 'cancelled') return;
        setSent(false);
        setSendFailed(true);
      });
      // Other kinds, such as history, voice or a dropped stream, don't mean the question failed. Token and
      // rate-limit errors can come from another request, so the question stays tracked in case it still goes through.
      onEvent('error', (question, { kind }) => {
        if (question.turnId || !['send', 'token', 'rate_limited'].includes(kind ?? '')) return;
        setSent(false);
        setSendFailed(true);
      });
      host.current.append(widget);
      widget.configure({
        getToken: async () => {
          if (controller.signal.aborted || !isViewSession(sessionVersion)) {
            throw new DOMException('The demo session changed.', 'AbortError');
          }
          const requestId = ++tokenRequest;
          try {
            const { token } = await request('/api/secondstack/client-token', { method: 'POST', signal: controller.signal });
            if (!controller.signal.aborted && requestId === tokenRequest) {
              setError('');
              loadTimer ??= window.setTimeout(() => setReady(true), loadWaitMs);
            }
            return token;
          } catch (error) {
            if (!controller.signal.aborted && requestId === tokenRequest) {
              window.clearTimeout(loadTimer);
              loadTimer = undefined;
              setReady(false);
              setError(errorMessage(error, 'Couldn’t connect to the Northwind demo.'));
            }
            throw error;
          }
        },
        theme: { colorScheme: 'light', accent: '#103B32', radius: '12px' },
        texts: { title: initialDraft ? 'Noura' : 'Northwind assistant' },
        starterPrompts: initialDraft ? [] : ['What’s my balance?', 'Show my recent transactions'],
        customCss: recentTabsCss,
      });
    }).catch(error => {
      if (!controller.signal.aborted) setError(errorMessage(error, 'Couldn’t load the SecondStack widget.'));
    });
    return () => {
      controller.abort();
      window.clearTimeout(loadTimer);
      widgetRef.current = null;
      widget?.remove();
    };
  }, [scriptUrl, applicationId, agentId, sessionVersion, attempt, initialDraft]);

  return <main className="secondstack-chat">
    <header>
      <h1>Ask Noura</h1>
      <p>{initialDraft ? 'Live chat · Demo data' : 'Northwind demo · Sample account data'}</p>
    </header>
    {!initialDraft && <details className="northwind-call" onToggle={event => setShowActivity(event.currentTarget.open)}>
      <summary>Northwind account activity</summary>
      {showActivity && <NorthwindActivity />}
    </details>}
    {initialDraft && !sent && <form className="secondstack-draft" onSubmit={event => {
      event.preventDefault();
      const widget = widgetRef.current;
      if (!ready || !draft.trim() || !isViewSession(sessionVersion) || !widget?.send || !widget.newConversation) return;
      const text = draft.trim();
      pending.current = { text };
      setSendFailed(false);
      setJoinedOldChat(false);
      widget.newConversation();
      widget.send(text);
      setSent(true);
    }}>
      <label htmlFor="secondstack-draft">Review your message to Noura</label>
      <textarea id="secondstack-draft" rows={5} maxLength={4000} value={draft} onChange={event => setDraft(event.target.value)} />
      {sendFailed && <p className="inline-error" role="alert">Noura couldn’t answer. Your message is saved here, so you can try again.</p>}
      <div>
        <button className="primary-button" disabled={!ready || !draft.trim()}>{ready || error ? 'Send to Noura' : 'Connecting…'}</button>
      </div>
    </form>}
    {joinedOldChat && <p className="secondstack-notice" role="status">Your question was added to an earlier chat. To ask it separately, select + and send it again.</p>}
    {error && <p className="inline-error" role="alert">{error}{' '}
      <button className="text-link" onClick={() => { setError(''); setAttempt(value => value + 1); }}>Retry</button>
    </p>}
    <div className="secondstack-widget" ref={host} />
  </main>;
}
