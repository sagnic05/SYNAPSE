// Returns SVG markup for a numeric series (numbers only, so safe to inject).
export function chartMarkup(values, style, w, h, color = '#99f6c8') {
  const data = values.filter(Number.isFinite);
  if (!data.length) return `<text x="${w / 2}" y="${h / 2}" text-anchor="middle" fill="#7d8b90" font-size="11">no data</text>`;
  const hi = Math.max(0, ...data), lo = Math.min(0, ...data), span = hi - lo || 1;
  const y = (v) => (4 + ((hi - v) / span) * (h - 8)).toFixed(1);
  const step = w / data.length;
  const axis = `<line x1="0" x2="${w}" y1="${y(0)}" y2="${y(0)}" stroke="#3b484d"/>`;
  if (style === 'line') {
    const pts = data.map((v, i) => `${((i + 0.5) * step).toFixed(1)},${y(v)}`).join(' ');
    return `${axis}<polyline points="${pts}" fill="none" stroke="${color}" stroke-width="2"/>`;
  }
  return axis + data.map((v, i) => `<rect x="${(i * step + step * 0.15).toFixed(1)}" y="${Math.min(y(v), y(0))}" width="${(step * 0.7).toFixed(1)}" height="${Math.max(1, Math.abs(y(v) - y(0))).toFixed(1)}" fill="${color}"/>`).join('');
}
