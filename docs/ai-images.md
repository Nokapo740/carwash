# Изображения услуг, созданные ИИ

Сейчас в каталоге стоят нарисованные иллюстрации. По заданию у каждой услуги должно быть изображение, созданное ИИ, с подписью «Изображение создано ИИ». Подпись сайт ставит сам, как только вы подключите картинку.

## Как подключить

1. Сгенерируйте 9 картинок по промптам ниже (Midjourney, DALL·E, Leonardo, Ideogram, Gemini — любой генератор), формат 3:2, например 1536×1024.
2. Сохраните в `assets/img/` с именами: `express.webp`, `standard.webp`, `complex.webp`, `underbody.webp`, `interior.webp`, `dryclean.webp`, `ozone.webp`, `handwax.webp`, `polish.webp` (можно `.jpg`).
3. В `assets/js/data.js` у каждой услуги впишите путь в поле `img`, например:

```js
img: 'assets/img/express.webp'
```

## Общий стиль (добавляйте в конец каждого промпта)

```
editorial product photography, side view, deep petrol-teal background, soft studio light,
accents of warm yellow #FFC20E and cyan #00AFCA, clean composition, no text, no logos, 3:2
```

## Промпты

| Услуга | Промпт |
|--------|--------|
| Экспресс-мойка | a blue sedan inside a modern car wash tunnel covered in white foam, soft brushes spinning, water spray, motion |
| Стандарт | a red crossover in a car wash tunnel under pink, cyan and yellow hot wax foam streams, glossy wet paint |
| Комплекс | a pearl white minivan with open sliding door, a worker vacuuming the interior next to the wash tunnel exit |
| Мойка днища и арок | low angle close-up of a dirty SUV wheel arch being cleaned by high-pressure water jets from below, mud splashing |
| Уборка салона | clean car interior, front seats and dashboard, a cordless vacuum on the seat, fresh floor mats |
| Химчистка салона | fabric car seat being cleaned with white foam and an extractor nozzle, half clean half dirty |
| Озонирование салона | closed car interior with a small ozone generator on the console, faint blue air waves, calm |
| Твёрдый воск вручную | hand in a microfiber glove polishing carnauba wax on a dark graphite car hood, deep reflections |
| Полировка кузова | a detailer with a dual action polisher on a red car door, half dull half mirror-glossy paint |

Проверьте, что на картинках нет надписей, чужих логотипов и номеров машин.
