import type { Analysis } from "@ripple/analyzer";
import type { Edit, Result } from "@ripple/contracts";
export interface Project {
    id: string;
    name: string;
    url: string;
}
export interface Snapshot {
    id: string;
    project: Project;
    revision: string;
    createdAt: string;
    excluded: string[];
    analysis: Analysis;
    version: string;
}
export interface Scenario {
    id: string;
    snapshotId: string;
    label: string;
    createdAt: string;
    edit: Edit;
    result: Result;
}
export interface Store {
    save(snapshot: Snapshot): Promise<void>;
    load(id: string): Promise<Snapshot | null>;
    list(): Promise<Pick<Snapshot, 'id' | 'project' | 'revision' | 'createdAt'>[]>;
    record(row: Scenario): Promise<void>;
    history(snapshotId: string): Promise<Pick<Scenario, 'id' | 'label' | 'createdAt'>[]>;
    scenario(snapshotId: string, id: string): Promise<Scenario | null>;
}
// Explicit offline mode for the authored demo only. Never silently replace MongoDB.
export function memoryStore(): Store {
    const snapshots = new Map<string, Snapshot>(), scenarios = new Map<string, Scenario>();
    return {
        async save(snapshot) {
            if (snapshots.size >= 20)
                throw new Error('Demo capacity reached');
            snapshots.set(snapshot.id, snapshot);
        },
        async load(id) { return snapshots.get(id) ?? null; },
        async list() { return [...snapshots.values()].reverse().map(({ id, project, revision, createdAt }) => ({ id, project, revision, createdAt })); },
        async record(row) {
            if (scenarios.size >= 200)
                throw new Error('Demo history full');
            scenarios.set(row.id, row);
        },
        async history(sid) { return [...scenarios.values()].reverse().filter(s => s.snapshotId === sid).map(({ id, label, createdAt }) => ({ id, label, createdAt })); },
        async scenario(sid, id) {
            const row = scenarios.get(id);
            return row?.snapshotId === sid ? row : null;
        }
    };
}
