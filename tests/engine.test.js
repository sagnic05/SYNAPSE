import test from 'node:test';
import assert from 'node:assert/strict';
import { Graph } from '../js/graph/graph.js';
import { autoLayout } from '../js/graph/layout.js';
import { Executor } from '../js/engine/engine.js';
import { REGISTRY } from '../js/nodes/registry.js';
import { TEMPLATES } from '../js/templates/templates.js';
import { validateProject } from '../js/storage/validate.js';

const run = async (g, ex = new Executor()) => { await ex.run(g); return g; };
const call = async (type, inputs = {}, config = {}, memory = {}) => {
  const def = REGISTRY.get(type);
  const base = Object.fromEntries(def.fields.map((f) => [f.key, f.value]));
  return def.execute(inputs, { ...base, ...config }, { memory, random: () => 0.5, now: () => new Date(0), sleep: async () => {}, progress() {}, log() {} });
};
const tick = (ms) => new Promise((r) => setTimeout(r, ms));

// [type, inputs, config, expected outputs]
const CASES = [
  ['numberInput', {}, { value: 4 }, { value: 4 }], ['textInput', {}, { value: 'x' }, { value: 'x' }],
  ['booleanInput', {}, { value: false }, { value: false }], ['sliderInput', {}, { value: 500 }, { value: 100 }],
  ['arrayInput', {}, { value: '[1,2]' }, { value: [1, 2] }], ['randomNumber', {}, { min: 1, max: 3 }, { value: 2 }],
  ['timer', {}, { ticks: 2, interval: 100 }, { ticks: 2, seconds: 0.2, done: true }],
  ['add', { a: 2, b: 3 }, {}, { result: 5 }], ['subtract', { a: 2, b: 3 }, {}, { result: -1 }],
  ['multiply', { a: 2, b: 3 }, {}, { result: 6 }], ['divide', { a: 9, b: 3 }, {}, { result: 3 }],
  ['modulo', { a: 9, b: 4 }, {}, { result: 1 }], ['power', { a: 2, b: 5 }, {}, { result: 32 }],
  ['sqrt', { a: 49 }, {}, { result: 7 }], ['min', { a: 2, b: 3 }, {}, { result: 2 }], ['max', { a: 2, b: 3 }, {}, { result: 3 }],
  ['round', { a: 1.005 }, { decimals: 2 }, { result: 1.01 }], ['clamp', { a: 120 }, {}, { result: 100 }],
  ['and', { a: true, b: false }, {}, { result: false }], ['or', { a: true, b: false }, {}, { result: true }],
  ['not', { a: true }, {}, { result: false }], ['xor', { a: true, b: true }, {}, { result: false }],
  ['greater', { a: 2, b: 2 }, { orEqual: true }, { result: true }], ['less', { a: 1, b: 2 }, {}, { result: true }],
  ['equal', { a: [1, { z: 2 }], b: [1, { z: 2 }] }, {}, { result: true }],
  ['if', { condition: false, then: 1, else: 2 }, {}, { result: 2 }],
  ['switch', { value: 2, case1: 'a', case2: 'b', case3: 'c' }, {}, { result: 'b' }],
  ['toBoolean', { value: 'false' }, {}, { result: false }],
  ['concat', { a: 'a', b: 1 }, { separator: '-' }, { result: 'a-1' }], ['upper', { text: 'ab' }, {}, { result: 'AB' }],
  ['lower', { text: 'AB' }, {}, { result: 'ab' }], ['textLength', { text: 'abc' }, {}, { result: 3 }],
  ['split', { text: 'a b' }, {}, { result: ['a', 'b'] }], ['replace', { text: 'aaa' }, { find: 'a', replacement: 'b' }, { result: 'bbb' }],
  ['template', { a: 1 }, { template: '{a} {b}' }, { result: '1 {b}' }],
  ['arrayLength', { array: [1, 2] }, {}, { result: 2 }], ['arraySum', { array: [1, 2] }, {}, { result: 3 }],
  ['arrayFilter', { array: [1, 2, 3, 4] }, { op: 'even' }, { result: [2, 4] }],
  ['arrayMap', { array: [1, 2] }, { op: 'square' }, { result: [1, 4] }],
  ['arraySort', { array: [10, 2, 3] }, {}, { result: [2, 3, 10] }],
  ['objectProperty', { object: { a: { b: 7 } } }, { path: 'a.b' }, { result: 7 }],
  ['jsonParse', { text: '{"a":1}' }, {}, { result: { a: 1 } }], ['jsonStringify', { value: { a: 1 } }, {}, { result: '{"a":1}' }],
  ['display', { value: 1 }, {}, { shown: 1 }], ['textOutput', { value: 't' }, {}, { shown: 't' }],
  ['numberOutput', { value: 2 }, { decimals: 1, unit: 'kg' }, { shown: '2.0 kg' }],
  ['statusIndicator', { value: true }, {}, { shown: 'ON', on: true }], ['chartOutput', { values: [1] }, {}, { shown: [1] }],
  ['consoleOutput', { value: 1 }, {}, { shown: 1 }], ['delay', { value: 5 }, {}, { result: 5 }],
  ['counter', {}, {}, { count: 1 }], ['toggle', {}, {}, { state: true }],
  ['merge', { a: 1, c: 3 }, {}, { result: [1, 3] }], ['relay', { value: 'v' }, {}, { result: 'v' }],
];
for (const [type, inputs, config, expected] of CASES)
  test(`node ${type}`, async () => assert.deepEqual(await call(type, inputs, config), expected));

