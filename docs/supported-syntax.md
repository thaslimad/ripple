# Static analysis boundary

## Supported

- UTF-8 .js, .jsx, .ts and .tsx source files in an in-memory, case-sensitive tree.
- Static relative ES imports, public named bindings, local aliases, default bindings and presence checks for namespace and side-effect imports.
- Explicit exported functions, classes, simple variable names, defaults and local export lists with known value declarations.
- Exact paths or a unique extensionless sibling or index candidate. Explicit directory requests such as `./lib/`, `.` and `..` only consider index files. Only resolved non-type requests enter the traversal graph.
- One proposed file edit per scenario. Export removal models a public contract change. Replacement parses complete source. Deletion removes a module from the candidate set.

## Uncertainty and limits

A missing name can be confirmed only under these static rules. Type-only imports, TS path mappings, package entry points, CommonJS, wildcard and indirect re-exports, computed loading and namespace member use do not receive complete compatibility checks. Detection of unsupported syntax is best effort. Unsupported export forms and malformed modules can hide real issues. A missing explicit .js provider with a corresponding TS file is uncertain. No tsconfig, Babel plugins, runtime build or installed dependency resolution is used.

The checker does not establish type signatures, behavior, side effects or conditional loading. Bindings pair by importer, specifier, requested public name and occurrence among requests for that name. Reordering distinct names does not create a repair or a new error. Repeated identical requests can still be indistinguishable. Since the old and new versions are checked independently, ambiguous or incomplete checks need manual review. Exposure uses the original graph even if a change deletes edges.

## Import bounds

The GitHub adapter accepts a public owner/repository URL, checks the returned name and default commit, then requires a matching codeload redirect. It permits 20 seconds of network time, 10 MiB compressed, 40 MiB expanded, 5,000 entries, 300 supported files, 256 KiB per file, 5 MiB combined source and 10,000 baseline checks. Compressed and expanded streams are counted independently. Only eligible source entries are buffered for decoding. No extraction to disk is performed. Special entries, duplicate paths and unsafe names fail. Vendor, build, declaration, binary and non-source files are excluded. Generic errors can include upstream outages and unsupported archive responses. Fixed hostnames rely on the local DNS resolver. Network isolation and authentication must be reviewed before any hosting.
