# Technical walkthrough

Start with [cart.ts](../samples/checkout/src/cart.ts). The first line names both sides of the contract.

```ts
import { calculateTotal as total } from "./pricing";
```

The provider must publish `calculateTotal`. The local identifier `total` can change independently. That distinction explains how two changes with identical dependency paths can have different consequences.

## Follow a request end to end

1. [React](../apps/web/src/main.tsx) requests recent snapshots. The demo button posts `{ "kind": "demo" }` to `/api/v1/projects`. [Express](../apps/api/src/app.ts) validates the body and the [service](../apps/api/src/service.ts) reads the authored fixture. Its revision is a SHA-256 digest of serialized sources.
2. A public import takes the [GitHub path](../apps/api/github.mjs). Ripple checks public metadata, resolves the default branch to a commit SHA and validates the archive redirect. It counts compressed and expanded bytes and reads eligible entries in memory. Both paths produce virtual files for the same worker.
3. The worker returns module facts, checks and edges. The store writes a new snapshot. React fetches its details, impact of the selected path and scenario history. React Flow lays out a neighborhood around that file. **List edges** exposes all resolved edges.
4. React builds two proposed strings using [editor presets](../apps/web/src/Editor.tsx). Both go through the normal scenario endpoint. The browser requests a comparison by saved IDs. Counts and evidence come from the results.
5. The URL holds the snapshot ID in its fragment and selected scenario IDs in query parameters. A link with one proposal leaves the other side empty. Opening a snapshot without scenario parameters defaults to recent history. Drafts stay in React state. Submitted source is saved.

See the [route reference](api.md) for request shapes and error codes.

## From text to evidence

### Parse and resolve

[Extraction](../packages/analyzer/src/extract.ts) builds a TypeScript source file and a program with a single-file virtual host. The compiler provides syntactic diagnostics and the analyzer converts source offsets to one-based positions. A first pass collects local values. A second records requests and exported names, including a value published under an alias. Incomplete export information limits what the checker can conclude about absent names.

[Resolution](../packages/analyzer/src/resolve.ts) normalizes relative segments inside the virtual tree. An exact file can match directly. An extensionless request considers supported sibling and index files. An explicit directory such as `./lib/` only considers index files. Multiple matches are ambiguous. An excluded candidate or an unsupported substitution can make a result unknown.

[Analysis](../packages/analyzer/src/analyze.ts) creates an edge from importer to provider for each distinct resolved non-type dependency. A separate check represents each request and supported binding. Two declarations can share one edge. Losing a provider produces a missing request for each affected declaration without reporting every binding again.

### Trace exposure

[Reverse BFS](../packages/analyzer/src/graph.ts) indexes incoming edges. It marks a module seen when enqueuing it. Sorting neighbors makes the first shortest witness reproducible. In checkout, cart and receipt enter at distance one. App enters through cart at distance two and receipt cannot enqueue it again. Cycles terminate for the same reason. Each record retains its next hop toward pricing.

For V modules and E distinct edges, building the reverse index and traversing cost O(V + E) time and space, plus the sum of O(d log d) over sorted incoming lists of size d. After building a lookup by path, following a witness costs its length. Rendering every path in a long chain can require quadratic total text.

### Test a counterfactual

[Simulation](../packages/analyzer/src/simulate.ts) keeps the original graph for exposure. Otherwise deletion could erase the very paths the reviewer needs. It creates a new facts list. Replacement parses fresh source, removal hides a public name and deletion omits a file. Checking the candidate again catches resolution changes as well as missing names. For bounded inputs this is simpler to verify than incremental invalidation.

The checker pairs a binding by importer, specifier, requested public name and occurrence for that name. Moving a declaration or changing its local alias alone does not create a new public contract. Repeated identical requests can still be indistinguishable.

| Observation                                  | Meaning                               |
| -------------------------------------------- | ------------------------------------- |
| Valid before, invalid after                  | Newly broken                          |
| New invalid request with sufficient evidence | Introduced                            |
| Invalid on both sides                        | Pre-existing                          |
| Invalid before, valid after                  | Repaired                              |
| Old invalid check no longer emitted          | Retired, which alone proves no repair |
| Unsupported or insufficient evidence         | Unverified                            |

Comparison takes the intersection and differences of new failure keys. A missing export in A counts as preserved by B only when B positively verifies the same baseline binding. Removing a consumer cannot earn credit just by eliminating its failing import.

## Database design

[MongoDB](../apps/api/mongo.mjs) stores nested facts and evidence. Keeping module rows separate avoids a single document holding every file.

| Collection | Identity and purpose                                                                    |
| ---------- | --------------------------------------------------------------------------------------- |
| projects   | Stable hash of the normalized URL, upserted on import                                   |
| snapshots  | Unique ID, revision, rules version, graph, checks, exclusions and expected module count |
| modules    | Unique snapshot ID and path pair, source text and parsed module facts                   |
| scenarios  | Unique snapshot ID and scenario ID pair, label, time, edit and result                   |

Module rows are inserted before publishing a snapshot. Reads verify the expected count. Failed publication attempts cleanup, but a process crash can leave unreachable rows. This avoids requiring a transaction-capable replica set. Immutability is an application property. A database administrator can still modify data directly.

The API lists up to 50 recent snapshots and 100 scenarios per persistent snapshot. Comparisons scope both IDs to one snapshot. Old results stay readable. Reimport before creating a new scenario after the `esm-3` resolver change. The memory adapter is an explicit temporary mode.

## Operational boundaries

The server binds to loopback, checks host and browser origin, accepts JSON edits and limits request rates. It allows two workers with a 15-second deadline and 256 MiB old-generation limit each. The worker checks serialized output against 10 MiB before transfer. These controls target a single-user tool. Public hosting would need additional isolation and access controls. See [syntax and import bounds](supported-syntax.md).

## Interview questions

**Why can the graph stay the same when an import breaks?** An edge describes a module relationship. A requested public name can disappear while the file path still resolves.

**Why BFS over DFS?** BFS reaches consumers at minimum hop count on first discovery. DFS may find a longer route first.

**What does zero mean?** No new confirmed issues under the supported rules. A preserved export could return a different type, throw or change side effects. Test those behaviors separately.

**Why keep an alias?** It retains the public name used by cart while exposing the new name. This supports gradual migration and leaves an old name to maintain and eventually retire.

**How would you scale this?** Measure parsing, storage and rendering separately. Cache facts by source hash and analyzer version, keep resolution sensitive to file additions and deletions, and paginate evidence. Check optimizations against full reanalysis.

**How do you prove persistence?** Save a scenario, restart against the same database and retrieve the original source and scenario by ID. Try the same scenario under another snapshot and expect 404. [The integration test](../apps/api/test/mongo.integration.mjs) automates this with an isolated database.

**What did you verify independently?** Describe the commands and Firefox interactions you personally performed. Use the [development record](ai-usage.md) to separate them from CodeZero's work. Rehearse checkout from source before presenting.
