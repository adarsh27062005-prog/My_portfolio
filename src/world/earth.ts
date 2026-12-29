/** The Earth in front of IFDCS. It takes the retina's place on the screen, so one round thing with bright spots becomes another. Every red point is a real heat reading of the last day in the data. */
import { AdditiveBlending, BackSide, BufferAttribute, BufferGeometry, Group, Mesh, Points, ShaderMaterial, SphereGeometry, Vector3 } from 'three';
import land from '../data/land.json';
import { BLUE, box, clamp, ease, mix, pile, rest, solid, span } from './studio';
import { pin, type Machine } from './machine';

const R = 1.6, RAD = Math.PI / 180, bytes = (s: string) => Uint8Array.from(atob(s), c => c.charCodeAt(0));
/** Longitude 0 looks at the reader. */
const spot = (la: number, lo: number, r = R) => new Vector3(Math.cos(la * RAD) * Math.sin(lo * RAD) * r, Math.sin(la * RAD) * r, Math.cos(la * RAD) * Math.cos(lo * RAD) * r);
export interface Fires { satellite: string; from: string; to: string; total: number; points: string }
export const fires = fetch('/live/fires.json').then(r => r.json() as Promise<Fires>).catch(() => null);
/** Where the camera goes down: the steel country in the east of India. */
const GOAL: [number, number] = [22.8, 86.2];

