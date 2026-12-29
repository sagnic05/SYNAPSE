import { node, port, opt, num, bool } from './define.js';
export default {
  delay: node('Delay', 'Waits, then passes the value on', [port('value')], [port('result')], [num('ms', 'Delay (ms)', 500, { min: 0, max: 60000 })]),
  counter: node('Counter', 'Keeps a total across runs', [opt('trigger', 'boolean'), opt('add', 'number'), opt('reset', 'boolean')],
    [port('count', 'number')], [num('start', 'Start at', 0), num('step', 'Step', 1)]),
  toggle: node('Toggle', 'Flips each time it is triggered', [opt('trigger', 'boolean')], [port('state', 'boolean')], [bool('initial', 'Initial state', false)]),
  merge: node('Merge', 'Collects connected inputs into an array', [opt('a', 'any', 'A'), opt('b', 'any', 'B'), opt('c', 'any', 'C')], [port('result', 'array')]),
  relay: node('Relay', 'Passes a value through', [port('value')], [port('result')]),
};
