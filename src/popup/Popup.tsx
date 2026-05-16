import { useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../lib/db';

export function Popup() {
  const accounts = useLiveQuery(() => db.accounts.toArray(), []) ?? [];
  const checkpoints = useLiveQuery(() => db.checkpoints.toArray(), []) ?? [];
  const [token, setToken] = useState<string | null>(null);

  useEffect(() => {
    chrome.storage.local.get('lmToken').then((r) => setToken(r.lmToken ?? null));
  }, []);

  function openOptions() {
    chrome.runtime.openOptionsPage();
  }

  const reconcilable = accounts.filter((a) => a.reconcilable);

  return (
    <div style={{ padding: 14 }}>
      <div className="row between" style={{ marginBottom: 10 }}>
        <strong>LM Reconcile</strong>
        <button onClick={openOptions}>Open</button>
      </div>
      {!token && <div className="muted small">No token configured.</div>}
      {token && (
        <div className="stack small">
          <div>
            <span className="muted">Accounts: </span>
            {accounts.length} ({reconcilable.length} reconcilable)
          </div>
          <div>
            <span className="muted">Checkpoints: </span>
            {checkpoints.length}
          </div>
          <div className="muted">Click Open for the full reconciliation view.</div>
        </div>
      )}
    </div>
  );
}
