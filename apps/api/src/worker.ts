import { parentPort, workerData } from "node:worker_threads";
import { analyze, simulate, InvalidEdit } from "@ripple/analyzer";
try {
  const data = workerData;
  const output = data.edit
    ? simulate(data.analysis, data.edit, data.excluded)
    : analyze(data.files, data.excluded);
  parentPort!.postMessage({ output });
} catch (e) {
  parentPort!.postMessage({
    error:
      e instanceof InvalidEdit
        ? e.message
        : "Could not analyze this source within supported limits.",
  });
}