export async function earth(): Promise<Machine> {
  const root = new Group(), globe = new Group(); root.add(globe);
  const size = { value: 800 }, time = { value: 0 }, near = { value: 0 };
  globe.add(new Mesh(new SphereGeometry(R * .995, 96, 64), new ShaderMaterial({ vertexShader: 'varying vec3 n,v; void main(){ vec4 p=modelViewMatrix*vec4(position,1.); n=normalize(normalMatrix*normal); v=normalize(-p.xyz); gl_Position=projectionMatrix*p; }',
    fragmentShader: 'varying vec3 n,v; void main(){ float f=1.-max(dot(n,v),0.), l=max(dot(n,normalize(vec3(-.5,.6,.65))),0.); vec3 c=mix(vec3(.006,.006,.036),vec3(.016,.02,.13),l*l); c+=vec3(0.,.24,.95)*pow(f,3.2)*(.25+.75*l); gl_FragColor=vec4(c,1.); }' })));
  await rest();
  const halo = new Mesh(new SphereGeometry(R * 1.16, 64, 48), new ShaderMaterial({ side: BackSide, transparent: true, depthWrite: false, blending: AdditiveBlending, vertexShader: 'varying vec3 n,v; void main(){ vec4 p=modelViewMatrix*vec4(position,1.); n=normalize(normalMatrix*normal); v=normalize(-p.xyz); gl_Position=projectionMatrix*p; }', fragmentShader: 'varying vec3 n,v; void main(){ float f=max(-dot(n,v),0.); gl_FragColor=vec4(vec3(.01,.26,1.)*pow(f,3.4)*1.7,1.); }' })); root.add(halo);
  await rest();
  // Land: one bit for each point of an even net over the sphere. No borders.
  const bits = bytes(land.bits), pos: number[] = []; for (let i = 0; i < land.n; i++) if (bits[i >> 3] >> (7 - i % 8) & 1) { const v = spot(Math.asin(1 - 2 * (i + .5) / land.n) / RAD, i * 137.50776405003785 % 360 - 180); pos.push(v.x, v.y, v.z); }
  const dots = (p: number[] | Float32Array, k: Float32Array | null, vs: string, fs: string, glow: boolean, lift: number) => { const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(p instanceof Float32Array ? p : new Float32Array(p), 3)); if (k) g.setAttribute('k', new BufferAttribute(k, 1));
    const m = new Points(g, new ShaderMaterial({ transparent: true, depthWrite: false, ...(glow ? { blending: AdditiveBlending } : {}), uniforms: { size, time, near }, vertexShader: `${k ? 'attribute float k;' : ''} uniform float size,time,near; varying float a; void main(){ vec4 p=modelViewMatrix*vec4(position,1.); vec3 n=normalize(normalMatrix*position); float f=dot(n,normalize(-p.xyz)); ${vs} gl_Position=projectionMatrix*p; }`, fragmentShader: `varying float a; void main(){ float d=length(gl_PointCoord-.5)*2.; ${fs} }` })); m.scale.setScalar(lift); m.frustumCulled = false; globe.add(m); return m; };
  dots(pos, null, 'a=smoothstep(.02,.55,f)*.62; gl_PointSize=min(26.,size*.0285/-p.z);', 'float e=1.-smoothstep(.72,1.,d); if(e*a<.01) discard; gl_FragColor=vec4(vec3(.33,.55,1.),e*a);', false, 1);
  await rest();
  const data = await fires; if (data) { const b = new DataView(bytes(data.points).buffer), n = b.byteLength / 5 | 0, p = new Float32Array(n * 3), k = new Float32Array(n); for (let i = 0; i < n; i++) { const v = spot(b.getInt16(i * 5, true) / 300, b.getInt16(i * 5 + 2, true) / 180); p.set([v.x, v.y, v.z], i * 3); k[i] = b.getUint8(i * 5 + 4) / 255; }
    dots(p, k, 'float w=fract(sin(dot(position.xy,vec2(91.7,47.3)))*43758.5); a=smoothstep(.0,.35,f)*(.55+.45*sin(time*(1.4+w*2.6)+w*40.))*(.35+.65*k); gl_PointSize=min(90.,size*(.034+.105*k)/-p.z);', 'float c=1.-smoothstep(.1,.34,d), h=pow(max(0.,1.-d),2.6); gl_FragColor=vec4((vec3(1.,.42,.3)*c*2.2+vec3(1.,.01,.09)*h*1.5)*a,1.);', true, 1.004); }
  await rest();
  // The satellite that reads the heat: a box between two panels, on its way round.
  const sat = new Group(), wing = pile().add(box(.3, .004, .13), -.26, 0, 0).add(box(.3, .004, .13), .26, 0, 0).mesh(solid(BLUE, { roughness: .25, envMapIntensity: 1.4 })), hull = pile().add(box(.12, .1, .12)).add(box(.44, .008, .012)).mesh(solid('#ffffff', { roughness: .35 })); sat.add(wing, hull); root.add(sat);
  const goal = spot(...GOAL), first = pos.length ? goal.clone() : goal;
  return {
    root, pins: [pin(globe, first.x, first.y, first.z)], name: () => 0, aim: pin(globe, goal.x, goal.y, goal.z),
    update({ p, t, px, py, slim, f = 0 }) {
      // The first pose has to cover the retina exactly: same size, same place. Then it steps back and turns to India.
      const back = ease(span(p, .02, .42)), turn = ease(span(p, 0, .74)), calm = 1 - ease(clamp(f * 2.2)); time.value = t; near.value = f;
      size.value = innerHeight * Math.min(devicePixelRatio || 1, 1.5);
      root.position.set(mix(3.5 * Math.sin(px * .22), 0, back), mix(3.5 * Math.sin(py * .1), slim ? .95 : .12, back), mix(slim ? -5.02 : 1.106, slim ? -6.6 : -.35, back)); globe.rotation.set((mix(4, GOAL[0], turn) + py * -4 * calm * back) * RAD, (-mix(14, GOAL[1], turn) + px * 7 * calm * back) * RAD, 0);
      const a = -2.2 + p * 3.1 + t * .03; sat.position.set(Math.sin(a) * R * 1.34, .38 + Math.cos(a * 1.3) * .5, Math.cos(a) * R * 1.34); sat.rotation.set(.5, a + .4, .35); sat.scale.setScalar(ease(span(p, .08, .3)) * .9); sat.visible = p > .08 && f < .4;
    },
  };
}
