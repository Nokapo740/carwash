/* Köbik — booking page.
   Our own form works everywhere and keeps the visitor's bookings in this browser.
   When bookingFormUrl is set in config.js, the Google Form is embedded instead
   (except inside the Claude preview, where frames of other sites are blocked). */
(function () {
  'use strict';
  var K = window.Kobik || {}, T = K.t;
  var OPEN = 8 * 60, CLOSE = 23 * 60, STEP = 30, AHEAD = 60, KEY = 'kobik.bookings', ME = 'kobik.me';
  var DAYS = ['воскресенье', 'понедельник', 'вторник', 'среда', 'четверг', 'пятница', 'суббота'];
  var MONTHS = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
  var PHONE = /^(\+7|8)[\s-]?\(?7\d{2}\)?[\s-]?\d{3}[\s-]?\d{2}[\s-]?\d{2}$/;
  var EMAIL = /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)*\.[a-zа-я]{2,}$/i;

  /* ---------- small helpers ---------- */
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var pad = function (n) { return (n < 10 ? '0' : '') + n; };
  var ymd = function (d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
  var parse = function (s) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ''); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null; };
  var hhmm = function (t) { return pad(Math.floor(t / 60)) + ':' + pad(t % 60); };
  var addDays = function (d, n) { var x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() + n); return x; };
  function minutes(s) { var h = /(\d+)\s*ч/.exec(s.time), m = /(\d+)\s*мин/.exec(s.time); return (h ? +h[1] * 60 : 0) + (m ? +m[1] : 0); }
  function duration(n) { var h = Math.floor(n / 60), m = n % 60; return (h ? T(h + ' ч') : '') + (h && m ? ' ' : '') + (m ? T(m + ' мин') : ''); }
  function dayName(d) {
    var today = new Date(), diff = Math.round((addDays(d, 0) - addDays(today, 0)) / 864e5);
    var base = d.getDate() + ' ' + T(MONTHS[d.getMonth()]);
    if (diff === 0) return T('Сегодня, {0}', base);
    if (diff === 1) return T('Завтра, {0}', base);
    return base + ', ' + T(DAYS[d.getDay()]);
  }
  function load(k, dflt) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? dflt : v; } catch (e) { return dflt; } }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
  function niceTel(v) {
    var d = String(v).replace(/\D/g, '');
    if (d.length === 11 && (d[0] === '8' || d[0] === '7')) d = d.slice(1);
    if (d.length !== 10) return v.trim();
    return '+7 ' + d.slice(0, 3) + ' ' + d.slice(3, 6) + ' ' + d.slice(6, 8) + ' ' + d.slice(8);
  }

  function fillServices(sel) {
    K.CATS.forEach(function (cat) {
      var g = document.createElement('optgroup'); g.label = T(cat.name);
      K.SERVICES.filter(function (s) { return s.cat === cat.id; }).forEach(function (s) {
        var o = document.createElement('option'); o.value = s.id; o.textContent = T(s.name) + ' — ' + K.money(s.price); g.appendChild(o);
      });
      sel.appendChild(g);
    });
  }

  /* ---------- Google Form mode ---------- */
  function formSrc(id) {
    var c = K.cfg(), url = (c.bookingFormUrl || '').replace(/"/g, '');
    if (!url) return '';
    if (!/[?&]embedded=true/.test(url)) url += (url.indexOf('?') < 0 ? '?' : '&') + 'embedded=true';
    var s = id && K.service(id), entry = (c.bookingServiceEntry || '').trim();
    if (s && /^entry\.\d+$/.test(entry)) url += '&usp=pp_url&' + entry + '=' + encodeURIComponent(K.formLabel(s));
    return url;
  }
  var plain = function (u) { return u.replace(/([?&])embedded=true&?/, '$1').replace(/[?&]$/, ''); };

  function googleMode(start) {
    var c = K.cfg(), box = $('[data-form]'), sel = $('[data-svc-g]');
    var canPrefill = /^entry\.\d+$/.test((c.bookingServiceEntry || '').trim());
    $('[data-bform]').hidden = true; $('[data-sum]').hidden = true;
    $('[data-pick]').hidden = false; box.hidden = false;
    fillServices(sel); sel.value = start;
    var frame = document.createElement('iframe');
    frame.title = T('Форма записи на мойку'); frame.src = formSrc(start);
    box.appendChild(frame);
    var open = document.createElement('p'); open.className = 'embed__open';
    open.innerHTML = T('Форма не помещается?') + ' <a target="_blank" rel="noopener">' + T('Открыть её в новой вкладке') + '</a>';
    open.querySelector('a').href = plain(formSrc(start));
    box.appendChild(open);
    $('[data-svc-prefill]').hidden = !canPrefill;
    $('[data-svc-manual]').hidden = canPrefill;
    function update(reload) {
      var s = K.service(sel.value);
      $('[data-svc-price]').textContent = K.money(s.price);
      $('[data-svc-note]').textContent = T('{0}, {1}. Цена одна для любого кузова.', T(s.name), T(s.time));
      if (history.replaceState) history.replaceState(null, '', '?service=' + s.id + location.hash);
      if (reload && canPrefill) { frame.src = formSrc(s.id); open.querySelector('a').href = plain(formSrc(s.id)); }
    }
    sel.addEventListener('change', function () { update(true); });
    update(false);
  }

  /* ---------- our own form ---------- */
  function ownMode(start) {
    var f = $('[data-bform]'), done = $('[data-done]');
    var el = {
      svc: $('#f-svc'), date: $('#f-date'), time: $('#f-time'), cars: $('#f-cars'),
      name: $('#f-name'), phone: $('#f-phone'), email: $('#f-email'), comment: $('#f-comment')
    };
    var touched = {};
    fillServices(el.svc); el.svc.value = start;

    var c = K.cfg();
    if (c.bookingFormUrl) {
      var note = $('[data-demo-note]');
      note.appendChild(document.createTextNode(' ' + T('Официальная форма записи —') + ' '));
      var a = document.createElement('a'); a.href = plain(formSrc(start)); a.target = '_blank'; a.rel = 'noopener'; a.textContent = T('в Google Формах');
      note.appendChild(a); note.appendChild(document.createTextNode('.'));
    }

    var today = new Date();
    el.date.min = ymd(today); el.date.max = ymd(addDays(today, AHEAD));
    var me = load(ME, {});
    if (me.name) el.name.value = me.name;
    if (me.phone) el.phone.value = me.phone;
    if (me.email) el.email.value = me.email;

    var svc = function () { return K.service(el.svc.value); };
    var cars = function () { var n = parseInt(el.cars.value, 10); return isNaN(n) ? 1 : Math.min(5, Math.max(1, n)); };
    function slots(dstr) {
      var d = parse(dstr); if (!d) return [];
      var need = minutes(svc()) * cars(), out = [], isToday = dstr === ymd(new Date());
      var now = new Date(), soon = now.getHours() * 60 + now.getMinutes() + 30;
      for (var t = OPEN; t + need <= CLOSE; t += STEP) if (!isToday || t >= soon) out.push(t);
      return out;
    }
    if (!slots(ymd(today)).length) el.date.value = ymd(addDays(today, 1)); else el.date.value = ymd(today);

    function fillTimes() {
      var keep = el.time.value, list = slots(el.date.value);
      el.time.innerHTML = '';
      if (!list.length) {
        var o = document.createElement('option'); o.value = ''; o.textContent = T('Нет свободного времени'); el.time.appendChild(o);
      }
      list.forEach(function (t) { var o = document.createElement('option'); o.value = hhmm(t); o.textContent = hhmm(t); el.time.appendChild(o); });
      if (keep && [].some.call(el.time.options, function (o) { return o.value === keep; })) el.time.value = keep;
    }

    var rules = {
      date: function () {
        var d = parse(el.date.value);
        if (!d) return 'Выберите дату';
        if (el.date.value < el.date.min) return 'Эта дата уже прошла';
        if (el.date.value > el.date.max) return T('Записаться можно не дальше чем на {0} дней вперёд', AHEAD);
        return '';
      },
      time: function () {
        if (rules.date()) return '';
        if (!slots(el.date.value).length) {
          return cars() > 1 && minutes(svc()) >= 60
            ? 'Столько машин на эту услугу за один день не успеем. Уменьшите число машин или выберите другой день.'
            : 'На этот день свободного времени уже нет. Выберите другой день.';
        }
        return el.time.value ? '' : 'Выберите время';
      },
      name: function () { return el.name.value.trim().length >= 2 ? '' : 'Напишите, как к вам обращаться'; },
      phone: function () {
        var v = el.phone.value.trim();
        if (!v) return 'Введите телефон, чтобы мы могли подтвердить запись';
        return PHONE.test(v) ? '' : 'Нужен казахстанский мобильный: +7 7XX XXX XX XX или 8 7XX XXX XX XX';
      },
      email: function () {
        var v = el.email.value.trim();
        if (!v) return 'Введите почту — на неё придёт подтверждение';
        return EMAIL.test(v) ? '' : 'Проверьте почту: нужны @ и домен, например name@mail.kz';
      }
    };
    var labels = { date: 'Дата', time: 'Время', name: 'Имя', phone: 'Телефон', email: 'Email' };
    function checkText(keys) {
      return T(keys.length === 1 ? 'Проверьте поле: {0}.' : 'Проверьте поля: {0}.', keys.map(function (k) { return T(labels[k]); }).join(', '));
    }

    function check(k) {
      var msg = T(rules[k]()), box = $('#e-' + k);
      box.textContent = msg; box.hidden = !msg;
      el[k].setAttribute('aria-invalid', msg ? 'true' : 'false');
      el[k].closest('.field').classList.toggle('is-bad', !!msg);
      var sum = $('[data-err-sum]');
      if (!sum.hidden) {
        var still = Object.keys(labels).filter(function (x) { return el[x].getAttribute('aria-invalid') === 'true'; });
        if (!still.length) sum.hidden = true;
        else sum.textContent = checkText(still);
      }
      return !msg;
    }

    function summary() {
      var s = svc(), n = cars(), d = parse(el.date.value), t = el.time.value;
      $('[data-sum-svc]').textContent = T(s.name);
      $('[data-sum-when]').textContent = d ? dayName(d) + (t ? ', ' + t : '') : T('Выберите день');
      $('[data-sum-cars]').textContent = n + ' × ' + K.money(s.price);
      $('[data-sum-dur]').textContent = duration(minutes(s) * n);
      $('[data-sum-total]').textContent = K.money(s.price * n);
      $('[data-sum-total2]').textContent = K.money(s.price * n);
      $('[data-sum-line]').textContent = T(s.name) + ', ' + n + ' ' + T(n === 1 ? 'машина' : 'машины');
      $('[data-day]').textContent = d && !rules.date() ? dayName(d) : '';
      if (history.replaceState) history.replaceState(null, '', '?service=' + s.id + location.hash);
    }

    function refresh() { fillTimes(); if (touched.time || touched.date) check('time'); summary(); }

    el.svc.addEventListener('change', refresh);
    el.date.addEventListener('change', function () { touched.date = true; check('date'); refresh(); });
    el.time.addEventListener('change', function () { touched.time = true; check('time'); summary(); });
    el.cars.addEventListener('input', function () { refresh(); });
    el.cars.addEventListener('blur', function () { el.cars.value = cars(); refresh(); });
    [].forEach.call(f.querySelectorAll('[data-step]'), function (b) {
      b.addEventListener('click', function () { el.cars.value = Math.min(5, Math.max(1, cars() + +b.getAttribute('data-step'))); refresh(); });
    });
    ['name', 'phone', 'email'].forEach(function (k) {
      el[k].addEventListener('blur', function () {
        if (k === 'phone' && el.phone.value.trim()) el.phone.value = niceTel(el.phone.value);
        if (el[k].value.trim()) touched[k] = true;
        if (touched[k]) check(k);
      });
      el[k].addEventListener('input', function () { if (el[k].getAttribute('aria-invalid') === 'true') check(k); });
    });

    f.addEventListener('submit', function (e) {
      e.preventDefault();
      if (el.phone.value.trim()) el.phone.value = niceTel(el.phone.value);
      var bad = ['date', 'time', 'name', 'phone', 'email'].filter(function (k) { touched[k] = true; return !check(k); });
      var sum = $('[data-err-sum]');
      if (bad.length) {
        sum.textContent = checkText(bad);
        sum.hidden = false;
        el[bad[0]].focus();
        return;
      }
      sum.hidden = true;
      var s = svc(), n = cars(), pay = (f.querySelector('input[name="pay"]:checked') || {}).value || 'card';
      var b = {
        id: 'K-' + (1000 + Math.floor(Math.random() * 9000)), service: s.id, date: el.date.value, time: el.time.value, cars: n,
        name: el.name.value.trim(), phone: el.phone.value.trim(), email: el.email.value.trim(),
        comment: el.comment.value.trim(), pay: pay, total: s.price * n, created: Date.now()
      };
      var all = load(KEY, []); all.push(b);
      var stored = save(KEY, all);
      save(ME, { name: b.name, phone: b.phone, email: b.email });
      showDone(b, stored);
      mine();
    });

    function row(dl, k, v) {
      var w = document.createElement('div'), dt = document.createElement('dt'), dd = document.createElement('dd');
      dt.textContent = T(k); dd.textContent = v; w.appendChild(dt); w.appendChild(dd); dl.appendChild(w);
    }
    function showDone(b, stored) {
      var s = K.service(b.service), d = parse(b.date);
      $('[data-done-text]').textContent = T('Ждём вас: {0}, в {1}. Номер заявки {2}.', dayName(d).replace(/^С/, 'с').replace(/^З/, 'з').replace(/^T/, 't'), b.time, b.id);
      var dl = $('[data-done-list]'); dl.innerHTML = '';
      row(dl, 'Услуга', T(s.name));
      row(dl, 'Машин', String(b.cars));
      row(dl, 'Итого', K.money(b.total));
      row(dl, 'Оплата', T(b.pay === 'cash' ? 'Наличными на месте' : 'Картой на месте'));
      row(dl, 'Имя', b.name);
      row(dl, 'Телефон', b.phone);
      row(dl, 'Email', b.email);
      if (b.comment) row(dl, 'Комментарий', b.comment);
      if (!stored) row(dl, 'Сохранение', T('Браузер не дал сохранить заявку — запишите номер'));
      f.hidden = true; done.hidden = false;
      done.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      done.focus({ preventScroll: true });
    }
    $('[data-again]').addEventListener('click', function () {
      el.comment.value = ''; el.cars.value = 1; touched = {};
      ['date', 'time'].forEach(function (k) { $('#e-' + k).hidden = true; el[k].closest('.field').classList.remove('is-bad'); el[k].setAttribute('aria-invalid', 'false'); });
      done.hidden = true; f.hidden = false; refresh(); el.svc.focus();
    });

    function mine() {
      var list = load(KEY, []).filter(function (b) { return b.date >= ymd(new Date()) && K.service(b.service); });
      list.sort(function (a, b) { return (a.date + a.time) < (b.date + b.time) ? -1 : 1; });
      var box = $('[data-mine]'), ul = $('[data-mine-list]');
      box.hidden = !list.length; ul.innerHTML = '';
      list.forEach(function (b) {
        var li = document.createElement('li'), t = document.createElement('div'), x = document.createElement('button');
        var name = document.createElement('b'); name.textContent = T(K.service(b.service).name);
        var when = document.createElement('span'); when.textContent = dayName(parse(b.date)) + ', ' + b.time;
        var num = document.createElement('small'); num.textContent = T('Заявка {0}', b.id);
        t.appendChild(name); t.appendChild(when); t.appendChild(num);
        x.type = 'button'; x.className = 'mine__x'; x.textContent = T('Отменить');
        x.setAttribute('aria-label', T('Отменить заявку {0}', b.id));
        x.addEventListener('click', function () {
          save(KEY, load(KEY, []).filter(function (o) { return o.id !== b.id || o.created !== b.created; }));
          mine();
          var st = $('[data-mine-status]'); if (st) st.textContent = T('Заявка {0} отменена.', b.id);
        });
        li.appendChild(t); li.appendChild(x); ul.appendChild(li);
      });
    }

    refresh(); mine();
  }

  K.ready(function () {
    if (!K.SERVICES || !$('[data-bform]')) return;
    var start = K.service(K.qs('service')) ? K.qs('service') : 'express';
    if (K.cfg().bookingFormUrl && !K.inClaude()) googleMode(start); else ownMode(start);
  });
})();
