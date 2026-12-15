import type { Graph, Impact } from '@ripple/contracts';
// Incoming edges are consumers. Keep a single shortest witness per consumer.
export function impact(graph: Graph, target: string): Impact {
    const incoming = new Map<string, string[]>();
    for (const { from, to } of graph.edges) {
        if (!incoming.has(to))
            incoming.set(to, []);
        incoming.get(to)!.push(from);
    }
    const seen = new Set([target]), queue = [{ path: target, distance: 0, via: target }];
    for (let i = 0; i < queue.length; i++) {
        const current = queue[i]!;
        for (const path of (incoming.get(current.path) ?? []).sort()) {
            if (seen.has(path))
                continue;
            seen.add(path);
            queue.push({ path, distance: current.distance + 1, via: current.path });
        }
    }
    return queue.slice(1);
}
export function trace(exposure: Impact, path: string) {
    const parents = new Map(exposure.map(i => [i.path, i.via]));
    const chain = [path];
    while (parents.has(path)) {
        path = parents.get(path)!;
        chain.push(path);
    }
    return chain;
}
