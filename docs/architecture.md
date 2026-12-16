# RIPPLE software change intelligence platform

## Implementation note · December 2026

For the current data flow, responsive graph layout and versioned resolver, start with the [technical walkthrough](technical-walkthrough.md).

This document preserves the original proposal. The implemented local version uses the Node test runner, a direct React Flow renderer with a deterministic column layout, synchronous snapshot publication and explicit temporary or MongoDB storage modes. The [implemented API](api.md) describes actual routes and limits. The [verification record](testing.md) supersedes prospective test and status statements below.

## Context and product requirements

A developer changing a shared module needs to know who depends on it, which imports would stop resolving, and whether a smaller migration would preserve compatibility. A reviewer needs to reproduce that conclusion at a specific revision. An assessment evaluator should be able to verify the reasoning in a few minutes, without credentials, an AI service or a live GitHub request.

The local checkout reported no commits. Local searches and direct reads of README.md, package.json and AGENTS.md yielded no project guidance or build scripts. Treat this as a greenfield proposal. Before scaffolding, check the working tree, including untracked files and staged changes, and preserve existing work. This plan authorizes no implementation on its own.

**Delivery assumption.** Start with a single-user, loopback-only application, a local MongoDB instance and a same-origin web client. Accept public GitHub repositories and bundled source. Never write to the analyzed repository. Public multi-user hosting requires a separate access control and retention design.

### What makes the product useful

Make comparison the main event. A graph can be identical before and after a rename even when an import becomes invalid. Every scenario should answer four questions.

1. Which files could be exposed, and by which shortest dependency path?
2. Which previously valid bindings demonstrably fail under the supported static rules, at which file and line?
3. Which checks remain uncertain or were already failing?
4. Which specific alternative preserves more bindings, and what still needs a test?

Avoid a composite risk score. Display distinct counts for exposed files, newly broken bindings or module requests, and incomplete checks. Never add these counts together. A zero finding count is limited to supported checks and cannot guarantee runtime correctness.

### Core workflows

- **Try demo.** One click loads an authored mini checkout application with real JS/TS modules, independent of the network. Analyze it through the production pipeline. Focus on the shared pricing module and offer two editable example replacements. Only example input is bundled. Compute all counts, paths and findings from source.
- **Import and inspect.** Paste a public GitHub repository URL. Show import progress, resolved commit, included file counts, exclusions and diagnostics. Search by path or export. Select a file to focus its direct neighbors. Expand deeper dependents, filter edge types and inspect a path with source locations. Provide a keyboard-accessible list equivalent to the graph.
- **Simulate.** From the selected module choose deletion, removal of one supported public export or replacement of the file text. Show the proposed change against the original, validate, and save the result as a named scenario. Invalid edits retain the draft and show line and column errors.
- **Compare and revisit.** Choose two scenarios on one immutable snapshot. Show shared and unique failures, changes in coverage, and evidence-linked suggestions. Reopen history after reload, or explicitly reimport to analyze a newer commit. Never silently move old scenarios to new source.

### Scope and priorities

**MVP** includes all 13 requested features within a bounded JS, JSX, TS and TSX ES module subset. One file changes per scenario. Prioritize the demo, static evidence and A/B comparison, then complete public import and hardening before delivery. Include loading, empty, partial coverage, retry and limit states.

**Later** consider multi-file edits, exact TypeScript project resolution, CommonJS, wildcard re-exports, signature checking, larger repositories, pull-request integration and authenticated sharing. Each adds a distinct correctness or operational problem. Arbitrary build configurations, plugins, dependency installation and execution of imported code stay outside the analyzer. Keep AI out of runtime analysis.

## Approach

### Architecture and libraries

Use one TypeScript npm workspace with one Express deployment, one React build, a bounded Node worker for CPU work and MongoDB. A pure analyzer package accepts virtual files and returns serializable facts. Controllers validate and dispatch, services coordinate operations, adapters own external I/O. No database or network imports in the analyzer. A graph database, distributed queue and separate microservices add little at the proposed limits.

| Layer | Proposed choice and rationale | Expected license to check at pinning |
| --- | --- | --- |
| Client | React, Vite, native fetch and local state. React Flow (@xyflow/react) for interaction and Dagre for initial layout. CSS modules and a plain text edit pane keep the UI small. | MIT |
| API | Node LTS, Express, Zod for shared runtime schemas, Helmet and express-rate-limit for HTTP defaults and quotas | MIT for listed packages, review Node bundled notices |
| Analysis | TypeScript compiler API for one JS/TS syntax tree model, source spans and syntactic diagnostics. Native Map, Set and array queue for graph operations. | Apache-2.0 for TypeScript |
| Import | Node fetch, zlib and tar-stream for bounded streaming reads without unpacking to disk | MIT for tar-stream |
| Storage | MongoDB with official Node driver, explicit indexes and Zod validation. Avoid a second schema layer in an ODM. | Apache-2.0 driver, MongoDB Community Server under SSPL, a separate source-available requirement |
| Quality | Vitest, React Testing Library, Supertest and Playwright for unit, component, HTTP and browser tests | MIT for first three, Apache-2.0 for Playwright |

