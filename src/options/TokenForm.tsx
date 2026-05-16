import { useState } from 'react';

export function TokenForm({ onSaved }: { onSaved: (token: string) => void }) {
  const [value, setValue] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function save() {
    setBusy(true);
    setErr(null);
    try {
      const r = await fetch('https://dev.lunchmoney.app/v1/me', {
        headers: { Authorization: `Bearer ${value.trim()}` },
      });
      if (!r.ok) throw new Error(`Token rejected (${r.status})`);
      await chrome.storage.local.set({ lmToken: value.trim() });
      onSaved(value.trim());
    } catch (e) {
      setErr(String(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="card">
      <div className="stack">
        <div>
          Paste a Lunch Money API token. Generate one at{' '}
          <a href="https://my.lunchmoney.app/developers" target="_blank" rel="noreferrer">
            my.lunchmoney.app/developers
          </a>
          . Stored in chrome.storage.local only.
        </div>
        <input
          type="password"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="LM access token"
          style={{ width: '100%' }}
        />
        <div className="row">
          <button className="primary" onClick={save} disabled={busy || !value.trim()}>
            {busy ? 'Verifying…' : 'Save token'}
          </button>
        </div>
        {err && <div className="danger small">{err}</div>}
      </div>
    </div>
  );
}
