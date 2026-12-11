/* Geometry is drawn from the problem's values; text remains readable on phones. */
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.Math130FinalDiagrams = api;
})(typeof window === 'undefined' ? globalThis : window, function () {
    'use strict';
    const escape = value => String(value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
    const n = value => Number(value.toFixed(3));
    const label = (x, y, value, anchor = 'middle', extra = '') => `<text x="${n(x)}" y="${n(y)}" text-anchor="${anchor}" ${extra}>${escape(value)}</text>`;
    const line = (x1, y1, x2, y2, extra = '') => `<line x1="${n(x1)}" y1="${n(y1)}" x2="${n(x2)}" y2="${n(y2)}" ${extra}/>`;
    const path = (d, extra = '') => `<path d="${d}" ${extra}/>`;
    const point = (cx, cy, r, angle) => [cx + r * Math.cos(angle), cy - r * Math.sin(angle)];
    function arrow(x1, y1, x2, y2, extra = '') {
        const angle = Math.atan2(y2 - y1, x2 - x1), size = Math.min(10, Math.hypot(x2 - x1, y2 - y1) / 3);
        return line(x1, y1, x2, y2, extra) + path(`M${n(x2 - size * Math.cos(angle - .45))} ${n(y2 - size * Math.sin(angle - .45))} L${n(x2)} ${n(y2)} L${n(x2 - size * Math.cos(angle + .45))} ${n(y2 - size * Math.sin(angle + .45))}`, extra);
    }
    function angleArc(cx, cy, radius, start, end, extra = '') {
        const a = point(cx, cy, radius, start), b = point(cx, cy, radius, end), delta = end - start;
        return path(`M${n(a[0])} ${n(a[1])} A${radius} ${radius} 0 ${Math.abs(delta) > Math.PI ? 1 : 0} ${delta < 0 ? 1 : 0} ${n(b[0])} ${n(b[1])}`, extra);
    }
    function drawing(description, body, caption = '', height = 250) {
        return `<figure class="math-diagram"><svg viewBox="0 0 360 ${height}" role="img" aria-label="${escape(description)}" xmlns="http://www.w3.org/2000/svg">` +
            `<g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${body}</g></svg>` +
            (caption ? `<figcaption>${escape(caption)}</figcaption>` : '') + '</figure>';
    }
    const pair = (...figures) => '<div class="diagram-pair">' + figures.join('') + '</div>';
    function triangle({ opposite, adjacent, hypotenuse, oppositeLabel = 'a', adjacentLabel = 'b', hypotenuseLabel = 'c', angleLabel = 'A', abc = false, caption = '' }) {
        const a = adjacent ?? Math.sqrt(hypotenuse ** 2 - opposite ** 2), o = opposite ?? Math.sqrt(hypotenuse ** 2 - adjacent ** 2);
        const scale = Math.min(235 / a, 140 / o), left = 60, bottom = 190, right = left + a * scale, top = bottom - o * scale;
        const angle = Math.atan2(o, a), mid = (left + right) / 2;
        const body = path(`M${left} ${bottom}V${n(top)}L${n(right)} ${bottom}Z`) + path(`M${left} ${bottom - 12}H${left + 12}V${bottom}`) +
            label(left - 18, (top + bottom) / 2 + 6, oppositeLabel, 'end') + label(mid, bottom + 29, adjacentLabel) +
            label(mid + 5, (top + bottom) / 2 - 16, hypotenuseLabel) + angleArc(right, bottom, 35, Math.PI - angle, Math.PI) +
            (abc ? label(right + 14, bottom + 8, 'A') + label(left - 5, top - 15, 'B') + label(left - 15, bottom + 24, 'C') :
                line(right - 28 * Math.cos(angle / 2), bottom - 28 * Math.sin(angle / 2), right + 13, bottom - 22, 'stroke-width="1"') + label(right + 23, bottom - 24, angleLabel));
        return drawing(`Right triangle, ${oppositeLabel} opposite ${angleLabel}, ${adjacentLabel} adjacent, hypotenuse ${hypotenuseLabel}.`, body, caption);
    }
    function exactTriangle(o, h, missing = 'adjacent') {
        const a = n(Math.sqrt(h * h - o * o)), unknown = side => missing === side;
        return triangle({ opposite: o, hypotenuse: h, oppositeLabel: unknown('opposite') ? '?' : o, adjacentLabel: unknown('adjacent') ? '?' : a,
            hypotenuseLabel: unknown('hypotenuse') ? '?' : h, angleLabel: 'θ', caption: 'Find the missing side first; θ is the acute angle at the right.' });
    }
    function arc({ degrees, radiusLabel = 'r', angleLabel = 'θ', arcLabel = 's', caption = '', sector = false }) {
        const theta = degrees * Math.PI / 180, cx = 180, cy = 130, r = 90, end = point(cx, cy, r, theta);
        const body = `<circle cx="${cx}" cy="${cy}" r="${r}" opacity=".25"/>` +
            (sector ? path(`M${cx} ${cy}L${cx + r} ${cy} A${r} ${r} 0 ${degrees > 180 ? 1 : 0} 0 ${n(end[0])} ${n(end[1])}Z`, 'fill="currentColor" fill-opacity=".08"') : '') +
            line(cx, cy, cx + r, cy) + line(cx, cy, ...end) + angleArc(cx, cy, r, 0, theta, 'stroke="var(--diagram-accent, #2563eb)" stroke-width="5"') +
            angleArc(cx, cy, 29, 0, theta) + label(cx + 45, cy + 26, radiusLabel) + label(180, 25, arcLabel) +
            label(...point(cx, cy, 54, theta / 2), angleLabel);
        return drawing(`Circle with central angle ${angleLabel}, radius ${radiusLabel}, and highlighted ${sector ? 'sector' : 'arc'}.`, body, caption);
    }
    function wingtip(span = 'wingspan', rate = '', showRadius = true) {
        return drawing(showRadius ? 'The wingtip rotates about the aircraft center; the radius is half the full wingspan.' : `Aircraft rotating about its center with full wingspan ${span}.`,
            '<circle cx="180" cy="125" r="83" opacity=".3"/>' + line(97, 125, 263, 125, 'stroke-width="7"') +
            '<circle cx="180" cy="125" r="5" fill="currentColor"/>' + (showRadius ? line(180, 125, 263, 125, 'stroke="var(--diagram-accent, #2563eb)" stroke-width="4"') : '') +
            line(97, 225, 263, 225) + line(97, 218, 97, 232) + line(263, 218, 263, 232) +
            label(180, 253, span) + (showRadius ? label(225, 111, 'r') : '') + label(180, 25, rate) + label(180, 157, 'center'),
            showRadius ? 'Full wingspan = diameter; center to one wingtip = radius.' : 'Wingspan is measured from wingtip to wingtip.', 280);
    }
    // A rotating object: a full tip-to-tip span is a diameter, while a single blade length is already a radius.
    function rotation(measure, rate = '', { radiusGiven = false, tip = 'tip' } = {}) {
        const cx = 180, cy = 125, r = 83;
        const blades = radiusGiven ? [0, 2 * Math.PI / 3, 4 * Math.PI / 3].map((angle, i) => line(cx, cy, ...point(cx, cy, r, angle), i ? 'stroke-width="5" opacity=".55"' : 'stroke-width="5"')).join('')
            : line(cx - r, cy, cx + r, cy, 'stroke-width="5"');
        const dimension = radiusGiven ? line(cx, 225, cx + r, 225) + line(cx, 218, cx, 232) + line(cx + r, 218, cx + r, 232) + label(cx + r / 2, 253, measure)
            : line(cx - r, 225, cx + r, 225) + line(cx - r, 218, cx - r, 232) + line(cx + r, 218, cx + r, 232) + label(cx, 253, measure);
        return drawing(radiusGiven ? `Blades rotating about the hub center at ${rate}; each blade, ${measure} long, is a radius from the center to the ${tip}.`
            : `Rotation about the center at ${rate}; the ${tip}-to-${tip} distance, ${measure}, is a diameter, so the radius is half of it.`,
            `<circle cx="${cx}" cy="${cy}" r="${r}" opacity=".3"/>` + blades + `<circle cx="${cx}" cy="${cy}" r="5" fill="currentColor"/>` +
            line(cx, cy, cx + r, cy, 'stroke="var(--diagram-accent, #2563eb)" stroke-width="4"') + dimension +
            label(cx + 45, cy - 14, 'r') + label(cx, 25, rate) + (radiusGiven ? label(cx + 12, cy + 30, 'center', 'start') : label(cx, cy + 32, 'center')),
            radiusGiven ? 'One blade length, measured from the hub center, is the radius.' : `Tip-to-tip distance = diameter; center to one ${tip} = radius.`, 280);
    }
    function trapezoid(top, bottom, h, unit = 'ft', slant = null) {
        const dimensions = slant && typeof slant === 'object' ? slant : {left:slant};
        const scale = Math.min(215 / bottom, 125 / h), left = 60, y = 180, inset = (dimensions.offset ?? (bottom - top) / 2) * scale, rt = left + bottom * scale;
        const high = y - h * scale, a = left + inset, b = a + top * scale;
        return drawing(`Trapezoid: parallel bases ${top} and ${bottom} ${unit}, perpendicular height ${h} ${unit}.`,
            path(`M${left} ${y}L${n(a)} ${n(high)}H${n(b)}L${n(rt)} ${y}Z`, 'fill="currentColor" fill-opacity=".06"') +
            path(`M${n(b)} ${n(high)}H${n(rt + 20)}V${y}H${n(rt)}`, 'stroke-dasharray="5 5"') + path(`M${n(rt + 8)} ${n(high)}V${n(high + 12)}H${n(rt + 20)}`) +
            label((a + b) / 2, high - 14, top + ' ' + unit) + label((left + rt) / 2, y + 29, bottom + ' ' + unit) +
            label(rt + 27, (high + y) / 2 + 7, h, 'start') + (dimensions.left == null ? '' : label(left - 5, (high + y) / 2 + 7, dimensions.left, 'end')) +
            (dimensions.right == null ? '' : label((b + rt) / 2 - 12, (high + y) / 2 - 5, dimensions.right, 'end')),
            `Dimensions are in ${unit}. The square marks the perpendicular height.`);
    }
    function heron(a, b, c, unit = 'ft', guidance = true) {
        const x = (a * a + c * c - b * b) / (2 * c), h = Math.sqrt(a * a - x * x), scale = Math.min(240 / c, 140 / h);
        const left = 55, y = 190, right = left + c * scale, topX = left + x * scale, topY = y - h * scale;
        return drawing(`Triangle with sides ${a}, ${b}, and ${c} ${unit}.`, path(`M${left} ${y}L${n(topX)} ${n(topY)}L${n(right)} ${y}Z`, 'fill="currentColor" fill-opacity=".06"') +
            label((left + topX) / 2 - 13, (y + topY) / 2 - 9, a, 'end') + label((topX + right) / 2 + 12, (topY + y) / 2 - 9, b, 'start') + label((left + right) / 2, y + 28, c),
            `All side lengths are in ${unit}.` + (guidance ? " Use Heron's formula." : ''));
    }
    function parallel(a, b, marks = [['ABH', a], ['DFC', b]]) {
        const y1 = 55, y2 = 125, y3 = 195, ax = 40 + 140 / Math.tan(a * Math.PI / 180), dx = 255, fx = dx + 140 / Math.tan(b * Math.PI / 180);
        const bx = (ax + 40) / 2, ex = (dx + fx) / 2;
        const body = line(20, y1, 340, y1) + line(20, y2, 340, y2) + line(20, y3, 340, y3) +
            line(40, y3, ax + 12, y1 - 12 * Math.tan(a * Math.PI / 180), 'stroke="var(--diagram-accent, #2563eb)"') +
            line(dx, y1, fx, y3, 'stroke="var(--diagram-accent, #2563eb)"') + line(ax, y1, ax, y3 + 20) + path(`M${n(ax)} ${y3 - 12}H${n(ax + 12)}V${y3}`) +
            label(ax - 8, y1 - 15, 'A') + label(bx - 11, y2 - 12, 'B') + label(28, y3 - 12, 'C') + label(dx - 3, y1 - 15, 'D') + label(ex - 13, y2 + 24, 'E') +
            label(fx + 12, y3 - 12, 'F') + label(334, y2 - 12, 'H') + label(ax - 12, y3 + 29, 'K');
        // Mark each given angle with an arc and place its value on the bisector, far enough out to clear both rays.
        const points = { A: [ax, y1], B: [bx, y2], C: [40, y3], D: [dx, y1], E: [ex, y2], F: [fx, y3], H: [340, y2], K: [ax, y3] };
        const direction = (from, to) => Math.atan2(from[1] - to[1], to[0] - from[0]);
        const marked = marks.map(([name, value]) => {
            const vertex = points[name[1]], start = direction(vertex, points[name[0]]);
            const delta = ((direction(vertex, points[name[2]]) - start + 3 * Math.PI) % (2 * Math.PI)) - Math.PI, middle = start + delta / 2;
            // Digits render about 11.5 units wide and 13 tall. Push the label's box out along the bisector until it clears both rays by 4 units
            // and the 16-unit arc by 3 units.
            const halfWidth = 5.8 * String(value + '°').length, halfHeight = 6.5, half = Math.abs(delta) / 2;
            const reach = angle => halfWidth * Math.abs(Math.sin(angle)) + halfHeight * Math.abs(Math.cos(angle));
            const distance = Math.max(19 + halfWidth * Math.abs(Math.cos(middle)) + halfHeight * Math.abs(Math.sin(middle)),
                (reach(start) + 4) / Math.sin(half), (reach(start + delta) + 4) / Math.sin(half));
            const [x, y] = point(vertex[0], vertex[1], distance, middle);
            return angleArc(vertex[0], vertex[1], 16, start, start + delta, 'stroke-width="1.5"') + label(x, y + halfHeight, value + '°');
        }).join('');
        const stated = marks.map(([name, value]) => `angle ${name} is ${value} degrees`).join('; ');
        return drawing(`AD, BE and CF are parallel; AK is perpendicular to CF. ${stated[0].toUpperCase() + stated.slice(1)}.`, body + marked,
            marks.map(([name, value]) => `∠${name} = ${value}°`).join('; ') + '. The square marks the perpendicular.');
    }
    function transversals(a, b) {
        const cx = 180, cy = 130, top = 55, middle = 130, bottom = 205;
        const left = cx - (cy - top) / Math.tan(a * Math.PI / 180), right = cx + (cy - top) / Math.tan(b * Math.PI / 180);
        return drawing(`Three parallel lines crossed by two transversals. Top interior angles are ${a} and ${b} degrees; gamma is the triangle vertex. Alpha and beta mark corresponding acute angles.`,
            line(15, top, 345, top) + line(15, middle, 345, middle) + line(15, bottom, 345, bottom) +
            line(left - 15 / Math.tan(a * Math.PI / 180), top - 15, 360 - left + 15 / Math.tan(a * Math.PI / 180), bottom + 15) +
            line(right + 15 / Math.tan(b * Math.PI / 180), top - 15, 360 - right - 15 / Math.tan(b * Math.PI / 180), bottom + 15) +
            label(left + 34, top + 28, a + '°') + label(right - 31, top + 28, b + '°') + label(cx, cy - 25, 'γ') +
            label(cx + 35, cy + 26, 'α') + label(360 - right - 31, bottom + 28, 'β'),
            'α and β are below the parallel and inside the same relative angle as their matching top angle.');
    }
    function intersecting(degrees) {
        const theta = degrees * Math.PI / 180, cx = 180, cy = 130, r = 102, start = point(cx, cy, r, theta), end = point(cx, cy, r, theta + Math.PI);
        return drawing(`Two intersecting lines: given angle ${degrees} degrees, alpha vertically opposite, beta adjacent.`,
            line(55, cy, 305, cy) + line(...start, ...end) + angleArc(cx, cy, 35, 0, theta) +
            label(...point(cx, cy, 68, theta / 2), degrees + '°') + label(...point(cx, cy, 68, theta / 2 + Math.PI), 'α') +
            label(...point(cx, cy, 68, (theta + Math.PI) / 2), 'β'), 'Vertical angles are equal; adjacent angles on a straight line sum to 180°.');
    }
    function graph(points, description, { vectors = false, caption = '' } = {}) {
        const xs = [0, ...points.map(p => p[0])], ys = [0, ...points.map(p => p[1])];
        const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
        const scale = Math.min(235 / Math.max(1, maxX - minX), 150 / Math.max(1, maxY - minY));
        const x = v => 180 + (v - (minX + maxX) / 2) * scale, y = v => 130 - (v - (minY + maxY) / 2) * scale;
        let body = arrow(22, y(0), 334, y(0), 'opacity=".5"') + arrow(x(0), 225, x(0), 25, 'opacity=".5"') + label(337, y(0) - 10, 'x') + label(x(0) + 15, 24, 'y');
        points.forEach(([a, b, name], i) => {
            if (vectors && i > 0 && points.slice(0, i).some(p => p[0] === a && p[1] === b)) return;
            const px = x(a), py = y(b), lx = px < 180 ? px + 10 : px - 10, anchor = px < 180 ? 'start' : 'end';
            if (vectors) body += arrow(x(0), y(0), px, py, `stroke="${i % 2 ? 'var(--diagram-second, #b45309)' : 'var(--diagram-accent, #2563eb)'}" stroke-width="3" data-role="vector-${escape(name)}" data-x="${a}" data-y="${b}"`);
            else body += `<circle cx="${n(px)}" cy="${n(py)}" r="4" fill="currentColor"/>`;
            const names = vectors ? points.filter(p => p[0] === a && p[1] === b).map(p => p[2]).join(' = ') : name;
            body += label(lx, py < y(0) ? py - 15 : py + 26, names + (vectors && a === 0 && b === 0 ? ' = 0' : ''), anchor);
        });
        if (!vectors && points.length === 2) body += line(x(points[0][0]), y(points[0][1]), x(points[1][0]), y(points[1][1]), 'stroke="var(--diagram-accent, #2563eb)"');
        if (!vectors && points.length === 1) body += arrow(x(0), y(0), x(points[0][0]), y(points[0][1]), 'stroke="var(--diagram-accent, #2563eb)"');
        return drawing(description, body, caption);
    }
    function signedPoint(x, y) { return graph([[x, y, 'P']], `Point P(${x}, ${y}) on the terminal ray from the origin.`, { caption: `P = (${x}, ${y}); θ is measured from the positive x-axis.` }); }
    function coordinates(x1, y1, x2, y2) { return graph([[x1, y1, 'P'], [x2, y2, 'Q']], `Points P(${x1}, ${y1}) and Q(${x2}, ${y2}) plotted with equal horizontal and vertical scales.`, { caption: `P = (${x1}, ${y1}); Q = (${x2}, ${y2}). Axes use the same scale.` }); }
    function vectors(u, v) { return graph([[...u, 'u'], [...v, 'v']], `Vectors u = (${u}) and v = (${v}), both drawn from the origin with equal axis scales.`, { vectors: true, caption: `u = ⟨${u.join(', ')}⟩; v = ⟨${v.join(', ')}⟩. Add their components.` }); }
    function resultant(x, y) { return graph([[x, y, 'r']], `Resultant vector r = (${x}, ${y}), from the origin with equal axis scales.`, { vectors: true, caption: `r = ⟨${x}, ${y}⟩; direction is measured counterclockwise from +x.` }); }
    function bearing(ew, ns) {
        const dx = -ew, dy = -ns, scale = Math.min(100 / Math.abs(dx), 90 / Math.abs(dy)), ox = 180, oy = 135, px = ox + dx * scale, py = oy - dy * scale;
        const base = dy > 0 ? Math.PI / 2 : -Math.PI / 2, target = Math.atan2(dy, dx), mid = (base + target) / 2;
        return drawing(`From your position, the airport is ${Math.abs(dx)} miles ${dx > 0 ? 'east' : 'west'} and ${Math.abs(dy)} miles ${dy > 0 ? 'north' : 'south'}. Theta is measured from the north-south axis.`,
            arrow(ox, 232, ox, 40, 'opacity=".5"') + arrow(50, oy, 310, oy, 'opacity=".5"') +
            label(ox, 28, 'N') + label(ox, 257, 'S') + label(32, oy + 6, 'W') + label(330, oy + 6, 'E') +
            arrow(ox, oy, px, py, 'stroke="var(--diagram-accent, #2563eb)" stroke-width="3"') +
            path(`M${ox} ${oy}H${n(px)}V${n(py)}`, 'stroke-dasharray="4 5"') + angleArc(ox, oy, 35, base, target) +
            label(...point(ox, oy, 56, mid), 'θ') + label(px, py < oy ? py - 13 : py + 25, 'airport') + label(ox + (dx < 0 ? 10 : -10), oy + 24, 'you', dx < 0 ? 'start' : 'end'),
            `Return: ${Math.abs(dx)} mi ${dx > 0 ? 'east' : 'west'}, ${Math.abs(dy)} mi ${dy > 0 ? 'north' : 'south'}.`, 280);
    }
    function descent(loss, forward, unit = 'ft') {
        // At realistic glide angles the altitude is tiny relative to the travel distance.
        // State the unequal scales rather than drawing a misleading steep descent.
        return drawing(`Descent: altitude loss ${loss} ft over forward travel ${forward} ${unit}. Theta is between the flight path and the horizontal. Diagram is not to scale.`,
            line(40, 75, 310, 75, 'stroke-dasharray="5 5"') + arrow(40, 75, 310, 175, 'stroke="var(--diagram-accent, #2563eb)" stroke-width="3"') + line(310, 75, 310, 175) + path('M298 75V87H310') +
            label(175, 51, 'horizontal') + label(175, 225, forward + ' ' + unit) + label(335, 137, 'h') + label(93, 91, 'θ'),
            `Altitude loss h = ${loss} ft. Diagram not to scale; use the stated distances.`);
    }
    return { drawing, pair, triangle, exactTriangle, arc, wingtip, rotation, trapezoid, heron, parallel, transversals, intersecting, signedPoint, coordinates, vectors, resultant, bearing, descent };
});
