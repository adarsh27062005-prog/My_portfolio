/**
 * The renderer behind the glass machines. Up to two rooms are alive at once: the next one slides over the last like a pane of glass.
 * Every room is drawn into its own buffer, the two are joined along a slanted edge that bends light, then glow and grain finish the picture.
 */
import {
  AddEquation, BufferAttribute, BufferGeometry, CanvasTexture, type Color, CustomBlending, HalfFloatType, LinearFilter, LinearMipmapLinearFilter, type Material, Mesh, NoToneMapping, OneFactor, OrthographicCamera,
  type PerspectiveCamera, PMREMGenerator, RawShaderMaterial, GLSL3, Scene, ShaderMaterial, type Texture, Vector2, Vector4, WebGLRenderer, WebGLRenderTarget, type IUniform,
} from 'three';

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
  const u = { a: { value: room.ground }, b: { value: room.glow }, at: { value: room.at }, k: { value: new Vector2(1, 1) }, w: { value: null as Texture | null }, box: { value: new Vector4(.5, .5, 1, 1) }, wc: { value: room.ink }, wo: { value: 0 } };
  const m = new Mesh(tri, new ShaderMaterial({
    depthTest: false, depthWrite: false, uniforms: u,
    vertexShader: 'varying vec2 v; void main(){ v = position.xy*.5+.5; gl_Position = vec4(position.xy,1.,1.); }',
    fragmentShader: `varying vec2 v; uniform vec3 a,b,wc; uniform vec2 at,k; uniform vec4 box; uniform sampler2D w; uniform float wo;
      void main(){ float d = length((v-at)*k), g = exp(-d*d*5.5); vec3 c = mix(a,b,g); vec2 q = (v-box.xy)/box.zw+.5; float t = q.x>0.&&q.x<1.&&q.y>0.&&q.y<1. ? texture2D(w,q).a : 0.; gl_FragColor = vec4(mix(c,wc,t*wo),1.); }`,
  }));
  m.frustumCulled = false; m.renderOrder = -1000; room.scene.add(m); return { ...u, mesh: m };
}

export class Engine {
  renderer: WebGLRenderer; pmrem: PMREMGenerator; w = 1; h = 1; dpr = 1; aspect = 1;
  private cam = new OrthographicCamera(-1, 1, 1, -1, 0, 1); private stage = new Scene(); private quad = new Mesh(tri); private A: WebGLRenderTarget; private B: WebGLRenderTarget; private C: WebGLRenderTarget; private mips: WebGLRenderTarget[] = [];
  private join; private down; private up; private last;
  constructor(canvas: HTMLCanvasElement, samples = 4) {
    const r = this.renderer = new WebGLRenderer({ canvas, antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'high-performance' });
    r.debug.checkShaderErrors = import.meta.env.DEV; r.autoClear = false; r.toneMapping = NoToneMapping; r.info.autoReset = false; this.pmrem = new PMREMGenerator(r); this.quad.frustumCulled = false; this.stage.add(this.quad);
    const buf = (samples: number, depth: boolean) => new WebGLRenderTarget(4, 4, { type: HalfFloatType, samples, depthBuffer: depth, minFilter: LinearFilter, magFilter: LinearFilter });
    this.A = buf(samples, true); this.B = buf(samples, true); this.C = buf(0, false); for (let i = 0; i < 6; i++) this.mips.push(buf(0, false));
    this.share(); const t = (): IUniform<Texture | null> => ({ value: null });
    // The joint. `e` is the height of the edge, `s` its slope. Close to the edge the picture is squeezed and its colours part, as in a thick pane.
    this.join = pass(`uniform sampler2D a,b; uniform float e,s,k; 
      void main(){ float y = e+(v.x-.5)*s, d = y-v.y; vec2 n = normalize(vec2(-s,1.));
        if(d<=0.){ float g = smoothstep(-.10,0.,d); vec3 c = texture(a,v).rgb; o = vec4(c*(1.-.35*g*g*k),1.); return; }
        float w = .055, q = clamp(d/w,0.,1.), f = pow(1.-q,2.2)*.075*k; vec2 u = v-n*f;
        vec3 c = vec3(texture(b,u-n*f*.22).r,texture(b,u).g,texture(b,u+n*f*.22).b);
        float rim = smoothstep(.0045,.0,d)*k; c = mix(c,c*1.2+.22,rim*.8); c += (1.-q)*(1.-q)*.05*k; o = vec4(c,1.); }`, { a: t(), b: t(), e: { value: 0 }, s: { value: .1 }, k: { value: 1 } });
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
  /** Draws a room, but only the strip of the screen between two heights: during a turn each room covers a part of it. */
  private shoot(r: Room, to: WebGLRenderTarget, from = 0, till = 1) { const a = Math.max(0, Math.floor(from * to.height)), b = Math.min(to.height, Math.ceil(till * to.height)); to.scissorTest = a > 0 || b < to.height; to.scissor.set(0, a, to.width, Math.max(1, b - a)); this.renderer.setRenderTarget(to); this.renderer.clear(); this.renderer.render(r.scene, r.camera); }
  /** Draws room a, or room b rising over room a up to height `edge` (0 to 1). With `hold` the last picture of room a is used again. */
  draw(a: Room, b: Room | null, edge: number, slope: number, time: number, hold = false) {
    const R = this.renderer; R.info.reset(); let pic = this.A, bloom = a.bloom;
    const s = Math.abs(slope) / 2; if (!hold) this.shoot(a, this.A, b ? edge - s - .02 : 0, 1);
    if (b) { this.shoot(b, this.B, 0, edge + s + .02); const u = this.join.uniforms; u.a.value = this.A.texture; u.b.value = this.B.texture; u.e.value = edge; u.s.value = slope; u.k.value = Math.min(1, Math.max(0, (1.12 - edge) * 6)); this.blit(this.join, this.C); pic = this.C; bloom = a.bloom + (b.bloom - a.bloom) * Math.min(1, Math.max(0, edge)); }
    let src: WebGLRenderTarget = pic; const d = this.down.uniforms, p = this.up.uniforms;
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
  async warm() { const s = new Scene(); for (const m of [this.join, this.down, this.up, this.last]) { const q = new Mesh(tri, m); q.frustumCulled = false; s.add(q); } await this.renderer.compileAsync(s, this.cam); }
  /** Draws a room where nobody sees it. The graphics chip then has everything ready for the first real picture. */
  rehearse(r: Room) { this.shoot(r, this.B); this.renderer.setRenderTarget(null); }
  /** Milliseconds one picture of this room takes. It waits for the graphics chip without holding up the page. */
  async time(r: Room, n = 5) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext, wait = () => new Promise(f => setTimeout(f)), all: number[] = [];
    for (let i = 0; i <= n; i++) {
      const t = performance.now(); this.draw(r, null, 0, 0, i); this.draw(r, null, 0, 0, i + .5); const f = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); if (!f) return 0;
      do await wait(); while (gl.getSyncParameter(f, gl.SYNC_STATUS) !== gl.SIGNALED && performance.now() - t < 900); gl.deleteSync(f); if (i) all.push((performance.now() - t) / 2);
    }
    return all.sort((a, b) => a - b)[n >> 1];
  }
  dispose() { this.renderer.dispose(); this.pmrem.dispose(); [this.A, this.B, this.C, ...this.mips].forEach(t => t.dispose()); }
}
