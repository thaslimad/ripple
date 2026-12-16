import { it } from "node:test";
import assert from "node:assert/strict";
import { extract, resolve } from "@ripple/analyzer";
it("preserves public names, default, type and alias locations", () => {
  const m = extract({
    path: "a.tsx",
    source:
      "import type {T} from './t';\nimport val, {foo as bar} from './b'; export default <p/>; const n=1; export {n as value}",
  });
  assert.deepEqual(m.exports, ["default", "value"]);
  assert.equal(m.requests[0]?.typeOnly, true);
  assert.deepEqual(
    m.requests[1]?.bindings.map((b) => [b.name, b.local, b.at.line]),
    [
      ["default", "val", 2],
      ["foo", "bar", 2],
    ],
  );
});
it("marks invalid and incomplete modules", () => {
  for (const source of [
    "export const =",
    'export * from "./a"',
    "module.exports = {}",
    'const a = require("x")',
  ]) {
    const m = extract({ path: "m.js", source });
    assert.ok(m.diagnostics.length);
    assert.ok(!m.complete);
  }
});
it("only checks index files for explicit directory requests", () => {
  const files = new Set(["lib.ts", "lib/index.js", "tool.js", "index.ts"]);
  const lookup = (s: string) => resolve("lib/x.ts", s, files);
  assert.equal(lookup(".").target, "lib/index.js");
  assert.equal(lookup("../lib/").target, "lib/index.js");
  assert.equal(lookup("..").target, "index.ts");
  assert.equal(lookup("../tool/").state, "missing");
  assert.equal(lookup("../tool.js/").state, "missing");
  assert.equal(lookup("../lib").state, "ambiguous");
});
it("resolves unique internal paths and declines guesses", () => {
  const files = new Set([
    "a.js",
    "lib/index.ts",
    "lib/b.jsx",
    "amb.js",
    "amb.ts",
  ]);
  const lookup = (s: string) => resolve("lib/x.js", s, files);
  assert.equal(lookup("../a").target, "a.js");
  assert.equal(lookup("../lib").target, "lib/index.ts");
  assert.equal(lookup("./b.jsx").target, "lib/b.jsx");
  assert.equal(lookup("../amb").state, "ambiguous");
  assert.equal(lookup("./missing").state, "missing");
  assert.equal(lookup("../../escape").state, "unsupported");
  assert.equal(lookup("react").state, "external");
  assert.equal(lookup("../amb.js").target, "amb.js");
  assert.equal(
    resolve("m.ts", "./x.js", new Set(["x.ts"])).state,
    "unsupported",
  );
  assert.equal(
    resolve("m.ts", "./x", new Set(), new Set(["x.js"])).state,
    "unsupported",
  );
});
