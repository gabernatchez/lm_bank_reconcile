import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, upsertAccounts } from '../lib/db';
import { lm } from '../lib/lunchmoney';
import { reconcileAccount } from '../lib/reconcile';
import { TokenForm } from './TokenForm';
import { AccountRow } from './AccountRow';
export function App() {
    const [token, setToken] = useState(null);
    const [me, setMe] = useState(null);
    const [syncing, setSyncing] = useState(false);
    const [error, setError] = useState(null);
    const [results, setResults] = useState({});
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
        }
        catch (e) {
            setError(String(e));
        }
        finally {
            setSyncing(false);
        }
    }
    async function reconcileAll() {
        setSyncing(true);
        setError(null);
        try {
            const next = {};
            for (const acc of accounts) {
                if (!acc.reconcilable)
                    continue;
                const key = `${acc.source}:${acc.id}`;
                next[key] = await reconcileAccount(acc);
            }
            setResults(next);
        }
        catch (e) {
            setError(String(e));
        }
        finally {
            setSyncing(false);
        }
    }
    if (!token) {
        return (_jsxs("div", { className: "container", children: [_jsx("h1", { children: "Lunch Money Reconcile" }), _jsx(TokenForm, { onSaved: (t) => setToken(t) })] }));
    }
    const grouped = groupByInstitution(accounts);
    return (_jsxs("div", { className: "container", children: [_jsx("h1", { children: "Lunch Money Reconcile" }), _jsxs("div", { className: "card", children: [_jsxs("div", { className: "row between", children: [_jsx("div", { children: me ? (_jsxs("span", { className: "muted small", children: [me.user_name, " \u00B7 ", me.budget_name, " \u00B7 base ", me.primary_currency.toUpperCase()] })) : (_jsx("span", { className: "muted small", children: "Token saved. Sync accounts to begin." })) }), _jsxs("div", { className: "row", children: [_jsx("button", { onClick: syncAccounts, disabled: syncing, children: syncing ? 'Working…' : 'Sync accounts' }), _jsx("button", { className: "primary", onClick: reconcileAll, disabled: syncing || accounts.length === 0, children: "Reconcile all" }), _jsx("button", { onClick: async () => {
                                            await chrome.storage.local.remove('lmToken');
                                            setToken(null);
                                        }, children: "Clear token" })] })] }), error && _jsx("div", { className: "danger small", style: { marginTop: 8 }, children: error })] }), accounts.length === 0 && (_jsx("div", { className: "card muted", children: "No accounts loaded yet. Click \"Sync accounts\"." })), Object.entries(grouped).map(([inst, accs]) => (_jsxs("div", { className: "card", children: [_jsx("h2", { children: inst }), _jsxs("table", { children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { children: "Account" }), _jsx("th", { children: "Type" }), _jsx("th", { className: "num", children: "Current balance" }), _jsx("th", { className: "num", children: "Last checkpoint" }), _jsx("th", { className: "num", children: "Drift" }), _jsx("th", { children: "Actions" })] }) }), _jsx("tbody", { children: accs.map((acc) => (_jsx(AccountRow, { account: acc, result: results[`${acc.source}:${acc.id}`] }, `${acc.source}:${acc.id}`))) })] })] }, inst)))] }));
}
function groupByInstitution(accounts) {
    const out = {};
    for (const a of accounts) {
        const k = a.institution || 'Other';
        (out[k] ??= []).push(a);
    }
    for (const k of Object.keys(out)) {
        out[k].sort((a, b) => a.displayName.localeCompare(b.displayName));
    }
    return out;
}
