// SVG wires. Paths are keyed by connection id and updated in place.
import { bezier, portPoint } from './geometry.js';
import { portsOf } from '../nodes/registry.js';
import { TYPE_COLORS } from '../config.js';
import { preview } from '../execution/values.js';

const NS = 'http://www.w3.org/2000/svg';
const make = (tag, attrs) => {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  return el;
};

export class Wires {
  constructor(svg) {
    this.svg = svg;
    this.items = new Map();
    this.ghost = make('path', { class: 'wire ghost' });
    svg.append(this.ghost);
  }

  render(graph, selected) {
    for (const [id, item] of this.items) if (!graph.connections.has(id)) { item.g.remove(); this.items.delete(id); }
    for (const c of graph.connections.values()) {
      let item = this.items.get(c.id);
      if (!item) {
        const g = make('g', { class: 'link', 'data-conn': c.id });
        const hit = make('path', { class: 'wire-hit' }), line = make('path', { class: 'wire' }), tip = make('title', {});
        g.append(hit, line, tip);
        this.svg.insertBefore(g, this.ghost);
        item = { g, hit, line, tip };
        this.items.set(c.id, item);
      }
      const a = graph.nodes.get(c.from), b = graph.nodes.get(c.to);
      const d = bezier(portPoint(a, c.fromPort, 'out'), portPoint(b, c.toPort, 'in'));
      item.hit.setAttribute('d', d);
      item.line.setAttribute('d', d);
      const type = portsOf(a).outputs.find((p) => p.id === c.fromPort).type;
      item.g.style.setProperty('--wire', TYPE_COLORS[type]);
      item.g.classList.toggle('selected', selected === c.id);
      item.g.classList.toggle('carried', a.runtime.status === 'completed' && b.runtime.status === 'completed');
      item.tip.textContent = `${type}: ${preview(a.runtime.outputs[c.fromPort])}`;
    }
  }

  // Animate only the wire that is feeding the node currently executing.
  signal(id, duration, animate) {
    const item = this.items.get(id);
    if (!item) return;
    item.g.classList.add('active');
    if (!animate) return;
    const dot = make('circle', { r: 4, class: 'pulse' });
    dot.append(make('animateMotion', { dur: `${Math.max(250, duration)}ms`, repeatCount: 'indefinite', path: item.line.getAttribute('d'), begin: 'indefinite' }));
    item.g.append(dot);
    dot.firstChild.beginElement();
  }

  settle(graph, nodeId) {
    for (const [id, item] of this.items) {
      if (nodeId && graph.connections.get(id)?.to !== nodeId) continue;
      item.g.classList.remove('active');
      item.g.querySelectorAll('.pulse').forEach((d) => d.remove());
    }
  }

  preview(a, b, valid) {
    this.ghost.setAttribute('d', a ? bezier(a, b) : '');
    this.ghost.classList.toggle('invalid', valid === false);
  }
}
