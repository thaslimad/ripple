import { chain, type Scenario, type Saved, type Delta } from "./client";
import type { Issue } from "@ripple/contracts";

function Findings({ title, items }: { title: string; items: Issue[] }) {
  if (!items.length) return null;
  return (
    <details open={title === "Newly broken" || title === "Introduced"}>
      <summary>
        {title} · {items.length}
      </summary>
      {items.map((i, n) => (
        <div className="finding" key={n}>
          <code>
            {i.at.path}:{i.at.line}:{i.at.column}
          </code>
          <p>
            {i.rule === "missingExport"
              ? "Missing export"
              : i.rule === "missingModule"
                ? "Missing module"
                : "Unverified"}{" "}
            · {i.specifier} {i.name}
          </p>
          {i.detail}
        </div>
      ))}
    </details>
  );
}
export function Card({
  side,
  row,
  history,
  load,
}: {
  side: string;
  row: Scenario | null;
  history: Saved[];
  load: (s: string) => void;
}) {
  const r = row?.result;
  const count = r ? r.newlyBroken.length + r.introduced.length : 0;
  const tone = !r
    ? ""
    : count
      ? "bad"
      : r.unknown.length + r.diagnostics.length
        ? "warn"
        : "ok";
  return (
    <article className={"card " + tone}>
      <div className="row">
        <b className="badge">{side}</b>
        <select
          aria-label={"Scenario " + side}
          value={row?.id || ""}
          onChange={(e) => load(e.target.value)}
        >
          <option value="" disabled>
            Choose from history
          </option>
          {history.map((h) => (
            <option key={h.id} value={h.id}>
              {h.label} · {new Date(h.createdAt).toLocaleTimeString()}
            </option>
          ))}
        </select>
      </div>
      {r && row ? (
        <>
          <div className="verdict">
            <strong>{count}</strong>
            <div>
              {count === 1 ? "new failure" : "new failures"}
              <small>{row.edit.path}</small>
            </div>
          </div>
          <div className="metrics">
            {[
              [r.impact.filter((x) => x.distance === 1).length, "Direct"],
              [r.impact.filter((x) => x.distance > 1).length, "Indirect"],
              [r.newlyBroken.length, "Broken"],
              [r.unknown.length, "Unknown"],
            ].map(([n, label]) => (
              <div key={label}>
                <b>{n}</b>
                <small>{label}</small>
              </div>
            ))}
          </div>
          <Findings title="Newly broken" items={r.newlyBroken} />
          <Findings title="Introduced" items={r.introduced} />
          <Findings title="Existing" items={r.preExisting} />
          <Findings title="Repaired" items={r.repaired} />
          <Findings title="Retired" items={r.retired} />
          <Findings title="Unverified" items={r.unknown} />
          {!count && tone === "ok" && (
            <p className="tip">
              No new static failures. Test behavior and signatures separately.
            </p>
          )}
          {r.recommendations.map((t) => (
            <p className="tip" key={t}>
              {t}
            </p>
          ))}
          <details>
            <summary>Paths and changed edges</summary>
            {r.impact.map((i) => (
              <p key={i.path}>{chain(r.impact, i.path)}</p>
            ))}
            <p>Added · {r.added.join(", ") || "None"}</p>
            <p>Removed · {r.removed.join(", ") || "None"}</p>
          </details>
          <details>
            <summary>
              Proposed change · {r.diagnostics.length} diagnostics
            </summary>
            <pre>
              {row.edit.kind === "replaceSource"
                ? row.edit.source
                : row.edit.kind === "removeExport"
                  ? "Hide " + row.edit.name
                  : "Delete module"}
            </pre>
            {r.diagnostics.map((d, i) => (
              <p key={i}>
                {d.at.path}:{d.at.line} · {d.message}
              </p>
            ))}
          </details>
        </>
      ) : (
        <p className="sub">
          Select a saved change above or simulate a proposal for this column.
        </p>
      )}
    </article>
  );
}
export function Differences({
  diff,
  a,
  b,
}: {
  diff: Delta;
  a: Scenario;
  b: Scenario;
}) {
  const same = a.edit.path === b.edit.path;
  const changed = diff.leftOnly.length + diff.rightOnly.length;
  return (
    <section className="delta" aria-label="Comparison summary">
      <h3>
        {same ? "Same dependency exposure" : "Different target modules"} ·{" "}
        {changed
          ? "different compatibility outcomes"
          : "same confirmed failure set"}
      </h3>
      {(
        [
          ["A", diff.preservedByLeft],
          ["B", diff.preservedByRight],
        ] as const
      ).map(
        ([side, issues]) =>
          issues.length > 0 && (
            <p key={side}>
              {side} preserves {issues.length}{" "}
              {issues.length === 1 ? "binding" : "bindings"} lost in{" "}
              {side === "A" ? "B" : "A"} ·{" "}
              <code>{[...new Set(issues.map((i) => i.name))].join(", ")}</code>
            </p>
          ),
      )}
      <p>
        New failures · {diff.leftOnly.length} only in A · {diff.shared.length}{" "}
        shared · {diff.rightOnly.length} only in B
      </p>
      <Findings title="A only" items={diff.leftOnly} />
      <Findings title="Shared" items={diff.shared} />
      <Findings title="B only" items={diff.rightOnly} />
    </section>
  );
}
