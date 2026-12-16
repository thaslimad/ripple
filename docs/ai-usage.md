# CodeZero development record

These five activities reflect actual requests, code changes and commands. Tests run by the assistant are separate from developer observations. Ripple itself uses deterministic analysis.

## 1. Architecture and scope

The developer asked how to simulate changes before editing a repository. CodeZero proposed separating module exposure from confirmed static incompatibilities. The developer approved the TypeScript workspace, immutable baseline, reverse BFS and demo-first design. The approved proposal is retained in architecture.md, with implementation differences in api.md. An arbitrary score would have obscured the evidence. The original plan copy was checked with cmp. Human architecture approval is recorded.

## 2. Dependency recovery and reproducibility

The developer requested bounded recovery after npm reported edgesOut and DNS failures. Cached packages initially enabled the analyzer and SVG UI. The developer then ran npm install --no-audit --no-fund successfully, reporting 180 additions, five removals and 48 changes with an ESLint warning. CodeZero checked npm ls and found 44 lock entries without metadata after the temporary install. The assistant recovered exact matching version URLs and integrity values from npm's local hidden lock, then verified npm ci --offline --ignore-scripts in isolation and esbuild --version separately. A full lifecycle clean install is still pending. An attempted ESLint 10 upgrade stayed isolated because a dependency download failed.

## 3. Analyzer and counterfactual reasoning

The prompt called for identical exposure and different compatibility outcomes. CodeZero implemented packages/analyzer and packages/contracts. Tests revealed a modeling risk when repeated requests are reordered. Binding identity now uses importer, specifier, public name and occurrence for that name. A scenario must positively verify a baseline binding before comparison may call it preserved. An unknown or removed request cannot earn that claim. npm test passed the corresponding regression cases. npm run verify:demo confirmed the 1 versus 0 comparison and unchanged snapshot. Independent simulation verification is pending.

## 4. Integration, ingestion and test design

The developer required actual MERN persistence and public import without code execution. CodeZero built the worker, store interfaces and HTTP tests, added a real two-process persistence test and changed archive processing to stream through compressed and expanded limits. The synthetic HTTP request needed a completion marker to exercise Express correctly. Controlled GitHub responses now reach actual parsing and simulation. npm run test:archive and in-process tests passed. Live GitHub returned 502. The MongoDB driver and HTTP listener encountered EPERM. The offline store is explicitly temporary. Human persistence and live-import verification remain pending.

## 5. Developer experience and release checks

The final demo verifier uses the actual React presets, Express responses and server-rendered markup assertions. This checks evidence text separately from the pending browser interaction tests.

The developer independently launched npm run demo from an Ubuntu terminal, saw React render and observed four modules and four edges. Following installation, CodeZero removed the temporary graph fallback, moved the React Flow renderer into typed code and added an edge list, side-by-side editing, presets, comparison evidence and browser test screenshots. npm run check passed the React Flow production build, type checking, lint, formatting and eight test files. Chrome startup and local listening were blocked, so the assistant did not visually verify the final layout. The developer has not yet confirmed the final comparisons or new interface. See testing.md for the remaining checks.
