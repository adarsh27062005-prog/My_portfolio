/** The camera of the front page. It never cuts: every room is left through something that stands in it, and the next one is behind that. */
import { AdditiveBlending, BufferAttribute, BufferGeometry, type PerspectiveCamera, Points, ShaderMaterial, type Vector3 } from 'three';
import { legs, type Key, type Way } from '../data/legs';
import type { Flight } from './engine';
import type { Machine } from './machine';
import { type At, clamp, io, mix, span } from './clock';
import { PAPER, RED } from './studio';

const out = (t: number) => 1 - (1 - t) ** 3, inn = (t: number, k = 1.6) => t ** k, zoom = (a: number, b: number, e: number) => a * (b / a) ** e;
const TAN = Math.tan(14 * Math.PI / 180), HOME = 8;
/** An arrival that starts in the flight (after `from` of it) and runs out in the stop (at `till` of it), at one even speed. */
const run = (k: Key, a: At, from: number, till: number) => { const i = legs.findIndex(l => l.k === k), fly = (i ? legs[i - 1].fly : 1) * (1 - from), hold = legs[i].hold * till; return (span(a.n, from, 1) * fly + Math.min(1, a.h / till) * hold) / (fly + hold); };

export interface Shot { x: number; y: number; z: number; off: number; k: number; tilt: number }
/** Where the camera stands. off: how much of the usual shift is left. k: size of the name on the wall, which passes with the camera. */
export function shot(k: Key, a: At, m: Machine, aspect: number): Shot {
  const s: Shot = { x: 0, y: 0, z: HOME, off: 1, k: 1, tilt: 0 }, wide = TAN * Math.hypot(1, aspect);
  // Straight at the aim: it keeps its direction while it grows, and drifts to the middle on the way.
  const line = (e: number, d: number) => { const v = m.aim!(), D = HOME - v.z, r = zoom(D, d, e), k = r / D * (1 - io(e)); s.x = v.x * (1 - k); s.y = v.y * (1 - k); s.z = v.z + r; s.off = 1 - e; }, to = (e: number, d: number, big = 2.2) => { line(e, d); s.k = mix(1, big, e); }, from = (far: number, u: number) => { s.z = HOME * far ** (1 - u); s.k = HOME / s.z; };
  if (k === 'retino') from(5.6, out(a.n));
  else if (k === 'earth') { if (a.f) to(inn(clamp(a.f / .6)), .22); }
  else if (k === 'ifdcs') { if (a.f) to(inn(clamp(a.f / .7)), .75); else { const u = out(run(k, a, .5, .3)); from(2.4, u); s.tilt = .8 * (1 - u); } }
  else if (k === 'anomaly') { const u = out(run(k, a, .66, .62)); if (u < 1) to(1 - u, .95, 2.6); s.k *= 1 - .13 * io(span(a.f, 0, .16)); }
  else if (k === 'curio') { const [l, r, b] = m.door!.map(d => d()), W = l.distanceTo(r) / 2, H = r.distanceTo(b) / 2, cover = Math.min(W / (TAN * aspect), H / TAN) * .94; if (a.f) to(inn(a.f, 1.5), cover); else if (a.n < 1) to(1 - io(a.n), cover, 2.4); }
  else if (k === 'rail') { if (a.f) { const [c, r] = m.door!.map(d => d()); to(inn(a.f, 1.45), c.distanceTo(r) / wide * .9, 3); } else { from(1.9, out(run(k, a, 0, .16))); s.k *= 1 - .13 * (1 - span(a.n, .82, 1)); } }
  else if (a.f) to(inn(span(a.f, .4, 1), 1.5), .16, 2.6); else from(1.8, out(run(k, a, 0, .14)));
  return s;
}

const flat = (p: Vector3, c: PerspectiveCamera): [number, number] => { p.project(c); return [(p.x + 1) / 2, (p.y + 1) / 2]; };
/** The outline of a machine's opening on the screen (0 to 1, y up). */
export const outline = (m: Machine, c: PerspectiveCamera) => m.door!.map(d => flat(d(), c));

