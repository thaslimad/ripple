import { it } from "node:test";
import assert from "node:assert/strict";
import { analyze, impact, trace } from "@ripple/analyzer";
it("visits a cyclic diamond once in stable order", () => {
  const nodes = ["d", "c", "b", "a"].map((s) => s + ".js");
  const edges = ["dc", "db", "ca", "ba", "ad"].map((s) => ({
    from: s[0] + ".js",
    to: s[1] + ".js",
  }));
  const result = impact({ nodes, edges }, "a.js");
  assert.deepEqual(
    result.map((i) => i.distance),
    [1, 1, 2],
  );
  assert.deepEqual(trace(result, "d.js"), ["d.js", "b.js", "a.js"]);
  assert.deepEqual(impact({ nodes, edges: edges.reverse() }, "a.js"), result);
});
it("distinguishes missing name, missing module, and unknown surfaces", () => {
  const baseline = analyze([
    {
      path: "main.js",
      source:
        "import x,{a as b, lost} from './a';import './gone';import {maybe} from './barrel';",
    },
    { path: "a.js", source: "export default 0; export const a=1" },
    { path: "barrel.js", source: 'export * from "./a"' },
  ]);
  assert.deepEqual(
    baseline.checks
      .filter((c) => c.status === "invalid")
      .map((c) => c.issue?.rule),
    ["missingExport", "missingModule"],
  );
  assert.ok(
    baseline.checks.some(
      (c) => c.issue?.name === "maybe" && c.status === "unknown",
    ),
  );
  assert.equal(impact(baseline.graph, "main.js").length, 0);
});
