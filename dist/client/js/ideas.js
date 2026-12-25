// Articles: one small working model per article. The same scenes run by themselves on the ideas page (data-mini).
(() => {
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t, TAU = Math.PI * 2;
  const INK = '#121212', BG = '#deddda', NIGHT = '#0d0d0e', CHALK = '#f3f2ef', BLUE = '#2f6fdb', RED = '#e0483e', F = (px, w = 500) => `${w} ${px}px 'Instrument Sans', system-ui, sans-serif`;
  const rng = s => () => (s = Math.imul(s ^ s >>> 15, 1 | s), s ^= s + Math.imul(s ^ s >>> 7, 61 | s), ((s ^ s >>> 14) >>> 0) / 4294967296);
  // canvas that keeps its size, sleeps off screen, and with reduced motion only runs after a touch
  const run = (root, frame) => {
    const cv = root.querySelector('canvas'), c = cv.getContext('2d'), S = { c, cv, W: 0, H: 0, t: 0, mini: root.hasAttribute('data-mini'), until: 0, wake(s = 3) { S.until = performance.now() + s * 1000; if (calm && !S.busy) requestAnimationFrame(tick) } };
    const fit = () => { const r = cv.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2); S.W = r.width; S.H = r.height; cv.width = r.width * d; cv.height = r.height * d; c.setTransform(d, 0, 0, d, 0, 0); S.fit?.(); if (calm) S.wake(.1) };
    let last = 0, on = true; const tick = n => { S.busy = true; const dt = cl((n - last) / 1000, 0, .04); last = n; if (on && S.W) { S.t += dt; c.clearRect(0, 0, S.W, S.H); frame(S, dt) } if (!calm || n < S.until) requestAnimationFrame(tick); else S.busy = false };
    new IntersectionObserver(e => { on = e.at(-1).isIntersecting; if (on && calm) S.wake(.2) }, { rootMargin: '80px' }).observe(cv); S.start = () => { new ResizeObserver(fit).observe(cv); fit(); document.fonts?.ready.then(() => S.wake(.1)); if (!calm) requestAnimationFrame(tick) }; return S;
  };
  const ctl = root => { const o = { say: root.querySelector('[data-say]') }; root.querySelectorAll('input').forEach(i => o[i.name] = i); root.querySelectorAll('button').forEach(b => o[b.name] = b); return o };
  const unit = (root, name, text) => { const e = root.querySelector(`output[for=i-${name}]`); if (e) e.textContent = text };
  const say = (k, html) => { if (k.say && k.say._h !== html) { k.say._h = html; k.say.innerHTML = html } };

  /* ---------- humanoid: an inverted pendulum with ankles, reflexes and steps ---------- */
  const Robot = () => ({ x: 0, v: 0, foot: 0, other: -.12, cp: 0, sw: null, hist: [], fall: 0, fv: 0, dead: 0, steps: 0, calmT: 0, pushed: false });
  const robotStep = (r, M, S, h) => {
    const w = 3.3, delay = mix(.23, .03, S);
    if (r.dead) { r.dead += h; r.fv += Math.sin(Math.max(.08, Math.abs(r.fall))) * 9 * h * r.dir; r.fall += r.fv * h; if (Math.abs(r.fall) > 1.46) { r.fall = 1.46 * r.dir; r.fv *= -.18 } return }
    r.hist.push([r.x, r.v]); const lag = Math.round(delay / h); while (r.hist.length > lag + 1) r.hist.shift();
    const [xd, vd] = r.hist[0], xi = xd + vd / w, e = xi - r.foot;
    const want = r.foot + cl(e * 1.7, -.1, .15), rate = mix(.9, 6, M) * h; r.cp += cl(want - r.cp, -rate, rate); r.cp = cl(r.cp, r.foot - .1, r.foot + .15);
    if (!r.sw && S > .3 && (e > .15 || e < -.1)) { const T = mix(.4, .2, M), off = r.cp - r.foot, e2 = off + (r.x + r.v / w - r.cp) * Math.exp(w * T), reach = mix(.42, .7, M), aim = mix(e, e2, cl(S * 1.35 - .3)) + Math.sign(e) * .03; r.sw = { from: r.other, to: r.foot + cl(aim, -reach, reach), t: 0, T }; r.steps++ }
    if (r.sw) { r.sw.t += h / r.sw.T; if (r.sw.t >= 1) { r.other = r.foot; r.foot = r.sw.to; r.cp = cl(r.cp, r.foot - .1, r.foot + .15); r.sw = null } }
    r.v += w * w * (r.x - r.cp) * h; r.x += r.v * h; r.calmT = Math.abs(r.v) < .06 && !r.sw ? r.calmT + h : 0;
    if (r.calmT > .5 && !r.sw && Math.abs(r.other - r.foot) > .3) r.gather = true; if (r.gather) { const d = r.foot - .13 - r.other; r.other += cl(d, -.9 * h, .9 * h); if (Math.abs(d) < .01) r.gather = false }
    if (Math.abs(r.x - r.foot) > .56) { r.dead = .001; r.dir = Math.sign(r.x - r.foot); r.fall = r.dir * .35; r.fv = r.dir * Math.max(.8, Math.abs(r.v)) }
  };
  const push = (r, dv) => { r.v += dv; r.steps = 0; r.pushed = true; r.calmT = 0 };
  window.__robot = (M, S, dv) => { const r = Robot(); for (let i = 0; i < 480; i++) robotStep(r, M, S, 1 / 240); if (r.dead) return 'fell alone'; push(r, dv); for (let i = 0; i < 1200; i++) robotStep(r, M, S, 1 / 240); return r.dead ? 'fell' : 'stood ' + r.steps };
  const robot = root => {
    const k = ctl(root); let r = Robot(), cam = 0, acc = 0, next = 1.4, poke = null, stood = 0, fell = 0;
    const limb = (c, pts, w, col) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(...p) : c.moveTo(...p)); c.stroke() };
    const knee = (a, b, l) => { const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.min(Math.hypot(dx, dy), 2 * l - .001), h = Math.sqrt(l * l - d * d / 4); return [(a[0] + b[0]) / 2 - dy / d * h, (a[1] + b[1]) / 2 + dx / d * h] };
    const S = run(root, (S, dt) => {
      const { c, W, H } = S, M = k.motors ? +k.motors.value / 100 : .4, I = k.software ? +k.software.value / 100 : .92;
      if (S.mini) { next -= dt; if (next < 0) { push(r, (r.x > cam ? -1 : 1) * .62); next = 3.2; poke = { t: 0, d: r.v > 0 ? 1 : -1 } } }
      acc += dt; while (acc > 1 / 240) { robotStep(r, M, I, 1 / 240); acc -= 1 / 240 }
      if (r.dead > 2.4) { const x = r.x; r = Robot(); r.x = r.foot = r.cp = x; r.other = x - .12 }
      if (r.pushed && k.say) { if (r.dead) { fell++; r.pushed = false; say(k, `<b>It fell${r.steps ? ` after ${r.steps} ${r.steps === 1 ? 'step' : 'steps'}` : ''}.</b> Leave the motors alone, give it better software and push again.`) } else if (r.calmT > .4) { stood++; r.pushed = false; say(k, `<b>It caught itself${r.steps ? ` in ${r.steps} ${r.steps === 1 ? 'step' : 'steps'}` : ' without a step'}.</b> ${M < .5 ? 'Same body, same weak motors.' : 'Now try weaker motors.'}`) } }
      cam += (r.x - cam) * (1 - Math.exp(-dt * 2.4)); const floor = H * (S.mini ? .88 : .93), m = floor / (S.mini ? 1.95 : 1.86), X = x => W / 2 + (x - cam) * m, Y = y => floor - y * m, u = m / 100;
      c.fillStyle = S.mini ? '#cfcdc9' : '#cbc9c5'; c.fillRect(0, floor, W, H - floor); c.fillStyle = '#a9a7a2'; for (let i = Math.floor(cam - W / m) - 1; i < cam + W / m + 1; i += .5) c.fillRect(X(i), floor, 1.5, (i % 1 ? 6 : 12));
      c.save(); if (r.dead) { c.translate(X(r.foot), Y(0)); c.rotate(r.fall - r.dir * .35 * Math.min(1, 1 - r.dead * 0)); c.translate(-X(r.foot), -Y(0)) }
      const lean = cl((r.x - r.cp) * 1.3 + r.v * .12, -.4, .4), hip = [r.x, .84 - Math.min(.07, Math.abs(r.foot - r.other) * .12)], sh = [hip[0] + Math.sin(lean) * .5, hip[1] + Math.cos(lean) * .5], hd = [sh[0] + Math.sin(lean * .5) * .22, sh[1] + .23];
      let a = [r.foot, .07], b = [r.other, .07]; if (r.sw) { const t = r.sw.t, s = t * t * (3 - 2 * t); b = [mix(r.sw.from, r.sw.to, s), .07 + Math.sin(t * Math.PI) * .12] }
      const P = p => [X(p[0]), Y(p[1])], arm = (s) => { const g = s * (r.v * .55 + .1) + lean * 1.4, e = [sh[0] + Math.sin(g) * .27, sh[1] - Math.cos(g) * .27]; return [sh, e, [e[0] + Math.sin(g + .45) * .25, e[1] - Math.cos(g + .45) * .25]].map(P) };
      const leg = (f, col, foot) => { const q = [f[0] - .02, f[1]], kn = knee(hip, q, .43); limb(c, [hip, kn].map(P), 15 * u, col); limb(c, [kn, q].map(P), 11.5 * u, col); limb(c, [[f[0] - .05, .03 + f[1] - .07], [f[0] + .13, .03 + f[1] - .07]].map(P), 6.5 * u, foot); c.fillStyle = '#3b3b3e'; c.beginPath(); c.arc(...P(kn), 4.4 * u, 0, TAU); c.fill() };
      limb(c, arm(-1), 9 * u, '#8f8d88'); leg(b, '#a5a39e', '#2a2a2c'); leg(a, '#fbfaf8', '#121212');
      limb(c, [[hip[0], hip[1] + .06], [mix(hip[0], sh[0], .82), mix(hip[1], sh[1], .82)]].map(P), 27 * u, '#fbfaf8'); limb(c, [hip, [hip[0], hip[1] + .02]].map(P), 19 * u, '#3b3b3e');
      limb(c, [sh, hd].map(P), 8 * u, '#3b3b3e'); limb(c, [hd, [hd[0] + .004, hd[1] + .06]].map(P), 19 * u, '#fbfaf8'); limb(c, [[hd[0] + .05, hd[1] + .035], [hd[0] + .075, hd[1] + .035]].map(P), 9 * u, INK);
      limb(c, arm(1), 9.5 * u, '#efeeea'); c.fillStyle = r.dead ? RED : BLUE; c.beginPath(); c.arc(...P([mix(hip[0], sh[0], .72), mix(hip[1], sh[1], .72)]), 3 * u, 0, TAU); c.fill(); c.restore();
      if (poke) { poke.t += dt * 2.6; const q = 1 - (1 - cl(poke.t)) ** 3, x = X(r.x) - poke.d * mix(1.1, .24, Math.sin(q * Math.PI)) * m, y = Y(1.22); c.globalAlpha = Math.sin(cl(poke.t) * Math.PI); limb(c, [[x - poke.d * 60 * u, y], [x, y]], 7 * u, BLUE); limb(c, [[x - poke.d * 11 * u, y - 11 * u], [x, y], [x - poke.d * 11 * u, y + 11 * u]], 7 * u, BLUE); c.globalAlpha = 1; if (poke.t > 1) poke = null }
    });
    const go = d => { if (r.dead) return; push(r, d * .62); poke = { t: 0, d }; S.wake(6) };
    k.push?.addEventListener('click', () => go(Math.random() < .5 ? -1 : 1)); if (!S.mini) S.cv.addEventListener('pointerdown', e => { const b = S.cv.getBoundingClientRect(); go(e.clientX - b.left < S.W / 2 + (r.x - cam) * 200 ? 1 : -1) });
    for (const n of ['motors', 'software']) k[n]?.addEventListener('input', () => S.wake(4)); S.start();
  };

  /* ---------- EV: drag and rolling resistance decide how far a battery goes ---------- */
  const ev = (shape, kwh, kmh) => { const v = kmh / 3.6, mass = mix(1950, 1330, shape) + kwh * 6, f = .5 * 1.2 * mix(.9, .46, shape) * v * v + mix(.0095, .008, shape) * mass * 9.81, per = f * 1e5 / 3.6e6 / .9 + .55 * 100 / kmh; return { per, km: kwh / per * 100, mass } };
  window.__ev = ev;
  const car = root => {
    const k = ctl(root), at = [0, 0]; let sh = 1, bat = 70, spin = 0, was = [0, 0];
    const boxy = [[-1, .3], [-1, .62], [-.93, .98], [-.55, 1.03], [.12, 1.02], [.42, .7], [.93, .62], [1, .5], [1, .3]], sleek = [[-1, .3], [-.99, .56], [-.72, .66], [-.25, .82], [.1, .8], [.5, .56], [.9, .42], [1, .34], [1, .28]];
    const draw = (S, x, y, L, s, kwh, col, glass) => {
      const { c } = S, h = L * .4, P = boxy.map((p, i) => [x - L / 2 + mix(p[0], sleek[i][0], s) * L / 2, y - mix(p[1], sleek[i][1], s) * h]);
      c.fillStyle = 'rgba(0,0,0,.16)'; c.beginPath(); c.ellipse(x - L / 2, y + 1, L * .52, L * .022, 0, 0, TAU); c.fill();
      c.fillStyle = col; c.beginPath(); c.moveTo(x - L, y - h * .16); P.forEach((p, i) => { const q = P[i + 1]; if (!i) c.lineTo(...p); if (q) c.quadraticCurveTo(...p, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2); else c.lineTo(...p) }); c.lineTo(x, y - h * .14); c.closePath(); c.fill();
      const g = [[-.8, .68], [-.66, .93], [.08, .93], [.33, .68]], gs = [[-.6, .63], [-.24, .75], [.08, .73], [.38, .57]]; c.fillStyle = glass; c.beginPath(); g.forEach((p, i) => c.lineTo(x - L / 2 + mix(p[0], gs[i][0], s) * L / 2, y - mix(p[1], gs[i][1], s) * h)); c.closePath(); c.fill();
      for (const q of [.2, .8]) { c.fillStyle = '#19191b'; c.beginPath(); c.arc(x - L + q * L, y - L * .068, L * .07, 0, TAU); c.fill(); c.strokeStyle = '#d5d3cf'; c.lineWidth = L * .011; for (let i = 0; i < 3; i++) { const a = spin + i * TAU / 6; c.beginPath(); c.moveTo(x - L + q * L - Math.cos(a) * L * .045, y - L * .068 - Math.sin(a) * L * .045); c.lineTo(x - L + q * L + Math.cos(a) * L * .045, y - L * .068 + Math.sin(a) * L * .045); c.stroke() } }
      const n = Math.round(kwh / 10), bw = L * .43 / 12; for (let i = 0; i < n; i++) { c.fillStyle = '#8fe3b4'; c.fillRect(x - L * .715 + i * bw, y - h * .27, bw - 1.5, h * .11) }
    };
    const S = run(root, (S, dt) => {
      const { c, W, H } = S, auto = S.mini ? Math.sin(S.t * .55) * .5 + .5 : 0, ts = k.shape ? +k.shape.value / 100 : auto, tb = k.battery ? +k.battery.value : 70, sp = k.speed ? +k.speed.value : 100;
      sh += (ts - sh) * (1 - Math.exp(-dt * 8)); bat += (tb - bat) * (1 - Math.exp(-dt * 8)); const A = ev(0, 100, sp), B = ev(sh, bat, sp), L = S.mini ? W * .3 : cl(W * .165, 118, 270), pad = S.mini ? 14 : cl(W * .03, 20, 48), left = pad + L, max = 900, X = km => left + km / max * (W - left - pad), size = cl(W * .017, 14, 22);
      [A, B].forEach((e, i) => { const g = calm ? 1 : 1 - Math.exp(-dt * 2.6); at[i] += (e.km - at[i]) * g; const move = X(at[i]) - was[i]; was[i] = X(at[i]); if (i) spin += move / (L * .07) + dt * 6 });
      [H * .44, H * .86].forEach((y, i) => {
        c.fillStyle = '#c3c1bc'; c.fillRect(pad, y, W - 2 * pad, 2); c.font = F(size * .8, 400); c.textAlign = 'center'; for (let q = 0; q <= max; q += S.mini ? 300 : W < 700 ? 200 : 100) { c.fillStyle = '#8c8a85'; c.fillRect(X(q), y, 1.5, 8); if (i) { c.fillStyle = 'rgba(18,18,18,.72)'; c.fillText(q + (q ? '' : ' km'), X(q), y + 8 + size) } }
        const s = i ? sh : 0, x = X(at[i]), top = L * .4 * mix(1.03, .82, s);
        if (!calm) for (let j = 0; j < 7; j++) { const yy = y - top * (.45 + j * .17), n = 26; c.strokeStyle = `rgba(18,18,18,${.3 - j * .032})`; c.lineWidth = 1.3; c.setLineDash([L * .16, L * .1]); c.lineDashOffset = S.t * sp * 2.2 + j * 37; c.beginPath(); for (let q = 0; q <= n; q++) { const u = q / n * 2.1 - .35, xx = x + L * .3 - u * L, body = Math.exp(-(((u - .72) / mix(.46, .52, s)) ** 2)), wake = cl(u - 1.25) * mix(1, .22, s), l = yy - body * top * mix(.62, .4, s) * Math.exp(-j * .2) + Math.sin(u * 13 - S.t * 9 + j * 2) * wake * L * .055; q ? c.lineTo(xx, l) : c.moveTo(xx, l) } c.stroke(); c.setLineDash([]) }
        draw(S, x, y, L, s, i ? bat : 100, i ? BLUE : '#3a3a3d', i ? '#0e2b5e' : '#8d8c89');
        c.fillStyle = INK; c.textAlign = 'left'; const lab = `${Math.round(at[i])} km`, room = W - pad - x; c.font = F(size * (S.mini ? 1.2 : 1.9)); const ww = c.measureText(lab).width; if (room > ww + 20) c.fillText(lab, x + 14, y - L * .1); else { c.textAlign = 'right'; c.fillText(lab, x - L - 14, y - L * .1) }
      });
      if (k.say) { const d = Math.round(B.km - A.km), b = Math.round(100 - tb); say(k, `<b>${Math.round(ev(ts, tb, sp).km)} km on ${tb} kWh</b> at ${ev(ts, tb, sp).per.toFixed(1)} kWh per 100 km. The big SUV gets ${Math.round(A.km)} km from 100 kWh.`); unit(root, 'battery', tb + ' kWh'); unit(root, 'speed', sp + ' km/h'); unit(root, 'shape', ts > .7 ? 'Smooth' : ts > .3 ? 'In between' : 'Boxy') }
    });
    for (const n of ['shape', 'battery', 'speed']) k[n]?.addEventListener('input', () => S.wake(2)); S.start();
  };

  /* ---------- agents: a wall between your computer and the cloud ---------- */
  const JOBS = [['Turn on my playlist', .06], ['Rename 300 downloads', .13], ['What is on my calendar?', .2, 1], ['Dim the lights', .1], ['Find the lease contract', .31, 1], ['Sort these photos', .36, 1], ['Summarise my messages', .43, 1], ['Copy totals to a sheet', .28], ['Draft the weekly report', .52], ['Translate this letter', .48], ['Did the page change?', .24], ['Compare ten contracts', .7], ['Plan a trip across Japan', .77], ['Refactor the whole project', .9], ['Research a new market', .84]], ABLE = .62;
  const agents = root => {
    const k = ctl(root); let wall = .5, at = null, P = [], drag = false;
    const S = run(root, (S, dt) => {
      const { c, W, H } = S, ease = r => calm ? 1 : 1 - Math.exp(-dt * r); wall = S.mini ? .56 + Math.sin(S.t * .5) * .36 : +k.wall.value / 100;
      const up = W < 700 && !S.mini, fs = S.mini ? cl(W * .024, 11.5, 15) : up ? 13 : cl(W * .0122, 14, 20), ph = fs * 2.2, gap = S.mini || up ? 6 : 8, big = S.mini ? 17 : cl(W * .03, 22, 54), pad = S.mini ? 14 : cl(W * .03, 20, 48), jobs = S.mini ? JOBS.filter((_, i) => i % 2 === 0) : up ? JOBS.filter((_, i) => ![3, 7, 9, 11].includes(i)) : JOBS;
      c.font = F(fs, 600); const it = jobs.map(([t, d, priv]) => ({ t, d, priv, away: d >= wall, w: c.measureText(t).width + fs * 1.9 }));
      const flow = (list, width) => { const rows = []; let r = null; for (const p of [...list].sort((a, b) => a.d - b.d)) { if (!r || r.w + p.w > width) rows.push(r = { w: 0, p: [] }); r.p.push(p); r.w += p.w + gap } return rows }, home = it.filter(p => !p.away), sky = it.filter(p => p.away);
      let box; if (up) { const a = flow(home, W - 2 * pad).length, b = flow(sky, W - 2 * pad).length, t = 44, free = H - 2 * t - (a + b) * (ph + gap); const y = t + a * (ph + gap) + free * .5; at = at === null ? y : mix(at, y, ease(9)); box = [[0, 0, W, at], [0, at, W, H - at]] } else { const x = cl(wall * W, Math.min(250, W * .3), W - Math.min(290, W * .34)); at = at === null ? x : mix(at, x, ease(12)); box = [[0, 0, at, H], [at, 0, W - at, H]] }
      c.fillStyle = NIGHT; c.fillRect(...box[1]); let out = sky.length, leak = sky.filter(p => p.priv).length, hard = home.filter(p => p.d > ABLE).length;
      [[home, 'Your computer', INK], [sky, 'The cloud', CHALK]].forEach(([list, name, ink], s) => {
        const [bx, by, bw, bh] = box[s]; c.save(); c.beginPath(); c.rect(...box[s]); c.clip(); c.font = F(big); c.textBaseline = 'top'; c.textAlign = 'left'; c.fillStyle = ink; c.fillText(name, bx + pad, by + 9); c.restore();
        const rows = flow(list, bw - 2 * pad), head = big + 22, y0 = by + head + Math.max(0, bh - head - rows.length * (ph + gap)) * (up ? .3 : .42);
        rows.forEach((r, n) => { let x = bx + pad; r.p.forEach(p => { p.x = x; p.y = y0 + n * (ph + gap); x += p.w + gap }) });
      });
      c.font = F(fs, 600); c.textBaseline = 'middle'; c.textAlign = 'center';
      it.forEach((g, i) => { const p = P[i] ||= { x: g.x, y: g.y }; p.x += (g.x - p.x) * ease(9); p.y += (g.y - p.y) * ease(9); c.fillStyle = g.away ? (g.priv ? '#d43b31' : '#2f2f33') : g.d > ABLE ? '#f1b544' : '#fff'; c.beginPath(); c.roundRect(p.x, p.y, g.w, ph, ph / 2); c.fill(); c.fillStyle = g.away ? '#fff' : INK; c.fillText(g.t, p.x + g.w / 2, p.y + ph / 2 + 1) });
      c.fillStyle = BLUE; up ? c.fillRect(0, at - 1.5, W, 3) : c.fillRect(at - 1.5, 0, 3, H);
      if (!S.mini) { const [x, y] = up ? [W - pad - 22, at] : [at, H - 34]; c.save(); c.translate(x, y); if (up) c.rotate(Math.PI / 2); c.beginPath(); c.arc(0, 0, 22, 0, TAU); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 2.4; c.lineCap = c.lineJoin = 'round'; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * 5, -6); c.lineTo(s * 11, 0); c.lineTo(s * 5, 6); c.stroke() } c.restore() }
      if (k.say) say(k, `<b>${jobs.length - out} stay, ${out} go out.</b> ` + (leak ? `${leak} private ${leak === 1 ? 'thing leaves' : 'things leave'} the house.` : hard ? `Nothing private leaves, but ${hard} ${hard === 1 ? 'job is' : 'jobs are'} too hard for a small local model.` : 'Nothing private leaves, and every job gets a model that can do it.'));
    });
    if (!S.mini) { const set = e => { const b = S.cv.getBoundingClientRect(); k.wall.value = (S.W < 700 ? cl((e.clientY - b.top) / b.height) : cl((e.clientX - b.left) / b.width)) * 100; S.wake(1.5) }; S.cv.style.touchAction = 'pan-y'; S.cv.style.cursor = 'ew-resize'; S.cv.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse' && S.W < 700) return; drag = true; S.cv.setPointerCapture(e.pointerId); set(e) }); S.cv.addEventListener('pointermove', e => drag && set(e)); for (const n of ['pointerup', 'pointercancel']) S.cv.addEventListener(n, () => drag = false); k.wall.addEventListener('input', () => S.wake(1.5)) }
    S.start();
  };

  /* ---------- drones: streets against a straight line ---------- */
  const drone = root => {
    const k = ctl(root); let N = [], cols, rows, hub, home, tour = [], cum = [], mine = 0, T = 0, km = 1, res = {}, seed = 11;
    const path = (a, b) => { const D = N.map(() => 1e9), from = [], Q = new Set([a]); D[a] = 0; while (Q.size) { let u = -1; for (const q of Q) if (u < 0 || D[q] < D[u]) u = q; Q.delete(u); if (u === b) break; for (const v of N[u].n) { const d = D[u] + Math.hypot(N[u].x - N[v].x, N[u].y - N[v].y); if (d < D[v] - 1e-9) { D[v] = d; from[v] = u; Q.add(v) } } } const p = [b]; while (p[0] !== a && from[p[0]] !== undefined) p.unshift(from[p[0]]); return p };
    const plan = () => {
      const n = k.parcels ? +k.parcels.value : 14, r = rng(seed * 7 + 3), all = [home]; let miss = 0; while (all.length < Math.min(n, N.length - 1)) { const q = r() * N.length | 0; if (q !== hub && !all.includes(q) && (N[q].in || ++miss > 900)) all.push(q) }
      let at = hub, left = [...all], stops = 0; tour = [hub]; mine = 0; let before = 0; while (left.length) { left.sort((a, b) => Math.hypot(N[a].x - N[at].x, N[a].y - N[at].y) - Math.hypot(N[b].x - N[at].x, N[b].y - N[at].y)); const g = left.shift(); tour.push(...path(at, g).slice(1)); if (g === home) { mine = tour.length - 1; before = stops } stops++; at = g } tour.push(...path(at, hub).slice(1));
      cum = [0]; for (let i = 1; i < tour.length; i++) cum[i] = cum[i - 1] + Math.hypot(N[tour[i]].x - N[tour[i - 1]].x, N[tour[i]].y - N[tour[i - 1]].y) / km;
      const fly = Math.hypot(N[home].x - N[hub].x, N[home].y - N[hub].y) / km, heavy = k.weight ? +k.weight.value > 3 : false; res = { fly, heavy, flyMin: 1 + fly, flyWh: fly * 2 * 25, vanKm: cum[mine], vanMin: cum[mine] / 25 * 60 + before * 1.5, vanWh: cum.at(-1) * 250 / all.length, n: all.length }; T = 0;
      if (k.say) { const a = res, m = x => Math.max(1, Math.round(x)), wh = x => x < 1000 ? Math.round(x) + ' Wh' : (x / 1000).toFixed(1) + ' kWh'; unit(root, 'weight', (+k.weight.value).toFixed(k.weight.value < 10 ? 1 : 0) + ' kg'); unit(root, 'parcels', n === 1 ? 'Only yours' : n + ' parcels');
        say(k, (heavy ? '<b>Too heavy to fly. It goes by van.</b> ' : `<b>${a.flyMin < a.vanMin ? 'The drone gets there first' : 'The van gets there first'}, and ${a.flyWh < a.vanWh ? 'it' + (a.flyMin < a.vanMin ? '' : ' costs more than flying') + (a.flyMin < a.vanMin ? ' uses less energy' : '') : 'the full van uses less energy'}.</b> `) + (heavy ? '' : `Drone: ${m(a.flyMin)} min, ${wh(a.flyWh)}. `) + `Van: ${m(a.vanMin)} min, ${wh(a.vanWh)}${n > 1 ? ' as your share' : ''}.`) }
    };
    const pos = d => { let i = 1; while (i < cum.length - 1 && cum[i] < d) i++; const a = N[tour[i - 1]], b = N[tour[i]], t = cl((d - cum[i - 1]) / (cum[i] - cum[i - 1] || 1)); return [mix(a.x, b.x, t), mix(a.y, b.y, t)] };
    const S = run(root, (S, dt) => {
      const { c, W, H } = S; if (!N.length) return; T += dt * (calm ? 60 : 1); c.fillStyle = NIGHT; c.fillRect(0, 0, W, H);
      for (let j = 0; j < rows - 1; j++) for (let i = 0; i < cols - 1; i++) { const q = [N[j * cols + i], N[j * cols + i + 1], N[(j + 1) * cols + i + 1], N[(j + 1) * cols + i]], mx = q.reduce((s, p) => s + p.x, 0) / 4, my = q.reduce((s, p) => s + p.y, 0) / 4; c.fillStyle = q[0].park ? '#1b3a29' : q[0].tone; c.beginPath(); q.forEach(p => { const d = Math.hypot(p.x - mx, p.y - my), s = 1 - 5.5 / d; c.lineTo(mx + (p.x - mx) * s, my + (p.y - my) * s) }); c.closePath(); c.fill() }
      const A = N[hub], B = N[home], per = 5.2, dT = res.flyMin / Math.max(res.vanMin, res.flyMin, 1) * per, t = T % (per + 2.2);
      // the van's whole round, brighter up to your door
      c.lineJoin = c.lineCap = 'round'; const line = (a, b, col, w) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); for (let i = a; i <= b; i++) c.lineTo(N[tour[i]].x, N[tour[i]].y); c.stroke() }; line(mine, tour.length - 1, 'rgba(241,181,68,.28)', 2.5); line(0, mine, '#f1b544', 3.5);
      const vT = res.vanMin / Math.max(res.vanMin, res.flyMin, 1) * per, vp = pos(cl(t / vT) * cum[mine]), sz = S.mini ? .8 : 1;
      if (!res.heavy) { c.strokeStyle = '#7fb0ff'; c.lineWidth = 2.5; c.setLineDash([7, 7]); c.beginPath(); c.moveTo(A.x, A.y); c.lineTo(B.x, B.y); c.stroke(); c.setLineDash([]) }
      c.fillStyle = CHALK; c.fillRect(A.x - 9 * sz, A.y - 9 * sz, 18 * sz, 18 * sz); c.strokeStyle = CHALK; c.lineWidth = 3; c.beginPath(); c.arc(B.x, B.y, 9 * sz, 0, TAU); c.fillStyle = NIGHT; c.fill(); c.stroke(); if (!calm) { c.globalAlpha = 1 - (S.t % 1.6) / 1.6; c.beginPath(); c.arc(B.x, B.y, 9 * sz + (S.t % 1.6) * 16, 0, TAU); c.stroke(); c.globalAlpha = 1 }
      if (!S.mini) { c.font = F(16, 600); c.fillStyle = CHALK; c.textBaseline = 'middle'; const tag = (p, s) => { const w = c.measureText(s).width; c.textAlign = p.x + w + 24 > W ? 'right' : 'left'; const x = p.x + (c.textAlign === 'left' ? 18 : -18); c.fillStyle = 'rgba(13,13,14,.86)'; c.fillRect(c.textAlign === 'left' ? x - 5 : x - w - 5, p.y - 13, w + 10, 26); c.fillStyle = CHALK; c.fillText(s, x, p.y + 1) }; tag(A, 'Hub'); tag(B, 'You') }
      c.fillStyle = '#f1b544'; c.beginPath(); c.roundRect(vp[0] - 11 * sz, vp[1] - 7 * sz, 22 * sz, 14 * sz, 4); c.fill();
      if (!res.heavy) { const g = cl(t / dT), x = mix(A.x, B.x, g), y = mix(A.y, B.y, g), lift = Math.sin(cl(g * 1.02) * Math.PI) * 16 * sz; c.fillStyle = 'rgba(0,0,0,.5)'; c.beginPath(); c.ellipse(x, y + 4, 11 * sz, 5 * sz, 0, 0, TAU); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 2.6 * sz; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { c.beginPath(); c.moveTo(x, y - lift); c.lineTo(x + a * 10 * sz, y - lift + b * 7 * sz); c.stroke(); c.beginPath(); c.arc(x + a * 10 * sz, y - lift + b * 7 * sz, 5 * sz, 0, TAU); c.stroke() } c.fillStyle = '#7fb0ff'; c.beginPath(); c.arc(x, y - lift, 5.5 * sz, 0, TAU); c.fill() }
      if (S.mini && t > per + 2) { seed++; const o = home; home = (hub + 7 + (seed * 17) % (N.length - 9)) % N.length; if (home === hub) home = o; plan() }
    });
    S.fit = () => {
      const { W, H } = S, cell = S.mini ? 46 : cl(W / 17, 50, 96), r = rng(5); cols = Math.ceil(W / cell) + 2; rows = Math.ceil(H / cell) + 2; km = cell * 3.4; N = [];
      for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const v = 27 + r() * 13 | 0; N.push({ x: (i - .4) * cell + (r() - .5) * cell * .34 + j * cell * .1, y: (j - .5) * cell + (r() - .5) * cell * .3 + Math.sin(i * .7) * cell * .22, n: [], tone: `rgb(${v},${v},${v + 3})`, park: r() < .06 }); const p = N.at(-1); p.in = p.x > 8 && p.x < W - 8 && p.y > 8 && p.y < H - 8 }
      const join = (a, b) => { if (r() > .13) { N[a].n.push(b); N[b].n.push(a) } }; for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const a = j * cols + i; if (i < cols - 1) join(a, a + 1); if (j < rows - 1) join(a, a + cols) }
      const near = (x, y) => N.reduce((b, p, i) => p.n.length > 1 && Math.hypot(p.x - x, p.y - y) < Math.hypot(N[b].x - x, N[b].y - y) ? i : b, 0); S.near = near; hub = near(W * .12, H * .72); home = near(W * .76, H * .3); if (home === hub) home = near(W * .9, H * .1); plan();
    };
    if (!S.mini) S.cv.addEventListener('pointerdown', e => { const b = S.cv.getBoundingClientRect(), h = S.near(e.clientX - b.left, e.clientY - b.top); if (h !== hub) { home = h; plan(); S.wake(.3) } });
    for (const n of ['parcels', 'weight']) k[n]?.addEventListener('input', () => { plan(); S.wake(.3) }); S.start();
  };

  /* ---------- driving into fog: what the camera sees, what radar sees ---------- */
  const stopIn = v => v * .4 + v * v / 14, safe = d => (-.4 + Math.sqrt(.16 + 4 * Math.max(0, d) / 14)) * 7;
  const drive = root => {
    const k = ctl(root), full = 80 / 3.6; let v = full, z = 0, D = 190, seen = null, wait = 0, done = '', by = '', vis = 45;
    const reset = () => { v = Math.min(full, cap()); D = 190; seen = null; wait = 0; done = '' }, on = n => k[n] ? k[n].getAttribute('aria-pressed') === 'true' : true, cap = () => on('slow') && k.slow ? safe(vis - 6) : full;
    const outcome = () => { const V = +k.fog.value; let q = Math.min(full, on('slow') ? safe(V - 6) : full); return { sees: on('radar') ? Math.max(V, 150) : V, needs: stopIn(q), v: q } };
    const S = run(root, (S, dt) => {
      const { c, W, H } = S, target = k.fog ? +k.fog.value : 42 + Math.sin(S.t * .3) * 14; vis += (target - vis) * (1 - Math.exp(-dt * 6)); const radar = on('radar');
      if (!done) { const range = radar ? 150 : vis; if (seen === null && D < range) { seen = 0; by = D < vis ? 'camera' : 'radar' } if (seen !== null) { seen += dt; if (seen > .4) v = Math.max(0, v - 7 * dt * (by === 'radar' && D > stopIn(v) * 1.5 + 8 ? .35 : 1)) } else v += cl(Math.min(full, cap()) - v, -3 * dt, 3 * dt); D -= v * dt; z += v * dt; if (D <= 0) done = 'hit'; else if (v <= .02 && seen !== null) done = 'ok'; if (done && k.say) say(k, done === 'ok' ? `<b>Stopped ${Math.max(1, Math.round(D))} m short.</b> The ${by} saw the lorry first.` : `<b>Hit at ${Math.round(v * 3.6)} km/h.</b> The camera saw it with ${Math.round(vis)} m to go. Stopping took ${Math.round(stopIn(full))} m.`); if (done === 'hit') { D = 0; v = 0 } }
      else { wait += dt; if (wait > 2.6) reset() }
      const hz = H * (S.mini ? .4 : .3), f = Math.max(H, W * .4) * .95, cam = 1.35, px = (x, d) => W / 2 + x * f / d, py = (y, d) => hz + (cam - y) * f / d, fog = [222, 221, 218], tone = (r, g, b, d) => { const a = Math.exp(-3 * d / vis); return `rgb(${mix(fog[0], r, a) | 0},${mix(fog[1], g, a) | 0},${mix(fog[2], b, a) | 0})` };
      c.fillStyle = BG; c.fillRect(0, 0, W, H); const bands = Array.from({ length: 64 }, (_, i) => 220 * Math.pow(1.6 / 220, i / 63));
      for (let i = 0; i < bands.length - 1; i++) { const a = bands[i], b = bands[i + 1], m = (a + b) / 2, ya = py(0, a), yb = py(0, b) + 1; if (ya > H) break; c.fillStyle = tone(122, 128, 116, m); c.fillRect(0, ya, W, yb - ya); c.fillStyle = tone(52, 53, 56, m); c.beginPath(); c.moveTo(px(-5.4, a), ya); c.lineTo(px(2.4, a), ya); c.lineTo(px(2.4, b), yb); c.lineTo(px(-5.4, b), yb); c.fill() }
      const quad = (x1, x2, d1, d2, col) => { c.fillStyle = col; c.beginPath(); c.moveTo(px(x1, d1), py(0, d1)); c.lineTo(px(x2, d1), py(0, d1)); c.lineTo(px(x2, d2), py(0, d2)); c.lineTo(px(x1, d2), py(0, d2)); c.fill() };
      for (let q = 18; q >= 0; q--) { const d = q * 10 - z % 10 + 2; if (d > 1.7) { quad(-1.62, -1.48, d + 4, Math.max(1.6, d), tone(240, 240, 236, d)); const h = 1; for (const x of [-6.6, 3.5]) { c.fillStyle = tone(250, 250, 248, d); c.fillRect(px(x - .07, d), py(h, d), .14 * f / d, h * f / d); c.fillStyle = tone(210, 60, 45, d); c.fillRect(px(x - .07, d), py(h * .88, d), .14 * f / d, .16 * f / d) } } }
      quad(2.05, 2.18, 160, 1.6, 'rgba(235,235,230,.35)');
      const d = D + 3.4, R = (x1, x2, y1, y2, r, g, b) => { c.fillStyle = tone(r, g, b, d); c.fillRect(px(x1, d), py(y2, d), (x2 - x1) * f / d, (y2 - y1) * f / d) }; if (d < 190) { R(-1.28, 1.24, .75, 3.5, 226, 224, 219); R(-1.28, 1.24, .5, .75, 60, 60, 62); R(-1.1, -.7, 0, .6, 28, 28, 30); R(.66, 1.06, 0, .6, 28, 28, 30); R(-.03, .01, .8, 3.45, 150, 148, 144); const bl = S.t % .9 < .5 ? [255, 150, 30] : [120, 60, 20]; R(-1.2, -.92, .52, .72, ...bl); R(.88, 1.16, .52, .72, ...bl) }
      if (radar && d < 150) { const x = px(0, d), y = py(1.6, d), s = Math.max(16, 1.9 * f / d), p = (S.t * 1.4) % 1; c.strokeStyle = BLUE; c.lineWidth = 2.5; c.strokeRect(x - s, y - s, s * 2, s * 2); if (!calm) { c.globalAlpha = 1 - p; c.strokeRect(x - s * (1 + p * .7), y - s * (1 + p * .7), s * 2 * (1 + p * .7), s * 2 * (1 + p * .7)); c.globalAlpha = 1 } c.font = F(S.mini ? 13 : 17, 600); c.textAlign = 'center'; c.fillStyle = BLUE; if (y - s - 26 > 4) c.fillText(`Radar ${Math.round(D)} m`, x, y - s - 12) }
      if (!S.mini) { const g = c.createLinearGradient(0, H - 90, 0, H); g.addColorStop(0, 'rgba(18,18,18,0)'); g.addColorStop(1, 'rgba(18,18,18,.55)'); c.fillStyle = g; c.fillRect(0, H - 90, W, 90) } c.fillStyle = '#fff'; c.textAlign = 'left'; c.font = F(S.mini ? 22 : cl(W * .035, 32, 62)); c.fillText(`${Math.round(v * 3.6)} km/h`, S.mini ? 14 : cl(W * .03, 20, 48), H - (S.mini ? 14 : 20)); if (done === 'hit') { c.fillStyle = 'rgba(224,72,62,.3)'; c.fillRect(0, 0, W, H) }
    });
    if (k.fog) { const show = () => { const o = outcome(); unit(root, 'fog', k.fog.value + ' m'); say(k, `<b>${o.sees > o.needs + 3.4 ? 'It should stop in time.' : 'It will not stop in time.'}</b> At ${Math.round(o.v * 3.6)} km/h it needs ${Math.round(o.needs)} m, and it can sense ${Math.round(o.sees)} m ahead.`); vis = +k.fog.value; reset(); S.wake(14) }; k.fog.addEventListener('input', show); for (const n of ['radar', 'slow']) k[n].addEventListener('click', () => { k[n].setAttribute('aria-pressed', String(!on(n))); show() }); show() }
    S.start();
  };
  const all = { robot, car, agents, drone, drive }; document.querySelectorAll('[data-idea]').forEach(e => all[e.dataset.idea](e));

  /* the section you are reading, in the side list */
  const links = [...document.querySelectorAll('.article-rail a')], heads = links.map(a => document.getElementById(a.hash.slice(1)));
  if (links.length) { const mark = () => { let n = -1; heads.forEach((h, i) => { if (h.getBoundingClientRect().top < innerHeight * .4) n = i }); links.forEach((a, i) => i === n ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')) }; addEventListener('scroll', mark, { passive: true }); mark() }
})();
