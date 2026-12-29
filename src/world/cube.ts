/** Anomaly Intelligence: a workbook as a block of 1,008 glass cells. The sheets fan out, a light reads them, and the one bad cell comes forward. */
import { AdditiveBlending, BoxGeometry, CanvasTexture, DynamicDrawUsage, Group, InstancedBufferAttribute, InstancedMesh, LinearMipmapLinearFilter, Matrix4, Mesh, type MeshPhysicalMaterial, PlaneGeometry, Quaternion, ShaderMaterial, Vector3 } from 'three';
import { BLUE, clamp, ease, film, glass, mix, out, RED, rest, span, wire } from './studio';
import { pin, type Machine } from './machine';

const C = 9, R = 16, S = 7, N = C * R * S, W = .32, H = .17, D = .17, GX = .035, GY = .03, BAD = { s: 2, r: 9, c: 5 };
const heads = ['order', 'line', 'qty', 'points', 'step', 'unit', 'account', 'date', 'type'];
const rows = [['700584', 'OLI-21970', '4', '180', 'post', 'Dental', 'ACC-7814', '06-03', 'EARN'], ['700585', 'OLI-21971', '1', '120', 'open', 'Medical', 'ACC-6420', '06-02', 'EARN'], ['700586', 'OLI-21974', '2', '140', 'cncl', 'Special', 'ACC-9186', '06-01', 'REDEEM'], ['700590', 'OLI-21980', '12', '640', 'post', 'Animal', 'ACC-4754', '06-03', 'EARN'], ['700591', 'OLI-21982', '3', '280', 'post', 'Dental', 'ACC-8380', '06-02', 'ADJUST'], ['700595', 'OLI-21990', '6', '1420', 'open', 'Medical', 'ACC-2146', '06-03', 'EARN'], ['700598', 'OLI-21991', '8', '360', 'post', 'Animal', 'ACC-8069', '06-02', 'EARN']];

/** Every value once in one picture: nine columns, eight lines. */
function print() {
  const c = document.createElement('canvas'), x = c.getContext('2d')!; c.width = 2048; c.height = 1024; x.fillStyle = '#fff'; x.textBaseline = 'middle';
  [heads, ...rows].forEach((l, i) => l.forEach((t, j) => { x.font = `${i ? 480 : 700} 54px "Portfolio Sans", Arial, sans-serif`; const w = x.measureText(t).width, k = Math.min(1, 200 / w); x.save(); x.translate(j * 227 + 16, i * 128 + 64); x.scale(k, 1); x.fillText(t, 0, 0); x.restore(); }));
  const t = new CanvasTexture(c); t.minFilter = LinearMipmapLinearFilter; t.anisotropy = 4; return t;
}

