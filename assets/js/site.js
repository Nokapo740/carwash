/* Köbik — shared behaviour: language, menu, prices and contacts from one source, optional Botpress bubble.
   Loaded in <head> without defer so the html classes are set before first paint. */
(function () {
  'use strict';
  var doc = document.documentElement;
  doc.classList.add('js');
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) doc.classList.add('rm');

  var K = window.Kobik = window.Kobik || {};
  K.cfg = function () { return window.KOBIK_CONFIG || {}; };
  /* true inside the Claude preview: frames of other sites and the camera are blocked there */
  K.inClaude = function () { return !!(window.claude && typeof window.claude.use === 'function'); };
  K.ready = function (fn) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn); else fn();
  };
  K.qs = function (name) {
    var m = new RegExp('[?&]' + name + '=([^&#]*)').exec(location.search);
    return m ? decodeURIComponent(m[1].replace(/\+/g, ' ')) : '';
  };

  /* ---------- language: Russian in the pages, English from en.js ---------- */
  var asked = K.qs('lang'), saved = '';
  try { saved = localStorage.getItem('kobik.lang'); } catch (e) {}
  K.lang = (asked || saved) === 'en' ? 'en' : 'ru';
  function remember(l) { try { localStorage.setItem('kobik.lang', l); } catch (e) {} }
  if (asked) remember(K.lang);
  doc.lang = K.lang;
  if (K.lang === 'en') doc.classList.add('tr');
  /* Russian text → English, in any interface language (the assistant needs both) */
  K.en = function (ru) {
    var k = String(ru).replace(/\s+/g, ' ').trim(), d = window.KOBIK_EN || {}, m;
    if (d.hasOwnProperty(k)) return d[k];
    if ((m = /^«(.+)»$/.exec(k))) return '“' + K.en(m[1]) + '”';
    if ((m = /^(\d+) (мин|ч)$/.exec(k))) return m[1] + (m[2] === 'ч' ? ' h' : ' min');
    return ru;
  };
  /* text in the interface language; {0}, {1} take the next arguments */
  K.t = function (ru) {
    var a = arguments;
    return (K.lang === 'en' ? K.en(ru) : ru).replace(/\{(\d)\}/g, function (_, i) { return a[+i + 1]; });
  };
  function translate() {
    if (K.lang !== 'en') return;
    try {
      [].forEach.call(document.querySelectorAll('[data-en]'), function (el) { el.innerHTML = el.getAttribute('data-en'); });
      var w = document.createTreeWalker(doc, NodeFilter.SHOW_TEXT), n, cyr = /[\u0400-\u04FF]/;
      while ((n = w.nextNode())) if (cyr.test(n.data)) n.data = n.data.replace(/\S(?:[\s\S]*\S)?/, K.en);
      ['aria-label', 'alt', 'title', 'placeholder', 'content'].forEach(function (at) {
        [].forEach.call(document.querySelectorAll('[' + at + ']'), function (el) {
          var v = el.getAttribute(at); if (cyr.test(v)) el.setAttribute(at, K.en(v));
        });
      });
    } finally { doc.classList.remove('tr'); }
  }
  function language() {
    var btn = document.querySelector('[data-lang]');
    if (!btn) return;
    if (K.lang === 'en') { btn.textContent = 'RU'; btn.lang = 'ru'; btn.setAttribute('aria-label', 'Переключить на русский'); }
    btn.addEventListener('click', function () {
      var to = K.lang === 'en' ? 'ru' : 'en';
      var q = location.search.replace(/([?&])lang=[^&]*&?/, '$1').replace(/[?&]$/, '');
      remember(to);
      location.search = q + (q ? '&' : '?') + 'lang=' + to;
    });
  }

  K.bookingLink = function (id) { return 'booking.html' + (id ? '?service=' + encodeURIComponent(id) : '') + '#form'; };

  function menu() {
    var btn = document.querySelector('.menu-btn'), sheet = document.getElementById('sheet');
    if (!btn || !sheet) return;
    function set(open) {
      document.body.classList.toggle('menu-open', open);
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      btn.setAttribute('aria-label', K.t(open ? 'Закрыть меню' : 'Открыть меню'));
      if (open) { var a = sheet.querySelector('a'); if (a) a.focus(); }
    }
    btn.addEventListener('click', function () { set(btn.getAttribute('aria-expanded') !== 'true'); });
    sheet.addEventListener('click', function (e) { if (e.target.closest('a')) set(false); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && btn.getAttribute('aria-expanded') === 'true') { set(false); btn.focus(); }
    });
    var wide = matchMedia('(min-width: 1180px)');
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
      if (s) el.textContent = K.t(s.time);
    });
  }

  function contacts() {
    var c = K.cfg().contacts || {};
    [].forEach.call(document.querySelectorAll('[data-contact]'), function (el) {
      var key = el.getAttribute('data-contact'), v = c[key];
      if (v) v = K.t(v);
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
    var c = K.cfg(), team = document.querySelector('[data-team]');
    var g = document.querySelector('[data-map-link="google"]');
    if (g && /^https:\/\//.test(c.mapUrl || '')) g.href = c.mapUrl;
    if (team && c.team && c.team.length) {
      team.textContent = K.t('Над проектом работали: {0}.', c.team.join(', '));
      team.hidden = false;
    }
  }

  K.ready(function () { translate(); language(); menu(); prices(); contacts(); about(); botpress(); });
})();
