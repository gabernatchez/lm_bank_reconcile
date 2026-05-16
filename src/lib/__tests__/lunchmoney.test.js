import { describe, expect, it } from 'vitest';
import { normalizeAsset, normalizePlaidAccount } from '../lunchmoney';
const NOW = '2026-05-16T00:00:00.000Z';
describe('normalizeAsset', () => {
    it('maps a manual asset, defaulting display name and marking active', () => {
        const raw = {
            id: 294895,
            type_name: 'loan',
            subtype_name: 'line of credit',
            name: 'Desjardins Gab LOC',
            display_name: 'Desjardins Desjardins Gab LOC',
            balance: '0.0000',
            balance_as_of: '2026-04-05T16:43:18.000Z',
            closed_on: null,
            currency: 'cad',
            institution_name: 'Desjardins',
        };
        const acc = normalizeAsset(raw, NOW);
        expect(acc.source).toBe('asset');
        expect(acc.id).toBe(294895);
        expect(acc.type).toBe('loan');
        expect(acc.subtype).toBe('line of credit');
        expect(acc.currentBalance).toBe(0);
        expect(acc.reconcilable).toBe(true);
        expect(acc.status).toBe('active');
    });
    it('marks asset closed when closed_on is set', () => {
        const acc = normalizeAsset({ id: 1, name: 'X', balance: '1.00', currency: 'cad', closed_on: '2026-01-01' }, NOW);
        expect(acc.status).toBe('closed');
    });
    it('falls back to name when display_name missing', () => {
        const acc = normalizeAsset({ id: 1, name: 'Fallback', balance: '0', currency: 'cad', closed_on: null }, NOW);
        expect(acc.displayName).toBe('Fallback');
    });
});
describe('normalizePlaidAccount', () => {
    it('parses balance as float and keeps non-zero accounts reconcilable', () => {
        const raw = {
            id: 402536,
            name: 'Desjardins Odyssey Visa Infinite Privilege',
            display_name: 'Desjardins Desjardins Odyssey Visa Infinite Privilege',
            type: 'credit',
            subtype: 'credit card',
            institution_name: 'Desjardins',
            currency: 'cad',
            balance: '5646.9300',
            balance_last_update: '2026-05-16T16:51:36.708Z',
            status: 'active',
        };
        const acc = normalizePlaidAccount(raw, NOW);
        expect(acc.source).toBe('plaid');
        expect(acc.currentBalance).toBe(5646.93);
        expect(acc.reconcilable).toBe(true);
    });
    it('marks zero-balance investment subaccounts as non-reconcilable (Wealthsimple case)', () => {
        const raw = {
            id: 378955,
            name: 'Non-registered',
            type: 'investment',
            subtype: 'brokerage',
            institution_name: 'Wealthsimple (Canada)',
            currency: 'cad',
            balance: '0.0000',
            balance_last_update: NOW,
            status: 'active',
        };
        const acc = normalizePlaidAccount(raw, NOW);
        expect(acc.reconcilable).toBe(false);
    });
    it('keeps investment accounts with non-zero balance reconcilable', () => {
        const raw = {
            id: 378957,
            name: 'RRSP',
            type: 'investment',
            subtype: 'retirement',
            institution_name: 'Wealthsimple (Canada)',
            currency: 'cad',
            balance: '52816.4987',
            balance_last_update: NOW,
            status: 'active',
        };
        const acc = normalizePlaidAccount(raw, NOW);
        expect(acc.reconcilable).toBe(true);
        expect(acc.currentBalance).toBeCloseTo(52816.4987, 4);
    });
    it('keeps zero-balance depository accounts reconcilable', () => {
        const raw = {
            id: 1,
            name: 'Empty checking',
            type: 'depository',
            subtype: 'checking',
            institution_name: 'Bank',
            currency: 'cad',
            balance: '0.0000',
            balance_last_update: NOW,
            status: 'active',
        };
        const acc = normalizePlaidAccount(raw, NOW);
        expect(acc.reconcilable).toBe(true);
    });
});
