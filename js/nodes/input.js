import { node, port, num, text, area, bool } from './define.js';
export default {
  numberInput: node('Number Input', 'A constant number', [], [port('value', 'number')], [num('value', 'Value', 0)]),
  textInput: node('Text Input', 'A constant string', [], [port('value', 'string')], [area('value', 'Text', 'Hello')]),
  booleanInput: node('Boolean Input', 'True or false', [], [port('value', 'boolean')], [bool('value', 'Value', true)]),
  sliderInput: node('Slider Input', 'A number picked on a slider', [], [port('value', 'number')],
    [num('value', 'Value', 50, { slider: true }), num('min', 'Minimum', 0), num('max', 'Maximum', 100), num('step', 'Step', 1)]),
  arrayInput: node('Array Input', 'A JSON array', [], [port('value', 'array')], [area('value', 'JSON array', '[5, 2, 8, 1]')]),
  randomNumber: node('Random Number', 'A new number every run', [], [port('value', 'number')],
    [num('min', 'Minimum', 1), num('max', 'Maximum', 100), bool('integer', 'Whole numbers', true)]),
  timer: node('Timer', 'Counts ticks in real time; cancellable', [], [port('ticks', 'number'), port('seconds', 'number'), port('done', 'boolean')],
    [num('ticks', 'Ticks', 3, { min: 1, max: 600 }), num('interval', 'Interval (ms)', 500, { min: 10, max: 10000 })]),
  dateTime: node('Date and Time', 'Current local date and time', [], [port('iso', 'string'), port('local', 'string'), port('hour', 'number'), port('weekday', 'string')]),
};
