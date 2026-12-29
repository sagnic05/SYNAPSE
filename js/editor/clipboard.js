// Copy/paste of node groups, keeping the wires between copied nodes.
import { uid } from '../graph/graph.js';
export function copyNodes(graph, ids) {
  const data = graph.toJSON();
  return {
    nodes: data.nodes.filter((n) => ids.has(n.id)),
    connections: data.connections.filter((c) => ids.has(c.from) && ids.has(c.to)),
  };
}
export function pasteNodes(graph, clip, dx, dy) {
  const map = new Map();
  for (const n of clip.nodes) map.set(n.id, graph.add(n.type, n.x + dx, n.y + dy, { title: n.title, config: n.config }).id);
  for (const c of clip.connections) graph.connect(map.get(c.from), c.fromPort, map.get(c.to), c.toPort, uid('c'));
  return new Set(map.values());
}
