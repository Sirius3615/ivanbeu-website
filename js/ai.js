// "Skilled with AI": a job runs along circuit traces to the right model, gets checked, and ships.
const root = document.querySelector('.route');
if (root) {
  const JOBS = [
    'Build this feature across the whole app',
    'Find out why this test fails',
    'Compare three ways to solve this',
    'Read this long datasheet',
    'Sort notes that should stay private',
  ];
  const NS = 'http://www.w3.org/2000/svg';
  const svg = root.querySelector('svg');
  const job = root.querySelector('.route-job');
  const text = job.querySelector('p');
  const done = root.querySelector('.route-done');
  const tools = [...root.querySelectorAll('.route-tools button')];
  const pause = root.querySelector('.route-pause');
  const still = matchMedia('(prefers-reduced-motion:reduce)');
  const stacked = matchMedia('(max-width:1000px)');
  const make = (tag, cls) => { const el = document.createElementNS(NS, tag); el.setAttribute('class', cls); return el; };

  // Every trace exists twice: a dim one that is always there, and a lit one on top.
  const base = make('g', 'base'), lit = make('g', 'lit');
  svg.append(base, lit);
  const traces = tools.map(() => ['in', 'out'].map(() => {
    const t = { dim: make('path', 'trace'), pad: make('circle', 'pad'), lit: make('path', 'trace') };
    t.pad.setAttribute('r', 3.5);
    base.append(t.dim, t.pad); lit.append(t.lit);
    return t;
  }));

  // A 45-degree bend like a board trace; falls back to a chamfered corner when space is short.
  function bend(x0, y0, x1, y1) {
    const dy = y1 - y0, d = Math.abs(dy), s = Math.sign(dy), m = (x0 + x1) / 2;
    if (d < 1) return `M${x0} ${y0}H${x1}`;
    if (x1 - x0 > d + 20) return `M${x0} ${y0}H${m - d / 2}L${m + d / 2} ${y1}H${x1}`;
    const c = Math.min(12, d / 2);
    return `M${x0} ${y0}H${m - c}L${m} ${y0 + s * c}V${y1 - s * c}L${m + c} ${y1}H${x1}`;
  }

  function layout() {
    const o = root.getBoundingClientRect();
    const box = el => { const r = el.getBoundingClientRect(); return { l: r.left - o.left, r: r.right - o.left, t: r.top - o.top, b: r.bottom - o.top, y: (r.top + r.bottom) / 2 - o.top }; };
    const j = box(job), e = box(done);
    tools.forEach((tool, i) => {
      const t = box(tool), [a, b] = traces[i];
      const rail = 14, c = 10;
      const din = stacked.matches ? `M${j.l + rail} ${j.b}V${t.y - c}L${j.l + rail + c} ${t.y}H${t.l}` : bend(j.r, j.y, t.l, t.y);
      const dout = stacked.matches ? `M${t.r} ${t.y}H${e.r - rail - c}L${e.r - rail} ${t.y + c}V${e.t}` : bend(t.r, t.y, e.l, e.y);
      a.dim.setAttribute('d', din); a.lit.setAttribute('d', din);
      b.dim.setAttribute('d', dout); b.lit.setAttribute('d', dout);
      a.pad.setAttribute('cx', t.l); a.pad.setAttribute('cy', t.y);
      b.pad.setAttribute('cx', t.r); b.pad.setAttribute('cy', t.y);
      for (const p of [a, b]) { p.len = p.lit.getTotalLength(); p.lit.style.strokeDasharray = `${p.len} ${p.len}`; }
    });
  }

  let run = 0, current = 0, paused = false, seen = false;
  const wait = ms => new Promise(r => setTimeout(r, ms));

  function clear() {
    for (const pair of traces) for (const p of pair) { p.lit.getAnimations().forEach(a => a.cancel()); p.lit.classList.remove('on'); }
    tools.forEach(t => { t.classList.remove('on'); t.setAttribute('aria-pressed', 'false'); });
    done.classList.remove('on');
  }
  function finish(i) {
    clear();
    text.textContent = JOBS[i];
    traces[i].forEach(p => p.lit.classList.add('on'));
    tools[i].classList.add('on'); tools[i].setAttribute('aria-pressed', 'true');
    done.classList.add('on');
  }
  function draw(p) {
    p.lit.classList.add('on');
    return p.lit.animate({ strokeDashoffset: [p.len, 0] }, { duration: 620, easing: 'cubic-bezier(.5,0,.2,1)' }).finished.catch(() => {});
  }

  async function play(i) {
    const id = ++run, live = () => id === run;
    current = i;
    if (still.matches) return finish(i);
    clear();
    tools[i].setAttribute('aria-pressed', 'true');
    for (let n = 1; n <= JOBS[i].length; n++) {
      text.textContent = JOBS[i].slice(0, n);
      await wait(17); if (!live()) return;
    }
    await wait(220); if (!live()) return;
    await draw(traces[i][0]); if (!live()) return;
    tools[i].classList.add('on');
    await wait(820); if (!live()) return;
    await draw(traces[i][1]); if (!live()) return;
    done.classList.add('on');
    await wait(1900); if (!live()) return;
    if (!paused && seen) play((i + 1) % JOBS.length);
  }

  function setPaused(on) {
    paused = on;
    pause.textContent = on ? 'Play' : 'Pause';
    if (on) { run++; finish(current); } else play((current + 1) % JOBS.length);
  }

  tools.forEach((tool, i) => tool.addEventListener('click', () => play(i)));
  pause.addEventListener('click', () => setPaused(!paused));
  const motion = () => { pause.hidden = still.matches; run++; finish(current); if (!still.matches && seen && !paused) play(current); };
  still.addEventListener('change', motion);

  new ResizeObserver(layout).observe(root);
  document.fonts?.ready.then(layout);
  layout();
  motion();
  root.classList.add('ready');

  // Run only while it is on screen.
  new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting === seen) return;
    seen = entry.isIntersecting;
    if (still.matches || paused) return;
    if (seen) play(current); else { run++; finish(current); }
  }, { threshold: .25 }).observe(root);
}
