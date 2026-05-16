import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../lib/db';
export function Popup() {
    const accounts = useLiveQuery(() => db.accounts.toArray(), []) ?? [];
    const checkpoints = useLiveQuery(() => db.checkpoints.toArray(), []) ?? [];
    const [token, setToken] = useState(null);
    useEffect(() => {
        chrome.storage.local.get('lmToken').then((r) => setToken(r.lmToken ?? null));
    }, []);
    function openOptions() {
        chrome.runtime.openOptionsPage();
    }
    const reconcilable = accounts.filter((a) => a.reconcilable);
    return (_jsxs("div", { style: { padding: 14 }, children: [_jsxs("div", { className: "row between", style: { marginBottom: 10 }, children: [_jsx("strong", { children: "LM Reconcile" }), _jsx("button", { onClick: openOptions, children: "Open" })] }), !token && _jsx("div", { className: "muted small", children: "No token configured." }), token && (_jsxs("div", { className: "stack small", children: [_jsxs("div", { children: [_jsx("span", { className: "muted", children: "Accounts: " }), accounts.length, " (", reconcilable.length, " reconcilable)"] }), _jsxs("div", { children: [_jsx("span", { className: "muted", children: "Checkpoints: " }), checkpoints.length] }), _jsx("div", { className: "muted", children: "Click Open for the full reconciliation view." })] }))] }));
}
