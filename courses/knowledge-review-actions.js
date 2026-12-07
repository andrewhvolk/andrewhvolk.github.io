/* Interaction helpers shared by the three MATH 114 review parts. */
(function (root) {
  'use strict';

  function hasWork(items) {
    return Object.values(items).some(function (item) {
      return item.status || item.marked || item.viewed || item.variantSeed ||
        Object.values(item.inputs || {}).some(function (value) { return String(value).trim(); });
    });
  }

  function anotherVersion(make, current) {
    var signature = JSON.stringify(current);
    for (var attempt = 0; attempt < 64; attempt++) {
      var seed = 1 + Math.floor(Math.random() * 1e6);
      var data = make(seed);
      if (JSON.stringify(data) !== signature) return { seed: seed, data: data };
    }
    return null;
  }

  function fieldFeedback(part, controls, mark, label) {
    controls.forEach(function (control) {
      var description = control.getAttribute('aria-describedby');
      control.setAttribute('aria-describedby', description ? description + ' ' + mark.id : mark.id);
    });
    return {
      name: label.textContent,
      show: function (result) {
        var message = '';
        if (result && !result.correct) {
          if (result.empty) message = part.type === 'c' ? 'Choose an option.' : 'Enter an answer.';
          else if (result.invalid) message = 'Enter a valid number.';
          else if (result.hint) message = result.hint;
          else if (result.rounding) message = part.dp === 0 ? 'Check rounding to the nearest whole number.' :
            'Check rounding to ' + part.dp + (part.dp === 1 ? ' decimal place.' : ' decimal places.');
          else message = part.type === 'c' ? 'Try a different option.' : 'Check your calculation.';
        }
        mark.textContent = message || (result && result.correct ? 'Correct' : '');
        mark.className = 'gr-mark' + (!result ? '' : (result.correct ? ' ok' : ' no'));
        controls.forEach(function (control) {
          if (message) control.setAttribute('aria-invalid', 'true');
          else control.removeAttribute('aria-invalid');
        });
        return message;
      }
    };
  }

  function questionNavigation(review, getFilter, applyFilter) {
    var pending = new Set();
    function focusQuestion(card) {
      var heading = card.querySelector('h3');
      heading.focus({ preventScroll: true });
      heading.scrollIntoView({ block: 'center' });
    }
    return {
      hold: function (card) { if (getFilter() === 'todo') pending.add(card.id); },
      clear: function () { pending.clear(); },
      keepsVisible: function (card) {
        var held = getFilter() === 'todo' && pending.has(card.id) && card.dataset.status === 'correct';
        card.querySelector('.gr-next-question').hidden = !held;
        return held;
      },
      next: function (card) {
        var cards = Array.from(review.querySelectorAll('.gr-item'));
        var index = cards.indexOf(card);
        pending.delete(card.id);
        applyFilter();
        var next = cards.slice(index + 1).concat(cards.slice(0, index)).find(function (item) { return !item.hidden; });
        if (next) focusQuestion(next);
        else document.querySelector('.gr-chip[data-filter="todo"]').focus();
      },
      focus: focusQuestion
    };
  }

  root.math114ReviewActions = {
    hasWork: hasWork, anotherVersion: anotherVersion, fieldFeedback: fieldFeedback, questionNavigation: questionNavigation
  };
})(window);
