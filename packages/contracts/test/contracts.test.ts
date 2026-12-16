import { it } from "node:test";
import assert from "node:assert/strict";
import {
  sourceSchema,
  editSchema,
  graphSchema,
  locationSchema,
} from "@ripple/contracts";
it("rejects unsafe and unsupported paths", () => {
  for (const path of [
    "/a.js",
    "../a.ts",
    "b/../a.ts",
    "b\\a.ts",
    "x.d.ts",
    "x.json",
    "x//b.ts",
  ]) {
    assert.equal(sourceSchema.safeParse({ path, source: "" }).success, false);
  }
});
it("validates explicit edits and one-based locations", () => {
  const path = "src/example.tsx";
  assert.ok(
    editSchema.safeParse({ kind: "replaceSource", path, source: "" }).success,
  );
  assert.ok(
    !editSchema.safeParse({ kind: "deleteFile", path, source: "" }).success,
  );
  assert.ok(!locationSchema.safeParse({ path, line: 0, column: 1 }).success);
});
it("rejects dangling edges", () => {
  assert.ok(
    !graphSchema.safeParse({
      nodes: ["a.js"],
      edges: [{ from: "a.js", to: "b.js" }],
    }).success,
  );
});