Pin compatible versions and commit the lockfile. Verify direct and transitive licenses against actual package notices, record versions, attribution, URLs and redistribution requirements in THIRD_PARTY_NOTICES.md. Review the demo’s provenance separately. Keep MongoDB as the required external service. See [MongoDB licensing](https://www.mongodb.com/legal/licensing/server-side-public-license/faq), [React Flow](https://github.com/xyflow/xyflow), [TypeScript compiler API](https://github.com/microsoft/TypeScript/wiki/Using-the-Compiler-API) and [tar-stream](https://github.com/mafintosh/tar-stream).

### Data flow and code boundaries

1. React sends a validated source choice to Express. Create a pending snapshot and return its ID. Run one import at a time, reject excess work with a retry hint, and poll status. Mark interrupted jobs failed on single-process restart.
2. The GitHub adapter resolves a public default branch to a commit SHA and streams the archive for that exact SHA. The demo adapter reads a fixed manifest of bundled source. Both produce the same normalized file collection, content hashes and exclusion report.
3. The worker parses, resolves, builds graph indexes and records baseline checks. Persist module rows first. Publish the snapshot as ready only when all rows and counts match. No reader can see partially written results.
4. Graph queries reconstruct adjacency from stored facts. Impact returns distances and predecessor references. Load source and path evidence on demand. The client renders results without recomputing compatibility.
5. The simulation service reads one ready snapshot, applies an in-memory overlay, compares checks and persists a separate result. Comparison reads two results without fetching GitHub or modifying the snapshot.

### Proposed file map

Paths are planned additions. Braces group sibling files with the indicated responsibilities.

- Root package.json, package-lock.json, tsconfig.base.json, eslint.config.js, .gitignore and .env.example define workspace scripts, pinned dependencies, strict checks, exclusions and non-secret defaults. Each app and package gets package.json and tsconfig.json.
- packages/contracts/src/{sources,analysis,scenarios,errors,index}.ts defines input unions, evidence DTOs, error codes and public exports.
- packages/analyzer/src/{parse,extract,resolve,graph,impact,check,simulate,compare,recommend,index}.ts separates syntax, module facts, lookup, adjacency, traversal, binding checks, overlays, deltas, advice and the public interface. Mirror modules in test/*.test.ts with test/fixtures/.
- apps/api/src/{server,app,config}.ts separates startup from the testable app. http/{routes,projects,snapshots,scenarios,errors,limits}.ts owns transport. services/{importProject,readAnalysis,runScenario,compareScenarios}.ts owns use cases. adapters/{github,archive,demo}.ts handles source acquisition. workers/{runner,analyze}.ts enforces deadlines. db/{client,indexes,projects,snapshots,modules,scenarios}.ts owns persistence and cleanup.
- apps/web/index.html, vite.config.ts and src/{main,App,api}.tsx or .ts as appropriate provide bootstrap, navigation and typed HTTP calls. src/features/import/ImportPage.tsx, explore/{Graph,FileList,Evidence}.tsx, simulate/{Editor,Results}.tsx and compare/{History,Comparison}.tsx own each workflow. Co-locate CSS modules and component tests.
- samples/checkout/{manifest.json,README.md,src/pricing.ts,src/cart.ts,src/receipt.js,src/app.tsx} provides real inputs. apps/api/test/{import,analysis,scenarios}.test.ts, playwright.config.ts, e2e/{demo,import}.spec.ts and .github/workflows/ci.yml cover integration and delivery.
- README.md and docs/{architecture,supported-syntax,api,ai-usage,demo}.md document setup, trade-offs, scope, examples, actual AI assistance and walkthrough. Include THIRD_PARTY_NOTICES.md.

### MongoDB model

Use ObjectId references, UTC timestamps, normalized case-sensitive repository paths and opaque module IDs. Store edges once with their importer. Do not persist compiler ASTs, reverse indexes or every possible path.

| Collection | Key fields | Index and lifecycle |
| --- | --- | --- |
| projects | _id, kind, canonicalKey, displayName, createdAt | Unique kind + canonicalKey. One project has many snapshots. |
| snapshots | _id, projectId, revision, contentHash, analyzerVersion, rulesVersion, status, counts, exclusions, errorCode, createdAt, readyAt | projectId + createdAt descending. Pending → running → ready or failed. Ready facts are immutable. |
| modules | _id, snapshotId, path, hash, source, exports[], requests[], diagnostics[], baselineChecks[] | Unique snapshotId + path. Each request carries specifier, binding, span, resolution status and target path when known. |
| scenarios | _id, snapshotId, label, operation, targetPath, payload, payloadHash, version, exposure, checkDeltas, warnings, recommendations, createdAt | snapshotId + createdAt descending. Store bounded evidence and predecessor maps. Recompute pairwise comparisons on read. |

Validate object ownership by snapshot on every lookup. Keep source out of list responses. Cap serialized result sizes before writing, reject over-limit analysis explicitly and clean failed writes. Deleting a project first hides it, stops pending jobs, then removes scenarios, modules, snapshots and project in an idempotent sequence. Retry interrupted cleanup on startup. No multi-document transaction requirement for local MongoDB.

### REST contract

Prefix /api/v1. Use JSON and cursor pagination for history. Validate IDs, operation-specific fields and limits on the server. Return a stable error code, safe message, request ID and optional field or source spans. Use 400 for malformed input, 404 for missing resources, 409 for incompatible snapshots or state, 413 for size limits, 422 for unsupported operations or invalid source, 429 for throttling and 502/504 for synchronous upstream failures. Async failures carry equivalent codes in snapshot status.

| Method and route | Input and outcome |
| --- | --- |
| POST /projects | Either demo or github with repository URL. Create or reuse project and return 202 with projectId and snapshotId. |
| GET /projects · GET /projects/:id/snapshots | Recent projects and revision history with status. |
| POST /projects/:id/snapshots | Reimport as a new snapshot, 202. |
| GET /snapshots/:id | Status, revision, coverage, diagnostics summary and retry guidance. |
| GET /snapshots/:id/graph | Bounded node and directed edge summaries with module IDs, paths and export names. |
| GET /snapshots/:id/modules/:moduleId | Source, imports, exports, baseline findings and spans. |
| GET /snapshots/:id/impact?moduleId=… | Direct and indirect dependents with distances and evidence links. |
| POST /snapshots/:id/scenarios | Label, moduleId and a discriminated operation of deleteFile, removeExport with public name, or replaceSource with text. Return 201 with computed result. |
| GET /snapshots/:id/scenarios · GET /scenarios/:id | History summaries and saved detail. |
| GET /snapshots/:id/compare?left=…&right=… | Verify both scenarios belong to the snapshot and compatible rule version. Return common and unique deltas plus coverage differences. |
| DELETE /projects/:id | Confirm in the UI, then remove stored project data. Return 204 on completion. |

### Analysis rules and evidence

1. **Parse safely.** Normalize paths to POSIX form within a virtual root. Sort by path. Select script kind from extension and use an in-memory TypeScript compiler host with no disk fallback, module loading, plugins, emit or project config evaluation. Collect syntax diagnostics before trusting facts. A malformed baseline file is opaque with a visible warning. Reject malformed replacement text.
2. **Extract.** Record ES module static imports including named aliases, default, namespace and side-effect forms. Record explicit named value declarations, default exports and local export lists including aliases with known value origins. Capture public name separately from local identifier and preserve 1-based source spans. Treat explicit type-only references as a separate optional graph layer. Mark type/value ambiguity unknown. Record explicit re-export dependencies where resolvable, but defer transitive binding proof through barrels. Flag wildcard exports, CommonJS, dynamic imports and unsupported constructs as coverage gaps.
3. **Resolve conservatively.** Only follow relative specifiers inside the virtual tree. Resolve exact supported paths first. For extensionless paths consider sibling files and directory index files across supported extensions. Accept only a unique candidate. Do not guess a bundler preference, tsconfig aliases, .js to .ts substitution or package entry points. Keep an inventory of skipped paths so exclusions cannot masquerade as deletions. Classify external, unresolved, ambiguous and excluded requests separately. Never download dependencies.
4. **Build and traverse.** Store importer → provider edges, deduplicated per pair for traversal while retaining every binding as evidence. Reverse adjacency gives provider → consumers. Run reverse BFS with a visited set seeded by the target, sorted neighbors and a queue cursor. Distance one is direct, greater distances indirect. A node reached twice counts once at minimum distance. Keep one predecessor per node for a deterministic shortest witness. Display paths in import direction, e.g. app.tsx → cart.ts → pricing.ts. Traversal is O(V + E) time after sorting, O(V) extra space. Return paths on demand to avoid quadratic output.
5. **Check static contracts.** Evaluate each supported request as valid, invalid or unknown. A named import checks its requested public name. A default import checks default. Namespace and side-effect imports check only module presence. Only infer a missing name from a complete, unambiguous value export surface. Unsupported constructs that could supply a binding prevent an absence claim. Report the importer span, specifier, requested name, provider path, relevant before/after exports and rule ID.

### Simulation and comparison

Keep the baseline immutable. Clone the file map logically. Deletion removes a path. Export removal hides a known binding in the public interface model, leaving the implementation untouched and labeling this as a contract simulation. Replacement reparses the full proposed source and replaces its facts, including new imports. Re-resolve the entire bounded graph, reusing unchanged syntax facts. Recheck all requests so a fallback provider or a newly added dependency is visible. Favor full recomputation over incremental invalidation until profiling justifies it.

Use **baseline reachability** for exposure even if deletion removes all incoming edges. Report changed edges and provider switches separately. A known resolved request losing its file with no alternate candidate is a confirmed missing module under the model. A valid request losing an explicit name on a known complete provider is a confirmed missing export. Ambiguous fallback is unknown. Group a lost module request once per import declaration and avoid cascading missing-name errors.

Match checks by importer path, specifier, kind, requested public name and occurrence among equivalent requests. Ignore line shifts. Keep baseline failures separate. Valid → invalid counts as newly broken. Existing invalid → valid counts as repaired. Removed requests are retired, not repaired. New invalid requests in replacement text appear separately as introduced errors. Unknown or unmatchable transitions remain unverified. Compare both alternatives to the same baseline, then compute shared and unique issues by stable keys. Do not reward lost coverage.

**Demo acceptance example.** cart.ts imports calculateTotal as total and receipt.js imports calculateTax from pricing.ts. app.tsx imports both consumers. Renaming calculateTotal to sumCart exposes two direct files and one indirect file. Only cart.ts loses a requested binding. Adding an explicit export alias from sumCart to calculateTotal preserves that binding with identical exposure. Deleting pricing.ts loses two module requests. These are test expectations derived from the fixture, never response constants.

**Recommendations.** For a missing name list the affected import locations and suggest restoring the public name or updating consumers. Suggest a specific alias only for an explicit user mapping or an alternative verified to preserve it. For deletion suggest migrating listed callers before removal. For unknowns explain which resolution or syntax check was skipped. When the alias scenario preserves the name, advise testing behavior and signatures before rollout. Never infer semantic equivalence from similar names.

### Security and operational limits

- Accept only canonical HTTPS github.com owner/repository inputs, with optional trailing slash or .git. Reject credentials, ports, extra path segments, query strings and fragments. Construct GitHub API requests from validated components, verify public visibility and bind to the resolved SHA. Use the [GitHub archive endpoint](https://docs.github.com/en/rest/repos/contents#download-a-repository-archive-tar). Disable automatic redirects. Validate a single HTTPS codeload.github.com destination, expected repository path and revision. Reject other destinations, never forward credentials and constrain outbound connections to public addresses on allowed hosts. Follow [OWASP SSRF guidance](https://cheatsheetseries.owasp.org/cheatsheets/Server_Side_Request_Forgery_Prevention_Cheat_Sheet.html).
- Use anonymous requests for MVP. Surface [GitHub quota](https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api) and reset guidance. Keep the demo independent of outages. No arbitrary URL fetch, git clone, filesystem extraction, evaluation, package installation, build scripts or imported test runs.
- Proposed starting limits for measurement are 10 MiB compressed, 40 MiB expanded, 5,000 entries, 300 eligible modules, 256 KiB per file or edit, 5 MiB total source and 10,000 requests in the graph. Enforce limits while streaming, including ignored entries. Allow regular files only after stripping one archive root. Reject unsafe paths, duplicate normalized names and links. Skip vendor, build, generated, declaration and binary files with reason counts. Abort on budget overrun without publishing a partial success.
- Set network and worker deadlines, memory limits, one active import and bounded simulation concurrency. Terminate stalled work. Treat workers as resource controls. Restrict process privileges. Never log source, patch bodies or redirect URLs. Render source as text. Enforce allowed Host and Origin, JSON body limits, schema allowlists, no raw MongoDB filters, same-origin access and request throttling. Warn that edits are retained locally until project deletion and should contain no secrets.
- Before public hosting require authenticated project ownership on every nested resource, per-user quotas, stronger process isolation, retention and deletion policies. A public GitHub URL does not establish permission to redistribute code. Keep imported source local and publish only the authored sample.

## Risks and recovery

| Risk | Mitigation and fallback |
| --- | --- |
| False confidence on real TypeScript projects | Show analyzed, skipped and uncertain counts beside each result. Document the exact resolution model and expand only against fixtures. |
| Graph clutter or slow layout | Default to a selected neighborhood, provide search and a list view, measure at limits before expanding scope. |
| Large archives, timeouts or quota exhaustion | Bound streaming and workers, show actionable failure reasons and keep the offline demo available. |
| Old findings change after engine upgrades | Pin rule versions, retain original evidence, require fresh analysis before using incompatible versions. |
| Assessment time pressure | Finish one complete vertical workflow first. Cut extra layout modes, rich editing and broader syntax before tests, history or comparison. |

Roll back by reverting the affected implementation phase and disabling remote import independently if necessary. Preserve prior ready snapshots. Version persisted shapes, refuse incompatible reads with reanalysis guidance, and remove only failed staging records or explicitly deleted project data.

## Verification and delivery order

1. **Define workspace contracts and the demo fixture.** Set up strict TypeScript workspaces, checks and the authored checkout sample. Write expected graph and scenario tests before implementing algorithms.
2. **Extract module facts and resolve dependencies.** Test syntax, aliases, incomplete exports and virtual path resolution. Produce stable facts and diagnostics.
3. **Implement reverse BFS and baseline binding checks.** Verify deterministic paths, cycles, diamond graphs and three-state binding results.
4. **Simulate all three changes and compare evidence.** Prove immutable overlays, baseline deltas, coverage warnings and the rename versus alias result.
5. **Persist snapshots and expose the demo and scenario API.** Implement MongoDB indexes, bounded workers, lifecycle and REST endpoints. Exercise with real test MongoDB and Supertest.
6. **Build the interactive explorer and comparison workflow.** Connect the one-click sample, graph, evidence list, editor, comparison and history. Verify the full demo with Playwright.
7. **Add bounded GitHub import and recovery states.** Use the same pipeline for pinned public archives. Verify limits, invalid inputs and recovery with controlled responses and one public smoke check.
8. **Verify the assessment workflow and document trade-offs.** Complete CI, reproducibility checks, license inventory, architecture notes, actual AI usage record and walkthrough.

### Acceptance gates

- **Unit.** Exercise JS/JSX/TS/TSX, named/default/aliased/side-effect/namespace imports, type-only forms, missing and ambiguous targets, cycles, diamonds, duplicate edges, isolated modules, re-exports and parse failures. Reorder inputs and verify identical canonical facts, paths and findings. Check deletion with fallback, unchanged pre-existing errors, removal of an unused export and newly introduced imports. Hash the baseline before and after every simulation.
- **Integration.** Use an isolated MongoDB test database. Verify ready-only publication, interrupted cleanup, validation, pagination, history after restart, cross-snapshot rejection and deletion. Feed the importer controlled archive streams with disallowed redirects, unsafe entries, oversize content, quota responses and timeouts. Confirm no filesystem writes from imported content and no external code execution.
- **Browser and manual review.** With GitHub unavailable, open the demo in one click. Select pricing.ts, trace the indirect path and verify the 2 direct / 1 indirect result. Compare rename and alias side by side for 1 versus 0 new binding failures. Verify export removal and deletion separately, reject malformed replacement, reload history and confirm the original source is unchanged. Repeat with keyboard navigation. Import a small public repository, verify commit and several source locations manually, then confirm an over-limit import fails clearly. Keep live network checks outside required CI.
- **Performance.** Benchmark the sample and a generated near-limit graph on a documented machine. Target under one second for the sample simulation after loading. Record observed timings, memory and any limit changes. Verify deadline cancellation leaves the next run usable.
- **Delivery.** On a clean checkout verify documented setup, type checking, lint, unit, integration, browser tests and production build. No existing verification scripts were established during inspection. Define and verify them during scaffolding. All gates above are proposed, none have run.

### Assessment evidence

Use small reviewable commits and a README with setup, screenshots, example public input, limitations and a short interview walkthrough. Map implementation (25%) to the working MERN pipeline, maintainability (20%) to package boundaries and reproducible checks, problem-solving (15%) to baseline-aware comparison and uncertainty, AI use (15%) to a truthful log of suggestions, rejected ideas and human verification, functionality and testing (10%) to the demo and CI, repository quality (10%) to documentation and history, and independent understanding (5%) to explaining an AST binding, reverse BFS and a false-positive case by hand. Record only work actually performed.
