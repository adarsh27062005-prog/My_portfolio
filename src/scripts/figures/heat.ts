import { inView } from '../stage';

/** One plant's heat over twelve days. The blue band is what is usual here; red is what the band cannot explain. */
export function mount(el: HTMLElement, reduced: boolean) {
  const q = <T extends Element>(s: string) => el.querySelector<T>(s)!, plot = q<HTMLElement>('[data-plot]'), pass = q<HTMLElement>('[data-pass]'), say = q<HTMLElement>('[data-say]');
  const N = 480, Y = (v: number) => 300 - v * 300, rnd = (i: number) => { const s = Math.sin(i * 127.1) * 43758.5453; return s - Math.floor(s); };
  const smooth = (i: number) => { const a = Math.floor(i), f = i - a; return rnd(a) + (rnd(a + 1) - rnd(a)) * f * f * (3 - 2 * f); };
  const bump = (x: number, c: number, a: number, w1: number, w2: number) => { const d = x - c; return a * Math.exp(-(d * d) / (2 * (d < 0 ? w1 * w1 : w2 * w2))); };
  const mid = [...Array(N + 1)].map((_, i) => .2 + .055 * Math.sin(i / N * Math.PI * 24) + .02 * Math.sin(i / N * 7)), hi = mid.map(v => v + .06), lo = mid.map(v => v - .06);
  const v = mid.map((m, i) => { const x = i / N; return m + (smooth(i * .55) - .5) * .07 + bump(x, .705, .66, .013, .034) + bump(x, .755, .2, .012, .03); });
  const pt = (i: number, y: number) => `${(i / N * 1000).toFixed(1)} ${Y(y).toFixed(1)}`, line = (a: number[]) => a.map((y, i) => pt(i, y)), draw = (s: string, d: string) => q<SVGPathElement>(s).setAttribute('d', d);
  draw('[data-band]', 'M' + line(hi).join('L') + 'L' + line(lo).reverse().join('L') + 'Z');
  draw('[data-hot]', 'M' + line(v.map((y, i) => Math.max(y, hi[i]))).join('L') + 'L' + line(hi).reverse().join('L') + 'Z');
  draw('[data-line]', 'M' + line(v).join('L'));
  let W = plot.clientWidth, w = 0, words = '';   // widths are read when they change, not on every frame
  const set = (x: number) => {
    x = Math.min(.985, Math.max(.015, x)); const i = Math.round(x * N), fire = v[i] > hi[i] + .05, now = fire ? `Fire: ${(v[i] / mid[i]).toFixed(1)} times the usual heat` : 'Normal for this plant';
    pass.style.setProperty('--x', String(x)); pass.style.setProperty('--y', String(1 - v[i]));
    if (now !== words) { pass.dataset.state = fire ? 'fire' : 'ok'; say.textContent = words = now; w = say.offsetWidth; }
    pass.style.setProperty('--lx', `${Math.max(0, Math.min(W - w, x * W - w / 2)) - x * W}px`);   // the label never leaves the page
  };
  let at = reduced ? .705 : .06, touched = false; set(at);
  new ResizeObserver(() => { W = plot.clientWidth; w = say.offsetWidth; set(at); }).observe(plot);
  plot.addEventListener('pointermove', e => { touched = true; const r = plot.getBoundingClientRect(); set(at = (e.clientX - r.left) / r.width); });
  if (reduced) return;
  const seen = inView(plot);   // scrolled past: the pass goes straight to the fire and rests
  new IntersectionObserver(([e], io) => {
    if (!e.isIntersecting) return; io.disconnect(); const t0 = performance.now();
    const go = (t: number) => { if (touched) return; const k = seen.on ? Math.min(1, (t - t0) / 3600) : 1, s = k < .5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2; set(at = .06 + s * .648); if (k < 1) requestAnimationFrame(go); };
    requestAnimationFrame(go);
  }, { threshold: .55 }).observe(plot);
}
