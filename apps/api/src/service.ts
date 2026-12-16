import { Worker } from "node:worker_threads";
import { readFile } from "node:fs/promises";
import { createHash, randomUUID } from "node:crypto";
import type { Analysis } from "@ripple/analyzer";
import type { Source, Edit, Result } from "@ripple/contracts";
import type { Snapshot, Store } from "./store.js";
export class Problem extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}
export interface Input {
  name: string;
  url: string;
  revision: string;
  files: Source[];
  excluded: string[];
}
export async function demo(): Promise<Input> {
  const base = new URL("../../../samples/checkout/", import.meta.url);
  const {
    files,
  }: {
    files: string[];
  } = JSON.parse(await readFile(new URL("manifest.json", base), "utf8"));
  const sources = await Promise.all(
    files.map(async (path) => ({
      path,
      source: await readFile(new URL(path, base), "utf8"),
    })),
  );
  return {
    name: "Checkout",
    url: "demo",
    revision: hash(JSON.stringify(sources)),
    files: sources,
    excluded: [],
  };
}
const hash = (text: string) => createHash("sha256").update(text).digest("hex");
export const version = "esm-2";
let active = 0;
async function compute<T>(workerData: object) {
  if (active >= 2) throw new Problem(429, "Analysis busy. Retry shortly.");
  active++;
  try {
    const worker = new Worker(new URL("./worker.js", import.meta.url), {
      workerData,
      resourceLimits: { maxOldGenerationSizeMb: 256 },
    });
    try {
      return await new Promise<T>((resolve, reject) => {
        const timer = setTimeout(
          () =>
            reject(
              new Problem(
                504,
                "Analysis deadline exceeded. Try a smaller input.",
              ),
            ),
          15000,
        );
        worker.once("exit", () => {
          clearTimeout(timer);
          reject(new Problem(422, "Analysis worker stopped."));
        });
        worker.once("error", () =>
          reject(new Problem(422, "Analysis exceeded available resources.")),
        );
        worker.once("message", ({ error, output }) => {
          clearTimeout(timer);
          if (error) return reject(new Problem(422, error));
          if (Buffer.byteLength(JSON.stringify(output)) > 10 * 1024 * 1024)
            return reject(new Problem(413, "Analysis result exceeds 10 MiB."));
          resolve(output);
        });
      });
    } finally {
      await worker.terminate();
    }
  } finally {
    active--;
  }
}
export async function createSnapshot(store: Store, input: Input) {
  const { name, url, revision, files, excluded } = input;
  if (!files.length) throw new Problem(422, "No supported source files found.");
  const analysis = await compute<Analysis>({ files, excluded });
  if (
    analysis.modules.every((m) =>
      m.diagnostics.some((d) => d.code === "syntax"),
    )
  )
    throw new Problem(
      422,
      "No supported modules parsed. Check JS and TS syntax.",
    );
  if (analysis.checks.length > 10000)
    throw new Problem(413, "Too many import checks.");
  const row: Snapshot = {
    id: randomUUID(),
    version,
    createdAt: new Date().toISOString(),
    project: { name, id: hash(url), url },
    revision,
    analysis,
    excluded,
  };
  await store.save(row);
  return row.id;
}
export function run(snapshot: Snapshot, edit: Edit) {
  if (snapshot.version !== version)
    throw new Problem(
      409,
      "Analyze this project again with the current rules.",
    );
  if (edit.kind === "replaceSource" && Buffer.byteLength(edit.source) > 262144)
    throw new Problem(413, "Edit exceeds 256 KiB.");
  return compute<Result>({
    analysis: snapshot.analysis,
    excluded: snapshot.excluded,
    edit,
  });
}
