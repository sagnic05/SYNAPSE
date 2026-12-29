// Application controller: owns state and connects the engine to the views.
import { $, h, iconButton } from './ui/dom.js';
import { Graph, uid } from './graph/graph.js';
import { autoLayout } from './graph/layout.js';
import { Executor } from './engine/engine.js';
import { getDef, freshRuntime } from './nodes/registry.js';
import { GRID } from './config.js';
import { NODE_W, nodeHeight } from './connections/geometry.js';
import { Wires } from './connections/render.js';
import { Viewport } from './editor/viewport.js';
import { History } from './editor/history.js';
import { renderNode } from './editor/nodeView.js';
import { bindInteractions } from './editor/interactions.js';
import { copyNodes, pasteNodes } from './editor/clipboard.js';
import { TEMPLATES } from './templates/templates.js';
import { validateProject } from './storage/validate.js';
import { saveProject, loadProject, lastProjectId, readSettings, writeSettings } from './storage/projects.js';
import { download, fileName, graphSVG, exportPNG } from './storage/export.js';
import { mountLibrary } from './ui/library.js';
import { renderInspector } from './ui/inspector.js';
import { mountConsole } from './ui/console.js';
import { toast, showMenu, closeMenu } from './ui/dialogs.js';
import { openPalette } from './ui/palette.js';
import { showTemplates, showProjects, showSettings, showShortcuts } from './ui/screens.js';
import { playIntro } from './ui/intro.js';

const nodeLayer = $('#nodes');
const elements = new Map();
const mobile = matchMedia('(max-width: 860px)');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

