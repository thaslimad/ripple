import { it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { analyze, simulate, compare } from "@ripple/analyzer";
import { resultSchema } from "@ripple/contracts";
const files = ["pricing.ts", "cart.ts", "receipt.js", "app.tsx"].map(
  (name) => ({
    path: "src/" + name,
    source: readFileSync("samples/checkout/src/" + name, "utf8"),
  }),
);
it("measures checkout compatibility against one immutable baseline", () => {
  const original = analyze(files);
  const before = JSON.stringify(original);
  const { source, path } = files[0]!;
  const renamed = source.replace("calculateTotal", "sumCart");
  const a = simulate(original, {
    kind: "replaceSource",
    path,
    source: renamed,
  });
  const b = simulate(original, {
    kind: "replaceSource",
    path,
    source: renamed + "\nexport { sumCart as calculateTotal }",
  });
  resultSchema.parse(a);
  assert.deepEqual(
    a.impact.map((i) => i.distance),
    [1, 1, 2],
  );
  assert.deepEqual(a.impact, b.impact);
  assert.deepEqual(
    a.newlyBroken.map((i) => [i.at.path, i.name]),
    [["src/cart.ts", "calculateTotal"]],
  );
  assert.equal(b.newlyBroken.length, 0);
  assert.equal(compare(a, b).leftOnly.length, 1);
  const deletion = simulate(original, { kind: "deleteFile", path });
  assert.deepEqual(
    deletion.newlyBroken.map((i) => i.rule),
    ["missingModule", "missingModule"],
  );
  assert.equal(
    simulate(original, { kind: "removeExport", path, name: "calculateTax" })
      .newlyBroken[0]?.at.path,
    "src/receipt.js",
  );
  assert.throws(() =>
    simulate(original, {
      kind: "replaceSource",
      path,
      source: "export const =",
    }),
  );
  assert.equal(JSON.stringify(original), before);
});
it("separates existing, retired, repaired and newly introduced requests", () => {
  const original = analyze([
    { path: "x.js", source: "import {lost} from './y';import './old';" },
    { path: "y.js", source: "export const other=1" },
  ]);
  const changed = simulate(original, {
    path: "x.js",
    kind: "replaceSource",
    source: "\nimport {lost} from './y';import './new';",
  });
  assert.deepEqual(
    [
      changed.preExisting.length,
      changed.retired.length,
      changed.introduced.length,
    ],
    [1, 1, 1],
  );
  assert.equal(
    simulate(original, {
      path: "y.js",
      kind: "replaceSource",
      source: "export const lost=1",
    }).repaired.length,
    1,
  );
});
it("does not count opaque providers as breaks", () => {
  const base = analyze([
    { path: "x.js", source: "import a from './y'" },
    { path: "y.js", source: "export default 1" },
  ]);
  const change = simulate(base, {
    kind: "replaceSource",
    path: "y.js",
    source: "export * from './z'",
  });
  assert.equal(change.newlyBroken.length, 0);
  assert.ok(change.unknown.length);
});
it("compares default and namespace imports without multiplying deleted requests", () => {
  const baseline = analyze([
    { path: "provider.js", source: "export default 1;export const key=2" },
    { path: "one.js", source: "import a,{key} from './provider';" },
    { path: "two.js", source: "import * as all from './provider';" },
  ]);
  const path = "provider.js";
  const hidden = simulate(baseline, {
    kind: "removeExport",
    path,
    name: "default",
  });
  assert.deepEqual(
    hidden.newlyBroken.map((i) => i.name),
    ["default"],
  );
  const deletion = simulate(baseline, { kind: "deleteFile", path });
  assert.equal(deletion.newlyBroken.length, 2);
  assert.equal(compare(hidden, hidden).shared.length, 1);
});
