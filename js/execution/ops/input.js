const toNum = (v, label) => {
  const n = Number(v);
  if (v === '' || !Number.isFinite(n)) throw new Error(`${label} must be a number`);
  return n;
};
export default {
  numberInput: (i, c) => ({ value: toNum(c.value, 'Value') }),
  textInput: (i, c) => ({ value: String(c.value) }),
  booleanInput: (i, c) => ({ value: c.value === true }),
  sliderInput: (i, c) => ({ value: Math.min(toNum(c.max, 'Maximum'), Math.max(toNum(c.min, 'Minimum'), toNum(c.value, 'Value'))) }),
  arrayInput: (i, c) => {
    let value;
    try { value = JSON.parse(c.value); } catch { throw new Error('Array is not valid JSON'); }
    if (!Array.isArray(value)) throw new Error('Value must be a JSON array');
    return { value };
  },
  randomNumber: (i, c, ctx) => {
    let lo = toNum(c.min, 'Minimum'), hi = toNum(c.max, 'Maximum');
    if (lo > hi) throw new Error('Minimum is greater than maximum');
    if (!c.integer) return { value: lo + ctx.random() * (hi - lo) };
    lo = Math.ceil(lo); hi = Math.floor(hi);
    if (lo > hi) throw new Error('No whole number in range');
    return { value: lo + Math.floor(ctx.random() * (hi - lo + 1)) };
  },
  timer: async (i, c, ctx) => {
    const ticks = Math.min(600, Math.max(1, Math.round(toNum(c.ticks, 'Ticks'))));
    const interval = Math.min(10000, Math.max(10, toNum(c.interval, 'Interval')));
    for (let t = 1; t <= ticks; t++) {
      await ctx.sleep(interval);
      ctx.progress(`tick ${t}/${ticks}`);
    }
    return { ticks, seconds: (ticks * interval) / 1000, done: true };
  },
  dateTime: (i, c, ctx) => {
    const d = ctx.now();
    return { iso: d.toISOString(), local: d.toLocaleString(), hour: d.getHours(), weekday: d.toLocaleDateString('en', { weekday: 'long' }) };
  },
};
