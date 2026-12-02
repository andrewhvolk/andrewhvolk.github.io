/* Shared helpers for the MATH 114 Growth and Decay Lab pages (Module 14):
   the overview page and the three activity pages. Each page loads this file,
   then runs its own activity code through window.GrowthLab. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };

  function num(x, d) {
    return Number(x).toLocaleString('en-US', { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 });
  }
  function parseNum(s) {
    var m = String(s).replace(/,/g, '').match(/-?\d*\.?\d+(?:e[-+]?\d+)?/i);
    return m ? parseFloat(m[0]) : NaN;
  }
  function niceTicks(max, count) {
    max = Math.max(max, 1);
    var raw = max / (count || 5), mag = Math.pow(10, Math.floor(Math.log10(raw))), n = raw / mag;
    var step = (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * mag;
    var top = Math.ceil(max / step - 1e-9) * step, t = [];
    for (var v = 0; v <= top + step / 1000; v += step) t.push(Math.round(v * 1000) / 1000);
    return t;
  }

  // ---------- Shared line chart (inline SVG) ----------
  var clipCount = 0;
  function drawChart(el, o) {
    var maxW = o.W || 560, W = Math.round(Math.max(360, Math.min(maxW, el.clientWidth || maxW)));
    var H = o.H || 330, L = 58, R = 14, T = 16, B = 42, id = 'gd-clip-' + (++clipCount);
    var xTicks = o.xTicks;
    if ((W - L - R) / xTicks.length < 46) xTicks = xTicks.filter(function (t, i) { return i % 2 === 0; });
    var yMax = o.yTicks[o.yTicks.length - 1];
    var x = function (v) { return L + (v - o.xMin) / (o.xMax - o.xMin) * (W - L - R); };
    var y = function (v) { return T + (1 - v / yMax) * (H - T - B); };
    var pt = function (p) { return x(p[0]).toFixed(1) + ',' + y(p[1]).toFixed(1); };
    var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img"><title>' + o.title + '</title>';
    s += '<defs><clipPath id="' + id + '"><rect x="' + L + '" y="' + (T - 6) + '" width="' + (W - L - R + 6) + '" height="' + (H - T - B + 12) + '"/></clipPath></defs>';
    o.yTicks.forEach(function (t) {
      var yy = y(t);
      s += '<line class="gd-grid" x1="' + L + '" x2="' + (W - R) + '" y1="' + yy.toFixed(1) + '" y2="' + yy.toFixed(1) + '"/>';
      s += '<text x="' + (L - 7) + '" y="' + (yy + 4).toFixed(1) + '" text-anchor="end">' + (o.yFmt ? o.yFmt(t) : num(t)) + '</text>';
    });
    xTicks.forEach(function (t) {
      s += '<text x="' + x(t.v).toFixed(1) + '" y="' + (H - B + 17) + '" text-anchor="middle">' + t.label + '</text>';
    });
    s += '<text x="' + ((L + W - R) / 2) + '" y="' + (H - 5) + '" text-anchor="middle">' + o.xLabel + '</text>';
    var my = (T + H - B) / 2;
    s += '<text x="13" y="' + my + '" text-anchor="middle" transform="rotate(-90 13 ' + my + ')">' + o.yLabel + '</text>';
    s += '<line class="gd-axis" x1="' + L + '" x2="' + (W - R) + '" y1="' + (H - B) + '" y2="' + (H - B) + '"/>';
    s += '<line class="gd-axis" x1="' + L + '" x2="' + L + '" y1="' + T + '" y2="' + (H - B) + '"/>';
    s += '<g clip-path="url(#' + id + ')">';
    (o.hlines || []).forEach(function (h) {
      s += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + y(h.y).toFixed(1) + '" y2="' + y(h.y).toFixed(1) + '" stroke="' + h.color + '" stroke-width="2" stroke-dasharray="6 5"/>';
    });
    (o.vlines || []).forEach(function (v) {
      s += '<line x1="' + x(v.x).toFixed(1) + '" x2="' + x(v.x).toFixed(1) + '" y1="' + T + '" y2="' + (H - B) + '" stroke="' + v.color + '" stroke-width="2" stroke-dasharray="6 5"/>';
    });
    (o.lines || []).forEach(function (ln) {
      if (ln.pts.length < 2) return;
      s += '<polyline fill="none" stroke="' + ln.color + '" stroke-width="' + (ln.w || 3) + '"' + (ln.dash ? ' stroke-dasharray="6 5"' : '') + ' stroke-linejoin="round" stroke-linecap="round" points="' + ln.pts.map(pt).join(' ') + '"/>';
    });
    (o.dots || []).forEach(function (d) {
      d.pts.forEach(function (p) { s += '<circle cx="' + x(p[0]).toFixed(1) + '" cy="' + y(p[1]).toFixed(1) + '" r="4.5" fill="' + d.color + '"/>'; });
    });
    s += '</g>';
    (o.hlines || []).forEach(function (h) {
      if (h.label) s += '<text x="' + (W - R - 4) + '" y="' + (y(h.y) - 7).toFixed(1) + '" text-anchor="end" style="fill:' + h.color + '">' + h.label + '</text>';
    });
    (o.vlines || []).forEach(function (v) {
      if (!v.label) return;
      var vx = x(v.x), right = vx > W - 150;
      s += '<text x="' + (right ? vx - 6 : vx + 6).toFixed(1) + '" y="' + (T + 30) + '" text-anchor="' + (right ? 'end' : 'start') + '" style="fill:' + v.color + '">' + v.label + '</text>';
    });
    el.innerHTML = s + '</svg>';
  }

  // ---------- Questions with checking ----------
  function renderQuestions(boxId, list, first) {
    var box = $(boxId);
    first = first || 1;
    list.forEach(function (item, i) {
      var id = boxId + '-' + (i + 1), div = document.createElement('div');
      var numeric = typeof item.a === 'number', choice = Array.isArray(item.choices), graded = numeric || choice;
      var lead = '<strong>' + (first + i) + '.</strong> ' + item.q, html;
      var solBtn = '<button type="button" class="button button-secondary" data-act="sol" aria-expanded="false" aria-controls="' + id + '-sol">Show ' + (graded ? 'solution' : 'answer') + '</button>';
      var fbSpan = '<span class="gd-fb" aria-live="polite"></span>';
      div.className = 'gd-q';
      if (numeric) {
        html = '<p><label for="' + id + '">' + lead + '</label></p>' + (item.extra || '') +
          '<div class="gd-row"><input type="text" id="' + id + '" inputmode="decimal" autocomplete="off" placeholder="' + (item.ph || 'Your answer') + '">' +
          '<button type="button" class="button" data-act="check">Check</button>' + solBtn + fbSpan + '</div>';
      } else if (choice) {
        html = '<fieldset class="gd-choices-set"><legend>' + lead + '</legend>' + (item.extra || '') + '<div class="gd-choices">' +
          item.choices.map(function (c, k) {
            return '<label><input type="radio" name="' + id + '" id="' + id + '-' + k + '" value="' + k + '"><span>' + String.fromCharCode(65 + k) + '. ' + c + '</span></label>';
          }).join('') + '</div></fieldset>' +
          '<div class="gd-row"><button type="button" class="button" data-act="check">Check</button>' + solBtn + fbSpan + '</div>';
      } else {
        html = '<p>' + lead + '</p>' + (item.extra || '') + '<div class="gd-row">' + solBtn + '</div>';
      }
      div.innerHTML = html + '<div class="gd-sol" id="' + id + '-sol" hidden>' + item.sol + '</div>';
      var sol = div.querySelector('.gd-sol'), btn = div.querySelector('[data-act="sol"]'), word = graded ? 'solution' : 'answer';
      btn.addEventListener('click', function () {
        var open = sol.hidden;
        sol.hidden = !open;
        btn.setAttribute('aria-expanded', String(open));
        btn.textContent = (open ? 'Hide ' : 'Show ') + word;
      });
      if (graded) {
        var fb = div.querySelector('.gd-fb');
        var say = function (ok) {
          fb.innerHTML = ok ? '✓ Correct.' : '✗ Not yet. ' + (item.hint || 'Check your work, or show the solution.');
          fb.className = 'gd-fb ' + (ok ? 'is-ok' : 'is-no');
        };
        var check;
        if (numeric) {
          var inp = div.querySelector('input');
          check = function () {
            var v = parseNum(inp.value);
            if (!isFinite(v)) { fb.textContent = 'Enter a number.'; fb.className = 'gd-fb is-no'; return; }
            var ok = Math.abs(v - item.a) <= item.tol + 1e-9 || (item.pct && Math.abs(v * 100 - item.a) <= item.tol + 1e-9) ||
              (item.alts || []).some(function (alt) { return Math.abs(v - alt.a) <= alt.tol + 1e-9; });
            say(ok);
          };
          inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') check(); });
        } else {
          check = function () {
            var picked = div.querySelector('input[type="radio"]:checked');
            if (!picked) { fb.textContent = 'Choose an answer.'; fb.className = 'gd-fb is-no'; return; }
            say(+picked.value === item.correct);
          };
        }
        div.querySelector('[data-act="check"]').addEventListener('click', check);
      }
      box.appendChild(div);
    });
  }

  // Redraw charts after the window is resized.
  var resizeHandlers = [], resizeTimer;
  window.addEventListener('resize', function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () { resizeHandlers.forEach(function (fn) { fn(); }); }, 150);
  });

  var year = document.getElementById('current-year');
  if (year) year.textContent = new Date().getFullYear();

  window.GrowthLab = {
    $: $, num: num, parseNum: parseNum, niceTicks: niceTicks, drawChart: drawChart,
    renderQuestions: renderQuestions,
    onResize: function (fn) { resizeHandlers.push(fn); }
  };
})();
