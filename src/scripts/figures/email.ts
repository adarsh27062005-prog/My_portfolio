/** Every phrase is one piece of the bar. Red ones raise the score, blue ones lower it, and a struck phrase drops out. */
export function mount(el: HTMLElement) {
  const words = [...el.querySelectorAll<HTMLButtonElement>('[data-mail] button')], bar = el.querySelector<HTMLElement>('[data-bar]')!, n = el.querySelector<HTMLElement>('[data-n]')!, say = el.querySelector<HTMLElement>('[data-say]')!;
  const w = words.map(b => +b.dataset.w!), BASE = -1.7, off = new Set<number>(); let shown = 98.4, raf = 0;
  words.forEach((b, i) => { b.style.setProperty('--tint', w[i] > 0 ? 'var(--red)' : 'var(--blue)'); b.style.setProperty('--a', Math.min(62, 10 + Math.abs(w[i]) * 28) + '%'); });
  const segs = words.map((b, i) => { const s = document.createElement('i'); s.className = w[i] > 0 ? 'up' : 'dn'; bar.append(s); return s; });
  // Pointing at a phrase lights up its piece of the bar.
  words.forEach((b, i) => { for (const [e, on] of [['pointerenter', true], ['focus', true], ['pointerleave', false], ['blur', false]] as const) b.addEventListener(e, () => segs[i].toggleAttribute('data-on', on)); });
  const order = [...w.keys()].sort((a, b) => Math.abs(w[a]) - Math.abs(w[b]));       // smallest at the outside, biggest at the meeting point
  const draw = () => {
    const W = bar.clientWidth, on = (i: number) => !off.has(i), up = order.filter(i => w[i] > 0), dn = order.filter(i => w[i] < 0), sum = (a: number[]) => a.filter(on).reduce((s, i) => s + Math.abs(w[i]), 0);
    const U = sum(up), D = sum(dn) + .8, meet = W * (.06 + .88 * U / (U + D + 1.6)), lap = 9; let x = -16;
    for (const i of up) { const wd = on(i) && U ? (meet + 16) * Math.abs(w[i]) / U : 0; segs[i].style.width = (wd ? wd + lap : 0) + 'px'; segs[i].style.transform = `translateX(${x}px)`; x += wd; }
    x = W + 16; for (const i of dn) { const wd = on(i) ? (W + 16 - meet - lap) * Math.abs(w[i]) / (D - .8 || 1) : 0; segs[i].style.width = (wd ? wd + lap : 0) + 'px'; segs[i].style.transform = `translateX(${x - wd}px)`; x -= wd; }
    const z = BASE + w.reduce((s, v, i) => s + (on(i) ? v : 0), 0) * .78, goal = 100 / (1 + Math.exp(-z)), from = shown, t0 = performance.now(); cancelAnimationFrame(raf);
    say.textContent = goal > 80 ? 'phishing. MITRE technique T1566.002, a spearphishing link.' : goal > 45 ? 'phishing. A person should read this one.' : 'phishing. This one reads like ordinary mail.';
    const go = (t: number) => { const k = Math.min(1, (t - t0) / 500); shown = from + (goal - from) * (1 - (1 - k) ** 3); n.textContent = shown.toFixed(1) + '%'; if (k < 1) raf = requestAnimationFrame(go); }; raf = requestAnimationFrame(go);
  };
  words.forEach((b, i) => b.addEventListener('click', () => { off.has(i) ? off.delete(i) : off.add(i); b.setAttribute('aria-pressed', String(off.has(i))); draw(); }));
  draw(); new ResizeObserver(draw).observe(bar);
}
