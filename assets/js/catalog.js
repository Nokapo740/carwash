/* Köbik — catalog page: pictures, section filter, highlight of the service named in the address. */
(function () {
  'use strict';
  var K = window.Kobik || {};

  function pictures() {
    [].forEach.call(document.querySelectorAll('[data-art]'), function (box) {
      var s = K.service && K.service(box.getAttribute('data-art'));
      if (!s) return;
      if (s.img) {
        var img = new Image();
        img.src = s.img; img.alt = K.t('{0}: изображение услуги', K.t(s.name));
        img.loading = 'lazy'; img.decoding = 'async'; img.width = 600; img.height = 400;
        box.appendChild(img);
        var mark = document.createElement('span');
        mark.className = 'ai-mark'; mark.textContent = K.t('Изображение создано ИИ');
        box.appendChild(mark);
        box.classList.add('has-img');
      } else if (K.drawArt) {
        K.drawArt(box, s.art);
      }
    });
  }

  function filters() {
    var btns = [].slice.call(document.querySelectorAll('[data-filter]'));
    var cats = [].slice.call(document.querySelectorAll('.cat'));
    btns.forEach(function (b) {
      b.addEventListener('click', function () {
        var f = b.getAttribute('data-filter'), bar = b.parentNode;
        var hh = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--hh')) || 64;
        var stuck = bar.getBoundingClientRect().top <= hh + 1;
        btns.forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
        cats.forEach(function (c) { c.hidden = f !== 'all' && c.getAttribute('data-cat') !== f; });
        /* when the bar is stuck under the header, bring the list back to its start */
        var list = cats.filter(function (c) { return !c.hidden; })[0];
        if (stuck && list) {
          var y = 0, el = list; while (el) { y += el.offsetTop; el = el.offsetParent; }
          window.scrollTo({ top: Math.max(0, y - hh - bar.offsetHeight - 12), behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
        }
      });
    });
  }

  function focusItem() {
    var id = location.hash.slice(1);
    var el = id && document.getElementById(id);
    if (el && el.classList.contains('item')) el.classList.add('is-target');
  }

  K.ready(function () { pictures(); filters(); focusItem(); });
})();
