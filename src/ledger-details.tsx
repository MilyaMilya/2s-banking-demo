import { useState, type FormEvent } from 'react';
import { ChevronRight, Landmark, MessageCircle } from 'lucide-react';
import { categories, categoryNames, type Category } from '../shared/categories';
import { formatAmount } from '../shared/contracts';
import { typeLabels, type Account, type AccountDetails, type Transaction, type TransactionDetails } from '../shared/ledger';
import { errorMessage, request, sendJson, useRead } from './api';
import { aed, dayLabel, PageHeading, ReadStatus, Sparkline, TransactionRow } from './ledger-ui';
import { href } from './navigation';

export function AccountRow({ account, balanceHidden = false }: { account: Account; balanceHidden?: boolean }) {
  return <a className="account-row" href={href('account', { id: account.accountId })}>
    <span className="merchant-icon" aria-hidden="true"><Landmark size={16} /></span>
    <span><strong>{account.name}</strong><small>•• {account.lastFour}</small></span>
    <b>{balanceHidden ? '••••' : aed(account.availableMinor)}</b><ChevronRight size={15} aria-hidden="true" />
  </a>;
}

export function Accounts({ accounts }: { accounts: Account[] }) {
  return <>
    <PageHeading title="Accounts" back={href('home')}>Available balances in AED</PageHeading>
    <div className="ledger-panel transaction-list">{accounts.map((account) => <AccountRow account={account} key={account.accountId} />)}</div>
  </>;
}

export function AccountView({ id }: { id: string }) {
  const { data, error, reload } = useRead<AccountDetails>(`/api/accounts/${encodeURIComponent(id)}`);
  return <>
    <PageHeading title={data?.account.name ?? 'Account'} back={href('accounts')}>
      {data && `Account •• ${data.account.lastFour}`}
    </PageHeading>
    {!data ? <ReadStatus error={error} onRetry={reload} /> : <>
      <section className="ledger-panel ledger-total">
        <h2>Available balance</h2><strong>{aed(data.account.availableMinor)}</strong>
        <p>Includes holds for pending debits</p>
        <Sparkline history={data.history} />
      </section>
      <section className="ledger-panel chart-panel">
        <h2>Balance details</h2>
        <dl className="detail-list">
          <div><dt>Opening balance</dt><dd>{aed(data.account.openingBalanceMinor)}</dd></div>
          <div><dt>Posted balance</dt><dd>{aed(data.account.balanceMinor)}</dd></div>
          <div><dt>Pending holds</dt><dd>{aed(data.account.pendingMinor)}</dd></div>
          {data.account.cardLastFour && <div><dt>Debit card</dt><dd>•• {data.account.cardLastFour}</dd></div>}
        </dl>
        <div className="ledger-actions">
          <a className="text-link" href={href('activity', { accountId: id })}>View account activity <ChevronRight size={15} /></a>
          <a className="text-link" href={href('noura', { accountId: id })}><MessageCircle size={15} />Ask Noura</a>
        </div>
      </section>
    </>}
  </>;
}

function CategoryEditor({ row, onSaved }: { row: Transaction; onSaved: () => void }) {
  const [category, setCategory] = useState(row.category ?? '');
  const [subcategory, setSubcategory] = useState(row.subcategory ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const changed = row.category !== row.originalCategory || row.subcategory !== row.originalSubcategory;
  const modified = category !== row.category || subcategory !== row.subcategory;
  const subcategories = categories[category as Category] ?? [];

  async function save(restore: boolean) {
    setBusy(true);
    setError('');
    try {
      const path = `/api/activity/${encodeURIComponent(row.transactionId)}/category`;
      if (restore) await request(path, { method: 'DELETE' });
      else await sendJson(path, 'PATCH', { category, subcategory });
      onSaved();
    } catch (error) {
      setError(errorMessage(error, 'Couldn’t save the category. Please try again.'));
      setBusy(false);
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void save(false);
  }

  return <form className="ledger-panel chart-panel category-editor" onSubmit={submit}>
    <h2>Spending category</h2>
    <div className="filter-grid">
      <label className="full-width">Category<select value={category} required disabled={busy} onChange={(event) => {
        setCategory(event.target.value);
        setSubcategory('');
      }}>{categoryNames.map((name) => <option key={name}>{name}</option>)}</select></label>
      <label className="full-width">Subcategory<select value={subcategory} required disabled={busy}
        onChange={(event) => setSubcategory(event.target.value)}>
        <option value="" disabled>Choose a subcategory</option>{subcategories.map((name) => <option key={name}>{name}</option>)}
      </select></label>
    </div>
    <p className="muted-copy">Bank category: {row.originalCategory} · {row.originalSubcategory}</p>
    {error && <p className="inline-error" role="alert">{error}</p>}
    <button className="primary-button" type="submit" disabled={busy || !modified || !subcategory}>Save category</button>
    {changed && <button className="text-link" type="button" disabled={busy} onClick={() => void save(true)}>Restore bank category</button>}
  </form>;
}

export function TransactionView({ id, back, onEdited }: { id: string; back: string; onEdited: () => void }) {
  const { data, error, reload } = useRead<TransactionDetails>(`/api/activity/${encodeURIComponent(id)}`);
  const [saved, setSaved] = useState(false);
  const row = data?.transaction;
  return <>
    <PageHeading title={row?.merchantName ?? 'Transaction'} back={back}>{row?.description}</PageHeading>
    {!row || !data ? <ReadStatus error={error} onRetry={reload} /> : <>
      <section className="ledger-panel ledger-total">
        <p>{typeLabels[row.transactionType]} · {row.status === 'pending' ? 'Pending' : 'Completed'}</p>
        <strong>{row.direction === 'credit' ? '+' : '−'}{row.currency} {formatAmount(row.amountMinor)}</strong>
        {row.currency !== 'AED' && <p>{aed(row.amountAedMinor)} at the demo rate of AED {row.exchangeRateToAed} per {row.currency}</p>}
      </section>
      <section className="ledger-panel chart-panel">
        <h2>Transaction details</h2>
        <dl className="detail-list">
          <div><dt>Transaction date</dt><dd>{dayLabel(row.transactionDate)}</dd></div>
          <div><dt>Posting date</dt><dd>{row.postingDate ? dayLabel(row.postingDate) : 'Awaiting posting'}</dd></div>
          <div><dt>Account</dt><dd><a href={href('account', { id: row.accountId })}>{data.account.name} •• {data.account.lastFour}</a></dd></div>
          {row.cardId && data.account.cardLastFour && <div><dt>Debit card</dt><dd>•• {data.account.cardLastFour}</dd></div>}
          <div><dt>Location</dt><dd>{row.city}, {row.country}</dd></div>
        </dl>
        <a className="text-link" href={href('noura', { transactionId: id })}><MessageCircle size={15} />Ask Noura</a>
      </section>
      {saved && <p className="category-saved" role="status">Category updated.</p>}
      {row.originalCategory && <CategoryEditor row={row} onSaved={() => { setSaved(true); reload(); onEdited(); }} />}
      {!!data.related.length && <section className="related-transactions">
        <h2>Related transactions</h2>
        <div className="ledger-panel transaction-list">
          {data.related.map((item) => <TransactionRow key={item.transactionId} row={item}
            back={href('transaction', { id, back: back.startsWith('#/transaction') ? href('activity') : back })} />)}
        </div>
      </section>}
    </>}
  </>;
}
