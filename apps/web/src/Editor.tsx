import { useState } from "react";
import type { Edit } from "@ripple/contracts";
import type { Snapshot } from "./client";

export function preset(original: string, alias: boolean) {
  const renamed = original.replace("calculateTotal", "sumCart");
  return renamed + (alias ? "\nexport { sumCart as calculateTotal };" : "");
}

export function Editor({
  file,
  demo,
  save,
  cancel,
}: {
  file: Snapshot["analysis"]["modules"][number];
  demo: boolean;
  save: (label: string, change: Edit, side: string) => void;
  cancel: () => void;
}) {
  const { path } = file;
  const [source, write] = useState(file.source),
    [name, pick] = useState(file.exports[0] || ""),
    [label, title] = useState("");
  const [mode, operation] = useState<Edit["kind"]>("replaceSource");
  const [side, slot] = useState("A");
  function apply(alias: boolean) {
    write(preset(file.source, alias));
    title(alias ? "Preserve alias" : "Rename only");
    slot(alias ? "B" : "A");
  }
  function submit() {
    const change: Edit =
      mode === "replaceSource"
        ? { kind: mode, path, source }
        : mode === "removeExport"
          ? { kind: mode, path, name }
          : { kind: mode, path };
    save(label.trim() || (mode + " · " + path).slice(0, 80), change, side);
  }
  return (
    <article className="editor">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <div className="row">
          <h3>{path}</h3>
          <select
            aria-label="Change type"
            value={mode}
            onChange={(e) => {
              operation(e.target.value as Edit["kind"]);
              title("");
            }}
          >
            <option value="replaceSource">Replace source</option>
            <option value="removeExport" disabled={!file.exports.length}>
              Remove export
            </option>
            <option value="deleteFile">Delete file</option>
          </select>
          <input
            aria-label="Scenario name"
            placeholder="Scenario name"
            maxLength={80}
            value={label}
            onChange={(e) => title(e.target.value)}
          />
        </div>
        {mode === "replaceSource" ? (
          <>
            {demo && path === "src/pricing.ts" && (
              <div className="row">
                <span className="sub">Try a preset</span>
                <button type="button" onClick={() => apply(false)}>
                  Breaking rename
                </button>
                <button type="button" onClick={() => apply(true)}>
                  Keep alias
                </button>
              </div>
            )}
            <div className="pair">
              <label>
                Original · read only
                <textarea readOnly value={file.source} />
              </label>
              <label>
                Proposed source
                <textarea
                  aria-label="Proposed source"
                  spellCheck={false}
                  value={source}
                  onChange={(e) => write(e.target.value)}
                />
              </label>
            </div>
          </>
        ) : mode === "removeExport" ? (
          <label>
            Hide this public name{" "}
            <select
              aria-label="Export"
              value={name}
              onChange={(e) => pick(e.target.value)}
            >
              {file.exports.map((n) => (
                <option key={n}>{n}</option>
              ))}
            </select>
          </label>
        ) : (
          <p>
            Remove this module from the scenario. The original file stays
            intact.
          </p>
        )}
        <div className="row">
          <label>
            Show result in{" "}
            <select
              aria-label="Result column"
              value={side}
              onChange={(e) => slot(e.target.value)}
            >
              <option>A</option>
              <option>B</option>
            </select>
          </label>
          <button className="primary">Run simulation</button>
          <button type="button" onClick={cancel}>
            Cancel
          </button>
        </div>
        <small>
          Edits are saved in scenario history. Leave sensitive data out of
          proposals.
        </small>
      </form>
    </article>
  );
}
