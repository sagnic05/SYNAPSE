import { h, $ } from './dom.js';
import { getDef } from '../nodes/registry.js';
import { asText, preview } from '../execution/values.js';
import { chartMarkup } from './chart.js';
import { validateGraph } from '../graph/validation.js';

const show = (v) => (v === undefined ? '—' : typeof v === 'object' ? preview(JSON.stringify(v, null, 2), 2000) : preview(asText(v), 2000));
const valueRow = (label, type, v) => h('div', { class: 'value-row' }, h('span', {}, `${label} · ${type}`), h('pre', {}, show(v)));

function field(app, node, f) {
  const id = `cfg-${f.key}`;
  const set = (value, done) => app.setConfig(node, f.key, value, done);
  let control;
  if (f.kind === 'checkbox') control = h('input', { id, type: 'checkbox', checked: node.config[f.key], onchange: (e) => set(e.target.checked, true) });
  else if (f.kind === 'select') control = h('select', { id, value: node.config[f.key], onchange: (e) => set(e.target.value, true) }, f.options.map((o) => h('option', { value: o }, o)));
  else {
    const numeric = f.kind === 'number';
    const read = (e) => (numeric && e.target.value !== '' ? Number(e.target.value) : e.target.value);
    const attrs = { id, value: node.config[f.key], oninput: (e) => set(read(e), false), onchange: (e) => set(read(e), true) };
    if (f.slider) {
      const out = h('output', { for: id }, String(node.config[f.key]));
      const range = h('input', { ...attrs, type: 'range', min: node.config.min, max: node.config.max, step: node.config.step || 'any',
        oninput: (e) => { out.textContent = e.target.value; set(read(e), false); } });
      range.value = node.config[f.key];
      control = h('div', { class: 'slider-row' }, range, out);
    } else if (f.kind === 'textarea') control = h('textarea', { ...attrs, rows: 3 });
    else control = h('input', { ...attrs, type: numeric ? 'number' : 'text', step: numeric ? 'any' : undefined, min: f.min, max: f.max });
  }
  return h('div', { class: `field ${f.kind}` }, h('label', { for: id }, f.label), control);
}

export function renderInspector(app) {
  const root = $('#inspector'), graph = app.graph;
  const issues = validateGraph(graph);
  const conn = app.selectedConn && graph.connections.get(app.selectedConn);
  if (conn) {
    const a = graph.nodes.get(conn.from), b = graph.nodes.get(conn.to);
    const out = getDef(a.type).outputs.find((p) => p.id === conn.fromPort), inp = getDef(b.type).inputs.find((p) => p.id === conn.toPort);
    root.replaceChildren(h('h3', {}, 'Connection'), h('p', {}, `${a.title} (${out.label}) → ${b.title} (${inp.label})`),
      valueRow('Value', out.type, a.runtime.outputs[conn.fromPort]),
      h('button', { type: 'button', class: 'btn danger', onclick: () => app.deleteSelected() }, 'Delete connection'));
    return;
  }
  if (app.selection.size !== 1) {
    root.replaceChildren(
      h('h3', {}, app.selection.size ? `${app.selection.size} nodes selected` : 'Workflow'),
      h('p', { class: 'muted' }, app.selection.size ? 'Drag to move the group. Ctrl+C copies it, Ctrl+D duplicates it.' : `${graph.nodes.size} nodes, ${graph.connections.size} connections. Select a node or wire to inspect it.`),
      app.note ? h('p', { class: 'note' }, app.note) : '',
      h('h4', {}, 'Validation'),
      issues.length ? h('ul', { class: 'issues' }, issues.slice(0, 40).map((i) => h('li', {}, h('button', { type: 'button', onclick: () => app.focusNode(i.nodeId) }, `${i.title}: ${i.message}`))))
        : h('p', { class: 'ok' }, graph.nodes.size ? 'All required inputs are connected.' : 'Nothing to validate yet.'));
    return;
  }
  const node = graph.nodes.get([...app.selection][0]), def = getDef(node.type), rt = node.runtime;
  const mine = issues.filter((i) => i.nodeId === node.id);
  let chart = '';
  if (node.type === 'chartOutput' && rt.outputs.shown) {
    chart = h('div', { class: 'big-chart' });
    chart.innerHTML = `<svg viewBox="0 0 260 130">${chartMarkup(rt.outputs.shown, node.config.style, 260, 130)}</svg>`;
  }
  root.replaceChildren(
    h('h3', {}, def.title), h('p', { class: 'muted' }, def.description),
    h('div', { class: 'field' }, h('label', { for: 'node-title' }, 'Title'),
      h('input', { id: 'node-title', value: node.title, maxlength: 60, onchange: (e) => app.setTitle(node, e.target.value) })),
    ...def.fields.map((f) => field(app, node, f)),
    h('h4', {}, 'Status'),
    h('p', { class: `status-text is-${rt.status}` }, `${rt.status}${rt.duration === null ? '' : ` · ${rt.duration.toFixed(2)} ms`}`),
    ...(rt.error ? [h('p', { class: 'error-text', role: 'alert' }, rt.error)] : []),
    ...mine.map((i) => h('p', { class: 'warn-text' }, i.message)),
    chart,
    ...(def.inputs.length ? [h('h4', {}, 'Input values'), ...def.inputs.map((p) => valueRow(p.label, p.type, rt.inputs[p.id]))] : []),
    h('h4', {}, 'Output values'),
    ...(def.outputs.length ? def.outputs.map((p) => valueRow(p.label, p.type, rt.outputs[p.id])) : [valueRow('Result', 'display', rt.outputs.shown)]),
    h('div', { class: 'btn-row' },
      h('button', { type: 'button', class: 'btn', onclick: () => app.duplicate() }, 'Duplicate'),
      ['counter', 'toggle'].includes(node.type) ? h('button', { type: 'button', class: 'btn', onclick: () => { app.executor.resetMemory(node.id); app.toast('Stored state reset'); } }, 'Reset state') : '',
      h('button', { type: 'button', class: 'btn danger', onclick: () => app.deleteSelected() }, 'Delete')));
}
