import { Download } from 'lucide-react';
import {
  Background,
  Controls,
  MarkerType,
  MiniMap,
  ReactFlow,
  Handle,
  Position,
} from '@xyflow/react';
import { useMemo } from 'react';

function AutomataNode({ data }) {
  return (
    <div className={`automata-node${data.isFinal ? ' is-final' : ''}`}>
      <Handle type="target" position={Position.Left} />
      {data.initial && <span aria-label="Initial state" className="node-start"><i />START</span>}
      <div className="node-circle">
        <span className="node-label">{data.label}</span>
        {data.isFinal && <span className="node-inner-ring" />}
      </div>
      {data.subset?.length > 0 && (
        <span className="node-subset">{`{${data.subset.join(', ')}}`}</span>
      )}
      {data.subset?.length === 0 && (
        <span className="node-subset">&empty; dead state</span>
      )}
      <Handle type="source" position={Position.Right} />
    </div>
  );
}

const nodeTypes = { automata: AutomataNode };

function arrangeNodes(nodes, edges) {
  const children = new Map(nodes.map((node) => [node.id, []]));
  edges.forEach(({ source, target }) => {
    if (source !== target && children.has(source)) children.get(source).push(target);
  });

  const depth = new Map();
  const initial = nodes.find((node) => node.initial);
  const queue = initial ? [initial.id] : [];
  if (initial) depth.set(initial.id, 0);

  while (queue.length) {
    const current = queue.shift();
    for (const child of children.get(current) || []) {
      if (!depth.has(child)) {
        depth.set(child, depth.get(current) + 1);
        queue.push(child);
      }
    }
  }

  nodes.forEach((node) => {
    if (!depth.has(node.id)) depth.set(node.id, 0);
  });

  const levels = new Map();
  nodes.forEach((node) => {
    const level = depth.get(node.id);
    if (!levels.has(level)) levels.set(level, []);
    levels.get(level).push(node);
  });

  const positions = new Map();
  for (const [level, levelNodes] of levels) {
    levelNodes.forEach((node, index) => {
      positions.set(node.id, { x: level * 220 + 48, y: index * 160 + 48 });
    });
  }
  return positions;
}

function escapeXml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

