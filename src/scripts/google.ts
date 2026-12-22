import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import spots from '../data/gdots.json';
import { moment, tabbed, whenPinned, wipe } from './stage';

const COL = ['#EA4335', '#4285F4', '#FBBC05', '#34A853'], GREY = '#D3D6DB', ALL = 4000, IN = spots.length, span = (p: number, a: number, b: number) => Math.min(1, Math.max(0, (p - a) / (b - a)));
const rnd = (i: number, k: number) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };

/** 4,000 dots, one per application. 3,750 are drawn once and only fade; the other 250 take Google's colours and fly into the G. */
export function googleScene(reduced: boolean) {
  const root = document.querySelector<HTMLElement>('[data-google]'); if (!root || reduced) return;
  const $ = <T extends HTMLElement>(s: string) => root.querySelector<T>(s)!, stage = $('[data-stage]');
  const field = $<HTMLCanvasElement>('[data-field]'), dots = $<HTMLCanvasElement>('[data-dots]'), g = dots.getContext('2d')!, bars = [...root.querySelectorAll<HTMLElement>('[data-bar]')], say = $('[data-say]'), count = $('[data-count]'), num = $('[data-n]'), word = $('[data-w]'), mine = $('[data-mine]');
  const ease = gsap.parseEase('power2.inOut'), out = gsap.parseEase('power3.out'), D = Math.min(devicePixelRatio || 1, 2);
  let W = 0, H = 0, r0 = 3, r1 = 11, from: number[][] = [], to: number[][] = [], live = false, p = 0, ready = false, near = false, raf = 0, mx = -999, my = -999, tx = -999, ty = -999, push = 0, hot = 0, wide = 0, job = 0;
  const me = spots.reduce((b, s, i) => Math.hypot(s[0] - .93, s[1] - .47) < Math.hypot(spots[b][0] - .93, spots[b][1] - .47) ? i : b, 0);   // the end of the bar

  const own = spots.map((_, i) => [rnd(i, 2) * .13, rnd(i, 3) * .13, rnd(i, 4) - .5]);   // when each dot lights up, when it leaves, how its path bends

  const size = () => {
    if (!ready || !live) return; W = stage.clientWidth; H = stage.clientHeight; for (const c of [field, dots]) { c.width = Math.round(W * D); c.height = Math.round(H * D); } g.setTransform(D, 0, 0, D, 0, 0);
    const slim = W <= 820, x0 = slim ? 0 : W * .455, y0 = slim ? say.offsetTop + say.offsetHeight + 16 : 0, w = W - x0, h = H - y0;
    // The smallest grid with room for 4,000, dropped evenly down to exactly 4,000.
    let gap = Math.sqrt(w * h / ALL), nx = 0, ny = 0; for (;; gap *= .998) { nx = Math.floor(w / gap); ny = Math.floor(h / gap); if (nx * ny >= ALL) break; } r0 = gap * .2; const extra = nx * ny - ALL, cells: number[][] = [];
    for (let i = 0; i < nx * ny; i++) { if (Math.floor((i + 1) * extra / (nx * ny)) > Math.floor(i * extra / (nx * ny))) continue; cells.push([x0 + (i % nx + .5) * w / nx, y0 + (Math.floor(i / nx) + .5) * h / ny]); }
    const luck = cells.map((_, i) => rnd(i, 1)), order = cells.map((_, i) => i).sort((a, b) => luck[a] - luck[b]), chosen = new Set(order.slice(0, IN)), f = field.getContext('2d')!; f.setTransform(D, 0, 0, D, 0, 0); f.clearRect(0, 0, W, H); f.fillStyle = GREY;
    // One path per dot, because a single path of 3,750 dots takes the GPU far longer. 500 at a time, so that no frame has to wait for all of them.
    const grey = cells.filter((_, i) => !chosen.has(i)), mark = ++job; let done = 0;
    const some = () => { if (mark !== job) return; for (const end = Math.min(grey.length, done + 500); done < end; done++) { f.beginPath(); f.arc(grey[done][0], grey[done][1], r0, 0, 7); f.fill(); } if (done < grey.length) setTimeout(some); }; some();
    const room = h - (H - count.offsetTop) - 26, S = slim ? Math.min(W * .74, room) : Math.min(W * .4, H * .64), cx = slim ? W / 2 : W * .72, cy = slim ? y0 + 13 + room / 2 : H * .475;   // on a phone the G stands between the buttons and the counter
     r1 = S * .0194;
    to = spots.map(([x, y]) => [cx + (x - .5) * S, cy + (y - .5) * S]); const free = order.slice(0, IN).map(i => cells[i]);
    // Pair each dot with a place on its own side, so the paths fan in and hardly cross.
    const key = (q: number[]) => Math.atan2(q[1] - cy, q[0] - cx), a = to.map((_, i) => i).sort((i, j) => key(to[i]) - key(to[j])), b = free.map((_, i) => i).sort((i, j) => key(free[i]) - key(free[j])); from = []; a.forEach((i, k) => { from[i] = free[b[k]]; }); wide = mine.offsetWidth; draw();
    // A canvas is only created by its first drawing. That happens here, two screens early, and not when the dots appear.
    if (p < .1) { g.fillStyle = GREY; g.beginPath(); g.arc(x0 + 20, y0 + 20, 6, 0, 7); g.fill(); requestAnimationFrame(() => requestAnimationFrame(draw)); }
  };
  const draw = () => {
    if (!ready || !live) return; g.clearRect(0, 0, W, H); if (p < .1) { mine.style.opacity = '0'; return; } const seen = span(p, .17, .24), lift = out(span(p, .84, .92)); g.globalAlpha = seen; const buckets = COL.map(() => new Path2D()), grey = new Path2D(); let hx = 0, hy = 0, hr = 0;
    for (let i = 0; i < IN; i++) {
      const [a, b, c] = own[i], lit = span(p, .3 + a, .33 + a), k = ease(span(p, .5 + b, .7 + b)), [x, y] = from[i], [u, v] = to[i], s = Math.sin(k * Math.PI) * 60 * c;
      let X = x + (u - x) * k - (v - y) * s / 400, Y = y + (v - y) * k + (u - x) * s / 400; const r = r0 * (1 + lit * .9 + Math.sin(lit * Math.PI) * 1.2) * (1 - k) + r1 * k;
      if (push > .01) { const dx = X - mx, dy = Y - my, d = Math.hypot(dx, dy) || 1, q = Math.max(0, 1 - d / 120); X += dx / d * q * q * 46 * push; Y += dy / d * q * q * 46 * push; }
      if (i === me) { hx = X; hy = Y; hr = r; } const path = lit ? buckets[spots[i][2]] : grey; path.moveTo(X + r, Y); path.arc(X, Y, r, 0, 7);
    }
    g.fillStyle = GREY; g.fill(grey); buckets.forEach((b, i) => { g.fillStyle = COL[i]; g.fill(b); });
    if (lift > 0) { g.globalAlpha = lift; g.strokeStyle = '#202124'; g.lineWidth = 2.5; g.beginPath(); g.arc(hx, hy, hr + 5 + (1 - lift) * 30, 0, 7); g.stroke(); const fits = hx + hr + 14 + wide < W - 6; mine.style.transform = `translate3d(${fits ? hx + hr + 14 : W - wide - 8}px,${fits ? hy : hy - hr - 30}px,0) translateY(-50%)`; } g.globalAlpha = 1; mine.style.opacity = String(lift);
  };
  let label = '';
  const render = (q: number) => {
    p = q; if (!live) return; bars.forEach((b, i) => { const k = span(p, i * .022, .13 + i * .022); b.style.transform = `translate3d(0,calc((100lvh + 64svh)*${(1 - k).toFixed(4)} - 64svh),0)`; });
    root.dataset.on = span(p, 0, .13) > .75 ? 'white' : 'ink'; stage.style.pointerEvents = p > .12 ? 'auto' : ''; const t = out(span(p, .14, .24)); say.style.opacity = String(t); say.style.transform = `translate3d(0,${(1 - t) * 36}px,0)`;
    field.style.opacity = String(span(p, .17, .24) * (1 - span(p, .52, .72))); count.style.opacity = String(span(p, .19, .25));
    const n = p < .3 ? '4,000' : p > .46 ? '250' : Math.round(ALL * (IN / ALL) ** span(p, .3, .46)).toString().replace(/\B(?=\d{3}$)/, ','), l = n + (p > .38 ? ' got in' : ' applied'); if (l !== label) { label = l; num.textContent = n; word.textContent = p > .38 ? 'got in' : 'applied'; } draw();
  };
  whenPinned(stage, () => { live = true; root.dataset.scene = ''; render(p); }, () => { live = false; delete root.dataset.scene; delete root.dataset.on; wipe([...bars, stage, say, field, count, mine], 'transform', 'opacity', 'pointer-events'); });
  let w = innerWidth, h = innerHeight; addEventListener('resize', () => { if (innerWidth === w && Math.abs(innerHeight - h) < 130) return; w = innerWidth; h = innerHeight; size(); });
  // Google's typeface and the 4,000 dots are prepared when the reader is two screens away.
  new IntersectionObserver(([e], io) => { if (!e.isIntersecting) return; io.disconnect(); document.fonts.load('500 1rem "Google Sans Flex"').catch(() => 0).then(() => { root.classList.add('near'); requestAnimationFrame(() => setTimeout(() => { ready = true; size(); })); }); }, { rootMargin: '200% 0px' }).observe(root);
  ScrollTrigger.create({ trigger: root, start: 'top top', end: 'bottom bottom', onUpdate: s => render(s.progress), onRefresh: s => render(s.progress) });
  tabbed(root, () => !live || p > .25 && p < .995 ? null : moment(root, .94));
  // The finished G makes room for the pointer.
  if (!matchMedia('(pointer:fine)').matches) return;
  const go = () => { raf = 0; mx += (tx - mx) * .16; my += (ty - my) * .16; push += (hot - push) * .1; if (p > .6) draw(); if (near && (Math.abs(hot - push) > .01 || Math.hypot(tx - mx, ty - my) > .3)) raf = requestAnimationFrame(go); };
  stage.addEventListener('pointermove', e => { const r = stage.getBoundingClientRect(); tx = e.clientX - r.left; ty = e.clientY - r.top; if (!hot) { mx = tx; my = ty; } hot = 1; if (!raf) raf = requestAnimationFrame(go); }); stage.addEventListener('pointerleave', () => { hot = 0; if (!raf) raf = requestAnimationFrame(go); });
  new IntersectionObserver(([e]) => { near = e.isIntersecting; }).observe(stage);
}
