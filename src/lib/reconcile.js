import { lm } from './lunchmoney';
import { latestCheckpoint } from './db';
/**
 * Sign convention: LM transactions are positive for debits (money out / charges)
 * and negative for credits (money in / payments).
 *
 * For depository/investment (positive balance = my money):
 *   expected_now = checkpoint - Σ(amount)
 * For credit/loan (positive balance = my debt):
 *   expected_now = checkpoint + Σ(amount)
 */
function signMultiplier(type) {
    if (type === 'credit' || type === 'loan')
        return 1;
    return -1;
}
function sumTxBase(txs) {
    let s = 0;
    for (const t of txs) {
        if (t.exclude_from_totals)
            continue;
        s += t.to_base;
    }
    return s;
}
export async function reconcileAccount(account) {
    const cp = await latestCheckpoint(account.source, account.id);
    const toDate = new Date().toISOString().slice(0, 10);
    if (!cp) {
        return {
            account,
            fromCheckpoint: null,
            toBalance: account.currentBalance,
            toDate,
            expected: account.currentBalance,
            drift: 0,
            txCount: 0,
            txSum: 0,
        };
    }
    // Fetch transactions strictly after the checkpoint date through today
    const startDate = nextDay(cp.date);
    const txs = await lm.fetchTransactions({
        startDate,
        endDate: toDate,
        assetId: account.source === 'asset' ? account.id : undefined,
        plaidAccountId: account.source === 'plaid' ? account.id : undefined,
    });
    const txSum = sumTxBase(txs);
    const expected = cp.balance + signMultiplier(account.type) * txSum;
    const drift = round2(account.currentBalance - expected);
    return {
        account,
        fromCheckpoint: cp,
        toBalance: account.currentBalance,
        toDate,
        expected: round2(expected),
        drift,
        txCount: txs.length,
        txSum: round2(txSum),
    };
}
function nextDay(isoDate) {
    const d = new Date(isoDate + 'T00:00:00Z');
    d.setUTCDate(d.getUTCDate() + 1);
    return d.toISOString().slice(0, 10);
}
function round2(n) {
    return Math.round(n * 100) / 100;
}
