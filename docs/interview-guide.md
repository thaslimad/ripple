# Interview guide

Use this as a short rehearsal after reading the [technical walkthrough](technical-walkthrough.md).

## Trace one change by hand

Read samples/checkout/src/cart.ts. The provider must publish calculateTotal. The consumer calls it total. The AST records both names and a 1-based position. Removing the provider name makes the public request fail even though the local variable and module path are unchanged.

On paper draw app → cart → pricing and app → receipt → pricing. Traverse from pricing in reverse. Cart and receipt enter the queue first. App enters once with cart as its deterministic witness. Both paths exist, but the UI shows one shortest path. Now rename the function and then restore its old export with an alias. Which edges changed? Which binding changed? Check the answers with npm run verify:demo.

## Questions and answers

**How can Ripple parse a file without running it?** The TypeScript compiler produces a syntax tree from a string. The analyzer reads declarations, identifiers and positions. Its host exposes only the current virtual file. No imported build, project config, npm installation or evaluation occurs.

**How are relative imports resolved?** Normalize path segments inside the snapshot. Respect explicit file matches, then check supported extensionless siblings and index candidates. Multiple candidates mean uncertain. A configured bundler can choose differently.

**Why reverse BFS?** Each graph edge points from importer to provider. A change affects consumers in the opposite direction. BFS visits each reachable module once at minimum hop count. Sorted adjacency makes ties repeatable. Traversal is O(V + E) after sorting. The reverse index takes O(V + E), and the queue, visited set and predecessor records add O(V). Sorting neighbors costs the sum of d log d over incoming degrees. Reconstructing a witness from an indexed parent map costs its length.

**Why keep the original graph?** A deletion removes precisely the edges needed to explain exposure. The original graph supplies the witnesses. A separate candidate graph supplies the new checks. The simulation reuses unchanged module facts and constructs a new array. It does not write a patch to disk.

**How do you avoid counting existing errors?** Match requests and compare valid, invalid and uncertain outcomes. Report valid-to-invalid as newly broken. An unmatched new invalid request is introduced. A request that disappears is retired. A repeated failure is pre-existing. Unknown provider coverage must stay visible. Deleting a module does not multiply one declaration into one failure per binding.

**What does comparison measure?** Both scenario IDs are looked up under one snapshot. Compare sets of newly failing keys and show both coverage summaries. Only a positive check in both the baseline and alternative can show that a binding was preserved. Removing the request or losing coverage cannot establish preservation. There is no weighting formula. Fewer failures with less coverage can be misleading.

**Why use MongoDB?** The assessment requires it, and each scenario has a nested result shape. Module rows are indexed by snapshot and path. Project, snapshot and scenario IDs keep revisions separate. Publishing metadata last reduces exposure to partial writes. A crash can still leave orphan module rows. Snapshot deletion, retention and multi-user ownership are open design work.

**How does React communicate with the API?** Same-origin fetch requests load the immutable snapshot, request impact, save proposed changes and read comparisons. Selection and drafts stay in the browser. An API worker bounds CPU-heavy parsing. The optional in-memory store is only for local demo sessions.

**Can Ripple prove an alias is safe?** No. A preserved public binding can still return different values or throw. Run project tests independently. Never execute a downloaded project in the Ripple process.

**Which parts have you verified yourself?** Answer from actual work. Separate the automated results in testing.md from any human test, code reading, screenshot or demonstration you have personally completed.
