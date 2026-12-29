// Directed-graph executor with pause, resume, step and cancellation. No DOM access.
import { getDef, freshRuntime } from '../nodes/registry.js';
import { assertType } from '../execution/values.js';

const abortError = () => Object.assign(new Error('Execution stopped'), { name: 'AbortError' });

export class Executor {
  constructor(hooks = {}) {
    this.hooks = hooks;
    this.memory = new Map(); // Counter/Toggle state across runs
    this.state = 'idle';
    this.pace = 0;
    this.session = null;
  }

  emit(name, ...args) { this.hooks[name]?.(...args); }
  setState(state) { this.state = state; this.emit('state', state); }
  get active() { return this.session !== null; }
  resetMemory(id) { if (id) this.memory.delete(id); else this.memory.clear(); }

  reset(graph) {
    this.stop();
    for (const node of graph.nodes.values()) {
      const rt = node.runtime;
      if (rt.status === 'idle' && !rt.error) continue; // already pristine: no re-render needed
      node.runtime = freshRuntime();
      this.emit('node', node);
    }
    this.setState('idle');
  }

  async run(graph, { stepMode = false } = {}) {
    if (this.active) return;
    let order;
    try { order = graph.topoSort(); } catch (e) { this.emit('log', e.message, 'error'); return; }
    if (!order.length) { this.emit('log', 'Nothing to run: add a node first', 'warn'); return; }

    const session = { abort: new AbortController(), paused: false, budget: stepMode ? 1 : Infinity, wake: new Set() };
    this.session = session;
    for (const id of order) {
      const node = graph.nodes.get(id);
      node.runtime = { ...freshRuntime(), status: 'waiting' };
      this.emit('node', node);
    }
    this.setState('running');
    this.emit('start', order);
    const started = performance.now();
    const failed = new Set();
    let errors = 0, done = 0;

    try {
      for (let index = 0; index < order.length; index++) {
        const node = graph.nodes.get(order[index]);
        if (session.budget <= 0) { session.paused = true; this.setState('paused'); }
        await this.gate(session);
        session.budget--;

        const incoming = [...graph.connections.values()].filter((c) => c.to === node.id);
        if (incoming.some((c) => failed.has(c.from))) {
          failed.add(node.id);
          node.runtime.error = 'Not run: an upstream node failed';
          this.emit('node', node);
          this.emit('log', `${node.title} skipped (upstream error)`, 'warn');
          continue;
        }
        const ok = await this.runNode(graph, node, incoming, session, index + 1);
        if (ok) done++; else { errors++; failed.add(node.id); }
      }
      const ms = performance.now() - started;
      this.session = null;
      this.setState('idle');
      this.emit('end', { done, errors, skipped: failed.size - errors, ms });
    } catch (e) {
      if (e.name !== 'AbortError') throw e;
    }
  }

  async runNode(graph, node, incoming, session, position) {
    const def = getDef(node.type);
    const rt = node.runtime;
    try {
      for (const port of def.inputs) {
        const conn = incoming.find((c) => c.toPort === port.id);
        if (!conn) {
          if (!port.optional) throw new Error(`Missing input "${port.label}"`);
          continue;
        }
        const value = structuredClone(graph.nodes.get(conn.from).runtime.outputs[conn.fromPort]);
        assertType(value, port.type, port.label);
        rt.inputs[port.id] = value;
      }
      rt.status = 'running';
      this.emit('node', node);
      for (const c of incoming) this.emit('signal', c);
      if (this.pace) await this.sleep(this.pace, session);

      if (!this.memory.has(node.id)) this.memory.set(node.id, {});
      const context = {
        memory: this.memory.get(node.id),
        random: Math.random,
        now: () => new Date(),
        sleep: (ms) => this.sleep(ms, session),
        progress: (message) => this.emit('log', `${node.title}: ${message}`),
        log: (message) => this.emit('log', message, 'output'),
      };
      const t0 = performance.now();
      rt.outputs = await def.execute(rt.inputs, node.config, context);
      if (session.abort.signal.aborted) throw abortError();
      rt.duration = performance.now() - t0;
      rt.status = 'completed';
      this.emit('node', node);
      this.emit('step', node, position);
      return true;
    } catch (e) {
      if (e.name === 'AbortError') { rt.status = 'idle'; this.emit('node', node); throw e; }
      rt.status = 'error';
      rt.error = e.message;
      this.emit('node', node);
      this.emit('log', `${node.title}: ${e.message}`, 'error');
      this.emit('step', node, position);
      return false;
    }
  }

  // Resolves once the session is not paused; rejects if stopped.
  async gate(session) {
    while (true) {
      if (session.abort.signal.aborted) throw abortError();
      if (!session.paused) return;
      await new Promise((resolve) => session.wake.add(resolve));
    }
  }

  // Cancellable sleep whose countdown freezes while paused.
  async sleep(ms, session) {
    let remaining = ms;
    while (true) {
      await this.gate(session);
      const t0 = performance.now();
      const interrupted = await new Promise((resolve) => {
        const finish = (value) => { clearTimeout(timer); session.wake.delete(wake); resolve(value); };
        const wake = () => finish(true);
        const timer = setTimeout(() => finish(false), remaining);
        session.wake.add(wake);
      });
      if (session.abort.signal.aborted) throw abortError();
      if (!interrupted) return;
      remaining = Math.max(0, remaining - (performance.now() - t0));
    }
  }

  wake(session) {
    const waiting = [...session.wake];
    session.wake.clear();
    waiting.forEach((fn) => fn());
  }

  pause() {
    const s = this.session;
    if (!s || s.paused) return;
    s.paused = true;
    this.wake(s);
    this.setState('paused');
  }

  resume() {
    const s = this.session;
    if (!s) return;
    s.paused = false;
    s.budget = Infinity;
    this.wake(s);
    this.setState('running');
  }

  step(graph) {
    const s = this.session;
    if (!s) return this.run(graph, { stepMode: true });
    s.budget = 1;
    s.paused = false;
    this.wake(s);
    this.setState('running');
  }

  stop() {
    const s = this.session;
    if (!s) return;
    this.session = null;
    s.abort.abort();
    this.wake(s);
    this.setState('stopped');
    this.emit('stopped');
  }
}
