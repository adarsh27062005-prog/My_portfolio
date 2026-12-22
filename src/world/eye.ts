/** RetinoXAI: a glass eye. It looks at the cursor, comes apart along its axis, and then you go in through the pupil and stand in front of the retina. */
import { AdditiveBlending, BackSide, BufferAttribute, CatmullRomCurve3, Color, DoubleSide, Group, Mesh, MeshBasicMaterial, RingGeometry, ShaderMaterial, SphereGeometry, type Texture, TubeGeometry, Vector3, Vector4 } from 'three';
import { BLUE, clamp, ease, glass, mix, RED, rest, SMALL, span } from './studio';
import { pin, type Machine } from './machine';

// x, y, radius and weight of each lesion in the photograph
export const spots = [[.612, .22, .036, .9], [.645, .245, .036, .9], [.63, .315, .03, .7], [.655, .385, .022, .6], [.757, .36, .028, .74], [.83, .14, .036, 1], [.752, .24, .024, .7], [.6, .735, .026, .66], [.5, .72, .02, .55], [.84, .38, .022, .55]];
const NOISE = `float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); } float n(vec2 p,float w){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); float x0=mod(i.x,w),x1=mod(i.x+1.,w); return mix(mix(h(vec2(x0,i.y)),h(vec2(x1,i.y)),f.x),mix(h(vec2(x0,i.y+1.)),h(vec2(x1,i.y+1.)),f.x),f.y); }`;

