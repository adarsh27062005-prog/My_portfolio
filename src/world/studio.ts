/** Light and materials. Glass is lit the way photographers light it: bright strips on black for the dark rooms, black flags on white for the light ones. */
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { AdditiveBlending, BackSide, BoxGeometry, type BufferGeometry, CanvasTexture, Color, DoubleSide, EdgesGeometry, ExtrudeGeometry, LinearMipmapLinearFilter, LineBasicMaterial, LineSegments, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial, PlaneGeometry, type PMREMGenerator, Scene, ShaderMaterial, Shape, SphereGeometry, SRGBColorSpace, type Texture } from 'three';

export const RED = new Color('#FF0051'), BLUE = new Color('#008BFB'), INK = new Color('#14123C'), PAPER = new Color('#E9ECF1'), WHITE = new Color('#ffffff'), FIRE = new Color('#FF7A2E');
const lamp = (s: Scene, w: number, h: number, x: number, y: number, z: number, c: Color | string, k: number) => { const m = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ color: new Color(c).multiplyScalar(k), side: DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };

/** A phone shows a machine a few hundred points wide: coarser curves and half-size drawings look the same there and cost a third. */
export const SMALL = matchMedia('(max-width:820px),(max-aspect-ratio:1/1)').matches;
/** A breath between two heavy steps, so the page can answer a finger. */
export const rest = () => new Promise<void>(r => setTimeout(r));

/** three.js works out the light of a room in one go, over forty small pictures. Here it does the same work with a breath in between. */
type Light = { pmrem: PMREMGenerator; ahead(work: () => void): Promise<void> }; type Inside = { _applyPMREM(t: unknown): void; _allocateTarget(): unknown; _cubeMapGenerator: { render(t: unknown, lod: number, m: unknown): void } };
async function bake(E: Light, s: Scene, size: number) {
  const g = E.pmrem as unknown as Inside, shot = () => E.pmrem.fromScene(s, 0, .1, 100, { size }); if (!g._applyPMREM || !g._allocateTarget || !g._cubeMapGenerator?.render) { await E.ahead(() => shot().dispose()); return shot(); }   // another version of three.js may be built differently
  const swap = (o: object, k: string, v: unknown, work: () => void) => { Object.defineProperty(o, k, { value: v, configurable: true }); try { work(); } finally { delete (o as Record<string, unknown>)[k]; } }, skip = () => {}, c = g._cubeMapGenerator, draw = c.render;
  let t!: ReturnType<typeof shot>; await E.ahead(() => swap(g, '_applyPMREM', skip, () => { t = shot(); })); await rest(); swap(g, '_applyPMREM', skip, () => swap(g, '_allocateTarget', () => t, shot)); await rest();   // the lamps, seen in six directions
  await E.ahead(() => g._applyPMREM(t)); for (let k = 0; k < t.texture.mipmaps!.length; k++) { await rest(); swap(c, 'render', (a: unknown, lod: number, m: unknown) => { if (lod === k) draw.call(c, a, lod, m); }, () => g._applyPMREM(t)); } return t;   // the same light, softer from step to step
}
export async function lights(E: Light, dark: boolean, tint: Color, size = 512): Promise<Texture> {
  const s = new Scene(); s.add(new Mesh(new SphereGeometry(30, 32, 16), new MeshBasicMaterial({ color: dark ? tint.clone().multiplyScalar(.35) : new Color('#ffffff').lerp(tint, .35).multiplyScalar(.95), side: BackSide })));
  if (dark) {
    lamp(s, 9, 3.2, 0, 14, 2, '#ffffff', 7); lamp(s, 2.2, 16, -14, 2, 3, RED, 11); lamp(s, 2.2, 16, 14, 1, 2, BLUE, 11);
    lamp(s, .7, 14, -9, 0, 12, '#ffffff', 6); lamp(s, .7, 14, 10, 3, 11, '#ffffff', 4.5); lamp(s, 12, 1, 0, -12, 6, BLUE, 3); lamp(s, 5, 5, 3, 4, -16, '#8f8bd8', 1.4);
  } else {
    lamp(s, 10, 5, 0, 15, 3, '#ffffff', 3.4); lamp(s, 1.7, 18, -12, 0, 6, INK, 1); lamp(s, 1.7, 18, 12, 0, 6, INK, 1); lamp(s, .8, 16, -6, 0, 14, INK, 1);
    lamp(s, 16, 1.4, 0, -11, 8, INK, 1); lamp(s, 2.4, 12, 15, 3, -4, BLUE, 2.6); lamp(s, 2.4, 12, -15, 2, -4, RED, 2.6); lamp(s, 3, 8, 4, 2, 16, '#ffffff', 2.4);
  }
  const t = (await bake(E, s, size)).texture; setTimeout(() => s.traverse(o => { if (o instanceof Mesh) { o.geometry.dispose(); (o.material as MeshBasicMaterial).dispose(); } }), 4000); return t;
}

