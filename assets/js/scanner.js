/* Köbik — AI scanner. Runs a Teachable Machine image model in the browser.
   The model link lives in config.js (scannerModelUrl). Class names are matched by meaning,
   so "Sedan", "седан" or "1 Седан" all work. */
(function () {
  'use strict';
  var K = window.Kobik || {};
  var TF = 'https://cdn.jsdelivr.net/npm/@tensorflow/tfjs@1.3.1/dist/tf.min.js';
  var TM = 'https://cdn.jsdelivr.net/npm/@teachablemachine/image@0.8/dist/teachablemachine-image.min.js';
  var NAMES = { sedan: 'Седан', suv: 'Кроссовер', minivan: 'Минивэн' };

  var url, model, cam, camOn = false, el = {};

  function kind(name) {
    var n = String(name).toLowerCase();
    if (/sedan|седан/.test(n)) return 'sedan';
    if (/suv|cross|кросс|внедорож|джип/.test(n)) return 'suv';
    if (/van|минив|вэн|вен/.test(n)) return 'minivan';
    return null;
  }

  function load(src) {
    return new Promise(function (res, rej) {
      var s = document.createElement('script');
      s.src = src; s.onload = res; s.onerror = function () { rej(new Error('Не загрузился ' + src)); };
      document.head.appendChild(s);
    });
  }
  function getModel() {
    if (model) return Promise.resolve(model);
    var base = url.replace(/[?#].*$/, '').replace(/\/?$/, '/');
    status('Загружаем модель…');
    return (window.tf ? Promise.resolve() : load(TF))
      .then(function () { return window.tmImage ? null : load(TM); })
      .then(function () { return window.tmImage.load(base + 'model.json', base + 'metadata.json'); })
      .then(function (m) { model = m; return m; });
  }

  function status(t) { el.status.textContent = t; }
  function busy(on) { el.root.classList.toggle('is-busy', on); }

  function show(preds) {
    preds = preds.slice().sort(function (a, b) { return b.probability - a.probability; });
    el.bars.hidden = false;
    el.bars.innerHTML = preds.map(function (p) {
      var v = Math.round(p.probability * 100), k = kind(p.className);
      return '<div><span>' + (k ? NAMES[k] : p.className) + '</span><i style="--v:' + v + '%"></i><span>' + v + '%</span></div>';
    }).join('');
    var top = preds[0], k = kind(top.className), pct = Math.round(top.probability * 100);
    [].forEach.call(document.querySelectorAll('[data-class]'), function (c) { c.classList.toggle('is-hit', c.getAttribute('data-class') === k); });
    if (!k) { status('Модель выбрала класс «' + top.className + '». Назовите классы седан, кроссовер и минивэн, чтобы сайт показал совет.'); el.advice.hidden = true; return; }
    if (pct < 60) status('Похоже на ' + NAMES[k].toLowerCase() + ', но модель не уверена (' + pct + '%). Попробуйте фото сбоку, при хорошем свете.');
    else status('Это ' + NAMES[k].toLowerCase() + ' — уверенность ' + pct + '%.');
    var card = document.querySelector('[data-class="' + k + '"] .klass__body');
    el.advice.hidden = false;
    el.advice.innerHTML = '<h3>Совет для класса «' + NAMES[k] + '»</h3>' + card.querySelector('p.muted').outerHTML +
      card.querySelector('p:not(.muted)').outerHTML + card.querySelector('a').outerHTML;
  }

  function fromFile(file) {
    if (!file) return;
    stopCam();
    var img = new Image();
    img.alt = 'Загруженное фото машины';
    img.onload = function () {
      el.view.innerHTML = ''; el.view.appendChild(img); el.view.appendChild(el.line);
      busy(true);
      getModel().then(function (m) { return m.predict(img); }).then(function (p) { busy(false); show(p); }, fail);
    };
    img.onerror = function () { status('Этот файл не похож на картинку. Выберите JPG или PNG.'); };
    img.src = URL.createObjectURL(file);
  }

  function startCam() {
    if (camOn) { stopCam(); return; }
    busy(true);
    getModel().then(function () {
      cam = new window.tmImage.Webcam(480, 360, true);
      return cam.setup().then(function () { return cam.play(); });
    }).then(function () {
      camOn = true; el.camBtn.lastChild.textContent = 'Выключить камеру';
      el.view.innerHTML = ''; el.view.appendChild(cam.canvas); el.view.appendChild(el.line);
      status('Наведите камеру на машину сбоку.');
      var last = 0;
      (function loop(t) {
        if (!camOn) return;
        cam.update();
        if (t - last > 300) { last = t; model.predict(cam.canvas).then(show); }
        requestAnimationFrame(loop);
      })(0);
    }).catch(function (e) {
      busy(false);
      status(/Permission|NotAllowed/i.test(String(e && (e.name || e.message))) ? 'Нет доступа к камере. Разрешите его в настройках браузера или загрузите фото.' : 'Камера не включилась. Загрузите фото вместо неё.');
    });
  }
  function stopCam() {
    if (!camOn) return;
    camOn = false; busy(false);
    try { cam.stop(); } catch (e) { /* already stopped */ }
    el.camBtn.lastChild.textContent = 'Включить камеру';
  }

  function fail(e) {
    busy(false);
    status('Не удалось загрузить модель. Проверьте ссылку в config.js и подключение к интернету.');
    if (window.console) console.warn(e);
  }

  function modelInfo() {
    var c = K.cfg();
    if (c.scannerModelUrl) {
      var a = document.querySelector('[data-model-link]');
      a.hidden = false; a.querySelector('a').href = c.scannerModelUrl;
    }
    if (c.scannerAccuracy) {
      var li = document.querySelector('[data-accuracy]');
      li.hidden = false; li.querySelector('[data-accuracy-value]').textContent = c.scannerAccuracy;
    }
    if (c.scannerScreenshot) {
      var shot = document.querySelector('[data-shot]');
      shot.hidden = false; document.querySelector('[data-shot-slot]').hidden = true;
      shot.innerHTML = '<img src="' + c.scannerScreenshot.replace(/"/g, '') + '" alt="Обучение модели в Teachable Machine: три класса и превью" loading="lazy">';
    }
  }

  K.ready(function () {
    el.root = document.querySelector('[data-scanner]');
    if (!el.root) return;
    el.view = el.root.querySelector('[data-view]');
    el.line = el.root.querySelector('.scanner__line');
    el.status = el.root.querySelector('[data-status]');
    el.bars = el.root.querySelector('[data-bars]');
    el.advice = el.root.querySelector('[data-advice]');
    el.camBtn = el.root.querySelector('[data-cam]');
    var file = el.root.querySelector('[data-file]');
    url = K.cfg().scannerModelUrl;
    modelInfo();
    if (!url) {
      el.root.querySelector('[data-model-slot]').hidden = false;
      el.status.textContent = '';
      file.disabled = true; file.closest('label').setAttribute('aria-disabled', 'true');
      el.camBtn.disabled = true;
      return;
    }
    file.addEventListener('change', function () { fromFile(file.files[0]); });
    el.camBtn.addEventListener('click', startCam);
    /* drop a photo onto the frame */
    el.view.addEventListener('dragover', function (e) { e.preventDefault(); });
    el.view.addEventListener('drop', function (e) { e.preventDefault(); fromFile(e.dataTransfer.files[0]); });
  });
})();
