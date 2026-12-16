import { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import type { Edit, Impact } from "@ripple/contracts";
import {
  api,
  type Summary,
  type Snapshot,
  type Saved,
  type Scenario,
  type Delta,
} from "./client";
import { Card, Differences } from "./Compare";
import { Explorer } from "./Explorer";
import { Editor, preset } from "./Editor";
import "./style.css";
function App() {
  const [projects, setProjects] = useState<Summary[]>([]);
  const [github, enable] = useState(false);
  const [url, setUrl] = useState("");
  const [snapshot, setSnapshot] = useState<Snapshot>();
  const [path, select] = useState("");
  const [impact, setImpact] = useState<Impact>();
  const [impactError, setImpactError] = useState("");
  const [attempt, retry] = useState(0);
  const comparison = useRef<HTMLHeadingElement>(null);
  const [history, setHistory] = useState<Saved[]>([]);
  const [a, left] = useState<Scenario | null>(null),
    [b, right] = useState<Scenario | null>(null);
  const [diff, setDiff] = useState<Delta>();
  const [busy, status] = useState(""),
    [error, fail] = useState("");
  const [editing, edit] = useState(false);
  const root = "/snapshots/" + snapshot?.id;
  const current = snapshot?.analysis.modules.find((m) => m.path === path);
  async function perform(message: string, task: () => Promise<void>) {
    status(message);
    fail("");
    try {
      await task();
    } catch (e) {
      fail(e instanceof Error ? e.message : "Unexpected error");
    } finally {
      status("");
    }
  }
  async function refresh() {
    const data = await api<{
      items: Summary[];
      github: boolean;
    }>("/projects");
    setProjects(data.items);
    enable(data.github);
  }
  async function open(id: string, preview = false) {
    const base = "/snapshots/" + id;
    const s = await api<Snapshot>(base);
    const first =
      s.analysis.modules.find((m) => m.path === "src/pricing.ts") ??
      s.analysis.modules[0]!;
    const list = base + "/scenarios";
    let rows = await api<Saved[]>(list);
    let one: Scenario | null = null,
      two: Scenario | null = null;
    if (preview) {
      const propose = (label: string, source: string) =>
        api<Scenario>(list, {
          label,
          edit: { kind: "replaceSource", path: first.path, source },
        });
      one = await propose("Rename only", preset(first.source, false));
      two = await propose("Preserve alias", preset(first.source, true));
      rows = await api<Saved[]>(list);
    } else {
      const saved = new URLSearchParams(location.search);
      // A link with only one proposal intentionally leaves the other side empty.
      const linked =
        location.hash === "#" + id && (saved.has("a") || saved.has("b"));
      const recent = (side: string, index: number) =>
        linked ? rows.find((r) => r.id === saved.get(side)) : rows[index];
      const firstRow = recent("a", 0),
        secondRow = recent("b", 1);
      if (firstRow) one = await api<Scenario>(list + "/" + firstRow.id);
      if (secondRow) two = await api<Scenario>(list + "/" + secondRow.id);
    }
    setSnapshot(s);
    select(first.path);
    setHistory(rows);
    left(one);
    right(two);
    edit(false);
    window.history.replaceState(null, "", location.pathname + "#" + id);
  }
  async function create(demo: boolean) {
    const { id } = await api<{
      id: string;
    }>("/projects", demo ? { kind: "demo" } : { kind: "github", url });
    await refresh();
    await open(id, demo);
  }
  useEffect(() => {
    void perform("Loading projects…", async () => {
      await refresh();
      if (location.hash) await open(location.hash.slice(1));
    });
  }, []);
  useEffect(() => {
    let ignore = false;
    setImpact(undefined);
    setImpactError("");
    if (snapshot)
      api<Impact>(root + "/impact?path=" + encodeURIComponent(path))
        .then((data) => {
          if (!ignore) setImpact(data);
        })
        .catch((e) => {
          if (!ignore) setImpactError(e.message);
        });
    return () => {
      ignore = true;
    };
  }, [path, snapshot, root, attempt]);
  useEffect(() => {
    let ignore = false;
    setDiff(undefined);
    if (snapshot) {
      const params = new URLSearchParams();
      if (a) params.set("a", a.id);
      if (b) params.set("b", b.id);
      window.history.replaceState(
        null,
        "",
        location.pathname + "?" + params.toString() + "#" + snapshot.id,
      );
    }
    if (a && b)
      api<Delta>(root + "/compare?left=" + a.id + "&right=" + b.id)
        .then((x) => {
          if (!ignore) setDiff(x);
        })
        .catch((e) => {
          if (!ignore) fail(e.message);
        });
    return () => {
      ignore = true;
    };
  }, [root, a, b, snapshot]);
  async function save(label: string, change: Edit, side: string) {
    const row = await api<Scenario>(root + "/scenarios", {
      edit: change,
      label,
    });
    setHistory([row, ...history]);
    (side === "A" ? left : right)(row);
    edit(false);
    requestAnimationFrame(() => {
      comparison.current?.focus({ preventScroll: true });
      comparison.current?.scrollIntoView({ block: "start" });
    });
  }
  const choose = (selectRow: typeof left) => (id: string) =>
    void perform("Opening scenario…", async () =>
      selectRow(await api<Scenario>(root + "/scenarios/" + id)),
    );
  const broken = [a, b].flatMap((row) =>
    row
      ? [...row.result.newlyBroken, ...row.result.introduced].map(
          (i) => i.at.path,
        )
      : [],
  );
  return (
    <main>
      <header>
        <div className="brand">
          <svg viewBox="0 0 40 40" aria-hidden="true">
            <circle cx="20" cy="20" r="17" />
            <circle cx="20" cy="20" r="11" />
            <circle cx="20" cy="20" r="5" />
          </svg>
          Ripple
        </div>
        <span className="sub descriptor">Change intelligence</span>
        <span className="mode">
          {github ? "MongoDB · Local" : "Temporary session"}
        </span>
        <button
          disabled={!!busy}
          onClick={() => void perform("Refreshing projects…", refresh)}
        >
          Refresh
        </button>
      </header>
      {busy && (
        <p className="notice" role="status">
          {busy}
        </p>
      )}
      {error && (
        <p className="notice error" role="alert">
          {error} <button onClick={() => fail("")}>Dismiss</button>
        </p>
      )}
      <fieldset disabled={!!busy}>
        {!snapshot && (
          <section className="intro">
            <div>
              <span className="eyebrow">Software change intelligence</span>
              <h1>Understand the impact before you deploy.</h1>
              <p>
                Trace which files depend on a module. Compare two edits and see
                which imports lose a public export before you change any source.
              </p>
              <button
                className="primary launch"
                onClick={() =>
                  void perform("Checking both proposals…", () => create(true))
                }
              >
                Run checkout demo
              </button>
            </div>
            <article className="sample">
              <span className="eyebrow">Inside the demo · pricing.ts</span>
              <h2>One rename, two approaches</h2>
              <small>Existing consumer</small>
              <pre>
                import {"{ calculateTotal as total }"}
                <br /> from './pricing'
              </pre>
              <small>Option A · Rename only</small>
              <pre>export function sumCart(…) {"{ … }"}</pre>
              <small>Option B · Also keep the public name</small>
              <pre className="addition">
                + export {"{ sumCart as calculateTotal }"}
              </pre>
              <p>Compare both edits on the same dependency graph.</p>
            </article>
          </section>
        )}
        <nav>
          {snapshot && (
            <button
              onClick={() =>
                void perform("Loading fresh checkout…", () => create(true))
              }
            >
              Run checkout demo
            </button>
          )}
          {!!projects.length && (
            <select
              aria-label="Open snapshot"
              value={snapshot?.id || ""}
              onChange={(e) =>
                void perform("Opening snapshot…", () => open(e.target.value))
              }
            >
              <option disabled value="">
                Open recent snapshot
              </option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.project.name} · {p.revision.slice(0, 7)} ·{" "}
                  {new Date(p.createdAt).toLocaleString()}
                </option>
              ))}
            </select>
          )}
          {github ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void perform("Importing public repository…", () =>
                  create(false),
                );
              }}
            >
              <input
                required
                type="url"
                aria-label="Public repository URL"
                placeholder="https://github.com/owner/repository"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
              />
              <button>Import GitHub repo</button>
            </form>
          ) : (
            <span className="sub">
              History resets on restart. Run <code>npm start</code> with MongoDB
              for GitHub imports and persistence.
            </span>
          )}
        </nav>
        {snapshot && current && (
          <>
            <div className="row repo">
              <h2>{snapshot.project.name}</h2>
              <code title={snapshot.revision}>
                {snapshot.revision.slice(0, 10)}
              </code>
              <span className="sub">
                {snapshot.analysis.modules.length} modules ·{" "}
                {snapshot.analysis.graph.edges.length} edges ·{" "}
                {snapshot.excluded.length} excluded
              </span>
              <button
                className="primary"
                aria-expanded={editing}
                onClick={() => edit(!editing)}
              >
                {editing
                  ? "Close editor"
                  : "Simulate · " + path.split("/").pop()}
              </button>
            </div>
            {editing && (
              <Editor
                key={path}
                file={current}
                demo={snapshot.project.url === "demo"}
                cancel={() => edit(false)}
                save={(label, change, side) =>
                  void perform("Checking proposal…", () =>
                    save(label, change, side),
                  )
                }
              />
            )}
            <Explorer
              key={snapshot.id}
              snapshot={snapshot}
              path={path}
              impact={impact}
              impactError={impactError}
              retry={() => retry((n) => n + 1)}
              select={(p) => {
                if (path !== p) {
                  select(p);
                  edit(false);
                }
              }}
              broken={broken}
            />
            <div className="row compareHead">
              <h2 ref={comparison} tabIndex={-1}>
                Compare changes
              </h2>
              <span className="sub">{history.length} saved · one baseline</span>
            </div>
            {diff && a && b && <Differences diff={diff} a={a} b={b} />}
            <div className="pair">
              <Card side="A" row={a} history={history} load={choose(left)} />
              <Card side="B" row={b} history={history} load={choose(right)} />
            </div>
            <footer>
              Dependency paths show potential exposure. Static checks cannot
              guarantee runtime behavior.
            </footer>
          </>
        )}
      </fieldset>
    </main>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
