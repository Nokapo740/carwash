/* Köbik — small drawn pictures: a car in a given wash state, or a car seat.
   <div data-car="suv" data-paint="red" data-split="wax gloss"></div>
   <div data-seat="foam"></div>                                                */
(function () {
  'use strict';
  var K = window.Kobik = window.Kobik || {};
  var n = 0;

  /* left half of the car (tail) gets layer a, right half (nose) gets layer b */
  K.drawCar = function (host, o) {
    if (!K.Car) return null;
    var c = new K.Car({ type: o.type || 'sedan', paint: o.paint || 'blue', reflection: !!o.reflection });
    var split = o.split || [];
    var cut = 520, ranges = {};
    function add(layer, a, b) {
      if (!layer) return;
      var list = layer === 'dirt' ? ['dirt', 'haze'] : layer === 'wax' ? ['wax', 'wet'] : [layer];
      list.forEach(function (l) {
        var r = ranges[l];
        ranges[l] = r ? [Math.min(r[0], a), Math.max(r[1], b)] : [a, b];
      });
    }
    add(split[0], -200, cut); add(split[1], cut, 1300);
    ['dirt', 'haze', 'foam', 'wet', 'wax', 'gloss'].forEach(function (l) {
      var r = ranges[l] || [0, 0]; c.setRegion(l, r[0], r[1]);
    });
    c.el.setAttribute('aria-hidden', 'true');
    host.insertBefore(c.el, host.firstChild);
    return c;
  };

  K.drawSeat = function (host, mode) {
    var id = 'seat' + (++n);
    var extra = '';
    if (mode === 'foam') {
      extra = '<g fill="#fff">' +
        [[132, 126, 15], [150, 118, 11], [168, 128, 14], [190, 120, 12], [206, 129, 10], [116, 132, 9], [92, 88, 12], [99, 70, 9], [86, 104, 8], [104, 56, 7]].map(function (b) {
          return '<circle cx="' + b[0] + '" cy="' + b[1] + '" r="' + b[2] + '"/>';
        }).join('') + '</g><g fill="none" stroke="#9fdcea" stroke-width="2">' +
        '<circle cx="150" cy="118" r="5"/><circle cx="92" cy="88" r="4"/><circle cx="190" cy="120" r="4"/></g>';
    } else if (mode === 'air') {
      extra = '<g fill="none" stroke="#00afca" stroke-width="5" stroke-linecap="round" opacity=".85">' +
        '<path d="M150 70c12-10 24 10 36 0s24 10 36 0"/><path d="M160 46c12-10 24 10 36 0s24 10 36 0"/><path d="M146 94c12-10 24 10 36 0s24 10 36 0"/></g>' +
        '<g fill="#bfeef6"><circle cx="246" cy="58" r="7"/><circle cx="258" cy="82" r="4"/><circle cx="236" cy="96" r="5"/></g>';
    } else {
      extra = '<g fill="none" stroke="#ffc20e" stroke-width="4" stroke-linecap="round">' +
        '<path d="M222 70v18M213 79h18"/><path d="M246 104v10M241 109h10"/><path d="M118 44v12M112 50h12"/></g>' +
        '<path d="M196 152h70" stroke="#3d5a66" stroke-width="8" stroke-linecap="round"/><path d="M256 152l14-40" stroke="#3d5a66" stroke-width="7" stroke-linecap="round"/>' +
        '<rect x="170" y="144" width="34" height="16" rx="6" fill="#0b2e3a"/>';
    }
    host.insertAdjacentHTML('afterbegin',
      '<svg class="seat" viewBox="0 0 300 200" aria-hidden="true" focusable="false"><defs>' +
      '<linearGradient id="' + id + 'a" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4b6d7b"/><stop offset="1" stop-color="#17323d"/></linearGradient>' +
      '<linearGradient id="' + id + 'b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5d808e"/><stop offset="1" stop-color="#21404c"/></linearGradient></defs>' +
      '<ellipse cx="150" cy="176" rx="120" ry="8" fill="#0b2e3a" opacity=".12"/>' +
      '<path d="M96 172v-14h110v14" fill="none" stroke="#7d97a1" stroke-width="6" stroke-linejoin="round"/>' +
      '<path d="M84 128 66 52c-3-13 4-24 17-26l14-2c12-2 21 5 24 17l18 86z" fill="url(#' + id + 'a)"/>' +
      '<path d="M76 46 72 30M98 42l-3-16" stroke="#7d97a1" stroke-width="5" stroke-linecap="round"/>' +
      '<rect x="60" y="4" width="52" height="28" rx="13" transform="rotate(-10 86 18)" fill="url(#' + id + 'b)"/>' +
      '<path d="M80 152c-3-18 7-30 27-32l104-6c18-1 29 9 27 25l-1 8c-1 7-7 11-14 11H95c-8 0-14-1-15-6z" fill="url(#' + id + 'b)"/>' +
      '<path d="M102 124c30-3 66-5 104-6" fill="none" stroke="#7fa2b0" stroke-width="3" stroke-linecap="round" opacity=".6"/>' +
      '<path d="M88 116 74 54" fill="none" stroke="#7fa2b0" stroke-width="3" stroke-linecap="round" opacity=".5"/>' +
      extra + '</svg>');
  };

  K.drawArt = function (host, art) {
    if (!art) return;
    if (art.seat) K.drawSeat(host, art.seat);
    else K.drawCar(host, { type: art.car, paint: art.paint, split: art.split });
  };

  function auto() {
    [].forEach.call(document.querySelectorAll('[data-car]'), function (el) {
      if (el.querySelector('svg.car')) return;
      K.drawCar(el, {
        type: el.getAttribute('data-car'), paint: el.getAttribute('data-paint') || 'blue',
        split: (el.getAttribute('data-split') || 'gloss gloss').split(' ')
      });
    });
    [].forEach.call(document.querySelectorAll('[data-seat]'), function (el) {
      if (!el.querySelector('svg.seat')) K.drawSeat(el, el.getAttribute('data-seat'));
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', auto); else auto();
})();
