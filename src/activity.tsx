import { useState, type FormEvent } from 'react';
import { ChevronLeft, ChevronRight, Search, SlidersHorizontal } from 'lucide-react';
import { categories, categoryNames, type Category } from '../shared/categories';
import { currencies, transactionTypes, typeLabels, type Account, type ActivityResponse, type Transaction } from '../shared/ledger';
import { useRead } from './api';
import { aed, dayLabel, PageHeading, postingDay, ReadStatus, TransactionRow } from './ledger-ui';
import { href } from './navigation';

const quickViews = [
  { label: 'All', scope: '', type: '' }, { label: 'Largest', scope: 'largest', type: '' },
  { label: 'Refunds', scope: '', type: 'refund' }, { label: 'Fees', scope: '', type: 'fee' },
  { label: 'Recurring', scope: 'recurring', type: '' },
];

function amountToMinor(value: string) {
  if (!value) return '';
  const [whole, fraction = ''] = value.split('.');
  return String(Number(whole || '0') * 100 + Number(fraction.padEnd(2, '0')));
}

function Filters({ params, accounts }: { params: URLSearchParams; accounts: Account[] }) {
  const [category, setCategory] = useState(params.get('category') ?? '');
  const [subcategory, setSubcategory] = useState(params.get('subcategory') ?? '');
  const selected = (key: string) => params.get(key) ?? '';
  const minimum = selected('minMinor');
  const maximum = selected('maxMinor');

  function apply(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget)) as Record<string, string>;
    const next = { ...Object.fromEntries(params), ...values, page: '',
      minMinor: amountToMinor(values.minMinor), maxMinor: amountToMinor(values.maxMinor) };
    window.location.hash = href('activity', next);
  }

  return <form className="ledger-panel filter-grid" onSubmit={apply}>
    <label>From <input aria-label="From" name="start" type="date" defaultValue={selected('start')} /></label>
    <label>To <input aria-label="To" name="end" type="date" defaultValue={selected('end')} /></label>
    <label>Account <select name="accountId" defaultValue={selected('accountId')}>
      <option value="">All accounts</option>{accounts.map((account) => <option key={account.accountId} value={account.accountId}>{account.name}</option>)}
    </select></label>
    <label>Currency <select name="currency" defaultValue={selected('currency')}>
      <option value="">All currencies</option>{currencies.map((currency) => <option key={currency}>{currency}</option>)}
    </select></label>
    <label>Category <select name="category" value={category} onChange={(event) => { setCategory(event.target.value); setSubcategory(''); }}>
      <option value="">All categories</option>{categoryNames.map((option) => <option key={option}>{option}</option>)}
    </select></label>
    <label>Subcategory <select name="subcategory" value={subcategory} disabled={!category} onChange={(event) => setSubcategory(event.target.value)}>
      <option value="">All subcategories</option>{categories[category as Category]?.map((option) => <option key={option}>{option}</option>)}
    </select></label>
    {!category && <input type="hidden" name="subcategory" value="" />}
    <label>Type <select name="type" defaultValue={selected('type')}>
      <option value="">All types</option>{transactionTypes.map((type) => <option key={type} value={type}>{typeLabels[type]}</option>)}
    </select></label>
    <label>Status <select name="status" defaultValue={selected('status')}>
      <option value="">All statuses</option><option value="completed">Completed</option><option value="pending">Pending</option>
    </select></label>
    <label>Min. AED <input name="minMinor" type="number" min="0" max="99999999" step="0.01" defaultValue={minimum ? Number(minimum) / 100 : ''} /></label>
    <label>Max. AED <input name="maxMinor" type="number" min="0" max="99999999" step="0.01" defaultValue={maximum ? Number(maximum) / 100 : ''} /></label>
    <label className="full-width">Sort by <select name="sort" defaultValue={selected('sort') || (selected('scope') === 'largest' ? 'largest' : 'newest')}>
      <option value="newest">Newest first</option><option value="oldest">Oldest first</option>
      <option value="largest">Highest amount</option><option value="smallest">Lowest amount</option>
    </select></label>
    <button className="primary-button full-width" type="submit">Apply filters</button>
  </form>;
}

