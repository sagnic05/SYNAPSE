import { esc } from '../ui/dom.js';
import { bounds, bezier, portPoint, NODE_W, HEAD, PAD, ROW, rowsOf, nodeHeight, CHART_H } from '../connections/geometry.js';
import { portsOf } from '../nodes/registry.js';
import { CATEGORIES, TYPE_COLORS } from '../config.js';
import { summary } from '../editor/nodeView.js';
import { chartMarkup } from '../ui/chart.js';

export function download(filename, content, type) {
  const url = URL.createObjectURL(content instanceof Blob ? content : new Blob([content], { type }));
  const a = document.createElement('a');
  a.href = url; a.download = filename; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
export const fileName = (name, ext) => `${name.replace(/[^\p{L}\p{N} _-]/gu, '').trim() || 'workflow'}.${ext}`;

export function graphSVG(graph, { mini = false } = {}) {
  const nodes = [...graph.nodes.values()], b = bounds(nodes), m = 40;
  const w = Math.ceil(b.w + m * 2), h = Math.ceil(b.h + m * 2);
  let out = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${b.x - m} ${b.y - m} ${w} ${h}" ${mini ? 'aria-hidden="true"' : `width="${w}" height="${h}"`} font-family="system-ui,sans-serif">`;
  if (!mini) out += `<rect x="${b.x - m}" y="${b.y - m}" width="${w}" height="${h}" fill="#0b0f11"/>`;
  for (const c of graph.connections.values()) {
    const a = graph.nodes.get(c.from), z = graph.nodes.get(c.to);
    const type = portsOf(a).outputs.find((p) => p.id === c.fromPort).type;
    out += `<path d="${bezier(portPoint(a, c.fromPort, 'out'), portPoint(z, c.toPort, 'in'))}" fill="none" stroke="${TYPE_COLORS[type]}" stroke-width="${mini ? 8 : 2}"/>`;
  }
  for (const n of nodes) {
    const def = portsOf(n), color = CATEGORIES[def.category].color, height = nodeHeight(n);
    out += `<rect x="${n.x}" y="${n.y}" width="${NODE_W}" height="${height}" rx="6" fill="#161d20" stroke="${mini ? color : '#2e3a3f'}" stroke-width="${mini ? 6 : 1}"/><rect x="${n.x}" y="${n.y}" width="${NODE_W}" height="${mini ? 30 : 3}" fill="${color}"/>`;
    if (mini) continue;
    out += `<text x="${n.x + 12}" y="${n.y + 22}" fill="#e8f3f0" font-size="12" font-weight="600">${esc(n.title.slice(0, 30))}</text>`;
    for (const [list, dir] of [[def.inputs, 'in'], [def.outputs, 'out']])
      for (const p of list) {
        const pt = portPoint(n, p.id, dir), right = dir === 'out';
        out += `<circle cx="${pt.x}" cy="${pt.y}" r="5" fill="${TYPE_COLORS[p.type]}"/><text x="${pt.x + (right ? -12 : 12)}" y="${pt.y + 4}" text-anchor="${right ? 'end' : 'start'}" fill="#a9b8bc" font-size="11">${esc(p.label)}</text>`;
      }
    const fy = n.y + HEAD + PAD * 2 + rowsOf(n) * ROW;
    if (n.type === 'chartOutput') out += `<svg x="${n.x + 10}" y="${fy}" width="${NODE_W - 20}" height="${CHART_H - 12}" viewBox="0 0 200 84" preserveAspectRatio="none">${chartMarkup(n.runtime.outputs.shown || [], n.config.style, 200, 84)}</svg>`;
    else out += `<text x="${n.x + 12}" y="${fy + 18}" fill="#99f6c8" font-size="11" font-family="monospace">${esc(String(summary(n)).replace(/\s+/g, ' ').slice(0, 30))}</text>`;
  }
  return out + '</svg>';
}

export function exportPNG(graph, filename) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(new Blob([graphSVG(graph)], { type: 'image/svg+xml' }));
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(2, 8000 / img.width, 8000 / img.height, Math.sqrt(16e6 / (img.width * img.height)));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(img.width * scale); canvas.height = Math.round(img.height * scale);
      canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      canvas.toBlob((blob) => { if (!blob) return reject(new Error('PNG export failed')); download(filename, blob); resolve(); }, 'image/png');
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('PNG export failed')); };
    img.src = url;
  });
}
