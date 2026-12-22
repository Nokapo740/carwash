/* Köbik — assistant page.
   - botpressUrl set in config.js (and not inside the Claude preview): the Botpress chat in a frame.
   - otherwise our own chat. Inside the Claude preview it asks Claude, strictly from the
     knowledge base below; everywhere else it answers from the same base by keywords.
   Either way it answers in the language of the question and says "I don't know" honestly. */
(function () {
  'use strict';
  var K = window.Kobik || {};
  var $ = function (s, r) { return (r || document).querySelector(s); };

  /* ---------- knowledge base ---------- */
  var KZ_NAME = {
    express: 'Экспресс жуу', standard: 'Стандарт', complex: 'Кешенді жуу', underbody: 'Түбі мен доңғалақ қуыстарын жуу',
    interior: 'Салонды тазалау', dryclean: 'Салонды химиялық тазалау', ozone: 'Салонды озондау',
    handwax: 'Қолмен қатты балауыз', polish: 'Шанақты жылтырату'
  };
  var KZ_TIME = function (t) { return t.replace(/(\d+)\s*мин/, '$1 минут').replace(/^(\d+)\s*ч$/, 'шамамен $1 сағат'); };
  var RU_TIME = function (t) { return t.replace(/(\d+)\s*мин/, '$1 минут').replace(/^4\s*ч$/, 'около 4 часов').replace(/^6\s*ч$/, 'около 6 часов'); };
  /* order matters: specific services first, the generic word "салон" last */
  var SVC_WORDS = [
    ['dryclean', /химчист|химиялық|хим\.? ?чист/],
    ['ozone', /озон|запах|иіс/],
    ['polish', /полиров|жылтыр|паутин|убрать царап/],
    ['handwax', /тв[её]рд\w* воск|воск вручную|ручн\w* воск|қатты балауыз|карнауб/],
    ['underbody', /днищ|арок|арки|түбі|доңғалақ|порог/],
    ['complex', /комплекс|кешенді/],
    ['standard', /стандарт/],
    ['express', /экспресс|express|быстр\w* мойк/],
    ['interior', /уборк\w* салон|салон\w* убор|пылесос|салонды тазала|салон/]
  ];
  function c() { return K.cfg().contacts || {}; }
  function phone() { return c().phone || '+7 700 000 00 00'; }

  function kbText() {
    var lines = ['KÖBIK — АВТОМОЙКА-ТОННЕЛЬ В АЛМАТЫ. УЧЕБНЫЙ ПРОЕКТ, НЕ РЕАЛЬНЫЙ БИЗНЕС.',
      'Адрес: ' + (c().address || '') + ', въезд с проспекта, справа по ходу движения. Часы: ' + (c().hours || '') + ', без выходных. Телефон: ' + phone() + '. Почта: ' + (c().email || '') + '.',
      'Köbik по-казахски значит «пена». Машина едет по конвейеру через пять станций: активная пена, мягкие щётки из вспененного полиэтилена, вода под давлением, горячий воск, сушка воздухом. Цена одна для седана, кроссовера и минивэна.',
      'Услуги и цены (тенге):'];
    K.SERVICES.forEach(function (s) {
      lines.push('- ' + s.name + ' (' + KZ_NAME[s.id] + ') — ' + K.money(s.price).replace(/ /g, ' ') + ', ' + RU_TIME(s.time) + '. ' + s.desc);
    });
    lines.push('Дополнительные услуги можно добавить к любой мойке, указав их в комментарии к записи.',
      'Запись: на сайте, страница «Запись» (booking.html): услуга, дата, время, количество машин от 1 до 5, имя, телефон, почта, комментарий, оплата. Можно приехать без записи, но по выходным лучше записаться. Отменить заявку: на странице «Запись» в блоке «Ваши заявки» кнопка «Отменить» (если записывались на этом сайте) или по телефону. Перенести время — по телефону.',
      'Страницы сайта: Главная (index.html) — машина проезжает тоннель при прокрутке и сравнение моек; Каталог (services.html) — девять услуг в трёх категориях с ценами и кнопкой «Записаться»; Подбор мойки (smart-choice.html) — три вопроса (кузов, что нужно машине, уточнение) и рекомендация с ценой; ИИ-ассистент (assistant.html) — этот чат; ИИ-сканер (scanner.html) — загрузите фото машины, ИИ определит кузов (седан, кроссовер или минивэн) и посоветует мойку, без фото кузов можно выбрать вручную; Запись (booking.html); О нас и контакты (about.html) — адрес, схема проезда, телефон.',
      'Оплата: после мойки, картой или наличными на месте.',
      'Частые вопросы: щётки не царапают — пена заранее размягчает песок. Багажник на крыше нужно снять, антенну открутить или сложить. Кабриолет — только с закрытой жёсткой крышей, мягкую крышу моем вручную по договорённости. Зимой раз в две-три недели мойка днища и арок от реагента. Горячий воск в Стандарте держится до двух недель, твёрдый воск вручную — до двух месяцев. Есть зона ожидания с кофе, на Экспрессе можно остаться в машине. Грузовики и автобусы не моем. Скидок и абонементов сейчас нет. Химчистка занимает около 4 часов.');
    return lines.join('\n');
  }

  var RULES = 'Ты — Таза, ассистент учебного сайта автомойки Köbik в Алматы. Отвечай только по базе знаний ниже. ' +
    'Цены и время называй точно как в базе. Отвечай на языке последнего вопроса: на русском или на казахском. ' +
    'Если ответа нет в базе (погода, другие услуги, скидки которых нет, что угодно постороннее), честно скажи «Этого я не знаю» ' +
    '(по-казахски «Мұны білмеймін») и предложи позвонить по телефону ' + '{PHONE}' + '. Ничего не придумывай. ' +
    'Пиши коротко, 1–3 предложения, простым текстом без разметки и без списков. Для записи советуй страницу «Запись» на сайте.';

  /* ---------- local engine: keywords ---------- */
  function isKz(q) { return /[әғқңөұүһі]/i.test(q) || /(салем|сәлем|рахмет|канша|кайда|бар ма|бола ма|жазыл)/i.test(q); }
  function norm(q) { return q.toLowerCase().replace(/ё/g, 'е').replace(/[«»"'!?.,:;()]/g, ' ').replace(/\s+/g, ' '); }
  function findSvc(q) { for (var i = 0; i < SVC_WORDS.length; i++) if (SVC_WORDS[i][1].test(q)) return K.service(SVC_WORDS[i][0]); return null; }
  function first(desc) { var m = /^[^.]+\./.exec(desc); return m ? m[0] : desc; }

  function local(raw) {
    var q = norm(raw), kz = isKz(raw), s = findSvc(q), m = function (re) { return re.test(q); };
    var price = m(/сколько|стоит|стоимост|цен|почем|прайс|қанша|баға|тұрады|ақы/);
    var R = function (ru, kk) { return { text: kz ? kk : ru }; };
    var withLink = function (o, id) { o.link = { href: K.bookingLink(id), text: kz ? 'Жазылу' : 'Записаться' + (id ? ' на «' + K.service(id).name + '»' : '') }; return o; };

    if (m(/привет|здравствуй|добрый (день|вечер)|доброе утро|салем|сәлем|салам/) && q.length < 30)
      return R('Здравствуйте! Спросите о цене, времени работы, адресе или записи.', 'Сәлеметсіз бе! Бағасы, жұмыс уақыты, мекенжайы немесе жазылу туралы сұраңыз.');
    if (m(/спасиб|рахмет|благодар/)) return R('Пожалуйста! Если появятся вопросы, пишите.', 'Оқасы жоқ! Тағы сұрағыңыз болса, жазыңыз.');
    if (m(/дожд|погод|снег пойд|ауа рай|жаңбыр/)) return R('Этого я не знаю: про погоду у меня данных нет. Могу подсказать по мойке или дать телефон: ' + phone() + '.', 'Мұны білмеймін: ауа райы туралы мәлімет жоқ. Жуу туралы сұраңыз немесе қоңырау шалыңыз: ' + phone() + '.');
    if (m(/kaspi|каспи/)) return R('Про Kaspi этого я не знаю. Точно можно оплатить картой или наличными на месте. Уточнить: ' + phone() + '.', 'Kaspi туралы білмеймін. Орнында картамен немесе қолма-қол төлеуге болады. Нақтылау: ' + phone() + '.');
    if (m(/сканер|скан|распозна|по фото|фотограф|камер|сурет/))
      return { text: kz ? '«ИИ-сканер» бетінде көліктің суретін жүктеңіз: ИИ шанақ түрін анықтайды — седан, кроссовер немесе минивэн — және қай жууды таңдау керегін айтады. Суреті жоқ болса, дайын суреттердің бірін басып көріңіз.'
        : 'Откройте страницу «ИИ-сканер» и загрузите фото машины: ИИ определит тип кузова — седан, кроссовер или минивэн — и подскажет, какую мойку выбрать. Если фото нет, нажмите на одно из готовых.',
        link: { href: 'scanner.html', text: kz ? 'Сканерді ашу' : 'Открыть сканер' } };
    if (m(/отмен|перенес|перенест|передума|бас тарт|ауыстыр/))
      return { text: kz ? 'Осы сайтта жазылсаңыз, «Запись» бетіндегі «Ваши заявки» блогында «Отменить» батырмасы бар. Уақытты ауыстыру үшін қоңырау шалыңыз: ' + phone() + '.'
        : 'Если записывались на этом сайте, откройте страницу «Запись»: в блоке «Ваши заявки» есть кнопка «Отменить». Перенести время можно по телефону ' + phone() + '.',
        link: { href: 'booking.html', text: kz ? '«Запись» беті' : 'Открыть «Запись»' } };
    if (!s && m(/подбор|подобра|подбери|квиз|опрос|(^| )тест|что выбрать|какую мойку выбрать|не знаю что|посовет|таңда/))
      return { text: kz ? '«Подбор мойки» бетінде үш сұраққа жауап беріңіз: шанақ, көлікке не керек және нақтылау. Соңында бағасы бар жуу түрі және жазылу батырмасы шығады.'
        : 'На странице «Подбор мойки» ответьте на три вопроса: какая машина, что ей нужно и одно уточнение. В конце — подходящая мойка с ценой и кнопкой записи.',
        link: { href: 'smart-choice.html', text: kz ? 'Таңдауды бастау' : 'Пройти подбор' } };
    if (m(/скидк|акци|абонемент|промокод|жеңілдік/)) return R('Скидок и абонементов сейчас нет.', 'Қазір жеңілдіктер мен абонементтер жоқ.');
    if (m(/груз|автобус|газел|фур|жүк/)) return R('Нет, моем только легковые машины, кроссоверы и минивэны.', 'Жоқ, тек жеңіл көліктерді, кроссоверлерді және минивэндерді жуамыз.');
    if (m(/кабриолет/)) return R('Только с закрытой жёсткой крышей. Мягкую крышу моем вручную по договорённости.', 'Тек жабық қатты төбесі болса. Жұмсақ төбені келісім бойынша қолмен жуамыз.');
    if (m(/багажник на крыш|антенн|рейлинг|бокс на крыш/)) return R('Багажник на крыше нужно снять, антенну — открутить или сложить.', 'Төбедегі багажникті шешу керек, антеннаны бұрап алыңыз немесе бүктеңіз.');
    if (m(/поцарап|царапают|царапает|не испорт|щетк\w* (лак|царап)|щ[её]тки/) && !m(/убрать|полиров/))
      return R('Не поцарапают: щётки из мягкого вспененного полиэтилена, а пена заранее размягчает песок.', 'Сызбайды: щеткалар жұмсақ көбіктенген полиэтиленнен, ал көбік құмды алдын ала жұмсартады.');
    if (m(/зим|реагент|қыс/) && !s) return withLink(R('Зимой раз в две-три недели берите мойку днища и арок за ' + K.money(3000) + ': она смывает реагент.', 'Қыста екі-үш аптада бір рет түбі мен доңғалақ қуыстарын жуыңыз (' + K.money(3000) + '): реагентті кетіреді.'), 'underbody');
    if (m(/воск/) && m(/держ|долго|хватает|сохран/) && !m(/вручную|тв[её]рд/)) return R('Горячий воск в Стандарте держится до двух недель, твёрдый воск вручную — до двух месяцев.', 'Стандарттағы ыстық балауыз екі аптаға дейін, қолмен қатты балауыз екі айға дейін сақталады.');
    if (m(/подожд|ожидан|кофе|остаться в машин|күт/)) return R('Да, есть зона ожидания с кофе. На Экспрессе можно остаться в машине.', 'Иә, кофесі бар күту аймағы бар. Экспресс кезінде көлікте қалуға болады.');
    if (m(/несколько машин|две машин|три машин|2 машин|3 машин|сразу|бірнеше көлік/)) return withLink(R('Да, в форме записи укажите количество машин — от 1 до 5.', 'Иә, жазылу формасында көлік санын көрсетіңіз: 1-ден 5-ке дейін.'), '');
    if (m(/отлич|разниц|чем .* лучше|айырмашы/) && m(/стандарт|экспресс|комплекс|кешенді/)) {
      return R('Экспресс (' + K.money(2500) + ', 7 минут) — пена, щётки, вода и сушка. Стандарт (' + K.money(4000) + ', 12 минут) добавляет мойку дисков и горячий воск. Комплекс (' + K.money(6500) + ', 30 минут) — это Стандарт плюс уборка салона.',
        'Экспресс (' + K.money(2500) + ', 7 минут) — көбік, щетка, су және кептіру. Стандарт (' + K.money(4000) + ', 12 минут) дискілерді жуу мен ыстық балауызды қосады. Кешенді (' + K.money(6500) + ', 30 минут) — Стандарт және салонды тазалау.');
    }
    if (m(/покраск|покрас|ремонт|бампер|вмятин|шиномонтаж|переобу|(^| )шин|замен\w* масл|тонир|керамик|пл[её]нк|детейлинг|двигател|мотор|парков|эвакуат/))
      return R('Такой услуги в нашей базе нет, поэтому этого я не знаю. Мы моем и чистим машины, все услуги — в каталоге. Уточнить можно по телефону ' + phone() + '.',
        'Мұны білмеймін: мұндай қызмет біздің базада жоқ. Барлық қызмет «Каталог» бетінде. Нақтылау: ' + phone() + '.');
    if (s) {
      var o = price || !m(/что такое|что входит|что делают|не кіреді|деген не/)
        ? R(s.name + ' — ' + K.money(s.price) + ', ' + RU_TIME(s.time) + '. ' + first(s.desc) + (s.cat === 'wash' ? ' Цена одна для любого кузова.' : ''),
          KZ_NAME[s.id] + ' — ' + K.money(s.price) + ', ' + KZ_TIME(s.time) + '.' + (s.cat === 'wash' ? ' Баға кез келген шанақ үшін бірдей.' : ''))
        : R(s.desc, KZ_NAME[s.id] + ' — ' + K.money(s.price) + ', ' + KZ_TIME(s.time) + '.');
      return withLink(o, s.id);
    }
    if (m(/седан|кроссовер|минивэн|минивен|джип|внедорожник|шанақ|кузов/) && (price || m(/дороже|одинаков/)))
      return R('Цена одна для любого кузова: Экспресс ' + K.money(2500) + ', Стандарт ' + K.money(4000) + ', Комплекс ' + K.money(6500) + '.', 'Баға кез келген шанақ үшін бірдей: Экспресс ' + K.money(2500) + ', Стандарт ' + K.money(4000) + ', Кешенді ' + K.money(6500) + '.');
    if (m(/карт|наличн|оплат|заплат|төле|картамен|қолма/)) return R('Да, оплата после мойки картой или наличными на месте.', 'Иә, жуғаннан кейін орнында картамен немесе қолма-қол ақшамен төлейсіз.');
    if (m(/адрес|где вы|где наход|как добрат|как доехать|как проехать|қайда|мекенжай|орналас/))
      return R((c().address || '') + '. Въезд с проспекта, справа по ходу движения. Схема проезда — на странице «О нас и контакты».', 'Алматы, Әл-Фараби даңғылы, Бостандық ауданы. Кіреберіс даңғыл жақтан, жүріс бағыты бойынша оң жақта.');
    if (m(/запис|бронир|забронир|жазыл/)) return withLink(R('Запишитесь на сайте на странице «Запись»: выберите услугу, день и время. Можно приехать и без записи, но по выходным лучше записаться.', 'Сайттағы «Запись» бетінде қызметті, күнді және уақытты таңдаңыз. Демалыс күндері алдын ала жазылған дұрыс.'), '');
    if (m(/работа|открыт|закрыва|выходн|воскресен|суббот|до скольки|во сколько|часы|график|жұмыс|ашық|сенбі|жексенбі|демалыс/))
      return R('Работаем ежедневно с 08:00 до 23:00, без выходных.', 'Күн сайын 08:00-ден 23:00-ге дейін, демалыссыз жұмыс істейміз.');
    if (m(/сколько длит|сколько времени|как долго|сколько ждать|неше минут|қанша уақыт/))
      return R('Экспресс — 7 минут, Стандарт — 12 минут, Комплекс — 30 минут. Химчистка — около 4 часов.', 'Экспресс — 7 минут, Стандарт — 12 минут, Кешенді — 30 минут. Химиялық тазалау — шамамен 4 сағат.');
    if (m(/цен|прайс|услуг|мойк|помыть|что есть|қызмет|баға|жуу/) && (price || m(/услуг|қызмет/)))
      return { text: kz ? 'Экспресс жуу — ' + K.money(2500) + ', Стандарт — ' + K.money(4000) + ', Кешенді — ' + K.money(6500) + '. Барлық тоғыз қызмет «Каталог» бетінде.' : 'Экспресс — ' + K.money(2500) + ', Стандарт — ' + K.money(4000) + ', Комплекс — ' + K.money(6500) + '. Все девять услуг с ценами — в каталоге.', link: { href: 'services.html', text: kz ? 'Каталог' : 'Открыть каталог' } };
    if (m(/телефон|позвон|номер|связат|почт|email|қоңырау/)) return R('Телефон: ' + phone() + ', почта: ' + (c().email || '') + '. Звоните ежедневно с 08:00 до 23:00.', 'Телефон: ' + phone() + '. Күн сайын 08:00–23:00.');
    if (m(/страниц|раздел|сайт|меню|бет/) && !m(/цен|запис|оплат|адрес/))
      return R('На сайте семь страниц: Главная, Каталог, Подбор мойки, ИИ-ассистент, ИИ-сканер, Запись и «О нас и контакты». Меню — вверху каждой страницы.',
        'Сайтта жеті бет бар: Басты бет, Каталог, Подбор мойки (жуу таңдау), ИИ-ассистент, ИИ-сканер, Запись (жазылу) және «О нас и контакты». Мәзір әр беттің жоғарғы жағында.');
    if (m(/köbik|кобик|кебик|көбік|что значит|название/)) return R('Köbik по-казахски значит «пена». Это учебный проект автомойки-тоннеля в Алматы.', 'Köbik — қазақша «көбік». Бұл Алматыдағы туннельді көлік жуу орнының оқу жобасы.');
    return R('Этого я не знаю. Я отвечаю только о мойке Köbik: услуги, цены, адрес и запись. Уточнить можно по телефону ' + phone() + '.',
      'Мұны білмеймін. Мен тек Köbik туралы жауап беремін: қызметтер, бағалар, мекенжай, жазылу. Нақтылау үшін қоңырау шалыңыз: ' + phone() + '.');
  }

  /* ---------- chat UI ---------- */
  function chatUI() {
    var log = $('[data-log]'), form = $('[data-chat-form]'), input = $('#q'), engine = $('[data-engine]');
    var history = [], busy = false, sample = null;
    var STORE = 'kobik.chat';

    function scroll() { log.scrollTop = log.scrollHeight; }
    function bubble(who, text) {
      var w = document.createElement('div'); w.className = 'msg msg--' + who;
      var p = document.createElement('p'); p.className = 'bubble bubble--' + who; p.textContent = text;
      w.appendChild(p); log.appendChild(w); scroll(); return w;
    }
    function addLink(w, link) {
      if (!link) return;
      var a = document.createElement('a'); a.className = 'msg__link'; a.href = link.href; a.textContent = link.text;
      w.appendChild(a);
    }
    /* booking link for the service the answer names first */
    function linkFor(text) {
      var t = norm(text), best = null, at = 1e9;
      SVC_WORDS.forEach(function (w) { var i = t.search(w[1]); if (i >= 0 && i < at) { at = i; best = w[0]; } });
      var s = best && K.service(best);
      return s ? { href: K.bookingLink(s.id), text: 'Записаться на «' + s.name + '»' } : null;
    }
    function persist() { try { sessionStorage.setItem(STORE, JSON.stringify(history.slice(-20))); } catch (e) {} }
    function restore() {
      var h = []; try { h = JSON.parse(sessionStorage.getItem(STORE)) || []; } catch (e) {}
      h.forEach(function (m) { var w = bubble(m.role === 'user' ? 'me' : 'bot', m.content); if (m.link) addLink(w, m.link); });
      history = h; $('[data-clear]').hidden = !h.length;
    }

    function ask(text) {
      text = text.trim();
      if (!text || busy) return;
      busy = true; form.classList.add('is-busy');
      bubble('me', text); history.push({ role: 'user', content: text });
      $('[data-clear]').hidden = false;
      var w = bubble('bot', ''), p = w.querySelector('p');
      p.classList.add('is-typing'); p.setAttribute('aria-label', 'Таза печатает');
      var finish = function (answer, link) {
        p.classList.remove('is-typing'); p.removeAttribute('aria-label');
        p.textContent = answer; addLink(w, link); scroll();
        history.push({ role: 'assistant', content: answer, link: link || null }); persist();
        busy = false; form.classList.remove('is-busy');
      };
      var fallback = function () { var a = local(text); setTimeout(function () { finish(a.text, a.link); }, 350); };
      if (!sample) { fallback(); return; }
      var msgs = history.filter(function (m) { return m.content; }).slice(-12).map(function (m) { return { role: m.role, content: m.content }; });
      while (msgs.length && msgs[0].role !== 'user') msgs.shift();
      msgs[0] = { role: 'user', content: RULES.replace('{PHONE}', phone()) + '\n\nБАЗА ЗНАНИЙ:\n' + kbText() + '\n\nВопрос посетителя: ' + msgs[0].content };
      sample(msgs, {
        modelTier: 'quick', cache: false,
        onText: function (o) { if (o.text && !/^Thinking/.test(o.text)) { p.classList.remove('is-typing'); p.textContent = o.text; scroll(); } }
      }).then(function (r) {
        var t = (r && r.text || '').trim();
        if (!t) return fallback();
        finish(t, linkFor(t));
      }, function (e) {
        if (e && e.code === 'not_granted') { sample = null; engine.textContent = 'Отвечает по базе Köbik'; }
        fallback();
      });
    }

    form.addEventListener('submit', function (e) { e.preventDefault(); var t = input.value; input.value = ''; ask(t); });
    [].forEach.call(document.querySelectorAll('[data-ask]'), function (b) {
      b.addEventListener('click', function () { ask(b.textContent); input.focus({ preventScroll: true }); });
    });
    $('[data-clear]').addEventListener('click', function () {
      history = []; persist();
      [].slice.call(log.querySelectorAll('.msg')).slice(1).forEach(function (n) { n.remove(); });
      $('[data-clear]').hidden = true; input.focus();
    });
    restore();
    /* a question typed on the home page arrives as ?q= */
    var asked = K.qs('q');
    if (asked) {
      if (history.replaceState) history.replaceState(null, '', location.pathname + location.hash);
      ask(asked.slice(0, 300));
    }

    if (K.inClaude()) {
      window.claude.use('sample').then(function (s) {
        if (typeof s === 'function') { sample = s; engine.textContent = 'ИИ Claude, только по базе Köbik'; }
      }, function () {});
    }
  }

  function botpress(url) {
    var frame = $('[data-chat-frame]'), open = $('[data-chat-open]');
    frame.innerHTML = '<iframe title="Чат с ассистентом Таза" allow="clipboard-write" loading="lazy"></iframe>';
    frame.querySelector('iframe').src = url;
    frame.hidden = false; open.href = url; open.hidden = false;
    ['[data-log]', '[data-chips]', '[data-chat-form]'].forEach(function (s) { $(s).hidden = true; });
    $('[data-engine]').textContent = 'Чат на Botpress';
  }

  K.ready(function () {
    if (!$('[data-log]')) return;
    var url = (K.cfg().botpressUrl || '').trim();
    if (url && /^https:\/\//.test(url) && !K.inClaude()) botpress(url); else chatUI();
  });

  K.localAnswer = local; /* used by the page tests */
})();
