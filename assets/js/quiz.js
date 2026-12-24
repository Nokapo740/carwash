/* Köbik — smart choice quiz.
   Q1 body type → Q2 what the car needs → Q3 depends on Q2 → one of nine services.
   Prices and times come from data.js, so the result always matches the catalog. */
(function () {
  'use strict';
  var K = window.Kobik || {}, T = K.t;
  var BODY = { sedan: 'седан', suv: 'кроссовер', minivan: 'минивэн' };

  var Q = {
    body: {
      title: 'Какая у вас машина?',
      opts: [
        { v: 'sedan', b: 'Седан', car: 'sedan' },
        { v: 'suv', b: 'Кроссовер', car: 'suv' },
        { v: 'minivan', b: 'Минивэн', car: 'minivan' }
      ],
      next: function () { return 'need'; }
    },
    need: {
      title: 'Что нужно машине сегодня?',
      opts: [
        { v: 'fast', b: 'Быстро смыть пыль', s: 'Только кузов, салон не нужен' },
        { v: 'both', b: 'Чистота снаружи и внутри', s: 'Кузов и салон за один визит' },
        { v: 'inside', b: 'Привести в порядок салон', s: 'Пыль, пятна или запах' },
        { v: 'protect', b: 'Блеск и защита лака', s: 'Воск вручную или полировка' }
      ],
      next: function (a) { return 'q3' + a.need; }
    },
    q3fast: {
      title: 'Сколько времени готовы подождать?',
      opts: [
        { v: 'express', b: '7 минут, я спешу', s: 'Пена, щётки, вода и сушка' },
        { v: 'standard', b: '12 минут, если будет воск', s: 'Плюс диски и горячий воск' },
        { v: 'underbody', b: 'Не важно — машина после трассы или грунтовки', s: 'Главная грязь снизу, в арках' }
      ]
    },
    q3both: {
      title: 'Где машина чаще ездит?',
      opts: [
        { v: 'city', b: 'По городу', s: 'Пыль, следы дождя, крошки в салоне' },
        { v: 'road', b: 'По трассе и грунтовке', s: 'Глина в арках, песок на ковриках' }
      ]
    },
    q3inside: {
      title: 'Что беспокоит в салоне?',
      opts: [
        { v: 'interior', b: 'Пыль, крошки, грязные коврики', s: 'Обычная уборка' },
        { v: 'dryclean', b: 'Пятна на сиденьях или потолке', s: 'Кофе, детское кресло, следы обуви' },
        { v: 'ozone', b: 'Неприятный запах', s: 'Табак, животные, сырость' }
      ]
    },
    q3protect: {
      title: 'Как сейчас выглядит лак?',
      opts: [
        { v: 'handwax', b: 'Блестит, хочу сохранить', s: 'Защита на два месяца' },
        { v: 'polish', b: 'Тусклый, есть мелкие царапины', s: 'Паутинка, потёртости' }
      ]
    }
  };

  /* result for a finished set of answers */
  function verdict(a) {
    var id, why, tip = '';
    var big = a.body !== 'sedan', body = T(a.body === 'suv' ? 'кроссовера' : 'минивэна');
    if (a.need === 'fast') {
      id = a.q3fast;
      why = {
        express: 'Тоннель смоет городскую пыль за 7 минут: пена, щётки, вода под давлением и сушка воздухом.',
        standard: 'К Экспрессу добавятся мойка дисков и горячий воск — вода будет скатываться каплями, а пыль меньше липнуть.',
        underbody: 'После трассы основная грязь сидит в арках и на порогах. Форсунки снизу вымоют песок и глину за 10 минут.'
      }[id];
      if (id === 'underbody') tip = T('Кузов можно помыть в тот же визит: добавьте Экспресс ({0}) в комментарии к записи.', K.money(K.service('express').price));
      else if (big) tip = T('Цена для {0} та же, что для седана.', body);
    } else if (a.need === 'both') {
      id = 'complex';
      why = 'Мойка Стандарт с воском и уборка салона на соседнем посту: пылесос, коврики, пластик и стёкла изнутри. Всё за 30 минут.';
      if (a.q3both === 'road') {
        var dirt = K.money(K.service('underbody').price);
        tip = big ? T('У {0} арки после грунтовки забиты глиной: добавьте мойку днища за {1}.', body, dirt) : T('Арки после грунтовки забиты глиной: добавьте мойку днища за {1}.', '', dirt);
      }
    } else if (a.need === 'inside') {
      id = a.q3inside;
      why = {
        interior: 'Пропылесосим сиденья, пол и багажник, помоем коврики и протрём панель и стёкла. Мойку кузова можно не брать.',
        dryclean: 'Пена и экстрактор вытягивают грязь из ткани, кожу чистим мягким средством. Пятна от кофе и следы кресел уходят.',
        ozone: 'Озон в закрытом салоне убирает сам источник запаха, а не маскирует его, и заодно обрабатывает кондиционер.'
      }[id];
      if (id === 'dryclean' && a.body === 'minivan') tip = 'В минивэне три ряда сидений — оставьте машину на полдня.';
      if (id === 'ozone') tip = 'Если запах от пятен на ткани, сначала нужна химчистка, иначе он вернётся.';
    } else {
      id = a.q3protect;
      why = {
        handwax: 'Твёрдый карнаубский воск, нанесённый вручную, держится до двух месяцев и защищает от реагента и дождя.',
        polish: 'Полировка в два этапа снимает паутинку и тусклый слой лака, а сверху ложится защитный воск.'
      }[id];
      if (id === 'polish') tip = 'Машина будет готова вечером того же дня — запишитесь на утро.';
    }
    return { s: K.service(id), why: T(why), tip: T(tip) };
  }

  var box, answersBox, answersList, path = [], answers = {}, cur = 'body';

  function opt(name, o, checked) {
    var art = o.car ? '<span class="opt__car" data-car="' + o.car + '" data-paint="' + ({ sedan: 'blue', suv: 'red', minivan: 'pearl' })[o.car] + '"></span>' : '<span class="dot" aria-hidden="true"></span>';
    return '<label class="opt' + (o.car ? ' opt--car' : '') + '"><input type="radio" name="' + name + '" value="' + o.v + '"' + (checked ? ' checked' : '') + '>' +
      art + '<b>' + T(o.b) + '</b>' + (o.s ? '<small>' + T(o.s) + '</small>' : '') + '</label>';
  }

  function progress(step) {
    var h = '<div class="quiz__progress" aria-hidden="true">';
    for (var i = 0; i < 3; i++) h += '<i class="' + (i <= step ? 'on' : '') + '"></i>';
    return h + '</div>';
  }

  function show(key, focus) {
    cur = key;
    var q = Q[key], step = path.length;
    box.innerHTML = progress(step) +
      '<form class="quiz__form" novalidate><fieldset><legend tabindex="-1">' +
      '<span class="quiz__count">' + T('Вопрос {0} из 3', step + 1) + '</span>' + T(q.title) + '</legend>' +
      q.opts.map(function (o) { return opt(key, o, answers[key] === o.v); }).join('') +
      '</fieldset><div class="quiz__nav">' +
      (step ? '<button type="button" class="btn btn--line" data-back>' + icon('back') + T('Назад') + '</button>' : '<span></span>') +
      '<button type="submit" class="btn btn--ink" data-next' + (answers[key] ? '' : ' disabled') + '>' + T(step === 2 ? 'Показать результат' : 'Дальше') + icon('arrow') + '</button></div></form>';
    if (K.drawCar) [].forEach.call(box.querySelectorAll('[data-car]'), function (el) {
      K.drawCar(el, { type: el.getAttribute('data-car'), paint: el.getAttribute('data-paint'), split: ['gloss', 'gloss'] });
    });
    var form = box.querySelector('form');
    form.addEventListener('change', function (e) {
      answers[key] = e.target.value;
      box.querySelector('[data-next]').disabled = false;
    });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!answers[key]) return;
      path.push(key);
      var nk = q.next ? q.next(answers) : null;
      if (nk) show(nk, true); else result();
      summary();
    });
    var back = box.querySelector('[data-back]');
    if (back) back.addEventListener('click', function () { show(path.pop(), true); summary(); });
    if (focus) box.querySelector('legend').focus();
  }

  function result() {
    var r = verdict(answers), s = r.s;
    var art = s.art.seat ? '<div class="result__pic" data-seat="' + s.art.seat + '"></div>' :
      '<div class="result__pic" data-car="' + (answers.body || s.art.car) + '" data-paint="' + s.art.paint + '" data-split="' + s.art.split.join(' ') + '"></div>';
    box.innerHTML = progress(3) + '<div class="result" role="status" aria-live="polite">' + art +
      '<h2 tabindex="-1">' + T('Вам подойдёт: {0}', T(s.name)) + '</h2>' +
      '<p class="result__price"><span class="price">' + K.money(s.price) + '</span><small>' + icon('clock') + T(s.time) + '</small></p>' +
      '<p>' + r.why + '</p>' + (r.tip ? '<p class="note">' + icon('info') + '<span>' + r.tip + '</span></p>' : '') +
      '<div class="result__actions"><a class="btn btn--gold" href="' + K.bookingLink(s.id) + '">' + T('Записаться на «{0}»', T(s.name)) + '</a>' +
      '<a class="btn btn--line" href="services.html#' + s.id + '">' + T('Подробнее в каталоге') + '</a>' +
      '<button type="button" class="btn btn--small link-redo" data-redo>' + icon('redo') + T('Пройти заново') + '</button></div></div>';
    var pic = box.querySelector('.result__pic');
    if (s.art.seat) K.drawSeat(pic, s.art.seat);
    else K.drawCar(pic, { type: answers.body || s.art.car, paint: s.art.paint, split: s.art.split });
    box.querySelector('[data-redo]').addEventListener('click', function () {
      path = []; answers = {}; show('body', true); summary();
    });
    box.querySelector('h2').focus();
  }

  function label(key, v) {
    var q = Q[key], o; for (var i = 0; i < q.opts.length; i++) if (q.opts[i].v === v) o = q.opts[i];
    return o ? T(o.b) : v;
  }
  function summary() {
    if (!answersBox) return;
    answersBox.hidden = !path.length;
    answersList.innerHTML = path.map(function (k) { return '<li><span class="muted">' + T(Q[k].title) + '</span> ' + label(k, answers[k]) + '</li>'; }).join('');
  }

  var ICONS = {
    back: '<path d="M19 12H5M11 6l-6 6 6 6"/>', arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    redo: '<path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3L4.5 9"/><path d="M4.5 4.5V9H9"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7.5V12l3 2"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5.5M12 7.8h.01"/>'
  };
  function icon(n) { return '<svg class="i" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + ICONS[n] + '</svg>'; }

  function googleForm() {
    var url = K.cfg().quizFormUrl, sec = document.querySelector('[data-quiz-form]');
    if (!url || !sec) return;
    sec.hidden = false;
    sec.querySelector('.embed').innerHTML = '<iframe src="' + url.replace(/"/g, '') + '" title="' + T('Подбор мойки в Google Форме') + '" loading="lazy"></iframe>' +
      '<p class="embed__open"><a href="' + url.replace(/([?&])embedded=true&?/, '$1').replace(/[?&]$/, '').replace(/"/g, '') + '" target="_blank" rel="noopener">' + T('Открыть форму в новой вкладке') + '</a></p>';
  }

  K.ready(function () {
    box = document.querySelector('[data-quiz]');
    if (!box) return;
    answersBox = document.querySelector('[data-answers]');
    answersList = answersBox && answersBox.querySelector('ul');
    var pre = K.qs('body');
    if (BODY[pre]) { answers.body = pre; path.push('body'); show('need'); summary(); }
    else show('body');
    googleForm();
  });
})();
