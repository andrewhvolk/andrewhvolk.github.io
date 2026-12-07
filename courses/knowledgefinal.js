document.getElementById('current-year').textContent = new Date().getFullYear();
(function () {
  'use strict';
  var PART = document.body.dataset.reviewPart;
  var LEGACY_STORE = 'math114-final-practice-v1';
  var STORE = LEGACY_STORE + '-part-' + PART;

  var gradeAnswer = window.math114Answer.evaluate;

  /* Seed 0 gives the starting practice set. */
  function rng(seed) {
    var a = seed >>> 0;
    return function () { a = (a + 0x6D2B79F5) >>> 0; var t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  function chooser(seed, salt) {
    var r = seed ? rng(seed * 1000 + salt) : null;
    return function (list, original) { return r ? list[Math.floor(r() * list.length)] : original; };
  }

  var TOPICS = window.math114FinalPractice.topics;
  var ALL_QUESTIONS = window.math114FinalPractice.bank;
  var firstGraph = ALL_QUESTIONS.findIndex(function (q) { return q.id === 'double-bars'; });
  var BANK = PART === '2' ? ALL_QUESTIONS.slice(firstGraph) : ALL_QUESTIONS.slice(0, firstGraph);

  /* ---------- state ---------- */
  var state = load();
  function blank() { return { seed: 0, items: {}, filter: 'all' }; }
  function load() {
    try {
      var saved = JSON.parse(localStorage.getItem(STORE));
      if (saved && typeof saved.seed === 'number' && saved.items) return saved;
      var original = JSON.parse(localStorage.getItem(LEGACY_STORE));
      if (original && typeof original.seed === 'number' && original.items) {
        var migrated = blank();
        migrated.seed = original.seed;
        BANK.forEach(function (q) {
          if (original.items[q.id]) migrated.items[q.id] = original.items[q.id];
        });
        return migrated;
      }
    } catch (e) { /* storage unavailable */ }
    return blank();
  }
  function save() { try { localStorage.setItem(STORE, JSON.stringify(state)); } catch (e) { /* storage unavailable */ } }
  function itemState(id) { return state.items[id] || (state.items[id] = { status: '', inputs: {} }); }

  /* ---------- rendering ---------- */
  var root = document.getElementById('review');
  var actions = window.math114ReviewActions;
  var navigation = actions.questionNavigation(root, function () { return state.filter; }, applyFilter);

  function render() {
    navigation.clear();
    root.innerHTML = '';
    var number = 0;
    TOPICS.forEach(function (topic, ti) {
      var questions = BANK.filter(function (q) { return q.topic === topic[0]; });
      if (!questions.length) return;
      var originalOrder = ALL_QUESTIONS.filter(function (q) { return q.topic === topic[0]; });
      var h = document.createElement('h2');
      h.className = 'gr-topic';
      h.id = 'topic-' + topic[0];
      h.textContent = topic[0] === 'data'
        ? (PART === '2' ? 'Graphs and correlation' : 'Surveys and data types')
        : topic[1];
      root.appendChild(h);
      questions.forEach(function (q) {
        number += 1;
        var salt = ti * 100 + originalOrder.indexOf(q) + 1;
        var art = buildItem(q, number, salt);
        root.appendChild(art);
      });
    });
    var empty = document.createElement('p');
    empty.className = 'gr-empty'; empty.id = 'empty-note'; empty.hidden = true;
    empty.textContent = 'Nothing to show here. Choose All to see every question.';
    root.appendChild(empty);
    applyFilter();
    updateProgress();
  }

  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }

  function buildItem(q, number, salt) {
    var st = itemState(q.id);
    function make(seed) { return q.make(chooser(seed, salt)); }
    var data = make(st.variantSeed || state.seed);
    if (st.status === 'shown') st.viewed = true;
    if (q.kind === 'check' && st.status === 'correct' &&
        !data.parts.every(function (part, index) { return gradeAnswer(st.inputs['p' + index] || '', part).correct; })) {
      st.status = st.viewed ? 'shown' : '';
    }
    var art = el('article', 'gr-item');
    art.id = 'q-' + q.id;
    var head = el('h3');
    head.tabIndex = -1;
    head.appendChild(el('span', 'gr-num', number + '.'));
    head.appendChild(el('span', null, q.title));
    var badge = el('span', 'gr-badge'); head.appendChild(badge);
    art.appendChild(head);
    art.appendChild(el('p', 'gr-prompt', data.prompt));
    if (data.visual) art.appendChild(el('div', null, data.visual));
    var solId = 'sol-' + q.id;
    var controls = el('div', 'gr-controls');
    var feedback = el('div', 'gr-feedback');
    feedback.setAttribute('aria-live', 'polite');
    feedback.setAttribute('aria-atomic', 'true');
    var marks = [];

    if (q.kind === 'check') {
      var parts = el('div', 'gr-parts');
      data.parts.forEach(function (p, pi) {
        var key = 'p' + pi, row = el('div', 'gr-part'), mark = el('span', 'gr-mark');
        mark.id = 'feedback-' + q.id + '-' + pi;
        var field;
        if (p.type === 'n') {
          var inputId = 'in-' + q.id + '-' + pi;
          var lab = el('label', null, p.label); lab.htmlFor = inputId;
          var inp = document.createElement('input');
          inp.type = 'text'; inp.inputMode = 'decimal'; inp.id = inputId; inp.autocomplete = 'off';
          inp.value = st.inputs[key] || '';
          inp.addEventListener('input', function () { answerChanged(key, inp.value, field); });
          inp.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { ev.preventDefault(); check(); } });
          row.appendChild(lab);
          row.appendChild(inp);
          if (p.unit) {
            var unit = el('span', 'gr-unit', p.unit);
            unit.id = inputId + '-unit';
            inp.setAttribute('aria-describedby', unit.id);
            row.appendChild(unit);
          }
          field = actions.fieldFeedback(p, [inp], mark, lab);
          marks.push({ p: p, field: field, get: function () { return inp.value; }, focus: function () { inp.focus(); } });
        } else {
          var fs = el('fieldset', 'gr-choices');
          var legend = el('legend', null, p.label);
          fs.appendChild(legend);
          var name = 'ch-' + q.id + '-' + pi;
          p.choices.forEach(function (c, ci) {
            var lab2 = el('label', 'gr-choice'), r = document.createElement('input');
            r.type = 'radio'; r.name = name; r.value = String(ci);
            if (st.inputs[key] === String(ci)) r.checked = true;
            r.addEventListener('change', function () { answerChanged(key, r.value, field); });
            lab2.appendChild(r); lab2.appendChild(document.createTextNode(c));
            fs.appendChild(lab2);
          });
          row.appendChild(fs);
          field = actions.fieldFeedback(p, Array.from(fs.querySelectorAll('input')), mark, legend);
          function selected() { return fs.querySelector('input:checked'); }
          marks.push({ p: p, field: field, get: function () { var item = selected(); return item ? item.value : ''; },
            focus: function () { (selected() || fs.querySelector('input')).focus(); } });
        }
        row.appendChild(mark);
        parts.appendChild(row);
      });
      art.appendChild(parts);
      var checkBtn = el('button', 'button', 'Check'); checkBtn.type = 'button';
      checkBtn.addEventListener('click', check);
      controls.appendChild(checkBtn);
    }

    var showBtn = el('button', 'button button-secondary', q.kind === 'self' ? 'Show model answer' : 'Show solution');
    showBtn.type = 'button';
    showBtn.setAttribute('aria-expanded', 'false'); showBtn.setAttribute('aria-controls', solId);
    controls.appendChild(showBtn);
    if (q.kind === 'check' || q.make.length > 0) {
      var retryBtn = el('button', 'button button-secondary', q.make.length > 0 ? 'Try another version' : 'Retry question');
      retryBtn.type = 'button';
      retryBtn.addEventListener('click', function () {
        var version = q.make.length > 0 ? actions.anotherVersion(make, data) : null;
        var viewed = !version && st.viewed;
        state.items[q.id] = {
          status: viewed ? 'shown' : '', inputs: {}, viewed: Boolean(viewed), marked: st.marked || st.status === 'review',
          variantSeed: version ? version.seed : st.variantSeed
        };
        var replacement = buildItem(q, number, salt);
        art.replaceWith(replacement);
        save();
        updateProgress();
        navigation.focus(replacement);
        replacement.querySelector('.gr-feedback').textContent = version ? 'New version ready.' : 'Question ready to retry.';
      });
      controls.appendChild(retryBtn);
    }
    var nextBtn = el('button', 'button gr-next-question', 'Next question');
    nextBtn.type = 'button';
    nextBtn.hidden = true;
    nextBtn.addEventListener('click', function () { navigation.next(art); });
    controls.appendChild(nextBtn);
    controls.appendChild(feedback);
    art.appendChild(controls);

    var sol = el('div', 'gr-solution', data.solution); sol.id = solId; sol.hidden = true;
    if (q.kind === 'self') {
      var self = el('div', 'gr-selfcheck', '<span>How did your answer compare?</span>');
      var got = el('button', 'button', 'I had it'); got.type = 'button';
      var again = el('button', 'button button-secondary', 'Review again'); again.type = 'button';
      got.addEventListener('click', function () { setStatus('correct'); feedback.textContent = 'Marked as known.'; });
      again.addEventListener('click', function () { setStatus('review'); feedback.textContent = 'Marked to review.'; });
      self.appendChild(got); self.appendChild(again);
      sol.appendChild(self);
    }
    art.appendChild(sol);
    if (q.kind === 'check') {
      var reviewBtn = el('button', 'button button-secondary', 'Mark to review');
      reviewBtn.type = 'button';
      reviewBtn.addEventListener('click', function () {
        st.marked = !st.marked;
        refreshItem();
        feedback.textContent = st.marked ? 'Marked to review.' : 'Review mark removed.';
      });
      controls.insertBefore(reviewBtn, feedback);
    }

    function setSolution(open) {
      sol.hidden = !open;
      showBtn.setAttribute('aria-expanded', String(open));
      showBtn.textContent = open ? (q.kind === 'self' ? 'Hide model answer' : 'Hide solution') : (q.kind === 'self' ? 'Show model answer' : 'Show solution');
    }
    showBtn.addEventListener('click', function () {
      var open = sol.hidden;
      setSolution(open);
      if (open && q.kind === 'check') {
        st.viewed = true;
        if (st.status !== 'correct') setStatus('shown');
        else save();
      }
    });

    function setStatus(status) {
      if (status === 'correct' && st.status !== 'correct') navigation.hold(art);
      st.status = status;
      refreshItem();
    }
    function refreshItem() {
      showStatus();
      save();
      updateProgress();
    }
    function showStatus() {
      art.dataset.status = st.status;
      art.dataset.marked = String(Boolean(st.marked || st.status === 'review'));
      if (reviewBtn) reviewBtn.setAttribute('aria-pressed', String(Boolean(st.marked)));
      var label = { correct: 'Correct', shown: 'Solution viewed', review: 'Review' }[st.status] || '';
      badge.textContent = [label, st.marked ? 'Review' : ''].filter(Boolean).join(' · ');
    }
    showStatus();

    function answerChanged(key, value, field) {
      st.inputs[key] = value;
      field.show(null);
      feedback.textContent = '';
      if (st.status === 'correct') setStatus(st.viewed ? 'shown' : '');
      else save();
    }

    function check() {
      var results = marks.map(function (entry) {
        var result = gradeAnswer(entry.get(), entry.p);
        var message = entry.field.show(result);
        if (message) result.summary = entry.field.name + ': ' + message;
        return result;
      });
      var firstWrong = results.findIndex(function (result) { return !result.correct; });
      if (firstWrong === -1) {
        if (st.viewed && st.status !== 'correct') {
          feedback.textContent = 'Correct. You viewed the solution first.';
          setStatus('shown');
        } else {
          feedback.textContent = 'Correct.';
          setStatus('correct');
        }
        return;
      }
      var incomplete = results.some(function (result) { return result.empty; });
      var summary = results.filter(function (result) { return result.summary; })
        .map(function (result) { return result.summary; }).join(' ');
      var intro = incomplete && marks.length > 1 ? 'Answer every part, then check again. ' : '';
      feedback.textContent = intro + summary;
      if (st.status === 'correct') setStatus(st.viewed ? 'shown' : '');
      var firstEmpty = results.findIndex(function (result) { return result.empty; });
      marks[firstEmpty >= 0 ? firstEmpty : firstWrong].focus();
    }

    return art;
  }

  function applyFilter() {
    var shown = 0;
    root.querySelectorAll('.gr-item').forEach(function (art) {
      var s = art.dataset.status, f = state.filter;
      var held = navigation.keepsVisible(art);
      var vis = f === 'all' || (f === 'todo' && (s !== 'correct' || held)) || (f === 'review' && art.dataset.marked === 'true');
      art.hidden = !vis; if (vis) shown += 1;
    });
    root.querySelectorAll('.gr-topic').forEach(function (h) {
      var n = h.nextElementSibling, any = false;
      while (n && n.classList.contains('gr-item')) { if (!n.hidden) any = true; n = n.nextElementSibling; }
      h.hidden = !any;
    });
    document.getElementById('empty-note').hidden = shown > 0;
    document.querySelectorAll('.gr-chip').forEach(function (c) { c.setAttribute('aria-pressed', String(c.dataset.filter === state.filter)); });
  }

  function updateProgress() {
    var total = BANK.length, correct = 0, shown = 0;
    BANK.forEach(function (q) { var s = (state.items[q.id] || {}).status; if (s === 'correct') correct += 1; else if (s === 'shown') shown += 1; });
    document.getElementById('progress-label').innerHTML = '<strong>' + correct + ' of ' + total + '</strong> correct' + (shown ? ' · ' + shown + ' solution' + (shown > 1 ? 's' : '') + ' viewed' : '');
    document.getElementById('bar-correct').style.width = (correct / total * 100) + '%';
    document.getElementById('bar-shown').style.width = (shown / total * 100) + '%';
    if (state.filter !== 'all') applyFilter();
  }

  /* ---------- toolbar ---------- */
  document.getElementById('new-numbers').addEventListener('click', function () {
    if (actions.hasWork(state.items) && !window.confirm('Replace this practice set? This clears the answers, scores, and review marks in this part.')) return;
    var seed; do { seed = 1 + Math.floor(Math.random() * 1e6); } while (seed === state.seed);
    state = { seed: seed, items: {}, filter: 'all' };
    save(); render();
    document.getElementById('review').scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
  document.getElementById('reset').addEventListener('click', function () {
    if (actions.hasWork(state.items) && !window.confirm('Start this part over? This clears its answers, scores, and review marks.')) return;
    state = blank(); save(); render();
  });
  document.getElementById('print').addEventListener('click', function () { window.print(); });
  document.querySelectorAll('.gr-chip').forEach(function (c) {
    c.addEventListener('click', function () {
      if (state.filter !== c.dataset.filter) navigation.clear();
      state.filter = c.dataset.filter; save(); applyFilter();
    });
  });

  /* Keep the progress bar just below the site's sticky course bar. */
  (function () {
    var bar = document.querySelector('.course-bar');
    function fit() { if (bar) document.documentElement.style.setProperty('--gr-bar-h', bar.getBoundingClientRect().height + 'px'); }
    fit(); window.addEventListener('resize', fit);
  })();

  document.querySelectorAll('.fr-topics a').forEach(function (link) {
    link.addEventListener('click', function () {
      if (state.filter !== 'all') {
        navigation.clear();
        state.filter = 'all';
        save();
        applyFilter();
      }
    });
  });

  render();
})();
