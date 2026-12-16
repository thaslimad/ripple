import express, {
  type Request,
  type Response,
  type NextFunction,
} from "express";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { editSchema, resultSchema } from "@ripple/contracts";
import { compare, impact } from "@ripple/analyzer";
import { Problem, createSnapshot, demo, run, type Input } from "./service.js";
import type { Store } from "./store.js";
const create = z.discriminatedUnion("kind", [
  z.strictObject({ kind: z.literal("demo") }),
  z.strictObject({ kind: z.literal("github"), url: z.string().max(300) }),
]);
const change = z.strictObject({
  label: z.string().trim().min(1).max(80),
  edit: editSchema,
});
type Handler = (req: Request, res: Response) => Promise<unknown>;
const wrap =
  (handler: Handler) => (req: Request, res: Response, next: NextFunction) => {
    handler(req, res).catch(next);
  };
const id = (value: unknown) => z.uuid().parse(value);
export function app(store: Store, github?: (url: string) => Promise<Input>) {
  const server = express();
  server.disable("x-powered-by");
  let count = 0,
    reset = 0,
    importing = false;
  server.use((req, res, next) => {
    res.set({
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "no-referrer",
      "Content-Security-Policy":
        "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; frame-ancestors 'none'",
    });
    if (
      !/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(req.headers.host ?? "") ||
      (req.headers.origin &&
        req.headers.origin !== "http://" + req.headers.host)
    )
      return next(new Problem(403, "Use the local application origin."));
    if (req.method === "POST" && !req.is("application/json"))
      return next(new Problem(415, "Send JSON."));
    next();
  });
  const api = express.Router();
  server.use("/api/v1", api);
  api.use(
    (_req, res, next) => {
      res.set("Cache-Control", "no-store");
      if (Date.now() > reset) {
        count = 0;
        reset = Date.now() + 60000;
      }
      if (++count > 240)
        return next(new Problem(429, "Request limit reached. Wait a minute."));
      next();
    },
    express.json({ limit: "512kb", inflate: false }),
  );
  api.get(
    "/projects",
    wrap(async (_req, res) =>
      res.json({ items: await store.list(), github: !!github }),
    ),
  );
  api.post(
    "/projects",
    wrap(async (req, res) => {
      const body = create.parse(req.body);
      if (importing) throw new Problem(429, "Import already in progress.");
      if (body.kind === "github" && !github)
        throw new Problem(503, "GitHub import unavailable in offline mode.");
      importing = true;
      try {
        const input =
          body.kind === "demo" ? await demo() : await github!(body.url);
        res.status(201).json({ id: await createSnapshot(store, input) });
      } finally {
        importing = false;
      }
    }),
  );
  async function load(req: Request) {
    const snapshot = await store.load(id(req.params.sid));
    if (!snapshot) throw new Problem(404, "Snapshot not found.");
    return snapshot;
  }
  api.get(
    "/snapshots/:sid",
    wrap(async (req, res) => res.json(await load(req))),
  );
  api.get(
    "/snapshots/:sid/impact",
    wrap(async (req, res) => {
      const { analysis } = await load(req);
      const path = z.string().parse(req.query.path);
      if (!analysis.graph.nodes.includes(path))
        throw new Problem(404, "Module not found.");
      res.json(impact(analysis.graph, path));
    }),
  );
  const path = "/snapshots/:sid/scenarios";
  api.get(
    path,
    wrap(async (req, res) =>
      res.json(await store.history((await load(req)).id)),
    ),
  );
  api.post(
    path,
    wrap(async (req, res) => {
      const { label, edit } = change.parse(req.body);
      const snapshot = await load(req);
      const result = resultSchema.parse(await run(snapshot, edit));
      const row = {
        id: randomUUID(),
        snapshotId: snapshot.id,
        createdAt: new Date().toISOString(),
        edit,
        label,
        result,
      };
      await store.record(row);
      res.status(201).json(row);
    }),
  );
  async function read(sid: string, value: unknown) {
    const row = await store.scenario(sid, id(value));
    if (!row) throw new Problem(404, "Scenario not found in this snapshot.");
    return row;
  }
  api.get(
    path + "/:id",
    wrap(async (req, res) =>
      res.json(await read(id(req.params.sid), req.params.id)),
    ),
  );
  api.get(
    "/snapshots/:sid/compare",
    wrap(async (req, res) => {
      const sid = id(req.params.sid);
      const left = await read(sid, req.query.left),
        right = await read(sid, req.query.right);
      res.json(compare(left.result, right.result));
    }),
  );
  api.use((_req, _res, next) => next(new Problem(404, "Unknown endpoint.")));
  server.use(
    express.static(new URL("../../web/dist/", import.meta.url).pathname),
  );
  server.use(
    (error: unknown, _req: Request, res: Response, _next: NextFunction) => {
      if (res.headersSent) return _next(error);
      const status =
        error instanceof Problem
          ? error.status
          : error instanceof z.ZodError
            ? 400
            : typeof error === "object" &&
                error &&
                "status" in error &&
                typeof error.status === "number"
              ? error.status
              : 500;
      res.status(status).json({
        message:
          error instanceof Problem
            ? error.message
            : status < 500
              ? "Invalid request. Check the input and size."
              : "Service unavailable. Check the local database and retry.",
      });
    },
  );
  return server;
}
