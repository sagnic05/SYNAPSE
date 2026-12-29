// Template gallery, project manager, settings and shortcut guide.
import { h } from './dom.js';
import { modal } from './dialogs.js';
import { TEMPLATES } from '../templates/templates.js';
import { Graph } from '../graph/graph.js';
import { graphSVG } from '../storage/export.js';
import { listProjects, loadProject, saveProject, deleteProject } from '../storage/projects.js';

export function showTemplates(app) {
  const m = modal('Template gallery', h('div', { class: 'gallery' }, TEMPLATES.map((t) => {
    const thumb = h('div', { class: 'thumb' });
    thumb.innerHTML = graphSVG(Graph.fromJSON(t.build()), { mini: true });
    return h('button', { type: 'button', class: 'card', onclick: () => { m.close(); app.openTemplate(t.id); } }, thumb, h('strong', {}, t.name), h('span', {}, t.explanation));
  })));
}

export function showProjects(app) {
  app.save();
  const body = h('div', {});
  const m = modal('Projects', body);
  const attempt = (fn) => { try { fn(); } catch (e) { app.toast(e.message, 'error'); } };
  const render = () => {
    const items = listProjects();
    body.replaceChildren(h('p', { class: 'muted' }, 'Most recent first. Stored only in this browser.'),
      ...(items.length ? items.map((p) => h('div', { class: 'project' },
        h('div', {}, h('strong', {}, p.name), h('small', {}, `${p.nodes} nodes · ${new Date(p.updated).toLocaleString()}${p.id === app.projectId ? ' · open now' : ''}`)),
        h('button', { type: 'button', class: 'btn', onclick: () => attempt(() => { app.load(loadProject(p.id), p.id); m.close(); }) }, 'Open'),
        h('button', { type: 'button', class: 'btn', onclick: () => attempt(() => { const src = loadProject(p.id); saveProject(`p_${Date.now().toString(36)}`, { ...src, name: `${src.name} copy`.slice(0, 60) }); render(); }) }, 'Duplicate'),
        h('button', { type: 'button', class: 'btn danger', onclick: (e) => {
          if (e.target.dataset.sure !== 'yes') { e.target.dataset.sure = 'yes'; e.target.textContent = 'Confirm delete'; return; }
          attempt(() => { deleteProject(p.id); if (p.id === app.projectId) app.newProject({ discard: true }); render(); });
        } }, 'Delete'))) : [h('p', {}, 'No saved projects yet.')]));
  };
  render();
}

export function showSettings(app) {
  const s = app.settings;
  const toggle = (key, label) => h('label', { class: 'field checkbox' }, label,
    h('input', { type: 'checkbox', checked: s[key], onchange: (e) => app.setSetting(key, e.target.checked) }));
  const m = modal('Settings',
    toggle('snap', 'Snap to grid'), toggle('motion', 'Animations'), toggle('intro', 'Show intro on startup'),
    h('label', { class: 'field' }, 'Execution pace (visual delay per node)',
      h('select', { value: String(s.pace), onchange: (e) => app.setSetting('pace', Number(e.target.value)) },
        [['0', 'Instant'], ['350', 'Visible'], ['900', 'Slow']].map(([v, l]) => h('option', { value: v }, l)))),
    h('div', { class: 'btn-row' },
      h('button', { type: 'button', class: 'btn', onclick: () => { m.close(); app.intro(); } }, 'Replay intro'),
      h('button', { type: 'button', class: 'btn', onclick: () => { app.executor.resetMemory(); app.toast('Counters and toggles reset'); } }, 'Reset counters and toggles')));
}

export const SHORTCUTS = [
  ['Ctrl+K', 'Command palette'], ['Delete / Backspace', 'Remove selected'], ['Ctrl+Z', 'Undo'], ['Ctrl+Y / Ctrl+Shift+Z', 'Redo'],
  ['Ctrl+C / Ctrl+V', 'Copy and paste nodes'], ['Ctrl+D', 'Duplicate'], ['Ctrl+A', 'Select all'], ['Ctrl+S', 'Save'],
  ['Space + drag', 'Pan'], ['Wheel / pinch', 'Zoom'], ['Arrow keys', 'Nudge selection'], ['F', 'Fit workspace'], ['Escape', 'Cancel action'], ['?', 'This guide'],
];
export function showShortcuts() {
  modal('Keyboard shortcuts', h('dl', { class: 'shortcuts' }, SHORTCUTS.flatMap(([k, d]) => [h('dt', {}, h('kbd', {}, k)), h('dd', {}, d)])),
    h('p', { class: 'muted' }, 'On macOS use Cmd in place of Ctrl. Ports can also be connected by activating one, then another.'));
}
