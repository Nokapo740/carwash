/* Köbik — AI scanner: what body type is on the photo, and which wash it needs.
   The Teachable Machine model comes from config.js (scannerModelUrl): a folder of the site with
   model.json, metadata.json and weights.bin, or a shareable link.
   Class names are matched by meaning, so "Sedan", "седан" or "1 Седан" all work.
   If the model is not set or did not load, the visitor picks the body type and gets the same advice. */
(function () {
  'use strict';
  var K = window.Kobik || {}, T = K.t;
  var TF = 'https://cdn.jsdelivr.net/npm/@tensorflow/tfjs@1.3.1/dist/tf.min.js';
  var TM = 'https://cdn.jsdelivr.net/npm/@teachablemachine/image@0.8/dist/teachablemachine-image.min.js';
  var NAMES = { sedan: 'Седан', suv: 'Кроссовер', minivan: 'Минивэн' };
  var IN = { sedan: 'седан', suv: 'кроссовер', minivan: 'минивэн' };

  var url, model, loading, stream, job = 0, el = {}, engine = 'none', video = document.createElement('video');

  function kind(name) {
    var n = String(name).toLowerCase();
    if (/не машина|no car/.test(n)) return 'none';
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
    if (loading) return loading;
    var base = url.replace(/[?#].*$/, '').replace(/\/?$/, '/');
    loading = (window.tf ? Promise.resolve() : load(TF))
      .then(function () { return window.tmImage ? null : load(TM); })
      .then(function () { return window.tmImage.load(base + 'model.json', base + 'metadata.json'); })
      .then(function (m) { model = m; return m; });
    loading.catch(function () { loading = null; }); /* the next photo tries again */
    return loading;
  }

  function status() { el.status.textContent = T.apply(null, arguments); }
  function busy(on) { el.root.classList.toggle('is-busy', on); }
  function setEngine(name) {
    engine = name;
    el.engine.textContent = name === 'tm' ? T('Фото распознаёт наша модель прямо в браузере и никуда не отправляет.') : '';
    el.engine.hidden = name === 'none';
    el.tools.hidden = name === 'none';
    el.samples.hidden = name === 'none';
    el.manual.hidden = name !== 'none';
    el.cam.hidden = !(name === 'tm' && navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
    if (name === 'none') {
      el.hint.querySelector('p').textContent = T('Выберите тип кузова справа.');
      status('');
    }
  }

  function bars(list) {
    el.bars.hidden = false; el.bars.innerHTML = '';
    list.forEach(function (p) {
      var row = document.createElement('div'), a = document.createElement('span'), i = document.createElement('i'), b = document.createElement('span');
      var v = Math.max(0, Math.min(100, Math.round(p.p * 100)));
      a.textContent = p.label; i.style.setProperty('--v', v + '%'); b.textContent = v + '%';
      row.appendChild(a); row.appendChild(i); row.appendChild(b); el.bars.appendChild(row);
    });
  }

  function advise(k) {
    [].forEach.call(document.querySelectorAll('[data-class]'), function (c) { c.classList.toggle('is-hit', c.getAttribute('data-class') === k); });
    [].forEach.call(document.querySelectorAll('[data-pick-kind]'), function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-pick-kind') === k ? 'true' : 'false'); });
    if (!k) { el.advice.hidden = true; return; }
    var card = document.querySelector('[data-class="' + k + '"] .klass__body');
    el.advice.innerHTML = '<h3>' + T('Советуем: {0}', card.querySelector('b').textContent) + '</h3>' + card.querySelector('.price').outerHTML +
      card.querySelector('a').outerHTML + card.querySelector('p.muted').outerHTML;
    el.advice.hidden = false;
    el.advice.querySelector('.price').scrollIntoView({ block: 'nearest' }); /* the price is seen at once on a small screen too */
  }

  /* Teachable Machine result */
  function showTM(preds) {
    preds = preds.slice().sort(function (a, b) { return b.probability - a.probability; });
    bars(preds.map(function (p) { var k = kind(p.className); return { label: T(NAMES[k] || p.className), p: p.probability }; }));
    var top = preds[0], k = kind(top.className), pct = Math.round(top.probability * 100);
    if (!k) { status('Модель выбрала класс «{0}». Назовите классы седан, кроссовер и минивэн, чтобы сайт показал совет.', top.className); advise(null); return; }
    if (k === 'none') { status('Машины на фото не видно. Снимите её сбоку и целиком.'); advise(null); return; }
    if (pct < 60) status('Похоже на {0}, но модель не уверена ({1}%). Попробуйте фото сбоку, при хорошем свете.', T(IN[k]), pct);
    else status('Это {0} — уверенность {1}%.', T(IN[k]), pct);
    advise(k);
  }

  /* The model sees a 224 px square. fit 'max' keeps the whole photo with white margins, 'min' takes its centre. */
  function frame(src, fit) {
    var w = src.naturalWidth, h = src.naturalHeight, k = 224 / Math[fit](w, h);
    var cv = document.createElement('canvas'); cv.width = cv.height = 224;
    var cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, 224, 224); cx.imageSmoothingQuality = 'high';
    cx.drawImage(src, (224 - w * k) / 2, (224 - h * k) / 2, w * k, h * k);
    return cv;
  }
  /* both views together are right more often than either one */
  function both(src) {
    return Promise.all([model.predict(frame(src, 'max')), model.predict(frame(src, 'min'))]).then(function (r) {
      return r[0].map(function (p, i) { return { className: p.className, probability: (p.probability + r[1][i].probability) / 2 }; });
    });
  }
  /* the graphics chip of a phone may fail or never answer: then count on the processor, a few seconds slower */
  function predict(src) {
    if (window.tf.getBackend() === 'cpu') return both(src);
    return Promise.race([both(src), new Promise(function (_, no) { setTimeout(no, 15000, new Error('No answer from the model')); })]).catch(function () {
      var first = window.tf.getBackend() !== 'cpu';
      return Promise.resolve(window.tf.setBackend('cpu')).then(function () { if (first) loading = null; return getModel(); }).then(function () { return both(src); });
    });
  }

  function show(node) {
    el.view.innerHTML = '';
    [node, el.line, el.clear].forEach(function (n) { el.view.appendChild(n); });
    el.clear.hidden = node === el.hint || node === video;
  }
  /* back to the start; the answer about the previous photo is dropped (job) */
  function reset() {
    job++; busy(false); stopCam(); advise(null);
    el.bars.hidden = true; el.manual.hidden = engine !== 'none';
    show(el.hint);
    status(engine === 'none' ? '' : 'Загрузите фото — здесь появится тип кузова и совет по мойке.');
  }

  function classify(img) {
    reset(); show(img); busy(true);
    var mine = job;
    status(model ? 'Смотрим на фото…' : 'Загружаем модель, 5 МБ. Это нужно только в первый раз…');
    el.view.scrollIntoView({ block: 'start' });
    getModel().then(function () {
      if (mine !== job) return;
      status('Смотрим на фото…');
      return predict(img).then(function (p) { if (mine === job) { busy(false); showTM(p); } });
    }).catch(function (e) { if (mine === job) fail(e); });
  }

  function fromFile(file) {
    if (!file || engine === 'none') return;
    if (!/^image\//.test(file.type)) { status('Этот файл не похож на картинку. Выберите JPG или PNG.'); return; }
    var img = new Image();
    img.alt = T('Загруженное фото машины');
    img.onload = function () { classify(img); };
    img.onerror = function () { status('Не получилось открыть это фото. Выберите JPG или PNG.'); };
    img.src = URL.createObjectURL(file);
  }

  /* The camera only shows the picture; the model gets the photo taken with the button. */
  function camera(on) {
    el.shoot.hidden = !on; el.upload.hidden = on; el.samples.hidden = on;
    el.cam.lastChild.textContent = T(on ? 'Выключить камеру' : 'Включить камеру');
  }
  function startCam() {
    if (stream) { reset(); return; }
    reset(); el.cam.disabled = true;
    getModel(); /* loads while the visitor aims */
    video.muted = true; video.setAttribute('playsinline', '');
    navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 } } }).then(function (s) {
      stream = s; video.srcObject = s;
      return video.play();
    }).then(function () {
      show(video); camera(true);
      status('Наведите камеру на машину сбоку и нажмите «Сделать фото».');
      el.view.scrollIntoView({ block: 'center' });
    }).catch(function (e) {
      stopCam();
      status(/Permission|NotAllowed/i.test(String(e && (e.name || e.message))) ? 'Нет доступа к камере. Разрешите его в настройках браузера или загрузите фото.' : 'Камера не включилась. Загрузите фото вместо неё.');
    }).then(function () { el.cam.disabled = false; });
  }
  function stopCam() {
    if (!stream) return;
    stream.getTracks().forEach(function (t) { t.stop(); });
    stream = null; camera(false);
  }
  /* the photo is what the 4:3 window shows: the middle of the camera picture */
  function shoot() {
    var w = video.videoWidth, h = video.videoHeight, cw = Math.min(w, h * 4 / 3), ch = cw * 3 / 4;
    var cv = document.createElement('canvas'), img = new Image();
    cv.width = cw; cv.height = ch;
    cv.getContext('2d').drawImage(video, (w - cw) / 2, (h - ch) / 2, cw, ch, 0, 0, cv.width, cv.height);
    el.cam.focus({ preventScroll: true });
    img.alt = T('Снимок с камеры');
    img.onload = function () { classify(img); };
    img.src = cv.toDataURL('image/jpeg', 0.92);
  }

  function fail(e) {
    busy(false); el.manual.hidden = false;
    status('Модель не загрузилась. Проверьте интернет и попробуйте ещё раз или выберите тип кузова сами.');
    if (window.console) console.warn(e);
  }

  function modelInfo() {
    var c = K.cfg();
    if (/^https:\/\//.test(c.scannerModelUrl || '')) {
      var a = document.querySelector('[data-model-link]');
      a.hidden = false; a.querySelector('a').href = c.scannerModelUrl;
    }
    if (c.scannerAccuracy) {
      var li = document.querySelector('[data-accuracy]');
      li.hidden = false; li.querySelector('[data-accuracy-value]').textContent = T(c.scannerAccuracy);
    }
    if (c.scannerScreenshot) {
      var shot = document.querySelector('[data-shot]'), img = new Image();
      img.alt = T('Обучение модели в Teachable Machine: три класса и превью'); img.loading = 'lazy'; img.src = c.scannerScreenshot;
      shot.appendChild(img); shot.hidden = false;
      document.querySelector('[data-shot-slot]').hidden = true;
      document.querySelector('[data-shot-cap]').textContent = T('Скриншот обучения модели в Teachable Machine.');
    }
  }

  K.ready(function () {
    el.root = document.querySelector('[data-scanner]');
    if (!el.root) return;
    ['view', 'tools', 'samples', 'manual', 'advice', 'bars', 'status', 'engine'].forEach(function (n) { el[n] = el.root.querySelector('[data-' + n + ']'); });
    el.line = el.root.querySelector('.scanner__line');
    el.hint = el.view.querySelector('.hint');
    el.cam = el.root.querySelector('[data-cam]');
    el.shoot = el.root.querySelector('[data-shoot]');
    el.clear = el.root.querySelector('[data-clear]');
    var file = el.root.querySelector('[data-file]');
    el.upload = file.parentNode;
    url = (K.cfg().scannerModelUrl || '').trim();
    modelInfo();

    file.addEventListener('change', function () { fromFile(file.files[0]); file.value = ''; });
    el.cam.addEventListener('click', startCam);
    el.shoot.addEventListener('click', shoot);
    el.clear.addEventListener('click', function () { reset(); el.cam.focus({ preventScroll: true }); });
    el.view.addEventListener('dragover', function (e) { e.preventDefault(); el.view.classList.add('is-drop'); });
    el.view.addEventListener('dragleave', function () { el.view.classList.remove('is-drop'); });
    el.view.addEventListener('drop', function (e) { e.preventDefault(); el.view.classList.remove('is-drop'); fromFile(e.dataTransfer.files[0]); });
    [].forEach.call(el.root.querySelectorAll('[data-sample]'), function (b) {
      b.addEventListener('click', function () {
        var img = new Image(); img.alt = b.querySelector('img').alt;
        img.onload = function () { classify(img); };
        img.src = b.getAttribute('data-sample');
      });
    });
    [].forEach.call(el.root.querySelectorAll('[data-pick-kind]'), function (b) {
      b.addEventListener('click', function () {
        var k = b.getAttribute('data-pick-kind'), pic = document.createElement('div');
        pic.className = 'scanner__pick';
        K.drawCar(pic, { type: k, paint: { sedan: 'blue', suv: 'red', minivan: 'pearl' }[k], reflection: true });
        job++; busy(false); show(pic); el.bars.hidden = true;
        advise(k); status('Выбран тип кузова: {0}.', T(IN[k]));
      });
    });

    if (url) setEngine('tm');
    else setEngine('none');
  });
})();
