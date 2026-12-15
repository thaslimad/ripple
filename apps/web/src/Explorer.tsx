import { useState } from 'react';
import { Flow } from './flow';
import type { Impact } from '@ripple/contracts';
import { chain, type Snapshot } from './client';
export function Explorer({ snapshot, path, select, impact, broken }: {
    snapshot: Snapshot;
    path: string;
    select: (p: string) => void;
    impact: Impact;
    broken: string[];
}) {
    const [query, search] = useState('');
    const [zoom, scale] = useState(1);
    const { graph, modules, checks } = snapshot.analysis;
    const current = modules.find(m => m.path === path)!;
    const providers = graph.edges.filter(e => e.from === path && !impact.some(i => i.path === e.to) && e.to !== path).map(e => e.to);
    const distances = [...new Set(impact.map(i => i.distance))].sort((a, b) => b - a);
    const columns = [...distances.map(d => ({ label: d > 1 ? 'Indirect' : 'Direct', nodes: impact.filter(i => i.distance === d).map(i => i.path) })), { label: 'Selected', nodes: [path] }, { label: 'Dependency', nodes: providers }].filter(c => c.nodes.length);
    const height = Math.max(...columns.map(c => c.nodes.length)) * 78 + 28;
    const width = columns.length * 208;
    const points = columns.flatMap(({ nodes, label }, i) => nodes.map((node, j) => ({ node, label, x: i * 208 + 12, y: (height - nodes.length * 78) / 2 + j * 78 + 10 })));
    const byPath = new Map(points.map(p => [p.node, p]));
    const matches = modules.filter(m => [m.path, ...m.exports].some(v => v.toLowerCase().includes(query.toLowerCase())));
    return <section className="explore">
 <aside><h3>Modules · {modules.length}</h3>
 <input type="search" aria-label="Find file or export" placeholder="Find file or export" value={query} onChange={e => search(e.target.value)}/>
 <div className="tree">{matches.map(m => <button key={m.path} aria-pressed={path === m.path} onClick={() => select(m.path)}>{m.path}</button>)}{!matches.length && <p>No matching files.</p>}</div>
 </aside>
 <article>
 <div className="row"><h3>Dependency map</h3>
 <span className="sub">{impact.filter(i => i.distance === 1).length} direct · {impact.filter(i => i.distance > 1).length} indirect</span>
 <span className="sub">Importer → provider</span>
 {!Flow && <><button aria-label="Zoom out" disabled={zoom <= 0.6} onClick={() => scale(z => z - 0.2)}>−</button>
 <button aria-label="Zoom in" disabled={zoom >= 1.8} onClick={() => scale(z => z + 0.2)}>+</button></>}</div>
 {Flow ? <Flow key={path + points.length} points={points} graph={graph} broken={broken} select={select}/> :
            <div className="map"><div style={{ position: 'relative', width: width * zoom, height: height * zoom, margin: 'auto' }}>
 <div style={{ transform: 'scale(' + zoom + ')', transformOrigin: 'top left', width, height }}>
 <svg width={width} height={height} aria-hidden="true"><defs><marker id="arrow" markerWidth="7" markerHeight="7" refX="6" refY="3" orient="auto"><path d="M0 0 L6 3 L0 6Z" fill="#76a3bc"/></marker></defs>
 {graph.edges.map(e => {
                    const a = byPath.get(e.from), b = byPath.get(e.to);
                    if (!a || !b)
                        return null;
                    const x = a.x + 160, y = a.y + 28, u = b.x, v = b.y + 28;
                    return <path key={JSON.stringify(e)} d={`M${x} ${y} C${x + 25} ${y} ${u - 25} ${v} ${u} ${v}`} stroke="#76a3bc" strokeWidth="1.5" markerEnd="url(#arrow)" fill="none"/>;
                })}
 </svg>
 {points.map(p => <button key={p.node} title={p.node} style={{ left: p.x, top: p.y }} className={'node ' + p.label + (broken.includes(p.node) ? ' broken' : '')} onClick={() => select(p.node)}><small>{p.label}{broken.includes(p.node) ? ' · Issue' : ''}</small>{p.node.split('/').pop()}</button>)}
 </div></div></div>}
 <details><summary>Dependency paths ({impact.length})</summary>
 {impact.map(i => <p key={i.path}><code>{chain(impact, i.path)}</code></p>)}{!impact.length && <p>No resolved consumers.</p>}</details>
 <details><summary>Source and contracts · {path}</summary>
 <p>Exports · {current.exports.join(', ') || 'No supported value exports'}</p>
 {current.requests.map(r => <p key={r.at.line + ':' + r.at.column}>Line {r.at.line} · {r.specifier} · {r.bindings.map(b => b.name === b.local ? b.name : b.name + ' as ' + b.local).join(', ') || 'Module request'}</p>)}
 <pre>{current.source.split('\n').map((s, i) => (i + 1) + '  ' + s).join('\n')}</pre></details>
 <details><summary>Baseline coverage and exclusions</summary>
 {checks.filter(c => c.issue).map((c, i) => <p key={i}>{c.issue?.at.path}:{c.issue?.at.line} · {c.issue?.detail}</p>)}
 {modules.flatMap(m => m.diagnostics).map((d, i) => <p key={i}>{d.at.path}:{d.at.line} · {d.message}</p>)}
 <p>Excluded files · {snapshot.excluded.length}</p><pre>{snapshot.excluded.join('\n')}</pre>
 <p>Static relative ESM imports only. External packages, dynamic imports, type-only requests and re-export chains have limited coverage.</p></details>
 </article></section>;
}
