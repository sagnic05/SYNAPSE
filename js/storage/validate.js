// Strict validation for imported and stored workflow JSON. Data only, never code.
import { Graph } from '../graph/graph.js';
import { REGISTRY } from '../nodes/registry.js';
import { MAX_NODES } from '../config.js';

const fail = (message) => { throw new Error(`Invalid workflow: ${message}`); };
const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const isStr = (v, max = 100) => typeof v === 'string' && v.length > 0 && v.length <= max;
const coord = (v) => Number.isFinite(v) && Math.abs(v) < 1e6;

export function validateProject(raw) {
  if (!isObj(raw) || raw.app !== 'SYNAPSE' || raw.version !== 1) fail('not a SYNAPSE version 1 file');
  if (!Array.isArray(raw.nodes) || !Array.isArray(raw.connections)) fail('nodes and connections must be arrays');
  if (raw.nodes.length > MAX_NODES || raw.connections.length > MAX_NODES * 6) fail('workflow is too large');
  const ids = new Set();
  const nodes = raw.nodes.map((n) => {
    if (!isObj(n) || !isStr(n.id, 64) || !/^[\w-]+$/.test(n.id) || ids.has(n.id)) fail('bad or duplicate node id');
    ids.add(n.id);
    const def = REGISTRY.get(n.type) || fail(`unknown node type "${String(n.type).slice(0, 40)}"`);
    if (!coord(n.x) || !coord(n.y)) fail('bad node position');
    const config = {};
    for (const f of def.fields) {
      const v = n.config?.[f.key];
      if (v === undefined) continue;
      const ok = f.kind === 'checkbox' ? typeof v === 'boolean'
        : f.kind === 'number' ? Number.isFinite(v) || v === ''
        : f.kind === 'select' ? f.options.includes(v)
        : typeof v === 'string' && v.length <= 100000;
      if (!ok) fail(`bad value for "${f.label}"`);
      config[f.key] = v;
    }
    return { id: n.id, type: n.type, x: n.x, y: n.y, title: isStr(n.title, 60) ? n.title : def.title, config };
  });
  const connIds = new Set(), targets = new Set();
  const connections = raw.connections.map((c) => {
    if (!isObj(c) || !isStr(c.id, 64) || connIds.has(c.id)) fail('bad or duplicate connection id');
    connIds.add(c.id);
    const target = `${c.to}/${c.toPort}`;
    if (targets.has(target)) fail('an input has two connections');
    targets.add(target);
    return { id: c.id, from: c.from, fromPort: c.fromPort, to: c.to, toPort: c.toPort };
  });
  try { Graph.fromJSON({ nodes, connections }); } catch (e) { fail(e.message); }
  const v = raw.viewport;
  return {
    app: 'SYNAPSE', version: 1,
    name: isStr(raw.name, 60) ? raw.name : 'Untitled workflow',
    nodes, connections,
    viewport: isObj(v) && coord(v.x) && coord(v.y) && v.zoom >= 0.2 && v.zoom <= 2.5 ? { x: v.x, y: v.y, zoom: v.zoom } : null,
  };
}
