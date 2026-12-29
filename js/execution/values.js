// Runtime type checks and safe formatting.
export function typeOf(v) {
  if (Array.isArray(v)) return 'array';
  if (v === null) return 'object';
  return typeof v;
}
export function assertType(value, type, label) {
  if (type === 'any') return;
  if (typeOf(value) !== type || (type === 'object' && value === null) || (type === 'number' && !Number.isFinite(value)))
    throw new Error(`Input "${label}" expected ${type}, received ${value === null ? 'null' : typeOf(value)}`);
}
export const asText = (v) => (typeof v === 'string' ? v : JSON.stringify(v) ?? String(v));
export function preview(v, max = 60) {
  if (v === undefined) return '—';
  const s = asText(v);
  return s.length > max ? s.slice(0, max - 1) + '…' : s;
}
export function finite(n) {
  if (!Number.isFinite(n)) throw new Error('Result is not a finite number');
  return n;
}
