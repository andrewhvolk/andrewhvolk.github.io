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
assert.equal(new Set(missions.map(m => m.id)).size, 21, 'Each skill has its own id');
assert.ok(missions.every(m => !('points' in m) && !('examNumber' in m)), 'Skills carry no per-question weights or positions');

// Response count and rounding for each skill. Null denotes notation or an exact entry.
const fieldPrecision = {
    'exact-trig': [null, null, null, null, null, null], 'right-triangles': [1, 1, 1, 1], descent: [1], bearing: [null, 1], vectors: [0, 0, 1, 1],
    'arc-length': [3], 'angular-speed': [3], 'rad-to-deg': [3], dms: [4], 'deg-to-rad': [3], 'sector-area': [3], areas: [1, 1], 'parallel-lines': [0, 0],
    intervals: [null, null], exponents: [null], quadratic: [3, 3], 'rational-equation': [3], coordinates: [3, 3, 3, null],
    'compound-interest': [3], 'log-to-exp': [null, 2], 'exp-to-log': [null, 2]
};
const figureRequired = new Set(['exact-trig', 'areas', 'parallel-lines']);
assert.deepEqual(Object.keys(fieldPrecision).sort(), missions.map(m => m.id).sort());
const seen = name => seen[name] || (seen[name] = new Set());
function near(actual, expected, tolerance = 0.00051) { assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} versus ${expected}`); }
const quadrant = (x, y) => x > 0 ? (y > 0 ? 1 : 4) : (y > 0 ? 2 : 3);

// An independent coordinate model of the parallel-lines figure (y up): C, B, A on the left transversal; F, E, D on the right.
function parallelAngle(name, a, b) {
    const cot = t => 1 / Math.tan(t * Math.PI / 180);
    const P = { C: [0, 0], B: [cot(a), 1], A: [2 * cot(a), 2], K: [2 * cot(a), 0], F: [20, 0], E: [20 - cot(b), 1], D: [20 - 2 * cot(b), 2], H: [30, 1] };
    const [p, v, q] = name.split('').map(letter => P[letter]);
    const u = [p[0] - v[0], p[1] - v[1]], w = [q[0] - v[0], q[1] - v[1]];
    return Math.acos((u[0] * w[0] + u[1] * w[1]) / Math.hypot(...u) / Math.hypot(...w)) * 180 / Math.PI;
}
function interval(text) {
    const m = text.replace(/\s+/g, '').match(/^([[(])(-?\d+),(-?\d+)([\])])$/);
    assert.ok(m, text);
    return { has: x => (m[1] === '[' ? x >= Number(m[2]) : x > Number(m[2])) && (m[4] === ']' ? x <= Number(m[3]) : x < Number(m[3])) };
}

for (let sample = 0; sample < 160; sample++) for (const mission of missions) {
    const q = mission.generateProblem(), p = q.parameters, f = q.fields, id = mission.id;
    assert.equal(q.skill, id);
    assert.deepEqual(f.map(field => field.dp ?? null), fieldPrecision[id], 'Response count and precision, ' + id);
    assert.equal(Boolean(q.figureRequired), figureRequired.has(id), 'Only questions stated through a figure require one: ' + id);
    assert.doesNotMatch(q.text + q.solution, /NaN|undefined|Infinity|\d\.\d{10}/, id);
    for (const field of f) if (typeof field.answer === 'number') assert.ok(Number.isFinite(field.answer));
    switch (id) {
        case 'exact-trig':
            near(p.o ** 2 + p.a ** 2, p.h ** 2);
            near(f[0].answer * f[1].answer, 1); near(f[2].answer * f[3].answer, 1); near(f[4].answer * f[5].answer, 1);
            near(f[0].answer, p.o / p.h); near(f[2].answer, p.a / p.h);
            assert.match(q.diagram, /hypotenuse/); assert.equal((q.diagram.match(/>\?</g) || []).length, 1, 'Exactly one side is unknown');
            seen('trig missing').add(p.missing); seen('trig leg order').add(p.o < p.a); break;
        case 'right-triangles':
            near(f[0].answer, p.c * Math.sin(p.A * Math.PI / 180), .051);
            near(f[1].answer, p.c * Math.cos(p.A * Math.PI / 180), .051);
            near(f[2].answer, Math.hypot(p.a, p.b), .051);
            near(f[3].answer, Math.atan(p.a / p.b) * 180 / Math.PI, .051); break;
        case 'descent': near(f[0].answer, Math.atan(p.loss / 6076) * 180 / Math.PI, .051); break;
        case 'bearing': {
            const miles = Math.hypot(p.ew, p.ns); near(f[1].answer, miles, .051);
            const heading = f[0].answer * Math.PI / 180;
            near(Math.sin(heading) * miles, -p.ew, .001); near(Math.cos(heading) * miles, -p.ns, .001);
            const [direction] = q.solution.match(/[NS] [\d.]+° [EW]/);
            near(skills.bearingHeading(direction), f[0].answer, .051);
            seen('bearing quadrants').add(quadrant(-p.ew, -p.ns)); break;
        }
        case 'vectors': {
            assert.equal(f[0].answer, p.ux + p.vx); assert.equal(f[1].answer, p.uy + p.vy);
            near(f[2].answer, Math.hypot(f[0].answer, f[1].answer), .051);
            near(f[3].answer, (Math.atan2(f[1].answer, f[0].answer) * 180 / Math.PI + 360) % 360, .051);
            assert.ok(f[3].answer > 0 && f[3].answer < 360);
            seen('vector quadrants').add(quadrant(f[0].answer, f[1].answer)); break;
        }
        case 'arc-length': near(f[0].answer, 2 * Math.PI * p.r * p.degrees / 360); break;
        case 'angular-speed': {
            // Recompute from the question text rather than the generator's parameters.
            let expected, m;
            if ((m = q.text.match(/rolls at (\d+)° per second\. Its wingspan, measured from wingtip to wingtip, is (\d+) ft (\d+) in/))) expected = (Number(m[2]) + Number(m[3]) / 12) / 2 * Number(m[1]) * Math.PI / 180;
            else if ((m = q.text.match(/measures (\d+) ft (\d+) in from tip to tip and turns at (\d+) revolutions per minute/))) expected = (Number(m[1]) + Number(m[2]) / 12) * Math.PI * Number(m[3]) / 60;
            else if ((m = q.text.match(/turns at (\d+) revolutions per minute\. The rotor disk is (\d+) ft in diameter/))) expected = Number(m[2]) * Math.PI * Number(m[1]) / 60;
            else if ((m = q.text.match(/is (\d+) ft long, measured from the center of the hub to the tip, and the rotor turns at (\d+) revolutions per minute/))) expected = 2 * Math.PI * Number(m[1]) * Number(m[2]) / 60;
            assert.ok(expected, q.text); near(f[0].answer, expected); seen('rotation contexts').add(p.context); break;
        }
        case 'rad-to-deg': near(f[0].answer, p.n * 180 / p.d); break;
        case 'dms': near(f[0].answer, p.d + (p.m * 60 + p.s) / 3600, .000051); seen('dms carry').add(p.s >= 60); break;
        case 'deg-to-rad': near(f[0].answer, p.degrees / 360 * 2 * Math.PI); break;
        case 'sector-area': near(f[0].answer, Math.PI * p.r ** 2 * p.degrees / 360); break;
        case 'areas': {
            near(f[0].answer, (p.top + p.bottom) * p.h / 2, .051);
            // Independent base-height triangle calculation, rather than Heron's formula.
            const x = (p.a ** 2 + p.c ** 2 - p.b ** 2) / (2 * p.c);
            near(f[1].answer, p.c * Math.sqrt(p.a ** 2 - x ** 2) / 2, .051);
            assert.match(q.diagram, /perpendicular height/); break;
        }
        case 'parallel-lines': {
            const givens = [...q.text.matchAll(/∠([A-K]{3}) = (\d+)°/g)], asked = q.text.match(/Find ∠([A-K]{3}) and ∠([A-K]{3})\./);
            assert.equal(givens.length, 2); assert.ok(asked);
            for (const [, name, value] of givens) near(parallelAngle(name, p.a, p.b), Number(value), 1e-9);
            near(parallelAngle(asked[1], p.a, p.b), f[0].answer, 1e-9); near(parallelAngle(asked[2], p.a, p.b), f[1].answer, 1e-9);
            for (const [, name] of givens) assert.ok(bank.PARALLEL_GIVENS.left.includes(name) || bank.PARALLEL_GIVENS.right.includes(name));
            assert.match(q.diagram, /AK is perpendicular/);
            seen('parallel questions').add(givens.map(g => g[1]).sort().join() + '>' + asked.slice(1).sort().join()); break;
        }
        case 'intervals': {
            const A = interval(q.text.match(/A = ([^ ]+ [^ ]+) and/)[1]), B = interval(q.text.match(/B = ([^ ]+ [^ ]+)\. Find/)[1]);
            const union = interval(f[0].validAnswers[0]), intersection = interval(f[1].validAnswers[0]);
            for (let x = -12; x <= 18; x += 0.5) {
                assert.equal(union.has(x), A.has(x) || B.has(x), `union at ${x}: ${q.text}`);
                assert.equal(intersection.has(x), A.has(x) && B.has(x), `intersection at ${x}: ${q.text}`);
            }
            seen('interval layouts').add(p.nested); seen('interval brackets').add(f[0].validAnswers[0][0] + f[1].validAnswers[0].slice(-1)); break;
        }
        case 'exponents': {
            const exponents = p.upper.map((v, j) => (v - p.lower[j]) * p.n);
            assert.ok(bank.monomialMatches(q.result, exponents));
            assert.ok(bank.monomialMatches(`y^${exponents[1]}*x^${exponents[0]}/(z^${-exponents[2]})`, exponents));
            assert.ok(!bank.monomialMatches(`x^${exponents[0]}*y^${exponents[1]}*z^${exponents[2]}`, exponents));
            assert.ok(!bank.monomialMatches(q.result + '+1', exponents)); break;
        }
        case 'quadratic':
            assert.ok(p.b < 0 && Number.isInteger(p.c) && p.c > 0);
            assert.doesNotMatch(q.text, /Show the quadratic formula/, 'The question does not mandate a solving method');
            for (const field of f) { assert.ok(field.answer > 0); near(field.answer ** 2 + p.b * field.answer + p.c, 0, .004); } break;
        case 'rational-equation': {
            const x = ((p.u + p.p) * p.q + p.k * p.p) / (p.u + p.p + p.k);
            near((x + p.u) / (x - p.p) + p.k / (x - p.q), 1, 1e-9);
            assert.notEqual(x, p.p); assert.notEqual(x, p.q); near(f[0].answer, x);
            seen('rational signs').add(Math.sign(p.k)); seen('rational numerators').add(p.u === 0); break;
        }
        case 'coordinates':
            near(f[0].answer, Math.hypot(p.x2 - p.x1, p.y2 - p.y1)); near(f[1].answer, (p.x1 + p.x2) / 2); near(f[2].answer, (p.y1 + p.y2) / 2);
            for (const point of [[p.x1, p.y1], [p.x2, p.y2]]) {
                const [left, right] = f[3].validAnswers[0].split('=');
                assert.equal(left, 'y');
                const [, m, b] = right.match(/^(-?[\d/]+)x([+-][\d/]+)$/);
                const value = s => s.includes('/') ? s.split('/').reduce((n, d) => Number(n) / Number(d)) : Number(s);
                near(value(m) * point[0] + value(b), point[1], 1e-9);
            }
            seen('slope signs').add(Math.sign(p.y2 - p.y1)); break;
        case 'compound-interest': {
            const n = { annually: 1, semiannually: 2, quarterly: 4, monthly: 12 }[q.text.match(/compounded (\w+)/)[1]];
            const P = Number(q.text.match(/\$(\d+)/)[1]), rate = Number(q.text.match(/([\d.]+)% interest/)[1]);
            let t, m;
            if ((m = q.text.match(/At age (\d+),.*at age (\d+)\?/))) t = m[2] - m[1];
            else if ((m = q.text.match(/In January (\d+),.*in January (\d+)\?/))) t = m[2] - m[1];
            else t = Number(q.text.match(/(\d+)(?:st|th) birthday/)[1]);
            near(f[0].answer, P * (1 + rate / 100 / n) ** (n * t)); seen('compounding').add(n); seen('interest contexts').add(p.context); break;
        }
        case 'log-to-exp': near(f[1].answer, p.b ** p.m / p.k, .0051); break;
        case 'exp-to-log': near(f[1].answer, Math.log(p.N) / Math.log(p.b), .0051); break;
        default: assert.fail('Unchecked skill ' + id);
    }
}
// Setups vary, so students practice the method rather than one arrangement.
const expectVariety = { 'trig missing': 3, 'trig leg order': 2, 'bearing quadrants': 4, 'vector quadrants': 4, 'rotation contexts': 4, 'dms carry': 2,
    'parallel questions': 12, 'interval layouts': 2, 'interval brackets': 4, 'rational signs': 2, 'rational numerators': 2, 'slope signs': 2, compounding: 4, 'interest contexts': 3 };
for (const [name, count] of Object.entries(expectVariety)) assert.ok(seen(name).size >= count, `${name}: ${[...seen(name)]}`);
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
// Put the named skills first, keeping the shuffled order of the rest, then show the first question.
function front(...ids) {
    run(`practiceOrder = ${JSON.stringify(ids)}.map(id => examOrder.find(i => missions[i].id === id)).concat(practiceOrder.filter(i => !${JSON.stringify(ids)}.includes(missions[i].id)));
        currentMissionIndex = practiceOrder[0]; startProblem();`);
}
element('final-topic').value = 'exam'; run('startApp()');
assert.equal(run('practiceOrder.length'), 21);
assert.deepEqual(run('practiceOrder.slice().sort((a, b) => a - b)'), run('examOrder'), 'The review covers every skill once');
const firstOrder = run('practiceOrder.join()');
run('startApp()'); assert.notEqual(run('practiceOrder.join()'), firstOrder, 'Each final review uses a new order');
assert.equal(element('problem-mission-title').focused, true, 'Starting lands on the question, without an extra intro');
assert.equal(element('stuck-button').innerText, 'Skip question');
front('exact-trig');
assert.match(element('problem-diagram').innerHTML,/Right triangle/);
const originalQuestion = run('currentProblemObj');
run('checkInputAnswer()');
assert.equal(run('attemptedCount'), 0, 'Blank entries must not consume a test attempt');
assert.equal(run('currentProblemLocked'), false);
assert.match(element('feedback').innerText, /each field/);
entries(originalQuestion, true); run('checkInputAnswer()');
near(run('missionStats[currentMissionIndex].practicePoints'), 1 / 6, 1e-12);
assert.equal(run('currentProblemLocked'), true);
assert.match(element('solution').innerHTML, /This question: 17% credit/);
entries(originalQuestion); run('checkInputAnswer(); loadAnother()');
near(run('missionStats[currentMissionIndex].practicePoints'), 1 / 6, 1e-12, 'Cannot replace a scored test attempt');
assert.equal(run('attemptedCount'), 1);
const second = run('practiceOrder[1]');
run('resumeSavedSession()'); assert.equal(run('currentMissionIndex'), second, 'Resume advances past the scored question');
for (let i = 1; i < 21; i++) {
    const q = run('currentProblemObj');
    assert.equal(Boolean(element('problem-diagram').innerHTML), figureRequired.has(q.skill), 'Test mode shows required figures only: ' + q.skill);
    entries(q); run('checkInputAnswer()'); assert.equal(run('currentProblemLocked'), true);
    assert.equal(run('missionStats[currentMissionIndex].practicePoints'), 1);
    run('nextMission()');
}
assert.match(element('cert-score').innerText, /Practice score: 20\.17 \/ 21 · 21 \/ 21 questions scored/);
assert.doesNotMatch(element('cert-score').innerText, /points/);
assert.match(element('cert-review').innerHTML, /Exact Trig from a Right Triangle — 17% credit/, 'Follow-up topics show partial credit clearly');
assert.equal(run('attemptedCount'), 21);
run('startReviewQueue()');
assert.equal(run('practiceMode'), 'study');
assert.equal(run('practiceOrder.length'), 1, 'Only missed topics enter the follow-up review');
assert.equal(run('attemptedCount'), 0, 'Follow-up review starts its own attempt count');
assert.match(element('practice-points').innerText, /0 \/ 1.*0 \/ 1 questions/);
mode = 'study'; run('startApp()'); front('exact-trig', 'bearing');
assert.match(element('problem-diagram').innerHTML,/Right triangle/);
entries(run('currentProblemObj'), true); run('checkInputAnswer()');
assert.equal(run('currentProblemLocked'), false);
entries(run('currentProblemObj')); run('checkInputAnswer()');
assert.equal(run('missionStats[currentMissionIndex].practicePoints'), 1, 'Study corrections earn the remaining credit');
run('nextMission(); startProblem()');
assert.match(element('problem-diagram').innerHTML, /airport/, 'Study mode retains supporting diagrams');
element('final-topic').value = 'all'; run('startApp()'); assert.equal(run('practiceOrder.length'), 27);
assert.equal(run('examRehearsal'), false);
assert.ok(run('equationsEquivalent("3x+7y=22", "y=-3/7x+22/7")'));
assert.ok(run('equationsEquivalent("y-4=(-3/7)(x+2)", "y=-3/7x+22/7")'));
assert.ok(!run('equationsEquivalent("0=0", "y=2x+1")'));
assert.ok(!run('equationsEquivalent("y=x*x", "y=x")'));
assert.doesNotMatch(html, /exam order|practice points|0 points\)/i, 'The page does not describe the paper question by question');
const lecture = fs.readFileSync(path.join(root, 'math130_final_lecture.html'), 'utf8');
assert.match(lecture, /Heron/); assert.match(lecture, /Parallel Lines and a Perpendicular/);
assert.doesNotMatch(lecture, /1:00 PM|Projectile Motion|Quadratic Minimum|Regular polygon|10-point questions/);
for (const file of ['_data/math130.yml', 'theme.js', 'math130_final_lecture.html']) {
    const content = fs.readFileSync(path.join(root, file), 'utf8');
    assert.doesNotMatch(content, /Dec 14 at 1:00|2026-12-14T13:00|Canvas master date 1:00/);
}
console.log('PASS: 3,360 generated final problems with independent checks, varied setups, exact expressions, a shuffled 21-skill test flow, equal-weight partial credit, duplicate-submit guards, resume, study retries, broader practice, and schedule consistency.');