const app = {
  graph: new Graph(), selection: new Set(), selectedConn: null, projectId: uid('p'), name: 'Untitled workflow', note: '',
  clipboard: null, pasteCount: 0, settings: readSettings(), history: new History(), dirty: false,
  toast, closeMenu,
  isMobile: () => mobile.matches,
  motion() { return this.settings.motion && !reduced.matches; },
  snap(v) { return this.settings.snap ? Math.round(v / GRID) * GRID : Math.round(v); },
  snapshot() { return JSON.stringify(this.graph.toJSON()); },

  // ---------- rendering ----------
  wiredPorts() {
    const map = new Map();
    const add = (id, key) => (map.get(id) || map.set(id, new Set()).get(id)).add(key);
    for (const c of this.graph.connections.values()) { add(c.from, `out:${c.fromPort}`); add(c.to, `in:${c.toPort}`); }
    return map;
  },
  renderNode(node, wired = this.wiredPorts()) {
    let el = elements.get(node.id);
    if (!el) {
      el = h('article', { tabindex: 0 });
      elements.set(node.id, el);
      nodeLayer.append(el);
    }
    renderNode(el, node, this.selection.has(node.id), wired.get(node.id) || new Set());
  },
  renderAll() {
    for (const [id, el] of elements) if (!this.graph.nodes.has(id)) { el.remove(); elements.delete(id); }
    const wired = this.wiredPorts();
    for (const node of this.graph.nodes.values()) this.renderNode(node, wired);
    this.wires.render(this.graph, this.selectedConn);
    $('#onboarding').hidden = this.graph.nodes.size > 0;
    this.refresh();
  },
  // Batches side panel, wire and minimap work into one frame.
  refresh() {
    if (this.frame) return;
    this.frame = requestAnimationFrame(() => {
      this.frame = 0;
      this.wires.render(this.graph, this.selectedConn);
      this.viewport.drawMap([...this.graph.nodes.values()]);
      $('#zoom-label').textContent = `${Math.round(this.viewport.zoom * 100)}%`;
      if (!$('#inspector').contains(document.activeElement) || this.forceInspector) renderInspector(this);
      this.forceInspector = false;
    });
  },
  scheduleMove(ids) {
    for (const id of ids) { const n = this.graph.nodes.get(id), el = elements.get(id); el.style.left = `${n.x}px`; el.style.top = `${n.y}px`; }
    this.refresh();
  },

  // ---------- selection ----------
  select(ids) {
    const next = new Set(ids.filter((id) => this.graph.nodes.has(id)));
    for (const [id, el] of elements) el.classList.toggle('selected', next.has(id));
    this.selection = next; this.selectedConn = null; this.forceInspector = true;
    this.refresh();
  },
  toggleSelect(id) { const s = new Set(this.selection); if (!s.delete(id)) s.add(id); this.select([...s]); },
  selectConnection(id) { this.select([]); this.selectedConn = id; if (this.isMobile()) setTimeout(() => this.openDrawer('right'), 60); },
  focusNode(id) {
    const n = this.graph.nodes.get(id);
    if (!n) return;
    this.select([id]);
    const vp = this.viewport;
    vp.set(vp.el.clientWidth / 2 - (n.x + NODE_W / 2) * vp.zoom, vp.el.clientHeight / 2 - (n.y + nodeHeight(n) / 2) * vp.zoom, vp.zoom);
  },

  // ---------- editing ----------
  invalidate() {
    this.executor.reset(this.graph);
    this.wires.settle(this.graph);
  },
  commit({ layoutOnly = false } = {}) {
    if (!layoutOnly) this.invalidate();
    this.history.push(this.snapshot());
    this.forceInspector = !$('#inspector').contains(document.activeElement) || !layoutOnly;
    this.renderAll();
    this.updateButtons();
    this.autosave();
  },
  addNode(type, x, y) {
    try {
      if (x === undefined) {
        const c = this.viewport.center();
        x = c.x - NODE_W / 2; y = c.y - 60;
        while ([...this.graph.nodes.values()].some((n) => Math.abs(n.x - x) < 30 && Math.abs(n.y - y) < 30)) { x += 40; y += 40; }
      }
      const node = this.graph.add(type, this.snap(x), this.snap(y));
      this.selection = new Set([node.id]); this.selectedConn = null;
      this.commit();
    } catch (e) { toast(e.message, 'error'); }
  },
  setConfig(node, key, value, done) {
    node.config[key] = value;
    this.invalidate();
    this.renderNode(node);
    if (done) {
      this.history.push(this.snapshot());
      this.updateButtons();
      // Ranges and dependent widgets may need rebuilding.
      if (['min', 'max', 'step'].includes(key)) this.forceInspector = true;
    }
    this.refresh();
    this.autosave();
  },
  setTitle(node, value) { node.title = value.trim().slice(0, 60) || getDef(node.type).title; this.commit({ layoutOnly: true }); },
  deleteSelected() {
    if (this.selectedConn) this.graph.connections.delete(this.selectedConn);
    else if (this.selection.size) for (const id of this.selection) { this.graph.remove(id); this.executor.resetMemory(id); }
    else return;
    this.selection = new Set(); this.selectedConn = null;
    document.activeElement?.blur();
    this.commit();
  },
  copy() {
    if (!this.selection.size) return;
    this.clipboard = copyNodes(this.graph, this.selection); this.pasteCount = 0;
    toast(`Copied ${this.selection.size} node${this.selection.size > 1 ? 's' : ''}`);
  },
  paste(clip = this.clipboard, at = null) {
    if (!clip?.nodes.length) return;
    const before = this.snapshot();
    try {
      const offset = 40 * ++this.pasteCount;
      const dx = at ? this.snap(at.x - Math.min(...clip.nodes.map((n) => n.x))) : offset;
      const dy = at ? this.snap(at.y - Math.min(...clip.nodes.map((n) => n.y))) : offset;
      this.selection = pasteNodes(this.graph, clip, dx, dy); this.selectedConn = null;
    } catch (e) { this.restore(before); return toast(e.message, 'error'); }
    this.commit();
  },
  duplicate() { if (this.selection.size) { this.pasteCount = 0; this.paste(copyNodes(this.graph, this.selection)); } },
  restore(snapshot) {
    this.executor.reset(this.graph);
    this.graph = Graph.fromJSON(JSON.parse(snapshot));
    this.selection = new Set([...this.selection].filter((id) => this.graph.nodes.has(id)));
    this.selectedConn = null; this.forceInspector = true;
    this.renderAll();
  },
  undo() { const s = this.history.undo(); if (s) { this.restore(s); this.updateButtons(); this.autosave(); } },
  redo() { const s = this.history.redo(); if (s) { this.restore(s); this.updateButtons(); this.autosave(); } },
  layout() {
    autoLayout(this.graph, nodeHeight);
    this.commit({ layoutOnly: true });
    this.fit();
  },
  fit() { this.viewport.fit([...this.graph.nodes.values()]); },
  contextMenu(x, y, kind) {
    const at = this.viewport.toWorld(x, y);
    const items = kind === 'node' ? [['Duplicate', () => this.duplicate()], ['Copy', () => this.copy()], ['Delete', () => this.deleteSelected()]]
      : kind === 'connection' ? [['Delete connection', () => this.deleteSelected()]]
        : [['Add node…', () => this.openPalette()], ['Paste', () => this.paste(this.clipboard, at), !this.clipboard],
          ['Select all', () => this.select([...this.graph.nodes.keys()])], ['Auto-layout', () => this.layout()], ['Fit to view', () => this.fit()]];
    showMenu(x, y, items);
  },

  // ---------- execution ----------
  run() {
    if (this.executor.active) return this.executor.resume();
    this.executor.pace = this.settings.pace;
    this.executor.run(this.graph);
  },
  step() { this.executor.pace = this.settings.pace; this.executor.step(this.graph); },
  updateButtons() {
    const state = this.executor.state, active = this.executor.active;
    $('#btn-undo').disabled = !this.history.past.length;
    $('#btn-redo').disabled = !this.history.future.length;
    $('#btn-run').disabled = state === 'running';
    $('#btn-run .tool-label').textContent = state === 'paused' ? 'Resume' : 'Run';
    $('#btn-run').setAttribute('aria-label', state === 'paused' ? 'Resume' : 'Run workflow');
    $('#btn-pause').disabled = state !== 'running';
    $('#btn-step').disabled = state === 'running';
    $('#btn-stop').disabled = !active;
    $('#run-state').textContent = state;
    $('#run-state').className = `run-state ${state}`;
    $('#viewport').classList.toggle('executing', state === 'running');
  },

  // ---------- projects ----------
  project() {
    const { x, y, zoom } = this.viewport;
    return { app: 'SYNAPSE', version: 1, name: this.name, ...this.graph.toJSON(), viewport: { x, y, zoom } };
  },
  autosave() {
    this.dirty = true;
    $('#save-state').textContent = 'Unsaved';
    clearTimeout(this.saveTimer);
    this.saveTimer = setTimeout(() => this.save(), 700);
  },
  save(announce = false) {
    clearTimeout(this.saveTimer);
    // Skip untouched empty canvases so they don't clutter the project list.
    if (!announce && (!this.dirty || (!this.graph.nodes.size && !this.stored))) return;
    try {
      saveProject(this.projectId, this.project());
      this.dirty = false; this.stored = true;
      $('#save-state').textContent = 'Saved';
      if (announce) toast('Workflow saved', 'ok');
    } catch (e) { $('#save-state').textContent = 'Not saved'; toast(e.message, 'error'); }
  },
  load(project, id = uid('p'), { note = '', fit = false } = {}) {
    this.save();
    this.executor.reset(this.graph);
    this.executor.resetMemory();
    this.graph = Graph.fromJSON(project);
    this.projectId = id; this.name = project.name; this.note = note; this.stored = false; this.dirty = false;
    this.selection = new Set(); this.selectedConn = null;
    this.history.reset(this.snapshot());
    $('#project-name').value = this.name;
    this.forceInspector = true;
    this.renderAll();
    const v = project.viewport;
    if (v && !fit) this.viewport.set(v.x, v.y, v.zoom); else this.fit();
    this.updateButtons();
    clearTimeout(this.saveTimer);
    $('#save-state').textContent = 'Saved';
  },
  blank(name) { return { name, nodes: [], connections: [], viewport: { x: 80, y: 60, zoom: 1 } }; },
  newProject({ discard = false } = {}) {
    if (discard) { this.dirty = false; clearTimeout(this.saveTimer); }
    this.load(this.blank('Untitled workflow'));
    this.closeDrawers();
  },
  duplicateProject() {
    this.save();
    this.load({ ...this.project(), name: `${this.name} copy`.slice(0, 60) });
    this.save(true);
  },
  openTemplate(id) {
    const t = TEMPLATES.find((x) => x.id === id);
    this.load({ name: t.name, ...t.build() }, uid('p'), { note: t.explanation, fit: true });
    this.dirty = true; this.save();
    this.closeDrawers();
    this.consolePanel.log(`Loaded template "${t.name}". ${t.explanation}`);
    toast(t.explanation);
  },
  async importFile(file) {
    try {
      if (file.size > 2_000_000) throw new Error('File is larger than 2 MB');
      let data;
      try { data = JSON.parse(await file.text()); } catch { throw new Error('That file is not valid JSON'); }
      this.load(validateProject(data));
      this.save(true);
      toast(`Imported "${this.name}"`, 'ok');
    } catch (e) { toast(e.message, 'error'); this.consolePanel.log(e.message, 'error'); }
  },
  exportMenu() {
    const r = $('#btn-export').getBoundingClientRect();
    showMenu(r.left, r.bottom + 4, [
      ['Export JSON', () => download(fileName(this.name, 'json'), JSON.stringify(this.project(), null, 2), 'application/json')],
      ['Export SVG', () => download(fileName(this.name, 'svg'), graphSVG(this.graph), 'image/svg+xml')],
      ['Export PNG', () => exportPNG(this.graph, fileName(this.name, 'png')).catch((e) => toast(e.message, 'error'))],
      ['Import JSON…', () => $('#import-file').click()],
    ]);
  },

  // ---------- chrome ----------
  setSetting(key, value) {
    this.settings[key] = value;
    writeSettings(this.settings);
    document.body.classList.toggle('no-motion', !this.settings.motion);
  },
  toggleFavourite(type) {
    const f = this.settings.favourites;
    this.setSetting('favourites', f.includes(type) ? f.filter((t) => t !== type) : [...f, type]);
    this.renderLibrary();
  },
  togglePanel(side) {
    const cls = this.isMobile() ? `open-${side}` : `hide-${side}`;
    if (this.isMobile()) for (const s of ['left', 'right', 'bottom']) if (s !== side) document.body.classList.remove(`open-${s}`);
    document.body.classList.toggle(cls);
    this.refresh();
  },
  showPanel(side) {
    if (this.isMobile()) this.openDrawer(side); else document.body.classList.remove(`hide-${side}`);
  },
  openDrawer(side) {
    if (!this.isMobile()) return this.showPanel(side);
    this.closeDrawers();
    document.body.classList.add(`open-${side}`);
  },
  closeDrawers() { document.body.classList.remove('open-left', 'open-right', 'open-bottom'); },
  openPalette() { openPalette(this); },
  showTemplates() { showTemplates(this); },
  showProjects() { showProjects(this); },
  showSettings() { showSettings(this); },
  showShortcuts() { showShortcuts(); },
  intro() { playIntro(this.motion()); },
};

