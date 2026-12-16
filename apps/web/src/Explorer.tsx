import { useEffect, useRef, useState } from "react";
import {
  ReactFlow,
  Controls,
  Background,
  MarkerType,
  Position,
  type Node,
  type ReactFlowInstance,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import type { Impact } from "@ripple/contracts";
import { chain, type Snapshot } from "./client";

type Props = {
  snapshot: Snapshot;
  path: string;
  select: (path: string) => void;
  impact: Impact | undefined;
  impactError: string;
  retry: () => void;
  broken: string[];
};

const fit = { padding: 0.16, maxZoom: 1.1 };

function MapView({
  snapshot,
  path,
  select,
  impact,
  broken,
}: Props & { impact: Impact }) {
  const container = useRef<HTMLDivElement>(null);
  const [flow, setFlow] = useState<ReactFlowInstance>();
  const [vertical, setVertical] = useState(false);
  useEffect(() => {
    if (!flow) return;
    let frame = 0;
    const observer = new ResizeObserver(([entry]) => {
      if (!entry) return;
      setVertical(entry.contentRect.width < 550);
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => void flow.fitView(fit));
    });
    observer.observe(container.current!);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [flow]);
  const graph = snapshot.analysis.graph;
  const visited = new Set([path, ...impact.map((i) => i.path)]);
  const providers = graph.edges
    .filter((e) => e.from === path && !visited.has(e.to))
    .map((e) => e.to);
  const distances = [...new Set(impact.map((i) => i.distance))].sort(
    (a, b) => b - a,
  );
  const columns = [
    ...distances.map((d) => ({
      label: d === 1 ? "Direct" : "Indirect",
      files: impact.filter((i) => i.distance === d).map((i) => i.path),
    })),
    { label: "Selected", files: [path] },
    { label: "Dependency", files: providers },
  ];
  const nodes: Node[] = columns.flatMap(({ label, files }, col) =>
    files.map((id, row) => ({
      id,
      position: vertical
        ? { x: (row - (files.length - 1) / 2) * 188, y: col * 114 }
        : { x: col * 250, y: (row - (files.length - 1) / 2) * 92 },
      sourcePosition: vertical ? Position.Bottom : Position.Right,
      targetPosition: vertical ? Position.Top : Position.Left,
      className: "module " + label + (broken.includes(id) ? " broken" : ""),
      ariaLabel:
        label + " " + id + (broken.includes(id) ? " · Issue in A or B" : ""),
      data: {
        label: (
          <div title={id}>
            <small>
              {label}
              {broken.includes(id) ? " · Issue" : ""}
            </small>
            {id.split("/").pop()}
          </div>
        ),
      },
    })),
  );
  const visible = new Set(nodes.map((n) => n.id));
  const edges = graph.edges
    .filter((e) => visible.has(e.from) && visible.has(e.to))
    .map((e) => ({
      id: JSON.stringify(e),
      source: e.from,
      target: e.to,
      style: { stroke: "#799bb8", strokeWidth: 1.7 },
      markerEnd: { type: MarkerType.ArrowClosed, color: "#87afcc" },
    }));
  return (
    <div className="flow" ref={container}>
      <ReactFlow<Node>
        key={vertical ? "vertical" : "horizontal"}
        onInit={setFlow}
        colorMode="dark"
        nodes={nodes}
        edges={edges}
        nodesDraggable={false}
        nodesConnectable={false}
        edgesFocusable={false}
        deleteKeyCode={null}
        fitView
        fitViewOptions={fit}
        minZoom={0.08}
        onNodeClick={(_, node) => select(node.id)}
      >
        <Background gap={20} color="#324761" />
        <Controls showInteractive={false} />
      </ReactFlow>
    </div>
  );
}
export function Explorer(props: Props) {
  const { snapshot, path, select, impact } = props;
  const [query, search] = useState("");
  const [list, showList] = useState(false);
  const { modules, checks, graph } = snapshot.analysis;
  const current = modules.find((m) => m.path === path)!;
  const matches = modules.filter((m) =>
    [m.path, ...m.exports].some((v) =>
      v.toLowerCase().includes(query.toLowerCase()),
    ),
  );
  const direct = impact?.filter((i) => i.distance === 1).length;
  const uncertain = checks.filter((c) => c.status === "unknown").length;
  const diagnostics = modules.flatMap((m) => m.diagnostics);
  return (
    <section className="explore">
      <aside>
        <div className="row">
          <h3>Modules</h3>
          <span className="counter">{modules.length}</span>
        </div>
        <input
          type="search"
          aria-label="Find file or export"
          placeholder="Find file or export"
          value={query}
          onChange={(e) => search(e.target.value)}
        />
        <div className="tree">
          {matches.map((m) => (
            <button
              key={m.path}
              aria-label={m.path}
              title={m.path}
              aria-pressed={path === m.path}
              onClick={() => select(m.path)}
            >
              <span className="ext">{m.path.split(".").pop()}</span>
              {m.path}
            </button>
          ))}
          {!matches.length && <p>No matching files.</p>}
        </div>
      </aside>
      <article className="graph">
        <div className="row">
          <h3>Dependency map</h3>
          <span className="sub">
            {impact && direct !== undefined
              ? direct + " direct · " + (impact.length - direct) + " indirect"
              : props.impactError
                ? "Impact unavailable"
                : "Calculating…"}
          </span>
          <button aria-pressed={list} onClick={() => showList(!list)}>
            {list ? "Show graph" : "List edges"}
          </button>
        </div>
        {list ? (
          <div className="edgeList">
            {graph.edges.length
              ? graph.edges.map((e) => (
                  <div key={JSON.stringify(e)}>
                    <button onClick={() => select(e.from)}>{e.from}</button>{" "}
                    imports <button onClick={() => select(e.to)}>{e.to}</button>
                  </div>
                ))
              : "No resolved internal dependencies."}
          </div>
        ) : impact ? (
          <MapView {...props} impact={impact} key={path} />
        ) : props.impactError ? (
          <div className="flow pending" role="alert">
            {props.impactError}
            <button onClick={props.retry}>Retry impact analysis</button>
          </div>
        ) : (
          <div className="flow pending" role="status">
            Loading dependency paths…
          </div>
        )}
        <div className="legend">
          <span>Importer → provider</span>
          <span className="selected">Selected</span>
          <span className="direct">Direct</span>
          <span>Indirect</span>
          <span className="danger">Issue in A or B</span>
        </div>
        <details>
          <summary>
            Dependency paths (
            {impact?.length ?? (props.impactError ? "unavailable" : "…")})
          </summary>
          {impact?.map((i) => (
            <p key={i.path}>
              <code>{chain(impact, i.path)}</code>
            </p>
          ))}
          {impact?.length === 0 && <p>No resolved consumers.</p>}
        </details>
        <details>
          <summary>Source and contracts · {path}</summary>
          <p>
            Exports ·{" "}
            {current.exports.join(", ") || "No supported value exports"}
          </p>
          {current.requests.map((r) => (
            <p key={r.at.line + ":" + r.at.column}>
              Line {r.at.line} · {r.specifier} ·{" "}
              {r.typeOnly
                ? "Types only"
                : r.bindings
                    .map((b) =>
                      b.name === b.local ? b.name : b.name + " as " + b.local,
                    )
                    .join(", ") || "Module request"}
            </p>
          ))}
          <pre>
            {current.source
              .split("\n")
              .map((s, i) => i + 1 + "  " + s)
              .join("\n")}
          </pre>
        </details>
        <details>
          <summary>
            Coverage · {uncertain} unknown checks · {diagnostics.length}{" "}
            diagnostics · {snapshot.excluded.length} excluded
          </summary>
          {checks
            .filter((c) => c.issue)
            .map((c, i) => (
              <p key={i}>
                {c.issue?.at.path}:{c.issue?.at.line} · {c.issue?.specifier} ·{" "}
                {c.issue?.detail}
              </p>
            ))}
          {diagnostics.map((d, i) => (
            <p key={i}>
              {d.at.path}:{d.at.line} · {d.message}
            </p>
          ))}
          {!!snapshot.excluded.length && (
            <pre>{snapshot.excluded.join("\n")}</pre>
          )}
          <p>
            Static relative ES imports only. External packages, dynamic imports,
            types and re-export chains have limited coverage.
          </p>
        </details>
      </article>
    </section>
  );
}
