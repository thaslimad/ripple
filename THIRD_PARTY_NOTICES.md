# Dependency inventory

This is a preliminary direct dependency inventory. The local cache supplied the following package metadata for the offline build. The complete resolved production inventory and bundled notices require a successful clean install. Preserve upstream license files and applicable copyright notices before distributing bundles.

| Dependency | Version inspected | License in local manifest | Purpose |
| --- | --- | --- | --- |
| TypeScript | 5.9.3 | Apache-2.0 | Parser, compiler |
| React and React DOM | 18.3.1 | MIT | Interface |
| Express | 4.19.2 | MIT | Local API |
| Zod | 4.6.7 | MIT | Runtime validation |
| Vite | 5.4.21 | MIT | Web build |
| @types/node, @types/react, @types/react-dom, @types/express | 22.5.0, 18.3.4, 18.3.7, 4.17.21 | MIT | Development declarations |

The package manifests request newer Express and Vite ranges for fresh installs. Additional declared packages include @xyflow/react, mongodb, tar-stream, @playwright/test, eslint, @eslint/js, typescript-eslint and prettier. Verify their actual versions, license files and transitive notices from the generated lockfile before release. React Flow, tar-stream, ESLint, typescript-eslint and Prettier are expected under MIT. The MongoDB Node driver and Playwright are expected under Apache-2.0.

MongoDB Community Server is a separate service with [SSPL licensing](https://www.mongodb.com/legal/licensing/server-side-public-license/faq). It is not bundled in this repository. The checkout demo was authored for Ripple. Public repository imports do not grant redistribution rights.
