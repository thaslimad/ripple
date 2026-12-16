import { it } from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { app } from "../dist/app.js";
import { memoryStore } from "../dist/store.js";
import { dispatch } from "./in-process.ts";
it("rejects invalid input and isolates saved scenarios by snapshot", async () => {
  const store = memoryStore();
  const api = app(store);
  const server = process.env.RIPPLE_HTTP_TEST
    ? api.listen(0, "127.0.0.1")
    : undefined;
  if (server) await once(server, "listening");
  try {
    const addr = server?.address();
    const url =
      addr && typeof addr !== "string"
        ? "http://127.0.0.1:" + addr.port + "/api/v1"
        : "";
    const request = (path: string, body?: object) =>
      server
        ? fetch(
            url + path,
            body
              ? {
                  method: "POST",
                  headers: { "content-type": "application/json" },
                  body: JSON.stringify(body),
                }
              : {},
          )
        : dispatch(api, path, body);
    assert.equal((await request("/projects", { kind: "other" })).status, 400);
    const create = async () =>
      "/snapshots/" +
      (await (await request("/projects", { kind: "demo" })).json()).id +
      "/scenarios";
    const a = await create(),
      b = await create();
    const path = "src/pricing.ts";
    const row = await (
      await request(a, { label: "Delete", edit: { kind: "deleteFile", path } })
    ).json();
    assert.equal(row.result.newlyBroken.length, 2);
    assert.equal((await request(b + "/" + row.id)).status, 404);
    assert.equal((await (await request(a)).json()).length, 1);
    assert.equal(
      (
        await request(a, {
          label: "Bad",
          edit: { kind: "replaceSource", path, source: "const =" },
        })
      ).status,
      422,
    );
  } finally {
    server?.close();
  }
});
