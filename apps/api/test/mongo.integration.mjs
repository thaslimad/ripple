import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { MongoClient } from 'mongodb';
import { openMongo } from '../mongo.mjs';
import { createSnapshot, demo, run } from '../dist/service.js';
// Only the uniquely generated test database can be removed by this test.
const uri = 'mongodb://127.0.0.1:27017/ripple_test_' + randomUUID().replaceAll('-', '');
const db = await openMongo(uri);
const id = await createSnapshot(db.store, await demo());
const snapshot = await db.store.load(id);
assert.ok(snapshot);
const edit = { kind: 'deleteFile', path: 'src/pricing.ts' };
const result = await run(snapshot, edit);
const row = { id: randomUUID(), snapshotId: id, edit, label: 'delete', result, createdAt: new Date().toISOString() };
await db.store.record(row);
await db.close();
const fresh = await openMongo(uri);
try {
    assert.equal((await fresh.store.history(id)).length, 1);
    assert.equal((await fresh.store.scenario(id, row.id)).result.newlyBroken.length, 2);
    assert.equal(await fresh.store.scenario(randomUUID(), row.id), null);
    assert.equal((await fresh.store.load(id)).analysis.modules.length, 4);
    console.log('MongoDB reconnect and scenario isolation passed');
}
finally {
    await fresh.close();
    const cleanup = new MongoClient(uri);
    try {
        await cleanup.db().dropDatabase();
    }
    finally {
        await cleanup.close();
    }
}
