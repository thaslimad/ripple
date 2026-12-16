# RIPPLE contributor guide

## Workflow

- Work on the approved task only. Inspect Git status and existing changes first. Preserve user work. Stop at the task boundary for review.
- Use Node 22.13 or later and npm 10 or later at the repository root. Keep the npm workspace lockfile in version control. Use npm ci for a clean reproduction. Run npm run verify:host on an enabled local machine before publication.
- Add expected behavior and edge cases before implementing each algorithm. Run npm run check and record actual outcomes, including failures and skipped checks. Keep AI suggestions separate from human verification in docs/ai-usage.md.
- Explain changes in plain language. Keep modules small. Avoid speculative infrastructure or performance work. Do not commit, push, change branches or perform destructive actions without approval.

## Boundaries

- Keep runtime schemas in packages/contracts with Zod and infer TypeScript types from them. Keep packages/analyzer independent of the database, HTTP, React and filesystem. Its inputs are virtual source files.
- Use the TypeScript Compiler API for JS and TS facts, importer-to-provider edges and reverse BFS for explainable paths. Keep baseline snapshots immutable and save simulation history separately. Compare changes against the same baseline.
- Separate potential exposure, confirmed static compatibility issues and unsupported checks. Never invent findings, hardcode sample results or guarantee runtime correctness. Keep AI outside the runtime analysis.
- Complete the local demo first. Use React, Vite and React Flow in apps/web and Express with the official MongoDB driver in apps/api when those tasks are approved. Keep public multi-user hosting out of scope.
- Treat imported code as untrusted data. Never execute it, install its dependencies, run its scripts or load its configuration. Validate inputs and enforce size, resource and time limits. Introduce workers when necessary to enforce those limits.
- Keep secrets out of source, fixtures, logs and documentation. Document dependencies, licenses, limitations and trade-offs. Follow the approved scope in docs/architecture.md.
