import { MongoClient } from "mongodb";
// Collections are read through published snapshot IDs. Module rows are written first.
export async function openMongo(uri) {
  const client = new MongoClient(uri, { serverSelectionTimeoutMS: 5000 });
  try {
    await client.connect();
  } catch (error) {
    await client.close();
    throw error;
  }
  const db = client.db();
  const projects = db.collection("projects");
  const snapshots = db.collection("snapshots");
  const modules = db.collection("modules");
  const scenarios = db.collection("scenarios");
  try {
    await Promise.all([
      projects.createIndex({ id: 1 }, { unique: true }),
      snapshots.createIndex({ id: 1 }, { unique: true }),
      snapshots.createIndex({ createdAt: -1 }),
      snapshots.createIndex({ "project.id": 1, createdAt: -1 }),
      modules.createIndex({ snapshotId: 1, path: 1 }, { unique: true }),
      scenarios.createIndex({ snapshotId: 1, id: 1 }, { unique: true }),
      scenarios.createIndex({ snapshotId: 1, createdAt: -1 }),
    ]);
  } catch (error) {
    await client.close();
    throw error;
  }
  /** @type {import('./src/store.js').Store} */
  const store = {
    async save({ analysis, ...snapshot }) {
      const { modules: rows, ...facts } = analysis;
      await projects.updateOne(
        { id: snapshot.project.id },
        { $setOnInsert: snapshot.project },
        { upsert: true },
      );
      try {
        await modules.insertMany(
          rows.map((row) => ({ ...row, snapshotId: snapshot.id })),
        );
        await snapshots.insertOne({ ...snapshot, facts, count: rows.length });
      } catch (error) {
        if (!(await snapshots.findOne({ id: snapshot.id })))
          await modules.deleteMany({ snapshotId: snapshot.id });
        throw error;
      }
    },
    async load(id) {
      const row = await snapshots.findOne({ id }, { projection: { _id: 0 } });
      if (!row) return null;
      const { facts, count, ...snapshot } = row;
      const files = await modules
        .find({ snapshotId: id }, { projection: { _id: 0, snapshotId: 0 } })
        .sort({ path: 1 })
        .toArray();
      if (files.length !== count) throw new Error("Incomplete snapshot");
      return { ...snapshot, analysis: { ...facts, modules: files } };
    },
    list: () =>
      snapshots
        .find(
          {},
          {
            projection: {
              _id: 0,
              id: 1,
              createdAt: 1,
              revision: 1,
              project: 1,
            },
          },
        )
        .sort({ createdAt: -1 })
        .limit(50)
        .toArray(),
    async record(row) {
      const exists = await snapshots.findOne(
        { id: row.snapshotId },
        { projection: { _id: 1 } },
      );
      if (!exists) throw new Error("Scenario snapshot is not available");
      await scenarios.insertOne({ ...row });
    },
    history: (snapshotId) =>
      scenarios
        .find(
          { snapshotId },
          { projection: { _id: 0, id: 1, label: 1, createdAt: 1 } },
        )
        .sort({ createdAt: -1 })
        .limit(100)
        .toArray(),
    scenario: (snapshotId, id) =>
      scenarios.findOne({ snapshotId, id }, { projection: { _id: 0 } }),
  };
  return { store, close: () => client.close() };
}
