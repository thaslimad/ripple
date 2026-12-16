import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { createGunzip } from "node:zlib";
import { Problem } from "./dist/service.js";
import { pathSchema } from "@ripple/contracts";
const MiB = 1024 * 1024;
const refuse = (message, status = 422) => {
  throw new Problem(status, message);
};
const limit = () =>
  refuse("Repository exceeds import limits. Try a smaller repository.", 413);
export function repository(input) {
  const match =
    /^https:\/\/github\.com\/([a-z\d][a-z\d-]{0,38})\/([\w.-]{1,104})\/?$/i.exec(
      input,
    );
  if (!match || match[0] !== input)
    refuse("Use https://github.com/owner/repo", 400);
  const repo = match[2].replace(/\.git$/i, "");
  if (!repo || repo.length > 100 || /^\.+$/.test(repo))
    refuse("Invalid repository name.", 400);
  return (match[1] + "/" + repo).toLowerCase();
}
// Use the redirect only as a comparison. The subsequent URL is constructed here.
export function destination(location, name, sha) {
  const url = "https://codeload.github.com/" + name + "/legacy.tar.gz/" + sha;
  if (!location || location.toLowerCase() !== url)
    refuse("Unexpected archive destination.", 502);
  return url;
}
export async function bounded(stream, max) {
  const chunks = [];
  let size = 0;
  for await (const chunk of stream) {
    size += chunk.byteLength;
    if (size > max) limit();
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}
export function entryPath(name, prefix) {
  const pieces = name.split("/");
  if (
    pieces.shift() !== prefix ||
    !pieces.length ||
    name.length > 540 ||
    pieces.some((p) => !p || p === "." || p === ".." || /[\\:\p{Cc}]/u.test(p))
  ) {
    refuse("Unsupported archive path.");
  }
  return pieces.join("/");
}
function budget(max) {
  return async function* countBytes(input) {
    let bytes = 0;
    for await (const chunk of input) {
      bytes += chunk.byteLength;
      if (bytes > max) limit();
      yield chunk;
    }
  };
}
export async function unpack(bytes, signal) {
  const { extract } = await import("tar-stream");
  const parser = extract();
  const source = Buffer.isBuffer(bytes) ? Readable.from([bytes]) : bytes;
  const pump = pipeline(
    source,
    budget(10 * MiB),
    createGunzip(),
    budget(40 * MiB),
    parser,
    { signal },
  );
  try {
    const [, content] = await Promise.all([pump, readEntries(parser)]);
    return content;
  } finally {
    parser.destroy();
  }
}
async function readEntries(parser) {
  const files = [],
    excluded = [],
    seen = new Set();
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let prefix,
    total = 0,
    count = 0;
  for await (const stream of parser) {
    if (++count > 5000) limit();
    const { name, type, size } = stream.header;
    prefix ??= name.split("/")[0];
    if (!/^[\w.-]+$/.test(prefix) || /^\.+$/.test(prefix))
      refuse("Invalid archive root.");
    if (type === "directory") {
      if (name !== prefix + "/") entryPath(name.replace(/\/$/, ""), prefix);
      if (size) refuse("Invalid directory entry.");
      stream.resume();
      continue;
    }
    if (type !== "file") refuse("Links and special entries are unsupported.");
    const path = entryPath(name, prefix);
    if (seen.has(path)) refuse("Duplicate archive entry.");
    seen.add(path);
    if (
      !pathSchema.safeParse(path).success ||
      /(^|\/)(node_modules|dist|build|vendor|coverage|\.git|generated)\/|\.(min|generated)\.[jt]sx?$/.test(
        path,
      )
    ) {
      excluded.push(path);
      stream.resume();
      continue;
    }
    if (size > 256 * 1024 || files.length >= 300 || (total += size) > 5 * MiB)
      limit();
    const buffer = await bounded(stream, 256 * 1024);
    if (buffer.includes(0)) {
      excluded.push(path);
      continue;
    }
    try {
      files.push({ path, source: decoder.decode(buffer) });
    } catch {
      excluded.push(path);
    }
  }
  return { files, excluded };
}
export async function github(url, request = fetch) {
  const name = repository(url);
  const root = "https://api.github.com/repos/" + name;
  const signal = AbortSignal.timeout(20000);
  async function get(address, status = 200) {
    const response = await request(address, {
      signal,
      redirect: "manual",
      credentials: "omit",
      headers: { "User-Agent": "Ripple-local", "Accept-Encoding": "identity" },
    });
    if (response.status !== status) {
      await response.body?.cancel();
      if ([403, 429].includes(response.status))
        refuse(
          "GitHub denied access or reached its rate limit. Try later.",
          429,
        );
      if (response.status === 404)
        refuse("Public repository or revision not found.", 404);
      refuse("GitHub did not return the requested revision.", 502);
    }
    return response;
  }
  async function json(address) {
    const response = await get(address);
    return JSON.parse((await bounded(response.body, 3 * MiB)).toString());
  }
  try {
    const repo = await json(root);
    if (
      repo.private !== false ||
      repo.full_name?.toLowerCase() !== name ||
      !repo.default_branch
    )
      refuse("Only public repositories with a default branch are supported.");
    const { sha } = await json(
      root + "/commits/" + encodeURIComponent(repo.default_branch),
    );
    if (!/^[a-f0-9]{40}$/.test(sha)) refuse("Invalid GitHub revision.", 502);
    const redirect = await get(root + "/tarball/" + sha, 302);
    await redirect.body?.cancel();
    const archive = await get(
      destination(redirect.headers.get("location"), name, sha),
    );
    const content = await unpack(Readable.fromWeb(archive.body), signal);
    return {
      name,
      url: "https://github.com/" + name,
      revision: sha,
      ...content,
    };
  } catch (error) {
    if (error instanceof Problem) throw error;
    if (signal.aborted) refuse("GitHub import timed out. Try again.", 504);
    refuse(
      "Could not read the GitHub archive. Check connectivity or use the demo.",
      502,
    );
  }
}
