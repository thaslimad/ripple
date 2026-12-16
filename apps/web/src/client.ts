import type { Scenario, Snapshot } from "../../api/src/store.js";
import type { Impact, Issue } from "@ripple/contracts";
export type { Scenario, Snapshot };
export type Summary = Pick<
  Snapshot,
  "project" | "revision" | "id" | "createdAt"
>;
export type Saved = Pick<Scenario, "id" | "label" | "createdAt">;
export type Delta = {
  preservedByLeft: Issue[];
  preservedByRight: Issue[];
  shared: Issue[];
  leftOnly: Issue[];
  rightOnly: Issue[];
};
export async function api<T>(path: string, body?: object): Promise<T> {
  const response = await fetch(
    "/api/v1" + path,
    body
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }
      : {},
  );
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || "Request failed");
  return data;
}
export function chain(impact: Impact, path: string) {
  const via = new Map(impact.map((item) => [item.path, item.via]));
  const list = [path];
  while (via.has(path)) {
    path = via.get(path)!;
    list.push(path);
  }
  return list.join(" → ");
}
