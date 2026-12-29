/** Builds the rooms one after the other while nothing else is going on, and draws whichever one or two are on the stage. */
import { Color, type Material, Mesh, type MeshBasicMaterial, MeshPhysicalMaterial, BackSide, DoubleSide, type Side, PCFShadowMap, PerspectiveCamera, Scene, type ShaderMaterial, SRGBColorSpace, Texture, Vector2, Vector3, Vector4 } from 'three';
import { Engine, letters, wall, type Room } from './engine';
import { lights, rest } from './studio';
import type { Machine } from './machine';
import type { Live, View } from '../scripts/world';
import { stops } from '../data/stops';
import { legs, type Key } from '../data/legs';
import { type At, clock, span } from './clock';
import { gate, outline, shot, sparks } from './flight';

const ROOM = { ink: ['#14123C', '#2b2870', '#F8F9FC', true, .55], paper: ['#E9ECF1', '#ffffff', '#14123C', false, .06], blue: ['#008BFB', '#4db4ff', '#14123C', false, .16], red: ['#FF0051', '#ff4d7f', '#14123C', false, .16] } as const;
/** Waits for a moment in which nothing moves, so that no preparation shows up as a stutter. Close to the rooms there is no time for that. */
let moved = 0; const note = () => { moved = performance.now(); }; for (const e of ['pointermove', 'scroll', 'wheel', 'touchmove', 'keydown']) addEventListener(e, note, { passive: true });
const quiet = () => new Promise<void>(r => { const t0 = performance.now(), look = () => { const n = performance.now(), near = document.querySelector('[data-world]')?.getBoundingClientRect(); if (n - moved < 340 && n - t0 < (near ? 6000 : 1200) && (!near || near.top > innerHeight * 1.1)) { setTimeout(look, 90); return; } if ('requestIdleCallback' in window) requestIdleCallback(() => r(), { timeout: 300 }); else setTimeout(r, 30); }; look(); });
/** A photograph, unpacked beside the page and not by it. Such a picture stands on its head in the graphics chip: whoever reads it turns it round. */
const photograph = async (src: string) => { const t = new Texture(await createImageBitmap(await (await fetch(src)).blob())); t.flipY = false; t.colorSpace = SRGBColorSpace; t.needsUpdate = true; return t; };
const MOMENTS = [.02, .2, .34, .46, .58, .7, .82, 1];
const Set2 = globalThis.Set; interface Set extends Room { m: Machine; wall: ReturnType<typeof wall>; ratio: number; ready: boolean; k: Key; box: Vector4; dust?: ReturnType<typeof sparks> }

