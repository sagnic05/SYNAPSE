import { asText, finite } from '../values.js';
import { same } from './logic.js';
const numbers = (list) => {
  if (!list.every((v) => Number.isFinite(v))) throw new Error('Array must contain only numbers');
  return list;
};
const number = (v) => {
  const n = Number(v);
  if (v === '' || v === null || !Number.isFinite(n)) throw new Error(`"${asText(v)}" is not a number`);
  return n;
};
const loose = (s) => { try { return JSON.parse(s); } catch { return s; } };

function predicate(op, raw) {
  if (op === 'even' || op === 'odd') return (v) => Number.isInteger(v) && Math.abs(v % 2) === (op === 'odd' ? 1 : 0);
  if (op === 'not empty') return (v) => v !== null && v !== '';
  if (op === 'contains') return (v) => asText(v).includes(asText(raw));
  if (op === 'equals') return (v) => same(v, raw);
  if (op === 'not equals') return (v) => !same(v, raw);
  const n = number(raw);
  const tests = { 'greater than': (v) => v > n, 'less than': (v) => v < n, 'at least': (v) => v >= n, 'at most': (v) => v <= n };
  if (!Object.hasOwn(tests, op)) throw new Error('Unknown filter operation');
  return (v) => typeof v === 'number' && tests[op](v);
}
function mapper(op, operand) {
  const n = (f) => (v) => finite(f(number(v)));
  const maps = {
    double: n((v) => v * 2), square: n((v) => v * v), add: n((v) => v + number(operand)),
    multiply: n((v) => v * number(operand)), negate: n((v) => -v), absolute: n(Math.abs), round: n(Math.round),
    uppercase: (v) => asText(v).toUpperCase(), lowercase: (v) => asText(v).toLowerCase(),
    'to string': asText, length: (v) => (Array.isArray(v) ? v.length : [...asText(v)].length),
  };
  if (!Object.hasOwn(maps, op)) throw new Error('Unknown map operation');
  return maps[op];
}
export default {
  arrayLength: ({ array }) => ({ result: array.length }),
  arraySum: ({ array }) => ({ result: finite(numbers(array).reduce((a, b) => a + b, 0)) }),
  arrayFilter: (i, c) => ({ result: i.array.filter(predicate(c.op, i.operand !== undefined ? i.operand : loose(c.operand))) }),
  arrayMap: (i, c) => ({ result: i.array.map(mapper(c.op, i.operand ?? c.operand)) }),
  arraySort: ({ array }, c) => {
    const numeric = array.every((v) => typeof v === 'number');
    const sorted = [...array].sort((a, b) => (numeric ? a - b : asText(a).localeCompare(asText(b))));
    return { result: c.order === 'descending' ? sorted.reverse() : sorted };
  },
  objectProperty: ({ object }, c) => {
    let value = object;
    for (const key of String(c.path).split('.')) {
      if (['__proto__', 'prototype', 'constructor'].includes(key)) throw new Error('That property is not accessible');
      if (value === null || typeof value !== 'object' || !Object.hasOwn(value, key)) throw new Error(`Property "${c.path}" not found`);
      value = value[key];
    }
    return { result: value };
  },
  jsonParse: ({ text }) => {
    try { return { result: JSON.parse(text) }; } catch { throw new Error('Text is not valid JSON'); }
  },
  jsonStringify: ({ value }, c) => {
    if (value === undefined) throw new Error('Nothing to stringify');
    return { result: JSON.stringify(value, null, Math.min(8, Math.max(0, Number(c.indent) || 0))) };
  },
};
