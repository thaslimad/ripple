import type { Edit, Result, Issue } from "@ripple/contracts";
import { analyzeFacts, type Analysis } from "./analyze.js";
import { extract } from "./extract.js";
import { impact } from "./graph.js";
export class InvalidEdit extends Error {}
export function simulate(
  base: Analysis,
  edit: Edit,
  excluded: string[] = [],
): Result {
  const original = base.modules.find((m) => m.path === edit.path);
  if (!original) throw new InvalidEdit("Select a module in this snapshot");
  const files = base.modules.filter((m) => m !== original);
  if (edit.kind === "replaceSource") {
    const next = extract({ path: edit.path, source: edit.source });
    const error = next.diagnostics.find((d) => d.code === "syntax");
    if (error)
      throw new InvalidEdit(
        error.at.line + ":" + error.at.column + " " + error.message,
      );
    files.push(next);
  } else if (edit.kind === "removeExport") {
    if (!original.exports.includes(edit.name))
      throw new InvalidEdit("Choose a known public export");
    files.push({
      ...original,
      exports: original.exports.filter((s) => s !== edit.name),
    });
  }
  const after = analyzeFacts(files, excluded);
  const prior = new Map(base.checks.map((c) => [c.key, c]));
  const current = new Map(after.checks.map((c) => [c.key, c]));
  const edges = (a: Analysis) =>
    new Set(a.graph.edges.map((e) => e.from + " → " + e.to));
  const start = edges(base),
    end = edges(after);
  const result: Result = {
    verifiedBindings: after.checks
      .filter(
        (c) =>
          c.status === "valid" &&
          prior.get(c.key)?.status === "valid" &&
          c.key !== JSON.stringify([c.request, ""]),
      )
      .map((c) => c.key),
    impact: impact(base.graph, edit.path),
    newlyBroken: [],
    introduced: [],
    preExisting: [],
    retired: [],
    repaired: [],
    unknown: [],
    recommendations: [],
    diagnostics: after.modules.flatMap((m) => m.diagnostics),
    added: [...end].filter((e) => !start.has(e)),
    removed: [...start].filter((e) => !end.has(e)),
  };
  for (const c of after.checks) {
    const was = prior.get(c.key);
    const issue = c.issue;
    if (!issue) continue;
    if (c.status === "unknown" || was?.status === "unknown") {
      result.unknown.push({
        ...issue,
        rule: "unknown",
        detail:
          was?.status === "unknown"
            ? "Baseline request was unverified"
            : issue.detail,
      });
    } else if (was?.status === "invalid") result.preExisting.push(issue);
    else if (was?.status === "valid") result.newlyBroken.push(issue);
    else {
      const moduleCheck = prior.get(JSON.stringify([c.request, ""]));
      if (moduleCheck && moduleCheck.status !== "valid")
        result.unknown.push({
          ...issue,
          rule: "unknown",
          detail: "Baseline provider was unresolved",
        });
      else result.introduced.push(issue);
    }
  }
  for (const c of base.checks) {
    if (c.status !== "invalid" || !c.issue) continue;
    const next = current.get(c.key);
    if (next?.status === "valid") result.repaired.push(c.issue);
    else if (!next) result.retired.push(c.issue);
  }
  result.recommendations = [...new Set(failures(result).map(advice))];
  if (result.unknown.length || result.diagnostics.length)
    result.recommendations.push(
      "Review excluded checks and run your project tests before relying on this comparison.",
    );
  return result;
}
function advice(i: Issue) {
  const site = i.at.path + ":" + i.at.line;
  return i.rule === "missingModule"
    ? "Restore " + i.specifier + " or migrate the request at " + site + "."
    : "Keep the public export “" +
        i.name +
        "” with an alias or update the import at " +
        site +
        ".";
}
const failures = (r: Result) => [...r.newlyBroken, ...r.introduced];
export function compare(left: Result, right: Result) {
  const a = failures(left),
    b = failures(right);
  const keys = (items: Issue[]) => new Set(items.map((i) => i.key));
  const l = keys(a),
    r = keys(b);
  const validLeft = new Set(left.verifiedBindings),
    validRight = new Set(right.verifiedBindings);
  return {
    preservedByLeft: right.newlyBroken.filter(
      (i) => i.rule === "missingExport" && validLeft.has(i.key),
    ),
    preservedByRight: left.newlyBroken.filter(
      (i) => i.rule === "missingExport" && validRight.has(i.key),
    ),
    shared: a.filter((i) => r.has(i.key)),
    leftOnly: a.filter((i) => !r.has(i.key)),
    rightOnly: b.filter((i) => !l.has(i.key)),
    coverage: [left, right].map((x) => ({
      unknown: x.unknown.length,
      diagnostics: x.diagnostics.length,
    })),
  };
}
