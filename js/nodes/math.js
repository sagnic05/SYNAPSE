import { node, port, num } from './define.js';
const n = (id, label = id) => port(id, 'number', label);
const out = [n('result')];
const binary = (title, description) => node(title, description, [n('a', 'A'), n('b', 'B')], out);
export default {
  add: binary('Addition', 'A + B'), subtract: binary('Subtraction', 'A − B'),
  multiply: binary('Multiplication', 'A × B'), divide: binary('Division', 'A ÷ B'),
  modulo: binary('Modulo', 'Remainder of A ÷ B'), power: binary('Power', 'A to the power B'),
  sqrt: node('Square Root', '√A', [n('a', 'A')], out),
  min: binary('Minimum', 'Smaller of A and B'), max: binary('Maximum', 'Larger of A and B'),
  round: node('Round', 'Round to N decimals', [n('a', 'A')], out, [num('decimals', 'Decimals', 0, { min: 0, max: 10 })]),
  clamp: node('Clamp', 'Keep A within a range', [n('a', 'A')], out, [num('min', 'Minimum', 0), num('max', 'Maximum', 100)]),
};
