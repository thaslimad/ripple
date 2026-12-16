# Release verification

## Two sets of evidence

The developer ran `npm ci`, production build, type checking, ESLint, Prettier and all **21** then-current tests on Ubuntu before the release changes. They reported passing archive, HTTP, Playwright, two-process MongoDB and live GitHub checks. In Firefox they inspected checkout, the graph, editor and comparison. They imported `sindresorhus/array-move`, removed `arrayMoveImmutable`, observed two newly broken imports and two unknown checks, then restarted the app and recovered the import and saved history.

The following are CodeZero reruns after the resolver and UI changes on Node 22.23.4. Host results above apply to the earlier build.

| Command                   | Result                                                                                                                                                                 |
| ------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run check`           | Passed all four workspace builds, type check, lint, formatting and eight test files. Vite ignored a React Flow module-level `use client` directive.                    |
| Individual case run below | 22 passed, zero failed, zero skipped. Includes the new directory regression.                                                                                           |
| `npm run verify:demo`     | Passed. Two direct, one indirect. Rename 1, alias 0, deletion 2, remove tax 1. Checked comparison, unchanged baseline, session history and server-rendered React text. |
| `npm run test:archive`    | Passed archive filtering and rejection checks. Controlled imports exercise the same production analyzer.                                                               |
| `npm run test:http`       | Loopback listen denied with EPERM. The in-process Express test passed separately.                                                                                      |
| `npm run test:mongo`      | EPERM connecting to 127.0.0.1:27017 before database verification.                                                                                                      |
| `npm run test:github`     | Import returned 502. The restricted session could not read the live archive.                                                                                           |
| `npm run test:e2e`        | Test server could not start. A separate Chrome attempt failed at socket setup. The latest layout, resize assertions and one-column reload assertion need a host run.   |

To see individual test names after a build on Node 22, run

```sh
node --experimental-strip-types --experimental-test-isolation=none --test packages/*/test/*.test.ts apps/api/test/*.test.ts
```

## Reproduce on Ubuntu

Use a clean checkout for the install. Start MongoDB on 127.0.0.1:27017, allow anonymous public GitHub access and keep 3199 free. Playwright uses installed Linux Chrome when bundled Chromium is absent. If needed, install the browser after `npm ci` with `npx playwright install chromium`.

```sh
npm ci
npm run verify:host
```

The aggregate command stops on the first failure. To isolate a failure, run the scripts in the table individually after building. The browser test starts a temporary server. The MongoDB test uses a unique local database, checks indexes, saved data, cross-snapshot rejection and a second server process, then drops only its generated database. The live test is sensitive to rate limits and upstream changes.

To refresh publication screenshots follow [the capture steps](demo.md). The original four published examples came from the developer's browser run before the responsive adjustments. Treat browser checks and latest captures as outstanding until verified on the host.

## Assessment evidence

| Criterion                      | Evidence                                                               | Remaining consideration                                                              |
| ------------------------------ | ---------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| Implementation · 25%           | Virtual compiler host, worker, Express, React Flow and MongoDB indexes | Rerun network-backed integrations on the final build                                 |
| Maintainability · 20%          | Four workspaces, schemas, regression cases and lockfile                | ESLint 9.39.5 produced a deprecation warning. Retest a supported upgrade separately. |
| Problem solving · 15%          | Reverse traversal and positive binding evidence                        | Static names cannot establish runtime behavior                                       |
| AI usage · 15%                 | [Five activities](ai-usage.md) with corrections and outcomes           | Keep personal claims limited to work performed                                       |
| Functionality · 10%            | 22 cases, archive and checkout verifiers, host workflow                | Verify recent browser changes                                                        |
| Documentation · 10%            | Setup, scenarios, API, images and walkthrough                          | Capture and review the public example                                                |
| Independent understanding · 5% | [Technical exercises](interview-guide.md) and source fixture           | Explain one shortest path and one unknown check personally                           |

Review `git status --short` and `git diff --check`. Keep environment overrides, profiles, dependencies, test artifacts and build output out of Git. Inspect every selected image and any labels before sharing. No independent security certification or full dependency advisory audit is claimed. Publication requires explicit approval.
