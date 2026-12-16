import { z } from "zod";
export const pathSchema = z
  .string()
  .max(512)
  .refine(
    (path) =>
      /\.[jt]sx?$/.test(path) &&
      !path.endsWith(".d.ts") &&
      !/[\\:\p{Cc}]/u.test(path) &&
      path.split("/").every((p) => p && p !== "." && p !== ".."),
    "Expected a relative JS or TS source path",
  );
export const sourceSchema = z.strictObject({
  path: pathSchema,
  source: z.string(),
});
export type Source = z.infer<typeof sourceSchema>;
export const locationSchema = z.strictObject({
  path: pathSchema,
  line: z.int().positive(),
  column: z.int().positive(),
});
export type Location = z.infer<typeof locationSchema>;
export const diagnosticSchema = z.strictObject({
  at: locationSchema,
  message: z.string().min(1),
  code: z.string().min(1),
});
export type Diagnostic = z.infer<typeof diagnosticSchema>;
export const graphSchema = z
  .strictObject({
    nodes: z.array(pathSchema),
    edges: z.array(z.strictObject({ from: pathSchema, to: pathSchema })),
  })
  .superRefine(({ nodes, edges }, ctx) => {
    const paths = new Set(nodes);
    if (
      paths.size !== nodes.length ||
      edges.some((e) => !paths.has(e.from) || !paths.has(e.to))
    )
      ctx.addIssue({
        code: "custom",
        message: "Graph requires unique nodes and known endpoints",
      });
  });
export type Graph = z.infer<typeof graphSchema>;
export const editSchema = z.discriminatedUnion("kind", [
  z.strictObject({ kind: z.literal("deleteFile"), path: pathSchema }),
  z.strictObject({
    kind: z.literal("removeExport"),
    path: pathSchema,
    name: z.string().min(1).max(256),
  }),
  z.strictObject({
    kind: z.literal("replaceSource"),
    path: pathSchema,
    source: z.string().max(262144),
  }),
]);
export type Edit = z.infer<typeof editSchema>;
const issueSchema = z.strictObject({
  key: z.string(),
  at: locationSchema,
  specifier: z.string(),
  provider: z.string(),
  rule: z.enum(["missingModule", "missingExport", "unknown"]),
  name: z.string(),
  detail: z.string(),
});
export type Issue = z.infer<typeof issueSchema>;
export const impactSchema = z.array(
  z.strictObject({
    path: pathSchema,
    distance: z.int().positive(),
    via: pathSchema,
  }),
);
export type Impact = z.infer<typeof impactSchema>;
export const resultSchema = z.strictObject({
  verifiedBindings: z.array(z.string()),
  impact: impactSchema,
  newlyBroken: z.array(issueSchema),
  introduced: z.array(issueSchema),
  preExisting: z.array(issueSchema),
  repaired: z.array(issueSchema),
  retired: z.array(issueSchema),
  unknown: z.array(issueSchema),
  diagnostics: z.array(diagnosticSchema),
  recommendations: z.array(z.string()),
  added: z.array(z.string()),
  removed: z.array(z.string()),
});
export type Result = z.infer<typeof resultSchema>;
