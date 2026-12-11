/* Changed-number practice matching the Fall 2026 final's task structure. */
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.Math130FinalExam = api;
})(typeof window === 'undefined' ? globalThis : window, function () {
    'use strict';
    const points = [6, 8, 3, 4, 4, 4, 4, 10, 4, 4, 4, 4, 4, 4, 10, 6, 3, 3, 5, 5, 6];
    const round = (x, dp = 3) => Number(x.toFixed(dp));
    const numeric = (id, label, answer, dp = 3) => ({ id, label, answer: round(answer, dp), tolerance: 0.5 * 10 ** -dp, dp });
    const gcd = (a, b) => b ? gcd(b, a % b) : Math.abs(a);
    function fraction(n, d) {
        if (!n) return '0';
        const g = gcd(n, d), sign = n * d < 0 ? '-' : '';
        n = Math.abs(n / g); d = Math.abs(d / g);
        return sign + n + (d === 1 ? '' : '/' + d);
    }
    const signed = n => (n < 0 ? ' − ' : ' + ') + Math.abs(n);
    const factor = n => '(x' + signed(-n) + ')';
    const svg = (label, body, width = 480, height = 240) =>
        `<svg viewBox="0 0 ${width} ${height}" role="img" aria-label="${label}" style="max-width:560px;width:100%;font:16px system-ui;fill:currentColor"><g fill="none" stroke="currentColor" stroke-width="2">${body}</g></svg>`;
    const text = (x, y, value) => `<text x="${x}" y="${y}" fill="currentColor" stroke="none">${value}</text>`;
    function exactTriangle(opposite, hypotenuse) {
        const adjacent = Math.sqrt(hypotenuse ** 2 - opposite ** 2);
        const scale = Math.min(280 / adjacent, 140 / opposite), top = 195 - opposite * scale;
        const right = 90 + adjacent * scale;
        return svg(`Right triangle: opposite leg ${opposite}, hypotenuse ${hypotenuse}, angle theta at the lower right.`,
            `<path d="M90 195V${top}L${right} 195Z"/><path d="M90 180H105V195"/>` +
            text(45, (195 + top) / 2, opposite) + text((90 + right) / 2, (195 + top) / 2 - 12, hypotenuse) + text(right - 42, 185, 'θ') + text((90 + right) / 2, 223, '?'));
    }
    function parallelDiagram(a, b) {
        const ax = 50 + 140 / Math.tan(a * Math.PI / 180), fx = 330 + 140 / Math.tan(b * Math.PI / 180);
        const bx = (ax + 50) / 2, ex = (330 + fx) / 2;
        return svg(`AD, BE and CF are parallel; AK is perpendicular to CF. Angle ABH is ${a} degrees and angle DFC is ${b} degrees.`,
            '<path d="M20 50H460 M20 120H460 M20 190H460"/>' +
            `<path d="M50 190L${ax + 20} ${50 - 20 * Math.tan(a * Math.PI / 180)} M330 50L${fx} 190 M${ax} 50V215" stroke="#2563eb"/>` +
            `<path d="M${ax} 177H${ax + 13}V190"/>` +
            text(ax - 13, 38, 'A') + text(bx - 17, 112, 'B') + text(35, 183, 'C') +
            text(316, 38, 'D') + text(ex + 5, 111, 'E') + text(fx + 5, 184, 'F') + text(445, 112, 'H') + text(ax - 15, 213, 'K') +
            text(bx + 28, 112, a + '°') + text(fx - 53, 182, b + '°'));
    }

    // Parse a product/quotient of powers without executing user input.
    // The positive-exponent requirement applies to the submitted expression.
    function monomialMatches(input, expected) {
        try {
            const source = String(input).toLowerCase().replace(/[−–]/g, '-').replace(/\s+/g, '').replace(/[·×]/g, '*');
            const tokens = source.match(/[xyz]|\d+|[()*\/^+-]/g) || [];
            if (!source || source.length > 300 || tokens.join('') !== source) return false;
            let at = 0;
            const combine = (a, b, sign = 1) => ({ coefficient: sign === 1 ? a.coefficient * b.coefficient : a.coefficient / b.coefficient,
                powers: a.powers.map((v, i) => v + sign * b.powers[i]) });
            function atom() {
                const token = tokens[at++];
                let value;
                if (token === '(') { value = product(); if (tokens[at++] !== ')') throw Error(); }
                else if (/^[xyz]$/.test(token || '')) value = { coefficient: 1, powers: ['x', 'y', 'z'].map(v => Number(v === token)) };
                else if (/^\d+$/.test(token || '')) value = { coefficient: Number(token), powers: [0, 0, 0] };
                else throw Error();
                if (tokens[at] === '^') {
                    at++;
                    const exponent = tokens[at++];
                    if (!/^\d+$/.test(exponent || '') || Number(exponent) < 1 || Number(exponent) > 100) throw Error();
                    value = { coefficient: value.coefficient ** Number(exponent), powers: value.powers.map(v => v * Number(exponent)) };
                }
                return value;
            }
            function product() {
                let value = atom();
                while (at < tokens.length && tokens[at] !== ')') {
                    const token = tokens[at];
                    let sign = 1;
                    if (token === '*' || token === '/') { at++; sign = token === '/' ? -1 : 1; }
                    else if (!/^[xyz(\d]/.test(token)) throw Error();
                    value = combine(value, atom(), sign);
                }
                return value;
            }
            const value = product();
            return at === tokens.length && value.coefficient === 1 && value.powers.every((v, i) => v === expected[i]);
        } catch (_) { return false; }
    }

    function createMissions(random = Math.random) {
        const int = (a, b) => a + Math.floor(random() * (b - a + 1));
        const pick = values => values[int(0, values.length - 1)];
        const problem = (text, fields, solution, extra = {}) => ({ type: 'multi', text, fields, solution, ...extra });
        const missions = [];
        function add(title, topic, hints, generate) {
            const index = missions.length;
            missions.push({ title: `Question ${index + 1}: ${title}`, topic, points: points[index], examNumber: index + 1, hints,
                generateProblem() { return { ...generate(), points: points[index], examNumber: index + 1 }; } });
        }
        add('Exact Trig from a Right Triangle', 'trig', 'Find the missing leg with the Pythagorean theorem. Use opposite, adjacent, hypotenuse and reciprocals.', () => {
            const [o, a, h] = pick([[5, 12, 13], [8, 15, 17], [7, 24, 25], [20, 21, 29], [12, 35, 37]]);
            const values = [['sin', o, h], ['csc', h, o], ['cos', a, h], ['sec', h, a], ['tan', o, a], ['cot', a, o]];
            return problem('Find the exact values of all six trigonometric functions of θ in the figure. Show how you find the missing leg.',
                values.map(([id, n, d]) => ({ id, label: id + ' θ', answer: n / d, exact: true, validAnswers: [fraction(n, d)] })),
                `Adjacent leg = √(${h}² − ${o}²) = ${a}. ` + values.map(([id, n, d]) => id + ' θ = ' + fraction(n, d)).join('; ') + '.',
                { diagram: exactTriangle(o, h), parameters: { o, a, h } });
        });
        add('Solve Right Triangles', 'trig', 'Side a is opposite A; c is the hypotenuse. For two legs, A = arctan(a/b).', () => {
            const A = int(24, 65), c = int(12, 28), a = int(650, 1490) / 100, b = int(250, 620) / 100;
            return problem(`Angle C is 90°. (a) A = ${A}°, c = ${c}: find a and b. (b) a = ${a}, b = ${b}: find c and A. Round to one decimal place.`,
                [numeric('a', '(a) Side a', c * Math.sin(A * Math.PI / 180), 1), numeric('b', '(a) Side b', c * Math.cos(A * Math.PI / 180), 1),
                    numeric('c', '(b) Side c', Math.hypot(a, b), 1), numeric('angle', '(b) Angle A (degrees)', Math.atan2(a, b) * 180 / Math.PI, 1)],
                `(a) a = c sin A = ${round(c * Math.sin(A * Math.PI / 180), 1)}, b = c cos A = ${round(c * Math.cos(A * Math.PI / 180), 1)}. ` +
                `(b) c = √(a² + b²) = ${round(Math.hypot(a, b), 1)}, A = arctan(${a}/${b}) = ${round(Math.atan2(a, b) * 180 / Math.PI, 1)}°.`, { parameters: { A, c, a, b } });
        });
        add('Arc Length', 'geometry', 'Convert degrees to radians, then use s = rθ.', () => {
            const r = int(45, 145) / 10, degrees = int(85, 170), answer = r * degrees * Math.PI / 180;
            return problem(`Find arc length s for a circle of radius ${r} inches and central angle ${degrees}°. Round to three decimal places.`,
                [numeric('s', 'Arc length (inches)', answer)], `s = ${r}(${degrees}π/180) = ${round(answer)} inches.`, { parameters: { r, degrees } });
        });
        add('Wingtip Linear Speed', 'geometry', 'Convert feet and inches to feet, halve the wingspan, and multiply by the roll rate in rad/sec.', () => {
            const feet = pick([24, 28, 31, 34]), inches = pick([2, 5, 7, 9]), rate = pick([360, 450, 540, 630]), r = (feet + inches / 12) / 2;
            return problem(`An aircraft rolls at ${rate}°/sec. Its wingspan is ${feet} ft ${inches} in. Find the linear speed of one wingtip in ft/sec, to three decimal places.`,
                [numeric('fps', 'Linear speed (ft/sec)', r * rate * Math.PI / 180)],
                `r = (${feet} + ${inches}/12)/2 ft; ω = ${rate}π/180 rad/sec. v = rω = ${round(r * rate * Math.PI / 180)} ft/sec.`, { parameters: { feet, inches, rate } });
        });
        add('Radians to Degrees', 'geometry', 'Multiply radians by 180/π. The π cancels.', () => {
            const n = pick([3, 7, 9, 11]), d = pick([8, 10, 12, 16]);
            return problem(`Convert ${n}π/${d} radians to degrees.`, [numeric('degrees', 'Angle (degrees)', n * 180 / d)],
                `(${n}π/${d})(180/π) = ${round(n * 180 / d)}°.`, { parameters: { n, d } });
        });
        add('DMS to Decimal Degrees', 'geometry', 'Use D + M/60 + S/3600. A seconds value above 59 carries into minutes.', () => {
            const d = int(65, 155), m = int(15, 48), s = int(10, 75), value = d + m / 60 + s / 3600;
            return problem(`Convert ${d}° ${m}′ ${s}″ to decimal degrees, rounded to four decimal places. If needed, carry excess seconds into minutes.`,
                [numeric('decimal', 'Decimal degrees', value, 4)],
                `${s >= 60 ? `${s} seconds = 1 minute ${s - 60} seconds. ` : ''}${d} + ${m}/60 + ${s}/3600 = ${round(value, 4)}°.`, { parameters: { d, m, s } });
        });
        add('Degrees to Radians', 'geometry', 'Multiply degrees by π/180 and round only at the end.', () => {
            const degrees = int(320, 1590) / 10;
            return problem(`Convert ${degrees}° to radians, rounded to three decimal places.`, [numeric('radians', 'Radians', degrees * Math.PI / 180)],
                `${degrees}π/180 = ${round(degrees * Math.PI / 180)} radians.`, { parameters: { degrees } });
        });
        add('Areas from Diagrams', 'geometry', 'Read both bases and the perpendicular height. For three triangle sides, use the semiperimeter and Heron’s formula.', () => {
            const top = int(8, 15), extra = pick([6, 8, 10]), bottom = top + extra, h = int(85, 145) / 10;
            const slant = round(Math.hypot(h, extra / 2), 1), [a, b, c] = pick([[13, 17, 24], [9, 16, 20], [14, 19, 25], [10, 17, 21]]);
            const s = (a + b + c) / 2, area = Math.sqrt(s * (s - a) * (s - b) * (s - c));
            const diagram = svg(`(a) Trapezoid: bases ${top} and ${bottom} feet, perpendicular height ${h} feet, slanted sides ${slant} feet. (b) Triangle: sides ${a}, ${b}, ${c} feet.`,
                '<path d="M55 100L80 30H180L205 100Z" fill="#dbeafe"/><path d="M180 30H230V100H205" stroke-dasharray="5 4"/><path d="M217 30V43H230"/>' +
                text(18, 20, '(a)') + text(110, 23, top + ' ft') + text(105, 124, bottom + ' ft') + text(235, 70, h + ' ft') +
                text(15, 75, slant) + text(184, 65, slant) + '<path d="M85 220L140 147L325 220Z" fill="#dcfce7"/>' +
                text(18, 152, '(b)') + text(90, 177, a + ' ft') + text(235, 177, b + ' ft') + text(190, 238, c + ' ft'), 480, 260);
            return problem('Find the area of each figure to one decimal place. Dimensions are in feet; diagrams are not to scale.',
                [numeric('trapezoid', '(a) Trapezoid area (ft²)', (top + bottom) * h / 2, 1), numeric('triangle', '(b) Triangle area (ft²)', area, 1)],
                `(a) A = ½(${top} + ${bottom})(${h}) = ${round((top + bottom) * h / 2, 1)} ft². ` +
                `(b) s = (${a} + ${b} + ${c})/2 = ${s}; A = √(${s}(${s - a})(${s - b})(${s - c})) = ${round(area, 1)} ft².`,
                { diagram, parameters: { top, bottom, h, a, b, c } });
        });
        add('Union and Intersection', 'algebra', 'Draw the intervals. Track each endpoint separately for the union and the overlap.', () => {
            const a = int(-7, -2), b = int(1, 4), c = int(6, 9), d = int(11, 15), reversed = random() < 0.5;
            const A = reversed ? `[${b}, ${d})` : `(${a}, ${c}]`, B = reversed ? `(${a}, ${c}]` : `[${b}, ${d})`;
            return problem(`Let A = ${A} and B = ${B}. Find A ∪ B and A ∩ B in interval notation.`,
                [{ id: 'union', label: 'A ∪ B', validAnswers: [`(${a}, ${d})`] }, { id: 'intersection', label: 'A ∩ B', validAnswers: [`[${b}, ${c}]`] }],
                `The combined interval is (${a}, ${d}); the shared interval is [${b}, ${c}].`, { parameters: { a, b, c, d, reversed } });
        });
        add('Sector Area', 'geometry', 'Convert θ to radians and use A = ½r²θ.', () => {
            const r = int(23, 85) / 10, degrees = int(35, 145), area = r * r * degrees * Math.PI / 360;
            return problem(`Find the area of a sector with radius ${r} ft and central angle ${degrees}°. Round to three decimal places.`,
                [numeric('area', 'Sector area (ft²)', area)], `A = ½(${r})²(${degrees}π/180) = ${round(area)} ft².`, { parameters: { r, degrees } });
        });
        add('Simplify Exponents', 'algebra', 'Subtract denominator exponents from numerator exponents, then multiply by the outside power. Move negative powers across the fraction bar.', () => {
            const upper = [int(3, 6), int(1, 3), -int(1, 3)], lower = [int(1, 2), -int(1, 3), int(2, 5)], n = pick([2, 3, 4]);
            const exponents = upper.map((v, i) => (v - lower[i]) * n), result = `x^${exponents[0]}y^${exponents[1]}/z^${-exponents[2]}`;
            return problem(`Simplify ((x^${upper[0]} y^${upper[1]} z^${upper[2]}) / (x^${lower[0]} y^${lower[1]} z^${lower[2]}))^${n}. Assume variables are nonzero. Enter the complete expression using positive exponents only.`,
                [{ id: 'expression', label: 'Simplified expression (use ^ for powers)', monomial: exponents }],
                `Subtract exponents first: x^${upper[0] - lower[0]} y^${upper[1] - lower[1]} z^${upper[2] - lower[2]}. Raise each power to ${n}; with positive exponents the result is ${result}.`,
                { parameters: { upper, lower, n }, result });
        });
        add('Quadratic Equation', 'algebra', 'Use the quadratic formula and both signs. Keep the radical until the last step.', () => {
            const b = pick([-13, -11, -7, 5, 9]), delta = pick([5, 13, 17, 21]), c = (b * b - delta) / 4;
            const low = (-b - Math.sqrt(delta)) / 2, high = (-b + Math.sqrt(delta)) / 2;
            return problem(`Solve x²${signed(b)}x${signed(c)} = 0. Show the quadratic formula on paper; enter the smaller and larger roots to three decimal places.`,
                [numeric('low', 'Smaller root', low), numeric('high', 'Larger root', high)],
                `b² − 4ac = ${delta}. x = (${-b} ± √${delta})/2, so x ≈ ${round(low)} or ${round(high)}.`, { parameters: { b, c, delta } });
        });
        add('Rational Equation', 'algebra', 'State both restrictions. Clear denominators with their product, keeping the sign on the second fraction.', () => {
            let p, q, u, k, denominator;
            do { p = int(1, 4); q = pick([-7, -5, 5, 7]); u = int(0, 3); k = pick([-4, -3, -1, 1, 3, 4]); denominator = u + p + k; } while (denominator === 0);
            const numerator = (u + p) * q + k * p, x = numerator / denominator;
            return problem(`Solve (x${u ? signed(u) : ''})/${factor(p)}${signed(k)}/${factor(q)} = 1. Enter the two excluded values and the solution. Use fractions or three decimal places.`,
                [numeric('excluded1', 'Excluded value from first denominator', p, 0), numeric('excluded2', 'Excluded value from second denominator', q, 0), numeric('x', 'Solution x', x)],
                `Exclude x = ${p} and x = ${q}. After subtracting 1, (${u + p})/${factor(p)}${signed(k)}/${factor(q)} = 0. ` +
                `Clear denominators: ${u + p}${factor(q)}${signed(k)}${factor(p)} = 0. Thus x = ${fraction(numerator, denominator)} ≈ ${round(x)}, which is allowed.`,
                { parameters: { p, q, u, k } });
        });
        add('Compound Interest from Ages', 'applications', 'Elapsed years = withdrawal age − investment age. Quarterly means n = 4.', () => {
            const start = int(20, 29), end = int(62, 69), P = pick([650, 950, 1250, 1750]), rate = pick([4.2, 4.8, 5.2, 5.8]), n = 4, t = end - start;
            const balance = P * (1 + rate / 100 / n) ** (n * t);
            return problem(`At age ${start}, a person invests $${P} at ${rate}% interest compounded quarterly. What balance will be available at age ${end}? Use A = P(1 + r/n)^(nt). Use the exam's default of three decimal places.`,
                [numeric('balance', 'Balance ($)', balance)],
                `t = ${end} − ${start} = ${t} years. A = ${P}(1 + ${rate / 100}/4)^(4·${t}) = $${balance.toFixed(3)}.`, { parameters: { start, end, P, rate, n } });
        });
        add('Distance, Midpoint and Line', 'algebra', 'Use distance and midpoint formulas, then slope and point-slope form.', () => {
            const x1 = int(-8, -2), y1 = int(4, 12), dx = int(9, 18), dy = -int(4, 11), x2 = x1 + dx, y2 = y1 + dy;
            const slope = fraction(dy, dx), intercept = fraction(y1 * dx - dy * x1, dx), line = `y=${slope}x${Number(intercept.split('/')[0]) < 0 ? '' : '+'}${intercept}`;
            return problem(`For P(${x1}, ${y1}) and Q(${x2}, ${y2}), find the distance PQ, midpoint of PQ, and equation of line PQ. Round distance to three decimal places.`,
                [numeric('distance', 'Distance PQ', Math.hypot(dx, dy)), numeric('mx', 'Midpoint x', (x1 + x2) / 2), numeric('my', 'Midpoint y', (y1 + y2) / 2),
                    { id: 'line', label: 'Equation of line PQ', validAnswers: [line, `y-${y1}=${slope}(x${signed(-x1)})`] }],
                `PQ = √(${dx}² + (${dy})²) = ${round(Math.hypot(dx, dy))}. Midpoint = (${(x1 + x2) / 2}, ${(y1 + y2) / 2}). ` +
                `Slope = ${slope}; y − ${y1} = (${slope})(x − (${x1})), so ${line}.`, { parameters: { x1, y1, x2, y2 } });
        });
        add('Parallel Lines and a Perpendicular', 'geometry', 'Use a supplementary angle at E. At A, combine the parallel-line angle with AK perpendicular to the parallels.', () => {
            const a = int(34, 55), b = int(65, 81);
            return problem(`AD, BE and CF are parallel, and AK is perpendicular to CF. ∠ABH = ${a}° and ∠DFC = ${b}°. Find ∠DEH and ∠CAK.`,
                [numeric('deh', '∠DEH (degrees)', 180 - b, 0), numeric('cak', '∠CAK (degrees)', 90 - a, 0)],
                `Corresponding angles give ∠DEB = ${b}°. Therefore ∠DEH = 180° − ${b}° = ${180 - b}°. ` +
                `The left transversal makes ${a}° with a parallel; AK makes 90°, so ∠CAK = 90° − ${a}° = ${90 - a}°.`,
                { diagram: parallelDiagram(a, b), parameters: { a, b } });
        });
        add('Logarithmic to Exponential Form', 'applications', 'log_b(kx) = m means b^m = kx. Then divide by k.', () => {
            const b = pick([2, 3, 4, 5]), k = pick([2, 3, 5]), m = pick([2, 3, 4]);
            return problem(`Write log_${b}(${k}x) = ${m} in exponential form, then solve for x to two decimal places.`,
                [{ id: 'form', label: 'Exponential equation (use ^)', validAnswers: [`${b}^${m}=${k}x`, `${k}x=${b}^${m}`] }, numeric('x', 'x', b ** m / k, 2)],
                `${b}^${m} = ${k}x. Thus x = ${b ** m}/${k} = ${(b ** m / k).toFixed(2)}.`, { parameters: { b, k, m } });
        });
        add('Exponential to Logarithmic Form', 'applications', 'b^x = N means x = log_b(N). Use change of base to evaluate.', () => {
            const b = pick([3, 4, 6, 7]), N = pick([45, 85, 125, 175, 225]);
            return problem(`Write ${b}^x = ${N} in logarithmic form, then solve for x to two decimal places.`,
                [{ id: 'form', label: 'Logarithmic equation (example: x=log_3(45))', validAnswers: [`x=log_${b}(${N})`, `log_${b}(${N})=x`, `x=log(${N})/log(${b})`, `x=ln(${N})/ln(${b})`] }, numeric('x', 'x', Math.log(N) / Math.log(b), 2)],
                `x = log_${b}(${N}) = ln(${N})/ln(${b}) ≈ ${(Math.log(N) / Math.log(b)).toFixed(2)}.`, { parameters: { b, N } });
        });
        add('Aircraft Descent Angle', 'trig', 'One nautical mile is 6076 ft of forward travel. Use inverse tangent of altitude loss divided by forward distance.', () => {
            const loss = pick([350, 425, 550, 625, 700]), angle = Math.atan(loss / 6076) * 180 / Math.PI;
            return problem(`An aircraft loses ${loss} feet of altitude for each nautical mile of forward travel. Find the descent angle to one decimal place. Use 1 nautical mile = 6076 ft.`,
                [numeric('angle', 'Descent angle (degrees)', angle, 1)], `θ = arctan(${loss}/6076) = ${round(angle, 1)}°.`, { parameters: { loss } });
        });
        add('Bearing and Distance to an Airport', 'trig', 'Reverse the position offsets to point toward the airport. Bearings are measured from north or south.', () => {
            const ew = pick([-1, 1]) * pick([18, 28, 36, 48]), ns = pick([-1, 1]) * pick([12, 16, 22, 32]);
            const distance = Math.hypot(ew, ns), angle = Math.atan2(Math.abs(ew), Math.abs(ns)) * 180 / Math.PI;
            const heading = (Math.atan2(-ew, -ns) * 180 / Math.PI + 360) % 360;
            return problem(`You are ${Math.abs(ew)} miles ${ew < 0 ? 'west' : 'east'} and ${Math.abs(ns)} miles ${ns < 0 ? 'south' : 'north'} of an airport. Find the direct bearing and distance to the airport. Round to three decimal places.`,
                [{ id: 'bearing', label: 'Bearing to the airport', answer: heading, bearing: true, tolerance: 0.0005 }, numeric('distance', 'Distance (miles)', distance)],
                `Reverse both offsets to return. Bearing = ${ns < 0 ? 'N' : 'S'} ${round(angle)}° ${ew < 0 ? 'E' : 'W'} ` +
                `(heading ${round(heading)}°). Distance = √(${ew}² + ${ns}²) = ${round(distance)} miles.`, { parameters: { ew, ns } });
        });
        add('Vector Sum, Magnitude and Direction', 'trig', 'Add components. Use the Pythagorean theorem for magnitude and adjust the direction to 0°–360°.', () => {
            const ux = int(6, 14), uy = int(4, 11), vx = -int(17, 29), vy = -int(1, 3), x = ux + vx, y = uy + vy;
            const magnitude = Math.hypot(x, y), angle = (Math.atan2(y, x) * 180 / Math.PI + 360) % 360;
            return problem(`Let u = ⟨${ux}, ${uy}⟩ and v = ⟨${vx}, ${vy}⟩. Find r = u + v, ‖r‖, and θr from the positive x-axis. Round magnitude and angle to one decimal place.`,
                [numeric('x', 'r x-component', x, 0), numeric('y', 'r y-component', y, 0), numeric('magnitude', '‖r‖', magnitude, 1), numeric('angle', 'θr (degrees)', angle, 1)],
                `r = ⟨${x}, ${y}⟩; ‖r‖ = √(${x}² + ${y}²) = ${round(magnitude, 1)}. The resultant is in Quadrant II, so θr = ${round(angle, 1)}°.`,
                { parameters: { ux, uy, vx, vy } });
        });
        return missions;
    }
    return { createMissions, monomialMatches, parallelDiagram, points, totalPoints: points.reduce((a, b) => a + b, 0) };
});
