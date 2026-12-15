// Capture real Express output for a local rendering check when TCP is unavailable.
// Only the bundled checkout is used. This is separate from live browser tests.
import { readFile, writeFile, readdir } from 'node:fs/promises';
import { app } from '../apps/api/dist/app.js';
import { memoryStore } from '../apps/api/dist/store.js';
import { dispatch } from '../apps/api/test/in-process.ts';
const server = app(memoryStore());
const responses = {};
async function request(path, body) {
    const response = await dispatch(server, path, body);
    if (response.status >= 400)
        throw new Error('Preview request failed ' + path);
    const value = await response.json();
    if (!body)
        responses['/api/v1' + path] = value;
    return value;
}
const { id } = await request('/projects', { kind: 'demo' });
const base = '/snapshots/' + id;
const s = await request(base);
const path = 'src/pricing.ts';
const renamed = s.analysis.modules.find(m => m.path === path).source.replace('calculateTotal', 'sumCart');
const save = (label, source) => request(base + '/scenarios', { label, edit: { kind: 'replaceSource', path, source } });
const b = await save('Preserve alias', renamed + '\nexport {sumCart as calculateTotal}');
const a = await save('Rename only', renamed);
await request('/projects');
await request(base + '/scenarios');
for (const row of [a, b])
    await request(base + '/scenarios/' + row.id);
await request(base + '/compare?left=' + a.id + '&right=' + b.id);
await request(base + '/impact?path=' + encodeURIComponent(path));
const directory = 'apps/web/dist/assets/';
const assets = await readdir(directory);
const read = extension => readFile(directory + assets.find(x => x.endsWith(extension)), 'utf8');
const html = `<!doctype html><meta charset="utf-8"><style>${await read('.css')}</style>
<div id="root"></div><script>location.hash='${id}';const responses=${JSON.stringify(responses).replaceAll('<', '\\u003c')};
window.fetch=async path=>new Response(JSON.stringify(responses[path]),{status:responses[path]?200:404})</script>
<script type="module">${await read('.js')}</script>`;
await writeFile('apps/web/dist/preview.html', html);
console.log('Preview generated from', s.revision, 'newly broken A/B', a.result.newlyBroken.length, b.result.newlyBroken.length);
