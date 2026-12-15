# Ripple — Software Change Intelligence Platform

**Understand the impact before you deploy.**

A shared export can disappear without changing a single dependency edge. Ripple lets a developer compare two proposed edits against one immutable snapshot, follow consumer paths and inspect the exact import that loses a public name.

**Verification status** · The compiled analyzer, in-process Express demo and SVG web build passed locally. A complete dependency install, lockfile, live MongoDB, HTTP listener, React Flow rendering, archive ingestion and browser verification are outstanding. See [test evidence](docs/testing.md) before treating this as a release.

## Try the checkout example

One click on **Run checkout demo** reads four source files and saves two proposed edits. In the verified in-process run, both alternatives exposed two direct dependents and one indirect dependent. Renaming `calculateTotal` to `sumCart` broke the import in `cart.ts`. Adding `export { sumCart as calculateTotal }` preserved it. Removing the pricing file lost two module requests.

These values come from the [sample source](samples/checkout/src) and [verification script](e2e/verify.mjs). Only the proposed edits are presets. The analyzer calculates all findings. Zero new static issues cannot establish behavior or signature compatibility.

## Install and run

Use Node.js 22.13+ and npm 10+ at the repository root. The initial install needs registry access. While the lockfile is pending use `npm install`. After reviewing and committing the generated root package-lock.json use `npm ci` on a clean checkout.

```sh
npm install
npm run build
npm run verify:demo
npm run demo
```

The verification command exercises the actual Express routes and workers without opening a socket. For the web app open [localhost](http://127.0.0.1:3000). Demo mode requires no database or GitHub requests. History lasts until the process exits. Only run one listener per port.

### Persistent mode

Start an existing local MongoDB instance, or use a local container if you have Docker access. Bind only to loopback.

```sh
docker run -d --name ripple-mongo -p 127.0.0.1:27017:27017 -v ripple-data:/data/db mongo:8
npm start
```

To reuse an existing container run `docker start ripple-mongo`. Defaults are listed in [.env.example](.env.example). The server reads `PORT` and `MONGODB_URI` from the process. For a private local environment file use `node --env-file=.env apps/api/start.mjs`. Do not commit credentials. This mode uses the official MongoDB driver and enables public imports. Test a small public project such as `https://github.com/sindresorhus/is-number` if available, or a public repository you control. No token is needed. Availability and supported syntax vary.

### Development and checks

| Command | Purpose |
| --- | --- |
| `npm run build` | Compile contracts, analyzer and API in dependency order, then bundle React with Vite |
| `npm run dev` | Start Vite in a second terminal with a running API on port 3000 |
| `npm test` | Run Node test files against compiled packages. Rebuild after changing production code. |
| `npm run check` | Build, type check, lint, verify formatting and test |
| `npm run test:http` | Exercise the API over a loopback socket |
| `npm run test:mongo` | Test a unique local database across a reconnect |
| `npm run test:archive` | Validate generated archives without GitHub |
| `npm run test:e2e` | Run Playwright with the demo server running and Chromium installed |

## How the pieces fit

```text
apps/web       React + Vite → Express JSON API in apps/api
                                ├─ demo files or pinned GitHub archive
                                ├─ bounded Node worker → packages/analyzer
                                └─ MongoDB projects, snapshots, modules and scenarios
packages/contracts     shared Zod schemas and TypeScript types
samples/checkout       original demo input, read as text
e2e                    comparison verifier and browser walkthrough
```

Explore the dependency map or keyboard-accessible file list, inspect source, then simulate deletion, public export removal or complete source replacement. Compare columns from the same snapshot. The UI keeps exposure, confirmed failures, existing issues and uncertain checks separate. React Flow is selected during a full build. The included SVG renderer supports selection and zoom on a minimal offline installation.

## Scope and safety

Single-user, local use only. Importing reads a bounded, pinned public archive into memory. Imported code is never evaluated, built or installed. Source and edits are stored in persistent mode, so use non-sensitive inputs. The interface does not provide data deletion yet. Keep your database private.

Coverage is intentionally limited to a documented [ES module subset](docs/supported-syntax.md). Larger projects, aliases, type-level checks, re-export chains and CommonJS need further work. Next priorities are a verified clean install, live integration checks, data lifecycle controls and broader resolution coverage.

## Evidence and review

- [Demo and screenshot instructions](docs/demo.md) · [Tests and remaining gates](docs/testing.md)
- [Architecture proposal](docs/architecture.md) · [Implemented API and departures](docs/api.md)
- [CodeZero development log](docs/ai-usage.md) · [Interview guide](docs/interview-guide.md)
- [Third-party notices](THIRD_PARTY_NOTICES.md)

CodeZero assisted with architecture, implementation and test design. The runtime uses deterministic static rules and has no AI service dependency.
