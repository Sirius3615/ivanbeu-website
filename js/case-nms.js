// BetterNMS: rack DC1-A03 from the demo network, drawn live, and a small network whose switches can be unplugged.
(() => {
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, NS = 'http://www.w3.org/2000/svg';
  const el = (n, a = {}, p) => { const e = document.createElementNS(NS, n); for (const k in a) k === 'text' ? e.textContent = a[k] : e.setAttribute(k, a[k]); p?.append(e); return e };

  /* ---------- the rack ---------- */
  const box = document.querySelector('[data-rack]');
  if (box) {
    const U = 46, w = 760, X = 62, IW = w - 2 * X, top = 42, rows = 20, y = u => (top - u) * U, info = document.querySelector('[data-rack-info]'), idle = info.innerHTML;
    const s = el('svg', { viewBox: `0 0 ${w} ${rows * U}`, class: 'rack-svg', role: 'img', 'aria-label': 'Front of rack DC1-A03 with a patch panel cabled to a switch, storage and backup' }); box.append(s);
    for (let u = top; u > top - rows; u--) { el('line', { x1: 0, x2: w, y1: y(u) + U, y2: y(u) + U, class: 'rack-line' }, s); for (const x of [X / 2, w - X / 2]) el('text', { x, y: y(u) + U / 2 + 5, class: 'rack-u', text: u }, s) }
    const unit = (u, n, fill, name, sub, led) => { const g = el('g', { class: 'rack-dev' }, s); el('rect', { x: X, y: y(u) + 1.5, width: IW, height: n * U - 3, rx: 7, fill }, g); const c = y(u) + n * U / 2; if (led) el('circle', { cx: X + 17, cy: c - (sub ? 8 : 0), r: 4.5, class: 'led' }, g); if (name) el('text', { x: X + (led ? 32 : 14), y: c - (sub ? 3 : -5), class: 'rack-name', text: name }, g); if (sub) el('text', { x: X + 14, y: c + 15, class: 'rack-sub', text: sub }, g); return g };
    const ports = [], port = (g, x, yy, ww, h, n, fill, id) => { const p = el('g', { class: 'port' }, g); el('rect', { x, y: yy, width: ww, height: h, rx: 2.5, fill }, p); el('text', { x: x + ww / 2, y: yy + h / 2 + 4, class: 'port-n', text: n }, p); const l = el('rect', { x: x + 3, y: yy + 3, width: ww - 6, height: 2.6, rx: 1, class: 'act' }, p); p._ = { x: x + ww / 2, y0: yy, y1: yy + h, l, id }; ports.push(p); return p };
    unit(42, 1, '#1a2726', 'FT-A03-TOP', 'MPO trunk tray to Row B');
    const panel = unit(41, 1, '#1b1b1c', 'PP-A03-01'), PP = Array.from({ length: 24 }, (_, i) => port(panel, X + 104 + i * 22, y(41) + 6, 20, U - 12, i + 1, '#2b2b2e', ['PP-A03-01', i + 1]));
    unit(40, 1, '#101012', 'CM-A03-01');
    const sw = unit(39, 1, '#0a7fc2', 'nyc-dc1-tor-a3', 'Cisco C9300-48P', true), SW = Array.from({ length: 48 }, (_, i) => port(sw, X + 176 + (i % 24) * 17.6, y(39) + 4 + (i / 24 | 0) * 20, 16, 18, i + 1, '#0b3852', ['nyc-dc1-tor-a3', i + 1]));
    unit(38, 1, '#101012', 'CM-A03-02');
    const oob = unit(37, 1, '#6d35d8', 'nyc-dc1-oob-01', 'MikroTik CRS326', true); for (let i = 0; i < 24; i++) port(oob, X + 176 + i * 18.9, y(37) + 7, 17, U - 14, i + 1, '#241447', ['nyc-dc1-oob-01', i + 1]);
    const p2 = unit(36, 1, '#1b1b1c', 'PP-A03-02'); for (let i = 0; i < 24; i++) port(p2, X + 104 + i * 22, y(36) + 6, 20, U - 12, i + 1, '#2b2b2e', ['PP-A03-02', i + 1]);
    unit(35, 4, '#07895f', 'nyc-dc1-san-01', 'NetApp AFF A400 controller shelf', true); unit(31, 4, '#20272c', 'nyc-dc1-bkp-01', 'PowerProtect DD6900', true); unit(27, 2, '#1d1b1b', 'Spares Shelf', 'Optics and patch leads');
    const blank = unit(25, 3, '#18171b'); void blank;
    // 18 patch leads, panel jack to switch port
    const to = [1, 2, 3, 4, 5, 6, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19], col = ['#2aa5f0', '#a06bff', '#2aa5f0', '#a06bff', '#a06bff', '#2aa5f0', '#ff9d2e', '#ff9d2e', '#ff9d2e', '#a06bff', '#2aa5f0', '#ff9d2e', '#2aa5f0', '#2aa5f0', '#2aa5f0', '#ff9d2e', '#22c17c', '#a06bff'];
    const desk = ['door controller', 'wall outlet', 'printer', 'IP phone', 'kiosk', 'door controller', 'POS terminal', 'kiosk', 'access point', 'IP phone', 'camera', 'wall outlet', 'printer', 'IP phone', 'kiosk', 'camera', 'uplink', 'access point'];
    const leads = to.map((n, i) => { const a = PP[i]._, b = SW[n - 1]._, h = y(40) + 9 + (i * 7) % 28, r = 6, d = Math.sign(b.x - a.x) || 1; const p = el('path', { d: `M${a.x} ${a.y1 - 4}V${h - r}Q${a.x} ${h} ${a.x + d * r} ${h}H${b.x - d * r}Q${b.x} ${h} ${b.x} ${h + r}V${b.y0 + 6}`, stroke: col[i], class: 'lead-c', pathLength: 1 }, s); if (!calm) p.style.animationDelay = .5 + i * .09 + 's'; const o = { p, a: PP[i], b: SW[n - 1], i, n }; o.a._.o = o.b._.o = o; return o });
    const focus = o => { box.classList.toggle('is-tracing', !!o); leads.forEach(l => { const k = l === o; l.p.classList.toggle('on', k); l.a.classList.toggle('on', k); l.b.classList.toggle('on', k) }); if (o) { leads.forEach(l => l.p.style.animation = 'none'); s.append(o.p); info.innerHTML = `<b>PP-A03-01, jack ${String(o.i + 1).padStart(2, '0')}</b><span>to nyc-dc1-tor-a3, GigabitEthernet1/0/${o.n}</span><span>${desk[o.i]}, 1 Gbps, up</span>` } else info.innerHTML = idle };
    const hit = e => { const p = e.target.closest?.('.port')?._; if (p?.o) return focus(p.o); const q = leads.find(l => l.p === e.target); if (q) return focus(q); focus(null) };
    s.addEventListener('pointermove', hit); s.addEventListener('pointerdown', hit); s.addEventListener('pointerleave', () => focus(null));
    if (!calm) { let on = true; new IntersectionObserver(e => on = e[0].isIntersecting).observe(s); const live = ports.filter(p => p._.o || p._.id[0] === 'nyc-dc1-oob-01' || (p._.id[0] === 'nyc-dc1-tor-a3' && p._.id[1] % 5)); setInterval(() => { if (on && !document.hidden) for (let i = 0; i < 16; i++) live[Math.random() * live.length | 0]._.l.classList.toggle('lit') }, 110) }
  }

  /* ---------- pull a plug ---------- */
  const net = document.querySelector('[data-outage]');
  if (net) {
    const N = [{ id: 'core-sw-01', x: 500, y: 60, p: null }], add = (id, x, y, p) => N.push({ id, x, y, p });
    [['nyc-dst-01', 170], ['bk-dst-01', 500], ['qns-dst-01', 830]].forEach(([d, x]) => { add(d, x, 215, 'core-sw-01'); for (let i = 0; i < 4; i++) { const a = d.replace('dst-01', 'acc-0' + (i + 1)), ax = x - 120 + i * 80; add(a, ax, 370, d); for (let j = 0; j < 3; j++) add(`${a}-ap${j + 1}`, ax - 22 + j * 22, 480, a) } });
    const by = Object.fromEntries(N.map(n => [n.id, n])), kids = id => N.filter(n => n.p === id), below = id => kids(id).flatMap(k => [k, ...below(k.id)]), depth = (a, b) => { let d = 0, n = by[a]; while (n && n.id !== b) { n = by[n.p]; d++ } return d };
    const s = el('svg', { viewBox: '0 0 1000 520', class: 'net-svg' }); net.querySelector('.net-map').append(s);
    N.forEach(n => { if (n.p) { const q = by[n.p]; n.l = el('path', { d: `M${q.x} ${q.y}C${q.x} ${(q.y + n.y) / 2} ${n.x} ${(q.y + n.y) / 2} ${n.x} ${n.y}`, class: 'net-link' }, s) } });
    let down = null; const said = net.querySelector('.net-out'), start = said.innerHTML;
    const paint = () => {
      const lost = down ? below(down) : []; N.forEach(n => { n.g.classList.toggle('down', n.id === down); n.g.classList.toggle('lost', lost.includes(n)); n.l?.classList.toggle('lost', n.id === down || lost.includes(n)); if (n.g.tabIndex === 0) n.g.setAttribute('aria-pressed', String(n.id === down)) });
      if (!down) return void (said.innerHTML = start); const far = Math.max(0, ...lost.map(n => depth(n.id, down)));
      said.innerHTML = `<div class="net-raw"><b>${lost.length + 1} alerts</b><p>What a plain monitor sends</p><ul>${[by[down], ...lost].slice(0, 7).map(n => `<li>Down: ${n.id}</li>`).join('')}${lost.length > 6 ? `<li>and ${lost.length - 6} more</li>` : ''}</ul></div><div class="net-one"><b>1 incident</b><p>What BetterNMS sends</p><div class="incident"><i></i><strong>Device unreachable</strong><span>${down}</span><span>${lost.length} more behind ${down} (${far === 1 ? '1 hop' : `1 to ${far} hops`})</span><button type="button">Acknowledge and plug it back in</button></div></div>`;
      said.querySelector('button').onclick = () => { down = null; paint() };
    };
    N.forEach(n => { const big = n.y < 400, g = n.g = el('g', { class: 'net-node' + (big ? ' big' : ''), transform: `translate(${n.x} ${n.y})` }, s); if (big) { const w = n.y < 100 ? 150 : n.y < 300 ? 130 : 70; el('rect', { x: -w / 2, y: -20, width: w, height: 40, rx: 8 }, g); el('text', { y: 5, text: n.y < 300 ? n.id : n.id.split('-').slice(1).join('-') }, g); g.setAttribute('role', 'button'); g.setAttribute('aria-label', 'Unplug ' + n.id); g.tabIndex = 0; const go = () => { down = down === n.id ? null : n.id; paint() }; g.addEventListener('click', go); g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go() } }) } else el('circle', { r: 7 }, g) });
    window.__nms = id => { down = id; paint() };
  }
})();
