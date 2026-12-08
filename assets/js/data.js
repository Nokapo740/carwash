/* Köbik — services and prices. The one place where prices live:
   every page reads them from here (elements with data-price="<id>"),
   the quiz and the booking page too. Change a number here and it changes everywhere.

   img: path to the AI-generated picture of the service, e.g. 'assets/img/express.webp'.
        While it is empty the catalog shows a drawn illustration instead. */
(function () {
  'use strict';
  var K = window.Kobik = window.Kobik || {};

  K.CATS = [
    { id: 'wash', name: 'Мойка кузова' },
    { id: 'interior', name: 'Салон' },
    { id: 'protect', name: 'Защита и блеск' }
  ];

  K.SERVICES = [
    {
      id: 'express', cat: 'wash', name: 'Экспресс-мойка', price: 2500, time: '7 мин',
      desc: 'Машина проходит тоннель: активная пена, мягкие щётки, вода под давлением и сушка воздухом. Хватает, чтобы смыть городскую пыль по дороге на работу. Салон не трогаем.',
      steps: ['Пена', 'Щётки', 'Вода', 'Сушка'],
      art: { car: 'sedan', paint: 'blue', split: ['foam', 'wet'] }, img: ''
    },
    {
      id: 'standard', cat: 'wash', name: 'Стандарт', price: 4000, time: '12 мин',
      desc: 'Всё, что в Экспрессе, плюс отдельная мойка дисков и горячий воск. После воска вода скатывается каплями, а машина дольше остаётся чистой — до двух недель в сухую погоду.',
      steps: ['Пена', 'Щётки', 'Диски', 'Вода', 'Воск', 'Сушка'],
      art: { car: 'suv', paint: 'red', split: ['wax', 'gloss'] }, img: ''
    },
    {
      id: 'complex', cat: 'wash', name: 'Комплекс', price: 6500, time: '30 мин',
      desc: 'Мойка Стандарт и уборка салона на соседнем посту: пылесос, коврики, пластик и стёкла изнутри. Самый частый выбор перед выходными и дальней дорогой.',
      steps: ['Стандарт', 'Пылесос', 'Коврики', 'Стёкла'],
      art: { car: 'minivan', paint: 'pearl', split: ['gloss', 'gloss'] }, img: ''
    },
    {
      id: 'underbody', cat: 'wash', name: 'Мойка днища и арок', price: 3000, time: '10 мин',
      desc: 'Поворотные форсунки снизу вымывают песок, глину и зимний реагент из арок, порогов и подвески. Особенно нужна после трассы и грунтовки, а зимой — раз в две-три недели.',
      steps: ['Форсунки снизу', 'Арки', 'Пороги'],
      art: { car: 'suv', paint: 'graphite', split: ['dirt', 'wet'] }, img: ''
    },
    {
      id: 'interior', cat: 'interior', name: 'Уборка салона', price: 3500, time: '20 мин',
      desc: 'Пылесосим сиденья, пол и багажник, моем коврики, протираем панель, двери и стёкла изнутри. Можно заказать отдельно, без мойки кузова.',
      steps: ['Пылесос', 'Коврики', 'Панель', 'Стёкла'],
      art: { seat: 'clean' }, img: ''
    },
    {
      id: 'dryclean', cat: 'interior', name: 'Химчистка салона', price: 32000, time: '4 ч',
      desc: 'Сиденья, потолок, двери и ковролин чистим пеной и экстрактором, кожу — отдельным мягким средством. Уходят пятна от кофе, следы детских кресел и въевшийся запах. Машину лучше оставить на полдня.',
      steps: ['Сиденья', 'Потолок', 'Ковролин', 'Кожа'],
      art: { seat: 'foam' }, img: ''
    },
    {
      id: 'ozone', cat: 'interior', name: 'Озонирование салона', price: 7000, time: '40 мин',
      desc: 'Генератор озона в закрытом салоне убирает запах табака, животных и сырости и заодно обрабатывает кондиционер. После процедуры салон 10 минут проветривается.',
      steps: ['Озон', 'Кондиционер', 'Проветривание'],
      art: { seat: 'air' }, img: ''
    },
    {
      id: 'handwax', cat: 'protect', name: 'Твёрдый воск вручную', price: 9000, time: '45 мин',
      desc: 'Мастер наносит твёрдый карнаубский воск на чистый кузов и располировывает его вручную. Глубокий блеск и защита от дождя и реагента до двух месяцев.',
      steps: ['Мойка', 'Воск', 'Располировка'],
      art: { car: 'sedan', paint: 'graphite', split: ['gloss', 'gloss'] }, img: ''
    },
    {
      id: 'polish', cat: 'protect', name: 'Полировка кузова', price: 45000, time: '6 ч',
      desc: 'Двухэтапная абразивная полировка убирает мелкие царапины, паутинку и потускневший лак, а сверху ложится защитный воск. Машина готова вечером того же дня.',
      steps: ['Мойка', 'Полировка', 'Доводка', 'Воск'],
      art: { car: 'sedan', paint: 'red', split: ['haze', 'gloss'] }, img: ''
    }
  ];

  K.service = function (id) {
    for (var i = 0; i < K.SERVICES.length; i++) if (K.SERVICES[i].id === id) return K.SERVICES[i];
    return null;
  };
  /* The text of the service option in the Google Form's drop-down list.
     Type the options in the form exactly like this, e.g. "Экспресс-мойка — 2 500 ₸",
     so the booking page can pre-select the service. */
  K.formLabel = function (s) {
    return s.name + ' — ' + String(s.price).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' ₸';
  };
  /* 2500 → "2 500 ₸" (no-break spaces so the price never wraps) */
  K.money = function (n) {
    return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' ₸';
  };
})();