export async function eye(photo: Texture, ratio: number): Promise<Machine> {
  const R = 1.3, rim = .72, a0 = Math.asin(rim / R), front = R * Math.cos(a0), root = new Group(), gaze = new Group(); root.add(gaze);
  const ball = new Mesh(new SphereGeometry(R, 96, 64, 0, Math.PI * 2, a0, Math.PI - a0).rotateX(Math.PI / 2), glass({ thickness: .75, ior: 1.24, dispersion: 6, roughness: .02, attenuationColor: new Color('#c4d2ff'), attenuationDistance: 3 }));
  await rest();
  const ca = Math.asin(rim / .82), cornea = new Mesh(new SphereGeometry(.82, 64, 24, 0, Math.PI * 2, 0, ca).rotateX(Math.PI / 2), glass({ thickness: .28, ior: 1.36, roughness: 0, dispersion: 6 }));
  await rest();
  cornea.position.z = front - .82 * Math.cos(ca);
  const lens = new Mesh(new SphereGeometry(.5, 64, 32), glass({ thickness: .7, ior: 1.6, roughness: 0, dispersion: 8 })); lens.scale.z = .44;
  await rest();
  // The iris: two noises stretched along its fibres, warm at the pupil and blue outside.
  const iu = { pupil: { value: .34 }, t: { value: 0 }, A: { value: new Color('#ff6a3d') }, B: { value: BLUE.clone() }, C: { value: RED.clone() } };
  const irisG = new RingGeometry(.02, rim * .97, 128, 10), q = irisG.attributes.position as BufferAttribute; for (let i = 0; i < q.count; i++) q.setZ(i, -.16 * (1 - Math.hypot(q.getX(i), q.getY(i)) / rim));
  await rest();
  const iris = new Mesh(irisG, new ShaderMaterial({ side: DoubleSide, uniforms: iu, vertexShader: `varying vec2 u; void main(){ u = position.xy/${(rim * .97).toFixed(4)}; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `varying vec2 u; uniform float pupil,t; uniform vec3 A,B,C; ${NOISE}
      void main(){ float r=length(u), a=atan(u.y,u.x)/6.2831853+.5, k=(r-pupil)/(1.-pupil); if(k<0.) discard;
        float f=n(vec2(a*120.,k*2.2),120.)*.55+n(vec2(a*52.+k*2.,k*5.),52.)*.45, w=n(vec2(a*18.,k*3.+4.),18.);
        vec3 c=mix(A,B,smoothstep(.06,.42,k+(w-.5)*.35)); c=mix(c,C,smoothstep(.62,.95,w)*.35*(1.-k)); c*=.16+1.75*pow(f,2.1); c+=B*.9*pow(clamp(1.-abs(k-.36-.05*w)*7.,0.,1.),2.)*f; c*=smoothstep(1.,.8,r)*.95+.05; c*=smoothstep(0.,.07,k)*.8+.2;
        gl_FragColor=vec4(c*1.25,1.); }` }));
  iris.position.z = front - .07;
  // The retina: the photograph laid into the back of the ball. Heat map and marks are two thinner cups inside it.
  const cup = (r: number, deg: number) => { const m = deg * Math.PI / 180, g = new SphereGeometry(r, 72, 40, 0, Math.PI * 2, Math.PI - m, m).rotateX(Math.PI / 2), P = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), k = Math.acos(clamp(-P.getZ(i) / r, -1, 1)) / m, l = Math.hypot(x, y) || 1; uv.setXY(i, .505 + .452 * k * x / l, .5 + .452 * k * y / l * ratio); } return g; };
  await rest();
  const retina = new Group(), vs = 'varying vec2 u; varying vec3 N,V; void main(){ u = uv; vec4 p = modelViewMatrix*vec4(position,1.); N = normalize(normalMatrix*normal); V = normalize(-p.xyz); gl_Position = projectionMatrix*p; }';
  const pu = { img: { value: photo }, k: { value: 1 } };
  retina.add(new Mesh(cup(1.2, 78), new ShaderMaterial({ side: BackSide, uniforms: pu, vertexShader: vs, fragmentShader: `varying vec2 u; uniform sampler2D img; uniform float k; void main(){ vec3 c=texture2D(img,vec2(clamp(u.x,.004,.996),1.-clamp(u.y,.004,.996))).rgb; float r=length((u-vec2(.505,.5))*vec2(1.,${(1 / ratio).toFixed(4)}))/.452; c*=smoothstep(1.,.93,r)*smoothstep(0.,.05,u.y)*smoothstep(1.,.95,u.y); c=c*c*.35+c*.85; gl_FragColor=vec4(c*k,1.); }` })));
  const S = spots.map(s => new Vector4(s[0], 1 - s[1], s[2], s[3])), hu = { S: { value: S }, on: { value: 0 }, line: { value: 0 }, r: { value: ratio } };
  const field = `varying vec2 u; uniform vec4 S[10]; uniform float on,line,r; float H(vec2 q){ float h=0.; for(int i=0;i<10;i++){ vec2 d=(q-S[i].xy)*vec2(1.,1./r); h+=S[i].w*exp(-dot(d,d)/(2.*S[i].z*S[i].z)); } return h; }`;
  const heat = new Mesh(cup(1.1, 78), new ShaderMaterial({ side: BackSide, transparent: true, depthWrite: false, blending: AdditiveBlending, uniforms: hu, vertexShader: vs, fragmentShader: `${field} void main(){ float h=H(u), g=.018+.02*step(.5,fract(u.y*60.)); vec3 c=mix(vec3(0.,.22,.95),vec3(1.,0.,.12),smoothstep(.12,.75,h)); float e=length((u-vec2(.505,.5))*vec2(1.,1./r))/.452; gl_FragColor=vec4(c*(smoothstep(.02,.9,h)*1.5+g)*on*smoothstep(1.,.96,e),1.); }` }));
  const marks = new Mesh(cup(1.0, 78), new ShaderMaterial({ side: BackSide, transparent: true, depthWrite: false, uniforms: hu, vertexShader: vs, fragmentShader: `${field} void main(){ float h=H(u), w=max(fwidth(h),1e-5), l=1.-smoothstep(1.,2.4,abs(h-.36)/w), e=length((u-vec2(.505,.5))*vec2(1.,1./r))/.452, q=1.-smoothstep(.0,2.,abs(e-.985)/max(fwidth(e),1e-5)); gl_FragColor=vec4(vec3(1.6),max(l,q*.5)*line); }` }));
  retina.add(heat, marks);
  // The nerve carries the picture away: light runs along it.
  const nu = { t: { value: 0 }, c: { value: BLUE.clone() }, d: { value: RED.clone() } }, nerve = new Group(), nm = new ShaderMaterial({ transparent: true, depthWrite: false, blending: AdditiveBlending, uniforms: nu, vertexShader: 'varying vec2 u; varying float s; void main(){ u=uv; s=position.y; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 u; varying float s; uniform float t; uniform vec3 c,d; void main(){ float k=fract(u.x*2.-t*.45+s*3.); float p=pow(k,9.); gl_FragColor=vec4(mix(c,d,step(.5,fract(s*11.)))*(.32+2.4*p)*smoothstep(1.,.7,u.x),1.); }' });
  for (let i = 0; i < 17; i++) { const a = i * 2.4, r = .035 * Math.sqrt(i), f = .05 + r; nerve.add(new Mesh(new TubeGeometry(new CatmullRomCurve3([new Vector3(Math.cos(a) * r, Math.sin(a) * r, -1.2), new Vector3(Math.cos(a) * r, Math.sin(a) * r, -1.7), new Vector3(.2 + Math.cos(a + .4) * f * 1.7, -.12 + Math.sin(a) * f * 1.7, -2.5), new Vector3(.7 + Math.cos(a + .9) * f * 6, -.35 + Math.sin(a) * f * 6, -3.7)]), SMALL ? 24 : 40, .012, 5), nm)); if (i % 6 === 5) await rest(); }
  await rest();
  gaze.add(ball, cornea, lens, iris, retina, nerve); [ball, cornea, lens].forEach((m, i) => { m.renderOrder = i; });
  const far = (z: number) => z < 5.4;   // past this a part is behind the viewer's shoulder
  return {
    root, pins: [pin(retina, -.5, -.55, -.92), pin(heat, .38, .6, -.84), pin(marks, .27, -.56, -.79)], name: p => 1 - .9 * ease(span(p, .52, .68)),
    update({ p, t, px, py, slim }) {
      const open = ease(span(p, .18, .42)), go = ease(span(p, .52, .78)), side = open * (1 - go), look = 1 - open;
      gaze.rotation.set(-py * .42 * look - side * .16 - py * .1 * go, px * .62 * look - side * 1.02 + px * .22 * go, 0); gaze.position.set(side * -.35, Math.sin(t * .7) * .03 * (1 - go), go * 1.7);
      const cz = open * 1.75 + go * 6, iz = open * 1.05 + go * 5.2, lz = open * .55 + go * 5; cornea.position.z = front - .82 * Math.cos(ca) + cz; iris.position.z = front - .07 + iz; lens.position.z = front - .34 + lz; ball.position.z = open * .1 + go * 4; ball.visible = go < .74; cornea.visible = far(cz + go * 1.7 + front); iris.visible = far(iz + go * 1.7 + front); lens.visible = far(lz + go * 1.7 + front);
      retina.position.z = open * -.55 + go * 1.62; retina.scale.z = mix(1, .42, go); retina.scale.x = retina.scale.y = mix(1, 1.08, go); heat.position.z = open * .34 + go * .1; marks.position.z = open * .72 + go * .22; nerve.position.z = open * -.62 + go * .2; nerve.visible = go < .98;
      hu.on.value = open * mix(1, .62, go); hu.line.value = open; iu.pupil.value = .33 + .035 * Math.sin(t * .9) + .1 * clamp(1 - Math.hypot(px, py)) * look; nu.t.value = t; pu.k.value = mix(.62, 1, open);
      root.scale.setScalar(mix(.82, 1, ease(span(p, 0, .18))) * (slim ? .62 : 1)); root.position.y = slim ? -.27 * (1 - go) : 0;   // on a phone the eye hangs under the name, not over it
    },
  };
}
