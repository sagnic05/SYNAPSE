// Static checks shown before a run.
import { getDef } from '../nodes/registry.js';
export function validateGraph(graph) {
  const wired = new Set([...graph.connections.values()].map((c) => `${c.to}/${c.toPort}`));
  const issues = [];
  for (const node of graph.nodes.values()) {
    const add = (message) => issues.push({ nodeId: node.id, title: node.title, message });
    for (const p of getDef(node.type).inputs) if (!p.optional && !wired.has(`${node.id}/${p.id}`)) add(`Missing input "${p.label}"`);
    if (node.type === 'arrayInput') {
      try { if (!Array.isArray(JSON.parse(node.config.value))) add('Value must be a JSON array'); } catch { add('Array is not valid JSON'); }
    }
  }
  return issues;
}
