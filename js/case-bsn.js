// BeyondSpaceNews: a pad with rockets to scale and the site's own countdown, and the way a page found its data.
(() => {
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, mix = (a, b, t) => a + (b - a) * t, cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), TAU = Math.PI * 2;
  const R = [['Electron', 18, 1.2, '#26272b', '#d9d9d6'], ['Soyuz 2', 46, 3, '#5d6a63', '#d8d3c4', 'soyuz'], ['Ariane 6', 62, 5.4, '#eceae5', '#eceae5', 'srb'], ['Falcon 9', 70, 3.7, '#f1f0ec', '#f1f0ec', 'f9'], ['SLS', 98, 8.4, '#d9803d', '#f1f0ec', 'sls'], ['New Glenn', 98, 7, '#f1f0ec', '#f1f0ec', 'ng'], ['Starship', 124, 9, '#c3c6ca', '#8f949b', 'ship']];
  const hero = document.querySelector('[data-pad]');
  if (hero) {
    const cv = hero.querySelector('canvas'), c = cv.getContext('2d'), tiles = [...hero.querySelectorAll('.tiles b')], name = hero.querySelector('.pad-name'), tag = hero.querySelector('.pad-tag'), btn = hero.querySelector('button');
    let W = 0, H = 0, OFF = 0, pick = 3, t = -1, left = 5, smoke = [], on = true, last = 0, clock = 0, boxes = [], stars = [], busy = false, shake = 0;
    const show = () => { name.textContent = `${R[pick][0]}, ${R[pick][1]} m`; const s = t < 0 ? 5 : Math.max(0, Math.ceil(5 - t)); tiles.forEach((b, i) => b.textContent = i === 3 ? '0' + s : '00'); tag.textContent = t < 0 ? 'Go' : t < 5 ? 'Counting' : t < 11 ? 'Liftoff' : 'Success'; tag.dataset.s = tag.textContent; btn.disabled = t >= 0 };
    const body = (x, y, m, [n, h, w, col, top, kind], tail) => {
      const u = m, hh = h * u, ww = Math.max(4, w * u), r = (dx, a, wd, b, f) => { c.fillStyle = f; c.fillRect(x + dx - wd / 2, y - hh * b, wd, hh * (b - a)) }, nose = (dx, base, wd, len, f) => { c.fillStyle = f; c.beginPath(); c.moveTo(x + dx - wd / 2, y - hh * base + .5); c.quadraticCurveTo(x + dx - wd / 2, y - hh * (base + len * .55), x + dx, y - hh * (base + len)); c.quadraticCurveTo(x + dx + wd / 2, y - hh * (base + len * .55), x + dx + wd / 2, y - hh * base + .5); c.fill() };
      const fin = (s, a, b, d, f) => { c.fillStyle = f; c.beginPath(); c.moveTo(x + s * ww / 2, y - hh * b); c.lineTo(x + s * (ww / 2 + d), y - hh * (a + (b - a) * .35)); c.lineTo(x + s * (ww / 2 + d), y - hh * a); c.lineTo(x + s * ww / 2, y - hh * a); c.fill() };
      if (tail) { const L = hh * .55 * (.9 + Math.random() * .2) + 40, g = c.createLinearGradient(0, y, 0, y + L); g.addColorStop(0, '#fffbe8'); g.addColorStop(.3, '#ffc04d'); g.addColorStop(1, 'rgba(255,110,30,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(x - ww * .42, y - 1); c.quadraticCurveTo(x - ww * .8, y + L * .4, x, y + L); c.quadraticCurveTo(x + ww * .8, y + L * .4, x + ww * .42, y - 1); c.fill() }
      if (kind === 'srb') for (const s of [-1, 1]) { r(s * ww * .82, 0, ww * .6, .32, '#d5d3ce'); nose(s * ww * .82, .32, ww * .6, .06, '#d5d3ce') }
      if (kind === 'sls') for (const s of [-1, 1]) { r(s * ww * .74, 0, ww * .44, .5, '#f1f0ec'); nose(s * ww * .74, .5, ww * .44, .06, '#f1f0ec'); r(s * ww * .74, .3, ww * .44, .32, '#17181b') }
      if (kind === 'soyuz') for (const s of [-1, 1]) { c.fillStyle = '#7b8a81'; c.beginPath(); c.moveTo(x + s * ww * .45, y - hh * .42); c.lineTo(x + s * ww * 1.35, y); c.lineTo(x + s * ww * .4, y); c.fill() }
      if (kind === 'ship') { const cut = .585; r(0, 0, ww, cut, col); r(0, cut, ww, .93, '#d8dadd'); nose(0, .93, ww, .07, '#d8dadd'); r(ww * .27, cut, ww * .46, .93, '#2b2d31'); r(0, cut - .014, ww, cut, '#2b2d31'); fin(1, cut + .005, cut + .1, ww * .42, '#2b2d31'); fin(-1, cut + .005, cut + .1, ww * .42, '#b9bcc0'); fin(1, .88, .94, ww * .26, '#2b2d31'); fin(-1, .88, .94, ww * .26, '#b9bcc0'); for (const s of [-1, 1]) r(s * ww * .62, .535, ww * .26, .56, '#8f949b') }
      else { const e = kind === 'sls' ? .66 : kind === 'ng' ? .8 : .84; r(0, 0, ww, e, col); if (kind === 'sls') { r(0, .66, ww * .62, .82, top); nose(0, .82, ww * .62, .1, top); r(0, .9, 2, 1, '#d8d8d6') } else { const fw = kind === 'f9' ? ww * 1.36 : ww * (kind === 'soyuz' ? 1.25 : 1); r(0, e - .002, fw, .93, top); nose(0, .93, fw, .07, top) }
        if (kind === 'f9') { r(0, .57, ww, .615, '#17181b'); r(0, 0, ww, .035, '#17181b'); for (const s of [-1, 1]) { r(s * ww * .68, .54, ww * .4, .556, '#6d6f73'); fin(s, 0, .13, ww * .22, '#17181b') } } if (kind === 'ng') { r(0, .56, ww, .6, '#17181b'); for (const s of [-1, 1]) fin(s, 0, .05, ww * .6, '#bfc2c6') } if (!kind) r(0, .66, ww, .68, '#8f949b') }
      c.fillStyle = 'rgba(0,0,0,.2)'; if (kind !== 'ship') c.fillRect(x + ww * .2, y - hh * .82, ww * .3, hh * .82);
    };
    const draw = dt => {
      clock += dt; c.clearRect(0, 0, W, H); const small = W < 700, floor = H - (small ? 44 : 58), m = Math.min((floor - OFF - 16) / 128, small ? W / 135 : 9), list = small ? [1, 3, 4, 6] : R.map((_, i) => i), pad = small ? 26 : W * .055, gap = (W - 2 * pad) / list.length;
      c.fillStyle = '#fff'; for (const [x, y, a, p] of stars) { c.globalAlpha = a * (.75 + .25 * Math.sin(clock * 1.3 + p)); c.fillRect(x * W, OFF + 14 + y * (floor - OFF - 14), 1.6, 1.6) } c.globalAlpha = 1;
      if (t >= 0) { const was = t; t += dt; if (Math.floor(was) !== Math.floor(t) || (was < 11 && t >= 11)) show(); if (t > 14) { t = -1; show() } } const a = t >= 5 ? t - 5 : 0, fire = t > 3.6 && t < 11, up = a > 0 ? .5 * 26 * a * a * m * .55 : 0;
      shake = fire && a < 3 && !calm ? 1.6 : 0; c.save(); c.translate((Math.random() - .5) * shake, (Math.random() - .5) * shake); boxes = [];
      if (fire) { const x = pad + gap * (list.indexOf(pick) + .5), g = c.createRadialGradient(x, floor - up, 0, x, floor - up, (floor - OFF) * .85); g.addColorStop(0, 'rgba(255,170,70,.5)'); g.addColorStop(1, 'rgba(255,140,40,0)'); c.fillStyle = g; c.fillRect(-9, -9, W + 18, H + 18) }
      c.fillStyle = '#263044'; c.fillRect(-9, floor, W + 18, H - floor + 9);
      list.forEach((i, n) => { const x = pad + gap * (n + .5), r = R[i], me = i === pick, away = me && a > 0, back = me && t > 12 ? (1 - cl((t - 12) / 1.6)) : 0; boxes.push([i, x - gap / 2, x + gap / 2]);
        c.globalAlpha = me || t < 0 ? 1 : .5; if (away) { if (t < 12) { c.save(); c.beginPath(); c.rect(-9, -9, W + 18, floor + 9); c.clip(); body(x, floor - up, m, r, true); c.restore() } else { c.save(); c.beginPath(); c.rect(0, 0, W, floor); c.clip(); body(x, floor + r[1] * m * back, m, r); c.restore() } } else body(x, floor, m, r); c.globalAlpha = 1;
        c.fillStyle = me ? '#5fca9a' : 'rgba(255,255,255,.76)'; c.font = `${me ? 600 : 500} ${small ? 14 : cl(W * .0115, 14, 19)}px 'Instrument Sans', sans-serif`; c.textAlign = 'center'; c.fillText(small ? r[0] : `${r[0]}, ${r[1]} m`, x, floor + (small ? 27 : 35)); if (me) { c.fillStyle = '#5fca9a'; c.fillRect(x - gap * .3, floor, gap * .6, 3) }
        if (me && fire && !calm) for (let j = 0; j < 3; j++) smoke.push({ x: x + (Math.random() - .5) * 14, y: Math.min(floor - 4, floor - up + 14), vx: (Math.random() - .5) * (a < 2.2 ? (small ? 170 : 330) : 40), vy: a < 2.2 ? -Math.random() * 26 : 30, r: (7 + Math.random() * 12) * (small ? .6 : 1), a: .5 }) });
      smoke = smoke.filter(p => (p.a -= dt * .2) > 0); for (const p of smoke) { p.vx *= 1 - dt * 1.3; p.x += p.vx * dt; p.y = Math.min(floor - p.r * .3, p.y + p.vy * dt); p.r += dt * (small ? 13 : 26); c.globalAlpha = p.a * .62; c.fillStyle = '#c9ccd3'; c.beginPath(); c.arc(p.x, p.y, p.r, 0, TAU); c.fill() } c.globalAlpha = 1; c.restore();
    };
    const tick = n => { const dt = cl((n - last) / 1000, 0, .04); last = n; if (on) draw(dt); if (!calm || t >= 0) requestAnimationFrame(tick); else busy = false }, wake = () => { if (calm && !busy) { busy = true; last = performance.now(); requestAnimationFrame(tick) } };
    const fit = () => { const st = cv.parentNode; OFF = Math.round(st.getBoundingClientRect().top - hero.getBoundingClientRect().top); cv.style.height = st.clientHeight + OFF + 'px'; const r = cv.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2); W = r.width; H = r.height; cv.width = W * d; cv.height = H * d; c.setTransform(d, 0, 0, d, 0, 0); if (W < 700 && ![1, 3, 4, 6].includes(pick)) pick = 3; draw(0) };
    for (let i = 0; i < 130; i++) stars.push([Math.random(), Math.random() ** 1.5, .2 + Math.random() * .6, Math.random() * 9]);
    cv.addEventListener('pointerdown', e => { if (t >= 0) return; const x = e.clientX - cv.getBoundingClientRect().left, b = boxes.find(b => x >= b[1] && x < b[2]); if (b) { pick = b[0]; show(); draw(0) } }); btn.addEventListener('click', () => { if (t < 0) { t = 0; show(); wake() } });
    addEventListener('keydown', e => { if (document.activeElement !== cv || t >= 0) return; const o = W < 700 ? [1, 3, 4, 6] : R.map((_, i) => i), d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d) { pick = o[cl(o.indexOf(pick) + d, 0, o.length - 1)]; show(); draw(0); e.preventDefault() } });
    window.__pad = s => { t = s; show(); wake() }; new IntersectionObserver(e => on = e[0].isIntersecting).observe(cv); new ResizeObserver(fit).observe(cv.parentNode); show(); document.fonts?.ready.then(() => draw(0)); if (!calm) requestAnimationFrame(tick);
  }

  /* where a page got its data: the stored copy first, the source second */
  const net = document.querySelector('[data-source]');
  if (net) {
    const st = { saved: true, store: true, api: true }, btns = [...net.querySelectorAll('[data-cut]')], nodes = Object.fromEntries([...net.querySelectorAll('[data-node]')].map(e => [e.dataset.node, e])), card = net.querySelector('.bsn-card'), say = net.querySelector('.source-say'), go = net.querySelector('.source-go'); let run = 0;
    const rest = ms => new Promise(r => setTimeout(r, calm ? 0 : ms)), light = async (n, s) => { nodes[n].dataset.s = s; await rest(430) };
    const ask = async () => {
      const id = ++run, live = () => id === run; for (const n in nodes) delete nodes[n].dataset.s; card.dataset.s = 'wait'; say.textContent = 'Asking for the next launch.'; await light('page', 'ok'); if (!live()) return; await light('route', 'ok'); if (!live()) return;
      if (st.store && st.saved) { await light('store', 'ok'); if (!live()) return; card.dataset.s = 'done'; say.textContent = 'Answered from the saved copy. The launch database was never asked.'; return }
      await light('store', st.store ? 'empty' : 'off'); if (!live()) return;
      if (st.api) { await light('api', 'ok'); if (!live()) return; card.dataset.s = 'done'; say.textContent = st.store ? 'Nothing saved yet, so it asked the launch database once.' : 'The store is down, so the route went straight to the launch database.'; return }
      await light('api', 'off'); if (!live()) return; card.dataset.s = 'none'; say.textContent = 'Both are gone. The card keeps its shape and says there is nothing to show.';
    };
    btns.forEach(b => b.addEventListener('click', () => { const k = b.dataset.cut; st[k] = !st[k]; b.setAttribute('aria-pressed', String(st[k])); b.textContent = b.dataset[st[k] ? 'on' : 'off']; ask() })); go.addEventListener('click', ask);
    let first = true; new IntersectionObserver(e => { if (e[0].isIntersecting && first) { first = false; ask() } }, { threshold: .4 }).observe(net);
  }
})();
