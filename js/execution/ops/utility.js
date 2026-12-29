export default {
  delay: async ({ value }, c, ctx) => {
    await ctx.sleep(Math.min(60000, Math.max(0, Number(c.ms) || 0)));
    return { result: value };
  },
  counter: (i, c, ctx) => {
    const step = i.add ?? (Number(c.step) || 0);
    let count = ctx.memory.count ?? (Number(c.start) || 0);
    if (i.reset) count = Number(c.start) || 0;
    else if (i.trigger !== false) count += step;
    ctx.memory.count = count;
    return { count };
  },
  toggle: ({ trigger }, c, ctx) => {
    let state = ctx.memory.state ?? c.initial === true;
    if (trigger !== false) state = !state;
    ctx.memory.state = state;
    return { state };
  },
  merge: ({ a, b, c }) => ({ result: [a, b, c].filter((v) => v !== undefined) }),
  relay: ({ value }) => ({ result: value }),
};
