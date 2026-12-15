import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import type { Edit, Impact } from '@ripple/contracts';
import { api, type Summary, type Snapshot, type Saved, type Scenario, type Delta } from './client';
import { Card, Differences } from './Compare';
import { Explorer } from './Explorer';
import './style.css';
function App() {
    const [projects, setProjects] = useState<Summary[]>([]);
    const [github, enable] = useState(false);
    const [url, setUrl] = useState('');
    const [snapshot, setSnapshot] = useState<Snapshot>();
    const [path, select] = useState('');
    const [impact, setImpact] = useState<Impact>([]);
    const [history, setHistory] = useState<Saved[]>([]);
    const [a, left] = useState<Scenario | null>(null), [b, right] = useState<Scenario | null>(null);
    const [diff, setDiff] = useState<Delta>();
    const [busy, status] = useState(''), [error, fail] = useState('');
    const [editing, edit] = useState(false);
    const [source, write] = useState(''), [name, pick] = useState(''), [label, title] = useState('');
    const [mode, operation] = useState<Edit['kind']>('replaceSource');
    const [side, slot] = useState('A');
    const root = '/snapshots/' + snapshot?.id;
    const current = snapshot?.analysis.modules.find(m => m.path === path);
    async function perform(message: string, task: () => Promise<void>) {
        status(message);
        fail('');
        try {
            await task();
        }
        catch (e) {
            fail(e instanceof Error ? e.message : 'Unexpected error');
        }
        finally {
            status('');
        }
    }
    async function refresh() {
        const data = await api<{
            items: Summary[];
            github: boolean;
        }>('/projects');
        setProjects(data.items);
        enable(data.github);
    }
    async function open(id: string, preview = false) {
        const base = '/snapshots/' + id;
        const s = await api<Snapshot>(base);
        const first = s.analysis.modules.find(m => m.path === 'src/pricing.ts') ?? s.analysis.modules[0]!;
        const list = base + '/scenarios';
        let rows = await api<Saved[]>(list);
        let one: Scenario | null = null, two: Scenario | null = null;
        if (preview) {
            const rename = first.source.replace('calculateTotal', 'sumCart');
            const propose = (label: string, source: string) => api<Scenario>(list, { label, edit: { kind: 'replaceSource', path: first.path, source } });
            one = await propose('Rename only', rename);
            two = await propose('Preserve alias', rename + '\nexport { sumCart as calculateTotal };');
            rows = await api<Saved[]>(list);
        }
        else {
            const saved = new URLSearchParams(location.search);
            const recent = (side: string, index: number) => rows.find(r => r.id === saved.get(side)) ?? rows[index];
            const firstRow = recent('a', 0), secondRow = recent('b', 1);
            if (firstRow)
                one = await api<Scenario>(list + '/' + firstRow.id);
            if (secondRow)
                two = await api<Scenario>(list + '/' + secondRow.id);
        }
        setSnapshot(s);
        select(first.path);
        setHistory(rows);
        left(one);
        right(two);
        edit(false);
        window.history.replaceState(null, '', location.pathname + '#' + id);
    }
    async function create(demo: boolean) {
        const { id } = await api<{
            id: string;
        }>('/projects', demo ? { kind: 'demo' } : { kind: 'github', url });
        await refresh();
        await open(id, demo);
    }
    useEffect(() => {
        void perform('Loading projects…', async () => {
            await refresh();
            if (location.hash)
                await open(location.hash.slice(1));
        });
    }, []);
    useEffect(() => {
        let ignore = false;
        setImpact([]);
        if (snapshot)
            api<Impact>(root + '/impact?path=' + encodeURIComponent(path)).then(data => { if (!ignore)
                setImpact(data); }).catch(e => fail(e.message));
        return () => { ignore = true; };
    }, [path, snapshot, root]);
    useEffect(() => {
        let ignore = false;
        setDiff(undefined);
        if (snapshot) {
            const params = new URLSearchParams();
            if (a)
                params.set('a', a.id);
            if (b)
                params.set('b', b.id);
            window.history.replaceState(null, '', location.pathname + '?' + params.toString() + '#' + snapshot.id);
        }
        if (a && b)
            api<Delta>(root + '/compare?left=' + a.id + '&right=' + b.id).then(x => { if (!ignore)
                setDiff(x); }).catch(e => fail(e.message));
        return () => { ignore = true; };
    }, [root, a, b, snapshot]);
    function start() {
        write(current!.source);
        pick(current!.exports[0] || '');
        title('');
        operation('replaceSource');
        edit(true);
    }
    async function save() {
        const change: Edit = mode === 'replaceSource' ? { kind: mode, path, source } : mode === 'removeExport' ? { kind: mode, path, name } : { kind: mode, path };
        const row = await api<Scenario>(root + '/scenarios', { edit: change, label: label.trim() || (mode + ' · ' + path).slice(0, 80) });
        setHistory([row, ...history]);
        (side === 'A' ? left : right)(row);
        edit(false);
    }
    const choose = (selectRow: typeof left) => (id: string) => void perform('Opening scenario…', async () => selectRow(await api<Scenario>(root + '/scenarios/' + id)));
    const broken = [a, b].flatMap(row => row ? [...row.result.newlyBroken, ...row.result.introduced].map(i => i.at.path) : []);
    return <main>
 <header><div className="brand"><span>◎</span> ripple</div><span className="sub">{github ? 'Local workspace' : 'Temporary demo · resets on restart'}</span>
 <button onClick={() => void perform('Loading projects…', refresh)}>Refresh</button></header>
 {busy && <p className="notice" role="status">{busy}</p>}
 {error && <p className="notice bad" role="alert">{error} <button onClick={() => fail('')}>Dismiss</button></p>}
 <fieldset disabled={!!busy}>
 {!snapshot && <section className="intro"><small>SOFTWARE CHANGE INTELLIGENCE</small><h1>Understand the impact<br />before you deploy.</h1><p>Compare a breaking rename with a compatibility alias. See the exact imports affected before changing a file.</p></section>}
 <nav><button className="primary" onClick={() => void perform('Analyzing checkout and comparing both edits…', () => create(true))}>Run checkout demo</button>
 {!!projects.length && <select aria-label="Open snapshot" value={snapshot?.id || ''} onChange={e => void perform('Opening snapshot…', () => open(e.target.value))}>
 <option disabled value="">Open recent snapshot</option>{projects.map(p => <option key={p.id} value={p.id}>{p.project.name} · {p.revision.slice(0, 7)} · {new Date(p.createdAt).toLocaleString()}</option>)}</select>}
 {github && <form onSubmit={e => { e.preventDefault(); void perform('Importing public repository…', () => create(false)); }}><input required type="url" aria-label="Public repository URL" placeholder="https://github.com/owner/repo" value={url} onChange={e => setUrl(e.target.value)}/><button>Import</button></form>}</nav>
 {snapshot && current && <>
 <div className="row"><h2>{snapshot.project.name}</h2><code title={snapshot.revision}>{snapshot.revision.slice(0, 10)}</code><span className="sub">{snapshot.analysis.modules.length} analyzed · {snapshot.excluded.length} excluded · {snapshot.analysis.graph.edges.length} edges</span></div>
 <Explorer snapshot={snapshot} path={path} impact={impact} select={p => { select(p); edit(false); }} broken={broken}/>
 <div className="row"><h2>Compare changes</h2><span className="sub">{history.length} saved · same baseline</span><button className="primary" onClick={start}>Simulate · {path.split('/').pop()}</button></div>
 {editing && <article><form className="editor" onSubmit={e => { e.preventDefault(); void perform('Checking proposal…', save); }}>
 <div className="row"><b>{path}</b><select aria-label="Change type" value={mode} onChange={e => operation(e.target.value as Edit['kind'])}>
 <option value="replaceSource">Replace source</option><option value="removeExport" disabled={!current.exports.length}>Remove export</option><option value="deleteFile">Delete file</option></select>
 <input aria-label="Scenario name" placeholder="Scenario name" maxLength={80} value={label} onChange={e => title(e.target.value)}/></div>
 {mode === 'replaceSource' ? <textarea aria-label="Proposed source" spellCheck={false} value={source} onChange={e => write(e.target.value)}/> : mode === 'removeExport' ? <select aria-label="Export" value={name} onChange={e => pick(e.target.value)}>{current.exports.map(n => <option key={n}>{n}</option>)}</select> : <p>Simulate deletion in memory. The original file remains unchanged.</p>}
 <div className="row"><select aria-label="Result column" value={side} onChange={e => slot(e.target.value)}><option>A</option><option>B</option></select><button className="primary">Run simulation</button><button type="button" onClick={() => edit(false)}>Cancel</button></div>
 </form></article>}
 {diff && <Differences diff={diff}/>}
 <div className="cards"><Card side="A" row={a} history={history} load={choose(left)}/><Card side="B" row={b} history={history} load={choose(right)}/></div>
 <footer>Paths show potential exposure. Only supported static checks can confirm a broken request. Test runtime behavior separately.</footer>
 </>}
 </fieldset></main>;
}
createRoot(document.getElementById('root')!).render(<App />);
