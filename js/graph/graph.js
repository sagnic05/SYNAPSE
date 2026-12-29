// Pure graph model: no DOM access.
import { createNode, portsOf } from '../nodes/registry.js';
import { MAX_NODES } from '../config.js';

let seq = 0;
export const uid = (prefix) => `${prefix}_${Date.now().toString(36)}${(seq++).toString(36)}`;
export const compatible = (from, to) => from === to || from === 'any' || to === 'any';

export class Graph {
  constructor() { this.nodes = new Map(); this.connections = new Map(); }

  add(type, x = 0, y = 0, extra = {}) {
    if (this.nodes.size >= MAX_NODES) throw new Error(`Workflow limit of ${MAX_NODES} nodes reached`);
    const node = createNode(type, extra.id || uid('n'), x, y, extra);
    this.nodes.set(node.id, node);
    return node;
  }

  remove(id) {
    for (const c of [...this.connections.values()]) if (c.from === id || c.to === id) this.connections.delete(c.id);
    this.nodes.delete(id);
  }

  // Is `target` reachable downstream from `start`?
  reaches(start, target) {
    const next = this.adjacency();
    const stack = [start], seen = new Set();
    while (stack.length) {
      const id = stack.pop();
      if (id === target) return true;
      if (seen.has(id)) continue;
      seen.add(id);
      stack.push(...(next.get(id) || []));
    }
    return false;
  }

  adjacency() {
    const next = new Map([...this.nodes.keys()].map((id) => [id, []]));
    for (const c of this.connections.values()) next.get(c.from)?.push(c.to);
    return next;
  }

  check(from, fromPort, to, toPort) {
    const a = this.nodes.get(from), b = this.nodes.get(to);
    if (!a || !b) return 'Node not found';
    if (from === to) return 'A node cannot connect to itself';
    const out = portsOf(a).outputs.find((p) => p.id === fromPort);
    const inp = portsOf(b).inputs.find((p) => p.id === toPort);
    if (!out || !inp) return 'Port not found';
    if (!compatible(out.type, inp.type)) return `Type mismatch: ${out.type} cannot feed ${inp.type}`;
    for (const c of this.connections.values())
      if (c.from === from && c.fromPort === fromPort && c.to === to && c.toPort === toPort) return 'Already connected';
    if (this.reaches(to, from)) return 'That would create a circular dependency';
    return null;
  }

  // An input accepts one source; connecting again replaces the old wire.
  connect(from, fromPort, to, toPort, id = uid('c')) {
    const error = this.check(from, fromPort, to, toPort);
    if (error) throw new Error(error);
    const old = this.inputOf(to, toPort);
    if (old) this.connections.delete(old.id);
    const conn = { id, from, fromPort, to, toPort };
    this.connections.set(id, conn);
    return conn;
  }

  inputOf(nodeId, port) {
    for (const c of this.connections.values()) if (c.to === nodeId && c.toPort === port) return c;
    return null;
  }

  // Kahn's algorithm. Throws when a cycle exists.
  topoSort() {
    const next = this.adjacency();
    const degree = new Map([...this.nodes.keys()].map((id) => [id, 0]));
    for (const targets of next.values()) for (const t of targets) degree.set(t, degree.get(t) + 1);
    const queue = [...this.nodes.values()].filter((n) => degree.get(n.id) === 0)
      .sort((a, b) => a.x - b.x || a.y - b.y).map((n) => n.id);
    for (let i = 0; i < queue.length; i++)
      for (const t of next.get(queue[i])) {
        degree.set(t, degree.get(t) - 1);
        if (degree.get(t) === 0) queue.push(t);
      }
    if (queue.length !== this.nodes.size) throw new Error('Circular dependency detected');
    return queue;
  }

  toJSON() {
    return {
      nodes: [...this.nodes.values()].map(({ id, type, x, y, title, config }) => ({ id, type, x, y, title, config: { ...config } })),
      connections: [...this.connections.values()].map((c) => ({ ...c })),
    };
  }

  static fromJSON(data) {
    const g = new Graph();
    for (const n of data.nodes) g.add(n.type, n.x, n.y, n);
    for (const c of data.connections) g.connect(c.from, c.fromPort, c.to, c.toPort, c.id);
    return g;
  }
}