function Groups({ rows, byAmount, back }: { rows: Transaction[]; byAmount: boolean; back: string }) {
  const groups = new Map<string, Transaction[]>();
  for (const row of rows) {
    const day = byAmount ? '' : postingDay(row);
    const group = groups.get(day) ?? [];
    group.push(row);
    groups.set(day, group);
  }
  return Array.from(groups, ([day, group]) => <section className="transaction-group" key={day}>
    {day && <h2 className="group-date">{dayLabel(day)}</h2>}
    <div className="ledger-panel transaction-list">
      {group.map((row) => <TransactionRow row={row} key={row.transactionId} back={back} />)}
    </div>
  </section>);
}

export function Activity({ query, accounts }: { query: string; accounts: Account[] }) {
  const params = new URLSearchParams(query);
  const current = Object.fromEntries(params);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const { data, error, reload } = useRead<ActivityResponse>(`/api/activity?${params}`);
  const back = href('activity', current);

  function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = String(new FormData(event.currentTarget).get('search')).trim();
    window.location.hash = href('activity', { ...current, search: value, page: '' });
  }

  const summaryType = current.type === 'refund' && current.scope === 'spending' ? 'refunds' : current.scope;
  const scopeTotals = { spending: data?.totals.spendingMinor, income: data?.totals.incomeMinor,
    outflows: data?.totals.outflowsMinor, refunds: data?.totals.refundsMinor };
  const scopedLabels = { spending: 'Net spending', income: 'Income', outflows: 'Outflows including fees', refunds: 'Completed refunds' };
  const scopeTotal = scopeTotals[summaryType as keyof typeof scopeTotals];
  const activeFilters = [current.accountId ? accounts.find((account) => account.accountId === current.accountId)?.name : '',
    current.category, current.subcategory, current.merchant, current.currency, current.start && dayLabel(current.start),
    current.end && dayLabel(current.end), current.status, current.minMinor && `From ${aed(Number(current.minMinor))}`,
    current.maxMinor && `Up to ${aed(Number(current.maxMinor))}`].filter(Boolean);

  return <>
    <PageHeading title="Activity"><a href={href('analytics')} className="text-link">Spending analytics <ChevronRight size={15} /></a></PageHeading>
    {current.category && <a className="text-link" href={href('noura', { category: current.category, start: current.start, end: current.end })}>Ask Noura about {current.category}</a>}
    <div className="activity-tools">
      <form className="search-form" key={current.search ?? ''} onSubmit={search}>
        <input aria-label="Search transactions" name="search" defaultValue={current.search} maxLength={120} placeholder="Search transactions" />
        <button type="submit" aria-label="Search"><Search size={18} /></button>
      </form>
      <button type="button" className="filter-toggle" aria-expanded={filtersOpen} onClick={() => setFiltersOpen(!filtersOpen)}>
        <SlidersHorizontal size={17} />Filters
      </button>
    </div>
    {filtersOpen && <Filters key={query} params={params} accounts={accounts} />}
    <nav className="quick-views" aria-label="Activity views">
      {quickViews.map(({ label, scope, type }) => <a key={label}
        aria-current={(current.scope ?? '') === scope && (current.type ?? '') === type ? 'page' : undefined}
        href={href('activity', { ...current, scope, type, sort: '', page: '' })}>{label}</a>)}
    </nav>
    <div className="filter-context">
      {activeFilters.length > 0 && <p>{activeFilters.join(' · ')}</p>}
      {Boolean(query) && <a className="text-link" href={href('activity')}>Clear filters</a>}
    </div>
    {!data ? <ReadStatus error={error} onRetry={reload} /> : <>
      <div className="activity-result" aria-live="polite">
        {scopeTotal !== undefined && <div><span>{scopedLabels[summaryType as keyof typeof scopedLabels]}</span>
          <strong>{aed(scopeTotal)}</strong></div>}
        <p>{data.count} {data.count === 1 ? 'transaction' : 'transactions'}</p>
      </div>
      {data.count > 0 ? <Groups rows={data.transactions} back={back}
        byAmount={['largest', 'smallest'].includes(current.sort ?? current.scope)} />
        : <p className="ledger-panel ledger-state">No transactions match these filters.</p>}
      {data.pages > 1 && <nav className="pagination" aria-label="Transaction pages">
        {data.page > 1 && <a href={href('activity', { ...current, page: String(data.page - 1) })}><ChevronLeft size={16} />Previous</a>}
        <span>Page {data.page} of {data.pages}</span>
        {data.page < data.pages && <a href={href('activity', { ...current, page: String(data.page + 1) })}>Next<ChevronRight size={16} /></a>}
      </nav>}
    </>}
  </>;
}
