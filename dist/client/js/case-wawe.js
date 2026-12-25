// Wawe Home: a house you can run from the wall or from the app, the switch in three parts, its five boards, and the door sensor.
(() => {
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), TAU = Math.PI * 2;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];

  /* ---------- the house ---------- */
  const hero = $('[data-house]');
  if (hero) {
    const cv = $('canvas', hero), c = cv.getContext('2d'), phone = $('.wawe-phone', hero), say = $('.house-say', hero), doorBtn = $('[data-door]', hero), netBtn = $('[data-net]', hero);
    const NAMES = ['Hallway', 'Bedroom Light', 'Kitchen', 'Backyard', 'Living room', 'Dining room'], KIND = ['hall', 'bed', 'kitchen', 'yard', 'living', 'dining'];
    // room rectangles in house units: x, y, width, height. y grows downwards, the ground is at 0
    const WIDE = { w: 820, top: -318, rooms: [[500, -130, 100, 130], [340, -260, 260, 130], [340, -130, 160, 130], [0, -130, 176, 130], [600, -130, 214, 130], [180, -130, 160, 130]], roof: [[326, -260], [470, -314], [614, -260]], flat: [[180, 340], [600, 814]], door: 180 };
    const TALL = { w: 410, top: -372, rooms: [[104, -106, 100, 106], [104, -318, 302, 106], [104, -212, 150, 106], [0, -106, 100, 106], [204, -106, 202, 106], [254, -212, 152, 106]], roof: [[92, -318], [255, -370], [418, -318]], flat: [], door: 104 };
    const on = [0, 0, 0, 0, 0, 0], app = [0, 0, 0, 0, 0, 0], late = [0, 0, 0, 0, 0, 0], lv = [0, 0, 0, 0, 0, 0], press = [0, 0, 0, 0, 0, 0];
    let net = true, open = 0, swing = 0, L = WIDE, W = 0, H = 0, S = 1, X = 0, Y = 0, dpr = 1, pics = [], waves = [], hover = -1, pick = -1, last = 0, raf = 0, seen = true, back;

    /* two tones for everything: moonlight, and lamp light */
    const mixc = (a, b, t) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join()})`;
    const DARK = [[13, 15, 19], [46, 51, 61]], LIT = [[88, 48, 22], [255, 226, 172]];
    const K = lit => t => lit ? mixc(LIT[0], LIT[1], t) : mixc(DARK[0], DARK[1], t);
    const box = (g, x, y, w, h, f, r = 0) => { g.fillStyle = f; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill() };
    const poly = (g, f, ...p) => { g.fillStyle = f; g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.fill() };
    const lamps = { // where the light hangs, as a share of the room
      hall: [.5, .13], bed: [.5, .13], kitchen: [.56, .3], yard: [.9, .22], living: [.42, .26], dining: [.5, .32] };
    const plate = { hall: [.2, .5], bed: [.93, .52], kitchen: [.93, .5], yard: [0, 0], living: [.07, .5], dining: [.93, .6] };
    const draw = {
      hall(g, w, h, k, lit) {
        const n = 6, sw = w * .6 / n, sh = h * .62 / n; for (let i = 0; i < n; i++) box(g, w - (n - i) * sw, h - (i + 1) * sh, (n - i) * sw, sh + .5, k(.42 - i * .02)); g.strokeStyle = k(.2); g.lineWidth = 2; g.beginPath(); g.moveTo(w - n * sw + 4, h - sh - 24); g.lineTo(w, h - n * sh - 26); g.stroke();
        for (let i = 0; i < n; i += 1) { g.lineWidth = 1; g.beginPath(); g.moveTo(w - (n - i) * sw + 5, h - (i + 1) * sh); g.lineTo(w - (n - i) * sw + 5, h - (i + 1) * sh - 23); g.stroke() }
        box(g, w * .13, h * .24, w * .26, 3, k(.25)); box(g, w * .27, h * .26, 9, 34, k(.22), 3); box(g, w * .36, h * .26, 7, 26, k(.4), 3);
      },
      bed(g, w, h, k, lit) {
        const m = w / 2; win(g, m - 118 > 8 ? m - 118 : 10, h * .22, 40, 44, k, lit);
        box(g, m - 62, h - 50, 7, 50, k(.2), 2); box(g, m - 56, h - 24, 116, 15, k(.95), 5); box(g, m - 56, h - 13, 116, 9, k(.3)); box(g, m - 52, h - 33, 27, 12, k(1), 5); box(g, m - 18, h - 28, 78, 17, k(.52), 5); box(g, m - 54, h - 5, 5, 5, k(.15)); box(g, m + 52, h - 5, 5, 5, k(.15));
        box(g, m - 88, h - 24, 21, 24, k(.33), 2); box(g, m - 86, h - 14, 17, 1.4, k(.15)); box(g, m - 82, h - 31, 8, 7, k(.6), 2);
        box(g, w - 62 > m + 66 ? w - 62 : m + 68, h - 80, 36, 80, k(.36), 2); box(g, (w - 62 > m + 66 ? w - 62 : m + 68) + 17.3, h - 78, 1.4, 76, k(.15));
      },
      kitchen(g, w, h, k, lit) {
        box(g, 10, h - 76, 27, 76, k(.62), 3); box(g, 10, h - 48, 27, 1.5, k(.2)); box(g, 32, h - 68, 2, 12, k(.2)); box(g, 32, h - 42, 2, 14, k(.2));
        box(g, 40, h - 32, w - 62, 32, k(.4), 1); box(g, 39, h - 35, w - 60, 4, k(.9), 1); const n = 3, cw = (w - 62) / n; for (let i = 0; i < n; i++) { box(g, 41 + i * cw, h - 29, cw - 2, 26, k(.47), 1); box(g, 41 + i * cw + cw / 2 - 6, h - 26, 11, 1.6, k(.15)) }
        box(g, 40, h * .16, w * .22, 30, k(.44), 1); box(g, 44, h - 45, 12, 10, k(.25), 2); box(g, w - 44, h - 43, 5, 8, k(.75), 1); box(g, w - 37, h - 46, 5, 11, k(.3), 1);
        for (const d of [-20, 0, 20]) { const x = w * lamps.kitchen[0] + d; box(g, x - .5, 0, 1, h * .26, k(.1)); box(g, x - 5, h * .25, 10, 7, lit ? '#fff4d6' : k(.7), 3) }
      },
      living(g, w, h, k, lit) {
        const s = w * .36; box(g, s, h - 38, 82, 24, k(.5), 7); box(g, s - 7, h - 27, 13, 22, k(.58), 5); box(g, s + 76, h - 27, 13, 22, k(.58), 5); box(g, s + 4, h - 23, 74, 13, k(.66), 4); box(g, s + 8, h - 34, 18, 14, k(.92), 4); box(g, s, h - 6, 4, 6, k(.1)); box(g, s + 78, h - 6, 4, 6, k(.1));
        box(g, w - 54, h * .34, 44, 27, k(.05), 2); box(g, w - 58, h - 19, 50, 12, k(.38), 2); box(g, w - 55, h - 7, 3, 7, k(.1)); box(g, w - 14, h - 7, 3, 7, k(.1));
        box(g, s + 20, h * .25, 21, 26, k(.86), 1); box(g, s + 23, h * .25 + 3, 15, 20, k(.35)); box(g, s + 47, h * .25, 17, 17, k(.86), 1); box(g, s + 50, h * .25 + 3, 11, 11, k(.5));
        const p = w * .2; box(g, p + 1, h - 16, 14, 16, k(.75), 2); g.strokeStyle = lit ? '#7b7434' : k(.32); g.lineWidth = 3.4; g.lineCap = 'round'; for (const [a, b] of [[-13, 24], [-6, 35], [3, 39], [11, 29], [16, 19]]) { g.beginPath(); g.moveTo(p + 8, h - 16); g.quadraticCurveTo(p + 8 + a * .2, h - 16 - b * .7, p + 8 + a, h - 16 - b); g.stroke() }
      },
      dining(g, w, h, k, lit) {
        const m = w / 2; box(g, m - 38, h - 35, 76, 4, k(.75), 1); for (const s of [-1, 1]) { box(g, m + s * 31 - 1.5, h - 32, 3, 32, k(.4)); box(g, m + s * 53 - 1.5, h - 52, 3, 52, k(.28), 1); box(g, m + (s > 0 ? 38 : -54), h - 24, 16, 3.4, k(.34), 1); box(g, m + s * 39 - 1.2, h - 22, 2.4, 22, k(.28)) }
        box(g, m - 7, h - 41, 14, 6, k(.95), 3); box(g, m - .5, 0, 1, h * .24, k(.1)); poly(g, lit ? '#fff0c9' : k(.55), [m - 6, h * .22], [m + 6, h * .22], [m + 17, h * .33], [m - 17, h * .33]);
        win(g, w - 42, h * .2, 30, 38, k, lit);
      },
      yard(g, w, h, k, lit) {
        const f = t => lit ? mixc([40, 38, 22], [214, 184, 116], t) : mixc([12, 15, 18], [40, 47, 54], t);
        for (let x = -2; x < w - 34; x += 12) box(g, x, h - 34 + (x % 24 ? 1.5 : 0), 9.6, 34, f(.24), 1); box(g, 0, h - 27, w - 34, 2.6, f(.16)); box(g, 0, h - 11, w - 34, 2.6, f(.16));
        const z = Math.min(1, (h - 3) / 123), t = Math.max(w * .34, 44 * z); box(g, t - 3.4, h - 62 * z, 7, 62 * z, f(.12)); for (const [x, y, r] of [[-22, -80, 21], [0, -98, 25], [21, -83, 22], [0, -74, 23]]) { g.fillStyle = f(.34 + (y + 98) * -.004); g.beginPath(); g.arc(t + x * z, h + y * z, r * z, 0, TAU); g.fill() }
        if (w > 130) { const q = w * .66; box(g, q, h - 17, 25, 3.4, f(.8), 1); box(g, q + 22, h - 37, 3.4, 23, f(.8), 1); box(g, q + 1, h - 15, 2.4, 15, f(.6)); box(g, q + 21, h - 15, 2.4, 15, f(.6)) }
        const lx = w * lamps.yard[0]; box(g, w - 9, h * .16, 9, 3, k(.3)); box(g, lx - 4, h * .16, 10, 13, lit ? '#fff4d6' : k(.5), 3);
      }
    };
    const win = (g, x, y, w, h, k, lit) => { box(g, x - 2, y - 2, w + 4, h + 4, k(lit ? .95 : .62), 1); box(g, x, y, w, h, lit ? '#1b2230' : '#202733'); box(g, x + w / 2 - .8, y, 1.6, h, k(lit ? .95 : .62)) };
    const pic = (i, lit) => { // one room, painted once per light state
      const [, , w, h] = L.rooms[i], o = document.createElement('canvas'), q = S * dpr; o.width = Math.ceil(w * q); o.height = Math.ceil(h * q); const g = o.getContext('2d'); g.scale(q, q);
      const k = K(lit), kind = KIND[i], [lx, ly] = lamps[kind];
      if (kind !== 'yard') { box(g, 0, 0, w, h, k(lit ? .7 : .2)); if (lit) { const r = g.createRadialGradient(lx * w, ly * h, 4, lx * w, ly * h, Math.max(w * .72, h * 1.05)); r.addColorStop(0, '#fff3d2'); r.addColorStop(.28, '#f6cd8b'); r.addColorStop(.72, '#c98a4b'); r.addColorStop(1, '#8a5529'); g.fillStyle = r; g.fillRect(0, 0, w, h) } box(g, 0, h - 4, w, 4, k(.12)) }
      draw[kind](g, w, h, k, lit);
      if (kind === 'hall' || kind === 'bed') { box(g, lx * w - 1, 0, 2, h * .05, k(.1)); box(g, lx * w - 13, h * .05, 26, 7, lit ? '#fff7e0' : k(.62), 3.5) }
      if (kind === 'living') { box(g, lx * w - .5, 0, 1, h * .17, k(.1)); g.fillStyle = lit ? '#fff4d6' : k(.58); g.beginPath(); g.arc(lx * w, h * .23, 9, 0, TAU); g.fill() }
      return o;
    };
    const shell = () => { // walls, floors and roof
      const o = document.createElement('canvas'), q = S * dpr; o.width = W * dpr; o.height = H * dpr; const g = o.getContext('2d'); g.scale(dpr, dpr);
      const gr = g.createLinearGradient(0, Y - 20, 0, H); gr.addColorStop(0, '#15181a'); gr.addColorStop(1, '#0d0d0e'); g.fillStyle = gr; g.fillRect(0, Y, W, H - Y); g.translate(X, Y); g.scale(S, S);
      const wall = '#3b3f47', T = 5; L.rooms.forEach(([x, y, w, h], i) => { if (i !== 3) box(g, x - T, y - T, w + T * 2, h + T * (y + h === 0 ? 1.6 : 2), wall) });
      for (const [a, b] of L.flat) { box(g, a - 12, -140, b - a + 24 - (b === 340 || a === 600 ? 12 : 0), 9, '#4a4f58', 1) } poly(g, '#4a4f58', ...L.roof); poly(g, '#33373e', [L.roof[0][0] + 26, L.roof[0][1] - 4], [L.roof[1][0], L.roof[1][1] + 9], [L.roof[2][0] - 26, L.roof[2][1] - 4]);
      return o;
    };
    const lay = () => {
      const r = cv.getBoundingClientRect(); W = r.width; H = r.height; dpr = Math.min(2, devicePixelRatio || 1); cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); L = W < 720 ? TALL : WIDE;
      const small = W < 720, pr = phone.getBoundingClientRect(), side = getComputedStyle(hero).getPropertyValue('--side').trim() === '1', free = side ? pr.left - r.left : W, pad = small ? 8 : 22, foot = small ? 22 : 40;
      const head = $('h1', hero).getBoundingClientRect().bottom - r.top + 4; S = Math.min((free - pad * 2) / L.w, (H - foot - head) / -L.top); X = pad + (free - pad * 2 - L.w * S) / 2; Y = H - foot; pics = NAMES.map((_, i) => [pic(i, 0), pic(i, 1)]); back = shell(); wake();
    };
    const spot = i => { if (i === 3) return [L.door + (L === TALL ? 15 : 17), L === TALL ? -62 : -62]; if (i === 0 && L === TALL) return [L.door + 15, -33]; const [x, y, w, h] = L.rooms[i], [a, b] = plate[KIND[i]]; return [x + w * a, y + h * b] };
    const lampAt = i => { const [x, y, w, h] = L.rooms[i], [a, b] = lamps[KIND[i]]; return [x + w * a, y + h * b] };
    const paint = () => {
      c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H); c.drawImage(back, 0, 0, W, H); c.translate(X, Y); c.scale(S, S);
      // light leaving the house
      c.globalCompositeOperation = 'lighter'; L.rooms.forEach(([x, y, w, h], i) => { if (lv[i] < .01) return; const [a, b] = lampAt(i), r = Math.max(w, h) * 1.25, g = c.createRadialGradient(a, b + 10, 10, a, b + 10, r); g.addColorStop(0, `rgba(240,160,80,${(i === 3 ? .5 : .2) * lv[i]})`); g.addColorStop(1, 'rgba(240,160,80,0)'); c.fillStyle = g; c.fillRect(a - r, b - r, r * 2, r * 2) }); c.globalCompositeOperation = 'source-over';
      L.rooms.forEach(([x, y, w, h], i) => { if (i !== 3 || lv[i] < 1) c.drawImage(pics[i][0], x, y, w, h); if (lv[i] > .004) { c.globalAlpha = lv[i]; c.drawImage(pics[i][1], x, y, w, h); c.globalAlpha = 1 } });
      // the back door, its sensor and its magnet
      const d = L.door, h = 82, lit = lv[L === WIDE ? 5 : 0]; box(c, d - 6, -h, 7, h, lit > .5 ? '#e9b873' : '#202329'); if (swing > .02) { const o = 34 * swing, up = 5 * swing; if (lit > .05) { c.globalAlpha = lit * swing; poly(c, 'rgba(255,196,110,.34)', [d - 5, -h], [d - 5, 0], [d - 74, 0]); c.globalAlpha = 1 } poly(c, '#7d6248', [d - 5, -h], [d - 5 - o, -h - up * .3], [d - 5 - o, up * .6], [d - 5, 0]) } else box(c, d - 6, -h, 6, h, '#7d6248');
      box(c, d - 7.5, -h - 16, 4.6, 14, '#e8e1d6', 1.5); box(c, d - 7.5 - 30 * swing, -h + 2, 4.6, 6, '#e8e1d6', 1.5);
      // switches
      NAMES.forEach((_, i) => { const [x, y] = spot(i), s = L === TALL ? 1.35 : 1, a = 8.4 * s, hot = hover === i || pick === i; if (hot) { c.strokeStyle = '#7fb0ff'; c.lineWidth = 1.6; c.beginPath(); c.roundRect(x - a - 4, y - a - 4, a * 2 + 8, a * 2 + 8, 6); c.stroke() } const f = lv[i]; box(c, x - a, y - a + 1.2, a * 2, a * 2, 'rgba(0,0,0,.35)', 3.4); box(c, x - a, y - a, a * 2, a * 2, mixc([150, 154, 162], [255, 250, 238], f), 3.4); box(c, x - 2.5 * s, y - 5.4 * s, 5 * s, 10.8 * s, press[i] > .1 ? '#aeb4bd' : mixc([188, 192, 199], [233, 224, 206], f), .8); c.fillStyle = on[i] ? '#2f6fdb' : '#5b616b'; c.beginPath(); c.arc(x, y + 3 * s, 1.15 * s, 0, TAU); c.fill() });
      // radio: rings from whatever is talking
      for (const w of waves) { if (w.t < 0) continue; const f = w.t / .9; c.lineWidth = 1.7; for (const q of [0, .22]) { const g = f - q; if (g <= 0 || g >= 1) continue; c.strokeStyle = `rgba(127,176,255,${(1 - g) * .85})`; c.beginPath(); c.arc(w.x, w.y, 10 + g * 34, 0, TAU); c.stroke() } }
    };
    const tick = n => {
      raf = 0; const dt = Math.min(.05, (n - last) / 1000 || .016); last = n; let busy = false;
      for (let i = 0; i < 6; i++) { const d = on[i] - lv[i]; if (Math.abs(d) > .003) { lv[i] = calm ? on[i] : lv[i] + d * (1 - Math.exp(-dt * (on[i] ? 13 : 9))); busy = true } else lv[i] = on[i]; if (press[i] > 0) { press[i] -= dt * 5; busy = true } }
      const q = open - swing; if (Math.abs(q) > .003) { swing = calm ? open : swing + q * (1 - Math.exp(-dt * 7)); busy = true } else swing = open;
      waves = waves.filter(w => (w.t += dt) < 1.1); if (waves.length) busy = true; paint(); if (busy && seen) wake();
    };
    const wake = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick) } };
    const ring = (x, y, t = 0) => { if (!calm) waves.push({ x, y, t: -t }) };

    /* the app: a copy of its Home and Shortcuts screens */
    const cards = $$('[data-i]', phone), tabs = $$('[data-tab]', phone), runs = $$('[data-run]', phone);
    const show = () => { cards.forEach(b => { const i = +b.dataset.i; b.setAttribute('aria-pressed', !!app[i]); b.classList.toggle('off', !net); b.setAttribute('aria-label', `${NAMES[i]}, ${net ? app[i] ? 'on' : 'off' : 'offline'}`) }); phone.classList.toggle('nonet', !net) };
    const tell = t => { say.textContent = t };
    const set = (i, v) => { on[i] = v; wake() };
    const report = (i, wait) => { ring(...spot(i), wait / 1000); setTimeout(() => { if (!net) { late[i] = 1; return } app[i] = on[i]; show() }, wait) };
    const wall = i => { cmd[i]++; press[i] = 1; set(i, on[i] ? 0 : 1); if (net) { report(i, 160); tell(`${NAMES[i]} ${on[i] ? 'on' : 'off'}: the switch moved the relay first, then told the app.`) } else { late[i] = 1; tell(`${NAMES[i]} ${on[i] ? 'on' : 'off'}. The switch does not need Wi-Fi to do its job.`) } };
    const cmd = [0, 0, 0, 0, 0, 0];
    const send = (i, v, wait = 0) => { const n = ++cmd[i]; app[i] = v; const [x, y] = spot(i); ring(x, y, wait + .1); setTimeout(() => { if (n !== cmd[i]) return; if (!net) { late[i] = 1; return } if (on[i] !== v) { press[i] = 1; set(i, v) } app[i] = on[i]; show() }, wait * 1000 + 240); show() };
    const lost = b => { tell('No Wi-Fi, so the app cannot reach the house. Tap a room: the wall still works.'); if (!calm) b.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-5px)' }, { transform: 'translateX(4px)' }, { transform: 'translateX(0)' }], 260) };
    cards.forEach(b => b.onclick = () => { const i = +b.dataset.i; if (!net) return lost(b); send(i, app[i] ? 0 : 1); tell(`${NAMES[i]}: from the app, over the internet, to the switch.`) });
    const RUN = { movie: [[0, 0], [1, 0], [2, 0], [3, 0], [5, 0]], off: [0, 1, 2, 3, 4, 5].map(i => [i, 0]), bed: [[1, 1], [4, 0]], leave: [[4, 0], [5, 0], [2, 0], [1, 0]], all: [0, 1, 2, 3, 4, 5].map(i => [i, 1]) };
    runs.forEach(b => b.onclick = () => { if (!net) return lost(b); const l = RUN[b.dataset.run]; l.forEach(([i, v], n) => send(i, v, n * .09)); tell(`${$('b', b).textContent}: ${l.length} actions with one tap.`) });
    tabs.forEach(b => b.onclick = () => { phone.dataset.page = b.dataset.tab; tabs.forEach(t => t.setAttribute('aria-pressed', t === b)) });
    const door = () => { open = open ? 0 : 1; doorBtn.textContent = open ? 'Close the back door' : 'Open the back door'; doorBtn.setAttribute('aria-pressed', !!open); wake(); if (!open) { if (net) ring(L.door - 5, -90); return tell(net ? 'The sensor reports the door as closed.' : 'The door is closed. Without Wi-Fi the sensor cannot report it.') } if (!net) return tell('The door is open, but without Wi-Fi the sensor cannot report it, so nothing follows.'); ring(L.door - 5, -90); send(3, 1, .42); tell('The door sensor told the server, and the server turned on the Backyard.') };
    const wifi = () => { net = !net; netBtn.textContent = net ? 'Wi-Fi on' : 'Wi-Fi off'; netBtn.setAttribute('aria-pressed', net); show(); if (!net) return tell('Wi-Fi is off. Try the app, then try a room.'); const n = late.reduce((a, b) => a + b, 0); late.forEach((v, i) => { if (v) { late[i] = 0; report(i, 260 + i * 70) } }); tell(n ? 'Back online. The switches report what they did in the meantime.' : 'Back online.') };
    doorBtn.onclick = door; netBtn.onclick = wifi;

    /* the wall: any room is its own switch */
    const at = e => { const r = cv.getBoundingClientRect(), x = (e.clientX - r.left - X) / S, y = (e.clientY - r.top - Y) / S, d = L.door; if (x > d - 46 && x < d + 4 && y > -100 && y < 6) return 6; const q = (L === TALL ? 11.3 : 8.4) + 4, k = NAMES.findIndex((_, i) => { const [u, v] = spot(i); return Math.abs(x - u) < q && Math.abs(y - v) < q }); if (k >= 0) return k; return L.rooms.findIndex(([a, b, w, h]) => x > a && x < a + w && y > b && y < b + h) };
    cv.addEventListener('pointermove', e => { const i = at(e); cv.style.cursor = i >= 0 ? 'pointer' : ''; if ((i > 5 ? -1 : i) !== hover) { hover = i > 5 || e.pointerType === 'touch' ? -1 : i; wake() } });
    cv.addEventListener('pointerleave', () => { hover = -1; wake() });
    cv.addEventListener('click', e => { const i = at(e); pick = -1; if (i === 6) door(); else if (i >= 0) wall(i) });
    cv.addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (d) { pick = (pick + d + 6) % 6; tell(`${NAMES[pick]}, ${on[pick] ? 'on' : 'off'}. Press Enter to use its wall switch.`) } else if ((e.key === 'Enter' || e.key === ' ') && pick >= 0) { if (!e.repeat) wall(pick) } else return; e.preventDefault(); wake() });
    cv.addEventListener('blur', () => { pick = -1; wake() });
    new IntersectionObserver(e => { seen = e.at(-1).isIntersecting; if (seen) wake() }).observe(cv);
    let ro = 0; new ResizeObserver(() => { cancelAnimationFrame(ro); ro = requestAnimationFrame(lay) }).observe(cv); document.fonts?.ready.then(lay);
    show(); const first = [4, 0, 2]; first.forEach((i, n) => calm ? (on[i] = lv[i] = app[i] = 1) : setTimeout(() => { on[i] = app[i] = 1; show(); wake() }, 500 + n * 260)); if (calm) show();
    window.__house = { wall, door, wifi, spot: i => { const [x, y] = spot(i), r = cv.getBoundingClientRect(); return [r.left + X + x * S, r.top + Y + y * S] }, state: () => JSON.stringify({ on, app, late, net, open }) };
  }

  /* ---------- three parts ---------- */
  const parts = $('[data-parts]');
  if (parts) {
    const stage = $('.parts-stage', parts), range = $('input', parts); let v = 0, goal = 0, raf = 0, touched = false, drag = null;
    const put = () => { stage.style.setProperty('--t', v.toFixed(4)); stage.dataset.apart = v > .55 };
    const go = () => { raf = 0; v += (goal - v) * .16; if (Math.abs(goal - v) < .001) v = goal; else raf = requestAnimationFrame(go); put() };
    const to = g => { goal = cl(g); range.value = goal * 100; if (calm) { v = goal; put() } else raf ||= requestAnimationFrame(go) };
    range.oninput = () => { touched = true; to(range.value / 100) };
    stage.addEventListener('pointerdown', e => { if (e.button) return; drag = [e.clientX, goal]; stage.setPointerCapture(e.pointerId) }); stage.addEventListener('pointermove', e => { if (!drag) return; if (Math.abs(e.clientX - drag[0]) > 4) touched = true; if (touched) to(drag[1] + (e.clientX - drag[0]) / (stage.clientWidth * .38)) }); for (const n of ['pointerup', 'pointercancel']) stage.addEventListener(n, e => { if (drag && n === 'pointerup' && Math.abs(e.clientX - drag[0]) < 5) { touched = true; to(goal > .5 ? 0 : 1) } drag = null });
    put(); new IntersectionObserver((e, o) => { if (e.at(-1).isIntersecting) { o.disconnect(); setTimeout(() => { if (!touched) to(1) }, 500) } }, { threshold: .6 }).observe(stage);
  }

  /* ---------- the boards ---------- */
  const bx = $('[data-boards]');
  if (bx && window.WAWE) {
    const cv = $('canvas', bx), c = cv.getContext('2d'), vs = $$('[data-v]', bx), ps = $$('[data-part]', bx), txt = $('.board-say', bx), dim = $('.board-dim', bx); let cur = 'v0.5', part = '', t = 0, raf = 0, last = 0, started = false, W = 0, H = 0, dpr = 1, dimv = 0;
    const SAY = JSON.parse($('script[type="application/json"]', bx).textContent);
    const len = p => { let s = 0; for (let i = 2; i < p.length; i += 2) s += Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]); return s };
    const pathOf = p => { c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]) };
    const draw = () => {
      const B = WAWE[cur], tall = 48.5, s = Math.min(H / (tall + 3), W / 31), ox = (W / s - B.w) / 2, oy = 1.5; c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H); c.scale(s, s); c.translate(ox, oy);
      c.fillStyle = '#12211c'; c.strokeStyle = '#3f5a50'; c.lineWidth = .16; const all = B.edge.flat(); if (B.edge.length === 1 || cur === 'v0.6') { c.beginPath(); c.roundRect(0, 0, B.w, B.h, .5) } else pathOf(all); c.fill(); c.stroke();
      const e = calm ? 1 : cl(t / 1.1); c.lineCap = c.lineJoin = 'round'; const low = 1 - .72 * dimv;
      for (const lay of [2, 1]) { c.globalAlpha = low * (lay === 2 ? .8 : 1); c.strokeStyle = lay === 2 ? '#2f6fdb' : '#d9a35b'; for (const [l, w, p] of B.tr) { if (l !== lay) continue; const n = len(p) || .01, a = cl(e * 1.6 - p[1] / B.h * .6); if (a <= 0) continue; c.setLineDash(a < 1 ? [n * a, n] : []); c.lineWidth = Math.max(w, .13); pathOf(p); c.stroke() } } c.setLineDash([]);
      c.globalAlpha = low * cl(e * 2); for (const [k, x, y, w, h, r, l, hole] of B.pads) { c.save(); c.translate(x, y); c.rotate(-r * Math.PI / 180); c.fillStyle = l === 2 ? '#7fa4e6' : '#e9cf9d'; c.beginPath(); if (k) c.ellipse(0, 0, w / 2, h / 2, 0, 0, TAU); else c.rect(-w / 2, -h / 2, w, h); c.fill(); if (hole) { c.fillStyle = '#0d0d0e'; c.beginPath(); c.arc(0, 0, hole / 2, 0, TAU); c.fill() } c.restore() }
      for (const [x, y, w] of B.vias) { c.fillStyle = '#e9cf9d'; c.beginPath(); c.arc(x, y, w / 2, 0, TAU); c.fill(); c.fillStyle = '#0d0d0e'; c.beginPath(); c.arc(x, y, w / 4, 0, TAU); c.fill() } c.globalAlpha = 1;
      for (const [k, , x0, y0, x1, y1] of B.parts) { const hot = k === part; if (k === 'x' && !hot) continue; const p = k === 'led' || (k === 'button' && cur === 'v0.6') ? .5 : 0; c.beginPath(); c.roundRect(x0 - p, y0 - p, x1 - x0 + p * 2, y1 - y0 + p * 2, .5); if (hot) { c.fillStyle = `rgba(243,242,239,${.94 * dimv})`; c.fill() } c.strokeStyle = hot ? '#fff' : `rgba(243,242,239,${.5 * cl(e * 1.5 - .5)})`; c.lineWidth = hot ? .28 : .14; c.stroke() }
    };
    const tick = n => { raf = 0; const dt = Math.min(.05, (n - last) / 1000 || .016); last = n; t += dt; const g = part ? 1 : 0; dimv = calm || Math.abs(g - dimv) < .01 ? g : dimv + (g - dimv) * .2; draw(); if (t < 1.15 || dimv !== g) go() };
    const go = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick) } };
    const words = () => { const B = WAWE[cur], q = SAY[cur]; dim.textContent = `${B.w.toFixed(1)} × ${B.h.toFixed(1)} mm`; txt.textContent = part ? q.parts?.[part] || SAY.parts[part] : q.text; ps.forEach(b => { b.setAttribute('aria-pressed', b.dataset.part === part); b.disabled = !B.parts.some(p => p[0] === b.dataset.part) }); bx.dataset.v = cur };
    vs.forEach(b => b.onclick = () => { cur = b.dataset.v; part = ''; vs.forEach(q => q.setAttribute('aria-pressed', q === b)); t = calm ? 2 : 0; words(); go() });
    ps.forEach(b => b.onclick = () => { part = part === b.dataset.part ? '' : b.dataset.part; words(); go() });
    cv.addEventListener('click', e => { const r = cv.getBoundingClientRect(), B = WAWE[cur], s = Math.min(H / 51.5, W / 31), x = (e.clientX - r.left) / s - (W / s - B.w) / 2, y = (e.clientY - r.top) / s - 1.5, f = B.parts.filter(p => p[0] !== 'x' && x > p[2] - 1 && x < p[4] + 1 && y > p[3] - 1 && y < p[5] + 1).sort((a, b) => (a[4] - a[2]) * (a[5] - a[3]) - (b[4] - b[2]) * (b[5] - b[3]))[0]; part = f && f[0] !== part ? f[0] : ''; words(); go() });
    new ResizeObserver(() => { const r = cv.getBoundingClientRect(); W = r.width; H = r.height; dpr = Math.min(2, devicePixelRatio || 1); cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); if (started || calm) { t = Math.max(t, 2) } draw() }).observe(cv);
    new IntersectionObserver((e, o) => { if (e.at(-1).isIntersecting) { o.disconnect(); started = true; t = 0; go() } }, { threshold: .3 }).observe(cv); words();
  }

  /* ---------- the door sensor ---------- */
  const al = $('[data-align]');
  if (al) {
    const stage = $('.align-stage', al), mag = $('.align-mag', al), card = $('.align-card', al), btn = $('button', card), range = $('input', al); let v = 0, drag = null;
    const put = () => { stage.style.setProperty('--m', v); range.value = v * 100 }, check = () => { const ok = v > .86; card.dataset.s = ok ? 'ok' : 'no'; $('b', card).textContent = ok ? 'Aligned!' : 'Not aligned'; $('p', card).textContent = ok ? '' : 'Try repositioning the magnet or align the lines and check again!' };
    const reach = () => { const s = $('.align-sensor', al).getBoundingClientRect(), r = stage.getBoundingClientRect(); return Math.max(80, r.right - s.right) };
    mag.addEventListener('pointerdown', e => { drag = [e.clientX, v]; mag.setPointerCapture(e.pointerId); e.preventDefault() }); mag.addEventListener('pointermove', e => { if (drag) { v = cl(drag[1] - (e.clientX - drag[0]) / (reach() * .72)); put() } }); for (const n of ['pointerup', 'pointercancel']) mag.addEventListener(n, () => { if (drag) { drag = null; check() } });
    range.oninput = () => { v = range.value / 100; put() }; range.onchange = check; btn.onclick = check; put(); check();
  }
})();
