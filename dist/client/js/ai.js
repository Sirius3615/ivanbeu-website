// AI section: replays one real agent run (UniFesb, 26 December 2026) from its commit history.
// Times and branches are the repository's own; messages are shortened and in English.
const run = document.querySelector('.run');
if (run) {
  const LANES = [
    ['Home and widgets', ['9:39 The room stands out on the class card', '9:42 Schedule widget shows only what is left today', '9:43 Live Activity puts the room first', '9:52 One line for how old the data is', '9:52 Pages close with the same round button', '9:56 Student centre news as one big card', '10:09 New canteen widget with today’s dishes', '13:56 Two rooms on two lines, course names in full', '14:06 Review: honest messages in the canteen widget']],
    ['Timetable', ['9:45 Bigger course name and room in the week grid', '10:06 The optimiser’s offer is one row that opens', '10:06 Structured changes, free day card, undo', '14:01 Review: change notices repeat when needed']],
    ['Class details', ['9:59 One page of facts first, attendance as marks', '13:56 Month shows full days and exams', '14:06 Review: stricter matching of class records']],
    ['Tasks and notes', ['9:54 Late tasks and note links as plain functions', '9:54 Colour only for how soon a task is due', '9:57 Quick new dates under a late task', '10:03 A reminder chip while typing', '10:05 The line under the title follows the tab', '10:09 Clean note previews with check boxes', '13:54 Check lines become tasks, with tests', '13:58 Readable colour on the course chip', '14:06 Review: finished rows, notices and times']],
    ['Cards and focus', ['9:45 Decks right under today, nearest exam first', '9:47 Practice says it is practice', '9:50 A deck finds its exam in the timetable', '9:58 Pause and finish on the Lock Screen', '10:00 Daily goal as a dashed line in the chart', '13:56 Review: practice never moves a card’s schedule']],
    ['Jobs and receipts', ['9:44 Receipts show the part you paid', '9:46 Job card puts the title first', '9:51 One button that does what the ad asks', '13:51 Contracts by year, paid and not yet paid', '14:00 Review: receipts, jobs and contracts']],
    ['Grades and canteen', ['9:41 New course posts first', '9:43 “What if I get…?” shows both averages', '9:47 Exam dates on one timeline', '9:59 Free study seats first', '10:03 Clear sentences on the crowd card', '10:07 Test day asks the server for that day', '13:59 Review: grades and study seats']],
  ];
  const AFTER = [
    [.78, '14:08', 'Merge', 'All seven branches joined'],
    [.8, '14:30', 'Check', 'Four agents review the merged app'],
    ['14:37', 'Check', 'Review findings fixed across every tab', 1],
    ['14:42', 'Check', 'Share and close in one toolbar', 1],
    ['14:52', 'Check', 'Same time format when focus is paused', 1],
    [1, '20:15', 'Main', 'Merged to main'],
  ];
  // Clock minutes → position. The hours between phases are cut out.
  const SPANS = [[574, 610, 0, .46], [830, 847, .48, .66], [847, 849, .66, .78], [870, 895, .8, .92], [1214, 1215, .92, 1]];
  const mins = t => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
  const place = m => { const s = SPANS.find(s => m >= s[0] && m <= s[1]); return s[2] + (m - s[0]) / (s[1] - s[0]) * (s[3] - s[2]); };
  const clock = u => { const s = SPANS.find(s => u <= s[3]); const m = Math.round(s[0] + Math.max(0, u - s[2]) / (s[3] - s[2]) * (s[1] - s[0])); return `${String(m / 60 | 0).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };

  const chart = run.querySelector('.run-chart'), lanesEl = run.querySelector('.run-lanes'), svg = chart.querySelector('svg');
  const logEl = run.querySelector('.run-log'), range = run.querySelector('input'), button = run.querySelector('button'), time = run.querySelector('.run-time');
  const agentsEl = run.querySelector('[data-agents]'), commitsEl = run.querySelector('[data-commits]');
  const el = (tag, cls, parent, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; parent?.append(e); return e; };
  const pct = n => `${n * 100}%`;

  const events = [], segments = [], dots = [], bars = [];
  function segment(bar, from, to, cls, text) {
    const s = el('div', `seg ${cls}`, bar); s.style.left = pct(from); s.style.width = pct(to - from);
    segments.push({ from, to, fill: el('i', '', s, text) });
  }
  LANES.forEach(([name, commits], n) => {
    const lane = el('div', 'lane', lanesEl); el('span', '', lane, name);
    const bar = el('div', 'bar', lane); bars.push(bar);
    let last = -1; const row = commits.map(c => {
      const at = c.indexOf(' '), t = c.slice(0, at); let msg = c.slice(at + 1);
      const review = msg.startsWith('Review: '); if (review) { msg = msg.slice(8); msg = msg[0].toUpperCase() + msg.slice(1); }
      last = Math.max(place(mins(t)), last + .012);
      return { u: last, t: t.padStart(5, '0'), who: review ? `${name}, review` : name, msg, commit: 1, review };
    });
    const built = row.filter(e => e.u < .47), later = row.filter(e => e.u >= .47);
    segment(bar, 0, built.at(-1).u + .008, 'build');
    segment(bar, .48, later.at(-1).u + .008, 'review');
    for (const e of row) { const d = el('b', e.review ? 'dot check' : 'dot', bar); d.style.left = pct(e.u); dots.push({ u: e.u, el: d }); }
    events.push(...row);
    if (n === 3) { segment(bar, .8, .92, 'review main', '4 agents'); segment(bar, .925, 1, 'build main', 'Main'); }
  });
  for (const a of AFTER) typeof a[0] === 'number'
    ? events.push({ u: a[0], t: a[1], who: a[2], msg: a[3] })
    : events.push({ u: place(mins(a[0])), t: a[0], who: a[1], msg: a[2], commit: 1 });
  events.sort((a, b) => a.u - b.u);
  const rows = Array.from({ length: 4 }, () => { const li = el('li', '', logEl); return [el('time', '', li), el('b', '', li), el('span', '', li), li]; });
  const head = el('div', 'playhead', lanesEl);

  // Seven branches joining one line, bent at 45 degrees like board traces.
  const NS = 'http://www.w3.org/2000/svg';
  const traces = LANES.map(() => ['dim', 'lit'].map(c => { const p = document.createElementNS(NS, 'path'); p.setAttribute('class', c); return p; }));
  traces.forEach(t => svg.append(t[0])); traces.forEach(t => svg.append(t[1]));
  function layout() {
    const o = chart.getBoundingClientRect(), r = bars.map(b => b.getBoundingClientRect());
    const X = u => r[0].left - o.left + u * r[0].width, y = r.map(b => (b.top + b.bottom) / 2 - o.top), y1 = y[3], x1 = X(.8);
    traces.forEach((pair, i) => {
      const from = segments.filter(s => s.fill.closest('.bar') === bars[i])[1].to, x0 = X(from), y0 = y[i], d = Math.abs(y1 - y0), s = Math.sign(y1 - y0);
      const end = x1 - 12, fits = Math.max(y1 - y[0], y[6] - y1) < end - X(.67), c = Math.min(10, d / 2);
      const path = !d ? `M${x0} ${y0}H${x1}` : fits ? `M${x0} ${y0}H${end - d}L${end} ${y1}H${x1}` : `M${x0} ${y0}H${end - 2 * c}L${end - c} ${y0 + s * c}V${y1 - s * c}L${end} ${y1}H${x1}`;
      for (const p of pair) p.setAttribute('d', path);
      pair.len = pair[1].getTotalLength(); pair[1].style.strokeDasharray = pair.len;
    });
    head.style.setProperty('--x', `${r[0].left - lanesEl.getBoundingClientRect().left}px`); head.style.setProperty('--w', `${r[0].width}px`);
    render(u, true);
  }

  let u = 1, shown = -1;
  function render(next, force) {
    u = next;
    for (const s of segments) s.fill.style.clipPath = `inset(0 ${100 - Math.min(1, Math.max(0, (u - s.from) / (s.to - s.from))) * 100}% 0 0 round 7px)`;
    for (const d of dots) d.el.classList.toggle('on', u >= d.u);
    const joined = Math.min(1, Math.max(0, (u - .67) / .13));
    for (const t of traces) t[1].style.strokeDashoffset = (t.len || 0) * (1 - joined);
    head.style.setProperty('--u', u);
    range.value = u; time.textContent = clock(u); range.setAttribute('aria-valuetext', clock(u));
    const n = events.filter(e => e.u <= u + 1e-6).length;
    if (n === shown && !force) return;
    shown = n;
    agentsEl.textContent = u >= .8 ? 18 : u >= .48 ? 14 : 7;
    commitsEl.textContent = events.slice(0, n).filter(e => e.commit).length;
    rows.forEach(([t, who, msg, li], i) => {
      const e = events[n - rows.length + i];
      t.textContent = e?.t ?? ''; who.textContent = e?.who ?? ''; msg.textContent = e?.msg ?? '';
      li.classList.toggle('now', i === rows.length - 1);
    });
  }

  const LENGTH = 17000, still = matchMedia('(prefers-reduced-motion:reduce)');
  let playing = false, before = 0;
  function tick(now) {
    if (!playing) return;
    render(Math.min(1, u + Math.min(100, now - before) / LENGTH)); before = now;
    if (u >= 1) return stop();
    requestAnimationFrame(tick);
  }
  function label() { button.textContent = playing ? 'Pause' : u >= 1 ? 'Replay' : 'Play'; }
  function play() { if (u >= 1) render(0); playing = true; before = performance.now(); label(); requestAnimationFrame(tick); }
  function stop() { playing = false; label(); }

  button.addEventListener('click', () => playing ? stop() : play());
  range.addEventListener('input', () => { const v = +range.value; stop(); render(v); label(); });
  new ResizeObserver(layout).observe(chart);
  document.fonts?.ready.then(layout);
  layout(); label();
  run.classList.add('ready');

  // Starts once, the first time it is properly in view; waits while it is off screen.
  let started = false, held = false;
  if (!still.matches) {
    render(0); label();
    new IntersectionObserver(([e]) => {
      if (e.isIntersecting && (!started || held)) { started = true; held = false; play(); }
      else if (!e.isIntersecting && playing) { held = true; stop(); }
    }, { threshold: .35 }).observe(chart);
  }
}

const model = document.querySelector('.model');
if (model && !matchMedia('(prefers-reduced-motion:reduce)').matches) {
  model.classList.add('wait');
  const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { model.classList.remove('wait'); io.disconnect(); } }, { threshold: .4 });
  io.observe(model);
}
