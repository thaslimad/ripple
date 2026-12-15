import { ReactFlow, Controls, Background, MarkerType, Position } from '@xyflow/react';
import '@xyflow/react/dist/style.css';
/** @param {import('./src/flow').MapProps} props */
export function Flow({ points, graph, broken, select }) {
    const visible = new Set(points.map(p => p.node));
    const nodes = points.map(({ node, x, y, label }) => ({
        id: node, position: { x, y },
        sourcePosition: Position.Right, targetPosition: Position.Left,
        className: 'module ' + label + (broken.includes(node) ? ' broken' : ''),
        ariaLabel: label + ' ' + node,
        data: { label: <div title={node}><small>{label}{broken.includes(node) ? ' · Issue' : ''}</small>{node.split('/').pop()}</div> }
    }));
    const edges = graph.edges.filter(e => visible.has(e.from) && visible.has(e.to)).map(e => ({
        id: JSON.stringify(e), source: e.from, target: e.to,
        style: { stroke: '#83a9c5' }, markerEnd: { type: MarkerType.ArrowClosed, color: '#83a9c5' }
    }));
    return <div className="flow">
  <ReactFlow colorMode="dark" nodes={nodes} edges={edges} nodesDraggable={false} nodesConnectable={false} fitView fitViewOptions={{ padding: 0.18, maxZoom: 1.15 }} minZoom={0.1} onNodeClick={(_, node) => select(node.id)}>
   <Background /><Controls showInteractive={false}/>
  </ReactFlow>
 </div>;
}
