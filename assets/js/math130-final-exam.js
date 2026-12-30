/* Skill-based practice for the Math 130 final review. Each generator varies its numbers and, where useful, its setup. */
(function (root, factory) {
    const diagrams = typeof module === 'object' && module.exports ? require('./math130-final-diagrams.js') : root.Math130FinalDiagrams;
    const api = factory(diagrams);
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.Math130FinalExam = api;
})(typeof window === 'undefined' ? globalThis : window, function (D) {
    'use strict';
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
    const RAD = Math.PI / 180;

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

    // Angles on the parallel-lines figure, as functions of the acute angle each transversal makes with the parallels.
    // kind: 'acute' equals that angle, 'supp' is 180° minus it, 'comp' is 90° minus it (right triangle ACK).
    const PARALLEL_ANGLES = {
        left: { ABH: 'acute', ACK: 'acute', CBE: 'supp', BAD: 'supp', CAK: 'comp' },
        right: { DFC: 'acute', DEB: 'acute', FEH: 'acute', DEH: 'supp', ADE: 'supp' }
    };
    // Angles that can be given: their value labels sit clear of the other lines in the figure.
    const PARALLEL_GIVENS = { left: ['ACK', 'CBE'], right: ['DFC', 'DEB', 'FEH'] };
    const angleValue = (kind, acute) => kind === 'acute' ? acute : kind === 'supp' ? 180 - acute : 90 - acute;

    function createMissions(random = Math.random) {
        const int = (a, b) => a + Math.floor(random() * (b - a + 1));
        const pick = values => values[int(0, values.length - 1)];
        const sign = () => random() < 0.5 ? -1 : 1;
        const problem = (text, fields, solution, extra = {}) => ({ type: 'multi', text, fields, solution, ...extra });
        const missions = [];
        function add(id, title, topic, hints, generate) {
            missions.push({ id, title, topic, hints, generateProblem: () => ({ ...generate(), skill: id }) });
        }

        // Trigonometry, right triangles, bearings and vectors
        add('exact-trig', 'Exact Trig from a Right Triangle', 'trig', 'Find the missing side with the Pythagorean theorem. Measure opposite and adjacent from θ; csc, sec and cot are the reciprocals of sin, cos and tan.', () => {
            const [s1, s2, h] = pick([[5, 12, 13], [8, 15, 17], [7, 24, 25], [20, 21, 29], [12, 35, 37], [28, 45, 53], [33, 56, 65], [16, 63, 65]]);
            const [o, a] = random() < 0.5 ? [s1, s2] : [s2, s1], missing = pick(['adjacent', 'opposite', 'hypotenuse']);
            const values = [['sin', o, h], ['csc', h, o], ['cos', a, h], ['sec', h, a], ['tan', o, a], ['cot', a, o]];
            const first = missing === 'hypotenuse' ? `Hypotenuse = √(${o}² + ${a}²) = ${h}.` :
                missing === 'adjacent' ? `Adjacent leg = √(${h}² − ${o}²) = ${a}.` : `Opposite leg = √(${h}² − ${a}²) = ${o}.`;
            return problem('Find the exact values of all six trigonometric functions of θ in the figure. Show how you find the missing side.',
                values.map(([id, n, d]) => ({ id, label: id + ' θ', answer: n / d, exact: true, validAnswers: [fraction(n, d)] })),
                first + ' ' + values.map(([id, n, d]) => id + ' θ = ' + fraction(n, d)).join('; ') + '.',
                { diagram: D.exactTriangle(o, h, missing), figureRequired: true, parameters: { o, a, h, missing } });
        });
        add('right-triangles', 'Solve Right Triangles', 'trig', 'Side a is opposite A; c is the hypotenuse. For two legs, A = arctan(a/b).', () => {
            const A = int(24, 65), c = int(17, 30), a = int(650, 1490) / 100, b = int(260, 620) / 100;
            const sideA = c * Math.sin(A * RAD), sideB = c * Math.cos(A * RAD), hyp = Math.hypot(a, b), angle = Math.atan2(a, b) / RAD;
            return problem(`Angle C is 90°. (a) A = ${A}°, c = ${c}: find a and b. (b) a = ${a}, b = ${b}: find c and A. Round to one decimal place.`,
                [numeric('a', '(a) Side a', sideA, 1), numeric('b', '(a) Side b', sideB, 1), numeric('c', '(b) Side c', hyp, 1), numeric('angle', '(b) Angle A (degrees)', angle, 1)],
                `(a) a = c sin A = ${round(sideA, 1)}, b = c cos A = ${round(sideB, 1)}. (b) c = √(a² + b²) = ${round(hyp, 1)}, A = arctan(${a}/${b}) = ${round(angle, 1)}°.`,
                { diagram: D.pair(
                    D.triangle({ opposite: sideA, hypotenuse: c, abc: true, caption: `(a) A = ${A}°; c = ${c}. Find a and b.` }),
                    D.triangle({ opposite: a, adjacent: b, abc: true, caption: `(b) a = ${a}; b = ${b}. Find c and A.` })),
                parameters: { A, c, a, b } });
        });
        add('descent', 'Aircraft Descent Angle', 'trig', 'Draw the right triangle: altitude lost is opposite the descent angle and forward travel is adjacent. Use inverse tangent, with both distances in feet.', () => {
            const loss = 30 * int(11, 26), angle = Math.atan(loss / 6076) / RAD;
            return problem(`An aircraft loses ${loss} feet of altitude for each nautical mile of forward travel. Find the descent angle to one decimal place. Use 1 nautical mile = 6076 ft.`,
                [numeric('angle', 'Descent angle (degrees)', angle, 1)], `θ = arctan(${loss}/6076) = ${round(angle, 1)}°.`,
                { diagram: D.descent(loss, 1, 'nautical mile'), parameters: { loss } });
        });
        add('bearing', 'Bearing and Distance to an Airport', 'trig', 'Sketch your position and the airport. A quadrant bearing starts at N or S and turns toward E or W; the distance is the hypotenuse.', () => {
            const ew = sign() * pick([18, 24, 28, 36, 42, 48]), ns = sign() * pick([12, 16, 20, 22, 32]);
            const distance = Math.hypot(ew, ns), angle = Math.atan2(Math.abs(ew), Math.abs(ns)) / RAD;
            const heading = (Math.atan2(-ew, -ns) / RAD + 360) % 360;
            return problem(`You are ${Math.abs(ew)} miles ${ew < 0 ? 'west' : 'east'} and ${Math.abs(ns)} miles ${ns < 0 ? 'south' : 'north'} of an airport. Find the direct bearing and distance from your position to the airport. Round to one decimal place.`,
                [{ id: 'bearing', label: 'Bearing to the airport', answer: heading, bearing: true, tolerance: 0.05 }, numeric('distance', 'Distance (miles)', distance, 1)],
                `From your position the airport is ${Math.abs(ew)} mi ${ew < 0 ? 'east' : 'west'} and ${Math.abs(ns)} mi ${ns < 0 ? 'north' : 'south'}. ` +
                `The angle from the ${ns < 0 ? 'north' : 'south'} axis is arctan(${Math.abs(ew)}/${Math.abs(ns)}) = ${round(angle, 1)}°, so the bearing is ${ns < 0 ? 'N' : 'S'} ${round(angle, 1)}° ${ew < 0 ? 'E' : 'W'} ` +
                `(heading ${round(heading, 1)}°). Distance = √(${Math.abs(ew)}² + ${Math.abs(ns)}²) = ${round(distance, 1)} miles.`,
                { diagram: D.bearing(ew, ns), parameters: { ew, ns } });
        });
        add('vectors', 'Vector Sum, Magnitude and Direction', 'trig', 'Add components. Use the Pythagorean theorem for magnitude. Find the reference angle, then place θ in the resultant’s quadrant, between 0° and 360°.', () => {
            let ux, uy, vx, vy, x, y;
            do {
                ux = sign() * int(4, 14); uy = sign() * int(2, 11); vx = sign() * int(5, 21); vy = sign() * int(1, 9);
                x = ux + vx; y = uy + vy;
            } while (x === 0 || y === 0);
            const magnitude = Math.hypot(x, y), angle = (Math.atan2(y, x) / RAD + 360) % 360, reference = Math.atan(Math.abs(y / x)) / RAD;
            const quadrant = x > 0 ? (y > 0 ? 'I' : 'IV') : (y > 0 ? 'II' : 'III');
            const rule = { I: 'θr equals the reference angle', II: 'θr = 180° − reference angle', III: 'θr = 180° + reference angle', IV: 'θr = 360° − reference angle' }[quadrant];
            return problem(`Let u = ⟨${ux}, ${uy}⟩ and v = ⟨${vx}, ${vy}⟩. Find r = u + v, ‖r‖, and θr, measured counterclockwise from the positive x-axis (0° to 360°). Round magnitude and angle to one decimal place.`,
                [numeric('x', 'r x-component', x, 0), numeric('y', 'r y-component', y, 0), numeric('magnitude', '‖r‖', magnitude, 1), numeric('angle', 'θr (degrees)', angle, 1)],
                `r = ⟨${ux} + (${vx}), ${uy} + (${vy})⟩ = ⟨${x}, ${y}⟩; ‖r‖ = √(${x}² + ${y}²) = ${round(magnitude, 1)}. ` +
                `The reference angle is arctan(${Math.abs(y)}/${Math.abs(x)}) = ${round(reference, 1)}°. The resultant is in Quadrant ${quadrant}, so ${rule}: θr = ${round(angle, 1)}°.`,
                { diagram: D.vectors([ux, uy], [vx, vy]), parameters: { ux, uy, vx, vy } });
        });

        // Angles, circles, speed and geometry
        add('arc-length', 'Arc Length', 'geometry', 'Convert degrees to radians, then use s = rθ.', () => {
            const r = int(45, 145) / 10, degrees = int(85, 170), answer = r * degrees * RAD;
            return problem(`Find arc length s for a circle of radius ${r} inches and central angle ${degrees}°. Round to three decimal places.`,
                [numeric('s', 'Arc length (inches)', answer)], `s = ${r}(${degrees}π/180) = ${round(answer)} inches.`,
                { diagram: D.arc({ degrees, caption: `Radius ${r} in; central angle ${degrees}°. Find arc length s.` }), parameters: { r, degrees } });
        });
        add('angular-speed', 'Linear Speed of a Rotating Tip', 'geometry', 'The radius runs from the center of rotation to the tip: halve a full span or diameter, but not a single blade length. Convert the rate to radians per second, then use v = rω.', () => {
            const context = pick(['roll', 'propeller', 'rotor', 'turbine']);
            let text, radius, omega, setup, diagram;
            if (context === 'roll') {
                const feet = pick([24, 28, 31, 34, 36]), inches = pick([2, 5, 7, 9, 10]), rate = pick([180, 270, 360, 420, 540, 900]);
                radius = (feet + inches / 12) / 2; omega = rate * RAD;
                text = `An aerobatic aircraft rolls at ${rate}° per second. Its wingspan, measured from wingtip to wingtip, is ${feet} ft ${inches} in. Find the linear speed of one wingtip in ft/sec.`;
                setup = `r = (${feet} + ${inches}/12)/2 ft, half the wingspan; ω = ${rate}π/180 rad/sec.`;
                diagram = D.rotation(`${feet} ft ${inches} in`, `${rate}°/sec`, { tip: 'wingtip' });
            } else if (context === 'turbine') {
                const length = pick([115, 128, 135, 148, 160]), rpm = pick([10, 12, 14, 15, 16]);
                radius = length; omega = rpm * 2 * Math.PI / 60;
                text = `Each blade of a wind turbine is ${length} ft long, measured from the center of the hub to the tip, and the rotor turns at ${rpm} revolutions per minute. Find the linear speed of a blade tip in ft/sec.`;
                setup = `r = ${length} ft, the full blade length; ω = ${rpm}(2π)/60 rad/sec.`;
                diagram = D.rotation(`${length} ft`, `${rpm} rev/min`, { radiusGiven: true, tip: 'blade tip' });
            } else {
                const propeller = context === 'propeller';
                const feet = propeller ? pick([5, 6]) : pick([26, 33, 36, 40, 44]), inches = propeller ? pick([4, 8, 10]) : 0;
                const rpm = propeller ? pick([2100, 2200, 2300, 2400, 2500]) : pick([240, 280, 300, 320]);
                radius = (feet + inches / 12) / 2; omega = rpm * 2 * Math.PI / 60;
                const span = inches ? `${feet} ft ${inches} in` : `${feet} ft`;
                text = propeller ? `An airplane propeller measures ${span} from tip to tip and turns at ${rpm} revolutions per minute. Find the linear speed of a blade tip in ft/sec.` :
                    `A helicopter’s main rotor turns at ${rpm} revolutions per minute. The rotor disk is ${span} in diameter. Find the linear speed of a blade tip in ft/sec.`;
                setup = `r = ${inches ? `(${feet} + ${inches}/12)/2` : `${feet}/2`} ft, half the tip-to-tip distance; ω = ${rpm}(2π)/60 rad/sec.`;
                diagram = D.rotation(span, `${rpm} rev/min`, { tip: 'blade tip' });
            }
            const speed = radius * omega;
            return problem(text + ' Round to three decimal places.', [numeric('speed', 'Linear speed (ft/sec)', speed)],
                `${setup} v = rω = ${round(speed)} ft/sec.`, { diagram, parameters: { context, radius, omega } });
        });
        add('rad-to-deg', 'Radians to Degrees', 'geometry', 'Multiply radians by 180/π. The π cancels.', () => {
            const n = pick([3, 7, 9, 11]), d = pick([8, 10, 12, 16]);
            return problem(`Convert ${n}π/${d} radians to degrees.`, [numeric('degrees', 'Angle (degrees)', n * 180 / d)],
                `(${n}π/${d})(180/π) = ${round(n * 180 / d)}°.`, { parameters: { n, d } });
        });
        add('dms', 'DMS to Decimal Degrees', 'geometry', 'Use D + M/60 + S/3600: one minute is 1/60 of a degree and one second is 1/3600 of a degree.', () => {
            const d = int(65, 155), m = int(10, 44), s = int(10, 79), value = d + m / 60 + s / 3600;
            return problem(`Convert ${d}° ${m}′ ${s}″ to decimal degrees, rounded to four decimal places.`,
                [numeric('decimal', 'Decimal degrees', value, 4)],
                `${s >= 60 ? `${s} seconds = 1 minute ${s - 60} seconds, but the formula handles this directly. ` : ''}${d} + ${m}/60 + ${s}/3600 = ${round(value, 4)}°.`, { parameters: { d, m, s } });
        });
        add('deg-to-rad', 'Degrees to Radians', 'geometry', 'Multiply degrees by π/180 and round only at the end.', () => {
            const degrees = int(620, 1750) / 10;
            return problem(`Convert ${degrees}° to radians, rounded to three decimal places.`, [numeric('radians', 'Radians', degrees * RAD)],
                `${degrees}π/180 = ${round(degrees * RAD)} radians.`, { parameters: { degrees } });
        });
        add('sector-area', 'Sector Area', 'geometry', 'Convert θ to radians and use A = ½r²θ.', () => {
            const r = int(35, 85) / 10, degrees = int(35, 145), area = r * r * degrees * Math.PI / 360;
            return problem(`Find the area of a sector with radius ${r} ft and central angle ${degrees}°. Round to three decimal places.`,
                [numeric('area', 'Sector area (ft²)', area)], `A = ½(${r})²(${degrees}π/180) = ${round(area)} ft².`,
                { diagram: D.arc({ degrees, sector: true, caption: `Radius ${r} ft; central angle ${degrees}°. Find sector area.` }), parameters: { r, degrees } });
        });
        add('areas', 'Areas from Diagrams', 'geometry', 'Read both bases and the perpendicular height. For three triangle sides, use the semiperimeter and Heron’s formula.', () => {
            const top = int(8, 15), extra = pick([6, 8, 10]), bottom = top + extra, h = int(85, 140) / 10;
            const offset = extra * .35, slant = round(Math.hypot(h, offset), 1), rightSlant = round(Math.hypot(h, extra - offset), 1);
            const [a, b, c] = pick([[13, 17, 24], [9, 16, 20], [14, 19, 25], [10, 17, 21]]);
            const s = (a + b + c) / 2, area = Math.sqrt(s * (s - a) * (s - b) * (s - c));
            const diagram = D.pair(D.trapezoid(top, bottom, h, 'ft', { left: slant, right: rightSlant, offset }), D.heron(a, b, c, 'ft', false));
            return problem('Find the area of each figure to one decimal place. Dimensions are in feet; diagrams are not to scale.',
                [numeric('trapezoid', '(a) Trapezoid area (ft²)', (top + bottom) * h / 2, 1), numeric('triangle', '(b) Triangle area (ft²)', area, 1)],
                `(a) A = ½(${top} + ${bottom})(${h}) = ${round((top + bottom) * h / 2, 1)} ft². ` +
                `(b) s = (${a} + ${b} + ${c})/2 = ${s}; A = √(${s}(${s - a})(${s - b})(${s - c})) = ${round(area, 1)} ft².`,
                { diagram, figureRequired: true, parameters: { top, bottom, h, a, b, c, offset, slant, rightSlant } });
        });
        add('parallel-lines', 'Parallel Lines and a Perpendicular', 'geometry', 'Each transversal meets all three parallels at the same acute angle. Angles on a straight line sum to 180°, and AK makes a right angle with the parallels.', () => {
            const acute = { left: int(38, 58), right: int(62, 76) };
            const chosen = {};
            for (const side of ['left', 'right']) {
                const names = Object.keys(PARALLEL_ANGLES[side]), given = pick(PARALLEL_GIVENS[side]), asked = pick(names.filter(name => name !== given));
                chosen[side] = { given, asked, givenValue: angleValue(PARALLEL_ANGLES[side][given], acute[side]), answer: angleValue(PARALLEL_ANGLES[side][asked], acute[side]) };
            }
            const explain = (side, label) => {
                const { given, asked, givenValue, answer } = chosen[side], x = acute[side];
                const givenKind = PARALLEL_ANGLES[side][given], askedKind = PARALLEL_ANGLES[side][asked];
                const start = givenKind === 'acute' ? `∠${given} = ${x}° is the acute angle the ${label} transversal makes with each parallel` :
                    givenKind === 'supp' ? `∠${given} = ${givenValue}° lies on a straight line with the acute angle, so that angle is 180° − ${givenValue}° = ${x}°` :
                        `triangle ACK has a right angle at K, so ∠ACK = 90° − ${givenValue}° = ${x}°, the acute angle of the ${label} transversal`;
                const finish = askedKind === 'acute' ? `∠${asked} = ${x}° (corresponding or alternate angles)` :
                    askedKind === 'supp' ? `∠${asked} = 180° − ${x}° = ${answer}° (a straight angle)` : `∠${asked} = 90° − ${x}° = ${answer}° (triangle ACK has a right angle at K)`;
                return `${start}. Therefore ${finish}.`;
            };
            const order = random() < 0.5 ? ['left', 'right'] : ['right', 'left'];
            const givens = order.map(side => `∠${chosen[side].given} = ${chosen[side].givenValue}°`).join(' and ');
            return problem(`AD, BE and CF are parallel, and AK is perpendicular to CF. ${givens}. Find ∠${chosen[order[0]].asked} and ∠${chosen[order[1]].asked}.`,
                order.map((side, i) => numeric('angle' + (i + 1), `∠${chosen[side].asked} (degrees)`, chosen[side].answer, 0)),
                order.map(side => explain(side, side)).join(' '),
                { diagram: D.parallel(acute.left, acute.right, order.map(side => [chosen[side].given, chosen[side].givenValue])), figureRequired: true,
                    parameters: { a: acute.left, b: acute.right, chosen, order } });
        });

        // Algebra, functions and coordinates
        add('intervals', 'Union and Intersection', 'algebra', 'Draw both intervals on one number line. Track each endpoint and its bracket separately for the union and the overlap.', () => {
            const p = [int(-9, -3), int(-1, 4), int(5, 9), int(10, 15)], nested = random() < 0.35;
            const make = ([lo, hi]) => ({ lo, hi, lc: random() < 0.5, hc: random() < 0.5 });
            let [A, B] = (nested ? [[p[0], p[3]], [p[1], p[2]]] : [[p[0], p[2]], [p[1], p[3]]]).map(make);
            if (random() < 0.5) [A, B] = [B, A];
            const show = s => `${s.lc ? '[' : '('}${s.lo}, ${s.hi}${s.hc ? ']' : ')'}`;
            const lowLeft = A.lo < B.lo ? A : B, highLeft = A.lo < B.lo ? B : A, lowRight = A.hi < B.hi ? A : B, highRight = A.hi < B.hi ? B : A;
            const union = { lo: lowLeft.lo, lc: lowLeft.lc, hi: highRight.hi, hc: highRight.hc };
            const intersection = { lo: highLeft.lo, lc: highLeft.lc, hi: lowRight.hi, hc: lowRight.hc };
            return problem(`Let A = ${show(A)} and B = ${show(B)}. Find A ∪ B and A ∩ B in interval notation.`,
                [{ id: 'union', label: 'A ∪ B', validAnswers: [show(union)] }, { id: 'intersection', label: 'A ∩ B', validAnswers: [show(intersection)] }],
                `The union runs from the smaller left endpoint to the larger right endpoint: A ∪ B = ${show(union)}. ` +
                `The intersection runs from the larger left endpoint to the smaller right endpoint: A ∩ B = ${show(intersection)}. ` +
                'Each endpoint keeps the bracket from the interval it comes from.', { parameters: { A, B, union, intersection, nested } });
        });
        add('exponents', 'Simplify Exponents', 'algebra', 'Subtract denominator exponents from numerator exponents, then multiply by the outside power. Move negative powers across the fraction bar.', () => {
            const upper = [int(5, 8), int(1, 3), -int(1, 3)], lower = [int(1, 2), -int(1, 3), int(2, 5)], n = pick([2, 3, 4]);
            const exponents = upper.map((v, i) => (v - lower[i]) * n), result = `x^${exponents[0]}y^${exponents[1]}/z^${-exponents[2]}`;
            return problem(`Simplify ((x^${upper[0]} y^${upper[1]} z^${upper[2]}) / (x^${lower[0]} y^${lower[1]} z^${lower[2]}))^${n}. Assume variables are nonzero. Enter the complete expression using positive exponents only.`,
                [{ id: 'expression', label: 'Simplified expression (use ^ for powers)', monomial: exponents }],
                `Subtract exponents first: x^${upper[0] - lower[0]} y^${upper[1] - lower[1]} z^${upper[2] - lower[2]}. Raise each power to ${n}; with positive exponents the result is ${result}.`,
                { parameters: { upper, lower, n }, result });
        });
        add('quadratic', 'Quadratic Equation', 'algebra', 'Use the quadratic formula and both signs. Keep the radical until the last step.', () => {
            const b = -pick([5, 7, 11, 13, 15]), delta = pick([5, 13, 17, 21]), c = (b * b - delta) / 4;
            const low = (-b - Math.sqrt(delta)) / 2, high = (-b + Math.sqrt(delta)) / 2;
            return problem(`Solve x²${signed(b)}x${signed(c)} = 0. Show your work on paper; enter the smaller and larger roots to three decimal places.`,
                [numeric('low', 'Smaller root', low), numeric('high', 'Larger root', high)],
                `b² − 4ac = ${delta}. x = (${-b} ± √${delta})/2, so x ≈ ${round(low)} or ${round(high)}.`, { parameters: { b, c, delta } });
        });
        add('rational-equation', 'Rational Equation', 'algebra', 'State both restrictions first. Multiply every term by the product of the denominators, solve, and check the solution against the restrictions.', () => {
            let p, q, u, k;
            do {
                p = pick([-5, -3, -2, 2, 3, 4, 5]); q = pick([-7, -6, -5, -3, 3, 5, 7]); u = pick([0, 0, 1, 2, -1, -3]); k = pick([-3, -2, -1, 1, 2, 4]);
            } while (p === q || u + p === 0 || u + p + k === 0);
            const numerator = (u + p) * q + k * p, denominator = u + p + k, x = numerator / denominator;
            const top = u === 0 ? 'x' : `(x${signed(u)})`, second = `${k < 0 ? '−' : '+'} ${Math.abs(k)}/${factor(q)}`;
            return problem(`Solve ${top}/${factor(p)} ${second} = 1. Show your work on paper, then enter the solution as a fraction or to three decimal places.`,
                [numeric('x', 'Solution x', x)],
                `Exclude x = ${p} and x = ${q}. Multiply every term by ${factor(p)}${factor(q)}: ${top}${factor(q)} ${k < 0 ? '−' : '+'} ${Math.abs(k) === 1 ? '' : Math.abs(k)}${factor(p)} = ${factor(p)}${factor(q)}. ` +
                `The x² terms cancel, leaving ${denominator}x = ${numerator}. Thus x = ${fraction(numerator, denominator)} ≈ ${round(x)}, which is allowed.`,
                { parameters: { p, q, u, k } });
        });
        add('coordinates', 'Distance, Midpoint and Line', 'algebra', 'Use the distance and midpoint formulas, then the slope and point-slope form.', () => {
            const x1 = int(-9, -6), y1 = int(2, 12), dx = int(9, 18), dy = sign() * int(4, 11), x2 = x1 + dx, y2 = y1 + dy;
            const slope = fraction(dy, dx), intercept = fraction(y1 * dx - dy * x1, dx), line = `y=${slope}x${Number(intercept.split('/')[0]) < 0 ? '' : '+'}${intercept}`;
            return problem(`For P(${x1}, ${y1}) and Q(${x2}, ${y2}), find the distance PQ, midpoint of PQ, and equation of line PQ. Round distance to three decimal places.`,
                [numeric('distance', 'Distance PQ', Math.hypot(dx, dy)), numeric('mx', 'Midpoint x', (x1 + x2) / 2), numeric('my', 'Midpoint y', (y1 + y2) / 2),
                    { id: 'line', label: 'Equation of line PQ', validAnswers: [line, `y-${y1}=${slope}(x${signed(-x1)})`] }],
                `PQ = √(${dx}² + (${dy})²) = ${round(Math.hypot(dx, dy))}. Midpoint = (${(x1 + x2) / 2}, ${(y1 + y2) / 2}). ` +
                `Slope = ${slope}; y − ${y1} = (${slope})(x − (${x1})), so ${line}.`, { diagram: D.coordinates(x1, y1, x2, y2), parameters: { x1, y1, x2, y2 } });
        });

        // Exponential, logarithmic and applied models
        add('compound-interest', 'Compound Interest', 'applications', 'Find the elapsed time t in years first. Match n to the compounding period: annually 1, semiannually 2, quarterly 4, monthly 12.', () => {
            const P = pick([650, 950, 1250, 1750, 2400]), rate = pick([4.2, 4.8, 5.2, 5.8, 6.1]);
            const [n, period] = pick([[1, 'annually'], [2, 'semiannually'], [4, 'quarterly'], [12, 'monthly']]), context = pick(['age', 'year', 'birth']);
            let t, text, elapsed;
            if (context === 'age') {
                const start = int(20, 29), end = int(60, 69); t = end - start; elapsed = `${end} − ${start} = ${t}`;
                text = `At age ${start}, a person invests $${P} in an account that pays ${rate}% interest compounded ${period}. What will the balance be at age ${end}?`;
            } else if (context === 'year') {
                const start = int(2026, 2032); t = int(15, 40); elapsed = `${start + t} − ${start} = ${t}`;
                text = `In January ${start}, a graduate deposits $${P} in an account that pays ${rate}% interest compounded ${period}. What will the balance be in January ${start + t}?`;
            } else {
                t = pick([18, 21, 25]); elapsed = String(t);
                text = `When a child is born, a relative deposits $${P} in an account that pays ${rate}% interest compounded ${period}. What will the account hold on the child’s ${t}${t === 21 ? 'st' : 'th'} birthday?`;
            }
            const balance = P * (1 + rate / 100 / n) ** (n * t);
            return problem(`${text} Use A = P(1 + r/n)^(nt) and round to three decimal places.`, [numeric('balance', 'Balance ($)', balance)],
                `t = ${elapsed} years and n = ${n} (${period}). A = ${P}(1 + ${round(rate / 100, 4)}/${n})^(${n}·${t}) = $${balance.toFixed(3)}.`, { parameters: { P, rate, n, t, context } });
        });
        add('log-to-exp', 'Logarithmic to Exponential Form', 'applications', 'log_b(kx) = m means b^m = kx. Then divide by k.', () => {
            const b = pick([2, 3, 4, 5]), k = pick([3, 4, 5, 6]), m = pick([2, 3, 4]);
            return problem(`Write log_${b}(${k}x) = ${m} in exponential form, then solve for x to two decimal places.`,
                [{ id: 'form', label: 'Exponential equation (use ^)', validAnswers: [`${b}^${m}=${k}x`, `${k}x=${b}^${m}`] }, numeric('x', 'x', b ** m / k, 2)],
                `${b}^${m} = ${k}x. Thus x = ${b ** m}/${k} = ${(b ** m / k).toFixed(2)}.`, { parameters: { b, k, m } });
        });
        add('exp-to-log', 'Exponential to Logarithmic Form', 'applications', 'b^x = N means x = log_b(N). Use change of base to evaluate.', () => {
            const b = pick([3, 4, 6, 7]), N = pick([45, 85, 125, 175, 225]);
            return problem(`Write ${b}^x = ${N} in logarithmic form, then solve for x to two decimal places.`,
                [{ id: 'form', label: 'Logarithmic equation (example: x=log_2(10))', validAnswers: [`x=log_${b}(${N})`, `log_${b}(${N})=x`, `x=log(${N})/log(${b})`, `x=ln(${N})/ln(${b})`] }, numeric('x', 'x', Math.log(N) / Math.log(b), 2)],
                `x = log_${b}(${N}) = ln(${N})/ln(${b}) ≈ ${(Math.log(N) / Math.log(b)).toFixed(2)}.`, { parameters: { b, N } });
        });
        return missions;
    }
    return { createMissions, monomialMatches, PARALLEL_ANGLES, PARALLEL_GIVENS };
});
