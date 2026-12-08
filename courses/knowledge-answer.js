/* Numeric and choice checks shared by the three MATH 114 reviews. */
(function (root) {
  'use strict';

  var currency = /^(?:dollars?|dollars per hour)$/i;
  var unitAliases = {
    '°C': ['C', '°C', '° C'],
    '°F': ['F', '°F', '° F'],
    'lb': ['lb', 'lbs', 'pound', 'pounds'],
    'kg': ['kg', 'kilogram', 'kilograms'],
    'g': ['g', 'gram', 'grams'],
    'hours': ['h', 'hr', 'hrs', 'hour', 'hours'],
    'tons': ['ton', 'tons', 'US ton', 'US tons'],
    'dollars per hour': ['dollar per hour', 'dollars per hour', 'per hour', '/hr', '/h'],
    'years': ['yr', 'yrs', 'year', 'years'],
    '% support': ['%', '% support']
  };
  var decimal = /^(?:[+-]?(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d*)?|[+-]?\.\d+)$/;

  function parseDecimal(value) {
    return decimal.test(value) ? Number(value.replace(/,/g, '')) : NaN;
  }

  function parseNumber(raw, part) {
    var value = String(raw).trim().replace(/[−–]/g, '-').replace(/\s+/g, ' ');
    var unit = part.unit || '';
    if (part.prefix === '$' || currency.test(unit)) value = value.replace(/^([+-]?)\$\s*/, '$1');
    var suffixes = (unitAliases[unit] || (unit ? [unit] : [])).slice();
    if (part.prefix === '$') suffixes.push('dollar', 'dollars');
    if (suffixes.length) {
      var suffix = suffixes.sort(function (a, b) { return b.length - a.length; }).find(function (candidate) {
        return value.toLowerCase().endsWith(candidate.toLowerCase());
      });
      if (suffix) value = value.slice(0, -suffix.length).trim();
    }
    if (part.notation !== 'ordinary' && value.includes('/')) {
      var terms = value.split('/');
      if (terms.length !== 2) return NaN;
      var numerator = parseDecimal(terms[0].trim()), denominator = parseDecimal(terms[1].trim());
      return denominator !== 0 ? numerator / denominator : NaN;
    }
    return parseDecimal(value);
  }

  function rounded(value, places) {
    return Number(value.toLocaleString('en-US', {
      maximumFractionDigits: places, useGrouping: false
    }));
  }

  function matchesNumber(value, expected, places) {
    if (!Number.isFinite(value) || !Number.isFinite(expected)) return false;
    var display = rounded(expected, places);
    var slack = 4 * Number.EPSILON * Math.max(Math.abs(expected), Math.abs(display));
    if (Math.abs(value - display) <= slack) return true;
    // An unrounded result is useful only when the answer itself needs rounding.
    return Math.abs(expected - display) > slack && rounded(value, places) === display;
  }

  function evaluate(raw, part) {
    if (!String(raw).trim()) return { empty: true, correct: false };
    if (part.type === 'c') return { correct: String(raw) === String(part.answer) };
    var value = parseNumber(raw, part);
    if (!Number.isFinite(value)) return { correct: false, invalid: true };
    var correct = matchesNumber(value, part.answer, part.dp) ||
      matchesNumber(value, part.alternate, part.dp);
    var trap = !correct && part.traps && part.traps.find(function (entry) {
      return matchesNumber(value, entry[0], part.dp);
    });
    var rounding = !correct && rounded(part.answer, part.dp) !== part.answer &&
      Math.abs(value - part.answer) <= 10 ** -part.dp;
    return { correct: correct, hint: trap ? trap[1] : '', rounding: rounding };
  }

  var api = { evaluate: evaluate, rounded: rounded };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.math114Answer = api;
})(typeof window !== 'undefined' ? window : globalThis);
