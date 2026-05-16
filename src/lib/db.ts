import Dexie, { type EntityTable } from 'dexie';
import type { Account, Checkpoint, BalanceSnapshot } from './types';

class ReconcileDB extends Dexie {
  accounts!: EntityTable<Account, 'id'>;
  checkpoints!: EntityTable<Checkpoint, 'id'>;
  snapshots!: EntityTable<BalanceSnapshot, 'id'>;

  constructor() {
    super('lm-reconcile');
    this.version(1).stores({
      accounts: '[source+id], name, institution',
      checkpoints: '++id, [source+accountId], [source+accountId+date], date',
      snapshots: '++id, [source+accountId+date], date',
    });
  }
}

export const db = new ReconcileDB();

export async function upsertAccounts(accounts: Account[]) {
  await db.accounts.bulkPut(accounts);
}

export async function addCheckpoint(c: Omit<Checkpoint, 'id' | 'createdAt'>) {
  return db.checkpoints.add({ ...c, createdAt: new Date().toISOString() });
}

export async function getCheckpointsForAccount(source: string, accountId: number) {
  return db.checkpoints
    .where('[source+accountId]')
    .equals([source, accountId])
    .sortBy('date');
}

export async function latestCheckpoint(source: string, accountId: number): Promise<Checkpoint | null> {
  const all = await getCheckpointsForAccount(source, accountId);
  return all.length ? all[all.length - 1] : null;
}

export async function addSnapshot(s: Omit<BalanceSnapshot, 'id'>) {
  return db.snapshots.add(s);
}
