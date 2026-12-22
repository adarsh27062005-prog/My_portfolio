import { inView } from '../stage';

/**
 * A string chart, the drawing railways use to plan traffic: time runs to the right, distance runs up, one line per train.
 * `jam` goes from 0 (clean run) to 1 (pileup). Changing the right decision is the only way to bring it back to 0.
 */
export function mount(el: HTMLElement, reduced: boolean) {
  const svg = el.querySelector<SVGSVGElement>('[data-chart]')!, verdict = el.querySelector<HTMLElement>('[data-verdict]')!, btns = [...el.querySelectorAll<HTMLButtonElement>('[data-i]')];
  const small = matchMedia('(max-width:820px)'); let slim = small.matches;
  const X = (t: number) => slim ? 14 + t * 13.6 : 12 + t * 26, foot = () => slim ? 560 : 610, Y = (s: number) => foot() - s * (slim ? 122 : 134), TICKS = 45, stations = ['', '', 'Vadodara', '', ''], NS = 'http://www.w3.org/2000/svg';
  const make = (tag: string, at: Record<string, string | number>, text?: string) => { const n = document.createElementNS(NS, tag); for (const k in at) n.setAttribute(k, String(at[k])); if (text) n.textContent = text; svg.append(n); return n; };
  let ghost: SVGElement[] = [], lines: SVGElement[] = [], label: SVGElement, dot: SVGElement;
  // start tick, minutes held at Vadodara in the jam, knock-on hold one station later
  const trains = [[1, 12.5, 0], [5, 10.6, 1.4], [9, 8.6, 2.6], [13, 6.4, 3.6], [17, 4.2, 4.4], [21, 2, 5]], hop = 4.6, dwell = .7;
  const build = () => {
    svg.replaceChildren(); svg.setAttribute('viewBox', slim ? '0 0 640 600' : '0 0 1200 660');
    for (let s = 0; s < 5; s++) make('line', { x1: X(0), x2: X(TICKS), y1: Y(s), y2: Y(s), stroke: 'var(--ink)', 'stroke-width': s === 2 ? 3 : 1.5, 'stroke-opacity': s === 2 ? 1 : .28 });
    make('text', { x: X(0), y: Y(2) - 13, 'text-anchor': 'start', fill: 'var(--ink)', 'font-weight': 600 }, stations[2]);
    // Marks from the project's own log: the decision at turn 1, flagged at tick 20, visible at tick 30.
    const mark = (t: number, a: string, color: string) => { make('line', { x1: X(t), x2: X(t), y1: 34, y2: foot() + 12, stroke: color, 'stroke-width': 2.5, 'stroke-dasharray': '2 7', 'stroke-linecap': 'round' }); make('text', { x: X(t), y: 22, 'text-anchor': 'middle', fill: 'var(--ink)' }, a); };
    mark(20, slim ? 'named' : 'named at tick 20', 'var(--blue)'); mark(30, slim ? 'pileup' : 'pileup at tick 30', 'var(--red)');
    ghost = trains.map(() => make('polyline', { fill: 'none', stroke: 'var(--blue)', 'stroke-width': 3, 'stroke-dasharray': '1 9', 'stroke-linecap': 'round' }));
    lines = trains.map((_, i) => make('polyline', { fill: 'none', stroke: i ? 'var(--ink)' : 'var(--red)', 'stroke-width': i ? 5.5 : 11, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }));
    label = make('text', { fill: 'var(--ink)', 'font-weight': 640 }, '12658'); dot = make('circle', { r: 12, fill: '#fff', stroke: 'var(--red)', 'stroke-width': 6 });
  };
  const path = (i: number, jam: number, until: number) => {
    const [t0, h2, h3] = trains[i], pts: [number, number][] = [[t0 - 1, 0]]; let t = t0 - 1;
    for (let s = 1; s < 5; s++) { t += hop; pts.push([t, s]); t += dwell + (s === 2 ? h2 * jam : s === 3 ? h3 * jam : 0); pts.push([t, s]); }
    const out: [number, number][] = []; for (let k = 0; k < pts.length; k++) { const [a, sa] = pts[k]; if (a <= until) out.push(pts[k]); else { if (k) { const [b, sb] = pts[k - 1], f = (until - b) / (a - b); if (f > 0) out.push([until, sb + (sa - sb) * f]); } break; } }
    return out.map(([x, y]) => `${X(Math.min(x, TICKS)).toFixed(1)},${Y(y).toFixed(1)}`).join(' ');
  };
  let jam = 1, now = TICKS, raf = 0; const seen = inView(svg);
  const draw = () => { trains.forEach((_, i) => { lines[i].setAttribute('points', path(i, jam, now)); ghost[i].setAttribute('points', jam > .02 ? path(i, 0, now) : ''); }); const at = X(trains[0][0] - 1 + hop * 2 + dwell); dot.setAttribute('cx', String(at)); dot.setAttribute('cy', String(Y(2))); dot.setAttribute('opacity', now > trains[0][0] + hop * 2 ? '1' : '0'); label.setAttribute('x', String(X(.4))); label.setAttribute('y', String(foot() + 34)); };
  build(); small.addEventListener('change', () => { slim = small.matches; build(); draw(); });   // a turned tablet gets the chart for its new width
  const run = (from: number, to: number, ms: number, done?: () => void) => { cancelAnimationFrame(raf); if (reduced) { jam = to; now = TICKS; draw(); done?.(); return; } const t0 = performance.now(), go = (t: number) => { const k = seen.on ? Math.min(1, (t - t0) / ms) : 1; now = TICKS * k; jam = from + (to - from) * k; draw(); if (k < 1) raf = requestAnimationFrame(go); else done?.(); }; raf = requestAnimationFrame(go); };
  const say = ['No change. The speed limit at the turnout was right, and the trains still bunch at Vadodara.', 'Found it. Send 12658 to Platform 6 instead of 3 and the crew handover clears. The pileup never forms.', 'No change. The signals only passed on a plan that was already wrong.', 'No change. The crew was late because the platform was wrong.', 'No change. Rebooking came after the damage was done.'];
  btns.forEach((b, i) => { if (i === 1) b.dataset.true = ''; b.addEventListener('click', () => { btns.forEach(x => x.setAttribute('aria-pressed', String(x === b))); verdict.textContent = 'Replaying the morning.'; run(i === 1 ? 0 : 1, i === 1 ? 0 : 1, 1900, () => verdict.textContent = say[i]); }); });
  if (reduced) { draw(); verdict.textContent = 'Six trains, one pileup. Which decision caused it?'; return; }
  now = 0; draw(); new IntersectionObserver(([e], io) => { if (!e.isIntersecting) return; io.disconnect(); run(1, 1, 3000, () => verdict.textContent = 'Six trains, one pileup. Which decision caused it?'); }, { threshold: .4 }).observe(svg);
}
