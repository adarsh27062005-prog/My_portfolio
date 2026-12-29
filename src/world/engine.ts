/**
 * The renderer behind the glass machines. Up to two rooms are alive at once: during a flight one is seen through an opening in the other.
 * Every room is drawn into its own buffer, the two are joined at the rim of that opening, then glow and grain finish the picture.
 */
import {
  AddEquation, BufferAttribute, BufferGeometry, CanvasTexture, type Color, CustomBlending, HalfFloatType, LinearFilter, LinearMipmapLinearFilter, type Material, Mesh, NoToneMapping, OneFactor, OrthographicCamera,
  type PerspectiveCamera, PMREMGenerator, RawShaderMaterial, GLSL3, Scene, ShaderMaterial, type Texture, Vector2, Vector3, Vector4, WebGLRenderer, WebGLRenderTarget, type IUniform,
} from 'three';

/** One moment of a flight from room a to room b. Places are parts of the screen, y up; sizes of round openings are parts of its height. */
export interface Flight {
  inner: 'a' | 'b';                                                   // which of the two is seen inside the other
  disc?: [number, number, number, number]; quad?: [number, number][]; // the opening; without one the inner room fills the view
  fit: [number, number, number];                                      // where the inner picture lies: its middle and its size
  at: [number, number, number];                                       // what the camera flies at: its place and its size
  show: number; lum: number; shade: number; flood?: Color; fa: number; puff?: number; mix: number;   // puff: the flood comes as clouds, and this is how far the camera is through them
}
export interface Room { scene: Scene; camera: PerspectiveCamera; ground: Color; glow: Color; ink: Color; at: Vector2; bloom: number }

const VS = `in vec3 position; out vec2 v; void main(){ v = position.xy*.5+.5; gl_Position = vec4(position.xy,0.,1.); }`;
const tri = new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
const pass = (fragmentShader: string, uniforms: Record<string, IUniform>, extra = {}) => new RawShaderMaterial({ glslVersion: GLSL3, vertexShader: `precision highp float; ${VS}`, fragmentShader: `precision highp float; in vec2 v; out vec4 o; ${fragmentShader}`, uniforms, depthTest: false, depthWrite: false, ...extra });

/** Big type for the wall, drawn once with the page's own typeface. White on nothing: the wall gives it its colour. */
export function letters(lines: string[], width = 2048) {
  const c = document.createElement('canvas'), x = c.getContext('2d')!, f = (px: number) => { x.font = `640 ${px}px "Portfolio Sans", Arial, sans-serif`; (x as any).letterSpacing = `${-.055 * px}px`; };
  f(100); const w = Math.max(...lines.map(l => x.measureText(l).width)), px = 100 * width / (w + 8); c.width = width; c.height = Math.ceil(px * (.86 * lines.length + .16)); f(px); x.fillStyle = '#fff'; x.textBaseline = 'alphabetic';
  lines.forEach((l, i) => x.fillText(l, -px * .045, px * (.76 + .86 * i))); const t = new CanvasTexture(c); t.anisotropy = 4; t.generateMipmaps = true; t.minFilter = LinearMipmapLinearFilter; return { tex: t, ratio: c.width / c.height };
}

/** The wall behind a machine: the room's colour with a pool of light in it, and the project's name. It is part of the scene, so the glass bends it too. */
export function wall(room: Room) {
  const u = { a: { value: room.ground }, b: { value: room.glow }, at: { value: room.at }, k: { value: new Vector2(1, 1) }, w: { value: null as Texture | null }, box: { value: new Vector4(.5, .5, 1, 1) }, wc: { value: room.ink }, wo: { value: 0 }, lit: { value: 1 } };
  const m = new Mesh(tri, new ShaderMaterial({
    depthTest: false, depthWrite: false, uniforms: u,
    vertexShader: 'varying vec2 v; void main(){ v = position.xy*.5+.5; gl_Position = vec4(position.xy,1.,1.); }',
    fragmentShader: `varying vec2 v; uniform vec3 a,b,wc; uniform vec2 at,k; uniform vec4 box; uniform sampler2D w; uniform float wo,lit;
      void main(){ float d = length((v-at)*k), g = exp(-d*d*5.5); vec3 c = mix(a,b,g*lit); vec2 q = (v-box.xy)/box.zw+.5; float t = q.x>0.&&q.x<1.&&q.y>0.&&q.y<1. ? texture2D(w,q).a : 0.; gl_FragColor = vec4(mix(c,wc,t*wo),1.); }`,
  }));
  m.frustumCulled = false; m.renderOrder = -1000; room.scene.add(m); return { ...u, mesh: m };
}

