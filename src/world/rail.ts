/**
 * SignalFailure: a glass model railway with its own planning chart standing on it. Along the track is distance, upwards is time, and every train
 * draws its line as it goes. The morning runs, jams, runs back to the one decision, and runs again with that decision changed.
 */
import { BufferAttribute, BufferGeometry, CatmullRomCurve3, CircleGeometry, Color, CylinderGeometry, DoubleSide, DynamicDrawUsage, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, PlaneGeometry, Quaternion, ShaderMaterial, TorusGeometry, TubeGeometry, Vector3 } from 'three';
import { BLUE, box, ease, facet, film, glass, INK, metal, mix, pebble, pile, RED, rest, shadow, sheet, solid, span, wire } from './studio';
import { pin, type Machine } from './machine';

// start tick, ticks held at Vadodara in the jam, knock-on hold one station later. The same six trains as in the chart on the project's page.
const TRAINS = [[1, 12.5, 0], [5, 10.6, 1.4], [9, 8.6, 2.6], [13, 6.4, 3.6], [17, 4.2, 4.4], [21, 2, 5]], HOP = 4.6, DWELL = .7, TICKS = 45, CARS = 3;
const X = (s: number) => (s - 2) * 2.05, Y = (t: number) => .62 + t / TICKS * 2.05;
const line = (i: number, jam: number) => { const [t0, h2, h3] = TRAINS[i], p: [number, number][] = [[t0 - 1, 0]]; let t = t0 - 1; for (let s = 1; s < 5; s++) { t += HOP; p.push([t, s]); t += DWELL + (s === 2 ? h2 * jam : s === 3 ? h3 * jam : 0); p.push([t, s]); } return p; };
const where = (p: [number, number][], t: number) => { if (t <= p[0][0]) return (t - p[0][0]) / HOP; for (let k = 1; k < p.length; k++) if (t <= p[k][0]) { const [a, sa] = p[k - 1], [b, sb] = p[k]; return sa + (sb - sa) * (t - a) / (b - a || 1); } return 4 + (t - p[p.length - 1][0]) / HOP; };
/** The loop past platform 6: leaves the main line at -1.9 and comes back at 1.5. */
const loop = (x: number) => .56 * ease(span(x, -2.05, -1.25)) * (1 - ease(span(x, .75, 1.55)));

