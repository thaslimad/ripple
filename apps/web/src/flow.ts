// Vite replaces this module with the React Flow surface when the package is installed.
// The local SVG renderer also works with the minimal, cached React toolchain.
import type { ComponentType } from 'react';
import type { Graph } from '@ripple/contracts';
export interface MapProps {
    points: {
        node: string;
        x: number;
        y: number;
        label: string | undefined;
    }[];
    graph: Graph;
    broken: string[];
    select: (path: string) => void;
}
export const Flow: ComponentType<MapProps> | undefined = undefined;
