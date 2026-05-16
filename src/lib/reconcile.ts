import { lm } from './lunchmoney';
import { latestCheckpoint } from './db';
import type { Account, Checkpoint, ReconcileResult, LMTransaction } from './types';

/**
 * Sign convention: LM transactions are positive for debits (money out / charges)
 * and negative for credits (money in / payments).
 *
 * For depository/investment (positive balance = my money):
 *   expected_now = checkpoint - Σ(amount)
 * For credit/loan (positive balance = my debt):
 *   expected_now = checkpoint + Σ(amount)
 */
export function signMultiplier(type: string): number {
  if (type === 'credit' || type === 'loan') return 1;
  return -1;
}

export function sumTxBase(txs: LMTransaction[]): number {
  let s = 0;
  for (const t of txs) {
    if (t.exclude_from_totals) continue;
    s += t.to_base;
  }
  return s;
}

export function nextDay(isoDate: string): string {
  const d = new Date(isoDate + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
}

export function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

/**
 * Pure reconciliation math — no I/O. Given an account, its latest checkpoint,
 * the transactions in the window, and the current balance, compute the drift.
 */
export function computeReconciliation(args: {
  account: Account;
  checkpoint: Checkpoint | null;
  transactions: LMTransaction[];
  currentBalance: number;
  toDate: string;
}): ReconcileResult {
  const { account, checkpoint, transactions, currentBalance, toDate } = args;

  if (!checkpoint) {
    return {
      account,
      fromCheckpoint: null,
      toBalance: currentBalance,
      toDate,
      expected: currentBalance,
      drift: 0,
      txCount: 0,
      txSum: 0,
    };
  }

  const txSum = sumTxBase(transactions);
  const expected = checkpoint.balance + signMultiplier(account.type) * txSum;
  const drift = round2(currentBalance - expected);

  return {
    account,
    fromCheckpoint: checkpoint,
    toBalance: currentBalance,
    toDate,
    expected: round2(expected),
    drift,
    txCount: transactions.length,
    txSum: round2(txSum),
  };
}

export async function reconcileAccount(account: Account): Promise<ReconcileResult> {
  const cp = await latestCheckpoint(account.source, account.id);
  const toDate = new Date().toISOString().slice(0, 10);

  if (!cp) {
    return computeReconciliation({
      account,
      checkpoint: null,
      transactions: [],
      currentBalance: account.currentBalance,
      toDate,
    });
  }

  const txs = await lm.fetchTransactions({
    startDate: nextDay(cp.date),
    endDate: toDate,
    assetId: account.source === 'asset' ? account.id : undefined,
    plaidAccountId: account.source === 'plaid' ? account.id : undefined,
  });

  return computeReconciliation({
    account,
    checkpoint: cp,
    transactions: txs,
    currentBalance: account.currentBalance,
    toDate,
  });
}
