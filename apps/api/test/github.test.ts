import assert from "node:assert/strict";
import { it } from "node:test";
import {
  repository,
  destination,
  entryPath,
  github,
  bounded,
} from "../github.mjs";
it("accepts only canonical repository inputs and a pinned archive", () => {
  assert.equal(repository("https://github.com/Owner/App.git"), "owner/app");
  for (const url of [
    "http://github.com/a/b",
    "https://www.github.com/a/b",
    "https://github.com/a/b?x",
    "https://github.com/a/..",
    "https://github.com/a/b/c",
  ])
    assert.throws(() => repository(url));
  const sha = "a".repeat(40);
  const valid = "https://codeload.github.com/owner/app/legacy.tar.gz/" + sha;
  assert.equal(destination(valid, "owner/app", sha), valid);
  assert.throws(() => destination(valid + "1", "owner/app", sha));
});
it("rejects path escapes, quota failures and byte overflows", async () => {
  assert.equal(entryPath("root/a.ts", "root"), "a.ts");
  for (const p of ["root/../a.js", "root//a.ts", "other/x.ts", "root/a\\b"])
    assert.throws(() => entryPath(p, "root"));
  await assert.rejects(
    bounded([Buffer.alloc(3), Buffer.alloc(3)], 5),
    /exceeds/,
  );
  await assert.rejects(
    github(
      "https://github.com/test/project",
      async () => new Response("", { status: 429 }),
    ),
    /rate limit/,
  );
  await assert.rejects(
    github("https://github.com/test/project", async () =>
      Response.json({ private: true }),
    ),
    /public/,
  );
});
