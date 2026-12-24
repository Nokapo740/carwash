/* Every Russian text of the pages and scripts must have a line in assets/js/en.js.
   Run from the project folder: node tests/english.js */
const fs = require('fs'), cyr = /[\u0400-\u04FF]/, kz = /[әғқңөұүһі]|алады/i;
global.window = {}; require('../assets/js/en.js'); require('../assets/js/data.js');
const has = s => Object.hasOwn(window.KOBIK_EN, s) || /^(\d+ )?(мин|ч)$/.test(s) || (/^«.+»$/.test(s) && has(s.slice(1, -1)));
const missing = new Set(), need = (s, where) => {
  s = s.replace(/&nbsp;|\s+/g, ' ').replace(/ +/g, ' ').trim();
  if (cyr.test(s) && !kz.test(s) && !has(s)) missing.add(where + ': ' + s);
};
fs.readdirSync('.').filter(f => f.endsWith('.html')).forEach(f => {
  const h = fs.readFileSync(f, 'utf8').replace(/<!--[\s\S]*?-->|<noscript>[\s\S]*?<\/noscript>|<h1 data-en[\s\S]*?<\/h1>|<meta name="claude:search"[^>]*>/g, '');
  for (const m of h.matchAll(/>([^<]+)</g)) need(m[1], f);
  for (const m of h.matchAll(/ (?:aria-label|alt|title|placeholder|content)="([^"]*)"/g)) need(m[1], f);
});
fs.readdirSync('assets/js').forEach(f => {
  for (const m of fs.readFileSync('assets/js/' + f, 'utf8').matchAll(/\b(?:T|K\.t)\([^']{0,40}?'([^']*)'(?: : '([^']*)')?/g)) [m[1], m[2]].forEach(s => s && need(s, f));
});
window.Kobik.SERVICES.forEach(s => [s.name, s.desc, s.time].forEach(t => need(t, 'data.js')));
if (missing.size) { console.error('No English for:\n' + [...missing].join('\n')); process.exit(1); }
console.log('English version is complete');
