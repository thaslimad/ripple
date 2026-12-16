import type { Graph, Source, Issue, Location } from "@ripple/contracts";
import { sourceSchema } from "@ripple/contracts";
import { extract, type Facts } from "./extract.js";
import { resolve } from "./resolve.js";
export interface Check {
  key: string;
  request: string;
  status: "valid" | "invalid" | "unknown";
  issue?: Issue;
}
export interface Analysis {
  modules: Facts[];
  graph: Graph;
  checks: Check[];
}
export function analyze(files: Source[], excluded: string[] = []): Analysis {
  return analyzeFacts(
    files.map((f) => extract(sourceSchema.parse(f))),
    excluded,
  );
}
export function analyzeFacts(
  input: Facts[],
  excluded: string[] = [],
): Analysis {
  const modules = [...input].sort((a, b) =>
    a.path < b.path ? -1 : a.path > b.path ? 1 : 0,
  );
  const byPath = new Map(modules.map((m) => [m.path, m]));
  const paths = new Set(byPath.keys()),
    skipped = new Set(excluded);
  if (paths.size !== modules.length) throw new Error("Duplicate module");
  const graph: Graph = { nodes: [...paths], edges: [] },
    checks: Check[] = [];
  for (const m of modules) {
    const providers = new Set<string>();
    const occurrences = new Map<string, number>();
    for (const r of m.requests) {
      const id = JSON.stringify([
        "request",
        m.path,
        r.specifier,
        r.typeOnly,
        r.reexport,
      ]);
      const ordinal = occurrences.get(id) ?? 0;
      occurrences.set(id, ordinal + 1);
      const request = JSON.stringify([id, ordinal]);
      const resolution = resolve(m.path, r.specifier, paths, skipped);
      const provider = resolution.target ?? "";
      const target = byPath.get(provider);
      if (target && !r.typeOnly) providers.add(provider);
      const check = (
        name: string,
        at: Location,
        rule?: Issue["rule"],
        detail = "",
      ) => {
        // Binding identity is independent of other import declarations and local aliases.
        const identity = JSON.stringify(["binding", m.path, r.specifier, name]);
        const index = occurrences.get(identity) ?? 0;
        occurrences.set(identity, index + 1);
        const key = name
          ? JSON.stringify([identity, index])
          : JSON.stringify([request, ""]);
        if (!rule) checks.push({ key, request, status: "valid" });
        else
          checks.push({
            key,
            request,
            status: rule === "unknown" ? "unknown" : "invalid",
            issue: {
              key,
              name,
              at,
              rule,
              detail,
              provider,
              specifier: r.specifier,
            },
          });
      };
      if (r.typeOnly || r.reexport) {
        check(
          "",
          r.at,
          "unknown",
          r.typeOnly ? "Type-only request" : "Re-export contract not checked",
        );
      } else if (!target) {
        if (resolution.state === "missing")
          check(
            "",
            r.at,
            "missingModule",
            "No file matches the supported resolution rules",
          );
        else check("", r.at, "unknown", resolution.state + " module request");
      } else {
        check("", r.at);
        for (const binding of r.bindings) {
          if (target.exports.includes(binding.name))
            check(binding.name, binding.at);
          else if (!target.complete)
            check(
              binding.name,
              binding.at,
              "unknown",
              "Provider exports are incomplete",
            );
          else
            check(
              binding.name,
              binding.at,
              "missingExport",
              "Public value is absent from " + provider,
            );
        }
      }
    }
    for (const to of [...providers].sort())
      graph.edges.push({ from: m.path, to });
  }
  return { modules, graph, checks };
}
