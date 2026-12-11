'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const bank = require('../assets/js/math130-final-exam.js');
const diagrams = require('../assets/js/math130-final-diagrams.js');
const skills = require('../assets/js/math130-test3-skills.js');
const root = path.resolve(__dirname, '..');
const missions = bank.createMissions(skills.mulberry32(1301211));
assert.equal(missions.length, 21);
assert.equal(bank.totalPoints, 105);
const signs = new Set(), carry = new Set(), intervalOrders = new Set();
// The TC paper's response requirements, in question order. Null denotes notation.
const fieldPrecision = [[null,null,null,null,null,null],[1,1,1,1],[3],[3],[3],[4],[3],[1,1],[null,null],[3],[null],[3,3],[3],[3],[3,3,3,null],[0,0],[null,2],[null,2],[1],[null,3],[0,0,1,1]];
function near(actual, expected, tolerance = 0.00051) { assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} versus ${expected}`); }
for (let sample = 0; sample < 160; sample++) for (let i = 0; i < missions.length; i++) {
    const q = missions[i].generateProblem(), p = q.parameters, f = q.fields;
    assert.equal(q.examNumber, i + 1);
    assert.equal(q.points, bank.points[i]);
    assert.deepEqual(f.map(field => field.dp ?? null), fieldPrecision[i], 'TC response count and precision, question '+(i+1));
    assert.equal(Boolean(q.testDiagram), [1,4,8,16].includes(i+1), 'Only TC figure questions include a Test Mode diagram');
    for (const field of f) if (typeof field.answer === 'number') assert.ok(Number.isFinite(field.answer));
    switch (i + 1) {
        case 1:
            near(p.o ** 2 + p.a ** 2, p.h ** 2);
            near(f[0].answer * f[1].answer, 1); near(f[2].answer * f[3].answer, 1); near(f[4].answer * f[5].answer, 1);
            assert.match(q.diagram, /hypotenuse/); break;
        case 2:
            near(f[0].answer, p.c * Math.sin(p.A * Math.PI / 180), .051);
            near(f[1].answer, p.c * Math.cos(p.A * Math.PI / 180), .051);
            near(f[2].answer, Math.hypot(p.a, p.b), .051);
            near(f[3].answer, Math.atan(p.a / p.b) * 180 / Math.PI, .051); break;
        case 3: near(f[0].answer, 2 * Math.PI * p.r * p.degrees / 360); break;
        case 4: near(f[0].answer, Math.PI * (p.feet + p.inches / 12) * p.rate / 360); assert.equal(f.length, 1); break;
        case 5: near(f[0].answer, p.n * 180 / p.d); break;
        case 6: near(f[0].answer, p.d + (p.m * 60 + p.s) / 3600, .000051); carry.add(p.s >= 60); assert.equal(f[0].dp, 4); break;
        case 7: near(f[0].answer, p.degrees / 360 * 2 * Math.PI); break;
        case 8: {
            near(f[0].answer, (p.top + p.bottom) * p.h / 2, .051);
            // Independent base-height triangle calculation, rather than Heron's formula.
            const x = (p.a ** 2 + p.c ** 2 - p.b ** 2) / (2 * p.c);
            near(f[1].answer, p.c * Math.sqrt(p.a ** 2 - x ** 2) / 2, .051);
            assert.match(q.diagram, /perpendicular height/); break;
        }
        case 9: intervalOrders.add(p.reversed); assert.equal(f[0].validAnswers[0], `(${p.a}, ${p.d})`); assert.equal(f[1].validAnswers[0], `[${p.b}, ${p.c}]`); break;
        case 10: near(f[0].answer, Math.PI * p.r ** 2 * p.degrees / 360); break;
        case 11: {
            const exponents = p.upper.map((v, j) => (v - p.lower[j]) * p.n);
            assert.ok(bank.monomialMatches(q.result, exponents));
            assert.ok(bank.monomialMatches(`y^${exponents[1]}*x^${exponents[0]}/(z^${-exponents[2]})`, exponents));
            assert.ok(!bank.monomialMatches(`x^${exponents[0]}*y^${exponents[1]}*z^${exponents[2]}`, exponents));
            assert.ok(!bank.monomialMatches(q.result + '+1', exponents)); break;
        }
        case 12:
            assert.ok(p.b<0 && Number.isInteger(p.c) && p.c>0);
            assert.doesNotMatch(q.text,/Show the quadratic formula/,'The TC paper does not mandate a solving method');
            for (const field of f) { assert.ok(field.answer>0); near(field.answer ** 2 + p.b * field.answer + p.c, 0, .004); } break;
        case 13: {
            const x = ((p.u + p.p) * p.q + p.k * p.p) / (p.u + p.p + p.k);
            near((x + p.u) / (x - p.p) + p.k / (x - p.q), 1, 1e-9);
            assert.notEqual(x, p.p); assert.notEqual(x, p.q); near(f[0].answer, x); signs.add(Math.sign(p.k));
            assert.equal(p.u,0); assert.equal(p.k,-1); assert.ok(p.p>0 && p.q<0); assert.ok(x<0); break;
        }
        case 14: near(f[0].answer, p.P * Math.exp(4 * (p.end - p.start) * Math.log(1 + p.rate / 400))); break;
        case 15: near(f[0].answer, Math.hypot(p.x2 - p.x1, p.y2 - p.y1)); near(f[1].answer, (p.x1 + p.x2) / 2); near(f[2].answer, (p.y1 + p.y2) / 2); assert.equal(f.length, 4); break;
        case 16: assert.equal(f[0].answer + p.b, 180); assert.equal(f[1].answer + p.a, 90); assert.match(q.diagram, /AK is perpendicular/); break;
        case 17: near(f[1].answer, p.b ** p.m / p.k, .0051); break;
        case 18: near(f[1].answer, Math.log(p.N) / Math.log(p.b), .0051); break;
        case 19: near(f[0].answer, Math.atan(p.loss / 6076) * 180 / Math.PI, .051); break;
        case 20: {
            assert.ok(p.ew<0 && p.ns<0, 'TC airport position is west and south');
            near(f[1].answer, Math.hypot(p.ew, p.ns));
            const heading = f[0].answer * Math.PI / 180;
            near(Math.sin(heading) * f[1].answer, -p.ew, .001); near(Math.cos(heading) * f[1].answer, -p.ns, .001); break;
        }
        case 21: assert.equal(f[0].answer, p.ux + p.vx); assert.equal(f[1].answer, p.uy + p.vy); near(f[2].answer, Math.hypot(f[0].answer, f[1].answer), .051); assert.ok(f[3].answer > 90 && f[3].answer < 180); break;
    }
}
assert.deepEqual([...signs],[-1]); assert.deepEqual([...carry],[true]); assert.deepEqual([...intervalOrders],[true]);
for (const bad of ['x^6y^8/z^4junk', 'x^6y^8/z^4+1', 'x^6y^8z^-4', 'x^6y^8/z^4*x^0', '2x^6y^8/z^4', 'x^6y^8/z^4;process.exit()'])
    assert.ok(!bank.monomialMatches(bad, [6, 8, -4]), bad);
assert.ok(bank.monomialMatches('(x^3*y^4)^2/(z^2)^2', [6, 8, -4]));

// Exercise the actual page state machine, grading, scoring, retries and resume.
const html = fs.readFileSync(path.join(root, '130Test4.html'), 'utf8');
const source = html.slice(html.indexOf('    let currentMissionIndex'), html.indexOf('</script>', html.indexOf('    let currentMissionIndex')));
const elements = new Map(), storage = new Map();
function element(id) {
    if (!elements.has(id)) elements.set(id, { value: '', style: {}, classList: { add() {}, remove() {}, toggle() {} }, appendChild() {}, addEventListener() {}, setAttribute() {}, querySelector() { return null; }, focus() { this.focused = true; } });
    return elements.get(id);
}
let mode = 'test';
const ctx = vm.createContext({ window: { Math130FinalExam: bank, Math130FinalDiagrams: diagrams, Math130Test3Skills: skills },
    document: { getElementById: element, createElement: () => element(Symbol()), querySelector: () => ({ value: mode }), querySelectorAll: selector => selector === "#input-fields input" ? pageInputs() : [], addEventListener() {} },
    localStorage: { setItem: (key, value) => storage.set(key, value), getItem: key => storage.get(key) || null, removeItem: key => storage.delete(key) },
    setInterval: () => 1, clearInterval() {}, setTimeout() {}, console });
vm.runInContext(source, ctx);
const run = code => vm.runInContext(code, ctx);
function pageInputs() {
    const q = run('currentProblemObj');
    return (q?.fields || [{id:'answer'}]).map(field => element('input-' + field.id));
}
function entries(q, partial = false) {
    q.fields.forEach((f, i) => { element('input-' + f.id).value = partial && i > 0 ? 'wrong' : f.monomial ? q.result : f.validAnswers ? f.validAnswers[0] : String(f.answer); });
}
element('final-topic').value = 'exam'; run('startApp()');
assert.equal(run('practiceOrder.length'), 21); assert.equal(run('currentProblemObj.examNumber'), 1);
assert.match(element('problem-diagram').innerHTML,/Right triangle/);
const originalQuestion = run('currentProblemObj');
run('checkInputAnswer()');
assert.equal(run('attemptedCount'), 0, 'Blank entries must not consume a test attempt');
assert.equal(run('currentProblemLocked'), false);
assert.match(element('feedback').innerText, /each field/);
assert.equal(element('problem-mission-title').focused, true, 'Starting lands on the question, without an extra intro');
entries(originalQuestion, true); run('checkInputAnswer()');
assert.equal(run('missionStats[currentMissionIndex].practicePoints'), 1);
assert.equal(run('currentProblemLocked'), true);
entries(originalQuestion); run('checkInputAnswer(); loadAnother()');
assert.equal(run('missionStats[currentMissionIndex].practicePoints'), 1, 'Cannot replace a scored test attempt');
assert.equal(run('attemptedCount'), 1);
run('resumeSavedSession()'); assert.equal(run('currentProblemObj.examNumber'), 2, 'Resume advances past the scored question');
for (let i = 2; i <= 21; i++) {
    const q = run('currentProblemObj'); assert.equal(q.examNumber, i);
    assert.equal(Boolean(element('problem-diagram').innerHTML),[1,4,8,16].includes(i),'TC Test Mode figures only');
    entries(q); run('checkInputAnswer()'); assert.equal(run('currentProblemLocked'), true);
    assert.equal(run('missionStats[currentMissionIndex].practicePoints'), q.points);
    run('nextMission()');
}
assert.match(element('cert-score').innerText, /100 \/ 105/);
assert.match(element('cert-review').innerHTML, /1 \/ 6 practice points/, 'Follow-up topics show partial credit clearly');
assert.equal(run('attemptedCount'), 21);
run('startReviewQueue()');
assert.equal(run('practiceMode'), 'study');
assert.equal(run('practiceOrder.length'), 1, 'Only missed topics enter the follow-up review');
assert.equal(run('attemptedCount'), 0, 'Follow-up review starts its own attempt count');
assert.match(element('practice-points').innerText, /0 \/ 6.*0 \/ 1 questions/);
mode = 'study'; run('startApp(); startProblem()');
assert.match(element('problem-diagram').innerHTML,/Right triangle/);
entries(run('currentProblemObj'), true); run('checkInputAnswer()');
assert.equal(run('currentProblemLocked'), false);
entries(run('currentProblemObj')); run('checkInputAnswer()');
assert.equal(run('missionStats[currentMissionIndex].practicePoints'), 6, 'Study corrections earn the remaining practice points');
run('nextMission(); startProblem()');
assert.ok(element('problem-diagram').innerHTML.includes('Right triangle'),'Study mode retains supporting diagrams');
element('final-topic').value = 'all'; run('startApp()'); assert.equal(run('practiceOrder.length'), 27);
assert.equal(run('examRehearsal'), false);
assert.ok(run('equationsEquivalent("8x+15y=20", "y=-8/15x+4/3")'));
assert.ok(run('equationsEquivalent("y-9=(-8/15)(x+5)", "y=-8/15x+19/3")'));
assert.ok(!run('equationsEquivalent("0=0", "y=2x+1")'));
assert.ok(!run('equationsEquivalent("y=x*x", "y=x")'));
const lecture = fs.readFileSync(path.join(root, 'math130_final_lecture.html'), 'utf8');
assert.match(lecture, /Heron/); assert.match(lecture, /Parallel Lines and a Perpendicular/);
assert.doesNotMatch(lecture, /1:00 PM|Projectile Motion|Quadratic Minimum|Regular polygon/);
for (const file of ['_data/math130.yml', 'theme.js', 'math130_final_lecture.html']) {
    const content = fs.readFileSync(path.join(root, file), 'utf8');
    assert.doesNotMatch(content, /Dec 14 at 1:00|2026-12-14T13:00|Canvas master date 1:00/);
}
console.log('PASS: 3,360 generated final problems, independent numerical checks, exact expressions, 21-question test flow, partial points, duplicate-submit guards, resume, study retries, broader practice, and schedule consistency.');
