'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { evaluate, rounded } = require('../courses/knowledge-answer.js');

const courses = path.join(__dirname, '../courses');
const growth = fs.readFileSync(path.join(courses, 'knowledgegrowth.html'), 'utf8');
const bankContext = { window: { math114Answer: { evaluate } } };
vm.createContext(bankContext);
vm.runInContext(fs.readFileSync(path.join(courses, 'knowledgefinal-bank.js'), 'utf8'), bankContext);
const finalBank = bankContext.window.math114FinalPractice;
const growthData = growth.slice(growth.indexOf('  var STORE'), growth.indexOf('  /* ---------- state ---------- */'));
assert(growthData.includes('var BANK'), 'Load the growth review question bank');
const growthBank = vm.runInContext(growthData + '\n({ bank: BANK, topics: TOPICS, chooser });', bankContext);

const n = (answer, dp, unit = '') => ({type: 'n', answer, dp, unit});
const assertGrade = (raw, part, expected) => assert.equal(evaluate(raw, part).correct, expected, JSON.stringify({raw, part}));
assertGrade('$22.89', n(435/19, 2, 'dollars per hour'), true);
assertGrade('22.895', n(435/19, 2, 'dollars per hour'), false);
assertGrade('435 / 19', n(435/19, 2, 'dollars per hour'), true);
assertGrade('$22.89/hr', n(435/19, 2, 'dollars per hour'), true);
assertGrade('0.15 US tons', n(0.15, 2, 'tons'), true);
assertGrade('3/4 inches per hour', n(0.75, 2, 'inches per hour'), true);
assertGrade('1/0', n(0.75, 2), false);
assertGrade('−5 ° C', n(-5, 1, '°C'), true);
assertGrade('−5 °F', n(-5, 1, '°C'), false);
assertGrade('65 %', n(65, 0, '% support'), true);
assertGrade('65%', n(65, 0, 'hours'), false);
assertGrade('−$5,000.25', n(-5000.25, 2, 'dollars'), true);
assertGrade('50,00.25', n(5000.25, 2, 'dollars'), false);
assertGrade('5 000.25', n(5000.25, 2, 'dollars'), false);
assertGrade('800 apples', n(800, 0, 'spores'), false);
assertGrade('800.4', n(800, 0, 'spores'), false);
assertGrade('629', {...n(500*1.08**3, 2), prefix: '$'}, false);
assertGrade('629.86', {...n(500*1.08**3, 2), prefix: '$'}, true);
assertGrade('6.42e-5', {...n(0.0000642, 7), notation: 'ordinary'}, false);
assertGrade('0.0000642', {...n(0.0000642, 7), notation: 'ordinary'}, true);
assertGrade('69.15%', n(69.15, 2, '%'), true);
assertGrade('0', {type: 'c', answer: 0}, true);
assert.equal(evaluate('  ', n(0, 0)).empty, true);

const initial = (_, original) => original;
const part1 = finalBank.bank.slice(0, 18), part2 = finalBank.bank.slice(18);
const find = (items, id) => items.find(q => q.id === id).make(initial);
assert.equal(find(part1, 'budget').parts[2].answer, (54*12+285*2+420)/12);
const loan = find(part1, 'loan');
assertGrade('$301.59', loan.parts[0], true);
assertGrade('$18,095.50', loan.parts[1], true);
assertGrade('$2,495.50', loan.parts[2], true);
assertGrade('$18,095.40', loan.parts[1], true);
assertGrade('$2,495.40', loan.parts[2], true);
assertGrade('$18,095.45', loan.parts[1], false);
assertGrade('$2,495.45', loan.parts[2], false);
assert(loan.solution.includes('$18,095.50 total, $2,495.50 interest'));
assert(loan.solution.includes('$18,095.40 total, $2,495.40 interest'));
assert.equal(find(part2, 'normal-rule').parts[1].answer, 2.5);
assert.equal(find(part2, 'line-graph').parts[1].answer, (4-1)/(4-0));
assert.equal(find(growthBank.bank, 'plant').parts[0].answer, 2*2**(6-1));
assert.equal(find(growthBank.bank, 'monthly').parts[0].answer, 5000*(1+0.03/12)**60);
assert.equal(evaluate('128', find(growthBank.bank, 'plant').parts[0]).hint.includes('Day 1'), true);
assert.equal(evaluate('8%', find(growthBank.bank, 'apy').parts[0]).hint.startsWith('That is the APR'), true);

let checked = 0;
for (const [number, entries, topics, stride] of [
  [1, part1, finalBank.topics, 100], [2, part2, finalBank.topics, 100], [3, growthBank.bank, growthBank.topics, 10]
]) {
  const all = number === 3 ? growthBank.bank : finalBank.bank;
  for (const item of entries.filter(q => q.kind === 'check')) {
    const topic = topics.findIndex(([id]) => id === item.topic);
    const index = all.filter(q => q.topic === item.topic).indexOf(item);
    for (let seed = 0; seed <= 300; seed++) {
      const { parts } = item.make(growthBank.chooser(seed, topic*stride+index+1));
      for (const part of parts) {
        if (part.type === 'c') {
          assert(part.choices[part.answer], item.id + ' has a valid choice key');
          assertGrade(String(part.answer), part, true);
          assertGrade(String((part.answer+1)%part.choices.length), part, false);
        } else {
          assert(Number.isFinite(part.answer), item.id + ' has a finite answer');
          const display = rounded(part.answer, part.dp);
          const adjacent = (display + 10**-part.dp).toFixed(part.dp);
          assertGrade(display.toFixed(part.dp), part, true);
          if (part.alternate !== undefined) {
            assertGrade(rounded(part.alternate, part.dp).toFixed(part.dp), part, true);
          }
          const wrong = Number(adjacent) === rounded(part.alternate ?? part.answer, part.dp)
            ? (display - 10**-part.dp).toFixed(part.dp) : adjacent;
          assertGrade(wrong, part, false);
        }
        checked++;
      }
    }
  }
  console.log('Part ' + number + ' passed numeric and choice checks across 301 practice sets.');
}
console.log(checked + ' generated answer fields verified.');
