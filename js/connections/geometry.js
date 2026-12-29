// Deterministic node geometry: port positions never require DOM measurement.
import { portsOf } from '../nodes/registry.js';
export const NODE_W = 220, HEAD = 34, ROW = 24, PAD = 8, FOOT = 32, CHART_H = 96;
export const rowsOf = (node) => Math.max(1, portsOf(node).inputs.length, portsOf(node).outputs.length);
export const nodeHeight = (node) => HEAD + PAD * 2 + rowsOf(node) * ROW + (node.type === 'chartOutput' ? CHART_H : FOOT);
export function portPoint(node, portId, dir) {
  const list = portsOf(node)[dir === 'in' ? 'inputs' : 'outputs'];
  const i = Math.max(0, list.findIndex((p) => p.id === portId));
  return { x: node.x + (dir === 'in' ? 0 : NODE_W), y: node.y + HEAD + PAD + i * ROW + ROW / 2 };
}
export function bezier(a, b) {
  const bend = Math.max(48, Math.abs(b.x - a.x) / 2);
  return `M${a.x} ${a.y} C${a.x + bend} ${a.y}, ${b.x - bend} ${b.y}, ${b.x} ${b.y}`;
}
export function bounds(nodes) {
  if (!nodes.length) return { x: 0, y: 0, w: 800, h: 500 };
  const x = Math.min(...nodes.map((n) => n.x)), y = Math.min(...nodes.map((n) => n.y));
  return { x, y, w: Math.max(...nodes.map((n) => n.x + NODE_W)) - x, h: Math.max(...nodes.map((n) => n.y + nodeHeight(n))) - y };
}