/** `pick` builds one machine alone, for its project page. Without it all six are built, in order. */
export async function direct(root: HTMLElement, els: HTMLElement[], pick?: number): Promise<Live | null> {
  const cv = root.querySelector<HTMLCanvasElement>('[data-gl]')!, probe = document.createElement('canvas').getContext('webgl2'); if (!probe) return null;
  const info = probe.getExtension('WEBGL_debug_renderer_info'), gpu = info ? String(probe.getParameter(info.UNMASKED_RENDERER_WEBGL)) : ''; probe.getExtension('WEBGL_lose_context')?.loseContext(); if (/swiftshader|llvmpipe|software|basic render/i.test(gpu) && !/[?&]gl\b/.test(location.search)) return null;   // no graphics chip: the pictures do the job
  const small = matchMedia('(max-width:820px),(max-aspect-ratio:1/1)');
  await rest();
  const E = new Engine(cv, small.matches ? 2 : 4), R = E.renderer; R.shadowMap.enabled = true; R.shadowMap.type = PCFShadowMap; R.shadowMap.autoUpdate = false; R.transmissionResolutionScale = small.matches ? .6 : .75;
  await rest(); R.capabilities.getMaxAnisotropy();   // every question to the chip waits for its queue, so it is asked while there is none
  await document.fonts.load('640 100px "Portfolio Sans"');
  let game: { run(on: boolean): void } | null = null;
  const make: Record<Key, () => Promise<Machine>> = {
    retino: async () => { const [{ eye }, photo] = await Promise.all([import('./eye'), photograph('/img/retina.webp')]), { width, height } = photo.image as ImageBitmap; return eye(photo, width / height); },
    earth: async () => (await import('./earth')).earth(),
    ifdcs: async () => (await import('./plant')).plant(), anomaly: async () => (await import('./cube')).cube(),
    curio: async () => { const g = root.querySelector<HTMLElement>('[data-game]')!, [{ handheld }, c] = await Promise.all([import('./handheld'), import('../scripts/figures/curio')]); game = c.mount(g, false, true) ?? null; return handheld(g.querySelector('canvas')!); },
    rail: async () => (await import('./rail')).rail(), casefile: async () => (await import('./block')).block(),
  }, plan: Key[] = pick === undefined ? legs.map(l => l.k) : [stops[pick].k as Key], CURIO = plan.indexOf('curio');
  const sets: (Set | undefined)[] = [], envs: Record<string, Texture> = {}; let W = 0, H = 0, slim = false, scale = 1, time = 0, idle = 0, px = 0, py = 0, tx = 0, ty = 0, broken = false, asleep = false, held = false;
  const fit = () => {
    const r = cv.parentElement!.getBoundingClientRect(); W = Math.max(1, r.width); H = Math.max(1, r.height); slim = small.matches; const room = slim ? 1.25e6 : 2.3e6, d = Math.min(devicePixelRatio || 1, slim ? 2 : 1.5, Math.sqrt(room / (W * H))) * scale; E.size(W, H, d); sets.forEach(s => s && frame(s));
  };
  const frame = (s: Set) => { s.camera.aspect = W / H; s.camera.setViewOffset(W, H, 0, H * (slim ? .1 : .035), W, H); s.camera.updateProjectionMatrix(); const w = slim ? .92 : .94, h = w * (W / H) / s.ratio, k = Math.min(1, (slim ? .24 : .7) / h); s.wall.box.value.set(slim ? .5 : .03 + w * k / 2, slim ? .8 : .565, w * k, h * k); s.wall.k.value.set(W / H, 1); s.at.set(.5, slim ? .62 : .55); s.box.copy(s.wall.box.value); };
  const build = async (i: number) => {
    const k = plan[i], spec = stops.find(x => x.k === k) ?? { room: 'ink' as const, words: [] as string[] }, [g, l, ink, dark, bloom] = ROOM[spec.room], m = await make[k](); await quiet(); const scene = new Scene(), camera = new PerspectiveCamera(28, 1, .1, 60); camera.position.z = 8;
    const s = { scene, camera, ground: new Color(g), glow: new Color(l), ink: new Color(ink), at: new Vector2(.5, .5), bloom, m, ready: false } as unknown as Set, word = spec.words.length ? letters(spec.words, small.matches ? 1024 : 2048) : null; s.k = k; s.box = new Vector4(); s.wall = wall(s); s.wall.w.value = word?.tex ?? null; s.wall.wo.value = word ? 1 : 0; s.ratio = word?.ratio ?? 4; scene.environment = envs[spec.room] ??= await lights(E, dark, s.ground, small.matches ? 256 : 512); scene.add(m.root); if (pick === undefined && (k === 'retino' || k === 'earth')) { s.dust = k === 'retino' ? sparks(slim ? 160 : 340, 3, 42, 4.6, .085, .9) : sparks(slim ? 140 : 320, -26, -9, 9, .05, .5); scene.add(s.dust.mesh); } sets[i] = s; frame(s); await quiet();
    // Every program is built in the background, both faces of the glass included, before the room is ever shown.
    const two = new Set2<Material>(), all: Mesh[] = []; scene.traverse(o => { if (o instanceof Mesh && o.material instanceof MeshPhysicalMaterial && o.material.transmission > 0 && o.material.side === DoubleSide) two.add(o.material); if ((o as Mesh).geometry && o !== s.wall.mesh) all.push(o as Mesh); });
    const turn = (side: Side) => two.forEach(x => { x.side = side; x.needsUpdate = true; }); if (two.size) { turn(BackSide); await E.ahead(() => E.rehearse(s)); turn(DoubleSide); } await E.ahead(() => E.rehearse(s)); await quiet();
    const maps = new Set2<Texture>(); scene.traverse(o => { const l = (o as Mesh).material; for (const x of Array.isArray(l) ? l : l ? [l] : []) { const inside = (x as ShaderMaterial).uniforms; for (const t of [(x as MeshBasicMaterial).map, ...(inside ? Object.values(inside).map(u => u.value) : [])]) if (t instanceof Texture && !t.isRenderTargetTexture && (t.image as { width?: number } | undefined)?.width) maps.add(t); } }); for (const t of maps) { R.initTexture(t); await quiet(); }
    // The parts go to the graphics chip a few at a time.
    for (let k = 0; k < all.length; k += 12) { for (const o of all.slice(k, k + 12)) o.geometry.boundingSphere ?? o.geometry.computeBoundingSphere(); await rest(); }
    m.update({ p: .02, t: 0, dt: .016, px: 0, py: 0, slim }); const shown = all.map(o => o.visible); all.forEach(o => { o.visible = false; }); const pack = Math.max(1, Math.ceil(all.length / 6)); for (let k = 0; k < all.length; k += pack) { for (let j = k; j < Math.min(k + pack, all.length); j++) all[j].visible = shown[j]; E.rehearse(s); await rest(); } await quiet();
    R.shadowMap.needsUpdate = true; if (!i) { m.update({ p: .02, t: 0, dt: .016, px: 0, py: 0, slim }); E.draw(s, 0); }
    for (const p of MOMENTS) { m.update({ p, t: 0, dt: .016, px: 0, py: 0, slim }); E.rehearse(s); await quiet(); } if (pick === undefined) { m.update({ p: 1, n: 1, f: .6, t: 0, dt: .016, px: 0, py: 0, slim }); E.rehearse(s); m.update({ p: 0, t: 0, dt: .016, px: 0, py: 0, slim }); } s.ready = true; els[i].dataset.ready = '';
  };
  await rest(); fit(); await rest(); await E.warm(); new ResizeObserver(fit).observe(cv.parentElement!);
  (async () => { for (let i = 0; i < plan.length; i++) { try { await build(i); if (!i) { const ms = await E.time(sets[0]!); if (ms > 60) { broken = true; root.classList.remove('live'); return; } if (ms > 11) { scale = Math.max(.5, Math.sqrt(11 / ms)); fit(); } } } catch (e) { console.warn('room', i, e); } await quiet(); } })();
  addEventListener('pointermove', e => { if (e.pointerType === 'touch' || held) return; tx = e.clientX / innerWidth * 2 - 1; ty = 1 - e.clientY / innerHeight * 2; idle = 0; }, { passive: true }); cv.addEventListener('webglcontextlost', e => { e.preventDefault(); broken = true; root.classList.remove('live'); });
  addEventListener('pagehide', () => { asleep = true; E.rest(); });   // the browser may keep this page for the Back button, but not its big buffers
  if (import.meta.env.DEV) (window as any).__dir = { E, R, sets, frame };
  const v3 = new Vector3(), still: At = { n: 1, h: 0, f: 0 }; let lit = 1;   // the light of the first room comes up while the page arrives there
  /** Moves a machine to its moment and puts the camera where the flight plan wants it. Project pages say the machine's time themselves (`own`) and keep the camera still. */
  const step = (s: Set, at: At, dt: number, own?: number) => {
    const p = own ?? clock(s.k, at); s.m.update({ p, n: at.n, f: at.f, t: time, dt, px, py, slim }); if (s.wall.w.value) s.wall.wo.value = pick === undefined ? (s.m.name?.(p) ?? 1) * (s.k === 'retino' ? span(at.n, .5, .95) : 1) : 1; if (pick !== undefined) return;
    if (s.dust) { s.dust.size(R.domElement.height); if (s.k === 'retino') s.dust.light(.9 * lit * (1 - span(at.h, 0, .12))); }
    s.wall.lit.value = s.k === 'retino' ? lit : 1;
    s.scene.updateMatrixWorld(true); const c = s.camera, e = shot(s.k, at, s.m, W / H), b = s.box; c.setViewOffset(W, H, 0, H * (slim ? .1 : .035) * e.off, W, H); c.position.set(e.x, e.y + Math.sin(e.tilt) * e.z, Math.cos(e.tilt) * e.z); c.rotation.x = -e.tilt; c.updateMatrixWorld();
    s.wall.box.value.set(.5 + (b.x - .5) * e.k, .5 + (b.y - .5) * e.k, b.z * e.k, b.w * e.k);
  };
  let last = '', odd = false, duo = -1, late = 0, drawn = 0, nap = 0, seen: Set | null = null; const times: number[] = [];
  return {
    frame(v: View, dt: number, ms: number) {
      if (broken) return; const a = sets[v.i]; if (!a?.ready) return; const next = v.f > 0 ? sets[v.i + 1] : undefined, b = next?.ready ? next : undefined, open = v.f > 0 && !b && v.i + 1 < plan.length;   // the next room is not built yet: the camera waits in this one
      // Nobody has moved for a while: half the frames are enough.
      const key = `${v.i} ${v.n} ${v.h} ${v.f} ${v.p} ${v.lit}`; if (key !== last) idle = 0; last = key; idle += dt; odd = !odd; time += dt; if (idle > 5 && odd) return; if (asleep) { asleep = false; duo = -1; fit(); } clearTimeout(nap);
      if (E.waiting() > 2) { late++; return; } drawn++;
      const f = (1 - Math.exp(-dt * 5)) * (pick === undefined ? 1 : Math.min(1, time / 2.5) ** 2); if (slim && !held) { tx = Math.sin(time * .5) * .5; ty = Math.sin(time * .37) * .3; } px += (tx - px) * f; py += (ty - py) * f;
      game?.run(pick !== undefined || v.i === CURIO || (v.i === CURIO - 1 && v.f > 0));
      lit = v.lit ?? 1; step(a, { n: v.n, h: v.h, f: open ? 0 : v.f }, dt, v.p); seen = a;
      if (!b) { duo = -1; E.draw(a, time); }
      else { step(b, { ...still, n: v.f }, dt); const [g, who] = gate(legs[v.i].way, v.f, a, b, W / H), first = duo !== v.i || who !== 3; duo = v.i; E.fly(a, b, g, first ? who : odd ? 1 : 2, time); }
      // Too slow for this machine: draw fewer pixels, in steps, and never go back up while the reader is here.
      if (idle < 5) { times.push(ms); if (times.length > 70) { const mid = times.sort((x, y) => x - y)[35], full = late > drawn * .3; times.length = late = drawn = 0; if ((mid > 20.5 || full) && scale > .5) { scale *= .86; duo = -1; fit(); } } }
    },
    /** The opening the camera is flying into, in pixels: the page itself is behind the last one. */
    door() { return seen?.m.door ? outline(seen.m, seen.camera).map(([x, y]) => [x * W, (1 - y) * H] as [number, number]) : null; },
    /** A hand instead of the pointer. */
    aim(x, y) { held = x !== null; if (x !== null) { tx = x; ty = y; idle = 0; } },
    place(i, tag) { const s = sets[i]; if (!s?.ready) return null; const q = s.m.pins[tag]; if (!q) return null; v3.copy(q()).project(s.camera); return { x: (v3.x + 1) / 2 * W, y: (1 - v3.y) / 2 * H }; },
    play(on) { sets[CURIO]?.m.play?.(on); }, stop() { times.length = late = drawn = 0; game?.run(false); clearTimeout(nap); nap = window.setTimeout(() => { asleep = true; E.rest(); }, 6000); },
  };
}
