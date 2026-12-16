# Release verification

## Final Ubuntu results

The developer confirmed that `npm run verify:host` passed on Ubuntu after the Playwright reload fix in `be05b35`. The developer also verified a clean `npm ci` and inspected checkout, the graph, the editor and the comparison in Firefox. These results come from the developer's machine. [The development record](ai-usage.md) covers CodeZero's separate checks and earlier sandbox limitations.

| Command                | Verified result                                                                                                                                                                      |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `npm run check`        | All four workspace builds, TypeScript, ESLint and Prettier passed. All 22 automated tests passed across eight files with zero failures and zero skips.                               |
| `npm run verify:demo`  | Two direct and one indirect dependent. Rename broke one import, the alias preserved it, deletion lost two requests and removing tax broke one import. The baseline stayed unchanged. |
| `npm run test:archive` | Archive filtering, rejection and size checks passed.                                                                                                                                 |
| `npm run test:http`    | HTTP integration passed, including invalid input and snapshot isolation.                                                                                                             |
| `npm run test:e2e`     | Three consecutive passes after the reload fix, including viewport resizing and restoring a single scenario column. The full host run also passed.                                    |
| `npm run test:mongo`   | Two API processes verified persistence, indexes, unchanged source and cross-snapshot isolation.                                                                                      |
| `npm run test:github`  | Live import, revision resolution, analysis and simulation passed for `sindresorhus/array-move`.                                                                                      |
| `npm run screenshots`  | The separate capture run produced all five README images, including the public repository analysis.                                                                                  |

In the real repository example, removing `arrayMoveImmutable` produced **two newly broken imports and two unknown checks**. The developer also restarted the application and recovered the imported snapshot and saved scenario history. A later upstream revision may produce different results.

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

Follow [the capture steps](demo.md) to reproduce the landing page, dependency map, editor, comparison and GitHub screenshots.

## Assessment evidence

| Criterion                      | Evidence                                                                        | Remaining consideration                                                              |
| ------------------------------ | ------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| Implementation · 25%           | Virtual compiler host, worker, Express, React Flow and verified MongoDB indexes | Anonymous GitHub imports depend on network availability and rate limits              |
| Maintainability · 20%          | Four workspaces, schemas, regression cases and lockfile                         | ESLint 9.39.5 produced a deprecation warning. Retest a supported upgrade separately. |
| Problem solving · 15%          | Reverse traversal and positive binding evidence                                 | Static names cannot establish runtime behavior                                       |
| AI usage · 15%                 | [Five activities](ai-usage.md) with corrections and outcomes                    | Keep personal claims limited to work performed                                       |
| Functionality · 10%            | 22 tests, three consecutive browser passes and the complete host run            | Repeat the workflow after changes to navigation or request timing                    |
| Documentation · 10%            | Setup, API, walkthrough and five screenshots                                    | Refresh captures when the interface changes                                          |
| Independent understanding · 5% | [Technical exercises](interview-guide.md) and source fixture                    | Explain one shortest path and one unknown check personally                           |

Review `git status --short` and `git diff --check`. Keep environment overrides, profiles, dependencies, test artifacts and build output out of Git. Inspect every selected image and any labels before sharing. No independent security certification or full dependency advisory audit is claimed. Publication requires explicit approval.
