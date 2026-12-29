// Layered left-to-right layout based on longest dependency path.
export function autoLayout(graph, heightOf = () => 170) {
  const depth = new Map();
  const next = graph.adjacency();
  for (const id of graph.topoSort()) {
    if (!depth.has(id)) depth.set(id, 0);
    for (const t of next.get(id)) depth.set(t, Math.max(depth.get(t) || 0, depth.get(id) + 1));
  }
  const columns = [];
  for (const [id, d] of depth) (columns[d] ||= []).push(graph.nodes.get(id));
  columns.forEach((column, i) => {
    column.sort((a, b) => a.y - b.y);
    let y = 0;
    for (const node of column) {
      node.x = i * 280;
      node.y = y;
      y += Math.ceil((heightOf(node) + 30) / 20) * 20;
    }
  });
}
