import { node, port, opt, text, bool } from './define.js';
const b = (id, label = id) => port(id, 'boolean', label);
const out = [b('result')];
const gate = (title, d) => node(title, d, [b('a', 'A'), b('b', 'B')], out);
const compare = (title, d) => node(title, d, [port('a', 'number', 'A'), port('b', 'number', 'B')], out, [bool('orEqual', 'Include equal', false)]);
export default {
  and: gate('AND', 'True when both are true'), or: gate('OR', 'True when either is true'),
  not: node('NOT', 'Inverts a boolean', [b('a', 'A')], out), xor: gate('XOR', 'True when exactly one is true'),
  greater: compare('Greater Than', 'A > B'), less: compare('Less Than', 'A < B'),
  equal: node('Equal', 'Deep equality of A and B', [port('a', 'any', 'A'), port('b', 'any', 'B')], out),
  if: node('Conditional IF', 'Picks a value by condition', [b('condition'), port('then'), port('else')], [port('result')]),
  switch: node('Switch', 'Matches a value against three cases',
    [port('value'), port('case1', 'any', 'case 1'), port('case2', 'any', 'case 2'), port('case3', 'any', 'case 3'), opt('fallback')], [port('result')],
    [text('match1', 'Case 1 matches', '1'), text('match2', 'Case 2 matches', '2'), text('match3', 'Case 3 matches', '3')]),
  toBoolean: node('Boolean Converter', 'Any value to true/false', [port('value')], out),
};
