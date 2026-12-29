/**
 * Flying with both hands in front of the camera. Loaded only after its button. The camera's pictures go to a worker on this computer (public/hands/worker.js), and to nowhere else.
 * Two pinches pulled apart fly forward, pushed together they fly back. One pinch drags the page, a short one presses what is under it, and an open hand turns the machine.
 */
import { deck } from '../scripts/deck';
import { flight } from '../scripts/stage';
import { stretch, tick } from '../sound/ear';
import { Painter, TINTS } from './paint';
import { drawn, Reader, type Point, type Read } from './read';

type Step = 'ask' | 'wait' | 'load' | 'see' | 'pull' | 'turn' | 'on' | 'fail';
const SAY: Record<Step, [string, string]> = {
  ask: ['Fly with your hands', 'Your camera finds your hands. Its picture stays on this computer: it is not shown, saved or sent.'],
  wait: ['Allow the camera', 'The browser is asking you for it, at the top of the window.'],
  load: ['One moment', 'The hand tracking is loading. That happens once.'],
  see: ['Hold up both hands', 'About an arm’s length from the camera, palms towards it.'],
  pull: ['Pinch with both and pull them apart', 'That flies you forward. Pushing them together takes you back.'],
  turn: ['Now move one open hand', 'The machine turns with it. A short pinch presses a button.'],
  on: ['You are flying', 'Pull apart, let go, and pull again. Esc or Stop ends it.'],
  fail: ['', ''],
};
const WHY: Record<string, [string, string]> = {
  NotAllowedError: ['The camera is blocked', 'You can allow it next to the address of this page, then try again. Scrolling works the same.'],
  NotFoundError: ['No camera found', 'This computer has none, or it is switched off. Scrolling works the same.'],
  NotReadableError: ['The camera is busy', 'Another program is using it. Close that one and try again.'],
  engine: ['The hand tracking did not start', 'This browser cannot run it, or the connection broke off. Scrolling works the same.'],
};
const PULL = 1.15, DRAG = 2.1, BYTES = 17.4e6;   // screens for one pull (the logarithm of the distances), screens for a drag over the whole picture, engine and model together
const mix = (a: number, b: number, t: number) => a + (b - a) * t, clamp = (v: number, a = 0, b = 1) => v < a ? a : v > b ? b : v, ease = (t: number) => t * t * (3 - 2 * t), span = (p: number, a: number, b: number) => ease(clamp((p - a) / (b - a)));
const lenis = () => (window as any).lenis as { scrollTo(y: number, o: object): void } | null;

let now: { stop(back?: boolean): void } | null = null;
export const running = () => !!now;

