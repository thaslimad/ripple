import { chain, type Scenario, type Saved, type Delta } from './client';
import type { Issue } from '@ripple/contracts';
export function Findings({ title, items }: {
    title: string;
    items: Issue[];
}) {
    if (!items.length)
        return null;
    return <details open={title === 'Newly broken' || title === 'Introduced'}><summary>{title} · {items.length}</summary>
 {items.map((i, n) => <div className="finding" key={n}><code>{i.at.path}:{i.at.line}:{i.at.column}</code><p>{i.rule} · {i.specifier} {i.name}</p>{i.detail}</div>)}</details>;
}
export function Card({ side, row, history, load }: {
    side: string;
    row: Scenario | null;
    history: Saved[];
    load: (s: string) => void;
}) {
    const r = row?.result;
    const count = r ? r.newlyBroken.length + r.introduced.length : 0;
    return <article className="card">
 <div className="row"><b className="badge">{side}</b>
 <select aria-label={'Scenario ' + side} value={row?.id || ''} onChange={e => load(e.target.value)}>
 <option value="" disabled>Choose from history</option>
 {history.map(h => <option key={h.id} value={h.id}>{h.label} · {new Date(h.createdAt).toLocaleTimeString()}</option>)}</select></div>
 {r && row ? <><h2>{row.label}</h2><code>{row.edit.path} · {row.edit.kind}</code>
 <div className={'verdict ' + (count ? 'bad' : r.unknown.length + r.diagnostics.length ? 'warn' : 'ok')}>
 <strong>{count}</strong> {count === 1 ? 'new issue' : 'new issues'}</div>
 <div className="metrics">{[[r.impact.filter(x => x.distance === 1).length, 'Direct'], [r.impact.filter(x => x.distance > 1).length, 'Indirect'], [r.newlyBroken.length, 'Broken'], [r.unknown.length, 'Unknown']].map(([n, label]) => <div key={label}><b>{n}</b><small>{label}</small></div>)}</div>
 <Findings title="Newly broken" items={r.newlyBroken}/><Findings title="Introduced" items={r.introduced}/>
 <Findings title="Existing" items={r.preExisting}/><Findings title="Repaired" items={r.repaired}/>
 {!count && <p className="tip">{r.unknown.length || r.diagnostics.length ? 'Review coverage gaps before choosing this change.' : 'No new static failures detected. Verify behavior with your own tests.'}</p>}
 <Findings title="Retired" items={r.retired}/><Findings title="Unverified" items={r.unknown}/>
 {r.recommendations.map(t => <p className="tip" key={t}>{t}</p>)}
 <details><summary>Paths and changed edges</summary>{r.impact.map(i => <p key={i.path}>{chain(r.impact, i.path)}</p>)}<p>Added · {r.added.join(', ') || 'None'}</p><p>Removed · {r.removed.join(', ') || 'None'}</p></details>
 <details><summary>Proposed change · {r.diagnostics.length} diagnostics</summary><pre>{row.edit.kind === 'replaceSource' ? row.edit.source : row.edit.kind === 'removeExport' ? 'Hide ' + row.edit.name : 'Delete module'}</pre>
 {r.diagnostics.map((d, i) => <p key={i}>{d.at.path}:{d.at.line} · {d.message}</p>)}</details>
 </> : <p>Select a saved change or simulate a proposal for this column.</p>}
 </article>;
}
export function Differences({ diff }: {
    diff: Delta;
}) {
    return <div className="delta"><b>New failures</b> · {diff.leftOnly.length} only in A · {diff.shared.length} shared · {diff.rightOnly.length} only in B
 <Findings title="A only" items={diff.leftOnly}/><Findings title="Shared" items={diff.shared}/><Findings title="B only" items={diff.rightOnly}/></div>;
}
