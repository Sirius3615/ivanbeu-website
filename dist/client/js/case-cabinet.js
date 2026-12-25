// Cabinet Planner: one cabinet you can resize, turn and take apart, with the cut list written as you drag.
(() => {
  const root = document.querySelector('[data-cabinet]'); if (!root) return;
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, world = root.querySelector('.cab-world'), stage = root.querySelector('.cab-stage'), list = root.querySelector('tbody'), sum = root.querySelector('.cab-sum');
  const inp = Object.fromEntries([...root.querySelectorAll('input')].map(e => [e.name, e])), T = 18;
  let rx = -13, ry = -34, tx = rx, ty = ry, apart = 0, goal = 0, parts = [], drag = null, on = true, touched = false;
  const faces = ['front', 'back', 'left', 'right', 'top', 'bottom'];
  const make = (key, color) => { const e = document.createElement('div'); e.className = 'panel ' + (color || ''); e.innerHTML = faces.map(f => `<i class="${f}"></i>`).join(''); world.append(e); return { key, e } };
  // x right, y down, z to the viewer; the last three numbers say which way a part leaves when taken apart
  const plan = () => {
    const w = +inp.w.value, h = +inp.h.value, d = +inp.d.value, n = +inp.s.value, door = w > 600 ? 2 : 1, r = [];
    r.push(['side', T, h, d, -(w - T) / 2, 0, 0, -1, 0, 0], ['side', T, h, d, (w - T) / 2, 0, 0, 1, 0, 0]);
    r.push(['top', w - 2 * T, T, d, 0, -(h - T) / 2, 0, 0, -1, 0], ['bottom', w - 2 * T, T, d, 0, (h - T) / 2, 0, 0, 1, 0]);
    for (let i = 1; i <= n; i++) r.push(['shelf', w - 2 * T, T, d - 20, 0, -h / 2 + T + (h - 2 * T) * i / (n + 1), -8, 0, (i - (n + 1) / 2) * .35, 0]);
    r.push(['back', w - 4, h - 4, 4, 0, 0, -d / 2 - 2, 0, 0, -1.25]);
    const dw = (w - 2 - door * 2) / door; for (let i = 0; i < door; i++) r.push(['door', dw, h - 4, T, (i - (door - 1) / 2) * (dw + 2), 0, d / 2 + T / 2 + 2, 0, 0, 1.5]);
    return { w, h, d, n, door, r, dw };
  };
  let P;
  const build = () => {
    P = plan(); while (parts.length > P.r.length) parts.pop().e.remove(); P.r.forEach((r, i) => { if (parts[i]?.key !== r[0]) { parts[i]?.e.remove(); parts[i] = make(r[0], r[0]) } });
    const { w, h, d, n, door, dw } = P, row = [['Side', 2, h, d, 2 * h], ['Top and bottom', 2, w - 2 * T, d, 2 * (w - 2 * T)], ...(n ? [['Shelf', n, w - 2 * T, d - 20, n * (w - 2 * T)]] : []), ['Door', door, h - 4, Math.round(dw), door * 2 * (h - 4 + dw)], ['Back, 4 mm', 1, h - 4, w - 4, 0]];
    list.innerHTML = row.map(([a, q, x, y]) => `<tr><td>${a}</td><td>${q}</td><td>${x} × ${y} mm</td></tr>`).join('');
    const area = row.slice(0, -1).reduce((s, r) => s + r[1] * r[2] * r[3], 0) / 1e6, edge = row.reduce((s, r) => s + r[4], 0) / 1000;
    sum.textContent = `${area.toFixed(2)} m² of 18 mm board and ${edge.toFixed(1)} m of edge banding`;
    for (const k in inp) root.querySelector(`output[for=cab-${k}]`).textContent = inp[k].value + (k === 's' ? '' : ' mm');
  };
  const place = () => {
    const box = stage.getBoundingClientRect(), k = Math.min(box.width / 1560, box.height / 1230) * (1 - apart * .2);
    world.style.transform = `translate3d(${box.width / 2}px,${box.height * .51}px,0) scale3d(${k},${k},${k}) rotateX(${rx}deg) rotateY(${ry}deg)`;
    P.r.forEach(([key, w, h, d, x, y, z, a, b, c], i) => { const e = parts[i].e, g = apart * 250; e.style.cssText = `--w:${w}px;--h:${h}px;--d:${d}px;transform:translate3d(${x + a * g}px,${y + b * g}px,${z + c * g}px)` });
  };
  const btn = root.querySelector('button'); btn.addEventListener('click', () => { goal = goal ? 0 : 1; btn.textContent = goal ? 'Put it together' : 'Take it apart'; if (calm) { apart = goal; place() } });
  for (const k in inp) inp[k].addEventListener('input', () => { build(); place() });
  stage.addEventListener('pointerdown', e => { drag = [e.clientX, e.clientY]; touched = true; stage.setPointerCapture(e.pointerId) });
  stage.addEventListener('pointermove', e => { if (!drag) return; ty += (e.clientX - drag[0]) * .35; tx = Math.max(-60, Math.min(25, tx - (e.clientY - drag[1]) * .25)); drag = [e.clientX, e.clientY]; if (calm) { rx = tx; ry = ty; place() } });
  for (const n of ['pointerup', 'pointercancel']) stage.addEventListener(n, () => drag = null);
  build(); place(); new ResizeObserver(place).observe(stage); new IntersectionObserver(e => on = e[0].isIntersecting).observe(stage);
  if (!calm) { let last = 0; const tick = n => { requestAnimationFrame(tick); const dt = Math.min(.05, (n - last) / 1000); last = n; if (!on) return; const k = 1 - Math.exp(-dt * 7), sway = touched ? 0 : Math.sin(n / 2600) * 7; rx += (tx - rx) * k; ry += (ty + sway - ry) * k; apart += (goal - apart) * (1 - Math.exp(-dt * 5)); place() }; requestAnimationFrame(tick) }
})();
