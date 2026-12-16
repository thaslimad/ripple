import assert from "node:assert/strict";
import { github } from "../github.mjs";
import { createSnapshot, run } from "../dist/service.js";
import { memoryStore } from "../dist/store.js";

// An opt-in live smoke check. The default test suite uses controlled responses.
const input = await github("https://github.com/sindresorhus/array-move");
assert.match(input.revision, /^[a-f0-9]{40}$/);
const store = memoryStore();
const id = await createSnapshot(store, input);
const snapshot = await store.load(id);
const module = snapshot.analysis.modules.find((m) => m.path === "index.js");
assert.ok(
  module?.exports.length,
  "Upstream example changed. Inspect the repository before presenting it.",
);
const name = module.exports[0];
const result = await run(snapshot, {
  kind: "removeExport",
  path: module.path,
  name,
});
console.log(input.name, input.revision);
console.log(
  "Analyzed files",
  snapshot.analysis.modules.length,
  "excluded",
  input.excluded.length,
);
console.log(
  "Simulated removal",
  name,
  "exposure",
  result.impact.length,
  "new failures",
  result.newlyBroken.length,
  "unknown",
  result.unknown.length,
);
