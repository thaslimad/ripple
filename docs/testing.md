# Verification record · 16 December 2026

## Local automated checks

Run at the repository root with Node 22.23.4 and npm 10.9.9.

| Check                    | Evidence                                                                                                                                                                                                                                    |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Dependency tree          | npm ls --depth=0 resolved four linked workspaces. The lockfile contains registry URLs and integrity for all 296 external records.                                                                                                           |
| Clean dependency install | An isolated npm ci --offline --ignore-scripts installed 274 packages. The installed esbuild binary reported 0.25.12. A regular npm ci reached esbuild but its nested process hit EPERM. Repeat with lifecycle scripts on the host.          |
| npm run check            | Passed build, root TypeScript check, ESLint with zero warnings allowed, Prettier check and all eight test files. JavaScript adapters outside src also have separate integration checks.                                                     |
| Web build                | Vite 6.4.6 bundled React Flow. 56 modules, 353.40 kB JS and 22.86 kB CSS. Vite reported the dependency's client directive was ignored in the client-only bundle.                                                                            |
| npm test                 | Contracts, parser/resolver, graph, simulation, preservation evidence, Express, GitHub guard and controlled archive integration test files passed.                                                                                           |
| npm run verify:demo      | Express plus real analysis workers verified direct/indirect counts 2/1, newly broken counts 1/0/2/1 for rename, alias, deletion and tax removal, and the preserved calculateTotal name. Unchanged baseline and shared-store history passed. |
| npm run test:archive     | Archive extraction, exclusion and invalid entry checks passed. The controlled import also verifies the pinned revision through analysis and saving a simulation.                                                                            |
| npm run test:http        | Loopback listen returned EPERM. In-process HTTP message tests passed separately.                                                                                                                                                            |
| npm run test:mongo       | The installed driver received EPERM connecting to 127.0.0.1:27017. The test could not proceed to database assertions.                                                                                                                       |
| npm run test:e2e         | Local test server could not start. Separate installed Chrome launch hit a socket permission error. No final visual or screenshot verification.                                                                                              |
| npm run test:github      | The public array-move request returned the adapter's 502. Live access, remote content and current GitHub response remain unverified.                                                                                                        |

## Independent observations

The automated demo also loads the real preset functions and checks the editor, scenario cards and preservation summary with React server rendering. Markup assertions do not test the browser layout, interaction or accessibility.

The developer reported a successful npm install, startup via npm run demo, a rendered frontend, four analyzed modules and four edges. These observations preceded the final interface changes. Human verification of the simulations, new layout, GitHub import, persistence and restart remains pending.

## Reproduce on Ubuntu

Use a clean checkout if preserving an existing node_modules directory matters. Ensure local MongoDB is accepting connections on port 27017. The browser suite starts its own server on port 3199. It uses installed Chrome on Linux when Playwright's Chromium is unavailable. Otherwise install Chromium using `npx playwright install chromium`.

```sh
npm ci --no-audit --no-fund
npm run verify:host
```

The command stops on first failure. Rerun individual scripts from package.json to isolate other checks. The MongoDB test creates only a unique local test database, checks project deduplication and indexes, creates a scenario, starts a fresh API process, verifies its history, compares the original snapshot, tests cross-snapshot rejection and drops that test database. The live import is anonymous. Inspect real captures under test-results and follow the [demo checklist](demo.md).

## Release review

- npm identified ESLint 9.39.5 as unsupported. The installed TypeScript ESLint plugin accepts 10. An isolated trial failed fetching a dependency, so the reproducible release retains the passing version. Review the [ESLint support table](https://eslint.org/version-support/) before upgrading in a connected checkout.
- The review covered normal input validation, archive handling, resource bounds, server cleanup and error behavior. The lockfile is versioned. Dependencies, build output, environment overrides, browser profiles and screenshots stay out of Git. No independent security certification or complete dependency advisory audit is claimed.
- Review the final diff and screenshot contents, run the host gates, and ensure no credential-bearing files or unrelated generated files are staged. Keep publication pending explicit approval.

| Assessment criterion               | Concrete evidence                                                                | Remaining review                                         |
| ---------------------------------- | -------------------------------------------------------------------------------- | -------------------------------------------------------- |
| Technical implementation · 25%     | TypeScript virtual host, worker, Express, React Flow and official MongoDB driver | Live restart and GitHub evidence                         |
| Maintainability · 20%              | Four workspace boundaries, schema contracts, lint, type check and formatting     | Upgrade lint tooling and expand JS adapter type coverage |
| Problem solving · 15%              | Stable binding matching, reverse traversal and evidence of preserved names       | Unsupported syntax remains explicitly scoped             |
| AI usage · 15%                     | Five activities and observed outcomes in ai-usage.md                             | Human validation of the final changes                    |
| Functionality and testing · 10%    | Eight files and the end-to-end in-process scenario verifier                      | Real browser, loopback and database checks               |
| Repository and documentation · 10% | Lockfile, focused local commits, setup and walkthrough                           | Review captures and authorize publication                |
| Independent understanding · 5%     | Interview exercises and an inspectable checkout fixture                          | Explain the results from source personally               |
