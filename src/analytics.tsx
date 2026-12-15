import { useState, type FormEvent } from 'react';
import { ChevronRight } from 'lucide-react';
import { periodOptions, type AnalyticsResponse, type Period } from '../shared/ledger';
import { useRead } from './api';
import { aed, Bars, dayLabel, PageHeading, rangeLabel, ReadStatus } from './ledger-ui';
import { href } from './navigation';

type Group = 'category' | 'merchant' | 'currency';

export function Analytics({ query, demoDate }: { query: string; demoDate: string }) {
  const params = new URLSearchParams(query);
  const { data, error, reload } = useRead<AnalyticsResponse>(`/api/spending/analytics?${params}`);
  const [customOpen, setCustomOpen] = useState(params.get('period') === 'custom');
  const [group, setGroup] = useState<Group>('category');

  function choose(period: string) {
    setCustomOpen(period === 'custom');
    if (period !== 'custom') window.location.hash = href('analytics', { period });
  }

  function applyCustom(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const { start, end } = Object.fromEntries(new FormData(event.currentTarget)) as Record<string, string>;
    window.location.hash = href('analytics', { period: 'custom', start, end });
  }

  const rows = data ? { category: data.categories, merchant: data.merchants, currency: data.currencies }[group] : [];
  const partial = data?.coverage && (data.coverage.start !== data.range.start || data.coverage.end !== data.range.end);
  const change = data?.previous ? data.previous.current.amountMinor - data.previous.amountMinor : null;
  const spendLink = (extra: Record<string, string> = {}) => href('activity', { ...data?.range, scope: 'spending', ...extra });
  return <>
    <PageHeading title="Spending" back={href('home')} />
    <label className="period-select">Period
      <select value={customOpen ? 'custom' : params.get('period') ?? 'three'} onChange={(event) => choose(event.target.value)}>
        {Object.entries(periodOptions).filter(([key]) => key !== 'twelve' || data?.hasTwelveMonths || params.get('period') === 'twelve')
          .map(([key, label]) => <option key={key} value={key as Period}>{label}</option>)}
      </select>
    </label>
    {customOpen && <form className="ledger-panel filter-grid" onSubmit={applyCustom}>
      <label>From<input name="start" type="date" required max={demoDate} defaultValue={params.get('start') ?? data?.range.start} /></label>
      <label>To<input name="end" type="date" required max={demoDate} defaultValue={params.get('end') ?? data?.range.end} /></label>
      <button type="submit" className="primary-button full-width">Apply range</button>
    </form>}
    {!data ? <ReadStatus error={error} onRetry={reload} /> : !data.coverage ? <section className="ledger-panel ledger-total">
      <p>{rangeLabel(data.range)}</p>
      <h2>Net spending unavailable</h2>
      <p>No transaction history for this period.</p>
    </section> : <>
      <section className="ledger-panel ledger-total">
        <p>{rangeLabel(data.range)}</p>
        <h2>Net spending</h2><strong>{aed(data.totals.spendingMinor)}</strong>
        <p>Completed purchases less refunds</p>
        {partial && <p>Available coverage: {rangeLabel(data.coverage)}</p>}
        {data.previous && change !== null && <p className="comparison-copy">
          {change === 0 ? 'Matches' : `${aed(Math.abs(change))} ${change > 0 ? 'more' : 'less'} than`} {rangeLabel(data.previous)}
          {data.previous.current.end !== data.range.end && `, using current-month spending through ${dayLabel(data.previous.current.end)}`}
        </p>}
        <a href={spendLink()} className="text-link">View spending transactions <ChevronRight size={15} /></a>
      </section>
      <section className="ledger-panel chart-panel" aria-labelledby="breakdown-heading">
        <h2 id="breakdown-heading">Spending breakdown</h2>
        <div className="quick-views" aria-label="Breakdown by">
          {(['category', 'merchant', 'currency'] as const).map((key) =>
            <button type="button" key={key} aria-pressed={group === key} onClick={() => setGroup(key)}>{key}</button>)}
        </div>
        <Bars rows={rows} label={`Spending by ${group}`} link={(name) => spendLink({ [group]: name })} />
      </section>
      <section className="ledger-panel chart-panel" aria-labelledby="trend-heading">
        <h2 id="trend-heading">Monthly trend</h2>
        <Bars rows={data.months} label="Monthly trend" link={(name) => {
          const month = data.months.find((item) => item.name === name)!;
          return spendLink({ start: month.start, end: month.end });
        }} />
      </section>
      <section className="ledger-panel chart-panel" aria-labelledby="cash-flow-heading">
        <h2 id="cash-flow-heading">Cash flow</h2>
        <dl className="detail-list">
          <div><dt>Income</dt><dd><a href={spendLink({ scope: 'income' })}>{aed(data.totals.incomeMinor)}</a></dd></div>
          <div><dt>Salary</dt><dd><a href={spendLink({ scope: 'income', type: 'salary' })}>{aed(data.totals.salaryMinor)}</a></dd></div>
          <div><dt>Incoming transfers</dt><dd><a href={spendLink({ scope: 'income', type: 'incoming-transfer' })}>{aed(data.totals.transfersInMinor)}</a></dd></div>
          <div><dt>Outflows including fees</dt><dd><a href={spendLink({ scope: 'outflows' })}>{aed(data.totals.outflowsMinor)}</a></dd></div>
          <div><dt>Bank fees</dt><dd><a href={spendLink({ scope: 'outflows', type: 'fee' })}>{aed(data.totals.feesMinor)}</a></dd></div>
          <div><dt>Refunds</dt><dd><a href={spendLink({ type: 'refund' })}>{aed(data.totals.refundsMinor)}</a></dd></div>
          <div><dt>Net cash flow</dt><dd>{aed(data.totals.cashFlowMinor)}</dd></div>
        </dl>
        <div className="ledger-actions">
          <a className="text-link" href={spendLink({ scope: 'largest' })}>Largest purchases <ChevronRight size={15} /></a>
          <a className="text-link" href={spendLink({ scope: 'recurring' })}>Recurring payments <ChevronRight size={15} /></a>
        </div>
      </section>
    </>}
  </>;
}