app.executor = new Executor({
  state: () => app.updateButtons(),
  node: (node) => { if (app.graph.nodes.has(node.id)) { app.renderNode(node); if (node.runtime.status === 'completed' || node.runtime.status === 'error') app.wires.settle(app.graph, node.id); app.forceInspector = !$('#inspector').contains(document.activeElement); app.refresh(); app.consolePanel.refresh(); } },
  signal: (c) => app.wires.signal(c.id, app.settings.pace, app.motion()),
  start: (order) => { app.wires.settle(app.graph); app.consolePanel.startRun(); app.consolePanel.log(`Run started: ${order.length} nodes`); },
  step: (node, position) => app.consolePanel.step(node, position),
  log: (message, level) => { app.consolePanel.log(message, level); if (level === 'error' && !app.executor.active) toast(message, 'error'); },
  stopped: () => { app.wires.settle(app.graph); for (const n of app.graph.nodes.values()) if (n.runtime.status === 'waiting' || n.runtime.status === 'running') { n.runtime.status = 'idle'; app.renderNode(n); } app.consolePanel.log('Execution stopped', 'warn'); app.refresh(); },
  end: ({ done, errors, skipped, ms }) => {
    const message = `Run finished: ${done} completed, ${errors} failed, ${skipped} skipped in ${ms.toFixed(0)} ms`;
    app.consolePanel.log(message, errors ? 'error' : 'ok');
    toast(message, errors ? 'error' : 'ok');
    app.updateButtons();
  },
});

