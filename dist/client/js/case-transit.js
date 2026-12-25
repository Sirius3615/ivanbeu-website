// The hero: TransitWatch's own 3D model of Split (four pictures) with every bus of the day's timetable driving over it.
(() => {
  const root = document.querySelector('[data-city]'), D = window.SPLIT;
  if (!root || !D) return;
  const $ = s => root.querySelector(s), cv = $('canvas'), c = cv.getContext('2d'), range = $('input'), hist = $('.city-hist'), hc = hist.getContext('2d');
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), sm = x => x * x * (3 - 2 * x);
  // the clock in Split, wherever the visitor is
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Zagreb', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date()).map(p => [p.type, p.value]));
  const bit = parts.weekday === 'Sat' ? 2 : parts.weekday === 'Sun' ? 4 : 1, dayName = { 1: 'weekday', 2: 'Saturday', 4: 'Sunday' }[bit];
  // sunrise and sunset for Split today, in local minutes
  const now = new Date(), doy = Math.floor((now - new Date(now.getFullYear(), 0, 0)) / 864e5), dec = -.4093 * Math.cos(2 * Math.PI * (doy + 10) / 365), lat = 43.51 * Math.PI / 180;
  const half = Math.acos(cl(-Math.tan(lat) * Math.tan(dec), -1, 1)) * 720 / Math.PI, off = Math.round((new Date(now.toLocaleString('en-US', { timeZone: 'Europe/Zagreb' })) - new Date(now.toLocaleString('en-US', { timeZone: 'UTC' }))) / 6e4);
  const B = 2 * Math.PI * (doy - 81) / 364, noon = 720 - 4 * 16.44 + off - (9.87 * Math.sin(2 * B) - 7.53 * Math.cos(B) - 1.5 * Math.sin(B)), rise = noon - half, set = noon + half;
  const daylight = t => sm(cl((t - rise + 25) / 60)) * (1 - sm(cl((t - set + 35) / 60)));

  const trips = [];
  D.lines.forEach(l => l.d.forEach(d => {
    d.line = l; d.cum = [0];
    for (let i = 2; i < d.p.length; i += 2) d.cum.push(d.cum[d.cum.length - 1] + Math.hypot(d.p[i] - d.p[i - 2], d.p[i + 1] - d.p[i - 1]));
    d.t.forEach(t => { if (t[1] & bit) trips.push({ d, t: t[0], a: t[2] || 0, b: t[3] ?? d.o[d.o.length - 1] }) });
  }));
  const seek = (a, x) => { let lo = 0, hi = a.length - 1; while (hi - lo > 1) { const m = lo + hi >> 1; a[m] <= x ? lo = m : hi = m } return lo };
  const at = (d, m) => {                                    // metres on the ground, m minutes after the first stop
    const i = seek(d.o, m), s = d.s[i] + (d.s[i + 1] - d.s[i]) * cl((m - d.o[i]) / ((d.o[i + 1] - d.o[i]) || 1)), j = seek(d.cum, s), u = cl((s - d.cum[j]) / ((d.cum[j + 1] - d.cum[j]) || 1));
    return [d.p[j * 2] + (d.p[j * 2 + 2] - d.p[j * 2]) * u, d.p[j * 2 + 1] + (d.p[j * 2 + 3] - d.p[j * 2 + 1]) * u];
  };
  const out = t => { const r = []; for (const x of trips) for (const m of [t - x.t, t - x.t + 1440]) if (m >= x.a && m < x.b) r.push([x, m]); return r };
  const busy = Array.from({ length: 144 }, (_, i) => out(i * 10 + 5).length), top = Math.max(...busy);

  let W, H, M, k, ox, oy, iw, ih, dpr, net = document.createElement('canvas'), dark = 1, on = true, hot = null, ptr = null;
  let t = +parts.hour * 60 + +parts.minute, play = !calm;
  if (busy[Math.floor(t / 10)] < 8) t = 7 * 60 + 10;         // at night the streets are empty, so start with the morning
  const px = (x, z) => { const w = M[3] * x + M[11] * z + M[15]; if (w < 60) return null; return [((M[0] * x + M[8] * z + M[12]) / w * .5 + .5) * iw * k + ox, (.5 - (M[1] * x + M[9] * z + M[13]) / w * .5) * ih * k + oy] };
  const route = (g, d) => { g.beginPath(); let pen = false; for (let i = 0; i < d.p.length; i += 2) { const q = px(d.p[i], d.p[i + 1]); if (!q) { pen = false; continue } pen ? g.lineTo(...q) : g.moveTo(...q); pen = true } };
  const size = () => {
    const r = cv.getBoundingClientRect(), tall = innerWidth <= 760; W = r.width; H = r.height; dpr = Math.min(devicePixelRatio || 1, 2);
    [iw, ih] = tall ? [860, 1529] : [2200, 1238]; M = D.cams[tall ? 'p' : 'w']; k = Math.max(W / iw, H / ih); ox = (W - iw * k) / 2; oy = (H - ih * k) * .5;
    for (const e of [cv, net]) { e.width = W * dpr; e.height = H * dpr }
    const g = net.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.lineJoin = 'round'; g.lineWidth = 1.3;
    D.lines.forEach(l => l.d.forEach(d => { g.strokeStyle = l.n; route(g, d); g.stroke() }));
    const h = hist.getBoundingClientRect(); hist.width = h.width * dpr; hist.height = h.height * dpr;
  };
  const clock = $('.city-clock'), note = $('.city-note'), btn = $('button'), tip = $('.city-tip');
  const label = () => { btn.textContent = play ? 'Pause' : 'Play' };
  const draw = () => {
    const day = daylight(t); dark = 1 - day; root.style.setProperty('--day', day.toFixed(3)); document.body.classList.toggle('city-day', day > .5 && scrollY < root.offsetHeight - 60);
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H); c.globalAlpha = .34 + .2 * day; c.drawImage(net, 0, 0, W, H);
    const L = out(t); let near = null, best = 26; c.lineCap = 'round';
    if (hot) { c.globalAlpha = 1; c.strokeStyle = hot.d.line.n; c.lineWidth = 3; route(c, hot.d); c.stroke() }
    for (const [x, m] of L) {
      const q = px(...at(x.d, m)); if (!q || q[0] < -20 || q[0] > W + 20) continue;
      c.strokeStyle = c.fillStyle = x.d.line.n; let p = q;
      for (let i = 1; i <= 7; i++) { const b = Math.max(x.a, m - i * .22), n = px(...at(x.d, b)); if (!n) break; c.globalAlpha = (1 - i / 8) * .8; c.lineWidth = 3.4 - i * .3; c.beginPath(); c.moveTo(...p); c.lineTo(...n); c.stroke(); p = n }
      c.globalAlpha = 1; c.beginPath(); c.arc(q[0], q[1], hot === x ? 7 : 4.2, 0, 7); c.fill(); c.lineWidth = 1.5; c.strokeStyle = day > .5 ? '#121212' : '#fff'; c.stroke();
      if (ptr) { const e = Math.hypot(q[0] - ptr[0], q[1] - ptr[1]); if (e < best) { best = e; near = x } }
      x.q = q;
    }
    if (ptr) hot = near; if (hot && !L.some(e => e[0] === hot)) hot = null;
    tip.hidden = !hot; if (hot) { tip.textContent = `${hot.d.line.c} to ${hot.d.to}`; tip.style.transform = `translate(${cl(hot.q[0], 90, W - 90)}px,${hot.q[1] - 18}px) translate(-50%,-100%)` }
    const mm = Math.floor(t) % 1440; clock.textContent = String(mm / 60 | 0).padStart(2, '0') + ':' + String(mm % 60).padStart(2, '0');
    note.textContent = `${L.length} ${L.length === 1 ? 'bus' : 'buses'} out, by the ${dayName} timetable`; if (document.activeElement !== range || play) range.value = mm; range.setAttribute('aria-valuetext', `${clock.textContent}, ${L.length} buses`);
    const w = hist.width, h = hist.height, s = w / 144; hc.clearRect(0, 0, w, h); hc.fillStyle = day > .5 ? '#121212' : '#f3f2ef';
    busy.forEach((n, i) => { const y = Math.max(2 * dpr, n / top * h); hc.globalAlpha = i * 10 <= t ? 1 : .32; hc.fillRect(i * s, h - y, s * .62, y) });
  };
  let last = 0; const tick = n => { requestAnimationFrame(tick); const dt = Math.min(.05, (n - last) / 1000); last = n; if (!on || !W) return; if (play && !(hot && ptr)) t = (t + dt * 1.1) % 1440; else if (play) t = (t + dt * .25) % 1440; draw() };
  range.addEventListener('input', () => { t = +range.value; play = false; label(); draw() });
  btn.addEventListener('click', () => { play = !play; label() });
  root.addEventListener('pointermove', e => { const r = cv.getBoundingClientRect(); ptr = e.target.closest('.city-bar') ? null : [e.clientX - r.left, e.clientY - r.top] });
  root.addEventListener('pointerdown', e => { const r = cv.getBoundingClientRect(); if (!e.target.closest('.city-bar')) ptr = [e.clientX - r.left, e.clientY - r.top] });
  root.addEventListener('pointerleave', () => { ptr = null; hot = null });
  new IntersectionObserver(e => { on = e[0].isIntersecting; if (!on) document.body.classList.remove('city-day') }).observe(root);
  new ResizeObserver(() => { size(); draw() }).observe(cv); size(); label(); root.classList.add('is-on'); requestAnimationFrame(tick);
  window.__city = v => { t = v; play = false; draw() };
})();
