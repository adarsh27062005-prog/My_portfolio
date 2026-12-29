/** IFDCS: a steel plant as an architect would build it, and the satellite that reads its heat. Blue columns are the plant's usual heat. The red one is new. */
import { BoxGeometry, BufferAttribute, BufferGeometry, Color, ConeGeometry, CylinderGeometry, DirectionalLight, DoubleSide, DynamicDrawUsage, ExtrudeGeometry, Group, InstancedMesh, LatheGeometry, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, Quaternion, ShaderMaterial, Shape, SphereGeometry, CatmullRomCurve3, TubeGeometry, Vector2, Vector3 } from 'three';
import { BLUE, box, clamp, ease, facet, glass, INK, metal, mix, out, pile, RED, rest, shadow, sheet, solid, span, wire } from './studio';
import { pin, type Machine } from './machine';

/** Where the plant is always hot: x, z, radius, height. The last one is the fire, in a store that should be cold. */
const HOT = [[.55, -.62, .2, 1], [1.12, -.72, .22, .7], [1.6, -.72, .16, .52], [-1.35, .38, .3, .5], [-.75, .38, .3, .56], [-.2, .38, .18, .42], [-1.5, -.78, .3, .26]], FIRE = [1.62, .82, .2, 1.5];

export async function plant(): Promise<Machine> {
  const root = new Group(), model = new Group(), land = new Group(); root.add(model); model.add(land);
  const W = 5, D = 3.3, tile = new Mesh(facet(W, D, .34, .46, .05, 3).rotateX(-Math.PI / 2), glass({ thickness: .5, ior: 1.42, roughness: .04, dispersion: 3, attenuationColor: new Color('#4aa6ff'), attenuationDistance: .9 })); tile.position.y = -.24; land.add(tile);
  await rest();
  const rim = wire(tile.geometry, INK, .35, 30, false); rim.position.copy(tile.position); land.add(rim);
  await rest();
  const plan = sheet(2048, 1352, x => { const X = (v: number) => (v / W + .5) * 2048, Z = (v: number) => (v / D + .5) * 1352; x.fillStyle = '#f6f8fc'; x.fillRect(0, 0, 2048, 1352); x.strokeStyle = 'rgba(20,18,60,.10)'; x.lineWidth = 2; for (let i = -2.5; i <= 2.5; i += .25) { x.beginPath(); x.moveTo(X(i), 0); x.lineTo(X(i), 1352); x.stroke(); } for (let i = -1.75; i <= 1.75; i += .25) { x.beginPath(); x.moveTo(0, Z(i)); x.lineTo(2048, Z(i)); x.stroke(); }
    x.strokeStyle = '#dfe4ee'; x.lineWidth = 62; x.lineJoin = 'round'; x.beginPath(); x.moveTo(X(-2.6), Z(-.06)); x.lineTo(X(.95), Z(-.06)); x.lineTo(X(.95), Z(1.8)); x.moveTo(X(.95), Z(-.06)); x.lineTo(X(2.6), Z(-.06)); x.stroke(); x.strokeStyle = '#14123C'; x.lineWidth = 4; for (const z of [1.18, 1.26, 1.42, 1.5]) { x.beginPath(); x.moveTo(0, Z(z)); x.lineTo(2048, Z(z)); x.stroke(); } x.lineWidth = 5; for (let i = -2.5; i < 2.5; i += .07) for (const z of [1.22, 1.46]) { x.beginPath(); x.moveTo(X(i), Z(z - .07)); x.lineTo(X(i), Z(z + .07)); x.stroke(); } });
  const board = facet(W - .14, D - .14, .05, .42, .008, 1), P = board.attributes.position, uv = board.attributes.uv; for (let i = 0; i < P.count; i++) uv.setXY(i, P.getX(i) / W + .5, P.getY(i) / D + .5); board.rotateX(-Math.PI / 2);
  await rest();
  const base = new Mesh(board, new MeshStandardMaterial({ map: plan, color: '#eef1f8', roughness: .85, envMapIntensity: .3 })); base.position.y = -.03; base.receiveShadow = true; land.add(base);
  // Buildings. White acrylic, ink for whatever burns, steel for the pipes.
  const saw = (w: number, d: number, h: number, n: number) => { const s = new Shape(); s.moveTo(-w / 2, 0); for (let i = 0; i < n; i++) { const a = -w / 2 + w * i / n; s.lineTo(a, h * 1.5); s.lineTo(a + w / n, h); } s.lineTo(w / 2, 0); s.closePath(); const g = new ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); g.translate(0, 0, -d / 2); return g; };
  await rest();
  const cyl = (r: number, h: number, r2 = r) => new CylinderGeometry(r2, r, h, 28).translate(0, h / 2, 0), hut = (w: number, h: number, d: number) => box(w, h, d).translate(0, h / 2, 0);
  await rest();
  const white = pile().add(saw(1.7, .42, .3, 8), -1.35, 0, -1.02).add(saw(1.7, .42, .24, 8), -1.35, 0, -.52).add(hut(.44, .3, .34), -.2, 0, -1.05).add(hut(.3, .46, .2), .02, 0, -.62).add(saw(.92, .62, .26, 4), 1.62, 0, .72).add(hut(.36, .16, .24), .62, 0, .86).add(hut(.2, .34, .2), 2.12, 0, -.2);
  await rest();
  for (let i = 0; i < 3; i++) white.add(cyl(.13, .72), 1.02 + i * .3, 0, -.82).add(new SphereGeometry(.13, 24, 12, 0, 7, 0, 1.6), 1.02 + i * .3, .72, -.82); for (let i = 0; i < 5; i++) white.add(hut(.03, .34 + i * .13, .06), -.02 + i * .1, 0, -.3);
  await rest();
  land.add(white.mesh(solid('#ffffff', { roughness: .6, envMapIntensity: .36 })));
  await rest();
  const furnace = new LatheGeometry([[0, 0], [.27, 0], [.27, .12], [.2, .2], [.25, .55], [.21, .92], [.13, 1.12], [.13, 1.26], [.07, 1.34], [.07, 1.5], [0, 1.5]].map(([a, b]) => new Vector2(a, b)), 40), dark = pile().add(furnace, .55, 0, -.62); for (let i = 0; i < 12; i++) dark.add(hut(.1, .24, .34), -1.66 + i * .135, 0, .4); for (const [x, z, h] of [[-.42, -1.3, 1.45], [-.2, -1.3, 1.3], [2.2, -.86, 1.6], [-2.02, .4, 1.2]]) dark.add(cyl(.055, h, .035), x, 0, z); for (const [x, z, r] of [[-1.6, .92, .2], [-1.1, .98, .25], [-.55, .92, .18]]) dark.add(new ConeGeometry(r, r * .8, 26).translate(0, r * .4, 0), x, 0, z);
  await rest();
  land.add(dark.mesh(solid(INK, { roughness: .32, envMapIntensity: 1.1 })));
  await rest();
  const bands = pile(); for (const [x, z, h] of [[-.42, -1.3, 1.45], [-.2, -1.3, 1.3], [2.2, -.86, 1.6], [-2.02, .4, 1.2]]) bands.add(new CylinderGeometry(.0395, .042, .12, 24), x, h - .12, z); land.add(bands.mesh(solid(RED, { roughness: .4 })));
  await rest();
  const pipe = (r: number, ...v: number[][]) => new TubeGeometry(new CatmullRomCurve3(v.map(q => new Vector3(q[0], q[1], q[2])), false, 'catmullrom', .12), 60, r, 10); const pipes = pile().add(pipe(.035, [.55, 1.42, -.62], [.55, 1.62, -.62], [.8, 1.6, -.62], [1.02, 1.2, -.7], [1.02, .84, -.82])).add(pipe(.028, [1.02, .3, -.66], [1.3, .3, -.62], [1.62, .3, -.66])).add(pipe(.022, [-.02, .26, -.3], [.36, .26, -.42], [.55, .3, -.62])).add(pipe(.03, [1.62, .74, -.82], [2.0, .74, -.84], [2.2, .7, -.86])); land.add(pipes.mesh(metal('#cfd5e6', { roughness: .22 })));
  await rest();
  const tanks = pile().add(cyl(.24, .36), .34, 0, .32).add(cyl(.18, .28), .36, 0, .78); land.add(tanks.mesh(glass({ thickness: .3, attenuationColor: new Color('#5fb0ff'), attenuationDistance: .5, roughness: .05 })));
  await rest();
  const sun = new DirectionalLight('#fff6ee', 1.45); sun.position.set(-2.6, 4.2, 2.4); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); const sc = sun.shadow.camera; sc.left = -3; sc.right = 3; sc.top = 2.6; sc.bottom = -2.6; sc.near = 1; sc.far = 10; sun.shadow.radius = 3; sun.shadow.bias = -.0006; sun.shadow.normalBias = .015; land.add(sun, sun.target);   // the light turns with the model, so its shadows never change
  const pool = shadow(7.4, 5.2, INK, .34); pool.position.y = -.62; land.add(pool);
  // Heat, one column per pixel of the satellite's picture.
  const NX = 30, NZ = 20, N = NX * NZ, bars = new InstancedMesh(new BoxGeometry(.105, 1, .105).translate(0, .5, 0), new MeshStandardMaterial({ color: '#ffffff', roughness: .2, transparent: true, opacity: .86, envMapIntensity: .5, emissive: '#ffffff', emissiveIntensity: 0 }), N); bars.instanceMatrix.setUsage(DynamicDrawUsage); bars.frustumCulled = false; bars.renderOrder = 3;
  await rest();
  const at = [...Array(N)].map((_, i) => { const x = (i % NX - (NX - 1) / 2) * .155, z = (Math.floor(i / NX) - (NZ - 1) / 2) * .155, g = (h: number[]) => h[3] * Math.exp(-((x - h[0]) ** 2 + (z - h[1]) ** 2) / (2 * h[2] * h[2])); return { x, z, usual: HOT.reduce((s, h) => s + g(h), 0), fire: g(FIRE), r: Math.abs(Math.sin(i * 78.233) * 43758.5) % 1 }; }).filter(b => b.usual > .06 || b.fire > .06); bars.count = at.length; land.add(bars);
  const sky = new Color('#5cb8ff'), M = new Matrix4(), Q = new Quaternion(), V = new Vector3(), S = new Vector3(), C = new Color();
  // The satellite and the strip of ground it sees.
  const sat = new Group(), body = pile().add(box(.3, .3, .42)).add(new CylinderGeometry(.13, .05, .12, 28), 0, -.21, 0); sat.add(body.mesh(solid('#ffffff', { roughness: .4, envMapIntensity: .62 }))); const cellT = sheet(512, 192, x => { x.fillStyle = '#0a4fae'; x.fillRect(0, 0, 512, 192); for (let i = 0; i < 8; i++) for (let j = 0; j < 3; j++) { x.fillStyle = (i + j) % 2 ? '#008BFB' : '#0a78dc'; x.fillRect(i * 64 + 3, j * 64 + 3, 58, 58); } });
  await rest();
  for (const s of [-1, 1]) { const w = new Mesh(new PlaneGeometry(.95, .36), new MeshStandardMaterial({ map: cellT, side: DoubleSide, roughness: .25, metalness: .3 })); w.rotation.set(-1.05, 0, 0); w.position.set(0, .03, s * .74); w.rotation.set(-Math.PI / 2, 0, Math.PI / 2); sat.add(w); } sat.add(pile().add(box(.02, .02, 1.6)).mesh(metal())); land.add(sat);
  await rest();
  const cone = new BufferGeometry(), a = [0, 1.7, 0], q = [[-.1, 0, -1.6], [.1, 0, -1.6], [.1, 0, 1.6], [-.1, 0, 1.6]]; cone.setAttribute('position', new BufferAttribute(new Float32Array([0, 1, 2, 3].flatMap(i => [...a, ...q[i], ...q[(i + 1) % 4]])), 3));
  await rest();
  const beam = new Mesh(cone, new ShaderMaterial({ transparent: true, depthWrite: false, side: DoubleSide, uniforms: { c: { value: BLUE }, o: { value: 1 } }, vertexShader: 'varying float h; void main(){ h=position.y/1.7; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying float h; uniform vec3 c; uniform float o; void main(){ gl_FragColor=vec4(c,(.20+.42*pow(1.-h,1.6))*o); }' })); beam.renderOrder = 4; land.add(beam);
  const strip = new Mesh(new PlaneGeometry(.2, 3.2).rotateX(-Math.PI / 2), new MeshBasicMaterial({ color: BLUE, transparent: true, opacity: .55, depthWrite: false })); strip.position.y = .006; strip.renderOrder = 2; land.add(strip);
  await rest();
  let shaded = false;
  return {
    root, pins: [pin(sat, 0, .1, 0), pin(land, HOT[0][0], 1.75, HOT[0][1]), pin(land, FIRE[0], 1.42, FIRE[1])], aim: pin(land, FIRE[0], .8, FIRE[1]), name: p => 1 - .3 * ease(span(p, .6, .8)),
    update({ p, t, px, py, slim }) {
      const go = ease(span(p, .56, .8)), passes = span(p, .1, .58) * 3, n = Math.min(2, Math.floor(passes)), f = passes - n, sx = (n % 2 ? -1 : 1) * mix(-2.75, 2.75, ease(clamp(f))) + px * .25 * (1 - go), known = (x: number, k: number) => n > k ? 1 : n < k ? 0 : span((n % 2 ? -1 : 1) * (sx - x), -.12, .2);
      model.rotation.set(mix(.62, .5, go) - py * .1, mix(-.5, -.98, go) + px * .2 + Math.sin(t * .3) * .02, 0); model.position.set(mix(0, -.35, go), mix(-.78, -.62, go) + Math.sin(t * .6) * .02, mix(0, .95, go)); model.scale.setScalar(mix(.84, .94, ease(span(p, 0, .2))) * (slim ? .5 : 1));
      sat.position.set(mix(sx, 4.2, go), 1.92 + go * 2.6, go * -1.6); sat.rotation.set(0, 0, Math.sin(t * .8) * .04 + px * .1); beam.position.x = strip.position.x = sx; const on = (1 - go) * Math.min(1, passes * 6); (beam.material as ShaderMaterial).uniforms.o.value = on; (strip.material as MeshBasicMaterial).opacity = .55 * on; beam.visible = strip.visible = on > .01;
      at.forEach((b, i) => {
        const k0 = known(b.x, 0), k1 = known(b.x, 1), k2 = known(b.x, 2), wave = .94 + .06 * Math.sin(t * 2.1 + b.r * 20), u = b.usual * (.5 * k0 + .5 * k1) * wave * mix(1, .62, go), h = b.fire * out(clamp(k2)) * (1 + .1 * Math.sin(t * 7 + b.r * 40) + .06 * Math.sin(t * 13 + b.r * 90)) * mix(.8, 1, go), top = u + h;
        M.compose(V.set(b.x, .002, b.z), Q, S.set(top > .015 ? 1 : 0, Math.max(.0001, top), top > .015 ? 1 : 0)); bars.setMatrixAt(i, M); C.copy(sky).lerp(BLUE, clamp(u * 1.6)); if (h > .02) C.lerp(RED, clamp(h * 6)); bars.setColorAt(i, C);
      });
      bars.instanceMatrix.needsUpdate = true; bars.instanceColor!.needsUpdate = true; if (!shaded) { shaded = true; bars.castShadow = false; }
    },
  };
}
