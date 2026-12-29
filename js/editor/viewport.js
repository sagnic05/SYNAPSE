import { bounds, NODE_W, nodeHeight } from '../connections/geometry.js';
import { CATEGORIES } from '../config.js';
import { portsOf } from '../nodes/registry.js';

export class Viewport {
  constructor(el, world, map, onChange) {
    Object.assign(this, { el, world, map, onChange });
    this.x = 80; this.y = 60; this.zoom = 1;
    const jump = (e) => {
      if (!(e.buttons & 1) || !this.mapping) return;
      const r = map.getBoundingClientRect(), m = this.mapping;
      const wx = ((e.clientX - r.left) * (map.width / r.width) - m.ox) / m.s, wy = ((e.clientY - r.top) * (map.height / r.height) - m.oy) / m.s;
      this.set(el.clientWidth / 2 - wx * this.zoom, el.clientHeight / 2 - wy * this.zoom, this.zoom);
    };
    map.addEventListener('pointerdown', (e) => { map.setPointerCapture(e.pointerId); jump(e); });
    map.addEventListener('pointermove', jump);
  }

  set(x, y, zoom) {
    this.x = x; this.y = y; this.zoom = Math.min(2.5, Math.max(0.2, zoom));
    this.apply();
    this.onChange();
  }

  apply() {
    this.world.style.transform = `translate(${this.x}px,${this.y}px) scale(${this.zoom})`;
    this.el.style.backgroundPosition = `${this.x}px ${this.y}px`;
    this.el.style.backgroundSize = `${20 * this.zoom}px ${20 * this.zoom}px`;
  }

  toWorld(clientX, clientY) {
    const r = this.el.getBoundingClientRect();
    return { x: (clientX - r.left - this.x) / this.zoom, y: (clientY - r.top - this.y) / this.zoom };
  }
  center() {
    const r = this.el.getBoundingClientRect();
    return this.toWorld(r.left + r.width / 2, r.top + r.height / 2);
  }
  zoomAt(factor, clientX, clientY) {
    const r = this.el.getBoundingClientRect();
    const px = (clientX ?? r.left + r.width / 2) - r.left, py = (clientY ?? r.top + r.height / 2) - r.top;
    const zoom = Math.min(2.5, Math.max(0.2, this.zoom * factor)), k = zoom / this.zoom;
    this.set(px - (px - this.x) * k, py - (py - this.y) * k, zoom);
  }
  fit(nodes) {
    const b = bounds(nodes), w = this.el.clientWidth, h = this.el.clientHeight;
    const zoom = Math.min(1.2, Math.max(0.2, Math.min((w - 60) / b.w, (h - 90) / b.h)));
    this.set((w - b.w * zoom) / 2 - b.x * zoom, (h - b.h * zoom) / 2 - b.y * zoom, zoom);
  }

  drawMap(nodes) {
    const ctx = this.map.getContext('2d'), { width, height } = this.map;
    ctx.clearRect(0, 0, width, height);
    const view = { x: -this.x / this.zoom, y: -this.y / this.zoom, w: this.el.clientWidth / this.zoom, h: this.el.clientHeight / this.zoom };
    const b = nodes.length ? bounds(nodes) : view;
    const x0 = Math.min(b.x, view.x), y0 = Math.min(b.y, view.y);
    const w = Math.max(b.x + b.w, view.x + view.w) - x0, h = Math.max(b.y + b.h, view.y + view.h) - y0;
    const s = Math.min(width / w, height / h);
    const ox = (width - w * s) / 2 - x0 * s, oy = (height - h * s) / 2 - y0 * s;
    this.mapping = { s, ox, oy };
    for (const n of nodes) {
      ctx.fillStyle = n.runtime.status === 'error' ? '#fb7185' : CATEGORIES[portsOf(n).category].color;
      ctx.fillRect(n.x * s + ox, n.y * s + oy, Math.max(2, NODE_W * s), Math.max(2, nodeHeight(n) * s));
    }
    ctx.strokeStyle = '#e8f3f0';
    ctx.strokeRect(view.x * s + ox, view.y * s + oy, view.w * s, view.h * s);
  }
}
