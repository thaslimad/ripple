import assert from "node:assert/strict";
import { createServer } from "vite";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { app } from "../apps/api/dist/app.js";
import { memoryStore } from "../apps/api/dist/store.js";
import { dispatch } from "../apps/api/test/in-process.ts";
const store = memoryStore();
let server = app(store);
async function request(path, body) {
  const response = await dispatch(server, path, body);
  const data = await response.json();
  assert.ok(response.status < 300, data.message || path);
  return data;
}
const { id } = await request("/projects", { kind: "demo" });
const root = "/snapshots/" + id;
const snapshot = await request(root);
const path = "src/pricing.ts";
const before = snapshot.analysis.modules.find((m) => m.path === path).source;
// Load only Ripple's trusted UI components, never the imported source text.
const vite = await createServer({
  root: "apps/web",
  server: { middlewareMode: true, hmr: false, ws: false, watch: null },
  optimizeDeps: { noDiscovery: true },
});
async function ui() {
  try {
    return {
      ...(await vite.ssrLoadModule("/src/Editor.tsx")),
      ...(await vite.ssrLoadModule("/src/Compare.tsx")),
    };
  } finally {
    await vite.close();
  }
}
const { preset, Editor, Card, Differences } = await ui();
const rename = preset(before, false);
const save = (label, edit) =>
  request(root + "/scenarios", { label, edit: { path, ...edit } });
const a = await save("Rename", { kind: "replaceSource", source: rename });
const b = await save("Alias", {
  kind: "replaceSource",
  source: preset(before, true),
});
const deletion = await save("Deletion", { kind: "deleteFile" });
const removal = await save("Remove tax", {
  kind: "removeExport",
  name: "calculateTax",
});
const exposure = await request(
  root + "/impact?path=" + encodeURIComponent(path),
);
assert.deepEqual(
  exposure.map((x) => x.distance),
  [1, 1, 2],
);
assert.deepEqual(a.result.impact, exposure);
assert.deepEqual(b.result.impact, exposure);
assert.deepEqual(
  a.result.newlyBroken.map((i) => [i.at.path, i.name]),
  [["src/cart.ts", "calculateTotal"]],
);
assert.equal(b.result.newlyBroken.length, 0);
assert.deepEqual(
  deletion.result.newlyBroken.map((i) => i.rule),
  ["missingModule", "missingModule"],
);
assert.equal(removal.result.newlyBroken[0].at.path, "src/receipt.js");
const diff = await request(root + "/compare?left=" + a.id + "&right=" + b.id);
assert.deepEqual(
  diff.preservedByRight.map((issue) => issue.name),
  ["calculateTotal"],
);
assert.deepEqual(
  [diff.leftOnly.length, diff.shared.length, diff.rightOnly.length],
  [1, 0, 0],
);
server = app(store);
assert.equal((await request(root + "/scenarios")).length, 4);
assert.deepEqual(await request(root + "/scenarios/" + a.id), a);
assert.deepEqual((await request(root)).analysis, snapshot.analysis);
const markup = (component, props) =>
  renderToStaticMarkup(createElement(component, props));
const summary = markup(Differences, { a, b, diff });
assert.match(summary, /Same dependency exposure/);
assert.match(summary, /B preserves 1 binding/);
assert.match(summary, /calculateTotal/);
assert.match(
  markup(Card, { side: "A", row: a, history: [a, b] }),
  /src\/cart\.ts:1:/,
);
assert.match(
  markup(Card, { side: "B", row: b, history: [a, b] }),
  /No new static failures/,
);
const file = snapshot.analysis.modules.find((m) => m.path === path);
assert.match(markup(Editor, { file, demo: true }), /Keep alias/);
console.log("Verified React server-rendered comparison and editor text.");
console.log("Checkout revision", snapshot.revision);
console.table(exposure);
console.table(
  [a, b, deletion, removal].map((row) => ({
    scenario: row.label,
    newlyBroken: row.result.newlyBroken.length,
    unknown: row.result.unknown.length,
  })),
);
console.log(
  "Verified scenario comparison, session history and unchanged baseline.",
);