/** How the two pictures are put together at moment f of the flight. The second value says which rooms can be seen at all: 1 the old one, 2 the new one. */
export function gate(way: Way, f: number, a: { m: Machine; camera: PerspectiveCamera }, b: { m: Machine; camera: PerspectiveCamera }, aspect: number): [Flight, number] {
  const g: Flight = { inner: 'b', fit: [.5, .5, 1], at: [.5, .5, 1], show: 1, lum: 0, shade: 0, fa: 0, mix: f };
  if (way === 'match') { g.show = io(span(f, .04, .96)); g.lum = .8; return [g, 3]; }
  if (way === 'haze' || way === 'flood') { const [x, y, z, e] = way === 'haze' ? [.2, .56, .57, .98] : [.42, .66, .69, .94], old = f < (y + z) / 2; g.flood = way === 'haze' ? PAPER : RED; g.fa = old ? io(span(f, x, y)) : 1 - io(span(f, z, e)); if (way === 'haze') g.puff = .2 + f; g.show = old ? 0 : 1; g.mix = old ? 0 : 1; return [g, old ? 1 : 2]; }
  if (way === 'lens') { const [[x, y], [rx, ry], [ux, uy]] = outline(a.m, a.camera); g.disc = [x, y, Math.hypot((rx - x) * aspect, ry - y), Math.hypot((ux - x) * aspect, uy - y)]; g.at = [x, y, g.disc[3]]; const e = io(f); g.fit = [mix(x, .5, e), mix(y, .5, e), mix(.42, 1, io(span(f, .1, .97)))]; g.show = io(span(f, .1, .5)); g.shade = 1 - io(span(f, .6, .98)); return [g, 3]; }
  const back = way === 'outof', q = outline(back ? b.m : a.m, back ? b.camera : a.camera), x0 = Math.min(...q.map(p => p[0])), x1 = Math.max(...q.map(p => p[0])), y0 = Math.min(...q.map(p => p[1])), y1 = Math.max(...q.map(p => p[1])), W = x1 - x0, H = y1 - y0, near = clamp((Math.min(W, H) - 1) / .05 + 1);
  // Small, the picture fills the screen it is on. Close up it has to lie exactly on ours.
  g.quad = q; g.at = [(x0 + x1) / 2, (y0 + y1) / 2, W]; const fill = Math.max(W, H), e = io(span(back ? 1 - f : f, .35, 1)); g.fit = [mix(g.at[0], .5, e), mix(g.at[1], .5, e), mix(fill, Math.max(fill * .94, 1), e)]; if (near >= 1 && e >= 1) g.fit = [.5, .5, 1];
  g.inner = back ? 'a' : 'b'; g.show = back ? 1 - io(span(f, .74, .98)) : io(span(f, .1, .46)); g.mix = back ? io(span(f, .2, .8)) : f; return [g, 3];
}

/** Points of light in the dark. `near` ones hang along the camera's way in and stream past it, far ones are stars. */
export function sparks(count: number, z0: number, z1: number, wide: number, size: number, k: number) {
  const p = new Float32Array(count * 3), a = new Float32Array(count); let s = 7; const r = () => (s = s * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < count; i++) { const z = z0 + (z1 - z0) * r(), t = r() * 6.2832, d = (.12 + .88 * Math.sqrt(r())) * wide; p.set([Math.cos(t) * d * 1.7, Math.sin(t) * d, z], i * 3); a[i] = .25 + .75 * r() ** 3; }
  const g = new BufferGeometry(), u = { h: { value: 800 }, k: { value: k } }; g.setAttribute('position', new BufferAttribute(p, 3)); g.setAttribute('a', new BufferAttribute(a, 1));
  const m = new Points(g, new ShaderMaterial({ transparent: true, depthWrite: false, blending: AdditiveBlending, uniforms: u, vertexShader: `attribute float a; uniform float h; varying float v; void main(){ vec4 p=modelViewMatrix*vec4(position,1.); float d=-p.z; v=a*smoothstep(.3,1.6,d)*smoothstep(46.,24.,d); gl_PointSize=clamp(h*${size.toFixed(4)}*(.5+a)/d,1.,64.); gl_Position=projectionMatrix*p; }`, fragmentShader: 'varying float v; uniform float k; void main(){ float d=length(gl_PointCoord-.5)*2.; float e=pow(max(0.,1.-d),1.8); gl_FragColor=vec4(vec3(.62,.72,1.)*e*v*k,1.); }' })); m.frustumCulled = false;
  return { mesh: m, size(h: number) { u.h.value = h; }, light(v: number) { u.k.value = v; m.visible = v > 0; } };
}
