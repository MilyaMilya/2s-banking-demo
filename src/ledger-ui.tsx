import type { ReactNode } from 'react';
import { ArrowLeft, ChevronRight } from 'lucide-react';
import { formatAmount } from '../shared/contracts';
import { typeLabels, type BalancePoint, type Breakdown, type DateRange, type Transaction } from '../shared/ledger';
import { href } from './navigation';

const formatDay = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Dubai' });
export function dayLabel(day: string) {
  const date = new Date(`${day.slice(0, 10)}T00:00:00Z`);
  return Number.isFinite(+date) ? formatDay.format(date) : day;
}
export const rangeLabel = ({ start, end }: DateRange) => start === end ? dayLabel(start) : `${dayLabel(start)} – ${dayLabel(end)}`;
export const aed = (minor: number) => `AED ${formatAmount(minor)}`;
export const postingDay = (transaction: Transaction) => transaction.postingDate ?? transaction.transactionDate.slice(0, 10);

export function PageHeading({ title, back, children }: { title: string; back?: string; children?: ReactNode }) {
  return <header className="ledger-heading">
    {back && <a href={back} className="back-link"><ArrowLeft size={16} aria-hidden="true" />Back</a>}
    <h1>{title}</h1>
    {children && <div className="ledger-intro">{children}</div>}
  </header>;
}

export function ReadStatus({ error, onRetry }: { error?: string; onRetry: () => void }) {
  return error ? <div className="ledger-panel ledger-state" role="alert"><p>{error}</p>
    <button type="button" className="text-link" onClick={onRetry}>Try again</button>
  </div> : <p className="ledger-state" role="status">Loading…</p>;
}

export function Sparkline({ history }: { history: BalancePoint[] }) {
  if (history.length < 2) return null;
  const high = Math.max(...history.map(({ amountMinor }) => amountMinor));
  const low = Math.min(...history.map(({ amountMinor }) => amountMinor));
  const range = high - low;
  const points = history.map(({ amountMinor }, index) => `${index * 240 / (history.length - 1)},${range ? 39 - 33 * (amountMinor - low) / range : 23}`).join(' ');
  return <figure className="sparkline">
    <svg viewBox="-2 0 244 45" role="img" aria-label="Posted balance trend" preserveAspectRatio="none">
      <polygon points={`0,45 ${points} 240,45`} fill="currentColor" opacity=".15" />
      <polyline points={points} fill="none" stroke="currentColor" strokeWidth="1.4" vectorEffect="non-scaling-stroke" />
    </svg>
    <figcaption><span>{dayLabel(history[0].date)}</span><span>{dayLabel(history.at(-1)!.date)}</span></figcaption>
  </figure>;
}

export function Bars({ rows, link, label }: { rows: Breakdown[]; link: (name: string) => string; label: string }) {
  if (!rows.length) return <p className="muted-copy">No posted spending in this period.</p>;
  const max = Math.max(...rows.map(({ amountMinor }) => Math.abs(amountMinor)), 1);
  return <ul className="bar-list" aria-label={label}>
    {rows.map(({ name, amountMinor }) => <li key={name}>
      <a className="bar-row" href={link(name)}>
        <span>{name}</span><strong>{aed(amountMinor)}</strong>
        <span className="bar-track" aria-hidden="true"><span style={{ width: `${Math.abs(amountMinor) * 100 / max}%` }} /></span>
      </a>
    </li>)}
  </ul>;
}

export function TransactionRow({ row, back }: { row: Transaction; back?: string }) {
  const initials = row.merchantName.split(/\s+/).slice(0, 2).map((word) => word[0]).join('').toUpperCase();
  const sign = row.direction === 'credit' ? '+' : '−';
  return <a className="transaction-row" href={href('transaction', { id: row.transactionId, back })}>
    <span className="merchant-icon" aria-hidden="true">{initials}</span>
    <span className="transaction-description"><strong>{row.merchantName}</strong>
      <span>{row.transactionType === 'refund' ? 'Refund' : row.category ?? typeLabels[row.transactionType]}</span>
      <span>{dayLabel(postingDay(row))}{row.status === 'pending' ? ' · Pending' : ''}</span>
    </span>
    <span className={`transaction-amount ${row.direction === 'credit' ? 'credit' : ''}`}>
      <strong>{sign}{aed(row.amountAedMinor)}</strong>
      {row.currency !== 'AED' && <span>{row.currency} {formatAmount(row.amountMinor)}</span>}
    </span>
    <ChevronRight size={14} aria-hidden="true" />
  </a>;
}
