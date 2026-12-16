# Ripple · Software Change Intelligence Platform

**Understand the impact before you deploy.**

You rename a shared pricing function. Three files depend on its module. Which import actually breaks? Would keeping the old public name protect the caller?

Ripple lets you try both edits against one immutable source snapshot. It traces dependency paths, checks public names and shows the importing line behind each finding. You can compare alternatives before touching your working tree. No AI service or repository execution is involved.

[Quick start](#quick-start) · [Demo script · 2 min 35 s](docs/demo-script.md) · [Technical walkthrough](docs/technical-walkthrough.md) · [Verification](docs/testing.md)

![Checkout comparison with identical exposure and different import results](docs/screenshots/comparison.png)

## Key Features

- Run the bundled checkout demo offline or import a public GitHub repository at a specific commit resolved from its default branch.
- Search JavaScript and TypeScript modules, inspect imports and exports, and trace shortest paths to direct and indirect dependents.
- Simulate file deletion, export removal or source replacement without changing the original snapshot.
- Compare two proposals side by side. Inspect source locations, newly broken imports, existing failures, preserved bindings and unknown checks.
- Reopen saved snapshots and scenario history across server restarts in persistent mode.

## Quick start

Use Node.js 22.13+ and npm 10+ from the repository root. The commands below use an Ubuntu shell. A first install needs access to npm or a populated cache.

```sh
git clone https://github.com/thaslimad/ripple.git
cd ripple
npm ci
npm run build
npm run demo
```

Open [127.0.0.1:3000](http://127.0.0.1:3000) and click **Run checkout demo**. If you already have the checkout, start at `npm ci`. The production build creates the API and web files used by both launch commands.

| Mode       | Start          | Storage                           | Repository access                     |
| ---------- | -------------- | --------------------------------- | ------------------------------------- |
| Temporary  | `npm run demo` | In memory until the process exits | Bundled checkout, offline after setup |
| Persistent | `npm start`    | Local MongoDB                     | Checkout and public GitHub imports    |

![Landing screen with the checkout example and both proposed edits](docs/screenshots/landing.png)

### Persistent mode with MongoDB

Stop the temporary server with Ctrl+C. If MongoDB already listens on port 27017, run `npm start`. For a new local instance with Docker, run the following once and wait for MongoDB to accept connections.

```sh
docker run -d --name ripple-mongo -p 127.0.0.1:27017:27017 -v ripple-data:/data/db mongo:8
npm start
```

For a stopped container use `docker start ripple-mongo`. The server reads `PORT` and `MONGODB_URI` from the process environment. [The example file](.env.example) lists defaults and is not loaded automatically. To override them for one launch, run `PORT=3001 MONGODB_URI=mongodb://127.0.0.1:27017/ripple npm start`. A failed database connection stops persistent startup.

## Try a change in checkout

1. **Follow a dependency.** Select `src/pricing.ts` and open **Dependency paths**. Cart and receipt import pricing directly. The app imports both and appears once at distance two. **List edges** provides a text alternative to pan and zoom.
2. **Inspect the evidence.** Open [cart.ts](samples/checkout/src/cart.ts). It requests `calculateTotal` under the local name `total`. The receipt requests `calculateTax`. A rename can break one request while the other remains valid.
3. **Compare A and B.** The demo has already run both proposals. Open **Simulate · pricing.ts** and choose **Breaking rename** or **Keep alias** to inspect and rerun them. Choose a result column and use its history menu to reopen earlier proposals.
4. **Try deletion.** Select **Delete file**, run the simulation and inspect the two missing module requests. Reopen the original source. Every proposal starts from the same baseline.

| Edit to [pricing.ts](samples/checkout/src/pricing.ts) | Direct | Indirect | Newly broken | Evidence                             |
| ----------------------------------------------------- | -----: | -------: | -----------: | ------------------------------------ |
| Rename `calculateTotal` to `sumCart`                  |      2 |        1 |            1 | Cart still requests `calculateTotal` |
| Also export `{ sumCart as calculateTotal }`           |      2 |        1 |            0 | The requested name still resolves    |
| Remove `calculateTax`                                 |      2 |        1 |            1 | Receipt loses the tax binding        |
| Delete the file                                       |      2 |        1 |            2 | Both direct module requests fail     |

These results come from `npm run verify:demo`. Exposure measures reachability. A confirmed failure requires evidence from the static checks. A preserved name says nothing about the new function's return value.

<details>
<summary>Inspect the dependency path and simulation editor</summary>

![Dependency map with the shortest path through cart](docs/screenshots/dependencies.png)

![Original pricing source and proposed compatibility alias](docs/screenshots/editor.png)

</details>

## Try a real repository

In persistent mode paste `https://github.com/sindresorhus/array-move` into **Public repository URL** and choose **Import GitHub repo**. Note the revision, select `index.js` and choose **Simulate · index.js → Remove export → arrayMoveImmutable**. Run the simulation, inspect **Newly broken** and **Unverified**, then restart the server and reopen the snapshot.

The developer observed **two newly broken imports and two unknown checks** and recovered the saved scenario after restarting. This observation applies to the revision tested. New imports pin the current default branch commit, so future results can differ. The live smoke test uses the first supported export in `index.js`.

![Removing arrayMoveImmutable in the public repository](docs/screenshots/github.png)

## Technology Stack

Ripple uses the **MERN** stack. **MongoDB** stores projects, snapshots and scenarios. **Express.js** serves the REST API on **Node.js**, which runs analysis in worker threads. **React.js** powers the explorer, editor and comparison views.

TypeScript and npm workspaces connect the four packages. The TypeScript Compiler API parses source, Zod validates shared contracts, React Flow renders dependency graphs and Vite builds the frontend. The Node.js test runner and Playwright cover automated checks.

## How Ripple works

```mermaid
flowchart TD
  UI["React + React Flow"] <-->|"JSON /api/v1"| API["Express on Node.js"]
  Demo["Bundled source"] --> API
  GH["Public GitHub commit"] --> Archive["Bounded archive reader"]
  Archive --> API
  API <-->|"Virtual files and edits"| Worker["Analysis worker"]
  Worker --> AST["TypeScript syntax trees"]
  AST --> Graph["Module facts, edges and binding checks"]
  Graph --> Simulation["Baseline and proposed results"]
  Simulation --> Worker
  API <-->|"Snapshots and scenarios"| DB[("MongoDB or temporary store")]
```

- **Extract.** The TypeScript Compiler API parses JS, JSX, TS and TSX text. Each supported import retains the requested name, local alias and source position.
- **Resolve.** The analyzer matches relative paths against the virtual files and records importer → provider edges. Ambiguous or unsupported requests remain unverified.
- **Trace.** Reverse breadth-first search follows incoming edges. Sorted neighbors make one shortest path reproducible even when two routes exist.
- **Simulate.** Replace source, hide a public export or remove a module in memory. Recheck the candidate and match it against the original. Compare new failures, pre-existing issues, repairs, coverage and positively verified bindings. Follow recommendations back to the affected line.

| Workspace                                | Responsibility                                                          |
| ---------------------------------------- | ----------------------------------------------------------------------- |
| [apps/web](apps/web)                     | React 18, Vite, React Flow, source inspection and comparison            |
| [apps/api](apps/api)                     | Express, worker lifecycle, GitHub streaming and official MongoDB driver |
| [packages/analyzer](packages/analyzer)   | Deterministic TypeScript analysis, graph traversal and simulation       |
| [packages/contracts](packages/contracts) | Shared Zod schemas and inferred types                                   |
| [samples/checkout](samples/checkout)     | Four authored source files read by the production engine                |

The [REST API](docs/api.md) uses `/api/v1`. Create a snapshot with `POST /projects`, read it with `GET /snapshots/:sid` and request `/impact?path=...`. Under that snapshot, `POST /scenarios` saves an edit, `GET /scenarios` lists history, and `GET /compare?left=...&right=...` compares saved results. Both IDs must belong to that snapshot.

## Verify the release

```sh
npm run check
npm run verify:demo
npm run test:archive
```

The developer ran `npm run verify:host` successfully on Ubuntu. **All 22 automated tests passed with zero failures and zero skips.** The production build, TypeScript, ESLint, Prettier, checkout demo, archive safety checks, HTTP integration, MongoDB restart and live GitHub import all passed. The Playwright workflow passed three consecutive runs after the reload fix. `npm run screenshots` produced all five images in this README, including the live `array-move` example. See the [verification record](docs/testing.md).

For a full host run, start local MongoDB, allow public GitHub access and leave port 3199 free. Install Chromium with `npx playwright install chromium` if neither the Playwright browser nor system Chrome is available. Run `npm run verify:host`. See the [capture instructions](docs/demo.md) to refresh the real Playwright images.

## Scope and trust

Ripple is a loopback-only, single-user tool. Imported repositories are untrusted data. The importer validates GitHub destinations and revision, counts compressed and expanded bytes, filters paths and decodes source in memory. It never installs a repository's dependencies, runs its scripts or evaluates imports. Worker deadlines and input bounds limit analysis. Keep sensitive code out of scenarios because the database stores source and proposals.

Static checks cover a [documented subset](docs/supported-syntax.md). Dynamic loading, package resolution, type-level compatibility and re-export chains have limited coverage. Zero new issues cannot guarantee runtime correctness. Very large repositories are outside the import budget. History lists are capped and there is no automatic retention job.

Useful next steps include broader re-export resolution with provenance, paginated history and clearer navigation for dense graphs. The [architecture proposal](docs/architecture.md) records original decisions. The [technical walkthrough](docs/technical-walkthrough.md) explains the shipped behavior and trade-offs.

## AI Development Experience

The developer used **Code0 through the Frigga Cloud Labs VS Code extension** during development. Ripple's runtime analysis is deterministic.

1. **Define the comparison.** Code0 proposed comparing a rename with and without an alias against one immutable snapshot. The developer approved the design and inspected the graph and comparison in Firefox. The demo shows how identical exposure can lead to different compatibility outcomes.
2. **Restore reproducible installs.** Code0 diagnosed npm failures and recovered missing lockfile metadata. The developer ran a clean `npm ci` on Ubuntu and confirmed that the production build passed.
3. **Check import compatibility.** Code0 implemented public-name matching and fixed directory resolution. The developer ran all 22 tests successfully, including the new regression, and verified the checkout demo. The rename broke one import and the alias preserved it.
4. **Verify imports and persistence.** Code0 added bounded archive processing and MongoDB restart tests. The developer imported `array-move`, removed `arrayMoveImmutable` and observed two broken imports and two unknown checks. The saved history survived a restart.
5. **Refine the comparison workflow.** Code0 improved graph resizing and fixed a Playwright reload race by waiting for visible impact results. The developer confirmed three consecutive browser passes, a successful `npm run verify:host` and all five screenshots.

See the [detailed AI usage record](docs/ai-usage.md) for decisions, corrections and independent verification. Dependency versions and licenses are in [third-party notices](THIRD_PARTY_NOTICES.md).
