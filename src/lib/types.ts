export type AccountSource = 'asset' | 'plaid';

export interface Account {
  source: AccountSource;
  id: number;
  name: string;
  displayName: string;
  institution: string;
  type: string;
  subtype: string | null;
  currency: string;
  currentBalance: number;
  balanceAsOf: string;
  reconcilable: boolean;
  status: string;
  updatedAt: string;
}

export interface Checkpoint {
  id?: number;
  source: AccountSource;
  accountId: number;
  date: string;
  balance: number;
  note?: string;
  createdAt: string;
}

export interface BalanceSnapshot {
  id?: number;
  source: AccountSource;
  accountId: number;
  date: string;
  balance: number;
  fetchedAt: string;
}

export interface LMTransaction {
  id: number;
  date: string;
  amount: string;
  to_base: number;
  currency: string;
  payee: string;
  asset_id: number | null;
  plaid_account_id: number | null;
  status: string;
  is_pending?: boolean;
  exclude_from_totals?: boolean;
}

export interface ReconcileResult {
  account: Account;
  fromCheckpoint: Checkpoint | null;
  toBalance: number;
  toDate: string;
  expected: number;
  drift: number;
  txCount: number;
  txSum: number;
}
