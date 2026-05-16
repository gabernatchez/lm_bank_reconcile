import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useState } from 'react';
import { addCheckpoint } from '../lib/db';
function fmt(n, currency) {
    return new Intl.NumberFormat('en-CA', {
        style: 'currency',
        currency: currency.toUpperCase(),
    }).format(n);
}
export function AccountRow({ account, result }) {
    const [adding, setAdding] = useState(false);
    const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
    const [balance, setBalance] = useState('');
    const [note, setNote] = useState('');
    async function save() {
        const n = parseFloat(balance);
        if (Number.isNaN(n))
            return;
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
    return (_jsxs(_Fragment, { children: [_jsxs("tr", { style: { opacity: account.reconcilable ? 1 : 0.55 }, children: [_jsxs("td", { children: [_jsx("div", { children: account.name }), _jsxs("div", { className: "muted small", children: [account.source === 'asset' ? 'manual' : 'plaid', !account.reconcilable && ' · auto-recon disabled (0 balance)'] })] }), _jsxs("td", { className: "small muted", children: [account.type, account.subtype ? ` · ${account.subtype}` : ''] }), _jsx("td", { className: "num", children: fmt(account.currentBalance, account.currency) }), _jsx("td", { className: "num", children: cp ? (_jsxs(_Fragment, { children: [_jsx("div", { children: fmt(cp.balance, account.currency) }), _jsx("div", { className: "muted small", children: cp.date })] })) : (_jsx("span", { className: "muted small", children: "none" })) }), _jsx("td", { className: `num ${driftClass}`, children: drift === undefined ? (_jsx("span", { className: "muted small", children: "\u2014" })) : (_jsxs(_Fragment, { children: [_jsx("div", { children: fmt(drift, account.currency) }), result && cp && (_jsxs("div", { className: "muted small", children: [result.txCount, " tx \u00B7 \u03A3 ", fmt(result.txSum, account.currency)] }))] })) }), _jsx("td", { children: _jsx("button", { onClick: () => setAdding((s) => !s), children: adding ? 'Cancel' : 'Add checkpoint' }) })] }), adding && (_jsx("tr", { children: _jsx("td", { colSpan: 6, style: { background: '#f7f7f3' }, children: _jsxs("div", { className: "row", style: { gap: 12 }, children: [_jsxs("label", { className: "small", children: ["Statement date", ' ', _jsx("input", { type: "date", value: date, onChange: (e) => setDate(e.target.value) })] }), _jsxs("label", { className: "small", children: ["Statement balance", ' ', _jsx("input", { type: "number", step: "0.01", value: balance, onChange: (e) => setBalance(e.target.value), placeholder: "0.00" })] }), _jsxs("label", { className: "small", style: { flex: 1 }, children: ["Note", ' ', _jsx("input", { type: "text", value: note, onChange: (e) => setNote(e.target.value), placeholder: "optional", style: { width: '100%' } })] }), _jsx("button", { className: "primary", onClick: save, disabled: !balance.trim(), children: "Save" })] }) }) }))] }));
}