test('every node type has a case', async () => {
  const covered = new Set([...CASES.map((c) => c[0]), 'dateTime']);
  assert.deepEqual([...REGISTRY.keys()].filter((t) => !covered.has(t)), []);
  assert.equal((await call('dateTime')).iso, '1970-01-01T00:00:00.000Z');
});

test('safe operation errors', async () => {
  await assert.rejects(async () => call('divide', { a: 1, b: 0 }), /zero/);
  await assert.rejects(async () => call('modulo', { a: 1, b: 0 }), /zero/);
  await assert.rejects(async () => call('sqrt', { a: -1 }), /negative/);
  await assert.rejects(async () => call('objectProperty', { object: {} }, { path: '__proto__' }), /not accessible/);
  await assert.rejects(async () => call('jsonParse', { text: '{' }), /valid JSON/);
});

test('connection validation', () => {
  const g = new Graph();
  const a = g.add('numberInput'), s = g.add('textInput'), x = g.add('add'), y = g.add('add');
  assert.throws(() => g.connect(s.id, 'value', x.id, 'a'), /mismatch/);
  assert.throws(() => g.connect(x.id, 'result', x.id, 'a'), /itself/);
  g.connect(a.id, 'value', x.id, 'a');
  assert.throws(() => g.connect(a.id, 'value', x.id, 'a'), /Already/);
  g.connect(x.id, 'result', y.id, 'a');
  assert.throws(() => g.connect(y.id, 'result', x.id, 'b'), /circular/);
  const b = g.add('numberInput');
  g.connect(b.id, 'value', x.id, 'a');
  assert.equal(g.connections.size, 2, 'reconnect replaces the old wire');
});

test('topological sort detects cycles', () => {
  const g = new Graph();
  const a = g.add('relay'), b = g.add('relay');
  g.connect(a.id, 'result', b.id, 'value');
  g.connections.set('bad', { id: 'bad', from: b.id, fromPort: 'result', to: a.id, toPort: 'value' });
  assert.throws(() => g.topoSort(), /Circular/);
});

test('missing input, runtime error and downstream skip', async () => {
  const g = new Graph();
  const x = g.add('add'), out = g.add('numberOutput');
  g.connect(x.id, 'result', out.id, 'value');
  await run(g);
  assert.match(x.runtime.error, /Missing input "A"/);
  assert.match(out.runtime.error, /upstream/);
});

test('any-typed wires are checked at runtime', async () => {
  const g = new Graph();
  const t = g.add('textInput'), r = g.add('relay'), q = g.add('sqrt');
  g.connect(t.id, 'value', r.id, 'value');
  g.connect(r.id, 'result', q.id, 'a');
  await run(g);
  assert.match(q.runtime.error, /expected number/);
});

