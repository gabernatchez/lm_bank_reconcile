const BASE = 'https://dev.lunchmoney.app/v1';
async function getToken() {
    const { lmToken } = await chrome.storage.local.get('lmToken');
    if (!lmToken)
        throw new Error('No Lunch Money API token set');
    return lmToken;
}
async function api(path, params) {
    const token = await getToken();
    const url = new URL(`${BASE}${path}`);
    if (params)
        for (const [k, v] of Object.entries(params))
            url.searchParams.set(k, v);
    const res = await fetch(url, {
        headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok)
        throw new Error(`LM ${res.status}: ${await res.text()}`);
    return res.json();
}
export function normalizeAsset(a, now) {
    return {
        source: 'asset',
        id: a.id,
        name: a.name,
        displayName: a.display_name || a.name,
        institution: a.institution_name || '',
        type: a.type_name,
        subtype: a.subtype_name,
        currency: a.currency,
        currentBalance: parseFloat(a.balance),
        balanceAsOf: a.balance_as_of,
        reconcilable: true,
        status: a.closed_on ? 'closed' : 'active',
        updatedAt: now,
    };
}
export function normalizePlaidAccount(p, now) {
    const balance = parseFloat(p.balance);
    const isInvestmentZero = p.type === 'investment' && balance === 0;
    return {
        source: 'plaid',
        id: p.id,
        name: p.name,
        displayName: p.display_name || p.name,
        institution: p.institution_name || '',
        type: p.type,
        subtype: p.subtype,
        currency: p.currency,
        currentBalance: balance,
        balanceAsOf: p.balance_last_update,
        reconcilable: !isInvestmentZero,
        status: p.status,
        updatedAt: now,
    };
}
export const lm = {
    me: () => api('/me'),
    async fetchAccounts() {
        const [assets, plaid] = await Promise.all([
            api('/assets'),
            api('/plaid_accounts'),
        ]);
        const now = new Date().toISOString();
        return [
            ...assets.assets.map((a) => normalizeAsset(a, now)),
            ...plaid.plaid_accounts.map((p) => normalizePlaidAccount(p, now)),
        ];
    },
    async fetchTransactions(opts) {
        const params = {
            start_date: opts.startDate,
            end_date: opts.endDate,
            limit: '500',
        };
        if (opts.assetId)
            params.asset_id = String(opts.assetId);
        if (opts.plaidAccountId)
            params.plaid_account_id = String(opts.plaidAccountId);
        const res = await api('/transactions', params);
        return res.transactions;
    },
};
