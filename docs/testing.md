# Verification and release checklist

## Recorded automated checks

Run from the repository root. This record describes the local restricted session on Node 22.23.4 and npm 10.9.9. No independent human acceptance is claimed.

| Command | Observed result |
| --- | --- |
| npm run build | Passed for contracts, analyzer, API and Vite with the SVG renderer. Cached Vite 5.4.21 and Express 4.19.2 differ from the requested fresh-install versions. |
| npm run typecheck | Passed the configured TypeScript scope. MongoDB and archive adapters are JavaScript and require separate integration checks. |
| npm test | Six test files passed. Schema, parse, graph, simulation, in-process Express and GitHub guard tests. |
| npm run verify:demo | Passed. Reachability distances 1, 1, 2. New failures for rename, alias, deletion and tax removal were 1, 0, 2 and 1. Comparison, shared-store history and unchanged snapshot passed. |
| npm run check | Build and type checking passed, then lint stopped because ESLint was unavailable. |
| npm run format:check | Prettier unavailable. A TypeScript printer pass was used for readability. |
| npm run test:http and npm run demo | EPERM on loopback. No live listener verified. |
| npm run test:mongo | Driver unavailable. No database persistence claim. |
| npm run test:archive | tar-stream unavailable. Controlled guard tests passed separately. A live public import attempt returned 502. |
| npm run test:e2e | Playwright unavailable. Headless Chrome also failed during startup with a socket permission error. No rendered inspection or screenshot. |
| npm install --package-lock-only | DNS EAI_AGAIN on the registry. No reproducible lockfile yet. |

The offline cache supplied development packages only. Do not ship node_modules or substitute an incomplete lockfile.

## Gates before release

1. Restore registry connectivity. Run `npm install` at the root. Inspect the generated lockfile, run `npm ls --depth=0` and confirm the declared versions. Reproduce using `npm ci` in a clean checkout after the lockfile is committed. Confirm React Flow is present.
2. Run `npm run format`, review the diff, then `npm run check`, `npm run verify:demo`, `npm run test:http` and `npm run test:archive`. Resolve and record any failures.
3. With a disposable local MongoDB on port 27017 run `npm run test:mongo`. The test creates a uniquely named database and drops that generated test database after its reconnect assertions. Restart the persistent API separately to verify the real browser history.
4. Start `npm run demo` on port 3000. In another terminal run `npx playwright install chromium` and `npm run test:e2e`. Inspect the console and failed requests. Check wide and narrow views, keyboard access and contrast. The demo test uses the default port.
5. Stop the demo, run `npm start`, and import a small public repository. Compare the SHA, exclusions and import coordinates to the actual source. Verify errors for invalid URLs and unsupported syntax.
6. Review the license inventory and inspect staged files for generated content or private values. Check `git status -sb` and `git diff --check`. Review screenshots before publishing. Do not push until explicitly authorized.

## Security and assessment review

The implementation separates the pure analyzer, project adapters, HTTP validation and UI. The comparison evidence is reproducible without the network. Source text is never imported as executable code. Same-origin and loopback limits, schema validation, no-sniff, resource budgets and worker termination are defense layers for a local tool. The code uses a fixed GitHub API and archive origin and does not send credentials. No production security certification or full dependency audit has been completed.

For the technical and problem-solving criteria, trace one finding through its baseline and candidate check. For maintainability, review the typed interfaces and tests alongside the plain JavaScript adapters. For AI use and independent understanding, use the dated Git history, AI notes and interview exercises. Functionality and repository quality still depend on the complete installation, persistent-mode checks, CI or independent reproduction and actual UI review. Avoid scoring these before the gates pass.
