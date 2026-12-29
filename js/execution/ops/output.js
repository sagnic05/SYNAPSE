import { asText } from '../values.js';
export default {
  display: ({ value }) => ({ shown: value }),
  textOutput: ({ value }) => ({ shown: value }),
  numberOutput: ({ value }, c) => ({ shown: `${value.toFixed(Math.min(10, Math.max(0, Number(c.decimals) || 0)))}${c.unit ? ' ' + c.unit : ''}` }),
  statusIndicator: ({ value }, c) => ({ shown: value ? c.onLabel : c.offLabel, on: value }),
  chartOutput: ({ values }) => {
    if (!values.every((v) => Number.isFinite(v))) throw new Error('Chart needs an array of numbers');
    if (values.length > 500) throw new Error('Chart is limited to 500 values');
    return { shown: values };
  },
  consoleOutput: ({ value }, c, ctx) => {
    ctx.log(`${c.label}: ${asText(value)}`);
    return { shown: value };
  },
};
