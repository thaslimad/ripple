import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { fork } from "node:child_process";
import { once } from "node:events";
import { MongoClient } from "mongodb";

const name = "ripple_test_" + randomUUID().replaceAll("-", "");
const inspector = new MongoClient("mongodb://127.0.0.1:27017/" + name, {
  serverSelectionTimeoutMS: 5000,
});

async function withServer(check) {
  const child = fork(new URL("./server-process.mjs", import.meta.url), [name], {
    timeout: 60000,
  });
  const exited = once(child, "exit");
  try {
    const [port] = await Promise.race([
      once(child, "message"),
      exited.then(() => {
        throw Error("Test server exited before startup");
      }),
    ]);
    const request = async (path, body, status = body ? 201 : 200) => {
      const response = await fetch(
        "http://127.0.0.1:" + port + "/api/v1" + path,
        body
          ? {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(body),
            }
          : {},
      );
      assert.equal(response.status, status, path);
      return response.json();
    };
    return await check(request);
  } finally {
    if (child.connected) child.disconnect();
    const [code] = await exited;
    assert.equal(code, 0, "Test server did not exit normally");
  }
}
await inspector.connect();
const db = inspector.db(name);
try {
  const { a, b, before, scenario } = await withServer(async (request) => {
    const create = async () =>
      "/snapshots/" + (await request("/projects", { kind: "demo" })).id;
    const a = await create(),
      b = await create();
    const before = await request(a);
    assert.equal(await db.collection("projects").countDocuments(), 1);
    assert.equal(await db.collection("snapshots").countDocuments(), 2);
    assert.equal(
      await db.collection("modules").countDocuments({ snapshotId: before.id }),
      4,
    );
    for (const [collection, key] of [
      ["projects", "id"],
      ["snapshots", "id"],
      ["modules", "snapshotId,path"],
      ["scenarios", "snapshotId,id"],
    ]) {
      const indexes = await db.collection(collection).indexes();
      assert.ok(
        indexes.some((x) => x.unique && Object.keys(x.key).join(",") === key),
      );
    }
    await request(a + "/scenarios", { label: "bad", edit: {} }, 400);
    const scenario = await request(a + "/scenarios", {
      label: "Delete",
      edit: { kind: "deleteFile", path: "src/pricing.ts" },
    });
    assert.equal(scenario.result.newlyBroken.length, 2);
    return { a, b, before, scenario };
  });
  await withServer(async (request) => {
    assert.deepEqual(await request(a), before);
    assert.equal((await request(a + "/scenarios"))[0].id, scenario.id);
    assert.deepEqual(await request(a + "/scenarios/" + scenario.id), scenario);
    await request(b + "/scenarios/" + scenario.id, undefined, 404);
    await request(
      b + "/compare?left=" + scenario.id + "&right=" + scenario.id,
      undefined,
      404,
    );
  });
  console.log(
    "Verified MongoDB persistence across two server processes, indexes, immutable source and snapshot isolation.",
  );
} finally {
  try {
    await db.dropDatabase();
  } finally {
    await inspector.close();
  }
}