const LENS = .15;
export async function rail(): Promise<Machine> {
  const root = new Group(), model = new Group(); root.add(model);
  const slab = new Mesh(facet(11, 2.5, .3, .3, .05, 2).rotateX(-Math.PI / 2), glass({ thickness: .5, ior: 1.42, roughness: .04, dispersion: 3, attenuationColor: new Color('#4aa6ff'), attenuationDistance: .9 })); slab.position.set(0, -.2, .1); const rim = wire(slab.geometry, INK, .35, 30, false); rim.position.copy(slab.position); model.add(slab, rim);
  await rest();
  const bed = new Mesh(facet(10.9, 2.36, .04, .28, .006, 1).rotateX(-Math.PI / 2), solid('#f6f8fc', { roughness: .85, envMapIntensity: .55 })); bed.position.set(0, -.025, .1); model.add(bed); const pool = shadow(13, 4.4, INK, .26); pool.position.set(0, -.5, .1); model.add(pool);
  await rest();
  // Track: sleepers in ink, rails in steel.
  const ties: [number, number, number][] = []; for (let x = -5.3; x < 5.35; x += .12) ties.push([x, 0, 0]); for (let x = -1.9; x < 1.45; x += .12) { const z = loop(x); if (z > .16) ties.push([x, z, Math.atan2(loop(x + .01) - loop(x - .01), .02)]); }
  const tie = new InstancedMesh(box(.045, .02, .25), solid(INK, { roughness: .6 }), ties.length), M = new Matrix4(), Q = new Quaternion(), V = new Vector3(), S = new Vector3(1, 1, 1), UP = new Vector3(0, 1, 0); ties.forEach(([x, z, a], i) => { M.compose(V.set(x, .006, z), Q.setFromAxisAngle(UP, -a), S); tie.setMatrixAt(i, M); }); model.add(tie);
  const steel = metal('#7d86ad', { roughness: .25 }), rails = pile(); for (const s of [-.075, .075]) { rails.add(box(10.7, .03, .018), 0, .03, s); rails.add(new TubeGeometry(new CatmullRomCurve3([...Array(60)].map((_, i) => { const x = -2.05 + i / 59 * 3.6; return new Vector3(x, .032, loop(x) + s); })), 140, .012, 6)); } model.add(rails.mesh(steel));
  await rest();
  // The station: two platforms, their numbers, and a glass roof.
  const deck = pile().add(pebble(1.62, .2, .1, .05, .012, 1, 5).rotateX(-Math.PI / 2), -.42, .05, .28).add(pebble(1.62, .2, .1, .05, .012, 1, 5).rotateX(-Math.PI / 2), -.42, .05, .86).add(pebble(1.62, .2, .1, .05, .012, 1, 5).rotateX(-Math.PI / 2), -.42, .05, -.28); model.add(deck.mesh(solid('#ffffff', { roughness: .5, envMapIntensity: .66 })));
  await rest();
  const posts = pile(); for (const x of [-1.1, -.42, .26]) for (const z of [-.28, .86]) posts.add(new CylinderGeometry(.012, .012, .5, 8), x, .34, z); model.add(posts.mesh(solid(INK))); const roof = new Mesh(facet(1.74, 1.42, .045, .2, .014, 2).rotateX(-Math.PI / 2 + .05), glass({ thickness: .12, ior: 1.3, roughness: .02, attenuationColor: new Color('#5ab0ff'), attenuationDistance: .4 })); roof.position.set(-.42, .62, .29); model.add(roof); const re = wire(roof.geometry, INK, .3, 30, false); re.position.copy(roof.position); model.add(re);
  await rest();
  const sign = (n: string, z: number, on: string) => { const g = new Group(), m = new Mesh(new PlaneGeometry(.26, .26), new MeshBasicMaterial({ map: sheet(256, 256, (x, font) => { x.fillStyle = on; x.fillRect(0, 0, 256, 256); x.fillStyle = '#fff'; font(210, 640); x.textAlign = 'center'; x.fillText(n, 124, 204); }), side: DoubleSide, toneMapped: false })); m.position.y = .33; g.add(m, pile().add(box(.02, .24, .02), 0, .1, -.01).mesh(solid(INK))); g.position.set(.52, .02, z); model.add(g); return g; };
  await rest();
  sign('3', .24, '#14123C'); sign('6', .84, '#0064B8');
  // Trains: three cars each. The red one is 12658.
  const N = TRAINS.length * CARS, cars = new InstancedMesh(pebble(.3, .17, .15, .045, .02, 3, 6), solid('#ffffff', { roughness: .16, envMapIntensity: .9 }), N), panes = new InstancedMesh(box(.24, .055, .154), new MeshBasicMaterial({ color: '#cfe6ff' }), N); for (const m of [cars, panes]) { m.instanceMatrix.setUsage(DynamicDrawUsage); m.frustumCulled = false; model.add(m); } const tone = [RED, INK, INK, INK, INK, INK]; for (let i = 0; i < N; i++) cars.setColorAt(i, tone[Math.floor(i / CARS)]);
  await rest();
  const under = new InstancedMesh(new PlaneGeometry(.46, .36).rotateX(-Math.PI / 2), new ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { c: { value: INK } }, vertexShader: 'varying vec2 u; void main(){ u=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 u; uniform vec3 c; void main(){ float d=length(max(abs(u)-vec2(.5,.2),0.)/vec2(.5,.8)); float a=1.-smoothstep(0.,1.,d); gl_FragColor=vec4(c,a*a*.42); }' }), N); under.instanceMatrix.setUsage(DynamicDrawUsage); under.frustumCulled = false; under.renderOrder = 1; model.add(under);
  await rest();
  // The chart: a pane of glass with the lines cut into it.
  const chart = new Group(); chart.position.z = -.62; model.add(chart); const pane = new Mesh(new PlaneGeometry(8.6, 2.3), film({ color: '#e8f1ff', side: DoubleSide, roughness: .05 }, .16, .3)); pane.position.y = 1.7; chart.add(pane); const grid = pile(); for (let s = 0; s < 5; s++) grid.add(box(s === 2 ? .014 : .006, 2.3, .004), X(s), 1.7, 0); chart.add(grid.mesh(new MeshBasicMaterial({ color: INK, transparent: true, opacity: .4 })));
  await rest();
  const lu = { now: { value: 0 }, jam: { value: 1 }, ink: { value: INK }, red: { value: RED }, blue: { value: BLUE } }, ribbons = (jam: number, z: number) => {
    const p: number[] = [], a: number[] = []; TRAINS.forEach((_, i) => { const w = i ? .017 : .032, pts = line(i, jam); for (let k = 1; k < pts.length; k++) { const [t0, s0] = pts[k - 1], [t1, s1] = pts[k], dx = X(s1) - X(s0), dy = Y(t1) - Y(t0), l = Math.hypot(dx, dy) || 1, nx = -dy / l * w, ny = dx / l * w, ex = dx / l * w, ey = dy / l * w, q = [[X(s0) - ex + nx, Y(t0) - ey + ny, t0], [X(s0) - ex - nx, Y(t0) - ey - ny, t0], [X(s1) + ex - nx, Y(t1) + ey - ny, t1], [X(s1) + ex + nx, Y(t1) + ey + ny, t1]]; for (const j of [0, 1, 2, 0, 2, 3]) { p.push(q[j][0], q[j][1], z); a.push(q[j][2], i ? 0 : 1, jam); } } });
    const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(p), 3)); g.setAttribute('a', new BufferAttribute(new Float32Array(a), 3)); const m = new Mesh(g, new ShaderMaterial({ side: DoubleSide, transparent: true, depthWrite: false, uniforms: lu, vertexShader: 'attribute vec3 a; varying vec3 v; varying float h; void main(){ v=a; h=(position.y-.62)/2.05*45.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec3 v; varying float h; uniform float now,jam; uniform vec3 ink,red,blue; void main(){ if(h>now+.25) discard; float o=v.z>.5?jam:1.-jam; vec3 c=v.y>.5?red:(v.z>.5?ink:blue); gl_FragColor=vec4(c,o); }' })); m.renderOrder = 5; return m; };
  chart.add(ribbons(1, .02), ribbons(0, .024));
  const cursor = new Mesh(box(8.6, .012, .012), new MeshBasicMaterial({ color: BLUE })); cursor.position.z = .03; chart.add(cursor); const fall = new Mesh(new PlaneGeometry(8.6, 1), new MeshBasicMaterial({ color: BLUE, transparent: true, opacity: .05, depthWrite: false, side: DoubleSide })); chart.add(fall);
  await rest();
  // The turnout: the one place where a decision goes in.
  const ring = new Mesh(new TorusGeometry(.2, .018, 12, 60).rotateX(Math.PI / 2), new MeshBasicMaterial({ color: RED, transparent: true })); ring.position.set(-1.95, .06, .04); model.add(ring); const ringM = ring.material as MeshBasicMaterial;
  await rest();
  // The signal past the platform end. It stands at red while the trains queue and clears once the replay sends 12658 the other way. Its red lens is the way out of this room.
  const mast = new Group(); mast.position.set(2.12, 0, .74); mast.rotation.y = .12; model.add(mast); mast.add(pile().add(new CylinderGeometry(.022, .026, 1.02, 16), 0, .5, 0).add(new CylinderGeometry(.08, .1, .05, 24), 0, .02, 0).mesh(solid(INK, { roughness: .4 })));
  const head = new Mesh(pebble(.42, .8, .12, .19, .025, 3, 10), solid(INK, { roughness: .3 })); head.position.y = 1.32; mast.add(head); const rims = pile(); for (const y of [1.135, 1.505]) rims.add(new TorusGeometry(LENS + .012, .014, 12, 48), 0, y, .075); mast.add(rims.mesh(metal('#e6ebfa', { roughness: .2 })));
  const lamp = (y: number, c: Color) => { const m = new Mesh(new CircleGeometry(LENS, 48), new ShaderMaterial({ uniforms: { c: { value: c }, on: { value: 1 } }, vertexShader: 'varying vec2 u; void main(){ u=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 u; uniform vec3 c; uniform float on; void main(){ float d=length(u), g=smoothstep(1.,.0,d), s=smoothstep(.34,.0,length(u-vec2(-.3,.38))); vec3 dark=c*.16+vec3(.01); gl_FragColor=vec4(mix(dark,c*(.75+1.5*g*g),on)+s*(.16+.3*on),1.); }' })); m.position.set(0, y, .078); mast.add(m); return m; };
  const stop = lamp(1.505, RED), go = lamp(1.135, BLUE), lit = (m: Mesh, v: number) => { (m.material as ShaderMaterial).uniforms.on.value = v; };
  await rest();
  const jamP = TRAINS.map((_, i) => line(i, 1)), freeP = TRAINS.map((_, i) => line(i, 0)); 
  return {
    root, pins: [pin(model, X(2) - .5, .95, .3), pin(model, -1.95, .1, .04), pin(chart, X(2), Y(29.6), .03)], aim: pin(stop), door: [pin(stop), pin(stop, LENS), pin(stop, 0, LENS)], name: p => 1 - .62 * ease(span(p, .1, .3)),
    update({ p, t, px, py, slim, f = 0 }) {
      const a = span(p, .12, .44), b = span(p, .47, .6), c = span(p, .66, .95), back = 9.2, now = p < .455 ? a * 34 : p < .64 ? mix(34, back, ease(b)) : mix(back, 37, c), fixed = p >= .63, flip = ease(span(p, .6, .66)), jam = 1 - flip; lu.now.value = now; lu.jam.value = jam;
      lit(stop, Math.max(span(p, .24, .28) * jam, span(f, 0, .16))); lit(go, 1 - Math.max(span(p, .24, .28) * jam, span(f, 0, .1))); cursor.position.y = Y(now); fall.scale.y = Y(now) - .55; fall.position.y = .55 + fall.scale.y / 2;
      let ahead = 1e9; TRAINS.forEach((_, i) => {
        const on = fixed && i === 0, x0 = X(where((fixed ? freeP : jamP)[i], now + Math.min(0, 0))); let x = x0; if (on) x = x0 < -.05 ? x0 : now < 30 ? Math.min(x0, .02) : x0; else { x = Math.min(x0, ahead - 1.08); ahead = x; }
        for (let k = 0; k < CARS; k++) { const cx = x - k * .325 + .02, z = on ? loop(cx) : 0, yaw = on ? Math.atan2(loop(cx + .02) - loop(cx - .02), .04) : 0, show = Math.abs(cx) < 5.4 ? 1 : 0; M.compose(V.set(cx, .135, z), Q.setFromAxisAngle(UP, -yaw), S.set(show, show, show)); cars.setMatrixAt(i * CARS + k, M); M.compose(V.set(cx, .158, z), Q, S); panes.setMatrixAt(i * CARS + k, M); M.compose(V.set(cx, .012, z), Q, S); under.setMatrixAt(i * CARS + k, M); } }); S.set(1, 1, 1);
      cars.instanceMatrix.needsUpdate = panes.instanceMatrix.needsUpdate = under.instanceMatrix.needsUpdate = true; const near = span(p, .54, .6) * (1 - span(p, .82, .9)); ring.scale.setScalar(mix(2.2, 1 + .12 * Math.sin(t * 4), near)); ringM.opacity = near; ringM.color.copy(RED).lerp(BLUE, flip);
      const close = near * (1 - span(p, .68, .78)); model.rotation.set(mix(.36, .5, close) - py * .08, mix(-.3, -.12, ease(span(p, .1, .5))) + px * .16, 0); model.position.set(mix(0, 1.25, close) - px * .1, mix(-1.12, -.7, close), mix(-.2, 2, close)); model.scale.setScalar(mix(.9, 1, ease(span(p, 0, .2))) * (slim ? .62 : 1));
    },
  };
}
