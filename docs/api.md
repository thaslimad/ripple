# Local API

Base path `/api/v1`. JSON requests and responses. Failures contain a safe message. Use loopback on the same origin. The server accepts at most 240 API requests per minute and JSON bodies up to 512 KiB. Error statuses include 400 for validation, 404 for unavailable resources, 409 for stale rules, 413 for size, 422 for invalid edits, 429 for busy or rate limited and 502–504 for upstream or timeout errors.

| Method and route                                 | Behavior                                                                                                           |
| ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------ |
| GET /projects                                    | Recent snapshot summaries and a GitHub availability flag                                                           |
| POST /projects                                   | Send `{"kind":"demo"}` or `{"kind":"github","url":"https://github.com/owner/repo"}`. Returns 201 with snapshot id. |
| GET /snapshots/:sid                              | Project, revision, source modules, graph, baseline checks and exclusions                                           |
| GET /snapshots/:sid/impact?path=src%2Fpricing.ts | Reverse BFS records with path, distance and next provider                                                          |
| POST /snapshots/:sid/scenarios                   | Send label and edit. Returns 201 with the scenario and computed result.                                            |
| GET /snapshots/:sid/scenarios                    | Saved scenario summaries                                                                                           |
| GET /snapshots/:sid/scenarios/:id                | Full proposal and evidence, scoped to that snapshot                                                                |
| GET /snapshots/:sid/compare?left=UUID&right=UUID | Shared and unique failures and both coverage summaries                                                             |

Example request bodies for the scenarios route

```json
{
  "label": "Remove tax",
  "edit": {
    "kind": "removeExport",
    "path": "src/pricing.ts",
    "name": "calculateTax"
  }
}
```

Use kind deleteFile with just the path, or replaceSource with a source string and path. Requests carry existing virtual paths. The edit never names a local filesystem location.

## Differences from the original design

The bounded import returns a completed snapshot synchronously. The UI displays progress during the request. This avoids a durable queue but a disconnected client may miss the response. Snapshot detail includes source instead of per-module calls. Two concurrent analysis workers are allowed, with a 15-second deadline and 256 MiB old-generation limit each. The server stores one module document per path and publishes the snapshot after those writes. No transaction or automatic orphan sweep is provided. Recent history is capped at 50 snapshots and 100 scenario summaries per snapshot in persistent mode. There is no pagination, account system, retention job or project deletion endpoint.

The demo command uses an explicit in-memory store capped at 20 snapshots and 200 scenarios. It never converts a failed MongoDB connection to a successful temporary session. Reopening after restart requires persistent mode.

## Comparison evidence

The comparison route also returns preservedByLeft and preservedByRight. These arrays describe baseline imports that fail on one side and still resolve on the other. Absence from a failure list is insufficient evidence. Scenarios store the positive binding keys used for this comparison. Snapshots from earlier analyzer versions must be reanalyzed before saving changes under the current rules.