test('counter keeps state across runs', async () => {
  const g = new Graph(), ex = new Executor();
  const c = g.add('counter');
  await run(g, ex); await run(g, ex);
  assert.equal(c.runtime.outputs.count, 2);
  ex.resetMemory(c.id); await run(g, ex);
  assert.equal(c.runtime.outputs.count, 1);
});

test('step runs one node at a time', async () => {
  const g = new Graph(), ex = new Executor();
  const a = g.add('numberInput'), r = g.add('relay', 300, 0), o = g.add('display', 600, 0);
  g.connect(a.id, 'value', r.id, 'value'); g.connect(r.id, 'result', o.id, 'value');
  const done = () => [a, r, o].filter((n) => n.runtime.status === 'completed').length;
  const p = ex.step(g); await tick(10);
  assert.equal(done(), 1); assert.equal(ex.state, 'paused');
  ex.step(g); await tick(10); assert.equal(done(), 2);
  ex.step(g); await p; assert.equal(done(), 3); assert.equal(ex.state, 'idle');
});

test('pause freezes a delay, resume finishes it', async () => {
  const g = new Graph(), ex = new Executor();
  const a = g.add('numberInput'), d = g.add('delay', 0, 0, { config: { ms: 60 } });
  g.connect(a.id, 'value', d.id, 'value');
  const p = ex.run(g); await tick(10);
  ex.pause(); await tick(100);
  assert.equal(d.runtime.status, 'running');
  ex.resume(); await p;
  assert.equal(d.runtime.status, 'completed');
});

test('stop cancels asynchronous nodes', async () => {
  const g = new Graph(), ex = new Executor();
  const t = g.add('timer', 0, 0, { config: { ticks: 100, interval: 1000 } });
  const started = Date.now();
  const p = ex.run(g); await tick(20); ex.stop(); await p;
  assert.ok(Date.now() - started < 500);
  assert.equal(t.runtime.status, 'idle'); assert.equal(ex.state, 'stopped');
});

for (const tpl of TEMPLATES)
  test(`template ${tpl.name}`, async () => {
    const g = Graph.fromJSON(tpl.build());
    await run(g);
    for (const n of g.nodes.values()) assert.equal(n.runtime.status, 'completed', `${n.title}: ${n.runtime.error}`);
  });

test('template results', async () => {
  const shown = async (id, key) => (await run(Graph.fromJSON(TEMPLATES.find((t) => t.id === id).build()))).nodes.get(key).runtime.outputs.shown;
  assert.equal(await shown('calculator', 'out'), '16.00');
  assert.equal(await shown('temperature', 'fo'), '77.0 °F');
  assert.equal(await shown('grade', 'out'), 'B');
  assert.equal(await shown('bmi', 'cat'), 'Healthy range');
  assert.equal(await shown('expense', 'bal'), '200.00');
  assert.deepEqual(await shown('sorting', 'c'), [16, 28, 38, 54, 82]);
});

test('import validation and round trip', () => {
  const g = Graph.fromJSON(TEMPLATES[0].build());
  const good = { app: 'SYNAPSE', version: 1, name: 'x', ...g.toJSON(), viewport: { x: 1, y: 2, zoom: 1 } };
  assert.deepEqual(validateProject(JSON.parse(JSON.stringify(good))), good);
  assert.throws(() => validateProject({}), /Invalid/);
  assert.throws(() => validateProject({ ...good, nodes: [{ id: 'a', type: 'evil', x: 0, y: 0 }], connections: [] }), /unknown node/);
  assert.throws(() => validateProject({ ...good, connections: [{ id: 'z', from: 'no', fromPort: 'x', to: 'add', toPort: 'a' }] }), /Invalid/);
});

test('100+ node workflow and layout', async () => {
  const g = new Graph();
  let prev = g.add('numberInput', 0, 0, { config: { value: 1 } }), port = 'value';
  for (let i = 0; i < 150; i++) { const r = g.add('relay'); g.connect(prev.id, port, r.id, 'value'); prev = r; port = 'result'; }
  autoLayout(g);
  const t0 = performance.now();
  await run(g);
  assert.equal(prev.runtime.outputs.result, 1);
  assert.equal(prev.x, 150 * 280);
  assert.ok(performance.now() - t0 < 2000);
});
