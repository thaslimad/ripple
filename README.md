# Ripple

Software Change Intelligence Platform.

Understand the impact before you deploy.

## Foundation

RIPPLE will let developers compare proposed changes against an immutable source snapshot. The current milestone prepares workspaces and tooling. There is no running application in this phase.

| Directory | Responsibility |
| --- | --- |
| apps/web | Future React, Vite and React Flow interface |
| apps/api | Future Express API and MongoDB integration |
| packages/contracts | Shared Zod schemas and inferred TypeScript types |
| packages/analyzer | Future deterministic analysis of virtual source files |
| samples/checkout | Authored source for demo acceptance checks, outside npm workspaces |
| docs | [Approved design](docs/architecture.md) and [AI usage](docs/ai-usage.md) |

## Local checks

Use Node.js 22.13 or later and npm 10 or later. No MongoDB server, GitHub credentials or environment file is required for the foundation.

Run these commands from the repository root to inspect the workspace.

```sh
node --version
npm --version
npm pkg get name --workspaces
```

Expect four packages under the @ripple scope. Once the lockfile is available, use `npm ci --ignore-scripts` on a clean checkout. Use `npm run check` for type checking, lint, formatting, tests and build. The full check requires the contracts and tests. A missing input or empty test suite must be reported as incomplete.

During development, `npm run dev` watches the contracts build. Use `npm run test:watch` to rerun tests on edits. Run `npm run format` to apply formatting. The approved architecture document is preserved verbatim.

## Demo acceptance criteria

These are expected outcomes for future analyzer tests. They are not observed application results.

| Case | Expected evidence |
| --- | --- |
| Baseline | cart.ts and receipt.js depend directly on pricing.ts. app.tsx depends indirectly through both consumers and counts once. |
| Rename calculateTotal to sumCart | One newly broken import in cart.ts. Its local alias does not change the requested public name. |
| Rename and export sumCart as calculateTotal | Zero newly broken imports. The original public binding remains available. |
| Delete pricing.ts | Two missing module requests, one in cart.ts and one in receipt.js. |

Check the source by following both imports from app.tsx. The cart requests calculateTotal under a local alias. The receipt requests calculateTax. Compare each edit to the unchanged baseline. A preserved export alone cannot prove equivalent runtime behavior.
