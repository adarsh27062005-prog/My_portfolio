/** CaseFile AI: a hook with an envelope on it, cast in crystal like a specimen. The letter comes out, and the phrases that moved the score stand up from the page. */
import { BoxGeometry, CatmullRomCurve3, Color, ConeGeometry, CylinderGeometry, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, Shape, ShapeGeometry, SphereGeometry, TubeGeometry, Vector3 } from 'three';
import { BLUE, box, clamp, ease, facet, glass, INK, metal, mix, out, RED, rest, sheet, solid, span, wire } from './studio';
import { pin, type Machine } from './machine';

// [phrase, weight] per line. Positive pushes towards "phishing". The same made-up letter as on the project's page.
const MAIL: [string, number][][] = [[['URGENT:', 1.5], ['your account', .4], ['will be suspended', 1.7]], [['Dear customer,', .7], ['we noticed', 0]], [['unusual activity', .9], ['on your mailbox.', 0]], [['Verify your password', 1.8], ['within 24 hours', 1.3]], [['at the link below', .9], ['or you will lose access!!!', 1.2]], [['Minutes from Tuesday’s meeting', -1.1]], [['are attached', -.4], ['as you asked.', -.7]], [['Thanks,', -.4], ['the IT desk', -.3]]];
const LW = 3.1, LH = 2.5, TW = 1860, TH = 1500;

