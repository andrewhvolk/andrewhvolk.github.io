#!/usr/bin/env node
'use strict';
// Structure checks for the Test 1 review page: practice windows, checkpoint questions, and the
// quiz coverage they are labeled with. Run: node tests/verify-math130-test1.cjs [--katex <path>]
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const html = fs.readFileSync(path.join(__dirname, '..', '130Test1.html'), 'utf8').replaceAll('\r\n', '\n');
const list = name => {
    const start = html.indexOf(`const ${name}=`), end = html.indexOf(name.endsWith('Windows') ? '};' : '\n];', start) + (name.endsWith('Windows') ? 2 : 3);
    assert.ok(start > 0 && end > start, `Could not find ${name}`);
    return new Function(`${html.slice(start, end)}\nreturn ${name};`)();
};
const problems = list('allProblems'), windows = list('practiceWindows'), quizzes = list('quizWindows'), questions = list('quizQuestions');

const ids = problems.map(p => p.id);
assert.equal(new Set(ids).size, ids.length, 'Problem IDs must be unique');
const topics = (html.match(/class="topic-card"/g) || []).length;
for (const p of problems) {
    for (const key of ['label', 'pts', 'text', 'solution', 'warning']) assert.ok(p[key]?.trim(), `${p.id} has no ${key}`);
    assert.ok(p.topicIdx >= 0 && p.topicIdx < topics, `${p.id} points to a missing topic`);
    for (const s of [p.text, p.solution]) for (const tag of ['span', 'div', 'svg', 'b']) {
        assert.equal((s.match(new RegExp(`<${tag}[ >]`, 'g')) || []).length, (s.match(new RegExp(`</${tag}>`, 'g')) || []).length, `${p.id}: unbalanced <${tag}>`);
    }
}
for (const [key, w] of Object.entries(windows)) for (const id of w.ids || []) assert.ok(ids.includes(id), `${key} lists missing problem ${id}`);
assert.deepEqual(Object.keys(windows), Object.keys(quizzes));

// Spring 2027 coverage: R.1-R.5; R.6, 1.1, 1.2; 1.4, 2.1, 2.2; 2.4, 2.5, 3.1.
const coverage = { q1: 'Sections R.1 to R.5', q2: 'Sections R.6, 1.1, and 1.2', q3: 'Sections 1.4, 2.1, and 2.2', q4: 'Sections 2.4, 2.5, and 3.1' };
for (const [key, text] of Object.entries(coverage)) {
    assert.ok(windows[key].title.endsWith(text) && quizzes[key].endsWith(text), `${key} must be labeled ${text}`);
    assert.ok(html.includes(`· ${text} · Quiz ${key[1]}</span>`), `The study path must label ${key} ${text}`);
    assert.ok(questions.filter(q => q.stage === key).length >= 6, `${key} needs at least six checkpoint questions`);
}
const inWindow = (key, ...need) => need.forEach(id => assert.ok(windows[key].ids.includes(id), `${key} must practice ${id}`));
inWindow('q1', 'exp-rat-a', 'exp-neg-power', 'sets-int-a', 'factor-b');
inWindow('q2', 'complex-frac-a', 'rat-eq-squares', 'planes-a', 'planes-b', 'rat-sub', 'rat-mult', 'q2-linear-frac-a');
inWindow('q3', 'q2-quadratic-formula-a', 'quad-expand', 'distance', 'midpoint', 'circle-diam-a');
inWindow('q4', 'line-eq', 'line-standard', 'classify-c', 'line-graph-a', 'extreme-a', 'extreme-b');
const moved = [...windows.q2.ids].filter(id => /factor-|square-|quadratic-formula/.test(id));
assert.deepEqual(moved, [], 'Quadratic equations belong to Quiz 3');
assert.doesNotMatch(html, /Quiz 2 does not include|take-home review/);

for (const q of questions) {
    assert.ok(['q1', 'q2', 'q3', 'q4', 'test1'].includes(q.stage));
    assert.equal(q.opts.length, 4); assert.equal(new Set(q.opts).size, 4, `Repeated choice: ${q.q}`);
    assert.ok(Number.isInteger(q.ans) && q.ans >= 0 && q.ans < 4 && q.exp?.trim());
}
// Test 1 covers only maximum height from Section 3.1, and no complex fractions, so those stay out of its mix.
assert.ok(html.includes("allProblems.filter(p=>p.t1!==false)") && html.includes("activeQuizKey==='test1'?q.t1!==false:q.stage===activeQuizKey"));
for (const id of ['complex-frac-a', 'planes-a', 'circle-diam-a', 'extreme-a', 'line-graph-a']) assert.equal(problems.find(p => p.id === id).t1, false);

// Graphs: the drawn line passes through both marked points.
for (const id of ['line-graph-a', 'line-graph-b']) {
    const svg = problems.find(p => p.id === id).text;
    const [x0, y0, x1, y1] = svg.match(/d="M([\d.]+) ([\d.]+)L([\d.]+) ([\d.]+)"/).slice(1).map(Number);
    const dots = [...svg.matchAll(/<circle cx="([\d.]+)" cy="([\d.]+)"/g)].map(m => [Number(m[1]), Number(m[2])]);
    assert.equal(dots.length, 2);
    for (const [x, y] of dots) assert.ok(Math.abs(y0 + (y1 - y0) * (x - x0) / (x1 - x0) - y) < 0.05, `${id}: a marked point is off the line`);
}

const at = process.argv.indexOf('--katex');
if (at > 0) {
    const katex = require(path.resolve(process.argv[at + 1])), tex = s => katex.renderToString(s, { throwOnError: true });
    const decode = s => s.replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&amp;', '&');
    for (const p of problems) for (const s of [p.text, p.solution]) for (const m of s.matchAll(/<span class="k">(.*?)<\/span>/g)) tex(decode(m[1]));
    for (const q of questions) { q.opts.forEach(tex); for (const m of (q.q + q.exp).matchAll(/\\\((.*?)\\\)/g)) tex(m[1]); }
}
console.log(`PASS: ${problems.length} problems, ${questions.length} checkpoint questions, and the four quiz windows match the spring coverage.`);
