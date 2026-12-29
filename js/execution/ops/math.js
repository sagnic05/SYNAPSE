import { finite } from '../values.js';
const nonZero = (b) => { if (b === 0) throw new Error('Division by zero'); };
const result = (v) => ({ result: finite(v) });
export default {
  add: ({ a, b }) => result(a + b),
  subtract: ({ a, b }) => result(a - b),
  multiply: ({ a, b }) => result(a * b),
  divide: ({ a, b }) => { nonZero(b); return result(a / b); },
  modulo: ({ a, b }) => { nonZero(b); return result(a % b); },
  power: ({ a, b }) => result(a ** b),
  sqrt: ({ a }) => { if (a < 0) throw new Error('Square root of a negative number'); return result(Math.sqrt(a)); },
  min: ({ a, b }) => result(Math.min(a, b)),
  max: ({ a, b }) => result(Math.max(a, b)),
  round: ({ a }, c) => {
    const f = 10 ** Math.min(10, Math.max(0, Math.trunc(Number(c.decimals) || 0)));
    return result(Math.round((a + Math.sign(a) * Number.EPSILON) * f) / f);
  },
  clamp: ({ a }, c) => {
    if (Number(c.min) > Number(c.max)) throw new Error('Minimum is greater than maximum');
    return result(Math.min(Number(c.max), Math.max(Number(c.min), a)));
  },
};
