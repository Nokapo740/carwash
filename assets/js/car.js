/* Köbik — SVG car engine.
   Three side-profile bodies (sedan, suv, minivan) drawn in one 1000-unit space,
   ground at y=420. Wash states are layered over the paint and revealed by
   "regions": vertical bands in car-local x, so foam, dirt and water travel from
   the nose to the tail as the car passes a wash arch.                          */
(function () {
  'use strict';
  var K = (window.Kobik = window.Kobik || {});
  var NS = 'http://www.w3.org/2000/svg';
  var GROUND = 420;

  K.PAINTS = {
    blue:     { name: 'Синий металлик', p1: '#7fb3e8', p2: '#2a5fa6', p3: '#163868', p4: '#0a1b36' },
    pearl:    { name: 'Белый перламутр', p1: '#ffffff', p2: '#e4ebf0', p3: '#aab8c3', p4: '#6d7d8a' },
    graphite: { name: 'Графит', p1: '#9aa5ae', p2: '#444e57', p3: '#262d33', p4: '#111519' },
    red:      { name: 'Гранатовый', p1: '#ff8a7a', p2: '#c4222c', p3: '#7d111a', p4: '#43080d' }
  };

  /* Body geometry. Paths are hand-drawn; wheels sit at cy = GROUND - r. */
  var TYPES = {
    sedan: {
      label: 'Седан',
      wheels: [{ x: 232, r: 70 }, { x: 786, r: 70 }], arch: 80, sill: 376,
      body: 'M70 374C54 371 44 360 43 344L42 304C42 290 47 281 58 276L84 266C104 263 124 261 146 257C214 220 290 172 372 154C440 140 520 138 584 148C610 152 628 160 644 170L736 230C800 238 872 248 930 260C954 266 968 280 972 302L973 326C973 352 963 368 946 374L861.7 376A80 80 0 1 0 710.3 376L307.7 376A80 80 0 1 0 156.3 376L70 374Z',
      glass: 'M210 246C248 214 302 184 380 168C440 154 520 152 576 158C598 161 614 168 626 176L716 238C560 241 400 243 210 246Z',
      pillars: ['M484 154L500 154L508 241L492 242Z', 'M300 183L314 179L320 245L304 245Z'],
      doors: 'M712 241L706 300C704 330 702 356 702 376M500 242L504 376M318 245C324 268 330 290 334 312C336 334 336 356 334 376',
      handles: [[608, 262], [412, 264]],
      mirror: 'M690 240C694 230 708 224 724 224L736 225C744 226 748 234 746 242L742 252C740 256 734 258 726 258L702 256C692 255 688 249 690 240Z',
      tail: 'M44 288C62 283 88 278 108 275L110 284C88 287 64 292 46 298Z',
      head: 'M904 268C932 272 958 282 972 294L972 303C954 295 928 287 902 280Z',
      intake: 'M934 344L973 340L972 360L938 364Z',
      diffuser: 'M44 352L98 356L98 370L54 368Z',
      crease: 'M58 284C300 272 640 270 968 296',
      sculpt: 'M330 342C460 350 600 350 696 342',
      roofHi: 'M384 160C450 144 530 142 590 152',
      hoodHi: 'M752 238C810 244 880 254 932 266',
      deckHi: 'M60 280C92 270 120 266 150 262',
      grad: [138, 242, 256, 280, 326, 376],
      belt: 244, foamTop: 300,
      extras: ''
    },
    suv: {
      label: 'Кроссовер',
      wheels: [{ x: 214, r: 78 }, { x: 792, r: 78 }], arch: 90, sill: 372,
      body: 'M62 370C48 366 40 354 40 336L40 236C40 214 44 198 54 186L80 128C86 112 100 104 120 102L572 86C596 86 612 90 626 98L730 196C800 200 880 204 940 210C962 214 974 228 976 250L978 320C978 350 968 366 950 370L876.9 372A90 90 0 1 0 707.1 372L298.9 372A90 90 0 1 0 129.1 372L62 370Z',
      glass: 'M118 190L116 144C116 128 124 120 138 119L566 105C584 105 596 109 606 117L708 204L262 204C220 201 160 196 118 190Z',
      pillars: ['M232 115L250 114L256 204L238 204Z', 'M470 108L486 107L492 204L476 204Z'],
      doors: 'M704 206L700 270C698 320 698 350 698 372M490 204L494 372M258 204C274 228 294 252 304 274C310 300 312 340 312 372',
      handles: [[606, 228], [396, 230]],
      mirror: 'M690 210C694 198 710 192 726 192L738 194C746 196 750 204 748 212L744 222C742 227 736 229 728 229L702 227C692 226 688 219 690 210Z',
      tail: 'M42 212L62 204L64 250L43 254Z',
      head: 'M912 214C940 216 964 224 976 236L976 246C956 238 934 232 910 228Z',
      intake: 'M934 300L977 296L977 318L938 322Z',
      diffuser: 'M42 344L98 348L98 366L50 364Z',
      crease: 'M54 256C300 246 640 244 974 262',
      sculpt: 'M320 318C460 326 600 326 696 318',
      roofHi: 'M130 108C300 98 480 92 578 92',
      hoodHi: 'M748 202C820 206 892 210 940 214',
      deckHi: '',
      grad: [86, 204, 218, 252, 318, 372],
      belt: 204, foamTop: 256,
      extras: 'suv'
    },
    minivan: {
      label: 'Минивэн',
      wheels: [{ x: 212, r: 66 }, { x: 800, r: 66 }], arch: 78, sill: 380,
      body: 'M62 378C48 375 40 364 40 348L40 150C40 120 52 102 78 98L612 86C648 86 672 96 690 112L838 226C886 234 930 242 956 252C972 260 978 278 978 298L978 328C978 356 968 372 950 378L873.5 380A78 78 0 1 0 726.5 380L285.5 380A78 78 0 1 0 138.5 380L62 378Z',
      glass: 'M58 214L60 132C60 118 68 110 82 109L606 98C630 98 648 106 664 118L792 216C560 216 300 215 58 214Z',
      pillars: ['M298 104L316 104L320 215L302 215Z', 'M590 99L606 99L614 216L598 216Z'],
      doors: 'M322 216L324 380M610 216L612 380M790 218C772 250 744 280 734 302C722 322 714 352 714 380M64 226L304 223',
      handles: [[690, 246], [556, 246]],
      mirror: 'M766 220C770 208 786 202 802 202L814 204C822 206 826 214 824 222L820 232C818 237 812 239 804 239L778 237C768 236 764 229 766 220Z',
      tail: 'M40 158L57 154L59 252L42 255Z',
      head: 'M916 248C942 252 964 260 976 272L976 281C958 271 938 264 914 259Z',
      intake: 'M936 344L978 340L978 360L940 364Z',
      diffuser: 'M42 352L96 356L96 372L50 370Z',
      crease: 'M50 274C300 264 640 264 974 286',
      sculpt: 'M334 340C460 348 600 348 708 340',
      roofHi: 'M92 104C300 96 520 90 626 92',
      hoodHi: 'M854 236C892 242 928 248 954 258',
      deckHi: '',
      grad: [90, 214, 232, 272, 334, 380],
      belt: 214, foamTop: 268,
      extras: ''
    }
  };
  K.CAR_TYPES = TYPES;

  /* Deterministic random so the same car always gets the same foam. */
  function rng(seed) {
    return function () {
      seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
      var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* A dusty speckle texture, painted once on a canvas. */
  function noiseURL() {
    if (K._noise) return K._noise;
    var c = document.createElement('canvas'); c.width = c.height = 220;
    var x = c.getContext('2d'), r = rng(7);
    for (var i = 0; i < 2600; i++) {
      var a = 0.05 + r() * 0.22, s = 0.6 + r() * 2.2;
      x.fillStyle = 'rgba(' + (120 + r() * 60 | 0) + ',' + (100 + r() * 40 | 0) + ',' + (70 + r() * 30 | 0) + ',' + a + ')';
      x.beginPath(); x.arc(r() * 220, r() * 220, s, 0, 6.283); x.fill();
    }
    for (var j = 0; j < 40; j++) { /* dried drip trails */
      x.strokeStyle = 'rgba(110,92,64,' + (0.08 + r() * 0.12) + ')'; x.lineWidth = 1 + r() * 2;
      var sx = r() * 220, sy = r() * 220; x.beginPath(); x.moveTo(sx, sy);
      x.bezierCurveTo(sx + r() * 6 - 3, sy + 10, sx + r() * 6 - 3, sy + 20, sx + r() * 4 - 2, sy + 18 + r() * 24); x.stroke();
    }
    K._noise = c.toDataURL('image/png');
    return K._noise;
  }

  /* Sample the outline of a body path: points with outward normals. */
  var measure;
  function outline(d, step) {
    if (!measure) {
      measure = document.createElementNS(NS, 'svg');
      measure.setAttribute('width', '0'); measure.setAttribute('height', '0');
      measure.setAttribute('aria-hidden', 'true');
      measure.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
      document.body.appendChild(measure);
    }
    var p = document.createElementNS(NS, 'path'); p.setAttribute('d', d); measure.appendChild(p);
    var L = p.getTotalLength(), pts = [];
    for (var s = 0; s < L; s += step) {
      var a = p.getPointAtLength(s), b = p.getPointAtLength(Math.min(L, s + 2));
      var tx = b.x - a.x, ty = b.y - a.y, n = Math.hypot(tx, ty) || 1;
      pts.push({ x: a.x, y: a.y, nx: ty / n, ny: -tx / n });
    }
    measure.removeChild(p);
    return pts;
  }

  var ctx2d;
  function inside(d) {
    if (!ctx2d) ctx2d = document.createElement('canvas').getContext('2d');
    var path = new Path2D(d);
    return function (x, y) { return ctx2d.isPointInPath(path, x, y); };
  }

  function f(n) { return Math.round(n * 10) / 10; }

  /* Foam texture: packed bubbles on a white blanket, painted once. */
  function foamURL() {
    if (K._foam) return K._foam;
    var S = 180, c = document.createElement('canvas'); c.width = c.height = S;
    var x = c.getContext('2d'), r = rng(11);
    x.fillStyle = 'rgba(250,253,255,.97)'; x.fillRect(0, 0, S, S);
    for (var i = 0; i < 520; i++) {
      var bx = r() * S, by = r() * S, br = 1.5 + Math.pow(r(), 2.4) * 11;
      for (var dx = -S; dx <= S; dx += S) for (var dy = -S; dy <= S; dy += S) {
        var cx = bx + dx, cy = by + dy;
        if (cx < -br || cy < -br || cx > S + br || cy > S + br) continue;
        x.beginPath(); x.arc(cx, cy, br, 0, 6.283);
        x.fillStyle = 'rgba(214,232,240,' + (0.18 + r() * 0.3) + ')'; x.fill();
        x.lineWidth = 0.8; x.strokeStyle = 'rgba(160,190,204,.45)'; x.stroke();
        x.beginPath(); x.arc(cx - br * 0.35, cy - br * 0.4, br * 0.28, 0, 6.283);
        x.fillStyle = 'rgba(255,255,255,.9)'; x.fill();
      }
    }
    K._foam = c.toDataURL('image/png');
    return K._foam;
  }

  /* Foam edge: lumpy piles on top surfaces and sagging drips under the sills. */
  function foamMarkup(T, uid, seed, palette) {
    var r = rng(seed), out = [], pts = outline(T.body, 5);
    var fill = 'url(#' + uid + '-foam)';
    function col(x) { return palette ? palette[Math.floor((x + 40) / 120) % palette.length] : fill; }
    pts.forEach(function (p) {
      if (p.y > T.sill - 14) return;
      var flat = Math.max(0, -p.ny), side = p.y > T.foamTop;
      if (side && r() < 0.5) return;
      var n = flat > 0.55 ? 2 : 1;
      for (var i = 0; i < n; i++) {
        var rad = side ? 4 + r() * 6 : (palette ? 5 : 7) + r() * (flat > 0.55 ? (palette ? 9 : 15) : 7);
        var off = rad * (0.05 + r() * 0.45) + i * rad * 0.65;
        out.push('<circle cx="' + f(p.x + p.nx * off + (r() - 0.5) * 5) + '" cy="' + f(p.y + p.ny * off + (r() - 0.5) * 3) + '" r="' + f(rad) + '" fill="' + col(p.x) + '"/>');
      }
    });
    if (palette) return out.join('');
    for (var x = 60; x < 960; x += 16 + r() * 22) { /* drips along the bottom edge */
      var inArch = T.wheels.some(function (w) { return Math.abs(x - w.x) < T.arch + 4; });
      if (inArch) continue;
      var len = 3 + Math.pow(r(), 2) * 12, w2 = 4 + r() * 4;
      out.push('<ellipse cx="' + f(x) + '" cy="' + f(T.sill - 6 + len / 2) + '" rx="' + f(w2) + '" ry="' + f(len / 2 + 4) + '" fill="' + col(x) + '"/>');
    }
    T.wheels.forEach(function (w) { /* foam hanging from the wheel arch lips */
      var cy = GROUND - w.r;
      for (var a = 1.12; a < 1.88; a += 0.06 + r() * 0.05) {
        var R = T.arch - 2, px = w.x + Math.cos(a * Math.PI) * R, py = cy + Math.sin(a * Math.PI) * R;
        out.push('<circle cx="' + f(px) + '" cy="' + f(py + 3) + '" r="' + f(3 + r() * 4) + '" fill="' + col(px) + '"/>');
      }
    });
    return out.join('');
  }

  function dropsMarkup(T, uid, seed) {
    var r = rng(seed), out = [], inBody = inside(T.body);
    for (var k = 0, tries = 0; k < 150 && tries < 5000; tries++) {
      var x = 40 + r() * 930, y = 90 + r() * 300;
      if (!inBody(x, y)) continue;
      var s = 0.6 + r() * 1.1;
      out.push('<use href="#' + uid + '-drop" transform="translate(' + f(x) + ' ' + f(y) + ') scale(' + f(s) + ')"/>');
      k++;
    }
    for (var j = 0; j < 26; j++) { /* sheeting streaks */
      var sx = 60 + r() * 880, sy = T.belt + r() * 30, len = 30 + r() * 70;
      out.push('<path d="M' + f(sx) + ' ' + f(sy) + 'c' + f(r() * 4 - 2) + ' ' + f(len * 0.3) + ' ' + f(r() * 6 - 3) + ' ' + f(len * 0.7) + ' ' + f(r() * 4 - 2) + ' ' + f(len) + '" stroke="rgba(255,255,255,.22)" stroke-width="' + f(1 + r() * 1.6) + '" fill="none" stroke-linecap="round"/>');
    }
    return out.join('');
  }

  function mudMarkup(T, seed) {
    var r = rng(seed), out = [];
    for (var i = 0; i < 70; i++) { /* rocker spray */
      var x = 60 + r() * 900, y = T.sill - 4 - Math.pow(r(), 2) * 70;
      out.push('<circle cx="' + f(x) + '" cy="' + f(y) + '" r="' + f(1.5 + r() * 5) + '"/>');
    }
    T.wheels.forEach(function (w) { /* splatter thrown off the tyres */
      var cy = GROUND - w.r;
      for (var j = 0; j < 46; j++) {
        var a = Math.PI * (1.05 + r() * 0.9), d = T.arch + 2 + Math.pow(r(), 1.6) * 60;
        out.push('<ellipse cx="' + f(w.x + Math.cos(a) * d) + '" cy="' + f(cy + Math.sin(a) * d) + '" rx="' + f(1.4 + r() * 4) + '" ry="' + f(1.2 + r() * 3) + '"/>');
      }
    });
    return out.join('');
  }

  function wheelMarkup(w, uid, i) {
    var cy = GROUND - w.r, r = w.r, rim = r * 0.7, spokes = [];
    for (var s = 0; s < 5; s++) {
      var a = s * 72;
      spokes.push('<path transform="rotate(' + a + ')" d="M-5 ' + f(-rim * 0.2) + 'L-8 ' + f(-rim * 0.93) + 'L-1.5 ' + f(-rim * 0.95) + 'L-1 ' + f(-rim * 0.2) + 'ZM5 ' + f(-rim * 0.2) + 'L8 ' + f(-rim * 0.93) + 'L1.5 ' + f(-rim * 0.95) + 'L1 ' + f(-rim * 0.2) + 'Z" fill="url(#' + uid + '-alloy)"/>');
    }
    var holes = [];
    for (var h = 0; h < 10; h++) holes.push('<circle cx="' + f(Math.cos(h * 0.628) * rim * 0.62) + '" cy="' + f(Math.sin(h * 0.628) * rim * 0.62) + '" r="1.6" fill="#4a5258"/>');
    return '<g class="wheel" transform="translate(' + w.x + ' ' + cy + ')">' +
      '<circle r="' + r + '" fill="#14181b"/>' +
      '<circle r="' + f(r - 4) + '" fill="none" stroke="url(#' + uid + '-tyre)" stroke-width="7"/>' +
      '<circle r="' + f(rim + 3) + '" fill="#0d1013"/>' +
      '<circle r="' + f(rim * 0.78) + '" fill="url(#' + uid + '-disc)"/>' + holes.join('') +
      '<path d="M' + f(-rim * 0.86) + ' ' + f(-rim * 0.2) + 'A' + f(rim * 0.88) + ' ' + f(rim * 0.88) + ' 0 0 1 ' + f(-rim * 0.38) + ' ' + f(-rim * 0.8) + 'L' + f(-rim * 0.28) + ' ' + f(-rim * 0.56) + 'A' + f(rim * 0.62) + ' ' + f(rim * 0.62) + ' 0 0 0 ' + f(-rim * 0.6) + ' ' + f(-rim * 0.14) + 'Z" fill="#ffc20e" stroke="#b58300" stroke-width="1"/>' +
      '<g class="rim" data-wheel="' + i + '">' +
        '<circle r="' + f(rim) + '" fill="none" stroke="url(#' + uid + '-alloy)" stroke-width="4.5"/>' +
        spokes.join('') +
        '<circle r="' + f(rim * 0.22) + '" fill="url(#' + uid + '-alloy)"/>' +
        '<circle r="' + f(rim * 0.11) + '" fill="#1a2026"/>' +
      '</g>' +
      '<circle r="' + f(rim) + '" fill="url(#' + uid + '-rimshade)"/>' +
      '</g>';
  }

  function extrasMarkup(T, uid) {
    if (T.extras !== 'suv') return '';
    var out = '<g fill="none" stroke="#20262b" stroke-width="12">';
    T.wheels.forEach(function (w) {
      var cy = GROUND - w.r, R = T.arch + 6, dy = T.sill - cy, dx = Math.sqrt(R * R - dy * dy);
      out += '<path d="M' + f(w.x - dx) + ' ' + T.sill + 'A' + R + ' ' + R + ' 0 1 1 ' + f(w.x + dx) + ' ' + T.sill + '"/>';
    });
    out += '</g>';
    out += '<rect y="' + (T.sill - 30) + '" width="1000" height="40" fill="#1f2529"/>' +
      '<path d="M932 350L978 344L978 366L942 370Z" fill="#c9d2d8"/><path d="M40 348L92 352L92 368L46 366Z" fill="#c9d2d8"/>';
    return out;
  }

  function railsMarkup(T) {
    if (T.extras !== 'suv') return '';
    return '<path d="M160 96L540 82" stroke="#1c2226" stroke-width="8" stroke-linecap="round"/>' +
      '<path d="M162 93L538 79" stroke="#cfd8de" stroke-width="2" stroke-linecap="round" opacity=".7"/>' +
      '<path d="M180 101v-10M516 91v-10" stroke="#1c2226" stroke-width="7"/>';
  }

  var count = 0;
  var WAX = ['#ff6fa8', '#4fd0f4', '#ffd84d'];
  /* Polish foam runs down the sides in coloured streams. */
  function waxStreams(T, seed) {
    var r = rng(seed), s = '', top = 60;
    for (var x = 44; x < 975; x += 10 + r() * 16) {
      var w = 7 + r() * 13, end = T.belt + (T.sill - T.belt) * (0.35 + r() * 0.75), c = WAX[Math.floor((x + 30) / 150) % 3];
      var wob = (r() - 0.5) * 8;
      s += '<path d="M' + f(x) + ' ' + top + 'L' + f(x + w) + ' ' + top + 'C' + f(x + w + wob) + ' ' + f(end * 0.6) + ' ' + f(x + w - wob) + ' ' + f(end - w) + ' ' + f(x + w * 0.5) + ' ' + f(end) +
        'C' + f(x - wob) + ' ' + f(end - w) + ' ' + f(x + wob) + ' ' + f(end * 0.6) + ' ' + f(x) + ' ' + top + 'Z" fill="' + c + '" opacity="' + f(0.55 + r() * 0.35) + '"/>';
    }
    return s;
  }

  function Car(opts) {
    opts = opts || {};
    this.uid = 'car' + (++count);
    this.type = opts.type || 'sedan';
    this.paint = opts.paint || 'blue';
    this.reflection = opts.reflection !== false;
    this.el = document.createElementNS(NS, 'svg');
    this.el.setAttribute('viewBox', '0 0 1000 ' + (this.reflection ? 640 : 440));
    this.el.setAttribute('class', 'car');
    this.el.setAttribute('role', 'img');
    this.render();
    if (opts.state) this.setState(opts.state);
  }

  function carName(T, P) { var t = K.t || String; return t(T.label) + ', ' + t(P.name).toLowerCase(); }

  Car.prototype.render = function () {
    var T = TYPES[this.type], u = this.uid, P = K.PAINTS[this.paint], g = T.grad;
    var y0 = g[0], y1 = g[5], span = y1 - y0;
    function st(y) { return f((y - y0) / span * 100) + '%'; }
    this.el.setAttribute('aria-label', carName(T, P));
    this.el.style.setProperty('--p1', P.p1); this.el.style.setProperty('--p2', P.p2);
    this.el.style.setProperty('--p3', P.p3); this.el.style.setProperty('--p4', P.p4);

    var defs =
      '<linearGradient id="' + u + '-paint" gradientUnits="userSpaceOnUse" x1="0" y1="' + y0 + '" x2="0" y2="' + y1 + '">' +
        '<stop offset="0" style="stop-color:var(--p1)"/>' +
        '<stop offset="' + st(g[1]) + '" style="stop-color:var(--p2)"/>' +
        '<stop offset="' + st(g[2]) + '" style="stop-color:var(--p1)"/>' +
        '<stop offset="' + st(g[3] - 2) + '" style="stop-color:var(--p1)"/>' +
        '<stop offset="' + st(g[3] + 1) + '" style="stop-color:var(--p3)"/>' +
        '<stop offset="' + st((g[3] + g[4]) / 2) + '" style="stop-color:var(--p2)"/>' +
        '<stop offset="' + st(g[4] - 3) + '" style="stop-color:var(--p2)"/>' +
        '<stop offset="' + st(g[4]) + '" style="stop-color:var(--p1)"/>' +
        '<stop offset="' + st(g[4] + 3) + '" style="stop-color:var(--p3)"/>' +
        '<stop offset="1" style="stop-color:var(--p4)"/>' +
      '</linearGradient>' +
      '<linearGradient id="' + u + '-side" x1="0" y1="0" x2="1" y2="0">' +
        '<stop offset="0" stop-color="#000" stop-opacity=".28"/><stop offset=".18" stop-color="#000" stop-opacity="0"/>' +
        '<stop offset=".7" stop-color="#fff" stop-opacity="0"/><stop offset=".92" stop-color="#fff" stop-opacity=".16"/>' +
        '<stop offset="1" stop-color="#000" stop-opacity=".2"/>' +
      '</linearGradient>' +
      '<linearGradient id="' + u + '-glass" x1="0" y1="0" x2="0" y2="1">' +
        '<stop offset="0" stop-color="#3b5866"/><stop offset=".55" stop-color="#0f2129"/><stop offset="1" stop-color="#08141a"/>' +
      '</linearGradient>' +
      '<linearGradient id="' + u + '-sky" x1="0" y1="0" x2="1" y2="1">' +
        '<stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#cfefff" stop-opacity=".38"/><stop offset="1" stop-color="#fff" stop-opacity="0"/>' +
      '</linearGradient>' +
      '<linearGradient id="' + u + '-alloy" x1="0" y1="-1" x2="0" y2="1" gradientUnits="objectBoundingBox">' +
        '<stop offset="0" stop-color="#f4f7f9"/><stop offset=".45" stop-color="#b9c3ca"/><stop offset=".55" stop-color="#7f8a93"/><stop offset="1" stop-color="#d4dbe0"/>' +
      '</linearGradient>' +
      '<radialGradient id="' + u + '-tyre"><stop offset=".78" stop-color="#262c31"/><stop offset=".9" stop-color="#363e44"/><stop offset="1" stop-color="#1a1f23"/></radialGradient>' +
      '<radialGradient id="' + u + '-disc"><stop offset=".3" stop-color="#5b646b"/><stop offset=".9" stop-color="#8f99a1"/><stop offset="1" stop-color="#3e464c"/></radialGradient>' +
      '<radialGradient id="' + u + '-rimshade" cx=".62" cy=".7" r=".7"><stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".35"/></radialGradient>' +
      '<radialGradient id="' + u + '-foam" cx=".38" cy=".32" r=".7"><stop offset="0" stop-color="#fff"/><stop offset=".7" stop-color="#f3f9fb"/><stop offset="1" stop-color="#cfe2ea"/></radialGradient>' +
      '<radialGradient id="' + u + '-shadow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#000" stop-opacity=".62"/><stop offset=".6" stop-color="#000" stop-opacity=".25"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>' +
      '<linearGradient id="' + u + '-glintg" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".7"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>' +
      '<linearGradient id="' + u + '-dustfade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset=".6" stop-color="#fff" stop-opacity=".8"/><stop offset="1" stop-color="#fff"/></linearGradient>' +
      '<mask id="' + u + '-dustmask" maskUnits="userSpaceOnUse" x="0" y="0" width="1000" height="440"><rect width="1000" height="440" fill="url(#' + u + '-dustfade)"/></mask>' +
      '<linearGradient id="' + u + '-refl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset=".35" stop-color="#fff" stop-opacity=".35"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>' +
      '<mask id="' + u + '-reflmask" maskUnits="userSpaceOnUse" x="0" y="420" width="1000" height="220"><rect y="420" width="1000" height="220" fill="url(#' + u + '-refl)"/></mask>' +
      '<pattern id="' + u + '-foamtex" patternUnits="userSpaceOnUse" width="180" height="180"><image href="' + foamURL() + '" width="180" height="180"/></pattern>' +
      '<linearGradient id="' + u + '-foamshade" x1="0" y1="0" x2="0" y2="1"><stop offset=".3" stop-color="#9fc0cf" stop-opacity="0"/><stop offset="1" stop-color="#7fa6b8" stop-opacity=".45"/></linearGradient>' +
      '<linearGradient id="' + u + '-mud" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5e4a33" stop-opacity="0"/><stop offset="1" stop-color="#5e4a33" stop-opacity=".75"/></linearGradient>' +
      '<clipPath id="' + u + '-glassclip"><path d="' + T.glass + '"/></clipPath>' +
      '<pattern id="' + u + '-noise" patternUnits="userSpaceOnUse" width="220" height="220"><image href="' + noiseURL() + '" width="220" height="220"/></pattern>' +
      '<filter id="' + u + '-soft" x="-20%" y="-200%" width="140%" height="500%"><feGaussianBlur stdDeviation="3"/></filter>' +
      '<filter id="' + u + '-glow" x="-50%" y="-200%" width="200%" height="500%"><feGaussianBlur stdDeviation="5"/></filter>' +
      '<clipPath id="' + u + '-body"><path d="' + T.body + '"/></clipPath>' +
      '<clipPath id="' + u + '-well"><rect width="1000" height="' + T.sill + '"/></clipPath>' +
      '<g id="' + u + '-drop"><ellipse cx="0" cy="1.4" rx="3.2" ry="3.6" fill="rgba(0,0,0,.28)"/><ellipse rx="3" ry="3.4" fill="rgba(255,255,255,.26)"/><circle cx="-1" cy="-1.3" r="1.1" fill="#fff"/></g>';

    ['dirt', 'haze', 'foam', 'wet', 'wax', 'gloss'].forEach(function (n) {
      defs += '<clipPath id="' + u + '-r-' + n + '"><rect class="rg-' + n + '" x="0" y="-60" width="0" height="560"/></clipPath>';
    });

    var wheels = T.wheels.map(function (w, i) { return wheelMarkup(w, u, i); }).join('');
    var wells = T.wheels.map(function (w) { return '<circle cx="' + w.x + '" cy="' + (GROUND - w.r) + '" r="' + (T.arch - 1) + '" fill="#06090b"/>'; }).join('');
    var handles = T.handles.map(function (h) {
      return '<rect x="' + h[0] + '" y="' + h[1] + '" width="44" height="9" rx="4.5" fill="url(#' + u + '-alloy)" opacity=".85"/>' +
        '<rect x="' + (h[0] + 2) + '" y="' + (h[1] + 9) + '" width="40" height="2" rx="1" fill="#000" opacity=".25"/>';
    }).join('');
    var wheelDirt = T.wheels.map(function (w) {
      return '<circle cx="' + w.x + '" cy="' + (GROUND - w.r) + '" r="' + (w.r * 0.74) + '" fill="#7a6447" opacity=".55"/>' +
        '<circle cx="' + w.x + '" cy="' + (GROUND - w.r) + '" r="' + (w.r - 3) + '" fill="none" stroke="#8b7656" stroke-width="7" opacity=".5"/>';
    }).join('');
    var seed = this.type.length * 97 + 13;

    var car =
      '<g id="' + u + '-car">' +
        '<g clip-path="url(#' + u + '-well)">' + wells + '</g>' +
        wheels +
        '<g clip-path="url(#' + u + '-r-dirt)">' + wheelDirt + '</g>' +
        railsMarkup(T) +
        '<path d="' + T.body + '" fill="url(#' + u + '-paint)"/>' +
        '<g clip-path="url(#' + u + '-body)">' +
          '<rect width="1000" height="440" fill="url(#' + u + '-side)"/>' +
          extrasMarkup(T, u) +
          '<path d="' + T.glass + '" fill="url(#' + u + '-glass)"/>' +
          T.pillars.map(function (p) { return '<path d="' + p + '" fill="#0a161b"/>'; }).join('') +
          '<path d="' + T.glass + '" fill="url(#' + u + '-sky)"/>' +
          '<g clip-path="url(#' + u + '-glassclip)"><path d="M' + (T.belt * 1.6) + ' 0L' + (T.belt * 1.6 + 90) + ' 0L' + (T.belt * 1.6 - 40) + ' 300L' + (T.belt * 1.6 - 120) + ' 300Z" fill="#fff" opacity=".1"/>' +
          '<path d="M' + (T.belt * 1.6 + 120) + ' 0L' + (T.belt * 1.6 + 150) + ' 0L' + (T.belt * 1.6 + 20) + ' 300L' + (T.belt * 1.6 - 10) + ' 300Z" fill="#fff" opacity=".08"/></g>' +
          '<path d="' + T.glass + '" fill="none" stroke="#e2eaee" stroke-opacity=".8" stroke-width="7"/>' +
          '<path d="' + T.glass + '" fill="none" stroke="#0b1318" stroke-width="3.5"/>' +
          '<rect x="120" y="' + (T.belt + 14) + '" width="760" height="14" rx="7" fill="#fff" opacity=".13" filter="url(#' + u + '-soft)"/>' +
          '<ellipse cx="' + (T.wheels[0].x + 40) + '" cy="' + (T.belt + 50) + '" rx="70" ry="22" fill="#fff" opacity=".1" filter="url(#' + u + '-soft)"/>' +
          '<path d="' + T.crease + '" fill="none" stroke="#000" stroke-opacity=".22" stroke-width="5" transform="translate(0 4)" filter="url(#' + u + '-soft)"/>' +
          '<path d="' + T.crease + '" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="1.6"/>' +
          '<path d="' + T.sculpt + '" fill="none" stroke="#fff" stroke-opacity=".18" stroke-width="2"/>' +
          '<path d="' + T.doors + '" fill="none" stroke="#000" stroke-opacity=".38" stroke-width="1.6"/>' +
          handles +
          '<path d="' + T.intake + '" fill="#0d1215"/><path d="' + T.diffuser + '" fill="#0d1215"/>' +
          '<rect y="' + (T.sill - 14) + '" width="1000" height="20" fill="#000" opacity=".28"/>' +
          '<path d="' + T.roofHi + '" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".5" filter="url(#' + u + '-soft)"/>' +
          '<path d="' + T.hoodHi + '" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".45" filter="url(#' + u + '-soft)"/>' +
          (T.deckHi ? '<path d="' + T.deckHi + '" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".4" filter="url(#' + u + '-soft)"/>' : '') +
          '<g clip-path="url(#' + u + '-r-gloss)">' +
            '<path d="' + T.roofHi + '" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".9"/>' +
            '<path d="' + T.hoodHi + '" fill="none" stroke="#fff" stroke-width="2.5" stroke-linecap="round" opacity=".85"/>' +
            '<path d="' + T.crease + '" fill="none" stroke="#fff" stroke-width="2.4" opacity=".7"/>' +
          '</g>' +
        '</g>' +
        '<path d="' + T.tail + '" fill="#ff2b3a" filter="url(#' + u + '-glow)" opacity=".8"/>' +
        '<path d="' + T.tail + '" fill="#ff4b55"/>' +
        '<path class="headlight" d="' + T.head + '" fill="#bff3ff" filter="url(#' + u + '-glow)" opacity=".9"/>' +
        '<path d="' + T.head + '" fill="#f4fdff"/>' +
        '<path d="' + T.mirror + '" fill="url(#' + u + '-paint)" stroke="#000" stroke-opacity=".25"/>' +
        /* dirt */
        '<g clip-path="url(#' + u + '-body)"><g clip-path="url(#' + u + '-r-dirt)">' +
          '<g mask="url(#' + u + '-dustmask)"><rect width="1000" height="440" fill="#9b8664" opacity=".34"/>' +
          '<rect width="1000" height="440" fill="url(#' + u + '-noise)"/></g>' +
          '<rect y="' + (T.sill - 70) + '" width="1000" height="80" fill="url(#' + u + '-mud)"/>' +
          '<g fill="#5e4a33" opacity=".7">' + mudMarkup(T, seed) + '</g>' +
        '</g>' +
        '<g clip-path="url(#' + u + '-r-haze)"><rect width="1000" height="440" fill="#a69272" opacity=".14"/></g></g>' +
        /* water */
        '<g clip-path="url(#' + u + '-body)"><g clip-path="url(#' + u + '-r-wet)">' +
          '<rect width="1000" height="440" fill="#03141c" opacity=".14"/>' + dropsMarkup(T, u, seed + 5) +
        '</g></g>' +
        /* coloured polish foam */
        '<g clip-path="url(#' + u + '-r-wax)">' +
          '<g clip-path="url(#' + u + '-body)">' + waxStreams(T, seed + 21) + '</g>' +
          '<g opacity=".95">' + foamMarkup(T, u, seed + 9, WAX) + '</g>' +
        '</g>' +
        /* white active foam */
        '<g clip-path="url(#' + u + '-r-foam)">' +
          '<g clip-path="url(#' + u + '-body)"><rect width="1000" height="440" fill="url(#' + u + '-foamtex)" opacity=".95"/><rect width="1000" height="440" fill="url(#' + u + '-foamshade)"/></g>' +
          foamMarkup(T, u, seed + 3, null) +
        '</g>' +
        /* glint */
        '<g clip-path="url(#' + u + '-body)"><rect class="glint" x="-60" y="60" width="120" height="400" fill="url(#' + u + '-glintg)" transform="translate(-400 0) skewX(-22)"/></g>' +
      '</g>';

    var minX = T.wheels[0].x - 230, maxX = T.wheels[1].x + 230;
    var shadow = '<ellipse cx="' + ((minX + maxX) / 2) + '" cy="' + (GROUND - 2) + '" rx="' + ((maxX - minX) / 2) + '" ry="20" fill="url(#' + u + '-shadow)"/>' +
      T.wheels.map(function (w) { return '<ellipse cx="' + w.x + '" cy="' + (GROUND - 1) + '" rx="' + (w.r * 0.95) + '" ry="7" fill="#000" opacity=".55"/>'; }).join('');
    var refl = this.reflection ? '<g mask="url(#' + u + '-reflmask)" opacity=".32"><use href="#' + u + '-car" transform="translate(0 ' + (GROUND * 2) + ') scale(1 -1)"/></g>' : '';

    this.el.innerHTML = '<defs>' + defs + '</defs>' + refl + '<g class="car-shadow">' + shadow + '</g>' + car;
    this.rims = this.el.querySelectorAll('.rim');
    this.glint = this.el.querySelector('.glint');
    this.regions = {};
    var self = this;
    ['dirt', 'haze', 'foam', 'wet', 'wax', 'gloss'].forEach(function (n) { self.regions[n] = self.el.querySelector('.rg-' + n); });
    if (this._state) this.setState(this._state);
  };

  /* Show a wash layer between car-local x=a and x=b (front of the car is x≈970). */
  Car.prototype.setRegion = function (name, a, b) {
    var r = this.regions[name]; if (!r) return;
    if (b < a) b = a;
    r.setAttribute('x', f(a)); r.setAttribute('width', f(b - a));
  };

  /* Static states: {dirt:true, foam:true, wet:true, wax:true, gloss:true} */
  Car.prototype.setState = function (s) {
    this._state = s;
    var all = [-200, 1300], none = [0, 0], self = this;
    ['dirt', 'haze', 'foam', 'wet', 'wax', 'gloss'].forEach(function (n) {
      var v = s[n] ? all : none; self.setRegion(n, v[0], v[1]);
    });
  };

  Car.prototype.setWheel = function (angleDeg) {
    for (var i = 0; i < this.rims.length; i++) this.rims[i].setAttribute('transform', 'rotate(' + f(angleDeg) + ')');
  };

  /* Glint sweeps along the body; x in car-local units, null hides it. */
  Car.prototype.setGlint = function (x) {
    this.glint.setAttribute('transform', 'translate(' + f(x == null ? -400 : x) + ' 0) skewX(-22)');
  };

  Car.prototype.setType = function (type) { if (TYPES[type] && type !== this.type) { this.type = type; this.render(); } };
  Car.prototype.setPaint = function (paint) {
    if (!K.PAINTS[paint]) return; this.paint = paint; var P = K.PAINTS[paint];
    ['p1', 'p2', 'p3', 'p4'].forEach(function (k) { this.el.style.setProperty('--' + k, P[k]); }, this);
    this.el.setAttribute('aria-label', carName(TYPES[this.type], P));
  };

  /* Top contour of a body: y of the highest point every 10 units of x (0..1000). */
  var profiles = {};
  K.carProfile = function (type) {
    if (profiles[type]) return profiles[type];
    var T = TYPES[type], top = [], pts = outline(T.body, 4), i;
    for (i = 0; i <= 100; i++) top[i] = null;
    pts.forEach(function (p) {
      var k = Math.round(p.x / 10); if (k < 0 || k > 100) return;
      if (top[k] === null || p.y < top[k]) top[k] = p.y;
    });
    var minX = 0, maxX = 100;
    while (top[minX] === null) minX++;
    while (top[maxX] === null) maxX--;
    profiles[type] = { top: top, min: minX * 10, max: maxX * 10, sill: T.sill };
    return profiles[type];
  };
  K.carTopAt = function (prof, lx) {
    if (lx < prof.min || lx > prof.max) return null;
    var k = lx / 10, a = Math.floor(k), b = Math.min(100, a + 1), fr = k - a;
    var ya = prof.top[a], yb = prof.top[b];
    if (ya === null) return yb; if (yb === null) return ya;
    return ya + (yb - ya) * fr;
  };

  K.Car = Car;
  K.GROUND = GROUND;
})();
