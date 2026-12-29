import { h, $ } from './dom.js';
import { REGISTRY } from '../nodes/registry.js';
import { CATEGORIES } from '../config.js';
import { TEMPLATES } from '../templates/templates.js';

export function mountLibrary(app) {
  const list = $('#library-list'), search = $('#library-search');
  const collapsed = new Set();
  let tab = 'nodes';

  const item = (def) => {
    const fav = app.settings.favourites.includes(def.type);
    return h('li', { class: 'lib-item', style: `--accent:${CATEGORIES[def.category].color}` },
      h('button', {
        type: 'button', class: 'lib-add', draggable: 'true', 'data-tip': def.description,
        onclick: () => { app.addNode(def.type); if (app.isMobile()) app.closeDrawers(); },
        ondragstart: (e) => e.dataTransfer.setData('text/synapse-node', def.type),
      }, def.title),
      h('button', {
        type: 'button', class: `star${fav ? ' on' : ''}`, 'aria-pressed': String(fav), 'aria-label': `Favourite ${def.title}`,
        onclick: () => app.toggleFavourite(def.type),
      }, fav ? '★' : '☆'));
  };
  const group = (key, label, defs) => {
    const d = h('details', { open: !collapsed.has(key) || !!search.value },
      h('summary', {}, label, h('small', {}, String(defs.length))), h('ul', {}, defs.map(item)));
    d.addEventListener('toggle', () => (d.open ? collapsed.delete(key) : collapsed.add(key)));
    return d;
  };

  const render = () => {
    for (const b of document.querySelectorAll('[data-libtab]')) b.setAttribute('aria-selected', String(b.dataset.libtab === tab));
    const q = search.value.trim().toLowerCase();
    if (tab === 'templates') {
      list.replaceChildren(...TEMPLATES.filter((t) => `${t.name} ${t.explanation}`.toLowerCase().includes(q)).map((t) =>
        h('button', { type: 'button', class: 'tpl-row', onclick: () => app.openTemplate(t.id) }, h('strong', {}, t.name), h('span', {}, t.explanation))));
      return;
    }
    const match = [...REGISTRY.values()].filter((d) => `${d.title} ${d.category} ${d.description}`.toLowerCase().includes(q));
    const favs = match.filter((d) => app.settings.favourites.includes(d.type));
    list.replaceChildren(
      ...(favs.length ? [group('fav', 'Favourites', favs)] : []),
      ...Object.entries(CATEGORIES).map(([key, c]) => [key, c, match.filter((d) => d.category === key)])
        .filter(([, , defs]) => defs.length).map(([key, c, defs]) => group(key, c.label, defs)),
      ...(match.length ? [] : [h('p', { class: 'muted' }, 'No nodes match your search.')]));
  };
  search.addEventListener('input', render);
  for (const b of document.querySelectorAll('[data-libtab]')) b.addEventListener('click', () => { tab = b.dataset.libtab; render(); });
  render();
  return render;
}