function toolbar() {
  const bar = $('#toolbar-actions');
  const group = (...items) => h('div', { class: 'group' }, items);
  const b = (name, label, fn, id) => iconButton(name, label, fn, { id });
  bar.append(
    group(b('new', 'New', () => app.newProject(), 'btn-new'), b('open', 'Open', () => app.showProjects(), 'btn-open'), b('save', 'Save', () => app.save(true), 'btn-save')),
    group(b('undo', 'Undo', () => app.undo(), 'btn-undo'), b('redo', 'Redo', () => app.redo(), 'btn-redo')),
    group(b('run', 'Run', () => app.run(), 'btn-run'), b('pause', 'Pause', () => app.executor.pause(), 'btn-pause'), b('step', 'Step', () => app.step(), 'btn-step'), b('stop', 'Stop', () => app.executor.stop(), 'btn-stop')),
    group(b('export', 'Export', () => app.exportMenu(), 'btn-export'), b('settings', 'Settings', () => app.showSettings(), 'btn-settings')),
    group(b('search', 'Command palette', () => app.openPalette(), 'btn-palette'), b('help', 'Shortcuts', () => app.showShortcuts(), 'btn-help'),
      b('left', 'Node library', () => app.togglePanel('left'), 'btn-left'), b('right', 'Properties', () => app.togglePanel('right'), 'btn-right'), b('bottom', 'Console', () => app.togglePanel('bottom'), 'btn-bottom')));
  $('#zoom-controls').append(
    iconButton('minus', 'Zoom out', () => app.viewport.zoomAt(1 / 1.2)), h('span', { id: 'zoom-label' }, '100%'),
    iconButton('plus', 'Zoom in', () => app.viewport.zoomAt(1.2)), iconButton('fit', 'Fit to view', () => app.fit()), iconButton('layout', 'Auto-layout', () => app.layout()));
}

