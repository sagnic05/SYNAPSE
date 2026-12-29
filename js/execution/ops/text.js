import { asText } from '../values.js';
const LIMIT = 200000;
const bounded = (s) => { if (s.length > LIMIT) throw new Error('Text result is too large'); return { result: s }; };
export default {
  concat: ({ a, b }, c) => bounded(asText(a) + c.separator + asText(b)),
  upper: ({ text }) => ({ result: text.toUpperCase() }),
  lower: ({ text }) => ({ result: text.toLowerCase() }),
  textLength: ({ text }) => ({ result: [...text].length }),
  split: ({ text }, c) => ({ result: c.delimiter === '' ? [...text] : text.split(c.delimiter) }),
  replace: ({ text }, c) => (c.find === '' ? { result: text } : bounded(text.split(c.find).join(c.replacement))),
  template: (i, c) => bounded(String(c.template).replace(/\{([abc])\}/g, (m, k) => (i[k] === undefined ? m : asText(i[k])))),
};