export const glass = (o: Partial<ConstructorParameters<typeof MeshPhysicalMaterial>[0]> = {}) => new MeshPhysicalMaterial({ color: 0xffffff, roughness: .035, metalness: 0, transmission: 1, thickness: .8, ior: 1.48, dispersion: 4, attenuationColor: new Color('#c9d4ff'), attenuationDistance: 5, envMapIntensity: 1.15, side: DoubleSide, ...o });
export const solid = (color: Color | string, o: Partial<ConstructorParameters<typeof MeshStandardMaterial>[0]> = {}) => new MeshStandardMaterial({ color, roughness: .45, metalness: 0, ...o });
export const metal = (color: Color | string = '#dfe3f2', o: Partial<ConstructorParameters<typeof MeshStandardMaterial>[0]> = {}) => new MeshStandardMaterial({ color, roughness: .16, metalness: 1, ...o });
/** Light itself. k above 1 makes it glow. */
export const glow = (color: Color | string, k = 2) => new MeshBasicMaterial({ color: new Color(color).multiplyScalar(k), toneMapped: false });

/** Fine bright lines along the edges: what makes glass read as a drawing of itself. */
export function wire(g: BufferGeometry, color: Color | string, opacity = .5, angle = 25, add = true) { return new LineSegments(new EdgesGeometry(g, angle), new LineBasicMaterial({ color, transparent: true, opacity, depthWrite: false, ...(add ? { blending: AdditiveBlending } : {}) })); }

/** The site's own shape: a rectangle with two cut corners, as a solid with polished edges. */
export function facet(w: number, h: number, d: number, cut: number, bevel = .04, steps = 3) {
  const x = w / 2 - bevel, y = h / 2 - bevel, s = new Shape(); s.moveTo(-x, -y + cut); s.lineTo(-x, y); s.lineTo(x - cut, y); s.lineTo(x, y - cut); s.lineTo(x, -y); s.lineTo(-x + cut, -y); s.closePath();
  const g = new ExtrudeGeometry(s, { depth: d - bevel * 2, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: SMALL ? Math.min(2, steps) : steps, curveSegments: 1 }); g.translate(0, 0, -(d - bevel * 2) / 2); return g;
}
/** A rectangle with round corners as a solid. */
export function pebble(w: number, h: number, d: number, r: number, bevel = .04, steps = 4, curve = 10) {
  const x = w / 2 - bevel, y = h / 2 - bevel, q = Math.max(.001, r - bevel), s = new Shape(); s.moveTo(-x + q, -y); s.lineTo(x - q, -y); s.absarc(x - q, -y + q, q, -Math.PI / 2, 0, false); s.lineTo(x, y - q); s.absarc(x - q, y - q, q, 0, Math.PI / 2, false); s.lineTo(-x + q, y); s.absarc(-x + q, y - q, q, Math.PI / 2, Math.PI, false); s.lineTo(-x, -y + q); s.absarc(-x + q, -y + q, q, Math.PI, Math.PI * 1.5, false);
  const g = new ExtrudeGeometry(s, { depth: Math.max(.001, d - bevel * 2), bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: SMALL ? Math.min(2, steps) : steps, curveSegments: SMALL ? Math.ceil(curve * .6) : curve }); g.translate(0, 0, -Math.max(.001, d - bevel * 2) / 2); return g;
}
export const box = (w: number, h: number, d: number) => new BoxGeometry(w, h, d);
export const mix = (a: number, b: number, t: number) => a + (b - a) * t, clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v)), span = (v: number, a: number, b: number) => clamp((v - a) / (b - a)), ease = (t: number) => t * t * (3 - 2 * t), out = (t: number) => 1 - Math.pow(1 - t, 3);

