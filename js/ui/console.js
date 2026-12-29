// Bottom panel: console, errors, timeline and data inspector.
import { h, $ } from './dom.js';
import { preview, typeOf } from '../execution/values.js';
import { getDef } from '../nodes/registry.js';

export function mountConsole(app) {
  const body = $('#console-body');
  let tab = 'console', logs = [], timeline = [], queued = false;

  const render = () => {
    queued = false;
    for (const b of document.querySelectorAll('[data-tab]')) b.setAttribute('aria-selected', String(b.dataset.tab === tab));
    const errors = logs.filter((l) => l.level === 'error');
    $('#error-count').textContent = errors.length ? String(errors.length) : '';
    let content;
    if (tab === 'timeline') {
      const max = Math.max(1, ...timeline.map((t) => t.ms));
      content = timeline.map((t) => h('button', { type: 'button', class: `time-row is-${t.status}`, onclick: () => app.focusNode(t.id) },
        h('b', {}, String(t.position)), h('span', {}, t.title), h('i', { style: `width:${Math.max(2, (t.ms / max) * 100)}%` }), h('em', {}, t.status === 'error' ? 'error' : `${t.ms.toFixed(2)} ms`)));
    } else if (tab === 'data') {
      const rows = [...app.graph.nodes.values()].flatMap((n) => Object.entries(n.runtime.outputs).filter(([k]) => k !== 'on').map(([k, v]) =>
        h('tr', {}, h('td', {}, h('button', { type: 'button', class: 'linklike', onclick: () => app.focusNode(n.id) }, n.title)),
          h('td', {}, getDef(n.type).outputs.find((p) => p.id === k)?.label || k), h('td', {}, typeOf(v)), h('td', {}, preview(v, 120)))));
      content = rows.length ? [h('table', {}, h('thead', {}, h('tr', {}, ['Node', 'Port', 'Type', 'Value'].map((c) => h('th', {}, c)))), h('tbody', {}, rows))] : [];
    } else content = (tab === 'errors' ? errors : logs).map((l) => h('div', { class: `log ${l.level}` }, h('time', {}, l.time), h('span', {}, l.message)));
    body.replaceChildren(...(content.length ? content : [h('p', { class: 'muted' }, { console: 'Run a workflow to see runtime logs.', errors: 'No errors.', timeline: 'Execution order appears here.', data: 'No runtime values yet.' }[tab])]));
    if (tab === 'console') body.scrollTop = body.scrollHeight;
  };
  const schedule = () => { if (!queued) { queued = true; requestAnimationFrame(render); } };

  for (const b of document.querySelectorAll('[data-tab]')) b.addEventListener('click', () => { tab = b.dataset.tab; app.showPanel('bottom'); render(); });
  $('#console-clear').addEventListener('click', () => { logs = []; timeline = []; render(); });
  render();
  return {
    log(message, level = 'info') { logs.push({ message, level, time: new Date().toLocaleTimeString([], { hour12: false }) }); if (logs.length > 500) logs.shift(); schedule(); },
    startRun() { timeline = []; schedule(); },
    step(node, position) { timeline.push({ id: node.id, title: node.title, position, ms: node.runtime.duration || 0, status: node.runtime.status }); schedule(); },
    refresh: schedule,
  };
}
