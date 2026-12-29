import { h } from './dom.js';
import { modal } from './dialogs.js';
import { REGISTRY } from '../nodes/registry.js';
import { TEMPLATES } from '../templates/templates.js';

export function openPalette(app) {
  const commands = [
    ['Run workflow', () => app.run()], ['Step execution', () => app.step()], ['Stop execution', () => app.executor.stop()],
    ['Save workflow', () => app.save(true)], ['Open project', () => app.showProjects()], ['New workflow', () => app.newProject()],
    ['Duplicate workflow', () => app.duplicateProject()], ['Fit workspace', () => app.fit()], ['Auto-layout graph', () => app.layout()],
    ['Toggle node library', () => app.togglePanel('left')], ['Toggle properties', () => app.togglePanel('right')], ['Toggle console', () => app.togglePanel('bottom')],
    ['Open settings', () => app.showSettings()], ['Template gallery', () => app.showTemplates()], ['Keyboard shortcuts', () => app.showShortcuts()], ['Replay intro', () => app.intro()],
  ].map(([label, run]) => ({ label, run, kind: 'Command' }));
  const all = [...commands,
    ...[...REGISTRY.values()].map((d) => ({ label: `Insert ${d.title}`, kind: 'Node', run: () => app.addNode(d.type) })),
    ...TEMPLATES.map((t) => ({ label: `Template: ${t.name}`, kind: 'Template', run: () => app.openTemplate(t.id) }))];

  let shown = all, active = 0;
  const input = h('input', { type: 'text', class: 'palette-input', placeholder: 'Search commands, nodes and templates', role: 'combobox', 'aria-expanded': 'true', 'aria-controls': 'palette-list', 'aria-label': 'Command search', autocomplete: 'off' });
  const list = h('ul', { id: 'palette-list', role: 'listbox' });
  const { dialog, close } = modal('Command palette', input, list);
  const choose = (item) => { if (!item) return; close(); item.run(); };
  const render = () => {
    list.replaceChildren(...shown.map((item, i) => h('li', { id: `pal-${i}`, role: 'option', 'aria-selected': String(i === active), onclick: () => choose(item) }, item.label, h('small', {}, item.kind))));
    input.setAttribute('aria-activedescendant', shown.length ? `pal-${active}` : '');
    list.children[active]?.scrollIntoView({ block: 'nearest' });
  };
  input.addEventListener('input', () => {
    const words = input.value.toLowerCase().split(/\s+/);
    shown = all.filter((i) => words.every((w) => `${i.label} ${i.kind}`.toLowerCase().includes(w)));
    active = 0; render();
  });
  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (shown.length) active = (active + (e.key === 'ArrowDown' ? 1 : shown.length - 1)) % shown.length; render(); }
    else if (e.key === 'Enter') { e.preventDefault(); choose(shown[active]); }
  });
  dialog.classList.add('palette');
  render();
  input.focus();
}
