import { it } from "node:test";
import assert from "node:assert/strict";
import { analyze, simulate, compare } from "@ripple/analyzer";

const path = "values.js";
const baseline = analyze([
  { path, source: "export const price=10" },
  { path: "use.js", source: "import {price as total} from './values'" },
]);
const rename = simulate(baseline, {
  path,
  kind: "replaceSource",
  source: "export const cost=10",
});
it("requires a positive binding check to report preservation", () => {
  const alias = simulate(baseline, {
    path,
    kind: "replaceSource",
    source: "const cost=10;export {cost as price}",
  });
  const opaque = simulate(baseline, {
    path,
    kind: "replaceSource",
    source: "export * from './other'",
  });
  assert.equal(compare(rename, alias).preservedByRight[0]?.name, "price");
  assert.equal(compare(rename, opaque).preservedByRight.length, 0);
  const removed = simulate(baseline, {
    path: "use.js",
    kind: "replaceSource",
    source: "",
  });
  assert.equal(compare(rename, removed).preservedByRight.length, 0);
});
it("keeps repeated imports distinct and stable across reordering", () => {
  const bad = "import {lost as a} from './values';";
  const good = "import {price as b} from './values';";
  const base = analyze([
    { path, source: "export const price=1" },
    { path: "use.js", source: bad + good },
  ]);
  const changed = simulate(base, {
    path: "use.js",
    kind: "replaceSource",
    source: good + bad,
  });
  assert.equal(changed.preExisting.length, 1);
  assert.equal(changed.introduced.length, 0);
  assert.equal(changed.retired.length, 0);
});
it("reports unresolved or opaque bindings without suggesting a confirmed fix", () => {
  const lost = simulate(baseline, {
    path,
    kind: "replaceSource",
    source: "module.exports = {}",
  });
  assert.equal(lost.newlyBroken.length, 0);
  assert.ok(lost.unknown.length);
});
