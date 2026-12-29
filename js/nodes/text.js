import { node, port, opt, text, area } from './define.js';
const s = (id, label = id) => port(id, 'string', label);
const out = [s('result')];
export default {
  concat: node('Concatenate', 'Joins two values as text', [port('a', 'any', 'A'), port('b', 'any', 'B')], out, [text('separator', 'Separator', ' ')]),
  upper: node('Uppercase', 'UPPERCASE', [s('text')], out),
  lower: node('Lowercase', 'lowercase', [s('text')], out),
  textLength: node('Text Length', 'Number of characters', [s('text')], [port('result', 'number')]),
  split: node('Split', 'Text to array', [s('text')], [port('result', 'array')], [text('delimiter', 'Delimiter', ' ')]),
  replace: node('Replace', 'Replaces every match', [s('text')], out, [text('find', 'Find', ''), text('replacement', 'Replace with', '')]),
  template: node('Template String', 'Fills {a}, {b}, {c}', [opt('a'), opt('b'), opt('c')], out, [area('template', 'Template', 'Result: {a}')]),
};
