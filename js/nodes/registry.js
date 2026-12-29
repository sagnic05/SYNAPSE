import input from './input.js';
import math from './math.js';
import logic from './logic.js';
import text from './text.js';
import data from './data.js';
import output from './output.js';
import utility from './utility.js';
import { OPS } from '../execution/ops/index.js';

export const REGISTRY = new Map();
for (const [category, defs] of Object.entries({ input, math, logic, text, data, output, utility }))
  for (const [type, def] of Object.entries(defs))
    REGISTRY.set(type, { ...def, type, category, execute: OPS[type] });

export function getDef(type) {
  const def = REGISTRY.get(type);
  if (!def) throw new Error(`Unknown node type "${type}"`);
  return def;
}
export const portsOf = (node) => getDef(node.type);
export const freshRuntime = () => ({ status: 'idle', inputs: {}, outputs: {}, error: '', duration: null });

export function createNode(type, id, x, y, extra = {}) {
  const def = getDef(type);
  const config = {};
  for (const f of def.fields) config[f.key] = extra.config && Object.hasOwn(extra.config, f.key) ? extra.config[f.key] : f.value;
  return { id, type, x, y, title: extra.title || def.title, config, runtime: freshRuntime() };
}
