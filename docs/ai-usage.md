# CodeZero development record

This log distinguishes automated checks from independent human verification. There are no claimed human test runs or fabricated screenshots.

## 1. Architecture and scope

The developer supplied the assessment and asked for evidence-based simulation. CodeZero proposed separating the importer graph, reverse traversal and compatibility checks in docs/architecture.md. The developer explicitly approved the TypeScript workspace, demo-first approach and immutable baseline. The central issue was that exposure alone cannot prove a missing binding. The accepted plan uses comparisons instead of an arbitrary risk score. The saved copy matched the original via cmp. Human architecture approval is recorded. Implementation review is pending.

## 2. Workspace recovery

The developer asked for bounded diagnostics and preservation of existing work. CodeZero checked git status, npm metadata, Node and Git versions. npm initially reported edgesOut and DNS failures. Cached TypeScript, Zod, React, Express and Vite enabled local development without a global upgrade. Node's test runner replaced the proposed Vitest dependency. A temporary Vite symlink exposed a development link protocol, so local copies replaced the temporary links. npm install --package-lock-only still failed on registry DNS. The package manifests are present. Clean installation and human reproduction are pending.

## 3. Analyzer and change comparison

CodeZero implemented packages/analyzer and packages/contracts from the requirement to preserve public names separately from local aliases. A cycle and a diamond exercise the shortest witness rule. Module deletion checks the declaration once to avoid also counting every missing name. Source overlays rebuild the graph using unchanged facts. The assistant chose an in-memory TypeScript compiler host to avoid loading repository configuration. npm test passed the analyzer and schema test files. npm run verify:demo confirmed the checkout deltas through Express. Independent review of the algorithm is pending.

## 4. API and integration debugging

The request required persistent history and no execution of imported code. CodeZero added the MongoDB adapter, worker limits and GitHub validation. Loopback listen returned EPERM. The in-process Express test initially stalled because its synthetic incoming message was incomplete. Marking the request complete allowed the real middleware and workers to finish. npm test passed six files including request validation, cross-snapshot rejection and selected GitHub guards. The live listener test remains available. Docker access, driver installation and archive decoding were blocked, so persistent history and live ingestion are unverified. Human verification is pending.

## 5. Interface and release review

The developer prioritized immediate comparison. CodeZero implemented the two-column presentation, file search, impact paths and snapshot links in apps/web. It added an SVG fallback because React Flow was unavailable offline, and preserved the approved renderer for complete installs. npm run build and npm run typecheck passed using the cached toolchain. Headless Chrome failed during startup and Playwright was unavailable. The assistant made a source-level layout pass. No screenshot, browser acceptance or human UI approval is claimed. See testing.md for pending gates.
