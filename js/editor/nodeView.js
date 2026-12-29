import { h } from '../ui/dom.js';
import { portsOf, getDef } from '../nodes/registry.js';
import { CATEGORIES, TYPE_COLORS } from '../config.js';
import { NODE_W, nodeHeight } from '../connections/geometry.js';
import { preview } from '../execution/values.js';
import { chartMarkup } from '../ui/chart.js';

export function summary(node) {
  const rt = node.runtime, def = getDef(node.type);
  if (rt.status === 'error' || rt.error) return rt.error;
  if (rt.status === 'completed') {
    if ('shown' in rt.outputs) return preview(rt.outputs.shown, 40);
    return preview(rt.outputs[def.outputs[0]?.id], 40);
  }
  if (def.category === 'input' && 'value' in node.config) return preview(node.config.value, 40);
  return def.description;
}

export function renderNode(el, node, selected, wired) {
  const def = portsOf(node), rt = node.runtime;
  el.className = `node cat-${def.category} is-${rt.status}${selected ? ' selected' : ''}`;
  el.style.cssText = `left:${node.x}px;top:${node.y}px;width:${NODE_W}px;height:${nodeHeight(node)}px;--accent:${CATEGORIES[def.category].color}`;
  el.dataset.node = node.id;
  el.setAttribute('aria-label', `${node.title}, ${def.title} node, ${rt.status}`);

  const port = (p, dir) => h('div', { class: `port-row ${dir}` },
    h('button', {
      type: 'button', class: `port${wired.has(`${dir}:${p.id}`) ? ' wired' : ''}${p.optional ? ' optional' : ''}`,
      'data-port': p.id, 'data-dir': dir, style: `--type:${TYPE_COLORS[p.type]}`,
      'aria-label': `${dir === 'in' ? 'Input' : 'Output'} ${p.label}, ${p.type}, of ${node.title}`,
    }),
    h('span', { class: 'port-name' }, p.label), h('small', { style: `color:${TYPE_COLORS[p.type]}` }, p.type));

  let foot;
  if (node.type === 'chartOutput') {
    foot = h('div', { class: 'node-chart' });
    foot.innerHTML = `<svg viewBox="0 0 200 84" preserveAspectRatio="none">${chartMarkup(rt.outputs.shown || [], node.config.style, 200, 84)}</svg>`;
  } else {
    foot = h('div', { class: `node-value${node.type === 'statusIndicator' && rt.outputs.on ? ' lamp-on' : ''}` },
      node.type === 'statusIndicator' && rt.status === 'completed' ? h('i', { class: 'lamp' }) : null, h('span', {}, summary(node)));
  }
  el.replaceChildren(
    h('header', {}, h('i', { class: 'dot' }), h('strong', {}, node.title),
      h('em', {}, rt.duration === null ? (rt.status === 'idle' ? '' : rt.status) : `${rt.duration < 10 ? rt.duration.toFixed(2) : Math.round(rt.duration)} ms`)),
    h('div', { class: 'ports' }, h('div', {}, def.inputs.map((p) => port(p, 'in'))), h('div', {}, def.outputs.map((p) => port(p, 'out')))),
    foot);
}
