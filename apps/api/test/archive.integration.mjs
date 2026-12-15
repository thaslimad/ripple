import assert from 'node:assert/strict';
import { pack } from 'tar-stream';
import { gzipSync } from 'node:zlib';
import { bounded, unpack } from '../github.mjs';
async function archive(names) {
    const writer = pack();
    for (const name of names)
        writer.entry({ name }, 'export const x=1');
    writer.finalize();
    return gzipSync(await bounded(writer, 1024 * 1024));
}
const row = await unpack(await archive(['root/index.ts', 'root/README.md', 'root/dist/a.js']));
assert.equal(row.files.length, 1);
assert.equal(row.excluded.length, 2);
await assert.rejects(unpack(await archive(['root/a.ts', 'root/a.ts'])), /Duplicate/);
await assert.rejects(unpack(await archive(['root/../a.ts'])), /path/);
console.log('Archive filtering and rejection checks passed');
