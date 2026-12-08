/* Köbik — booking page: Google Form in a frame, service picker that pre-fills the form. */
(function () {
  'use strict';
  var K = window.Kobik || {};

  function formSrc(id) {
    var c = K.cfg(), url = (c.bookingFormUrl || '').replace(/"/g, '');
    if (!url) return '';
    if (!/[?&]embedded=true/.test(url)) url += (url.indexOf('?') < 0 ? '?' : '&') + 'embedded=true';
    var s = id && K.service(id), entry = (c.bookingServiceEntry || '').trim();
    if (s && /^entry\.\d+$/.test(entry)) url += '&usp=pp_url&' + entry + '=' + encodeURIComponent(K.formLabel(s));
    return url;
  }

  K.ready(function () {
    var sel = document.querySelector('[data-svc]');
    if (!sel || !K.SERVICES) return;
    var c = K.cfg(), frameBox = document.querySelector('[data-form]'), slot = document.querySelector('[data-form-slot]');
    var canPrefill = !!c.bookingFormUrl && /^entry\.\d+$/.test((c.bookingServiceEntry || '').trim());

    K.CATS.forEach(function (cat) {
      var g = document.createElement('optgroup'); g.label = cat.name;
      K.SERVICES.filter(function (s) { return s.cat === cat.id; }).forEach(function (s) {
        var o = document.createElement('option'); o.value = s.id; o.textContent = s.name + ' — ' + K.money(s.price); g.appendChild(o);
      });
      sel.appendChild(g);
    });
    var start = K.service(K.qs('service')) ? K.qs('service') : 'express';
    sel.value = start;

    var frame = null;
    if (c.bookingFormUrl) {
      frameBox.hidden = false; slot.hidden = true;
      frame = document.createElement('iframe');
      frame.title = 'Форма записи на мойку';
      frame.src = formSrc(start);
      frameBox.appendChild(frame);
      var open = document.createElement('p'); open.className = 'embed__open';
      open.innerHTML = 'Форма не помещается? <a target="_blank" rel="noopener">Открыть её в новой вкладке</a>';
      open.querySelector('a').href = formSrc(start).replace(/([?&])embedded=true&?/, '$1').replace(/[?&]$/, '');
      frameBox.appendChild(open);
    }
    document.querySelector('[data-svc-prefill]').hidden = !canPrefill;
    document.querySelector('[data-svc-manual]').hidden = canPrefill;

    function update(reload) {
      var s = K.service(sel.value);
      document.querySelector('[data-svc-price]').textContent = K.money(s.price);
      document.querySelector('[data-svc-note]').textContent = s.name + ', ' + s.time + '. Цена одна для любого кузова.';
      if (history.replaceState) history.replaceState(null, '', '?service=' + s.id + location.hash);
      if (reload && frame && canPrefill) {
        frame.src = formSrc(s.id);
        frameBox.querySelector('.embed__open a').href = formSrc(s.id).replace(/([?&])embedded=true&?/, '$1').replace(/[?&]$/, '');
      }
    }
    sel.addEventListener('change', function () { update(true); });
    update(false);
  });
})();
