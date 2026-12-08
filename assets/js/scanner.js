/* Köbik — AI scanner: what body type is on the photo, and which wash it needs.
   Engines, in order:
   1. Teachable Machine model from config.js (scannerModelUrl): a shareable link,
      or a folder of the site with model.json, metadata.json and weights.bin, e.g. 'assets/model/'.
      Class names are matched by meaning, so "Sedan", "седан" or "1 Седан" all work.
   2. Inside the Claude preview: Claude looks at the photo.
   3. Otherwise the visitor picks the body type and gets the same advice. */
(function () {
  'use strict';
  var K = window.Kobik || {};
  var TF = 'https://cdn.jsdelivr.net/npm/@tensorflow/tfjs@1.3.1/dist/tf.min.js';
  var TM = 'https://cdn.jsdelivr.net/npm/@teachablemachine/image@0.8/dist/teachablemachine-image.min.js';
  var NAMES = { sedan: 'Седан', suv: 'Кроссовер', minivan: 'Минивэн' };
  var IN = { sedan: 'седан', suv: 'кроссовер', minivan: 'минивэн' };

  var url, model, cam, camOn = false, el = {}, engine = 'none', sample = null;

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
  function setEngine(name) {
    engine = name;
    el.engine.textContent = {
      tm: 'Распознаёт модель Teachable Machine прямо в браузере.',
      claude: 'В этом превью фото распознаёт ИИ Claude: так сканер работает и без модели Teachable Machine.',
      none: ''
    }[name];
    el.engine.hidden = name === 'none';
    el.tools.hidden = name === 'none';
    el.samples.hidden = name === 'none';
    el.manual.hidden = name !== 'none';
    el.cam.hidden = !(name === 'tm' && !K.inClaude() && navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
    if (name === 'none') {
      el.view.querySelector('.hint p').textContent = 'Распознавание по фото пока не подключено. Выберите тип кузова справа.';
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
    el.advice.innerHTML = '<h3>Совет для класса «' + NAMES[k] + '»</h3>' + card.querySelector('p.muted').outerHTML +
      card.querySelector('p:not(.muted)').outerHTML + card.querySelector('a').outerHTML;
    el.advice.hidden = false;
  }

  /* Teachable Machine result */
  function showTM(preds) {
    preds = preds.slice().sort(function (a, b) { return b.probability - a.probability; });
    bars(preds.map(function (p) { var k = kind(p.className); return { label: k ? NAMES[k] : p.className, p: p.probability }; }));
    var top = preds[0], k = kind(top.className), pct = Math.round(top.probability * 100);
    if (!k) { status('Модель выбрала класс «' + top.className + '». Назовите классы седан, кроссовер и минивэн, чтобы сайт показал совет.'); advise(null); return; }
    if (pct < 60) status('Похоже на ' + IN[k] + ', но модель не уверена (' + pct + '%). Попробуйте фото сбоку, при хорошем свете.');
    else status('Это ' + IN[k] + ' — уверенность ' + pct + '%.');
    advise(k);
  }

  /* Claude result */
  var ASK = 'Ты — сканер кузова на сайте автомойки. Посмотри на фото и определи тип кузова легковой машины. ' +
    'Классы: sedan (седан, также хэтчбек, универсал, купе — низкая легковая машина), suv (кроссовер или внедорожник, также пикап), minivan (минивэн или микроавтобус). ' +
    'Если на фото нет машины, isCar=false. Ответь только JSON без пояснений: ' +
    '{"isCar": true|false, "type": "sedan"|"suv"|"minivan"|"other", "scores": {"sedan": 0..1, "suv": 0..1, "minivan": 0..1}, "seen": "до 12 слов по-русски: что на фото, например: белый кроссовер сбоку на парковке"}';

  function askClaude(blob) {
    busy(true); status('Смотрим на фото…'); el.bars.hidden = true; advise(null);
    return sample.json(ASK, { images: [blob], modelTier: 'quick' }).then(function (r) {
      busy(false);
      if (!r || typeof r !== 'object') throw { code: 'bad' };
      var sc = r.scores || {}, tot = 0;
      ['sedan', 'suv', 'minivan'].forEach(function (k) { sc[k] = Math.max(0, +sc[k] || 0); tot += sc[k]; });
      var seen = typeof r.seen === 'string' ? r.seen.slice(0, 120) : '';
      if (r.isCar === false) { el.bars.hidden = true; status('На фото не видно машины' + (seen ? ' (' + seen + ')' : '') + '. Загрузите фото машины сбоку.'); return; }
      var list = ['sedan', 'suv', 'minivan'].map(function (k) { return { k: k, label: NAMES[k], p: tot ? sc[k] / tot : 0 }; })
        .sort(function (a, b) { return b.p - a.p; });
      bars(list);
      var k = r.type in NAMES ? r.type : list[0].k, pct = Math.round((list.filter(function (x) { return x.k === k; })[0] || list[0]).p * 100);
      var lead = seen ? seen.charAt(0).toUpperCase() + seen.slice(1) + '. ' : '';
      if (r.type === 'other') status(lead + 'Это не совсем седан, кроссовер или минивэн, ближе всего — ' + IN[k] + '.');
      else status(lead + 'Тип кузова: ' + IN[k] + (pct ? ', уверенность ' + pct + '%' : '') + '.');
      advise(k);
    }).catch(function (e) {
      busy(false);
      if (e && e.code === 'not_granted') { status('Без разрешения ИИ не может посмотреть фото. Выберите тип кузова сами.'); setEngine('none'); return; }
      if (e && e.code === 'rate_limited') { status('Слишком много запросов подряд. Подождите минуту и попробуйте снова.'); return; }
      status('Не получилось распознать фото. Попробуйте другое фото или выберите кузов вручную ниже.');
    });
  }

  /* make the photo small before sending it anywhere */
  function toBlob(img) {
    return new Promise(function (res) {
      var w = img.naturalWidth || img.width, h = img.naturalHeight || img.height, k = Math.min(1, 1024 / Math.max(w, h));
      var cv = document.createElement('canvas'); cv.width = Math.round(w * k); cv.height = Math.round(h * k);
      var cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, cv.width, cv.height); cx.drawImage(img, 0, 0, cv.width, cv.height);
      cv.toBlob(res, 'image/jpeg', 0.86);
    });
  }

  function classify(img) {
    el.view.innerHTML = ''; el.view.appendChild(img); el.view.appendChild(el.line);
    if (engine === 'tm') {
      busy(true);
      getModel().then(function (m) { return m.predict(img); }).then(function (p) { busy(false); showTM(p); }, fail);
    } else if (engine === 'claude') {
      toBlob(img).then(askClaude);
    }
  }

  function fromFile(file) {
    if (!file || engine === 'none') return;
    if (!/^image\//.test(file.type)) { status('Этот файл не похож на картинку. Выберите JPG или PNG.'); return; }
    stopCam();
    var img = new Image();
    img.alt = 'Загруженное фото машины';
    img.onload = function () { classify(img); };
    img.onerror = function () { status('Не получилось открыть это фото. Выберите JPG или PNG.'); };
    img.src = URL.createObjectURL(file);
  }

  /* a drawn car from the site, as a test picture */
  function fromDrawing(type) {
    var host = document.createElement('div');
    K.drawCar(host, { type: type, paint: { sedan: 'blue', suv: 'red', minivan: 'pearl' }[type] });
    var svg = host.querySelector('svg');
    svg.setAttribute('width', '1000'); svg.setAttribute('height', '440');
    var src = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(svg)], { type: 'image/svg+xml' }));
    var raw = new Image();
    raw.onload = function () {
      var cv = document.createElement('canvas'); cv.width = 1000; cv.height = 560;
      var cx = cv.getContext('2d');
      var g = cx.createLinearGradient(0, 0, 0, 560); g.addColorStop(0, '#dfeef3'); g.addColorStop(1, '#f6fbfc');
      cx.fillStyle = g; cx.fillRect(0, 0, 1000, 560); cx.drawImage(raw, 0, 60, 1000, 440);
      var img = new Image(); img.alt = 'Рисунок: ' + IN[type] + ' сбоку';
      img.onload = function () { classify(img); };
      img.src = cv.toDataURL('image/png');
    };
    raw.src = src;
  }

  function startCam() {
    if (camOn) { stopCam(); return; }
    busy(true);
    getModel().then(function () {
      cam = new window.tmImage.Webcam(480, 360, true);
      return cam.setup().then(function () { return cam.play(); });
    }).then(function () {
      camOn = true; el.cam.lastChild.textContent = 'Выключить камеру';
      el.view.innerHTML = ''; el.view.appendChild(cam.canvas); el.view.appendChild(el.line);
      status('Наведите камеру на машину сбоку.');
      var last = 0;
      (function loop(t) {
        if (!camOn) return;
        cam.update();
        if (t - last > 300) { last = t; model.predict(cam.canvas).then(showTM); }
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
    el.cam.lastChild.textContent = 'Включить камеру';
  }

  function fail(e) {
    busy(false);
    if (sample) { setEngine('claude'); status('Модель Teachable Machine здесь не загрузилась, поэтому фото посмотрит ИИ Claude. Загрузите фото ещё раз.'); }
    else status('Не удалось загрузить модель. Проверьте ссылку в config.js и подключение к интернету.');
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
      li.hidden = false; li.querySelector('[data-accuracy-value]').textContent = c.scannerAccuracy;
    }
    if (c.scannerScreenshot) {
      var shot = document.querySelector('[data-shot]'), img = new Image();
      img.alt = 'Обучение модели в Teachable Machine: три класса и превью'; img.loading = 'lazy'; img.src = c.scannerScreenshot;
      shot.appendChild(img); shot.hidden = false;
      document.querySelector('[data-shot-slot]').hidden = true;
      document.querySelector('[data-shot-cap]').textContent = 'Скриншот обучения модели в Teachable Machine.';
    }
  }

  K.ready(function () {
    el.root = document.querySelector('[data-scanner]');
    if (!el.root) return;
    ['view', 'tools', 'samples', 'manual', 'advice', 'bars', 'status', 'engine'].forEach(function (n) { el[n] = el.root.querySelector('[data-' + n + ']'); });
    el.line = el.root.querySelector('.scanner__line');
    el.cam = el.root.querySelector('[data-cam]');
    var file = el.root.querySelector('[data-file]');
    url = (K.cfg().scannerModelUrl || '').trim();
    modelInfo();

    file.addEventListener('change', function () { fromFile(file.files[0]); file.value = ''; });
    el.cam.addEventListener('click', startCam);
    el.view.addEventListener('dragover', function (e) { e.preventDefault(); el.view.classList.add('is-drop'); });
    el.view.addEventListener('dragleave', function () { el.view.classList.remove('is-drop'); });
    el.view.addEventListener('drop', function (e) { e.preventDefault(); el.view.classList.remove('is-drop'); fromFile(e.dataTransfer.files[0]); });
    [].forEach.call(el.root.querySelectorAll('[data-sample]'), function (b) {
      b.addEventListener('click', function () { fromDrawing(b.getAttribute('data-sample')); });
    });
    [].forEach.call(el.root.querySelectorAll('[data-pick-kind]'), function (b) {
      b.addEventListener('click', function () {
        var k = b.getAttribute('data-pick-kind'), pic = document.createElement('div');
        pic.className = 'scanner__pick';
        K.drawCar(pic, { type: k, paint: { sedan: 'blue', suv: 'red', minivan: 'pearl' }[k], reflection: true });
        el.view.innerHTML = ''; el.view.appendChild(pic); el.view.appendChild(el.line);
        advise(k); status('Выбран тип кузова: ' + IN[k] + '.');
      });
    });

    if (url) setEngine('tm');
    else setEngine('none');
    /* inside the Claude preview Claude can look at photos */
    if (K.inClaude()) {
      if (!url) { el.manual.hidden = true; status('Подключаем распознавание…'); }
      var none = function () { sample = null; if (engine === 'none') { setEngine('none'); } };
      window.claude.use('sample').then(function (s) {
        if (!s || typeof s.json !== 'function') return null;
        sample = s;
        return typeof s.limits === 'function' ? s.limits() : { images: true };
      }).then(function (lim) {
        if (!sample || !lim || !lim.images) return none();
        if (engine === 'none') { setEngine('claude'); status('Загрузите фото или проверьте сканер на рисунке — здесь появится тип кузова и совет по мойке.'); }
      }, none);
    }
  });
})();