export async function cube(): Promise<Machine> {
  const root = new Group(), body = new Group(); root.add(body);
  const cells = new InstancedMesh(new BoxGeometry(W, H, D), film({ color: '#cfdcff' }, .035, .5, true), N), lamp = new InstancedBufferAttribute(new Float32Array(N * 4), 4); cells.geometry.setAttribute('lamp', lamp); lamp.setUsage(DynamicDrawUsage); cells.instanceMatrix.setUsage(DynamicDrawUsage); cells.frustumCulled = false;
  await rest();
  const tg = new PlaneGeometry(W * .9, H * .62), at = new InstancedBufferAttribute(new Float32Array(N * 3), 3); tg.setAttribute('at', at);
  await rest();
  const text = new InstancedMesh(tg, new ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { m: { value: print() } }, vertexShader: 'attribute vec3 at; varying vec2 u; varying float o; void main(){ u=vec2((at.x+uv.x)*227./2048., 1.-(at.y+1.-uv.y)*.125); o=at.z; gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.); }', fragmentShader: 'uniform sampler2D m; varying vec2 u; varying float o; void main(){ float a=texture2D(m,u).a*o; if(a<.01) discard; gl_FragColor=vec4(vec3(1.),a); }' }), N); text.frustumCulled = false; at.setUsage(DynamicDrawUsage);
  text.instanceMatrix.setUsage(DynamicDrawUsage);
  // The reading light: a thin sheet that runs through the block.
  const lu = { c: { value: BLUE.clone().multiplyScalar(1.6) }, o: { value: 0 } }, ray = new Mesh(new PlaneGeometry(3.9, 3.9), new ShaderMaterial({ transparent: true, depthWrite: false, side: 2, blending: AdditiveBlending, uniforms: lu, vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 u; uniform vec3 c; uniform float o; void main(){ vec2 d=min(u,1.-u); float e=min(d.x,d.y); float l=smoothstep(.02,.0,abs(e-.05))*1.6+.10+.10*step(.9,fract(u.y*40.)); gl_FragColor=vec4(c*l*o*smoothstep(.0,.05,e),1.); }' }));
  await rest();
  body.add(cells, text, ray);
  const red = new Mesh(new BoxGeometry(W, H, D), glass({ thickness: .5, ior: 1.45, dispersion: 4, attenuationColor: RED.clone(), attenuationDistance: .9, emissive: RED.clone(), emissiveIntensity: .3 })), rim = wire(red.geometry, '#ffffff', .9, 20); red.add(rim); body.add(red); const redM = red.material as MeshPhysicalMaterial;
  await rest();
  const M = new Matrix4(), P = new Vector3(), Q = new Quaternion(), K = new Vector3(), lift = new Float32Array(N), A = lamp.array as Float32Array, T = at.array as Float32Array, inv = new Matrix4(), eyeP = new Vector3(), dir = new Vector3();
  for (let i = 0; i < N; i++) { const s = Math.floor(i / (C * R)), r = Math.floor(i / C) % R, c = i % C; T[i * 3] = c; T[i * 3 + 1] = r ? 1 + (r * 3 + s * 5 + c * (r % 2)) % 7 : 0; }
  const badAt = new Vector3();
  return {
    root, pins: [() => new Vector3().copy(badAt), pin(body, -1.2, 1.7, 1.2), pin(ray, 1.95, 1.6, 0)], aim: pin(red), name: p => 1 - .97 * ease(span(p, .34, .56)),
    update({ p, t, dt, px, py, slim }) {
      const fan = ease(span(p, .2, .5)), pick = ease(span(p, .52, .78)), gapZ = mix(D + .035, .86, fan) * (1 - pick * .25), scan = span(p, .1, .56);
      body.rotation.y = mix(-.62, -.86, fan) * (1 - pick) + pick * -.34 + px * .28; body.rotation.x = mix(.34, .26, fan) * (1 - pick) + pick * .06 - py * .16; body.rotation.z = 0; body.position.set(mix(0, .25, fan) * (1 - pick), Math.sin(t * .7) * .03, mix(0, -1.1, fan) * (1 - pick) + pick * -.2); const k = mix(.86, 1.02, ease(span(p, 0, .2))) * mix(1, .86, pick); body.scale.setScalar(k * (slim ? .52 : 1));
      const zs = (s: number) => ((S - 1) / 2 - s) * gapZ, front = zs(0) + D, back = zs(S - 1) - D, at0 = mix(front, back, ease(scan)); ray.position.z = at0; lu.o.value = Math.min(1, scan * 12) * (1 - span(p, .56, .64));
      // Cells near the pointer rise towards it: the pointer's line of sight, taken into the block's own space.
      body.updateMatrixWorld(); inv.copy(body.matrixWorld).invert(); eyeP.set(0, 0, 8).applyMatrix4(inv); dir.set(px * 3.6, py * 1.9, 0).applyMatrix4(inv).sub(eyeP).normalize(); const f = 1 - Math.exp(-dt * 9);
      for (let i = 0; i < N; i++) {
        const s = Math.floor(i / (C * R)), r = Math.floor(i / C) % R, c = i % C, bad = s === BAD.s && r === BAD.r && c === BAD.c, mine = s === BAD.s;
        let x = (c - (C - 1) / 2) * (W + GX), y = ((R - 1) / 2 - r) * (H + GY), z = zs(s) + (mine ? pick * (zs(0) - zs(s) + .5) : -pick * 1.6);
        const u = (z - eyeP.z) / dir.z, dx = eyeP.x + dir.x * u - x, dy = eyeP.y + dir.y * u - y, near = Math.exp(-(dx * dx + dy * dy) * 5.5); lift[i] += (near * (mine || !pick ? 1 : 0) - lift[i]) * f; z += lift[i] * .3;
        const read = clamp(1 - Math.abs(z - at0) * 3.2) * lu.o.value, cross = mine ? pick * ((r === BAD.r ? 1 : 0) + (c === BAD.c ? 1 : 0)) : 0, dim = mine ? 1 : 1 - Math.min(1, pick * 1.15);
        let g = 1; if (bad) { const go = out(span(p, .62, .84)); z += go * .95; g = 1 + go * 1.5; x += go * .16; }
        if (bad) badAt.set(x + W * g * .5, y + H * g * .5, z).applyMatrix4(body.matrixWorld); M.compose(P.set(x, y, z), Q, bad || dim < .004 ? K.set(0, 0, 0) : K.set(1, 1, 1)); if (bad) { red.position.set(x, y, z); red.scale.set(g, g, mix(1, .8, pick)); } cells.setMatrixAt(i, M); M.setPosition(x, y, z + D * g * .5 + .004); text.setMatrixAt(i, M);
        const o = i * 4, b = (read * .9 + cross * .55 + lift[i] * .35 + (r === 0 ? .1 : 0)) * dim;
        A[o] = b * BLUE.r + lift[i] * .1; A[o + 1] = b * BLUE.g + lift[i] * .1; A[o + 2] = b * BLUE.b + lift[i] * .1; A[o + 3] = (b * .4 + (mine ? pick * .05 : 0)) * dim - (1 - dim) * .03;
        T[i * 3 + 2] = bad ? 0 : (r === 0 ? .95 : .62) * dim * mix(.55, 1, Math.max(fan, lift[i])) + read * .4;
      }
      redM.emissiveIntensity = mix(1.2, .34, pick) + .12 * Math.sin(t * 3.2);
      cells.instanceMatrix.needsUpdate = text.instanceMatrix.needsUpdate = lamp.needsUpdate = at.needsUpdate = true;
    },
  };
}
