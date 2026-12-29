// Tiny DOM helpers. Text is always set as text, never parsed as HTML.
export const $ = (s, root = document) => root.querySelector(s);
export function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === false || v === undefined || v === null) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'class') el.className = v;
    else if (k === 'value') el.value = v;
    else if (k === 'checked') el.checked = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  if (attrs.value !== undefined && tag === 'select') queueMicrotask(() => { el.value = attrs.value; });
  el.append(...children.flat().filter((c) => c !== null && c !== undefined && c !== false));
  return el;
}
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const ICONS = {
  new: 'M6 3h8l4 4v14H6zM12 11v6M9 14h6', open: 'M3 6h6l2 2h10v11H3z', save: 'M5 4h11l3 3v13H5zM8 4v5h7M8 20v-6h8v6',
  undo: 'M9 7L4 12l5 5M4 12h10a6 6 0 016 6', redo: 'M15 7l5 5-5 5M20 12H10a6 6 0 00-6 6', run: 'M7 5l12 7-12 7z',
  pause: 'M8 5v14M16 5v14', step: 'M6 5l9 7-9 7zM18 5v14', stop: 'M6 6h12v12H6z', export: 'M12 15V3M7 8l5-5 5 5M4 15v6h16v-6',
  settings: 'M12 8a4 4 0 100 8 4 4 0 000-8zM12 2v4M12 18v4M2 12h4M18 12h4M5 5l3 3M16 16l3 3M19 5l-3 3M8 16l-3 3',
  left: 'M4 4h16v16H4zM9 4v16', right: 'M4 4h16v16H4zM15 4v16', bottom: 'M4 4h16v16H4zM4 15h16', search: 'M10 4a6 6 0 100 12 6 6 0 000-12zM15 15l5 5',
  help: 'M9 9a3 3 0 115 2c-1 1-2 1-2 3M12 18h.01', fit: 'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5', layout: 'M3 5h6v5H3zM15 3h6v5h-6zM15 16h6v5h-6zM9 8h3v10h3M12 8V6h3',
  plus: 'M12 5v14M5 12h14', minus: 'M5 12h14',
};
export function icon(name) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24'); svg.setAttribute('class', 'icon'); svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute('d', ICONS[name]);
  svg.append(path);
  return svg;
}
export const iconButton = (name, label, onclick, extra = {}) =>
  h('button', { type: 'button', class: 'tool', 'aria-label': label, 'data-tip': label, onclick, ...extra }, icon(name), h('span', { class: 'tool-label' }, label));
