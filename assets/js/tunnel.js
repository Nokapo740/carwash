/* Köbik — the wash tunnel.
   Scroll position drives a car through six stations. The world is drawn once as
   SVG in car units (ground y=420) and slid by a CSS transform; moving machinery
   and spray live on two canvases, one behind the car and one in front.          */
(function () {
  'use strict';
  var K = window.Kobik || {};
  var root = document.querySelector('[data-tunnel]');
  if (!root || !K.Car) return;

  var NS = 'http://www.w3.org/2000/svg';
  var X0 = -4400, X1 = 13800, Y0 = -1500, Y1 = 1500, G = 420;
  var ENTRY = 0, EXIT = 9000;
  var ST = { foam: 1350, brush: 2900, rinse: 4450, wax: 6000, dry: 7500 };
  /* scroll progress → car x (rear bumper, world units) */
  var KEYS = [[0, -1700], [0.1, 200], [0.24, 1500], [0.38, 3050], [0.52, 4600], [0.66, 6150], [0.8, 7650], [0.93, 9350], [1, 9900]];
  var STAGE_AT = [0, 0.1, 0.24, 0.38, 0.52, 0.66, 0.8];
  /* a phone sees less of the tunnel at once: name each station when it is actually on screen */
  var STAGE_AT_M = [0, 0.12, 0.28, 0.42, 0.56, 0.7, 0.86];
  var JUMP_TO = [0, 0.19, 0.33, 0.47, 0.6, 0.75, 0.94];

  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  var pin = root.querySelector('.tunnel__pin');
  var scene = root.querySelector('.tunnel__scene');
  var panels = [].slice.call(root.querySelectorAll('[data-stage]'));
  var railBtns = [].slice.call(root.querySelectorAll('[data-go]'));
  var bar = root.querySelector('.tunnel__progress i');

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function smooth(t) { return t * t * (3 - 2 * t); }
  function rng(seed) {
    return function () {
      seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
      var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* ---------- static world ---------- */
  function mountains(x0, x1, base, peak, seed, step) {
    var r = rng(seed), d = 'M' + x0 + ' ' + base, x = x0, y = base - 80;
    while (x < x1) {
      x += step * (0.5 + r());
      y = clamp(y + (r() - 0.5) * (base - peak) * 0.9, peak, base - 30);
      d += 'L' + Math.round(x) + ' ' + Math.round(y);
    }
    return d + 'L' + x1 + ' ' + base + 'Z';
  }

  function gantryBack(x, label, color) {
    return '<polygon points="' + (x - 70) + ',-162 ' + (x + 70) + ',-162 ' + (x + 380) + ',420 ' + (x - 380) + ',420" fill="url(#cone-' + color.slice(1) + ')"/>' +
      '<rect x="' + (x - 20) + '" y="-162" width="40" height="582" fill="url(#metal)"/>' +
      '<rect x="' + (x - 96) + '" y="-162" width="192" height="78" rx="8" fill="#0d3542" stroke="#3f6a78" stroke-width="2"/>' +
      '<text x="' + x + '" y="-113" text-anchor="middle" font-family="Unbounded Variable, Unbounded, sans-serif" font-weight="600" font-size="27" fill="#f2f8fa">' + label + '</text>' +
      '<rect x="' + (x - 80) + '" y="-98" width="160" height="7" rx="3" fill="' + color + '"/>';
  }
  function gantryFront(x) {
    return '<rect x="' + (x - 24) + '" y="-162" width="48" height="582" fill="url(#metal)" filter="url(#dof)" opacity=".92"/>' +
      '<rect x="' + (x - 30) + '" y="396" width="60" height="26" rx="4" fill="#0a2833" filter="url(#dof)"/>';
  }

  function buildBack() {
    var g = [];
    g.push('<defs>' +
      '<linearGradient id="dustsky" gradientUnits="userSpaceOnUse" x1="0" y1="-1500" x2="0" y2="330"><stop offset="0" stop-color="#e9d6ad"/><stop offset=".55" stop-color="#f1e2bf"/><stop offset="1" stop-color="#f6ead0"/></linearGradient>' +
      '<radialGradient id="sun" gradientUnits="userSpaceOnUse" cx="-2500" cy="-120" r="900"><stop offset="0" stop-color="#fff6dc" stop-opacity=".95"/><stop offset=".35" stop-color="#ffe7a8" stop-opacity=".45"/><stop offset="1" stop-color="#ffe7a8" stop-opacity="0"/></radialGradient>' +
      '<linearGradient id="daysky" gradientUnits="userSpaceOnUse" x1="0" y1="-1500" x2="0" y2="330"><stop offset="0" stop-color="#8fd8ea"/><stop offset=".6" stop-color="#d4f0f7"/><stop offset="1" stop-color="#f2f8fa"/></linearGradient>' +
      '<linearGradient id="wall" gradientUnits="userSpaceOnUse" x1="0" y1="-162" x2="0" y2="420"><stop offset="0" stop-color="#0a2f3c"/><stop offset=".55" stop-color="#0e3a49"/><stop offset="1" stop-color="#0b2c37"/></linearGradient>' +
      '<linearGradient id="floorin" gradientUnits="userSpaceOnUse" x1="0" y1="420" x2="0" y2="900"><stop offset="0" stop-color="#103846"/><stop offset=".25" stop-color="#0a2530"/><stop offset="1" stop-color="#05161c"/></linearGradient>' +
      '<linearGradient id="roaddust" gradientUnits="userSpaceOnUse" x1="0" y1="420" x2="0" y2="900"><stop offset="0" stop-color="#b59d74"/><stop offset=".3" stop-color="#9b8462"/><stop offset="1" stop-color="#7e6a4e"/></linearGradient>' +
      '<linearGradient id="roadday" gradientUnits="userSpaceOnUse" x1="0" y1="420" x2="0" y2="900"><stop offset="0" stop-color="#9fb4bc"/><stop offset=".3" stop-color="#7d949d"/><stop offset="1" stop-color="#5f7781"/></linearGradient>' +
      '<linearGradient id="metal" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#3c5b67"/><stop offset=".35" stop-color="#c9d8de"/><stop offset=".55" stop-color="#7f9aa5"/><stop offset="1" stop-color="#2c4752"/></linearGradient>' +
      ['ffffff', '00afca', 'ff6fa8', 'ffc20e'].map(function (c) {
        return '<linearGradient id="cone-' + c + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#' + c + '" stop-opacity=".2"/><stop offset="1" stop-color="#' + c + '" stop-opacity="0"/></linearGradient>';
      }).join('') +
      '<filter id="glow" x="-20%" y="-300%" width="140%" height="700%"><feGaussianBlur stdDeviation="6"/></filter>' +
      '<clipPath id="snowclip"><path d="' + mountains(9000, 13800, 330, -330, 41, 260) + '"/></clipPath>' +
      '</defs>');

    /* outside, before the tunnel: dusty evening haze */
    g.push('<rect x="' + X0 + '" y="' + Y0 + '" width="' + (ENTRY - X0) + '" height="' + (G - Y0) + '" fill="url(#dustsky)"/>');
    g.push('<rect x="' + X0 + '" y="' + Y0 + '" width="' + (ENTRY - X0) + '" height="' + (G - Y0) + '" fill="url(#sun)"/>');
    g.push('<path d="' + mountains(X0, ENTRY, 330, -300, 7, 260) + '" fill="#dcc39a" opacity=".8"/>');
    g.push('<path d="' + mountains(X0, ENTRY, 340, -80, 19, 180) + '" fill="#cdb084"/>');
    g.push('<rect x="' + X0 + '" y="330" width="' + (ENTRY - X0) + '" height="90" fill="#c9ad80"/>');
    /* outside, after the tunnel: clear day */
    g.push('<rect x="' + EXIT + '" y="' + Y0 + '" width="' + (X1 - EXIT) + '" height="' + (G - Y0) + '" fill="url(#daysky)"/>');
    g.push('<path d="' + mountains(EXIT, X1, 330, -330, 41, 260) + '" fill="#8fb9c8"/>');
    g.push('<g clip-path="url(#snowclip)"><path d="' + mountains(EXIT, X1, -120, -420, 43, 90) + '" fill="#fbfeff" transform="translate(0 0)"/></g>');
    g.push('<path d="' + mountains(EXIT, X1, 340, -60, 53, 170) + '" fill="#6fa3b4"/>');
    g.push('<rect x="' + EXIT + '" y="330" width="' + (X1 - EXIT) + '" height="90" fill="#7fae8f"/>');
    /* tunnel interior */
    g.push('<rect x="' + ENTRY + '" y="-162" width="' + (EXIT - ENTRY) + '" height="582" fill="url(#wall)"/>');
    var seams = '';
    for (var x = ENTRY + 150; x < EXIT; x += 300) seams += 'M' + x + ' -162V420';
    g.push('<path d="' + seams + '" stroke="#fff" stroke-opacity=".045" stroke-width="3"/>');
    g.push('<rect x="' + ENTRY + '" y="330" width="' + (EXIT - ENTRY) + '" height="90" fill="#0b2a35"/>');
    g.push('<rect x="' + ENTRY + '" y="326" width="' + (EXIT - ENTRY) + '" height="4" fill="#2f6170"/>');
    g.push('<rect x="' + ENTRY + '" y="-40" width="' + (EXIT - ENTRY) + '" height="6" fill="#00afca" opacity=".55" filter="url(#glow)"/>');
    g.push('<rect x="' + ENTRY + '" y="-39" width="' + (EXIT - ENTRY) + '" height="3" fill="#7fe3f2"/>');
    /* ceiling slab */
    g.push('<rect x="' + (ENTRY - 140) + '" y="' + Y0 + '" width="' + (EXIT - ENTRY + 280) + '" height="' + (-162 - Y0) + '" fill="#072029"/>');
    g.push('<rect x="' + ENTRY + '" y="-168" width="' + (EXIT - ENTRY) + '" height="8" fill="#00afca" opacity=".7" filter="url(#glow)"/>');
    g.push('<rect x="' + ENTRY + '" y="-166" width="' + (EXIT - ENTRY) + '" height="4" fill="#bdf2fa"/>');
    /* station gantries (far side) */
    g.push(gantryBack(ST.foam, K.t('Пена'), '#ffffff'));
    g.push(gantryBack(ST.brush, K.t('Щётки'), '#00afca'));
    g.push(gantryBack(ST.rinse, K.t('Вода'), '#00afca'));
    g.push(gantryBack(ST.wax, K.t('Воск'), '#ff6fa8'));
    g.push(gantryBack(ST.dry, K.t('Сушка'), '#ffc20e'));
    /* equipment heads */
    function bar(x, w, col) { return '<rect x="' + (x - w / 2) + '" y="-88" width="' + w + '" height="16" rx="5" fill="#2a4c58"/><rect x="' + (x - w / 2) + '" y="-76" width="' + w + '" height="5" fill="' + col + '" opacity=".8"/>'; }
    g.push(bar(ST.foam, 260, '#ffffff'));
    for (var n = -4; n <= 4; n++) g.push('<path d="M' + (ST.foam + n * 28 - 6) + ' -72h12l-3 16h-6z" fill="#9db6bf"/>');
    g.push(bar(ST.rinse, 260, '#00afca'));
    for (n = -4; n <= 4; n++) g.push('<path d="M' + (ST.rinse + n * 28 - 5) + ' -72h10l-2 14h-6z" fill="#9db6bf"/>');
    ['#ff6fa8', '#4fd0f4', '#ffd84d'].forEach(function (c, i) {
      var x = ST.wax + (i - 1) * 90;
      g.push('<rect x="' + (x - 34) + '" y="-88" width="68" height="34" rx="10" fill="#2a4c58"/><rect x="' + (x - 26) + '" y="-60" width="52" height="10" rx="5" fill="' + c + '"/>');
    });
    /* far side blowers */
    g.push('<rect x="' + (ST.dry - 150) + '" y="40" width="64" height="300" rx="28" fill="#1b4553" stroke="#3f6a78" stroke-width="2"/>');
    g.push('<rect x="' + (ST.dry - 150) + '" y="40" width="64" height="300" rx="28" fill="none" stroke="#ffc20e" stroke-opacity=".5" stroke-width="2" stroke-dasharray="4 10"/>');
    /* entry: canopy and lit sign */
    g.push('<rect x="-1360" y="-6" width="14" height="426" fill="url(#metal)"/>');
    g.push('<rect x="-660" y="-6" width="14" height="426" fill="url(#metal)"/>');
    g.push('<path d="M-1640 -40H0V-6H-1610z" fill="#0a2a35"/>');
    g.push('<rect x="-1630" y="-9" width="1630" height="5" fill="#ffc20e"/>');
    g.push('<rect x="-1560" y="-250" width="700" height="200" rx="18" fill="#0b2f3b" stroke="#164a5a" stroke-width="4"/>');
    g.push('<rect x="-1500" y="-50" width="12" height="12" fill="#164a5a"/><rect x="-932" y="-50" width="12" height="12" fill="#164a5a"/>');
    g.push('<text x="-1210" y="-122" text-anchor="middle" font-family="Unbounded Variable, Unbounded, sans-serif" font-weight="700" font-size="104" fill="#ffc20e" letter-spacing="-2">köbik</text>');
    g.push('<text x="-1210" y="-74" text-anchor="middle" font-family="Onest Variable, Onest, sans-serif" font-weight="500" font-size="30" fill="#bfeaf2" letter-spacing="1">' + K.t('автомойка-тоннель') + '</text>');
    g.push('<rect x="' + (ENTRY - 140) + '" y="-162" width="140" height="172" fill="#0a2a35"/>');
    g.push('<rect x="' + (EXIT) + '" y="-162" width="140" height="172" fill="#0a2a35"/>');
    g.push('<g transform="translate(' + (EXIT + 70) + ' -50)"><circle r="40" fill="#082430" stroke="#00afca" stroke-width="4"/><path d="M-16 0l10 10 22-22" fill="none" stroke="#7fe3f2" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/></g>');
    /* ground */
    g.push('<rect x="' + X0 + '" y="' + G + '" width="' + (ENTRY - X0) + '" height="' + (Y1 - G) + '" fill="url(#roaddust)"/>');
    g.push('<rect x="' + ENTRY + '" y="' + G + '" width="' + (EXIT - ENTRY) + '" height="' + (Y1 - G) + '" fill="url(#floorin)"/>');
    g.push('<rect x="' + EXIT + '" y="' + G + '" width="' + (X1 - EXIT) + '" height="' + (Y1 - G) + '" fill="url(#roadday)"/>');
    g.push('<rect x="' + ENTRY + '" y="' + (G - 2) + '" width="' + (EXIT - ENTRY) + '" height="3" fill="#3d7384"/>');
    var rail = ''; for (x = ENTRY + 20; x < EXIT; x += 46) rail += '<rect x="' + x + '" y="428" width="30" height="6" rx="3"/>';
    g.push('<g fill="#25586a">' + rail + '</g>');
    var dash = ''; for (x = X0 + 60; x < ENTRY - 200; x += 260) dash += 'M' + x + ' 470h130';
    for (x = EXIT + 260; x < X1; x += 260) dash += 'M' + x + ' 470h130';
    g.push('<path d="' + dash + '" stroke="#f4efe2" stroke-opacity=".55" stroke-width="7"/>');
    return g.join('');
  }

  function buildFront() {
    var g = ['<defs><linearGradient id="metalf" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#3c5b67"/><stop offset=".35" stop-color="#c9d8de"/><stop offset=".55" stop-color="#7f9aa5"/><stop offset="1" stop-color="#2c4752"/></linearGradient>' +
      '<filter id="dof" x="-40%" y="-5%" width="180%" height="110%"><feGaussianBlur stdDeviation="3.5"/></filter></defs>'];
    var front = gantryFront;
    [ST.foam, ST.rinse, ST.wax].forEach(function (x) { g.push(front(x + 150).replace(/url\(#metal\)/g, 'url(#metalf)')); });
    g.push(front(ST.brush + 260).replace(/url\(#metal\)/g, 'url(#metalf)'));
    g.push('<rect x="' + (ST.dry + 90) + '" y="30" width="80" height="320" rx="34" fill="#1d4b5a" stroke="#ffc20e" stroke-opacity=".6" stroke-width="3" filter="url(#dof)"/>');
    g.push('<rect x="' + (ST.dry + 126) + '" y="-162" width="10" height="200" fill="#2c4752" filter="url(#dof)"/>');
    g.push('<rect x="-30" y="-162" width="44" height="584" fill="#0a2a35" filter="url(#dof)"/>');
    g.push('<rect x="' + (EXIT + 110) + '" y="-162" width="44" height="584" fill="#0a2a35" filter="url(#dof)"/>');
    return g.join('');
  }

  /* ---------- live mode ---------- */
  var car, prof, back, front, worldEls = [], cvBack, cvFront, cxB, cxF;
  var vw = 0, vh = 0, s = 1, groundY = 0, dpr = 1, mobile = false;
  var secTop = 0, secLen = 1, pTarget = 0, p = 0, carX = KEYS[0][1], carDraw = carX, camX = 0, drift = 0;
  var topBrushY = 150, hoodY = 140, running = false, visible = false, last = 0, stage = -1, tone = '';
  var parts = [];

  function carXAt(q) {
    KEYS[0][1] = mobile ? -2750 : -1700;
    for (var i = 0; i < KEYS.length - 1; i++) {
      var a = KEYS[i], b = KEYS[i + 1];
      if (q <= b[0]) { var t = clamp((q - a[0]) / (b[0] - a[0]), 0, 1); return lerp(a[1], b[1], lerp(t, smooth(t), 0.55)); }
    }
    return KEYS[KEYS.length - 1][1];
  }

  function measure() {
    vw = scene.clientWidth; vh = scene.clientHeight;
    mobile = vw < 760;
    s = mobile ? Math.min(vw * 0.92 / 1000, vh * 0.3 / 360) : Math.min(vw * 0.5 / 1000, vh * 0.42 / 360);
    groundY = mobile ? vh * 0.68 : vh * 0.85;
    dpr = Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 2);
    var r = root.getBoundingClientRect();
    secTop = r.top + window.scrollY - (parseFloat(getComputedStyle(pin).top) || 0);
    secLen = Math.max(1, root.offsetHeight - pin.offsetHeight);
    worldEls.forEach(function (el) {
      el.setAttribute('width', Math.round((X1 - X0) * s)); el.setAttribute('height', Math.round((Y1 - Y0) * s));
    });
    car.el.style.width = Math.round(1000 * s) + 'px';
    [cvBack, cvFront].forEach(function (c) { c.width = Math.round(vw * dpr); c.height = Math.round(vh * dpr); c.style.width = vw + 'px'; c.style.height = vh + 'px'; });
    readScroll();
  }

  function readScroll() { pTarget = clamp((window.scrollY - secTop) / secLen, 0, 1); }

  function wx(x) { return (x - camX) * s; }
  function wy(y) { return groundY + (y - G) * s; }

  function surfaceAt(x) { /* world x → y of whatever the spray hits first */
    var ty = K.carTopAt(prof, x - carDraw);
    return ty === null ? G : ty;
  }
  function topOver(x, half) {
    var m = G;
    for (var dx = -half; dx <= half; dx += 20) { var t = K.carTopAt(prof, x + dx - carDraw); if (t !== null && t < m) m = t; }
    return m;
  }

  function onScreen(x, pad) { return x > camX - pad && x < camX + vw / s + pad; }

  function spawn(dt) {
    var r = Math.random, k;
    if (onScreen(ST.foam, 400)) for (k = 0; k < dt * 150; k++) parts.push({ t: 'foam', x: ST.foam + (r() - 0.5) * 240, y: -60, vx: (r() - 0.5) * 60, vy: 260 + r() * 260, r: 5 + r() * 9, a: 1 });
    if (onScreen(ST.wax, 400)) for (k = 0; k < dt * 160; k++) {
      var h = (r() * 3) | 0; parts.push({ t: 'wax', c: ['#ff6fa8', '#4fd0f4', '#ffd84d'][h], x: ST.wax + (h - 1) * 90 + (r() - 0.5) * 50, y: -52, vx: (r() - 0.5) * 50, vy: 240 + r() * 240, r: 4 + r() * 8, a: 1 });
    }
    if (onScreen(ST.rinse, 400)) for (k = 0; k < dt * 70; k++) {
      var jx = ST.rinse + (r() - 0.5) * 240, sy = surfaceAt(jx);
      parts.push({ t: 'drop', x: jx, y: sy - 4, vx: (r() - 0.5) * 420, vy: -160 - r() * 260, r: 1.6 + r() * 2.4, a: 0.9 });
    }
    if (onScreen(ST.dry, 400)) {
      for (k = 0; k < dt * 60; k++) parts.push({ t: 'air', x: ST.dry + 60 + r() * 120, y: hoodY + 60 + r() * 240, vx: -1300 - r() * 700, vy: (r() - 0.3) * 80, len: 70 + r() * 120, a: 0.5 });
      var lx = ST.dry - carDraw;
      if (lx > prof.min && lx < prof.max) for (k = 0; k < dt * 90; k++) {
        var px = ST.dry - 40 + r() * 80, py = surfaceAt(px) + r() * (G - 40 - surfaceAt(px)) * 0.8;
        parts.push({ t: 'drop', x: px, y: py, vx: -700 - r() * 600, vy: -120 - r() * 160, r: 1.4 + r() * 2.2, a: 0.85 });
      }
    }
    if (onScreen(ST.brush, 300) && Math.abs(ST.brush - carDraw - 500) < 560) for (k = 0; k < dt * 50; k++) {
      parts.push({ t: 'drop', x: ST.brush + (r() - 0.5) * 180, y: topBrushY + (r() - 0.2) * 240, vx: (r() - 0.5) * 700, vy: -200 - r() * 200, r: 1.4 + r() * 2, a: 0.7 });
    }
    if (camX < ENTRY - 200) for (k = 0; k < dt * 10; k++) parts.push({ t: 'dust', x: camX + r() * vw / s, y: -200 + r() * 600, vx: 20 + r() * 40, vy: (r() - 0.5) * 20, r: 1 + r() * 2.5, a: 0, life: 0 });
    if (parts.length > 1400) parts.splice(0, parts.length - 1400);
  }

  function step(dt) {
    var out = [];
    for (var i = 0; i < parts.length; i++) {
      var q = parts[i];
      if (q.t === 'dust') {
        q.life += dt; q.a = Math.min(0.5, q.life) * (q.life > 5 ? Math.max(0, 1 - (q.life - 5)) : 1);
        q.x += q.vx * dt; q.y += q.vy * dt; if (q.life < 6) out.push(q); continue;
      }
      if (q.t === 'air') { q.x += q.vx * dt; q.y += q.vy * dt; q.a -= dt * 1.6; if (q.a > 0) out.push(q); continue; }
      q.vy += 900 * dt; q.x += q.vx * dt; q.y += q.vy * dt;
      if (q.t === 'drop') { q.a -= dt * 1.3; if (q.a > 0 && q.y < G + 4) out.push(q); continue; }
      var surf = surfaceAt(q.x);
      if (q.y + q.r * 0.4 < surf) out.push(q);
    }
    parts = out;
  }

  function drawBrushColumn(ctx, cx, time, alpha) {
    var R = 105 * s, top = wy(70), bot = wy(410), x = wx(cx);
    if (x < -R * 2 || x > vw + R * 2) return;
    ctx.save(); ctx.globalAlpha = alpha;
    ctx.fillStyle = '#0d3a48'; ctx.fillRect(x - 8 * s, wy(-90), 16 * s, top - wy(-90));
    for (var i = 0; i < 22; i++) {
      var th = i / 22 * Math.PI * 2 + time * 7, c = Math.cos(th); if (c < 0) continue;
      var sx = x + Math.sin(th) * R, w = Math.max(1.5, c * 22 * s);
      ctx.fillStyle = i % 3 === 0 ? 'rgba(255,194,14,' + (0.45 + c * 0.55) + ')' : i % 3 === 1 ? 'rgba(0,175,202,' + (0.45 + c * 0.55) + ')' : 'rgba(225,244,248,' + (0.35 + c * 0.6) + ')';
      ctx.beginPath(); ctx.roundRect ? ctx.roundRect(sx - w / 2, top, w, bot - top, w / 2) : ctx.rect(sx - w / 2, top, w, bot - top); ctx.fill();
    }
    ctx.restore();
  }

  function drawTopBrush(ctx, time) {
    var x = wx(ST.brush), y = wy(topBrushY), R = 125 * s;
    if (x < -R * 2 || x > vw + R * 2) return;
    ctx.save();
    ctx.strokeStyle = '#2c4752'; ctx.lineWidth = 14 * s; ctx.beginPath(); ctx.moveTo(wx(ST.brush - 60), wy(-80)); ctx.lineTo(x, y); ctx.stroke();
    ctx.translate(x, y); ctx.rotate(time * 5);
    for (var i = 0; i < 36; i++) {
      ctx.rotate(Math.PI * 2 / 36);
      ctx.fillStyle = i % 3 === 0 ? 'rgba(255,194,14,.95)' : i % 3 === 1 ? 'rgba(0,175,202,.95)' : 'rgba(230,246,250,.95)';
      ctx.beginPath(); ctx.ellipse(R * 0.58, 0, R * 0.42, 6 * s, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#163f4c'; ctx.beginPath(); ctx.arc(0, 0, R * 0.16, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function drawHood(ctx) {
    var x = wx(ST.dry), y = wy(hoodY), w = 250 * s, h = 70 * s;
    if (x < -w * 2 || x > vw + w * 2) return;
    ctx.save();
    ctx.fillStyle = '#2c4752'; ctx.fillRect(x - 6 * s, wy(-80), 12 * s, y - wy(-80));
    ctx.fillStyle = '#1d4b5a'; ctx.strokeStyle = 'rgba(255,194,14,.7)'; ctx.lineWidth = 2 * s;
    ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x - w / 2, y - h, w, h, 22 * s) : ctx.rect(x - w / 2, y - h, w, h); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#0a2530'; ctx.fillRect(x - w * 0.36, y - 8 * s, w * 0.72, 10 * s);
    ctx.restore();
  }

  function drawJets(ctx, time) {
    if (!onScreen(ST.rinse, 300)) return;
    ctx.save(); ctx.lineCap = 'round';
    for (var n = -4; n <= 4; n++) {
      var x = ST.rinse + n * 28, sy = surfaceAt(x);
      var fl = 0.5 + 0.5 * Math.sin(time * 40 + n * 1.7);
      ctx.strokeStyle = 'rgba(214,246,252,' + (0.25 + fl * 0.3) + ')'; ctx.lineWidth = (2 + fl * 2) * s;
      ctx.beginPath(); ctx.moveTo(wx(x), wy(-58)); ctx.lineTo(wx(x + Math.sin(time * 30 + n) * 6), wy(sy)); ctx.stroke();
      ctx.fillStyle = 'rgba(214,246,252,' + (0.18 + fl * 0.15) + ')';
      ctx.beginPath(); ctx.ellipse(wx(x), wy(sy) - 4 * s, 26 * s, 9 * s, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  function drawParts(ctx) {
    for (var i = 0; i < parts.length; i++) {
      var q = parts[i], x = wx(q.x), y = wy(q.y);
      if (x < -40 || x > vw + 40) continue;
      if (q.t === 'foam') { ctx.fillStyle = 'rgba(250,253,255,.92)'; ctx.beginPath(); ctx.arc(x, y, q.r * s, 0, 6.283); ctx.fill(); }
      else if (q.t === 'wax') { ctx.fillStyle = q.c; ctx.globalAlpha = 0.9; ctx.beginPath(); ctx.arc(x, y, q.r * s, 0, 6.283); ctx.fill(); ctx.globalAlpha = 1; }
      else if (q.t === 'drop') { ctx.fillStyle = 'rgba(220,248,255,' + q.a + ')'; ctx.beginPath(); ctx.arc(x, y, q.r * s * 1.4, 0, 6.283); ctx.fill(); }
      else if (q.t === 'air') { ctx.strokeStyle = 'rgba(255,255,255,' + (q.a * 0.5) + ')'; ctx.lineWidth = 2 * s; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + q.len * s, y); ctx.stroke(); }
      else if (q.t === 'dust') { ctx.fillStyle = 'rgba(255,240,200,' + q.a + ')'; ctx.beginPath(); ctx.arc(x, y, q.r * s * 1.6, 0, 6.283); ctx.fill(); }
    }
  }

  function setStage(i) {
    if (i === stage) return;
    stage = i;
    pin.setAttribute('data-at', i);
    panels.forEach(function (el) {
      var on = +el.getAttribute('data-stage') === i;
      el.classList.toggle('is-active', on);
      if (on) el.removeAttribute('inert'); else el.setAttribute('inert', '');
    });
    railBtns.forEach(function (b) {
      var n = +b.getAttribute('data-go');
      if (n === i) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
      b.classList.toggle('is-done', n < i);
    });
  }

  function render(time) {
    var cam0 = mobile ? 0.5 : lerp(Math.max(0.5, (vw - 40 - 500 * s) / vw), 0.5, smooth(clamp(p / 0.1, 0, 1)));
    var vwU = vw / s;
    camX = carDraw + 500 - cam0 * vwU - drift;
    var tx = (X0 - camX) * s, ty = groundY - (G - Y0) * s;
    var tf = 'translate3d(' + tx.toFixed(1) + 'px,' + ty.toFixed(1) + 'px,0)';
    back.style.transform = tf; front.style.transform = tf;
    car.el.style.transform = 'translate3d(' + ((carDraw - camX) * s).toFixed(1) + 'px,' + (groundY - G * s).toFixed(1) + 'px,0)';

    /* wash state, as car-local thresholds */
    var t = function (x) { return x - carDraw; };
    car.setRegion('dirt', -200, t(ST.brush));
    car.setRegion('haze', -200, t(ST.rinse));
    car.setRegion('foam', t(ST.foam), t(ST.rinse));
    car.setRegion('wet', t(ST.rinse), t(ST.dry));
    car.setRegion('wax', t(ST.wax), t(ST.wax) + 650);
    car.setRegion('gloss', t(ST.wax), 1300);
    car.setWheel((carDraw / 70) * 57.3);
    var ex = clamp((carDraw - 8900) / 800, 0, 1);
    car.setGlint(ex > 0 && ex < 1 ? lerp(1150, -250, ex) : null);

    /* machinery follows the car's roofline */
    var tb = topOver(ST.brush, 110), want = Math.min(150, tb - 125 + 10);
    topBrushY = lerp(topBrushY, want, 0.25);
    var th = topOver(ST.dry, 130), wantH = Math.min(150, th - 26);
    hoodY = lerp(hoodY, wantH, 0.25);

    cxB.setTransform(dpr, 0, 0, dpr, 0, 0); cxB.clearRect(0, 0, vw, vh);
    cxF.setTransform(dpr, 0, 0, dpr, 0, 0); cxF.clearRect(0, 0, vw, vh);
    var sec = time / 1000;
    drawBrushColumn(cxB, ST.brush, sec, 1);
    drawJets(cxB, sec);
    drawTopBrush(cxF, sec);
    drawBrushColumn(cxF, ST.brush + 40, sec + 0.3, 0.55);
    drawHood(cxF);
    drawParts(cxF);

    var SA = mobile ? STAGE_AT_M : STAGE_AT;
    var i = 0; for (var k = 0; k < SA.length; k++) if (p >= SA[k] - 0.002) i = k;
    if (p > 0.012 && p < 0.085) i = -1; /* driving in under the sign: let the picture speak */
    setStage(i);
    if (bar) bar.style.transform = 'scaleX(' + p.toFixed(4) + ')';
    var probe = camX + (mobile ? 0.5 : 0.25) * vwU;
    var nt = probe < ENTRY - 160 || probe > EXIT + 200 ? 'day' : 'night';
    if (nt !== tone) { tone = nt; pin.setAttribute('data-tone', nt); }
  }

  function frame(now) {
    if (!running) return;
    var dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now;
    p += (pTarget - p) * (1 - Math.exp(-dt * 7));
    if (Math.abs(pTarget - p) < 0.00005) p = pTarget;
    var target = carXAt(pTarget);
    carX = carXAt(p);
    drift = lerp(drift, clamp((target - carX) * 0.12, -110, 110), 0.2);
    carDraw = carX;
    spawn(dt); step(dt);
    render(now);
    requestAnimationFrame(frame);
  }

  function start() { if (running || !visible) return; running = true; last = performance.now(); requestAnimationFrame(frame); }
  function stop() { running = false; }

  function buildCar(type, paint) {
    var old = car;
    car = new K.Car({ type: type, paint: paint, state: { dirt: 1, haze: 1 } });
    car.el.classList.add('tunnel__car');
    car.el.setAttribute('aria-hidden', 'true');
    if (old) { old.el.replaceWith(car.el); } else { front.before(car.el); }
    prof = K.carProfile(type);
    if (vw) car.el.style.width = Math.round(1000 * s) + 'px';
  }

  function live() {
    root.classList.add('tunnel--live');
    back = document.createElementNS(NS, 'svg'); back.setAttribute('class', 'tunnel__world'); back.setAttribute('aria-hidden', 'true');
    back.setAttribute('viewBox', X0 + ' ' + Y0 + ' ' + (X1 - X0) + ' ' + (Y1 - Y0)); back.innerHTML = buildBack();
    front = document.createElementNS(NS, 'svg'); front.setAttribute('class', 'tunnel__world tunnel__world--front'); front.setAttribute('aria-hidden', 'true');
    front.setAttribute('viewBox', X0 + ' ' + Y0 + ' ' + (X1 - X0) + ' ' + (Y1 - Y0)); front.innerHTML = buildFront();
    cvBack = document.createElement('canvas'); cvBack.className = 'tunnel__fx'; cvBack.setAttribute('aria-hidden', 'true');
    cvFront = document.createElement('canvas'); cvFront.className = 'tunnel__fx'; cvFront.setAttribute('aria-hidden', 'true');
    scene.append(back, cvBack, front, cvFront);
    cxB = cvBack.getContext('2d'); cxF = cvFront.getContext('2d');
    worldEls = [back, front];
    var typeIn = root.querySelector('[name="body"]:checked'), paintIn = root.querySelector('[name="paint"]:checked');
    buildCar(typeIn ? typeIn.value : 'sedan', paintIn ? paintIn.value : 'blue');

    measure();
    p = pTarget; carX = carDraw = carXAt(p);
    render(performance.now());

    window.addEventListener('scroll', readScroll, { passive: true });
    var lastW = window.innerWidth;
    window.addEventListener('resize', function () {
      /* on touch devices the URL bar changes height while scrolling: ignore height-only resizes */
      if (matchMedia('(pointer: coarse)').matches && window.innerWidth === lastW) return;
      lastW = window.innerWidth; measure(); render(performance.now());
    });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { measure(); });
    new IntersectionObserver(function (en) {
      visible = en[0].isIntersecting; if (visible) start(); else stop();
    }).observe(root);

    root.addEventListener('change', function (e) {
      if (e.target.name === 'body') { buildCar(e.target.value, car.paint); render(performance.now()); }
      if (e.target.name === 'paint') car.setPaint(e.target.value);
    });
    railBtns.forEach(function (b) {
      b.addEventListener('click', function () {
        var q = JUMP_TO[+b.getAttribute('data-go')] || 0;
        window.scrollTo({ top: secTop + q * secLen + 2, behavior: 'smooth' });
      });
    });
  }

  /* reduced motion: a still storyboard, one car per station */
  function still() {
    root.classList.add('tunnel--still');
    var states = [{ dirt: 1, haze: 1 }, { dirt: 1, haze: 1, foam: 1 }, { haze: 1, foam: 1 }, { wet: 1 }, { wet: 1, wax: 1, gloss: 1 }, { gloss: 1 }, { gloss: 1 }];
    panels.forEach(function (el) {
      var i = +el.getAttribute('data-stage'), box = document.createElement('div');
      box.className = 'tunnel__still';
      var c = new K.Car({ type: 'sedan', paint: 'blue', state: states[i] || {}, reflection: false });
      c.el.setAttribute('aria-hidden', 'true'); box.appendChild(c.el); el.prepend(box);
    });
  }

  function init() {
    if (reduced.matches) still(); else live();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
