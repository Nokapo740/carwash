/* Köbik — assistant page: Botpress chat in a frame (or a big button), question chips. */
(function () {
  'use strict';
  var K = window.Kobik || {};

  function chat() {
    var url = (K.cfg().botpressUrl || '').replace(/"/g, '');
    var body = document.querySelector('[data-chat]'), open = document.querySelector('[data-chat-open]');
    if (!url || !body) return;
    body.innerHTML = '<iframe src="' + url + '" title="Чат с ассистентом Таза" allow="clipboard-write" loading="lazy"></iframe>';
    if (open) { open.href = url; open.hidden = false; }
  }

  function asks() {
    var status = document.querySelector('[data-ask-status]');
    [].forEach.call(document.querySelectorAll('[data-ask]'), function (b) {
      b.addEventListener('click', function () {
        var text = b.textContent.trim();
        var bp = window.botpress;
        if (bp && typeof bp.sendMessage === 'function') {
          if (typeof bp.open === 'function') bp.open();
          bp.sendMessage(text);
          if (status) status.textContent = 'Вопрос отправлен в чат.';
          return;
        }
        var done = function () { if (status) status.textContent = 'Скопировано: «' + text + '». Вставьте вопрос в чат.'; };
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, function () {
          if (status) status.textContent = 'Скопируйте вопрос вручную: «' + text + '».';
        });
        else if (status) status.textContent = 'Скопируйте вопрос вручную: «' + text + '».';
      });
    });
  }

  K.ready(function () { chat(); asks(); });
})();
