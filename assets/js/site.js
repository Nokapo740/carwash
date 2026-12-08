/* Köbik — shared behaviour: menu, prices and contacts from one source, optional Botpress bubble.
   Loaded in <head> without defer so the html classes are set before first paint. */
(function () {
  'use strict';
  var doc = document.documentElement;
  doc.classList.add('js');
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) doc.classList.add('rm');

  var K = window.Kobik = window.Kobik || {};
  K.cfg = function () { return window.KOBIK_CONFIG || {}; };
  K.ready = function (fn) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn); else fn();
  };
  K.qs = function (name) {
    var m = new RegExp('[?&]' + name + '=([^&#]*)').exec(location.search);
    return m ? decodeURIComponent(m[1].replace(/\+/g, ' ')) : '';
  };
  K.bookingLink = function (id) { return 'booking.html' + (id ? '?service=' + encodeURIComponent(id) : '') + '#form'; };

  function menu() {
    var btn = document.querySelector('.menu-btn'), sheet = document.getElementById('sheet');
    if (!btn || !sheet) return;
    function set(open) {
      document.body.classList.toggle('menu-open', open);
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      btn.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
      if (open) { var a = sheet.querySelector('a'); if (a) a.focus(); }
    }
    btn.addEventListener('click', function () { set(btn.getAttribute('aria-expanded') !== 'true'); });
    sheet.addEventListener('click', function (e) { if (e.target.closest('a')) set(false); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && btn.getAttribute('aria-expanded') === 'true') { set(false); btn.focus(); }
    });
    var wide = matchMedia('(min-width: 1081px)');
    var close = function () { if (wide.matches) set(false); };
    if (wide.addEventListener) wide.addEventListener('change', close); else wide.addListener(close);
  }

  function prices() {
    if (!K.service) return;
    [].forEach.call(document.querySelectorAll('[data-price]'), function (el) {
      var s = K.service(el.getAttribute('data-price'));
      if (s) el.textContent = K.money(s.price);
    });
    [].forEach.call(document.querySelectorAll('[data-time]'), function (el) {
      var s = K.service(el.getAttribute('data-time'));
      if (s) el.textContent = s.time;
    });
  }

  function contacts() {
    var c = K.cfg().contacts || {};
    [].forEach.call(document.querySelectorAll('[data-contact]'), function (el) {
      var key = el.getAttribute('data-contact'), v = c[key];
      if (!v) { if (key === 'instagram') el.closest('li, div, p').hidden = true; return; }
      el.textContent = key === 'instagram' ? v.replace(/^https?:\/\/(www\.)?instagram\.com\//, '@').replace(/\/$/, '') : v;
      if (key === 'phone') el.href = 'tel:' + v.replace(/[^\d+]/g, '');
      if (key === 'email') el.href = 'mailto:' + v;
      if (key === 'instagram') el.href = /^https?:/.test(v) ? v : 'https://instagram.com/' + v.replace(/^@/, '');
    });
  }

  function botpress() {
    var list = K.cfg().botpressScripts || [];
    var i = 0;
    (function next() {
      if (i >= list.length) return;
      var s = document.createElement('script');
      s.src = list[i++]; s.defer = true; s.onload = next; s.onerror = next;
      document.body.appendChild(s);
    })();
  }

  function about() {
    var c = K.cfg(), map = document.querySelector('[data-map]'), team = document.querySelector('[data-team]');
    if (map && c.mapUrl) {
      map.innerHTML = '';
      var f = document.createElement('iframe');
      f.src = c.mapUrl; f.title = 'Карта: ' + ((c.contacts || {}).address || 'Köbik');
      f.loading = 'lazy'; f.referrerPolicy = 'no-referrer-when-downgrade';
      map.appendChild(f);
    }
    if (team && c.team && c.team.length) {
      team.textContent = 'Над проектом работали: ' + c.team.join(', ') + '.';
      team.hidden = false;
    }
  }

  K.ready(function () { menu(); prices(); contacts(); about(); botpress(); });
})();