export async function block(): Promise<Machine> {
  const root = new Group(), cast = new Group(), inner = new Group(); root.add(cast);
  const crystal = new Mesh(facet(2.5, 3.3, 1.25, .42, .07, 4), glass({ thickness: 1.1, ior: 1.4, roughness: .02, dispersion: 6, attenuationColor: new Color('#ff9db8'), attenuationDistance: 5 })), edge = wire(facet(2.5, 3.3, 1.25, .42, .07, 1), '#ffffff', .5, 20);
  await rest();
  const steel = metal('#ffffff', { roughness: .1, envMapIntensity: 1.5 }), pts = [[0, 1.1], [0, .5], [0, .05], [.03, -.5], [.24, -.95], [.62, -1.04], [.9, -.74], [.9, -.36]].map(([x, y]) => new Vector3(x - .3, y, .1)), hook = new Group(); hook.add(new Mesh(new TubeGeometry(new CatmullRomCurve3(pts), 110, .07, 18), steel)); const tip = new Mesh(new ConeGeometry(.076, .36, 18), steel); tip.position.set(.6, -.2, .1); hook.add(tip); const barb = new Mesh(new ConeGeometry(.045, .28, 12), steel); barb.position.set(.5, -.36, .1); barb.rotation.z = 2.55; hook.add(barb); const eyelet = new Mesh(new TubeGeometry(new CatmullRomCurve3([...Array(16)].map((_, i) => new Vector3(-.3 + Math.cos(i / 16 * 6.283) * .12, 1.2 + Math.sin(i / 16 * 6.283) * .12, .1)), true), 50, .04, 10), steel); hook.add(eyelet); const cord = new Mesh(new CylinderGeometry(.012, .012, .5, 8), solid('#ffffff')); cord.position.set(-.3, 1.55, .1); hook.add(cord);
  await rest();
  const mail = new Group(), W = 1.62, H = 1.06; mail.add(new Mesh(box(W, H, .05), solid('#ffffff', { roughness: .6 }))); const tri = (a: number[][]) => { const s = new Shape(); a.forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y)); return new ShapeGeometry(s); }, fold = (g: ReturnType<typeof tri>, c: string, z: number) => { const m = new Mesh(g, new MeshStandardMaterial({ color: c, roughness: .6 })); m.position.z = z; mail.add(m); return m; };
  await rest();
  fold(tri([[-W / 2, -H / 2], [0, .06], [W / 2, -H / 2]]), '#d9dff0', .027); fold(tri([[-W / 2, H / 2], [0, -.1], [W / 2, H / 2]]), '#c3cbe4', .031); const seal = new Mesh(new CylinderGeometry(.12, .12, .04, 32).rotateX(Math.PI / 2), solid(RED, { roughness: .25 })); seal.position.set(0, -.06, .05); mail.add(seal); mail.position.set(.3, -.62, -.08); mail.rotation.set(0, 0, -.16);
  await rest();
  const air = new MeshStandardMaterial({ color: '#ffffff', roughness: .1 }); for (let i = 0; i < 30; i++) { const b = new Mesh(new SphereGeometry(.007 + (i * 37 % 10) * .0018, 8, 6), air); b.position.set(((i * 73) % 100 / 100 - .5) * 2, ((i * 41) % 100 / 100 - .5) * 2.7, ((i * 89) % 100 / 100 - .5) * .8); inner.add(b); } inner.add(hook, mail); cast.add(inner, crystal, edge);
  await rest();
  // The letter. Every weighted phrase is drawn on the page and again on a block of its own that can rise out of it.
  const rects: [number, number, number, number, number][] = [], print = (tint: boolean) => sheet(TW, TH, (x, font) => { rects.length = 0; x.fillStyle = '#ffffff'; x.fillRect(0, 0, TW, TH); x.textBaseline = 'alphabetic'; let y = 250; MAIL.forEach((l, r) => { let px = r ? 88 : 104; const wt = r ? 500 : 640; font(px, wt); px = Math.min(px, px * (TW - 250) / l.reduce((s, [t]) => s + x.measureText(t).width + px * .42, 0)); font(px, wt); let a = 120; for (const [t, w] of l) { const tw = x.measureText(t).width; if (w) { rects.push([a - 18, y - px * .92, tw + 34, px * 1.26, w]); if (tint) { x.fillStyle = w > 0 ? '#FF0051' : '#008BFB'; x.fillRect(a - 18, y - px * .92, tw + 34, px * 1.26); } } x.fillStyle = tint && w > 0 ? '#ffffff' : '#14123C'; x.fillText(t, a, y); a += tw + px * .42; } y += r ? (r === 4 || r === 6 ? 178 : 142) : 196; }); if (!tint) { x.fillStyle = 'rgba(20,18,60,.16)'; x.fillRect(120, 312, TW - 240, 4); } });
  await rest();
  const letter = new Group(), leaf = new Mesh(new BoxGeometry(LW, LH, .03), [0, 1, 2, 3, 4, 5].map(i => i === 4 ? new MeshBasicMaterial({ map: print(false) }) : solid('#ffffff'))); letter.add(leaf); const tinted = new MeshBasicMaterial({ map: print(true), toneMapped: false });
  await rest();
  const rise = rects.map(([x, y, w, h, k]) => { const g = new Group(), a = w / TW * LW, b = h / TH * LH, f = new PlaneGeometry(a, b), uv = f.attributes.uv; for (let i = 0; i < 4; i++) uv.setXY(i, (x + uv.getX(i) * w) / TW, 1 - (y + (1 - uv.getY(i)) * h) / TH); const top = new Mesh(f, tinted), side = new Mesh(new BoxGeometry(a, b, 1).translate(0, 0, .5), solid(k > 0 ? '#c4003e' : '#0064c0', { roughness: .4 })); g.add(top, side); g.position.set((x + w / 2) / TW * LW - LW / 2, LH / 2 - (y + h / 2) / TH * LH, .016); letter.add(g); return { g, top, side, k }; }); root.add(letter);
  await rest();
  return {
    root, pins: [pin(rise[6].g, rects[6][2] / TW * LW / 2, 0, .3), pin(rise[9].g, rects[9][2] / TW * LW / 2, 0, .16)], name: p => 1 - .7 * ease(span(p, .5, .66)),
    update({ p, t, px, py, slim }) {
      const go = ease(span(p, .3, .56)), up = span(p, .5, .8), aside = slim ? 0 : go;
      cast.rotation.set(-py * .14, mix(-.85, .42, ease(span(p, 0, .36))) + go * .5 + px * .3, 0); cast.position.set(-aside * 2.2, Math.sin(t * .7) * .04 + (slim ? mix(-.56, 2.3, go) : go * .12), -go * 1.1); cast.scale.setScalar(mix(.9, 1.04, ease(span(p, 0, .2))) * (slim ? .64 : 1)); mail.rotation.z = -.16 + Math.sin(t * 1.1) * .05; hook.rotation.z = Math.sin(t * .8) * .02;
      letter.visible = go > .01; letter.scale.setScalar(mix(.3, slim ? .62 : .88, go)); letter.position.set(mix(-.1, slim ? 0 : 1.15, go), mix(-.5, slim ? .02 : .3, go) + Math.sin(t * .6 + 1) * .03, mix(-.1, .35, go)); letter.rotation.set(-py * .12 - (1 - go) * .4, mix(-1.2, -.42, go) + px * .3, (1 - go) * -.3);
      rise.forEach((r, i) => { const k = out(clamp(up * 1.7 - i / rise.length * .7)), z = Math.max(.002, k * Math.abs(r.k) * (r.k > 0 ? .3 : .16)); r.side.scale.z = z; r.top.position.z = z + .002; r.g.visible = k > .001; });
    },
  };
}
export const inkOf = INK, blueOf = BLUE;
