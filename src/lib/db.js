import Dexie from 'dexie';
class ReconcileDB extends Dexie {
    accounts;
    checkpoints;
    snapshots;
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
export async function upsertAccounts(accounts) {
    await db.accounts.bulkPut(accounts);
}
export async function addCheckpoint(c) {
    return db.checkpoints.add({ ...c, createdAt: new Date().toISOString() });
}
export async function getCheckpointsForAccount(source, accountId) {
    return db.checkpoints
        .where('[source+accountId]')
        .equals([source, accountId])
        .sortBy('date');
}
export async function latestCheckpoint(source, accountId) {
    const all = await getCheckpointsForAccount(source, accountId);
    return all.length ? all[all.length - 1] : null;
}
export async function addSnapshot(s) {
    return db.snapshots.add(s);
}
