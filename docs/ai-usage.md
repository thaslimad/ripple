# How CodeZero assisted development

These entries separate assistant work from developer-reported checks. The analyzer produces results with deterministic code. It makes no runtime AI calls.

## 1. Choose a testable product question

**Problem.** A graph identifies potential consumers but leaves reviewers guessing which import will fail.

**Assistance and decision.** The developer asked for change simulation before editing a repository. CodeZero proposed an immutable baseline, reverse BFS and a comparison of the same rename with and without a compatibility alias. The developer approved a TypeScript workspace, a demo-first workflow and evidence in place of a composite risk score.

**Outcome and verification.** [The original proposal](architecture.md) was preserved and checked with `cmp` during setup. The developer approved the architecture and later inspected the resulting graph and comparison in Firefox. [The API notes](api.md) explain where implementation diverged from the proposal.

## 2. Recover a reproducible installation

**Problem.** An npm `edgesOut` error, registry DNS failures and a blocked combined source-writing command interrupted setup. Cached packages supported only part of the proposed stack.

**Assistance and decision.** CodeZero used project edits for the missing sources and bounded dependency diagnostics. The developer ran `npm install --no-audit --no-fund` successfully in a normal Ubuntu terminal, reporting 180 additions, five removals and 48 changes. CodeZero checked `npm ls`, found 44 lock entries missing metadata and recovered matching URLs and integrity values from npm's installed lock. An isolated ESLint 10 trial could not fetch a dependency. The passing lock retains ESLint 9.39.5 and its deprecation warning.

**Outcome and verification.** CodeZero checked an isolated `npm ci --offline --ignore-scripts` and esbuild separately. The developer later confirmed a successful normal `npm ci`, production build, type check, lint and formatting on Ubuntu.

## 3. Distinguish exposure from compatibility

**Problem.** Local aliases and reordered imports could obscure which public contract changed. An absent failure alone cannot prove a binding survived.

**Assistance and decision.** CodeZero implemented [the analyzer](../packages/analyzer/src) and [contracts](../packages/contracts/src). Matching uses importer, specifier, public name and occurrence for that name. The comparison requires a positive check on the preserving side. During release review an explicit directory request with a sibling file failed the new regression. Restricting directory candidates to index files fixed the case. The analyzer version changed to keep old baselines separate.

**Outcome and verification.** The targeted parser suite went from three passes and one failure to four passes. `npm run verify:demo` confirmed one broken import for rename, zero for the alias and two for deletion. The developer independently exercised the checkout editor and comparison in Firefox. The latest directory fix has automated evidence only.

## 4. Exercise ingestion and persistence

**Problem.** Imported repositories must remain data. A memory-only check cannot demonstrate survival across process restarts.

**Assistance and decision.** CodeZero added bounded archive streaming, isolated analysis workers, snapshot-scoped MongoDB queries and a two-process integration test. Setting the synthetic request's completion flag allowed the in-process Express tests to exercise real JSON handling. The release change checks output size inside the worker before it is transferred.

**Outcome and verification.** CodeZero passed controlled imports and `npm run test:archive`. The restricted session reported EPERM on loopback and 502 on the live import. The developer reported passing host HTTP, archive, MongoDB restart and live GitHub tests. They manually removed `arrayMoveImmutable` in `sindresorhus/array-move`, observed two newly broken imports and two unknown checks, then confirmed the imported project and history survived restart.

## 5. Make the comparison easy to inspect

**Problem.** A graph without paths or source evidence made it difficult to explain a compatibility result. The mobile capture also showed a clipped selection after resizing.

**Assistance and decision.** CodeZero replaced an interim renderer with typed React Flow, added an edge list, source panes, presets and evidence cards, and created Playwright coverage. Release edits refit the graph on resize, distinguish affected nodes, add retry for failed impact requests and preserve a deliberately empty comparison column after reload.

**Outcome and verification.** The developer launched `npm run demo`, saw four modules and four edges, passed the earlier 21-test suite and Playwright, and inspected the UI in Firefox. CodeZero reviewed those captures and copied four unmodified desktop PNGs. The updated automated Node run passed 22 cases. This session could not start Chrome or the test listener. The final UI, new browser assertions and live capture command await host verification. See [the test record](testing.md).
