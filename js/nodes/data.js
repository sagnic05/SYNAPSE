import { node, port, opt, num, text, select } from './define.js';
const arr = (id = 'array') => port(id, 'array');
export const FILTER_OPS = ['greater than', 'less than', 'at least', 'at most', 'equals', 'not equals', 'even', 'odd', 'not empty', 'contains'];
export const MAP_OPS = ['double', 'square', 'add', 'multiply', 'negate', 'absolute', 'round', 'uppercase', 'lowercase', 'to string', 'length'];
export default {
  arrayLength: node('Array Length', 'Number of items', [arr()], [port('result', 'number')]),
  arraySum: node('Array Sum', 'Total of a number array', [arr()], [port('result', 'number')]),
  arrayFilter: node('Array Filter', 'Keeps matching items', [arr(), opt('operand')], [arr('result')],
    [select('op', 'Keep items that are', FILTER_OPS), text('operand', 'Compare with', '0')]),
  arrayMap: node('Array Map', 'Predefined operation on each item', [arr(), opt('operand', 'number')], [arr('result')],
    [select('op', 'Operation', MAP_OPS), num('operand', 'Operand', 2)]),
  arraySort: node('Array Sort', 'Sorts numbers or text', [arr()], [arr('result')], [select('order', 'Order', ['ascending', 'descending'])]),
  objectProperty: node('Object Property', 'Reads a dotted path', [port('object', 'object')], [port('result')], [text('path', 'Property path', 'name')]),
  jsonParse: node('JSON Parse', 'Text to data', [port('text', 'string')], [port('result')]),
  jsonStringify: node('JSON Stringify', 'Data to text', [port('value')], [port('result', 'string')], [num('indent', 'Indent', 0, { min: 0, max: 8 })]),
};
