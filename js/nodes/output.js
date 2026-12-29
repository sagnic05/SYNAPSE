import { node, port, num, text, select } from './define.js';
export default {
  display: node('Display Value', 'Shows any value', [port('value')], []),
  textOutput: node('Text Output', 'Shows a string', [port('value', 'string')], []),
  numberOutput: node('Number Output', 'Formats a number', [port('value', 'number')], [],
    [num('decimals', 'Decimals', 2, { min: 0, max: 10 }), text('unit', 'Unit', '')]),
  statusIndicator: node('Status Indicator', 'Lamp driven by a boolean', [port('value', 'boolean')], [],
    [text('onLabel', 'Label when true', 'ON'), text('offLabel', 'Label when false', 'OFF')]),
  chartOutput: node('Chart Output', 'Charts a number array', [port('values', 'array')], [], [select('style', 'Style', ['bar', 'line'])]),
  consoleOutput: node('Console Output', 'Writes to the console panel', [port('value')], [], [text('label', 'Label', 'Log')]),
};
