import { describe, expect, it } from 'vitest';
import { computeReconciliation, nextDay, round2, signMultiplier, sumTxBase, } from '../reconcile';
function makeAccount(overrides = {}) {
    return {
        source: 'plaid',
        id: 1,
        name: 'Test',
        displayName: 'Test',
        institution: 'Bank',
        type: 'depository',
        subtype: 'checking',
        currency: 'cad',
        currentBalance: 0,
        balanceAsOf: '2026-05-16T00:00:00.000Z',
        reconcilable: true,
        status: 'active',
        updatedAt: '2026-05-16T00:00:00.000Z',
        ...overrides,
    };
}
function makeCheckpoint(balance, date = '2026-04-30') {
    return {
        source: 'plaid',
        accountId: 1,
        date,
        balance,
        createdAt: '2026-04-30T00:00:00.000Z',
    };
}
function tx(amount, opts = {}) {
    return {
        id: Math.random(),
        date: '2026-05-01',
        amount: String(amount),
        to_base: amount,
        currency: 'cad',
        payee: 'X',
        asset_id: null,
        plaid_account_id: 1,
        status: 'cleared',
        ...opts,
    };
}
describe('signMultiplier', () => {
    it('returns +1 for credit and loan (positive balance = debt)', () => {
        expect(signMultiplier('credit')).toBe(1);
        expect(signMultiplier('loan')).toBe(1);
    });
    it('returns -1 for depository/investment/anything else', () => {
        expect(signMultiplier('depository')).toBe(-1);
        expect(signMultiplier('investment')).toBe(-1);
        expect(signMultiplier('cash')).toBe(-1);
    });
});
describe('sumTxBase', () => {
    it('sums to_base across transactions', () => {
        expect(sumTxBase([tx(10), tx(-5), tx(2.5)])).toBe(7.5);
    });
    it('skips transactions excluded from totals', () => {
        expect(sumTxBase([tx(10), tx(99, { exclude_from_totals: true })])).toBe(10);
    });
    it('returns 0 for empty list', () => {
        expect(sumTxBase([])).toBe(0);
    });
});
describe('nextDay', () => {
    it('advances date by one day', () => {
        expect(nextDay('2026-04-30')).toBe('2026-05-01');
    });
    it('handles year boundary', () => {
        expect(nextDay('2026-12-31')).toBe('2027-01-01');
    });
});
describe('round2', () => {
    it('rounds to 2 decimals', () => {
        expect(round2(1.234)).toBe(1.23);
        expect(round2(1.236)).toBe(1.24);
        expect(round2(-1.236)).toBe(-1.24);
        expect(round2(0)).toBe(0);
        expect(round2(100)).toBe(100);
    });
});
describe('computeReconciliation', () => {
    const toDate = '2026-05-16';
    it('returns zero drift and null checkpoint when no checkpoint exists', () => {
        const account = makeAccount({ currentBalance: 1000 });
        const r = computeReconciliation({
            account,
            checkpoint: null,
            transactions: [],
            currentBalance: 1000,
            toDate,
        });
        expect(r.fromCheckpoint).toBeNull();
        expect(r.drift).toBe(0);
        expect(r.expected).toBe(1000);
    });
    it('depository: matches when transactions explain the delta exactly', () => {
        // Checking: starting balance 1000. Spent 200, received 50. Expected = 1000 - (200 - 50) = 850.
        const account = makeAccount({ type: 'depository', currentBalance: 850 });
        const r = computeReconciliation({
            account,
            checkpoint: makeCheckpoint(1000),
            transactions: [tx(200), tx(-50)],
            currentBalance: 850,
            toDate,
        });
        expect(r.expected).toBe(850);
        expect(r.drift).toBe(0);
        expect(r.txCount).toBe(2);
        expect(r.txSum).toBe(150);
    });
    it('depository: drift surfaces missing income (bank balance higher than expected)', () => {
        // Spent 200, no income recorded; actual balance shows 900 → 100 of unrecorded income.
        const account = makeAccount({ type: 'depository', currentBalance: 900 });
        const r = computeReconciliation({
            account,
            checkpoint: makeCheckpoint(1000),
            transactions: [tx(200)],
            currentBalance: 900,
            toDate,
        });
        expect(r.expected).toBe(800);
        expect(r.drift).toBe(100);
    });
    it('credit card: charges increase balance (debt)', () => {
        // Card statement balance 500. Charged 150, paid 100 (payment shows as negative).
        // Expected = 500 + (150 - 100) = 550.
        const account = makeAccount({ type: 'credit', currentBalance: 550 });
        const r = computeReconciliation({
            account,
            checkpoint: makeCheckpoint(500),
            transactions: [tx(150), tx(-100)],
            currentBalance: 550,
            toDate,
        });
        expect(r.expected).toBe(550);
        expect(r.drift).toBe(0);
    });
    it('credit card: drift surfaces a missing charge (current debt higher than expected)', () => {
        const account = makeAccount({ type: 'credit', currentBalance: 600 });
        const r = computeReconciliation({
            account,
            checkpoint: makeCheckpoint(500),
            transactions: [tx(50)],
            currentBalance: 600,
            toDate,
        });
        // Expected debt = 500 + 50 = 550; actual 600 → 50 of unrecorded charges.
        expect(r.expected).toBe(550);
        expect(r.drift).toBe(50);
    });
    it('loan: behaves like credit', () => {
        const account = makeAccount({ type: 'loan', currentBalance: 9500 });
        const r = computeReconciliation({
            account,
            checkpoint: makeCheckpoint(10000),
            transactions: [tx(-500)], // 500 payment reduces debt
            currentBalance: 9500,
            toDate,
        });
        expect(r.expected).toBe(9500);
        expect(r.drift).toBe(0);
    });
    it('rounds expected and drift to 2 decimals', () => {
        const account = makeAccount({ type: 'depository', currentBalance: 99.99 });
        const r = computeReconciliation({
            account,
            checkpoint: makeCheckpoint(100.005),
            transactions: [tx(0.013)],
            currentBalance: 99.99,
            toDate,
        });
        expect(Number.isFinite(r.expected)).toBe(true);
        expect(Math.round(r.expected * 100) / 100).toBe(r.expected);
        expect(Math.round(r.drift * 100) / 100).toBe(r.drift);
    });
});