function downloadSvg(graph, label) {
  const positions = arrangeNodes(graph.nodes, graph.edges);
  const width = Math.max(480, ...[...positions.values()].map(({ x }) => x + 220));
  const height = Math.max(250, ...[...positions.values()].map(({ y }) => y + 150));
  const edgeMarkup = graph.edges.map((edge) => {
    const sourcePosition = positions.get(edge.source);
    const targetPosition = positions.get(edge.target);
    const sourceX = sourcePosition.x + 73;
    const sourceY = sourcePosition.y + 35;
    const targetX = targetPosition.x + 73;
    const targetY = targetPosition.y + 35;
    if (edge.source === edge.target) {
      return `<path d="M ${sourceX - 18} ${sourceY - 19} C ${sourceX - 60} ${sourceY - 75}, ${sourceX + 60} ${sourceY - 75}, ${sourceX + 18} ${sourceY - 19}" fill="none" stroke="#75809a" stroke-width="2" marker-end="url(#arrow)"/><text x="${sourceX}" y="${sourceY - 63}" text-anchor="middle" class="edge-label">${escapeXml(edge.label)}</text>`;
    }

    const dx = targetX - sourceX;
    const dy = targetY - sourceY;
    const distance = Math.max(1, Math.hypot(dx, dy));
    const startX = sourceX + (dx / distance) * 28;
    const startY = sourceY + (dy / distance) * 28;
    const endX = targetX - (dx / distance) * 33;
    const endY = targetY - (dy / distance) * 33;
    const midpointX = (startX + endX) / 2;
    const midpointY = (startY + endY) / 2 - 12;
    return `<path d="M ${startX} ${startY} Q ${midpointX} ${midpointY}, ${endX} ${endY}" fill="none" stroke="#75809a" stroke-width="2" marker-end="url(#arrow)"/><text x="${midpointX}" y="${midpointY - 4}" text-anchor="middle" class="edge-label">${escapeXml(edge.label)}</text>`;
  }).join('');

  const nodeMarkup = graph.nodes.map((node) => {
    const position = positions.get(node.id);
    const x = position.x + 73;
    const y = position.y + 35;
    const subset = node.subset
      ? `<text x="${x}" y="${y + 45}" text-anchor="middle" class="subset">${node.subset.length ? escapeXml(`{${node.subset.join(', ')}}`) : '∅ dead state'}</text>`
      : '';
    const acceptingRing = node.isFinal
      ? '<circle cx="0" cy="0" r="22" fill="none" stroke="#7869d5" stroke-width="1.5"/>'
      : '';
    const initialArrow = node.initial
      ? `<path d="M ${x - 76} ${y} L ${x - 32} ${y}" fill="none" stroke="#438d70" stroke-width="2" marker-end="url(#start-arrow)"/><text x="${x - 55}" y="${y - 10}" text-anchor="middle" class="start-label">START</text>`
      : '';
    return `${initialArrow}<g transform="translate(${x} ${y})"><circle r="26" fill="${node.isFinal ? '#f7f5ff' : '#f4fbf7'}" stroke="${node.isFinal ? '#7869d5' : '#83bca7'}" stroke-width="${node.isFinal ? '2.5' : '2'}"/>${acceptingRing}<text x="0" y="4" text-anchor="middle" class="node-label">${escapeXml(node.label)}</text></g>${subset}`;
  }).join('');

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><defs><marker id="arrow" markerWidth="10" markerHeight="8" refX="8" refY="4" orient="auto"><path d="M 0 0 L 9 4 L 0 8 z" fill="#75809a"/></marker><marker id="start-arrow" markerWidth="10" markerHeight="8" refX="8" refY="4" orient="auto"><path d="M 0 0 L 9 4 L 0 8 z" fill="#438d70"/></marker><style>text{font-family:Arial,sans-serif}.node-label{font-size:13px;font-weight:700;fill:#25324a}.subset{font-size:10px;fill:#78839a}.edge-label{font-size:12px;font-weight:600;fill:#35415d;paint-order:stroke;stroke:#fff;stroke-width:6px;stroke-linejoin:round}.start-label{font-size:9px;font-weight:700;letter-spacing:1px;fill:#438d70}</style></defs><rect width="100%" height="100%" fill="#fcfcfe"/>${edgeMarkup}${nodeMarkup}</svg>`;
  const objectUrl = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }));
  const anchor = document.createElement('a');
  anchor.href = objectUrl;
  anchor.download = `${label.toLowerCase()}-automaton.svg`;
  anchor.click();
  URL.revokeObjectURL(objectUrl);
}

export default function AutomataDiagram({ graph, label }) {
  const { nodes, edges } = useMemo(() => {
    const positions = arrangeNodes(graph.nodes, graph.edges);
    return {
      nodes: graph.nodes.map((node) => ({
        id: node.id,
        type: 'automata',
        position: positions.get(node.id),
        data: node,
      })),
      edges: graph.edges.map((edge) => ({
        ...edge,
        type: 'smoothstep',
        markerEnd: { type: MarkerType.ArrowClosed, color: '#75809a' },
        style: { stroke: '#75809a', strokeWidth: 1.8 },
        labelStyle: { fill: '#35415d', fontWeight: 700, fontSize: 13 },
        labelBgStyle: { fill: '#fff', fillOpacity: 0.96 },
        labelBgPadding: [6, 4],
        labelBgBorderRadius: 5,
      })),
    };
  }, [graph]);

  return (
    <div className="diagram-frame">
      <button className="diagram-download" onClick={() => downloadSvg(graph, label)} type="button">
        <Download size={13} /> Export SVG
      </button>
      <div className="diagram-shell" aria-label={`${label} state diagram`}>
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          fitView
          fitViewOptions={{ padding: 0.25 }}
          minZoom={0.25}
          maxZoom={1.7}
          nodesDraggable
          nodesConnectable={false}
          elementsSelectable
          proOptions={{ hideAttribution: true }}
        >
          <Background color="#e7eaf1" gap={22} size={1} />
          <MiniMap
            pannable
            zoomable
            nodeColor={(node) => (node.data.isFinal ? '#a695ff' : '#cdd5e6')}
          />
          <Controls showInteractive={false} />
        </ReactFlow>
      </div>
    </div>
  );
}
