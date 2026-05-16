import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState } from 'react';
export function TokenForm({ onSaved }) {
    const [value, setValue] = useState('');
    const [busy, setBusy] = useState(false);
    const [err, setErr] = useState(null);
    async function save() {
        setBusy(true);
        setErr(null);
        try {
            const r = await fetch('https://dev.lunchmoney.app/v1/me', {
                headers: { Authorization: `Bearer ${value.trim()}` },
            });
            if (!r.ok)
                throw new Error(`Token rejected (${r.status})`);
            await chrome.storage.local.set({ lmToken: value.trim() });
            onSaved(value.trim());
        }
        catch (e) {
            setErr(String(e));
        }
        finally {
            setBusy(false);
        }
    }
    return (_jsx("div", { className: "card", children: _jsxs("div", { className: "stack", children: [_jsxs("div", { children: ["Paste a Lunch Money API token. Generate one at", ' ', _jsx("a", { href: "https://my.lunchmoney.app/developers", target: "_blank", rel: "noreferrer", children: "my.lunchmoney.app/developers" }), ". Stored in chrome.storage.local only."] }), _jsx("input", { type: "password", value: value, onChange: (e) => setValue(e.target.value), placeholder: "LM access token", style: { width: '100%' } }), _jsx("div", { className: "row", children: _jsx("button", { className: "primary", onClick: save, disabled: busy || !value.trim(), children: busy ? 'Verifying…' : 'Save token' }) }), err && _jsx("div", { className: "danger small", children: err })] }) }));
}
