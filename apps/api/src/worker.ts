import { parentPort, workerData } from "node:worker_threads";
import { analyze, simulate, InvalidEdit } from "@ripple/analyzer";
try {
  const data = workerData;
  const output = data.edit
    ? simulate(data.analysis, data.edit, data.excluded)
    : analyze(data.files, data.excluded);
  // Reject oversized results before cloning them into the HTTP process.
  if (Buffer.byteLength(JSON.stringify(output)) > 10 * 1024 * 1024)
    parentPort!.postMessage({ tooLarge: true });
  else parentPort!.postMessage({ output });
} catch (e) {
  parentPort!.postMessage({
    error:
      e instanceof InvalidEdit
        ? e.message
        : "Could not analyze this source within supported limits.",
  });
}