/**
 * Glass for things that come in hundreds. No refraction: a thin film that shows its reflections and rims and lets the rest through.
 * With `lit`, every instance also carries a light of its own (attribute `lamp`: colour, and how much body it gets).
 */
export function film(o: Partial<ConstructorParameters<typeof MeshStandardMaterial>[0]> = {}, body = .07, rim = .55, lit = false) {
  const m = new MeshStandardMaterial({ color: '#dfe6ff', roughness: .12, metalness: 0, transparent: true, depthWrite: false, envMapIntensity: 1.6, ...o });
  m.onBeforeCompile = s => {
    if (lit) { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 lamp; varying vec4 vLamp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLamp = lamp;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vLamp;'); }
    s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `
      float edgeK = pow(1.-abs(dot(normalize(vViewPosition),normal)),2.6); vec3 spec = reflectedLight.directSpecular+reflectedLight.indirectSpecular; float a = ${body.toFixed(3)}+edgeK*${rim.toFixed(3)}+max(spec.r,max(spec.g,spec.b))*.75;
      ${lit ? 'outgoingLight += vLamp.rgb*(.55+edgeK*1.4); a += vLamp.a;' : ''}
      diffuseColor.a = clamp(a,0.,1.)*opacity;
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => `film${body}${rim}${lit}`; return m;
}

/** Many small solids of one material as a single mesh. */
export function pile() { const all: BufferGeometry[] = []; const me = { add(g: BufferGeometry, x = 0, y = 0, z = 0, ry = 0) { const q = g.index ? g.toNonIndexed() : g.clone(); q.deleteAttribute('uv1'); q.rotateY(ry).translate(x, y, z); all.push(q); return me; }, geometry: () => mergeGeometries(all), mesh: (m: ConstructorParameters<typeof Mesh>[1]) => { const o = new Mesh(mergeGeometries(all), m); o.castShadow = o.receiveShadow = true; return o; } }; return me; }
/** A drawing for a surface, in the page's own typeface. */
export function sheet(w: number, h: number, draw: (x: CanvasRenderingContext2D, font: (px: number, weight?: number) => void) => void) {
  const c = document.createElement('canvas'), x = c.getContext('2d')!, k = SMALL && w > 600 ? .5 : 1; c.width = Math.round(w * k); c.height = Math.round(h * k); x.scale(k, k); draw(x, (px, weight = 560) => { x.font = `${weight} ${px}px "Portfolio Sans", Arial, sans-serif`; (x as any).letterSpacing = `${-.02 * px}px`; });
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.minFilter = LinearMipmapLinearFilter; t.anisotropy = 8; return t;
}
/** A soft dark pool under something that stands on nothing. */
export function shadow(w: number, h: number, color: Color | string, o = .3) { const m = new Mesh(new PlaneGeometry(w, h), new ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { c: { value: new Color(color) }, o: { value: o } }, vertexShader: 'varying vec2 u; void main(){ u=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 u; uniform vec3 c; uniform float o; void main(){ vec2 q=max(abs(u)-.45,0.)/.55; float d=length(q); float a=1.-smoothstep(0.,1.,d); gl_FragColor=vec4(c,a*a*o); }' })); m.rotation.x = -Math.PI / 2; return m; }
