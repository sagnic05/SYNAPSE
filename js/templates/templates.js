// Each template is compact data: nodes are [key, type, column, row, config, title]; wires are "from.port>to.port".
const t = (id, name, explanation, nodes, wires) => ({
  id, name, explanation,
  build() {
    return {
      nodes: nodes.map(([key, type, col, row, config = {}, title]) => ({ id: key, type, x: col * 280, y: row * 20, config: { ...config }, title })),
      connections: wires.split(' ').map((w, i) => {
        const [a, b] = w.split('>');
        const [from, fromPort] = a.split('.'), [to, toPort] = b.split('.');
        return { id: `w${i}`, from, fromPort, to, toPort };
      }),
    };
  },
});
const N = (value) => ({ value });

export const TEMPLATES = [
  t('calculator', 'Smart Calculator', 'Choose an operation (+, - or *) and two numbers. A Switch picks the matching result.',
    [['a', 'numberInput', 0, 0, N(12), 'First number'], ['b', 'numberInput', 0, 10, N(4), 'Second number'], ['op', 'textInput', 0, 20, N('+'), 'Operation (+ - *)'],
      ['add', 'add', 1, 0], ['sub', 'subtract', 1, 9], ['mul', 'multiply', 1, 18],
      ['sw', 'switch', 2, 5, { match1: '+', match2: '-', match3: '*' }], ['out', 'numberOutput', 3, 8, { decimals: 2 }, 'Answer']],
    'a.value>add.a b.value>add.b a.value>sub.a b.value>sub.b a.value>mul.a b.value>mul.b op.value>sw.value add.result>sw.case1 sub.result>sw.case2 mul.result>sw.case3 sw.result>out.value'),
  t('temperature', 'Temperature Converter', 'Move the Celsius slider to get Fahrenheit and Kelvin.',
    [['c', 'sliderInput', 0, 6, { value: 25, min: -50, max: 150 }, 'Celsius'], ['k', 'numberInput', 0, 18, N(1.8), 'Factor'], ['m', 'multiply', 1, 8],
      ['o', 'numberInput', 1, 18, N(32), 'Offset'], ['f', 'add', 2, 10], ['fo', 'numberOutput', 3, 10, { decimals: 1, unit: '°F' }, 'Fahrenheit'],
      ['z', 'numberInput', 0, 0, N(273.15), 'Kelvin offset'], ['kv', 'add', 1, 0], ['ko', 'numberOutput', 2, 0, { decimals: 2, unit: 'K' }, 'Kelvin']],
    'c.value>m.a k.value>m.b m.result>f.a o.value>f.b f.result>fo.value c.value>kv.a z.value>kv.b kv.result>ko.value'),
  t('grade', 'Grade Classification System', 'Set a score. Chained comparisons pick grade A, B, C or F.',
    [['s', 'sliderInput', 0, 10, { value: 78, min: 0, max: 100 }, 'Score'],
      ['ta', 'numberInput', 0, 0, N(85), 'A threshold'], ['tb', 'numberInput', 0, 22, N(70), 'B threshold'], ['tc', 'numberInput', 0, 32, N(50), 'C threshold'],
      ['ga', 'greater', 1, 0, { orEqual: true }], ['gb', 'greater', 1, 12, { orEqual: true }], ['gc', 'greater', 1, 24, { orEqual: true }],
      ['la', 'textInput', 3, 2, N('A'), 'Grade A label'], ['lb', 'textInput', 2, 8, N('B'), 'Grade B label'], ['lc', 'textInput', 1, 36, N('C'), 'Grade C label'], ['lf', 'textInput', 1, 46, N('F'), 'Grade F label'],
      ['ic', 'if', 2, 22], ['ib', 'if', 3, 14], ['ia', 'if', 4, 6], ['out', 'display', 5, 9, {}, 'Grade']],
    's.value>ga.a ta.value>ga.b s.value>gb.a tb.value>gb.b s.value>gc.a tc.value>gc.b gc.result>ic.condition lc.value>ic.then lf.value>ic.else gb.result>ib.condition lb.value>ib.then ic.result>ib.else ga.result>ia.condition la.value>ia.then ib.result>ia.else ia.result>out.value'),
  t('expense', 'Expense Calculator', 'Edit the expense list and budget to see the total, the balance and whether you are within budget.',
    [['list', 'arrayInput', 0, 0, N('[1200, 450, 300, 850]'), 'Expenses'], ['budget', 'numberInput', 0, 14, N(3000), 'Budget'],
      ['sum', 'arraySum', 1, 0], ['left', 'subtract', 2, 8], ['ok', 'less', 2, 20, { orEqual: true }],
      ['total', 'numberOutput', 2, 0, { decimals: 2 }, 'Total spent'], ['bal', 'numberOutput', 3, 8, { decimals: 2 }, 'Remaining'],
      ['lamp', 'statusIndicator', 3, 20, { onLabel: 'Within budget', offLabel: 'Over budget' }], ['chart', 'chartOutput', 1, 14]],
    'list.value>sum.array sum.result>total.value budget.value>left.a sum.result>left.b left.result>bal.value sum.result>ok.a budget.value>ok.b ok.result>lamp.value list.value>chart.values'),
  t('bmi', 'BMI Calculator', 'Body mass index from weight (kg) and height (m). A screening number for adults, not a diagnosis.',
    [['w', 'numberInput', 0, 0, N(68), 'Weight (kg)'], ['h', 'numberInput', 0, 10, N(1.72), 'Height (m)'], ['two', 'numberInput', 0, 20, N(2), 'Exponent'],
      ['sq', 'power', 1, 10], ['div', 'divide', 2, 3], ['r', 'round', 3, 3, { decimals: 1 }], ['o', 'numberOutput', 4, 0, { decimals: 1 }, 'BMI'],
      ['lim', 'numberInput', 3, 14, N(25), 'Upper limit'], ['low', 'numberInput', 3, 24, N(18.5), 'Lower limit'],
      ['hi', 'greater', 4, 12, { orEqual: true }], ['lo', 'less', 4, 23], ['s1', 'textInput', 4, 34, N('Above range')], ['s2', 'textInput', 4, 44, N('Below range')], ['s3', 'textInput', 4, 54, N('Healthy range')],
      ['i1', 'if', 5, 34], ['i2', 'if', 6, 18], ['cat', 'textOutput', 7, 18, {}, 'Category']],
    'w.value>div.a h.value>sq.a two.value>sq.b sq.result>div.b div.result>r.a r.result>o.value r.result>hi.a lim.value>hi.b r.result>lo.a low.value>lo.b lo.result>i1.condition s2.value>i1.then s3.value>i1.else hi.result>i2.condition s1.value>i2.then i1.result>i2.else i2.result>cat.value'),
  t('decision', 'Random Decision Generator', 'Each run draws 1, 2 or 3 and picks one of your options.',
    [['r', 'randomNumber', 0, 0, { min: 1, max: 3 }], ['a', 'textInput', 0, 12, N('Build a feature'), 'Option 1'], ['b', 'textInput', 0, 22, N('Fix a bug'), 'Option 2'], ['c', 'textInput', 0, 32, N('Take a break'), 'Option 3'],
      ['sw', 'switch', 1, 10], ['tp', 'template', 2, 10, { template: 'Today: {a}' }], ['o', 'textOutput', 3, 10, {}, 'Decision']],
    'r.value>sw.value a.value>sw.case1 b.value>sw.case2 c.value>sw.case3 sw.result>tp.a tp.result>o.value'),
  t('textpipe', 'Text Processing Pipeline', 'Cleans a sentence, uppercases it, and counts its words.',
    [['in', 'textInput', 0, 6, N('connect logic, build intelligence'), 'Sentence'], ['rp', 'replace', 1, 6, { find: ',', replacement: '' }],
      ['up', 'upper', 2, 0], ['sp', 'split', 2, 12], ['len', 'arrayLength', 3, 12], ['tp', 'template', 4, 3, { template: '{a} ({b} words)' }], ['o', 'textOutput', 5, 3, {}, 'Report']],
    'in.value>rp.text rp.result>up.text rp.result>sp.text sp.result>len.array up.result>tp.a len.result>tp.b tp.result>o.value'),
  t('sorting', 'Data Sorting Pipeline', 'Filters out small values, doubles the rest, sorts them and charts the result.',
    [['in', 'arrayInput', 0, 4, N('[14, 3, 27, 8, 41, 5, 19]'), 'Raw data'], ['f', 'arrayFilter', 1, 4, { op: 'greater than', operand: '5' }],
      ['m', 'arrayMap', 2, 4, { op: 'double' }], ['s', 'arraySort', 3, 4], ['c', 'chartOutput', 4, 0], ['j', 'jsonStringify', 4, 16], ['o', 'textOutput', 5, 16, {}, 'As JSON']],
    'in.value>f.array f.result>m.array m.result>s.array s.result>c.values s.result>j.value j.result>o.value'),
  t('timer', 'Timer and Counter System', 'A 3-tick timer feeds a running total. Run again and the counter keeps adding.',
    [['t', 'timer', 0, 0, { ticks: 3, interval: 500 }], ['c', 'counter', 1, 0], ['o', 'numberOutput', 2, 0, { decimals: 0, unit: 'ticks' }, 'Total ticks'],
      ['tg', 'toggle', 1, 14], ['l', 'statusIndicator', 2, 14, { onLabel: 'Odd run', offLabel: 'Even run' }], ['d', 'delay', 2, 26, { ms: 600 }], ['log', 'consoleOutput', 3, 26, { label: 'Seconds' }]],
    't.ticks>c.add t.done>c.trigger c.count>o.value t.done>tg.trigger tg.state>l.value t.seconds>d.value d.result>log.value'),
  t('dashboard', 'Interactive Signal Dashboard', 'Slide the gain to scale a signal. The chart, average and alarm lamp follow.',
    [['sig', 'arrayInput', 0, 0, N('[3, 7, 4, 9, 6, 11, 8, 5]'), 'Signal'], ['g', 'sliderInput', 0, 14, { value: 3, min: 0, max: 10, step: 0.5 }, 'Gain'],
      ['m', 'arrayMap', 1, 4, { op: 'multiply' }], ['c', 'chartOutput', 2, 0, { style: 'line' }, 'Amplified signal'],
      ['sum', 'arraySum', 2, 14], ['len', 'arrayLength', 2, 24], ['avg', 'divide', 3, 16], ['o', 'numberOutput', 4, 10, { decimals: 2 }, 'Average'],
      ['th', 'numberInput', 3, 28, N(20), 'Alarm threshold'], ['gt', 'greater', 4, 22], ['lamp', 'statusIndicator', 5, 22, { onLabel: 'HIGH SIGNAL', offLabel: 'Normal' }]],
    'sig.value>m.array g.value>m.operand m.result>c.values m.result>sum.array m.result>len.array sum.result>avg.a len.result>avg.b avg.result>o.value avg.result>gt.a th.value>gt.b gt.result>lamp.value'),
];
