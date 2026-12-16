import assert from "node:assert/strict";
import { it } from "node:test";
import { pack } from "tar-stream";
import { gzipSync } from "node:zlib";
import { github, bounded, unpack } from "../github.mjs";
import { app } from "../dist/app.js";
import { memoryStore } from "../dist/store.js";
import { dispatch } from "./in-process.ts";

const name = "demo/shop",
  url = "https://github.com/" + name,
  sha = "a".repeat(40);
const archiveUrl =
  "https://codeload.github.com/" + name + "/legacy.tar.gz/" + sha;
async function tar(files: Record<string, string>) {
  const writer = pack();
  for (const [path, source] of Object.entries(files))
    writer.entry({ name: "shop-commit/" + path }, source);
  writer.finalize();
  return gzipSync(await bounded(writer, 3 * 1024 * 1024));
}
function fixture(bytes: Uint8Array, location = archiveUrl) {
  const root = "https://api.github.com/repos/" + name;
  return async (address: string, init: RequestInit) => {
    assert.equal(init.redirect, "manual");
    if (address === root)
      return Response.json({
        full_name: name,
        private: false,
        default_branch: "main",
      });
    if (address === root + "/commits/main") return Response.json({ sha });
    if (address === root + "/tarball/" + sha)
      return new Response(null, { status: 302, headers: { location } });
    assert.equal(address, archiveUrl);
    return new Response(new Uint8Array(bytes));
  };
}
it("runs a pinned public archive through the production analysis, store and simulator", async () => {
  const bytes = await tar({
    "prices.ts": "export const price=4",
    "use.ts": "import {price} from './prices'; throw Error('must never run')",
    "README.md": "ignore",
  });
  const server = app(memoryStore(), (s: string) => github(s, fixture(bytes)));
  const created = await dispatch(server, "/projects", { kind: "github", url });
  assert.equal(created.status, 201);
  const base = "/snapshots/" + (await created.json()).id;
  const snap = await (await dispatch(server, base)).json();
  assert.equal(snap.revision, sha);
  assert.deepEqual(snap.excluded, ["README.md"]);
  assert.deepEqual(snap.analysis.graph.edges, [
    { from: "use.ts", to: "prices.ts" },
  ]);
  const result = await dispatch(server, base + "/scenarios", {
    label: "Hide",
    edit: { kind: "removeExport", path: "prices.ts", name: "price" },
  });
  assert.equal((await result.json()).result.newlyBroken[0].at.path, "use.ts");
});
it("rejects unavailable upstreams, invalid redirects and unsupported archives", async () => {
  const bytes = await tar({ "README.md": "no source" });
  await assert.rejects(
    github(url, fixture(bytes, "https://github.com/other")),
    /destination/,
  );
  await assert.rejects(
    github(url, async () => new Response(null, { status: 404 })),
    /not found/,
  );
  await assert.rejects(
    github(url, async () => {
      throw Error("internal detail");
    }),
    /connectivity/,
  );
  const api = app(memoryStore(), (s: string) => github(s, fixture(bytes)));
  assert.equal(
    (await dispatch(api, "/projects", { kind: "github", url })).status,
    422,
  );
  assert.equal(
    (await dispatch(api, "/projects", { kind: "github", url: "bad" })).status,
    400,
  );
});
it("rejects oversized source files, malformed archives and excessive file counts", async () => {
  await assert.rejects(
    unpack(await tar({ "large.js": "a".repeat(262145) })),
    /limits/,
  );
  await assert.rejects(unpack(Buffer.from("bad archive")));
  await assert.rejects(
    unpack(
      await tar(
        Object.fromEntries(
          Array.from({ length: 301 }, (_, i) => [i + ".ts", "export {}"]),
        ),
      ),
    ),
    /limits/,
  );
});
