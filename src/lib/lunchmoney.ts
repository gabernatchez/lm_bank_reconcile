import type { Account, LMTransaction } from './types';

const BASE = 'https://dev.lunchmoney.app/v1';

async function getToken(): Promise<string> {
  const { lmToken } = await chrome.storage.local.get('lmToken');
  if (!lmToken) throw new Error('No Lunch Money API token set');
  return lmToken as string;
}

async function api<T>(path: string, params?: Record<string, string>): Promise<T> {
  const token = await getToken();
  const url = new URL(`${BASE}${path}`);
  if (params) for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error(`LM ${res.status}: ${await res.text()}`);
  return res.json() as Promise<T>;
}

export interface MeResponse {
  user_name: string;
  user_email: string;
  user_id: number;
  account_id: number;
  budget_name: string;
  primary_currency: string;
}

export function normalizeAsset(a: any, now: string): Account {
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

export function normalizePlaidAccount(p: any, now: string): Account {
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
  me: () => api<MeResponse>('/me'),

  async fetchAccounts(): Promise<Account[]> {
    const [assets, plaid] = await Promise.all([
      api<{ assets: any[] }>('/assets'),
      api<{ plaid_accounts: any[] }>('/plaid_accounts'),
    ]);
    const now = new Date().toISOString();
    return [
      ...assets.assets.map((a) => normalizeAsset(a, now)),
      ...plaid.plaid_accounts.map((p) => normalizePlaidAccount(p, now)),
    ];
  },

  async fetchTransactions(opts: {
    startDate: string;
    endDate: string;
    assetId?: number;
    plaidAccountId?: number;
  }): Promise<LMTransaction[]> {
    const params: Record<string, string> = {
      start_date: opts.startDate,
      end_date: opts.endDate,
      limit: '500',
    };
    if (opts.assetId) params.asset_id = String(opts.assetId);
    if (opts.plaidAccountId) params.plaid_account_id = String(opts.plaidAccountId);
    const res = await api<{ transactions: LMTransaction[] }>('/transactions', params);
    return res.transactions;
  },
};
