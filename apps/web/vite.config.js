import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url);
const alias = [];
try {
    require.resolve('@xyflow/react');
    alias.push({ find: /^\.\/flow$/, replacement: fileURLToPath(new URL('./flow.jsx', import.meta.url)) });
}
catch (e) {
    if (e.code !== 'MODULE_NOT_FOUND')
        throw e;
    console.warn('React Flow unavailable. Using the offline SVG map.');
}
export default { resolve: { alias }, esbuild: { jsx: 'automatic' }, server: { proxy: { '/api': 'http://127.0.0.1:3000' } } };