toolbar();
app.viewport = new Viewport($('#viewport'), $('#world'), $('#minimap'), () => app.refresh());
app.viewport.apply();
app.wires = new Wires($('#wires'));
app.consolePanel = mountConsole(app);
app.renderLibrary = mountLibrary(app);
bindInteractions(app);
document.body.classList.toggle('no-motion', !app.settings.motion);

$('#project-name').addEventListener('change', (e) => { app.name = e.target.value.trim().slice(0, 60) || 'Untitled workflow'; e.target.value = app.name; app.autosave(); });
$('#import-file').addEventListener('change', (e) => { const f = e.target.files[0]; e.target.value = ''; if (f) app.importFile(f); });
$('#onboard-templates').addEventListener('click', () => app.showTemplates());
$('#onboard-add').addEventListener('click', () => app.openPalette());
$('#scrim').addEventListener('click', () => app.closeDrawers());
addEventListener('resize', () => app.refresh());
addEventListener('pagehide', () => app.save());
mobile.addEventListener('change', () => app.closeDrawers());

let restored = false;
const last = lastProjectId();
if (last) {
  try { app.load(loadProject(last), last); app.stored = true; restored = true; }
  catch (e) { app.consolePanel.log(`Could not restore the last project: ${e.message}`, 'warn'); }
}
if (!restored) app.load(app.blank('Untitled workflow'));
if (app.settings.intro && app.motion()) app.intro();
window.synapse = app; // handy for debugging from the browser console
