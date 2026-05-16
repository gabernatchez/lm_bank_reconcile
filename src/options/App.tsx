import { useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, upsertAccounts } from '../lib/db';
import { lm, type MeResponse } from '../lib/lunchmoney';
import { reconcileAccount } from '../lib/reconcile';
import type { Account, ReconcileResult } from '../lib/types';
import { TokenForm } from './TokenForm';
import { AccountRow } from './AccountRow';

export function App() {
  const [token, setToken] = useState<string | null>(null);
  const [me, setMe] = useState<MeResponse | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<Record<string, ReconcileResult>>({});

  const accounts = useLiveQuery(() => db.accounts.toArray(), []) ?? [];

  useEffect(() => {
    chrome.storage.local.get('lmToken').then((r) => setToken(r.lmToken ?? null));
  }, []);

  async function syncAccounts() {
    setSyncing(true);
    setError(null);
    try {
      const m = await lm.me();
      setMe(m);
      const fetched = await lm.fetchAccounts();
      await upsertAccounts(fetched);
    } catch (e) {
      setError(String(e));
    } finally {
      setSyncing(false);
    }
  }

  async function reconcileAll() {
    setSyncing(true);
    setError(null);
    try {
      const next: Record<string, ReconcileResult> = {};
      for (const acc of accounts) {
        if (!acc.reconcilable) continue;
        const key = `${acc.source}:${acc.id}`;
        next[key] = await reconcileAccount(acc);
      }
      setResults(next);
    } catch (e) {
      setError(String(e));
    } finally {
      setSyncing(false);
    }
  }

  if (!token) {
    return (
      <div className="container">
        <h1>Lunch Money Reconcile</h1>
        <TokenForm onSaved={(t) => setToken(t)} />
      </div>
    );
  }

  const grouped = groupByInstitution(accounts);

  return (
    <div className="container">
      <h1>Lunch Money Reconcile</h1>

      <div className="card">
        <div className="row between">
          <div>
            {me ? (
              <span className="muted small">
                {me.user_name} · {me.budget_name} · base {me.primary_currency.toUpperCase()}
              </span>
            ) : (
              <span className="muted small">Token saved. Sync accounts to begin.</span>
            )}
          </div>
          <div className="row">
            <button onClick={syncAccounts} disabled={syncing}>
              {syncing ? 'Working…' : 'Sync accounts'}
            </button>
            <button className="primary" onClick={reconcileAll} disabled={syncing || accounts.length === 0}>
              Reconcile all
            </button>
            <button
              onClick={async () => {
                await chrome.storage.local.remove('lmToken');
                setToken(null);
              }}
            >
              Clear token
            </button>
          </div>
        </div>
        {error && <div className="danger small" style={{ marginTop: 8 }}>{error}</div>}
      </div>

      {accounts.length === 0 && (
        <div className="card muted">No accounts loaded yet. Click "Sync accounts".</div>
      )}

      {Object.entries(grouped).map(([inst, accs]) => (
        <div key={inst} className="card">
          <h2>{inst}</h2>
          <table>
            <thead>
              <tr>
                <th>Account</th>
                <th>Type</th>
                <th className="num">Current balance</th>
                <th className="num">Last checkpoint</th>
                <th className="num">Drift</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {accs.map((acc) => (
                <AccountRow
                  key={`${acc.source}:${acc.id}`}
                  account={acc}
                  result={results[`${acc.source}:${acc.id}`]}
                />
              ))}
            </tbody>
          </table>
        </div>
      ))}
    </div>
  );
}

function groupByInstitution(accounts: Account[]): Record<string, Account[]> {
  const out: Record<string, Account[]> = {};
  for (const a of accounts) {
    const k = a.institution || 'Other';
    (out[k] ??= []).push(a);
  }
  for (const k of Object.keys(out)) {
    out[k].sort((a, b) => a.displayName.localeCompare(b.displayName));
  }
  return out;
}
