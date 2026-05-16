import { useState } from 'react';
import { addCheckpoint } from '../lib/db';
import type { Account, ReconcileResult } from '../lib/types';

function fmt(n: number, currency: string): string {
  return new Intl.NumberFormat('en-CA', {
    style: 'currency',
    currency: currency.toUpperCase(),
  }).format(n);
}

export function AccountRow({ account, result }: { account: Account; result?: ReconcileResult }) {
  const [adding, setAdding] = useState(false);
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [balance, setBalance] = useState('');
  const [note, setNote] = useState('');

  async function save() {
    const n = parseFloat(balance);
    if (Number.isNaN(n)) return;
    await addCheckpoint({
      source: account.source,
      accountId: account.id,
      date,
      balance: n,
      note: note || undefined,
    });
    setAdding(false);
    setBalance('');
    setNote('');
  }

  const cp = result?.fromCheckpoint;
  const drift = result?.drift;
  const driftClass = drift === undefined ? '' : drift === 0 ? 'ok' : 'danger';

  return (
    <>
      <tr style={{ opacity: account.reconcilable ? 1 : 0.55 }}>
        <td>
          <div>{account.name}</div>
          <div className="muted small">
            {account.source === 'asset' ? 'manual' : 'plaid'}
            {!account.reconcilable && ' · auto-recon disabled (0 balance)'}
          </div>
        </td>
        <td className="small muted">
          {account.type}
          {account.subtype ? ` · ${account.subtype}` : ''}
        </td>
        <td className="num">{fmt(account.currentBalance, account.currency)}</td>
        <td className="num">
          {cp ? (
            <>
              <div>{fmt(cp.balance, account.currency)}</div>
              <div className="muted small">{cp.date}</div>
            </>
          ) : (
            <span className="muted small">none</span>
          )}
        </td>
        <td className={`num ${driftClass}`}>
          {drift === undefined ? (
            <span className="muted small">—</span>
          ) : (
            <>
              <div>{fmt(drift, account.currency)}</div>
              {result && cp && (
                <div className="muted small">
                  {result.txCount} tx · Σ {fmt(result.txSum, account.currency)}
                </div>
              )}
            </>
          )}
        </td>
        <td>
          <button onClick={() => setAdding((s) => !s)}>
            {adding ? 'Cancel' : 'Add checkpoint'}
          </button>
        </td>
      </tr>
      {adding && (
        <tr>
          <td colSpan={6} style={{ background: '#f7f7f3' }}>
            <div className="row" style={{ gap: 12 }}>
              <label className="small">
                Statement date{' '}
                <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
              </label>
              <label className="small">
                Statement balance{' '}
                <input
                  type="number"
                  step="0.01"
                  value={balance}
                  onChange={(e) => setBalance(e.target.value)}
                  placeholder="0.00"
                />
              </label>
              <label className="small" style={{ flex: 1 }}>
                Note{' '}
                <input
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="optional"
                  style={{ width: '100%' }}
                />
              </label>
              <button className="primary" onClick={save} disabled={!balance.trim()}>
                Save
              </button>
            </div>
          </td>
        </tr>
      )}
    </>
  );
}
