// Pointer, wheel and keyboard input for the canvas. All listeners are delegated.
import { $ } from '../ui/dom.js';
import { portPoint, NODE_W, nodeHeight } from '../connections/geometry.js';

export function bindInteractions(app) {
  const vp = app.viewport, el = vp.el, box = $('#selection-box');
  const pointers = new Map();
  let drag = null, space = false, pending = null;

  const portInfo = (button) => ({ node: button.closest('.node').dataset.node, port: button.dataset.port, dir: button.dataset.dir });
  const orient = (a, b) => (a.dir === 'out' ? [a, b] : [b, a]);
  const problem = (a, b) => {
    if (a.dir === b.dir) return 'Connect an output to an input';
    const [from, to] = orient(a, b);
    return app.graph.check(from.node, from.port, to.node, to.port);
  };
  const highlight = (source) => {
    for (const p of el.querySelectorAll('.port')) {
      const ok = source && !problem(source, portInfo(p));
      p.classList.toggle('compatible', !!ok);
      p.classList.toggle('incompatible', !!source && !ok && p.dataset.dir !== source.dir);
    }
  };
  const link = (a, b) => {
    const error = problem(a, b);
    if (error) return app.toast(error, 'error');
    const [from, to] = orient(a, b);
    app.graph.connect(from.node, from.port, to.node, to.port);
    app.commit();
  };
  const clickPort = (info) => {
    if (pending && !(pending.node === info.node && pending.port === info.port && pending.dir === info.dir)) {
      link(pending, info);
      pending = null;
    } else if (pending) pending = null;
    else { pending = info; app.toast('Now select a compatible port. Press Escape to cancel.'); }
    highlight(pending);
  };
  app.cancelAction = () => {
    const had = drag || pending;
    drag = pending = null;
    box.hidden = true;
    app.wires.preview(null);
    highlight(null);
    app.renderAll();
    return !!had;
  };

  el.addEventListener('pointerdown', (e) => {
    if (e.target.closest('.overlay-ui')) return;
    app.closeMenu();
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      drag = { type: 'pinch', dist: Math.hypot(a.x - b.x, a.y - b.y) };
      box.hidden = true;
      app.wires.preview(null);
      return;
    }
    if (e.button === 2) return;
    const port = e.target.closest('.port'), nodeEl = e.target.closest('.node'), conn = e.target.closest('[data-conn]');
    const start = { sx: e.clientX, sy: e.clientY, moved: false };
    el.setPointerCapture(e.pointerId);
    if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur();

    if (e.button === 1 || space) drag = { ...start, type: 'pan', x: vp.x, y: vp.y };
    else if (port) {
      let source = portInfo(port);
      const existing = source.dir === 'in' && app.graph.inputOf(source.node, source.port);
      drag = { ...start, type: 'wire', clicked: source, source, detached: existing || null };
    } else if (nodeEl) {
      const id = nodeEl.dataset.node;
      if (e.shiftKey || e.ctrlKey || e.metaKey) app.toggleSelect(id);
      else if (!app.selection.has(id)) app.select([id]);
      drag = { ...start, type: 'move', origin: [...app.selection].map((i) => ({ node: app.graph.nodes.get(i), x: app.graph.nodes.get(i).x, y: app.graph.nodes.get(i).y })) };
    } else if (conn) {
      app.selectConnection(conn.dataset.conn);
    } else if (e.pointerType === 'touch') {
      app.select([]);
      drag = { ...start, type: 'pan', x: vp.x, y: vp.y };
    } else {
      const keep = e.shiftKey ? new Set(app.selection) : new Set();
      app.select([...keep]);
      drag = { ...start, type: 'box', keep, from: vp.toWorld(e.clientX, e.clientY) };
    }
  });

  el.addEventListener('pointermove', (e) => {
    if (!pointers.has(e.pointerId)) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (!drag) return;
    if (drag.type === 'pinch') {
      if (pointers.size < 2) return;
      const [a, b] = [...pointers.values()];
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      vp.zoomAt(dist / drag.dist, (a.x + b.x) / 2, (a.y + b.y) / 2);
      drag.dist = dist;
      return;
    }
    const dx = e.clientX - drag.sx, dy = e.clientY - drag.sy;
    if (!drag.moved && Math.hypot(dx, dy) < 4) return;
    drag.moved = true;
    if (drag.type === 'pan') vp.set(drag.x + dx, drag.y + dy, vp.zoom);
    else if (drag.type === 'move') {
      for (const o of drag.origin) { o.node.x = app.snap(o.x + dx / vp.zoom); o.node.y = app.snap(o.y + dy / vp.zoom); }
      app.scheduleMove(drag.origin.map((o) => o.node.id));
    } else if (drag.type === 'wire') {
      if (drag.detached) { // picking up a connected input re-drags its source
        const c = drag.detached;
        app.graph.connections.delete(c.id);
        drag.source = { node: c.from, port: c.fromPort, dir: 'out' };
        drag.detachedNow = true;
        drag.detached = null;
        app.wires.render(app.graph, null);
      }
      const s = drag.source, anchor = portPoint(app.graph.nodes.get(s.node), s.port, s.dir);
      const point = vp.toWorld(e.clientX, e.clientY);
      const over = document.elementFromPoint(e.clientX, e.clientY)?.closest('.port');
      const valid = over ? !problem(s, portInfo(over)) : undefined;
      highlight(s);
      app.wires.preview(s.dir === 'out' ? anchor : point, s.dir === 'out' ? point : anchor, valid);
    } else if (drag.type === 'box') {
      const to = vp.toWorld(e.clientX, e.clientY);
      const x = Math.min(to.x, drag.from.x), y = Math.min(to.y, drag.from.y), w = Math.abs(to.x - drag.from.x), ht = Math.abs(to.y - drag.from.y);
      box.hidden = false;
      box.style.cssText = `left:${x}px;top:${y}px;width:${w}px;height:${ht}px`;
      const hit = [...app.graph.nodes.values()].filter((n) => n.x < x + w && n.x + NODE_W > x && n.y < y + ht && n.y + nodeHeight(n) > y).map((n) => n.id);
      app.select([...new Set([...drag.keep, ...hit])]);
    }
  });

  const end = (e) => {
    pointers.delete(e.pointerId);
    const d = drag;
    if (!d || (d.type === 'pinch' && pointers.size)) return;
    drag = null;
    box.hidden = true;
    if (d.type === 'move') {
      if (d.moved) app.commit({ layoutOnly: true });
      else if (app.isMobile()) setTimeout(() => app.openDrawer('right'), 60); // let the tap's click pass first
    } else if (d.type === 'wire') {
      app.wires.preview(null);
      if (!d.moved) clickPort(d.clicked);
      else {
        const over = e.type === 'pointerup' && document.elementFromPoint(e.clientX, e.clientY)?.closest('.port');
        highlight(null);
        pending = null;
        if (over) link(d.source, portInfo(over));
        if (d.detachedNow) app.commit();
      }
    }
  };
  el.addEventListener('pointerup', end);
  el.addEventListener('pointercancel', end);
  // Keyboard activation of ports (mouse clicks are handled above).
  el.addEventListener('click', (e) => { const p = e.target.closest('.port'); if (p && e.detail === 0) clickPort(portInfo(p)); });
  el.addEventListener('keydown', (e) => {
    const nodeEl = e.target.classList.contains('node') && e.target;
    if (nodeEl && e.key === 'Enter') { app.select([nodeEl.dataset.node]); app.openDrawer('right'); }
  });
  el.addEventListener('wheel', (e) => {
    if (e.target.closest('.overlay-ui')) return;
    e.preventDefault();
    if (e.shiftKey) vp.set(vp.x - (e.deltaY || e.deltaX), vp.y, vp.zoom);
    else vp.zoomAt(Math.exp(-e.deltaY * (e.deltaMode ? 0.05 : 0.0015)), e.clientX, e.clientY);
  }, { passive: false });

  el.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    const nodeEl = e.target.closest('.node'), conn = e.target.closest('[data-conn]');
    if (nodeEl && !app.selection.has(nodeEl.dataset.node)) app.select([nodeEl.dataset.node]);
    if (conn) app.selectConnection(conn.dataset.conn);
    app.contextMenu(e.clientX, e.clientY, nodeEl ? 'node' : conn ? 'connection' : 'canvas');
  });

  el.addEventListener('dragover', (e) => { if (e.dataTransfer.types.includes('text/synapse-node')) e.preventDefault(); });
  el.addEventListener('drop', (e) => {
    const type = e.dataTransfer.getData('text/synapse-node');
    if (!type) return;
    e.preventDefault();
    const p = vp.toWorld(e.clientX, e.clientY);
    app.addNode(type, p.x - NODE_W / 2, p.y - 20);
  });

  // A button clicked with the mouse gives up focus, so Space pans instead of pressing it again.
  // Keyboard activation (detail 0) keeps focus for keyboard users.
  document.addEventListener('click', (e) => { if (e.detail > 0) e.target.closest('#toolbar-actions button, #zoom-controls button')?.blur(); });

  document.addEventListener('keydown', (e) => {
    const key = e.key.toLowerCase(), mod = e.ctrlKey || e.metaKey;
    if (document.querySelector('dialog[open], #intro:not([hidden])')) return;
    if (mod && key === 'k') { e.preventDefault(); return app.openPalette(); }
    if (mod && key === 's') { e.preventDefault(); return app.save(true); }
    if (e.key === 'Escape') {
      if (!app.closeMenu() && !app.cancelAction()) { app.select([]); app.closeDrawers(); }
      return;
    }
    if (e.target.closest('input, textarea, select, [contenteditable], [role="menu"]')) return;
    const onControl = e.target.closest('button, a, summary');
    if (e.code === 'Space' && !onControl) { e.preventDefault(); space = true; el.classList.add('panning'); return; }
    if (mod) {
      const actions = { z: () => (e.shiftKey ? app.redo() : app.undo()), y: () => app.redo(), c: () => app.copy(), v: () => app.paste(), d: () => app.duplicate(), a: () => app.select([...app.graph.nodes.keys()]) };
      if (actions[key]) { e.preventDefault(); actions[key](); }
      return;
    }
    if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); app.deleteSelected(); }
    else if (key === 'f') app.fit();
    else if (key === '?') app.showShortcuts();
    else if (e.key.startsWith('Arrow') && app.selection.size) {
      e.preventDefault();
      const [dx, dy] = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
      for (const id of app.selection) { const n = app.graph.nodes.get(id); n.x += dx * 20; n.y += dy * 20; }
      app.commit({ layoutOnly: true });
    }
  });
  const release = () => { space = false; el.classList.remove('panning'); };
  document.addEventListener('keyup', (e) => { if (e.code === 'Space') release(); });
  window.addEventListener('blur', release);
}