export class Engine {
  renderer: WebGLRenderer; pmrem: PMREMGenerator; w = 1; h = 1; dpr = 1; aspect = 1;
  private cam = new OrthographicCamera(-1, 1, 1, -1, 0, 1); private stage = new Scene(); private quad = new Mesh(tri); private A: WebGLRenderTarget; private B: WebGLRenderTarget; private C: WebGLRenderTarget; private mips: WebGLRenderTarget[] = [];
  private door; private down; private up; private last;
  constructor(canvas: HTMLCanvasElement, samples = 4) {
    const r = this.renderer = new WebGLRenderer({ canvas, antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'high-performance' });
    r.debug.checkShaderErrors = import.meta.env.DEV; r.autoClear = false; r.toneMapping = NoToneMapping; r.info.autoReset = false; this.pmrem = new PMREMGenerator(r); this.quad.frustumCulled = false; this.stage.add(this.quad);
    const buf = (samples: number, depth: boolean) => new WebGLRenderTarget(4, 4, { type: HalfFloatType, samples, depthBuffer: depth, minFilter: LinearFilter, magFilter: LinearFilter });
    this.A = buf(samples, true); this.B = buf(samples, true); this.C = buf(0, false); for (let i = 0; i < 6; i++) this.mips.push(buf(0, false));
    this.share(); const t = (): IUniform<Texture | null> => ({ value: null });
    // Two rooms in one picture: `A` is the frame, `I` is seen through an opening in it (a round lens, a screen with four corners, or the whole view).
    // g0, g1: where the thing the camera flies at was when A was drawn, and where it is now. A held picture is moved by that, so it stays in step.
    this.door = pass(`uniform sampler2D A,I; uniform float k,show,lum,shade,bend,fa,puff; uniform vec3 fit,g0,g1,ground,flood; uniform vec4 disc; uniform vec2 q[4]; uniform int kind;
      float hash(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); } float soft(vec2 p){ vec2 i=floor(p), f=fract(p); f*=f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y); }
      void main(){ vec2 s = vec2(k,1.), p = v*s, n = vec2(0.); float d = 1.;
        if(kind==1){ vec2 e = (v-disc.xy)*s/disc.zw; float l = length(e); d = (1.-l)*min(disc.z,disc.w); n = e/max(l,1e-4); }
        if(kind==2){ d = 1e3; for(int j=0;j<4;j++){ vec2 a = q[j]*s, t = normalize(q[(j+1)%4]*s-a+1e-6); float e = t.x*(p.y-a.y)-t.y*(p.x-a.x); if(e<d){ d = e; n = vec2(t.y,-t.x); } } }
        float px = 1.3*fwidth(p.y), m = kind==0 ? 1. : smoothstep(-px,px,d); vec3 c = texture(A,(v-g1.xy)*(g0.z/g1.z)+g0.xy).rgb;
        if(m>0.){ float r = kind==0 ? 0. : pow(1.-clamp(d/bend,0.,1.),2.2)*shade; vec2 w = (v-n/s*r*.05-fit.xy)/fit.z+.5, z = abs(w-.5), f = n*r*.006;
          vec3 i = z.x<.5&&z.y<.5 ? vec3(texture(I,w-f).r,texture(I,w).g,texture(I,w+f).b) : ground; i *= 1.-.6*r*r;
          c = mix(c,i,m*clamp(show*(1.+lum)-lum*min(1.,max(c.r,max(c.g,c.b))),0.,1.)); }
        float a = fa; if(puff>0.&&fa>0.&&fa<1.){ vec2 h = (v-.5)*s; float z = 0., t = 0.;
          for(int i=0;i<3;i++){ float q = fract(puff*.9+float(i)/3.), w = sin(q*3.14159); vec2 g = h*(5.2-4.4*q)+float(i)*17.3; z += w*(soft(g)*.6+soft(g*2.3)*.28+soft(g*5.1)*.12); t += w; } a = smoothstep(0.,1.,(fa*2.-.5)+(z/t-.5)*2.6); }
        o = vec4(mix(c,flood,clamp(a,0.,1.)),1.); }`, { A: t(), I: t(), k: { value: 1 }, show: { value: 1 }, lum: { value: 0 }, shade: { value: 0 }, bend: { value: .05 }, fa: { value: 0 }, puff: { value: 0 }, fit: { value: new Vector3(.5, .5, 1) }, g0: { value: new Vector3(0, 0, 1) }, g1: { value: new Vector3(0, 0, 1) }, ground: { value: new Vector3() }, flood: { value: new Vector3() }, disc: { value: new Vector4() }, q: { value: [0, 1, 2, 3].map(() => new Vector2()) }, kind: { value: 0 } });
    this.down = pass(`uniform sampler2D a; uniform vec2 px; uniform float cut;
      vec3 f(vec2 d){ vec3 c = texture(a,v+d*px).rgb; if(cut>0.){ float l = max(c.r,max(c.g,c.b)); c *= smoothstep(cut,cut+.6,l); c = min(c,vec3(12.)); c /= 1.+max(c.r,max(c.g,c.b))*.12; } return c; }
      void main(){ vec3 c = f(vec2(0.))*.25; c += (f(vec2(-1.,-1.))+f(vec2(1.,-1.))+f(vec2(-1.,1.))+f(vec2(1.,1.)))*.125; c += (f(vec2(-2.,0.))+f(vec2(2.,0.))+f(vec2(0.,-2.))+f(vec2(0.,2.)))*.0625; o = vec4(c,1.); }`, { a: t(), px: { value: new Vector2() }, cut: { value: 1 } });
    this.up = pass(`uniform sampler2D a; uniform vec2 px; uniform float k;
      void main(){ vec3 c = texture(a,v).rgb*4.; c += (texture(a,v+vec2(px.x,0.)).rgb+texture(a,v-vec2(px.x,0.)).rgb+texture(a,v+vec2(0.,px.y)).rgb+texture(a,v-vec2(0.,px.y)).rgb)*2.; c += texture(a,v+px).rgb+texture(a,v-px).rgb+texture(a,v+vec2(px.x,-px.y)).rgb+texture(a,v+vec2(-px.x,px.y)).rgb; o = vec4(c/16.*k,1.); }`, { a: t(), px: { value: new Vector2() }, k: { value: 1 } }, { transparent: true, blending: CustomBlending, blendEquation: AddEquation, blendSrc: OneFactor, blendDst: OneFactor });
    // Colours up to .8 pass through untouched, so a room keeps the exact colour of the page around it. Only light above that is rolled off.
    this.last = pass(`uniform sampler2D a,b; uniform float k,t; uniform vec2 px;
      float n(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233))+t)*43758.5453); }
      void main(){ vec3 c = texture(a,v).rgb + texture(b,v).rgb*k; c = mix(c, .8+(1.-exp(-(c-.8)/.2))*.2, step(.8,c));
        c = mix(c*12.92, 1.055*pow(max(c,vec3(1e-5)),vec3(1./2.4))-.055, step(.0031308,c)); c += (n(gl_FragCoord.xy)-.5)/170.; o = vec4(c,1.); }`, { a: t(), b: t(), k: { value: 1 }, t: { value: 0 }, px: { value: new Vector2() } });
  }
  size(w: number, h: number, dpr: number) {
    this.w = w; this.h = h; this.dpr = dpr; this.aspect = w / h; this.renderer.setPixelRatio(dpr); this.renderer.setSize(w, h, false);
    const W = Math.round(w * dpr), H = Math.round(h * dpr); this.A.setSize(W, H); this.B.setSize(W, H); this.C.setSize(W, H);
    let x = W, y = H; for (const m of this.mips) { x = Math.max(2, x >> 1); y = Math.max(2, y >> 1); m.setSize(x, y); }
  }
  /** three.js keeps a buffer per scene for what is seen through glass. The rooms take turns, so one buffer serves them all: that saves over 300 MB. */
  private share() {
    const R = this.renderer, set = R.setRenderTarget.bind(R) as (t: WebGLRenderTarget | null, f?: number, m?: number) => void, props = R.properties as { get(o: object): Record<string, unknown> };
    (R as { setRenderTarget: unknown }).setRenderTarget = (t: WebGLRenderTarget | null, face?: number, mip?: number) => {
      if (t && t.samples > 0 && t.texture.generateMipmaps) {
        const g = this.glassy ??= t; if (g !== t) { g.setSize(t.width, t.height); set(g); if (t.texture !== g.texture) t.texture = g.texture; const mine = props.get(t), its = props.get(g); if (mine.__webglFramebuffer !== its.__webglFramebuffer) Object.assign(mine, its); }
      }
      set(t, face, mip);
    };
  }
  private glassy: WebGLRenderTarget | null = null; private marks: WebGLSync[] = [];
  /** How many pictures the graphics chip still has to finish. Without a look at this the browser queues them up and then stalls for a third of a second. */
  waiting() { const gl = this.renderer.getContext() as WebGL2RenderingContext; while (this.marks.length && gl.getSyncParameter(this.marks[0], gl.SYNC_STATUS) === gl.SIGNALED) gl.deleteSync(this.marks.shift()!); return this.marks.length; }
  /** Gives the big buffers back while the rooms are out of sight. */
  rest() { for (const t of [this.A, this.B, this.C, ...this.mips]) t.setSize(4, 4); this.glassy?.setSize(4, 4); }
  private blit(mat: RawShaderMaterial, to: WebGLRenderTarget | null, clear = false) { this.quad.material = mat; this.renderer.setRenderTarget(to); if (clear) this.renderer.clear(); this.renderer.render(this.stage, this.cam); }
  /** Draws a room, or only the part of it that will be seen. */
  private shoot(r: Room, to: WebGLRenderTarget, x0 = 0, y0 = 0, x1 = 1, y1 = 1) { const c = (v: number, m: number) => Math.min(m, Math.max(0, v * m)), a = Math.floor(c(x0, to.width)), b = Math.floor(c(y0, to.height)), e = Math.ceil(c(x1, to.width)), f = Math.ceil(c(y1, to.height)); to.scissorTest = a > 0 || b > 0 || e < to.width || f < to.height; to.scissor.set(a, b, Math.max(1, e - a), Math.max(1, f - b)); this.renderer.setRenderTarget(to); this.renderer.clear(); this.renderer.render(r.scene, r.camera); }
  /** One room by itself. */
  draw(a: Room, time: number) { this.renderer.info.reset(); this.shoot(a, this.A); this.finish(this.A, a.bloom, time); }
  private was = new Vector3(0, 0, 1);
  /** Two rooms on the way from one to the other. `now`: 1 draws room a afresh, 2 room b, 3 both. In flight they take turns, so a flight costs no more than a room. */
  fly(a: Room, b: Room, f: Flight, now: number, time: number) {
    this.renderer.info.reset(); const u = this.door.uniforms, inA = f.inner === 'a', [fx, fy, fs] = f.fit; let box = [0, 0, 1, 1];
    if (f.disc) { const [x, y, w, h] = f.disc, k = this.aspect; box = [x - w / k, y - h, x + w / k, y + h]; } else if (f.quad) { const X = f.quad.map(q => q[0]), Y = f.quad.map(q => q[1]); box = [Math.min(...X), Math.min(...Y), Math.max(...X), Math.max(...Y)]; }
    const part = [0, 1, 0, 1].map((o, i) => (Math.min(1, Math.max(0, box[i])) - (o ? fy : fx)) / fs + .5 + (i < 2 ? -.02 : .02)) as [number, number, number, number], full: [number, number, number, number] = [0, 0, 1, 1];
    if (now & 1) this.shoot(a, this.A, ...(inA ? part : full)); if (now & 2) this.shoot(b, this.B, ...(inA ? full : part));
    if (now & (inA ? 2 : 1)) this.was.set(...f.at);
    u.A.value = (inA ? this.B : this.A).texture; u.I.value = (inA ? this.A : this.B).texture; u.k.value = this.aspect; u.show.value = f.show; u.lum.value = f.lum; u.shade.value = f.shade; u.fit.value.set(fx, fy, fs); u.g0.value.copy(this.was); u.g1.value.set(...f.at); u.fa.value = f.flood ? f.fa : 0; u.puff.value = f.puff ?? 0; if (f.flood) u.flood.value.set(f.flood.r, f.flood.g, f.flood.b);
    const g = (inA ? a : b).ground; u.ground.value.set(g.r, g.g, g.b); u.kind.value = f.disc ? 1 : f.quad ? 2 : 0; if (f.disc) u.disc.value.set(...f.disc);
    if (f.quad) { let q = f.quad; if (q.length === 3) q = [q[0], [(q[0][0] + q[1][0]) / 2, (q[0][1] + q[1][1]) / 2], q[1], q[2]]; const area = q.reduce((s, [x, y], i) => { const [X, Y] = q[(i + 1) % 4]; return s + x * Y - X * y; }, 0); (area < 0 ? [...q].reverse() : q).forEach(([x, y], i) => u.q.value[i].set(x, y)); }
    this.blit(this.door, this.C); this.finish(this.C, a.bloom + (b.bloom - a.bloom) * f.mix, time);
  }
  /** Glow, grain, and out to the screen. */
  private finish(pic: WebGLRenderTarget, bloom: number, time: number) {
    const R = this.renderer; let src = pic; const d = this.down.uniforms, p = this.up.uniforms;
    this.mips.forEach((m, i) => { d.a.value = src.texture; d.px.value.set(1 / src.width, 1 / src.height); d.cut.value = i ? 0 : .92; this.blit(this.down, m); src = m; });
    for (let i = this.mips.length - 1; i > 0; i--) { p.a.value = this.mips[i].texture; p.px.value.set(1 / this.mips[i].width, 1 / this.mips[i].height); p.k.value = .85; this.blit(this.up, this.mips[i - 1]); }
    const l = this.last.uniforms; l.a.value = pic.texture; l.b.value = this.mips[0].texture; l.k.value = bloom; l.t.value = time % 10; this.blit(this.last, null);
    const gl = R.getContext() as WebGL2RenderingContext, m = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); if (m) this.marks.push(m); gl.flush();
  }
  /**
   * Runs `work` once without drawing anything: every program it would need is built in the background instead.
   * It has to be the real work, because a program depends on the target it draws to. Built for another one it would be built again, and the page would wait for it.
   */
  async ahead(work: () => void) {
    const R = this.renderer, draw = R.render, todo: [Mesh, Material | Material[], Scene, OrthographicCamera, WebGLRenderTarget | null][] = [], seen = new Set<string>();
    const kind = (o: Mesh, m: Material | Material[]) => `${(Array.isArray(m) ? m : [m]).map(x => x.id)} ${o.type} ${'isInstancedMesh' in o} ${'instanceColor' in o && !!o.instanceColor} ${o.receiveShadow} ${Object.keys(o.geometry.attributes)}`;   // some work draws the same few things twenty times over: once is enough here
    R.render = ((s: Scene, c: OrthographicCamera) => { s.traverse(o => { const q = o as Mesh; if (!q.material || !q.geometry) return; const k = kind(q, q.material); if (seen.has(k)) return; seen.add(k); todo.push([q, q.material, s, c, R.getRenderTarget() as WebGLRenderTarget | null]); }); }) as typeof draw;
    try { work(); } finally { R.render = draw; R.setRenderTarget(null); }
    const made = new Set<Material>(), props = R.properties as { get(o: object): { currentProgram?: { isReady(): boolean } } }; let t = performance.now();
    for (const [o, m, s, c, to] of todo) {
      const now = o.material; o.material = m; R.setRenderTarget(to); try { R.compile(o, c, s).forEach(x => made.add(x)); } finally { o.material = now; R.setRenderTarget(null); }
      if (performance.now() - t > 7) { await new Promise(f => setTimeout(f)); t = performance.now(); }
    }
    while ([...made].some(m => props.get(m).currentProgram?.isReady() === false)) await new Promise(f => setTimeout(f, 12));
  }
  /** Builds the finishing passes in the background. */
  async warm() { const s = new Scene(); for (const m of [this.door, this.down, this.up, this.last]) { const q = new Mesh(tri, m); q.frustumCulled = false; s.add(q); } await this.renderer.compileAsync(s, this.cam); }
  /** Draws a room where nobody sees it. The graphics chip then has everything ready for the first real picture. */
  rehearse(r: Room) { this.shoot(r, this.B); this.renderer.setRenderTarget(null); }
  /** Milliseconds one picture of this room takes. It waits for the graphics chip without holding up the page. */
  async time(r: Room, n = 5) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext, wait = () => new Promise(f => setTimeout(f)), all: number[] = [];
    for (let i = 0; i <= n; i++) {
      const t = performance.now(); this.draw(r, i); this.draw(r, i + .5); const f = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); if (!f) return 0;
      do await wait(); while (gl.getSyncParameter(f, gl.SYNC_STATUS) !== gl.SIGNALED && performance.now() - t < 900); gl.deleteSync(f); if (i) all.push((performance.now() - t) / 2);
    }
    return all.sort((a, b) => a - b)[n >> 1];
  }
  dispose() { this.renderer.dispose(); this.pmrem.dispose(); [this.A, this.B, this.C, ...this.mips].forEach(t => t.dispose()); }
}