/** `quiet`: the visitor came here with their hands already on, from another page of this site. */
export function start(opener?: HTMLElement | null, quiet = false) {
  if (now) return; const root = document.querySelector<HTMLElement>('[data-hands]'); if (!root) return;
  const $ = <T extends HTMLElement>(s: string) => root.querySelector<T>(s)!, sheet = $<HTMLCanvasElement>('[data-draw]'), demo = $<HTMLCanvasElement>('[data-demo]'), go = $<HTMLButtonElement>('[data-go]'), video = document.createElement('video'), dpr = Math.min(1.5, devicePixelRatio || 1);
  const x = sheet.getContext('2d')!, pen = new Painter(x, dpr), dx = demo.getContext('2d')!, hint = new Painter(dx, 2), reader = new Reader(), nav = document.querySelector<HTMLElement>('[data-nav]');
  let said = '', step: Step = 'ask', since = performance.now(), live = true, stream: MediaStream | null = null, engine: Worker | null = null, ready = false, busy = false, fresh = false, aspect = 4 / 3, read: Read | null = null, W = 0, H = 0, frames = 0, spent = 0;
  let goal = 0, at = 0, moving = false, speed = 0, last = 0, mode: Read['mode'] = 'none', gap = 0, pulled = 0, pull = 0, moved = 0, was: Point | null = null, lone = 0, dark = false, shut = 0;
  const shown = new Map<number, { pts: Point[]; size: number; held: number; k: number; at: Point; here: boolean; open: boolean; gap: number }>(); let over: { el: HTMLElement; k: number } | null = null, looked = 0;

  /* The plate */
  const say = (s: Step, words = SAY[s]) => {
    step = s; since = performance.now(); $('[data-say]').textContent = words[0]; $('[data-how]').textContent = words[1]; const p = $('[data-plate]'); p.classList.remove('swap'); p.offsetWidth; p.classList.add('swap'); bar(0);
    const had = document.activeElement === go; go.hidden = !(s === 'ask' || s === 'fail'); if (had && go.hidden) $('[data-end]').focus({ preventScroll: true }); go.textContent = s === 'fail' ? 'Try again' : 'Turn on the camera'; root.querySelectorAll('[data-end]')[0].textContent = s === 'ask' || s === 'fail' ? 'Not now' : 'Stop';
  };
  const bar = (k: number) => $('[data-bar]').style.setProperty('--k', clamp(k).toFixed(3)), note = (t = 'Hands on') => { said = t; deck.note(t); };
  const fail = (e: unknown) => { if (!live) return; const n = (e as DOMException)?.name ?? '', why = WHY[n] ?? WHY[n === 'OverconstrainedError' ? 'NotFoundError' : n === 'SecurityError' ? 'NotAllowedError' : 'engine']; if (!WHY[n]) console.warn('hands:', e); off(); deck.hide(); root.classList.add('up'); say('fail', why); };

  /* The camera and the worker */
  const load = () => {
    if (engine) return; engine = new Worker('/hands/worker.js'); engine.onerror = e => { e.preventDefault(); fail({ name: 'engine', message: e.message }); };
    engine.onmessage = ({ data }) => {
      if (!live) return; if (data.type === 'load') { if (step === 'load' || step === 'wait') bar(data.got / BYTES * .94); return; }
      if (data.type === 'ready') { ready = true; if (stream && step === 'load') begin(); return; }
      if (data.type === 'fail') { fail({ name: 'engine', message: data.why }); return; }
      busy = false; if (fresh) grab(); frames++; spent += data.ms; aspect = data.w / data.h; const pts: Point[][] = []; for (let i = 0; i < data.n; i++) { const h: Point[] = []; for (let k = 0; k < 21; k++) h.push([(1 - data.points[i * 63 + k * 3]) * aspect, data.points[i * 63 + k * 3 + 1]]); pts.push(h); } feel(reader.feed(pts, data.t), data.t);
    };
    engine.postMessage({ type: 'start', gpu: true });   // on the graphics chip it takes a third of the time, and the flight keeps its 60 pictures a second
  };
  const look = () => {
    if (!live || !stream) return; 'requestVideoFrameCallback' in video ? video.requestVideoFrameCallback(look) : setTimeout(look, 33); fresh = true; if (!busy) grab();
  };
  /** The newest picture goes out as soon as the one before has been read. */
  const grab = () => {
    if (!live || !stream || !ready || !engine || document.hidden || video.readyState < 2) return; busy = true; fresh = false; const w = Math.min(640, video.videoWidth); createImageBitmap(video, w < video.videoWidth ? { resizeWidth: w, resizeHeight: Math.round(w * video.videoHeight / video.videoWidth) } : undefined as any).then(picture => { if (!engine) { picture.close(); return; } engine.postMessage({ type: 'frame', picture, t: performance.now() }, [picture]); }).catch(() => { busy = false; });
  };
  const camera = async () => {
    say('wait'); load(); try { if (!navigator.mediaDevices?.getUserMedia) throw { name: 'NotFoundError' }; const s = await navigator.mediaDevices.getUserMedia({ audio: false, video: { width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 30 }, facingMode: 'user' } }); if (!live) { s.getTracks().forEach(t => t.stop()); return; }
      stream = s; s.getVideoTracks()[0].addEventListener('ended', () => live && stream && fail({ name: 'NotReadableError' })); video.muted = true; video.playsInline = true; video.srcObject = s; await video.play(); if (!live) return; say('load'); if (ready) begin(); look(); } catch (e) { fail(e); }
  };
  const begin = () => { if (quiet) { say('on'); small(); } else { say('see'); const gate = document.getElementById('work')?.closest('[data-world]') ? document.getElementById('work') : null, r = gate?.closest('[data-world]')?.getBoundingClientRect(); if (gate && r && (r.top > 1 || r.bottom < innerHeight || gate.getBoundingClientRect().top > 1)) travel(gate.getBoundingClientRect().top + scrollY); } try { sessionStorage.hands = 1; } catch {} };
  const small = () => { root.classList.remove('up'); deck.show('Hands on', () => me.stop(true)); said = 'Hands on'; document.documentElement.classList.remove('lesson'); };
  /** Is there enough light? Only asked while no hand can be found. */
  const light = () => { const c = document.createElement('canvas'); c.width = 32; c.height = 18; const g = c.getContext('2d', { willReadFrequently: true })!; g.drawImage(video, 0, 0, 32, 18); const d = g.getImageData(0, 0, 32, 18).data; let s = 0; for (let i = 0; i < d.length; i += 4) s += d[i] + d[i + 1] + d[i + 2]; return s / (32 * 18 * 3); };

  /* The page */
  const put = (y: number) => { const l = lenis(); l ? l.scrollTo(y, { immediate: true, force: true }) : scrollTo(0, y); }, end = () => document.documentElement.scrollHeight - innerHeight;
  const travel = (y: number) => { const l = lenis(); moving = false; l ? l.scrollTo(y, { duration: 1.8, force: true, easing: ease } as object) : scrollTo({ top: y, behavior: 'smooth' }); };
  const push = (screens: number, dt: number) => { if (!moving) { at = goal = scrollY; moving = true; speed = 0; } goal = clamp(goal + screens * innerHeight, 0, end()); speed = mix(speed, screens / Math.max(.016, dt), .4); };
  /** Letting go: the camera glides on a little and comes to rest where nothing is half way through. */
  const settle = () => { if (!moving) return; goal = clamp(flight.rest(clamp(goal + clamp(speed * .22, -.9, .9) * innerHeight, 0, end())), 0, end()); speed = 0; };
  const spot = (p: Point): Point => { const s = Math.max(H / .62, W / (aspect * .8)); return [W / 2 + (p[0] - aspect / 2) * s, H / 2 + (p[1] - .52) * s]; };
  /** The link or button at a place, or close to it: fingers in the air are not as exact as a mouse. */
  const near = ([a, b]: Point) => { for (const r of [0, 24, 46]) for (let i = 0; i < (r ? 8 : 1); i++) { const e = document.elementFromPoint(a + Math.cos(i * .785) * r, b + Math.sin(i * .785) * r)?.closest<HTMLElement>('a[href],button:not([disabled])'); if (e) return e; } return null; };
  const press = (p: Point) => {
    const el = over?.el.isConnected ? over.el : near(p); if (!el) return; const a = el.closest('a'); over = { el, k: 1.6 };
    if (a?.target === '_blank') { note('That opens another site, so it needs a real click'); setTimeout(() => live && note(), 4200); return; } tick(); el.click(); setTimeout(() => { if (live && document.querySelector('dialog[open]')) { root.hidePopover(); root.showPopover(); } }, 80);   // back on top of whatever has just opened
  };
  /** What the hands are doing, once for every picture of the camera. */
  const feel = (r: Read, t: number) => {
    const dt = clamp((t - gap) / 1000, .01, .2); gap = t; read = r; const seen = new Set<number>();
    for (const h of r.hands) { seen.add(h.id); let s = shown.get(h.id); if (!s) shown.set(h.id, s = { pts: h.pts.map(p => [...p]), size: h.size, held: 0, k: 0, at: [...h.at], here: true, open: h.open, gap: h.gap }); s.here = true; s.open = h.open; s.gap = h.gap; } shown.forEach((s, id) => { if (!seen.has(id)) s.here = false; });
    const flying = step === 'pull' || step === 'turn' || step === 'on'; if (flying) {
      if (r.mode === 'zoom') { push(r.zoom * PULL, dt); pull += r.zoom; stretch(pull); if (r.zoom > 0) pulled += r.zoom; } else if (r.mode === 'drag') push(-r.drag[1] * DRAG, dt); if (mode !== r.mode && (mode === 'zoom' || mode === 'drag')) { settle(); stretch(null); pull = 0; } if (r.tap && step !== 'pull') press(spot(r.tap));
    } mode = r.mode;
    const free = r.hands.find(h => !h.held); if (r.mode === 'aim' && free && r.at) { const u = clamp((r.at[0] / aspect * 2 - 1) * 1.35, -1, 1), v = clamp((1 - r.at[1] * 2) * 1.35 + .25, -1, 1); flight.live?.aim(u, v); if (was) moved += Math.hypot(r.at[0] - was[0], r.at[1] - was[1]); was = r.at; } else { was = null; if (r.mode === 'zoom') flight.live?.aim(0, 0); }
    // The lesson goes on as soon as each thing has been done once.
    if (step === 'see') { const n = r.hands.length; lone = n === 1 ? lone + dt : 0; shut = n > 1 ? shut + dt : 0; if (shut > .5) { pulled = 0; say('pull'); } }
    else if (step === 'pull') { bar(pulled / 1.1); if (pulled > 1.1 && r.mode !== 'zoom') { moved = 0; say('turn'); } }
    else if (step === 'turn') { bar(moved / .7); if (moved > .7 || t - since > 9000) { say('on'); setTimeout(() => live && step === 'on' && small(), 3800); } }
  };

  /* The drawing */
  const size = () => { W = innerWidth; H = innerHeight; sheet.width = Math.round(W * dpr); sheet.height = Math.round(H * dpr); demo.width = demo.clientWidth * 2; demo.height = demo.clientHeight * 2; };
  const lesson = (t: number) => {
    const w = demo.width / 2, h = demo.height / 2; if (!w) return; dx.setTransform(2, 0, 0, 2, 0, 0); dx.clearRect(0, 0, w, h); const s = h * .33, y = h * .93, tint = TINTS.ink, c = w / 2;
    if (step === 'turn') { const a = t * 1.5, px = c + Math.sin(a) * w * .22; const pts = drawn(px + s * .3, y - Math.cos(a * 2) * h * .03, s, 0, false, Math.sin(a) * .16); hint.hand(pts, s, 0, 1, tint); return; }
    const idle = step === 'see' || step === 'load' || step === 'wait', p = (t * .3) % 1, shut = idle ? 0 : span(p, .08, .2) * (1 - span(p, .7, .8)), out = idle ? .62 + .04 * Math.sin(t * 1.4) : mix(.14, 1, span(p, .22, .64) * (1 - span(p, .82, .98))), k = idle ? 1 : 1, d = w * (.1 + .165 * out), lift = idle ? Math.sin(t * 1.4) * 2 : 0;
    const L = drawn(c - d + s * -.05, y + lift, s, shut, true, -.12), R = drawn(c + d + s * .05, y - lift, s, shut, false, .12), a: Point = [(L[4][0] + L[8][0]) / 2, (L[4][1] + L[8][1]) / 2], b: Point = [(R[4][0] + R[8][0]) / 2, (R[4][1] + R[8][1]) / 2]; if (shut > .9) hint.band(a, b, s * .17, tint); hint.hand(L, s, shut > .5 ? (shut - .5) * 2 : 0, k, tint); hint.hand(R, s, shut > .5 ? (shut - .5) * 2 : 0, k, tint);
  };
  const paint = (dt: number, t: number) => {
    x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, W, H); if (!read || !(step === 'see' || step === 'pull' || step === 'turn' || step === 'on')) return; const tint = TINTS[nav?.dataset.on ?? 'ink'] ?? TINTS.ink, f = 1 - Math.exp(-dt * 26), scale = Math.max(H / .62, W / (aspect * .8)) * .56, held: Point[] = []; let free: { at: Point; gap: number; k: number } | null = null, r = 0; const open: { at: Point; gap: number; k: number }[] = [];
    for (const [id, s] of shown) {
      const h = read.hands.find(q => q.id === id); if (h) { h.pts.forEach((p, i) => { s.pts[i][0] += (p[0] - s.pts[i][0]) * f; s.pts[i][1] += (p[1] - s.pts[i][1]) * f; }); s.size += (h.size - s.size) * f; s.held += ((h.held ? 1 : 0) - s.held) * (1 - Math.exp(-dt * 18)); s.at = [(s.pts[4][0] + s.pts[8][0]) / 2, (s.pts[4][1] + s.pts[8][1]) / 2]; }
      s.k += ((s.here ? 1 : 0) - s.k) * (1 - Math.exp(-dt * (s.here ? 9 : 14))); if (!s.here && s.k < .02) { shown.delete(id); continue; }
      const c = spot(s.at), pts = s.pts.map(([a, b]) => [c[0] + (a - s.at[0]) * scale, c[1] + (b - s.at[1]) * scale] as Point), z = s.size * scale; if (h?.held) { held.push(c); r = Math.max(r, z * .17); } else if (h) { const o = { at: c, gap: s.gap, k: s.k }; free ??= o; open.push(o); } pen.hand(pts, z, s.held, s.k, tint);
    }
    if (held.length > 1) pen.band(held[0], held[1], r, tint);
    if (free && !held.length) { if (step !== 'see') open.forEach(o => pen.ring(o.at, 9 + 26 * clamp((o.gap - .3) / .8), tint, o.k)); if (t - looked > 90 && free.gap > .42) { looked = t; const el = step === 'pull' ? null : near(free.at); over = el ? over?.el === el ? over : { el, k: 0 } : null; } }
    if (over) { over.k += (1 - over.k) * (1 - Math.exp(-dt * 12)); if (over.el.isConnected && (held.length < 2)) pen.frame(over.el.getBoundingClientRect(), tint, Math.min(1, over.k)); if (!read.hands.length) over = null; }
  };
  const turn = (t: number) => {
    if (!live) return; requestAnimationFrame(turn); const dt = Math.min(.05, (t - last) / 1000 || .016); last = t; if (innerWidth !== W || innerHeight !== H) size();
    if (moving) { const y = at; at += (goal - at) * (1 - Math.exp(-dt * 9)); if (Math.abs(at - y) > .02) put(at); if (Math.abs(goal - at) < .5 && mode !== 'zoom' && mode !== 'drag') moving = false; }
    if (root.classList.contains('up')) lesson(t / 1000); paint(dt, t);
    // Nobody to be seen: say what helps.
    if (t - looked > 1500 && !read?.hands.length && (step === 'see' || step === 'on') && ready && t - since > 5000) { looked = t; dark = light() < 38; if (step === 'see') { const h = dark ? 'The picture is very dark. Some light on your hands helps.' : 'I can’t find them yet. Hold them side by side, fingers up, a little further away.'; const el = $('[data-how]'); if (el.textContent !== h) el.textContent = h; } else if (t - gap > 900 || !read?.hands.length) note(dark ? 'Too dark to see your hands' : 'Hold up a hand to go on'); }
    else if (step === 'on' && read?.hands.length && said !== 'Hands on' && !/real click/.test(said)) note(); else if (step === 'see' && lone > 2.5) { lone = 0; $('[data-how]').textContent = 'I see one. Hold up the other one too, next to it.'; }
  };
  const wheel = () => { moving = false; }, key = (e: KeyboardEvent) => { if (e.key === 'Escape' && !document.querySelector('dialog[open]')) me.stop(true); };
  const off = () => { stream?.getTracks().forEach(t => t.stop()); stream = null; video.srcObject = null; engine?.terminate(); engine = null; ready = busy = false; read = null; stretch(null); shown.clear(); over = null; flight.live?.aim(null); };
  const me = now = { stop(back = false) { if (!live) return; live = false; off(); now = null; try { delete sessionStorage.hands; } catch {} root.classList.remove('up'); deck.hide(); stretch(null); document.documentElement.classList.remove('by-hand', 'lesson'); x.clearRect(0, 0, 9999, 9999); removeEventListener('wheel', wheel); removeEventListener('keydown', key); root.removeEventListener('click', click); setTimeout(() => { if (!now) root.hidePopover(); }, 750); if (back) opener?.focus({ preventScroll: true }); } };
  const click = (e: Event) => { const b = (e.target as HTMLElement).closest('button'); if (b === go) camera(); else if (b?.matches('[data-end]')) me.stop(true); };
  root.addEventListener('click', click); addEventListener('wheel', wheel, { passive: true }); addEventListener('keydown', key); addEventListener('pagehide', () => { const keep = live && step === 'on'; off(); if (!keep) try { delete sessionStorage.hands; } catch {} }, { once: true });
  root.showPopover(); document.documentElement.classList.add('by-hand', ...(quiet ? [] : ['lesson'])); size(); say('ask'); if (!quiet) requestAnimationFrame(() => { root.classList.add('up'); go.focus({ preventScroll: true }); }); requestAnimationFrame(turn);
  if (import.meta.env.DEV) (window as any).__hands = { feel: (p: Point[][], t: number) => { ready = true; if (step === 'ask') say('see'); feel(reader.feed(p, t), t); }, get step() { return step; }, finish: () => { say('on'); small(); }, get rate() { return { frames, ms: spent / Math.max(1, frames) }; }, reader, drawn };
  // Whoever has already allowed the camera for this site is not asked twice.
  (navigator.permissions?.query({ name: 'camera' as PermissionName }) ?? Promise.reject()).then(p => { if (!live) return; if (p.state === 'granted') camera(); else if (quiet) me.stop(); else if (!(navigator as any).connection?.saveData) load(); }).catch(() => { if (quiet) me.stop(); else load(); });
}
