# Third-party dependency inventory

Direct versions below come from the root npm lockfile. Preserve applicable upstream license files, copyright and attribution notices when redistributing builds. npm installs the corresponding packages and their notices in node_modules.

| Packages                                                    | Version                         | License    | Purpose                   |
| ----------------------------------------------------------- | ------------------------------- | ---------- | ------------------------- |
| react, react-dom                                            | 18.3.1                          | MIT        | UI                        |
| @xyflow/react                                               | 12.12.1                         | MIT        | React Flow graph          |
| vite                                                        | 6.4.6                           | MIT        | Web bundling              |
| express                                                     | 4.22.3                          | MIT        | API                       |
| mongodb                                                     | 6.22.0                          | Apache-2.0 | MongoDB driver            |
| tar-stream                                                  | 3.3.0                           | MIT        | Archive reader            |
| zod                                                         | 4.6.7                           | MIT        | Schema validation         |
| typescript                                                  | 5.9.3                           | Apache-2.0 | Compiler and syntax trees |
| eslint, @eslint/js                                          | 9.39.5                          | MIT        | Linting                   |
| typescript-eslint                                           | 8.76.0                          | MIT        | TypeScript linting        |
| prettier                                                    | 3.10.3                          | MIT        | Formatting                |
| @playwright/test                                            | 1.66.0                          | Apache-2.0 | Browser verification      |
| @types/node, @types/react, @types/react-dom, @types/express | 22.5.0, 18.3.4, 18.3.7, 4.17.21 | MIT        | Type declarations         |

The lockfile contains 296 external package records including optional platform packages. Their manifest identifiers are MIT (234), Apache-2.0 (31), ISC (17), BSD-2-Clause (7), BSD-3-Clause (4), BlueOak-1.0.0 (2) and Python-2.0 (1). This inventory describes package metadata. Individual licenses and any additional notices still apply.

MongoDB Community Server is an external service under [SSPL terms](https://www.mongodb.com/legal/licensing/server-side-public-license/faq). It is not bundled here. The checkout source was written for Ripple. Public GitHub repositories retain their own licensing terms.
