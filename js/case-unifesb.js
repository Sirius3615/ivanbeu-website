// UniFesb: a phone balanced on a fingertip, a hand that shows each part of the app, and a crowd graph you can vote on.
(() => {
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];

  /* the phone lands on the fingertip, then keeps its balance: a spring pulls it upright, the pointer pushes it over */
  const stage = $('[data-balance]'), phone = stage?.querySelector('.palm-phone'), palm = stage?.querySelector('.palm');
  if (stage && !calm) {
    let a = 26, v = 0, y = innerWidth <= 1000 ? -45 : -125, vy = 0, landed = false, lean = 0, on = false, last = 0, t0 = 0, drag = null;
    const tick = n => {
      requestAnimationFrame(tick); if (on) t0 ||= n; const dt = Math.min(.033, (n - last) / 1000 || .016); last = n; if (!on || n - t0 < 250) return; phone.style.opacity = 1;
      if (!landed) { vy += 330 * dt; y += vy * dt; a += (0 - a) * dt * 4.2; if (y >= 0) { landed = true; y = 0; v = -34 } }
      else if (drag) { a += (drag.a - a) * (1 - Math.exp(-dt * 16)); v = (drag.a - a) * 4 }
      else { v += (-46 * (a - lean - Math.sin(n / 1300) * .8) - 3.1 * v) * dt; a += v * dt }
      const dip = landed ? Math.min(1.4, Math.abs(v) * .02) : 0;
      phone.style.transform = `translate3d(0,${y + dip}%,0) rotate(${a}deg)`; palm.style.transform = `translate3d(0,${dip}%,0) rotate(${a * .035}deg)`;
    };
    addEventListener('pointermove', e => { if (drag) drag.a = Math.max(-34, Math.min(34, drag.a0 + (e.clientX - drag.x) * .12)); else if (e.pointerType === 'mouse') lean = (e.clientX / innerWidth - .5) * 11 }, { passive: true });
    phone.addEventListener('pointerdown', e => { if (landed) { drag = { x: e.clientX, a0: a, a }; e.preventDefault() } });
    for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => drag = null);
    phone.style.opacity = 0; phone.style.transition = 'opacity .25s';
    new IntersectionObserver(e => { on = e.at(-1).isIntersecting; if (!on && t0 && !landed) { landed = true; y = a = v = 0; phone.style.transform = '' } }, { threshold: .3 }).observe(stage); requestAnimationFrame(tick);
  }

  /* the tour: the screen in the hand follows the text */
  const tour = $('[data-tour]');
  if (tour) {
    const steps = $$('[data-tour] .tour-step'), shots = $$('[data-tour] .grip-screen img'), box = $('.grip'), fit = () => box.style.setProperty('--k', box.clientWidth / 731);
    new ResizeObserver(fit).observe(box); fit();
    const show = i => { steps.forEach((s, j) => s.classList.toggle('is-on', j === i)); shots.forEach((s, j) => { s.classList.toggle('is-on', j === i); s.classList.toggle('is-past', j < i) }) };
    let cur = -1; const pick = () => { const m = innerHeight * (innerWidth <= 760 ? .78 : .5); let b = 0; steps.forEach((s, i) => { if (s.getBoundingClientRect().top < m) b = i }); if (b !== cur) show(cur = b) };
    addEventListener('scroll', pick, { passive: true }); addEventListener('resize', pick); pick();
  }

  /* the crowd graph: votes bend the curve around "now", as they do in the app */
  const crowd = $('[data-crowd]');
  if (crowd) {
    const base = [.12, .16, .3, .42, .36, .28, .24, .3, .46, .52, .44, .4, .62, .9, .96, .82, .7, .86, .92, .74, .5, .38, .3, .26, .34, .52, .58, .44, .3, .2], now = 18, bars = crowd.querySelector('.crowd-bars'), say = crowd.querySelector('.crowd-say');
    let push = 0, votes = [0, 0];
    bars.innerHTML = base.map(() => '<i></i>').join('');
    const paint = () => { const h = base.map((b, i) => Math.max(.06, Math.min(1, b + push * Math.exp(-((i - now) ** 2) / 14)))); [...bars.children].forEach((e, i) => { e.style.height = h[i] * 100 + '%'; e.style.background = h[i] > .72 ? '#e0483e' : h[i] > .45 ? '#f0a020' : '#23a559'; e.style.opacity = i < now ? .34 : 1; e.classList.toggle('now', i === now) });
      const s = h[now]; say.textContent = (s > .72 ? 'Now: crowded' : s > .45 ? 'Now: busy' : 'Now: quiet') + (votes[0] + votes[1] ? `, after ${votes[0] + votes[1]} ${votes[0] + votes[1] === 1 ? 'report' : 'reports'}` : ', forecast only') };
    crowd.querySelectorAll('button').forEach((b, i) => b.addEventListener('click', () => { votes[i]++; push = Math.max(-.85, Math.min(.5, push + (i ? -.2 : .2))); paint() })); paint();
  }
})();
