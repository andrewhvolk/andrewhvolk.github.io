'use strict';
const assert = require('node:assert/strict');
const D = require('../assets/js/math130-final-diagrams.js');
const bank = require('../assets/js/math130-final-exam.js');
const skills = require('../assets/js/math130-test3-skills.js');
const near = (a, b, tolerance = .005) => assert.ok(Math.abs(a - b) < tolerance, `${a} versus ${b}`);
const lines = html => [...html.matchAll(/<line\b([^>]+)\/>/g)].map(m => Object.fromEntries([...m[1].matchAll(/([\w-]+)="([^"]*)"/g)].map(a => [a[1], Number.isNaN(Number(a[2])) ? a[2] : Number(a[2])])));
const angle = l => Math.atan2(Math.abs(l.y2 - l.y1), Math.abs(l.x2 - l.x1)) * 180 / Math.PI;

for (let a = 34; a <= 55; a++) for (let b = 65; b <= 81; b++) {
    const l = lines(D.parallel(a, b));
    for (const horizontal of l.slice(0, 3)) assert.equal(horizontal.y1, horizontal.y2);
    near(angle(l[3]), a); near(angle(l[4]), b);
    assert.equal(l[5].x1, l[5].x2, 'The marked perpendicular must be vertical');
}
for (const [o, a, h] of [[5, 12, 13], [8, 15, 17], [7, 24, 25], [20, 21, 29], [12, 35, 37]]) {
    const svg = D.exactTriangle(o, h);
    const m = svg.match(/d="M60 (\d+)V([\d.]+)L([\d.]+) (\d+)Z"/);
    assert.ok(m); const vertical = Number(m[1]) - Number(m[2]), horizontal = Number(m[3]) - 60;
    near(vertical / horizontal, o / a); near(Math.hypot(horizontal, vertical) / horizontal, h / a);
}
{
    const svg = D.trapezoid(10,16,12,'ft',{left:12.2,right:12.6,offset:2.1});
    const m = svg.match(/d="M60 (\d+)L([\d.]+) ([\d.]+)H([\d.]+)L([\d.]+) (\d+)Z"/);
    assert.ok(m); const bottom=Number(m[1]),left=Number(m[2]),top=Number(m[3]),right=Number(m[4]),end=Number(m[5]),scale=(end-60)/16;
    near((right-left)/scale,10); near((bottom-top)/scale,12);
    near(Math.hypot(left-60,bottom-top)/scale,12.2,.051);
    near(Math.hypot(end-right,bottom-top)/scale,12.6,.051);
    assert.match(svg,/>12\.2<\/text>/); assert.match(svg,/>12\.6<\/text>/);
}
for (const ew of [-48, -12, 12, 48]) for (const ns of [-32, -9, 9, 32]) {
    const l = lines(D.bearing(ew, ns))[2];
    assert.equal(Math.sign(l.x2 - l.x1), -Math.sign(ew));
    assert.equal(Math.sign(l.y2 - l.y1), Math.sign(ns));
    near(Math.abs((l.y2 - l.y1) / (l.x2 - l.x1)), Math.abs(ns / ew));
}
for (const [u, v] of [[[9, 12], [-15, 4]], [[-4, -7], [6, -3]], [[0, 0], [-3, 8]], [[4, 4], [4, 4]]]) {
    const html = D.vectors(u, v);
    for (const vector of lines(html).filter(l => String(l['data-role']).startsWith('vector-'))) {
        const values = vector['data-role'] === 'vector-u' ? u : v;
        near((vector.x2 - vector.x1) * values[1] + (vector.y2 - vector.y1) * values[0], 0, .02);
        if (values[0]) assert.equal(Math.sign(vector.x2 - vector.x1), Math.sign(values[0]));
        if (values[1]) assert.equal(Math.sign(vector.y2 - vector.y1), -Math.sign(values[1]));
    }
}
assert.match(D.vectors([4, 4], [4, 4]), />u = v<\/text>/);
assert.match(D.vectors([0, 0], [-3, 8]), />u = 0<\/text>/);
for (const degrees of [35, 75, 120, 170, 215]) {
    const svg = D.arc({ degrees });
    const m = svg.match(/<path d="M270 130 A90 90 0 [01] 0 ([\d.-]+) ([\d.-]+)" stroke="var/);
    assert.ok(m); const x = Number(m[1]) - 180, y = 130 - Number(m[2]);
    near(Math.hypot(x, y), 90); near(Math.cos(degrees * Math.PI / 180), x / 90); near(Math.sin(degrees * Math.PI / 180), y / 90);
}
for (const a of [30, 40, 49]) for (const b of [37, 48, 61]) {
    const l = lines(D.transversals(a, b)); near(angle(l[3]), a); near(angle(l[4]), b);
}
const missions = bank.createMissions(skills.mulberry32(12112026));
for (let sample = 0; sample < 100; sample++) for (const m of missions) {
    const q = m.generateProblem();
    if (!q.diagram) continue;
    assert.match(q.diagram, /<figure class="math-diagram">/);
    assert.doesNotMatch(q.diagram, /NaN|Infinity|undefined/);
    assert.equal((q.diagram.match(/<svg /g) || []).length, (q.diagram.match(/<\/svg>/g) || []).length);
    assert.match(q.diagram, /aria-label="[^"]+"/);
}
console.log('PASS: drawn triangle proportions, all parallel-angle variants, compass quadrants, signed/zero/coincident vectors, circle endpoints, two-transversal angles, and 2,100 generated diagram checks.');
