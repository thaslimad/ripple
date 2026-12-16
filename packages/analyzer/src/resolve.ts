export interface Resolution {
  state: "resolved" | "ambiguous" | "external" | "missing" | "unsupported";
  target?: string;
}
export function resolve(
  importer: string,
  specifier: string,
  files: ReadonlySet<string>,
  excluded: ReadonlySet<string> = new Set(),
): Resolution {
  if (!/^\.\.?($|\/)/.test(specifier)) return { state: "external" };
  if (/[?#\\%]/.test(specifier)) return { state: "unsupported" };
  const parts = importer.split("/").slice(0, -1);
  for (const part of specifier.split("/")) {
    if (!part || part === ".") continue;
    if (part === "..") {
      if (!parts.length) return { state: "unsupported" };
      parts.pop();
    } else parts.push(part);
  }
  const base = parts.join("/");
  const directory = /(?:^|\/)\.{0,2}$/.test(specifier);
  if (!directory) {
    if (excluded.has(base)) return { state: "unsupported" };
    if (files.has(base)) return { state: "resolved", target: base };
    if (
      /\.jsx?$/.test(base) &&
      [base.replace(/\.jsx?$/, ".ts"), base.replace(/\.jsx?$/, ".tsx")].some(
        (p) => files.has(p) || excluded.has(p),
      )
    )
      return { state: "unsupported" };
    if (/\.[jt]sx?$/.test(base)) return { state: "missing" };
    if (/\.[^/]+$/.test(base)) return { state: "unsupported" };
  }
  const index = base ? base + "/index" : "index";
  const stems = directory ? [index] : [base, index];
  const options = stems.flatMap((stem) =>
    ["js", "jsx", "ts", "tsx"].map((ext) => stem + "." + ext),
  );
  if (options.some((p) => excluded.has(p))) return { state: "unsupported" };
  const found = options.filter((p) => files.has(p));
  if (found.length === 1) return { state: "resolved", target: found[0]! };
  return { state: found.length ? "ambiguous" : "missing" };
}
