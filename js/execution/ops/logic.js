import { asText } from '../values.js';
export function same(a, b) {
  if (a === b) return true;
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object' || Array.isArray(a) !== Array.isArray(b)) return false;
  const keys = Object.keys(a);
  return keys.length === Object.keys(b).length && keys.every((k) => Object.hasOwn(b, k) && same(a[k], b[k]));
}
export default {
  and: ({ a, b }) => ({ result: a && b }),
  or: ({ a, b }) => ({ result: a || b }),
  not: ({ a }) => ({ result: !a }),
  xor: ({ a, b }) => ({ result: a !== b }),
  greater: ({ a, b }, c) => ({ result: c.orEqual ? a >= b : a > b }),
  less: ({ a, b }, c) => ({ result: c.orEqual ? a <= b : a < b }),
  equal: ({ a, b }) => ({ result: same(a, b) }),
  if: (i) => ({ result: i.condition ? i.then : i.else }),
  switch: (i, c) => {
    const key = asText(i.value);
    for (const n of [1, 2, 3]) if (key === c[`match${n}`]) return { result: i[`case${n}`] };
    if (i.fallback === undefined) throw new Error(`No case matches "${key}" and no fallback is connected`);
    return { result: i.fallback };
  },
  toBoolean: ({ value }) => ({
    result: typeof value === 'string' ? !['', 'false', '0', 'no', 'off'].includes(value.trim().toLowerCase())
      : Array.isArray(value) ? value.length > 0 : Boolean(value),
  }),
};
