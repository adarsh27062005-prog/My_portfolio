/** Curio: a see-through handheld. It comes apart into the pieces the game is made of, closes again, and the level on its screen is a real one. */
import { BackSide, CanvasTexture, Color, CylinderGeometry, ExtrudeGeometry, Group, LinearFilter, Mesh, MeshBasicMaterial, MeshStandardMaterial, NoColorSpace, Path, PlaneGeometry, Shape } from 'three';
import { box, clamp, ease, glass, INK, metal, mix, pebble, pile, RED, rest, sheet, SMALL, solid, span } from './studio';
import { pin, type Machine } from './machine';

const W = 4.3, H = 2.02, SW = 2.24, SH = 1.4;
const round = <T extends Path>(s: T, w: number, h: number, r: number) => { const x = w / 2, y = h / 2; s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.absarc(x - r, -y + r, r, -Math.PI / 2, 0, false); s.lineTo(x, y - r); s.absarc(x - r, y - r, r, 0, Math.PI / 2, false); s.lineTo(-x + r, y); s.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI, false); s.lineTo(-x, -y + r); s.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5, false); return s; };

export async function handheld(screen: HTMLCanvasElement): Promise<Machine & { tex: CanvasTexture; play(on: boolean): void }> {
  const root = new Group(), body = new Group(); root.add(body); const part = (z: number) => { const g = new Group(); g.userData.z = z; body.add(g); return g; };
  const face = round(new Shape(), W - .1, H - .1, .72); face.holes.push(round(new Path(), SW + .06, SH + .06, .1)); const holes: [number, number, number][] = [[-1.62, .18, .36], [1.72, .34, .17], [1.42, .02, .17]]; for (const [x, y, r] of holes) face.holes.push(new Path().absarc(x, y, r, 0, Math.PI * 2, true) as unknown as Path);
  const shell = new ExtrudeGeometry(face, { depth: .1, bevelEnabled: true, bevelThickness: .05, bevelSize: .05, bevelSegments: SMALL ? 2 : 4, curveSegments: SMALL ? 10 : 20 }), clear = glass({ side: BackSide, thickness: .28, ior: 1.42, roughness: .03, dispersion: 5, attenuationColor: new Color('#d7ecff'), attenuationDistance: 3 });
  await rest();
  shell.translate(0, 0, -.05);
  await rest();
  const front = part(1.3), pads = part(.92), view = part(.5), pcb = part(-.12), power = part(-.72), back = part(-1.25); front.add(new Mesh(shell, clear));
  await rest();
  back.add(new Mesh(pebble(W, H, .2, .77, .06, 4, 20), clear));   // only the inside of the shell is drawn: that keeps it light
  await rest();
  // Buttons
  const cross = new Shape(); const c = .1, l = .29; ([[-c, -l], [c, -l], [c, -c], [l, -c], [l, c], [c, c], [c, l], [-c, l], [-c, c], [-l, c], [-l, -c], [-c, -c]] as const).forEach(([x, y], i) => i ? cross.lineTo(x, y) : cross.moveTo(x, y)); cross.closePath(); const dpad = new Mesh(new ExtrudeGeometry(cross, { depth: .12, bevelEnabled: true, bevelThickness: .03, bevelSize: .025, bevelSegments: 3 }), solid(INK, { roughness: .28 })); dpad.position.set(-1.62, .18, .0); pads.add(dpad);
  await rest();
  const knob = new CylinderGeometry(.115, .135, .16, 36).rotateX(Math.PI / 2), red = solid(RED, { roughness: .22, envMapIntensity: 1.3 }); const A = new Mesh(knob, red), B = new Mesh(knob, red); A.position.set(1.72, .34, .06); B.position.set(1.42, .02, .06); pads.add(A, B); pads.add(pile().add(box(.24, .06, .06), 1.45, -.52, .02).add(box(.24, .06, .06), 1.76, -.52, .02).mesh(solid(INK, { roughness: .3 })));
  await rest();
  // Screen
  if (!screen.width) screen.width = 1120, screen.height = 700; const tex = new CanvasTexture(screen); tex.colorSpace = NoColorSpace; tex.minFilter = tex.magFilter = LinearFilter; tex.generateMipmaps = false;   // a colour-managed texture would be copied through the processor, every frame
  const glassy = new MeshBasicMaterial({ map: tex, toneMapped: false }); glassy.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb = pow(diffuseColor.rgb, vec3(2.2));'); }; const lit = new Mesh(new PlaneGeometry(SW, SH), glassy); lit.position.z = .041; view.add(new Mesh(pebble(SW + .1, SH + .1, .08, .08, .02, 2, 6), solid(INK, { roughness: .2 })), lit);
  await rest();
  // Board: the chips carry the names of what the game really runs on.
  const art = sheet(2048, 940, (x, font) => { x.fillStyle = '#14123C'; x.fillRect(0, 0, 2048, 940); x.lineWidth = 5; const line = (c: string, ...p: number[]) => { x.strokeStyle = c; x.beginPath(); for (let i = 0; i < p.length; i += 2) x.lineTo(p[i], p[i + 1]); x.stroke(); x.fillStyle = c; for (const i of [0, p.length - 2]) { x.beginPath(); x.arc(p[i], p[i + 1], 10, 0, 7); x.fill(); } };
    for (let i = 0; i < 13; i++) { line(i % 4 ? '#3a49b8' : '#FF0051', 330, 200 + i * 24, 520 + i * 9, 200 + i * 24, 700 + i * 9, 380 + i * 14, 820, 380 + i * 14); line(i % 5 ? '#008BFB' : '#ffffff', 1230, 330 + i * 20, 1400 + i * 10, 330 + i * 20, 1560 + i * 10, 170 + i * 26, 1740, 170 + i * 26); } for (let i = 0; i < 9; i++) line('#3a49b8', 860 + i * 38, 590, 860 + i * 38, 700 + i * 12, 700 + i * 90, 860); x.fillStyle = '#ffffff'; font(44, 600); x.fillText('Curio', 1520, 850); });
  const bg = pebble(3.86, 1.72, .06, .6, .012, 1, 14), P = bg.attributes.position, uv = bg.attributes.uv; for (let i = 0; i < P.count; i++) uv.setXY(i, P.getX(i) / 3.86 + .5, P.getY(i) / 1.72 + .5); pcb.add(new Mesh(bg, new MeshStandardMaterial({ map: art, roughness: .4 })));
  await rest();
  const chip = (t: string, w: number, h: number, x: number, y: number, bg: string, fg: string) => { const g = new Group(); g.add(new Mesh(pebble(w, h, .11, .03, .015, 1, 3), solid(bg, { roughness: .35 }))); const s = new Mesh(new PlaneGeometry(w * .92, h * .92), new MeshBasicMaterial({ map: sheet(512, Math.round(512 * h / w), (k, font) => { k.fillStyle = bg; k.fillRect(0, 0, 999, 999); k.fillStyle = fg; const u = 512 * h / w; font(100, 620); font(Math.min(u * .42, 100 * 440 / k.measureText(t).width), 620); k.textAlign = 'center'; k.textBaseline = 'middle'; k.fillText(t, 256, u / 2); }), toneMapped: false })); s.position.z = .0565; g.add(s); g.position.set(x, y, .085); pcb.add(g); return g; };
  await rest();
  const mcp = chip('MCP', .74, .74, 0, .1, '#F8F9FC', '#14123C'); await rest(); chip('Web Audio', .62, .34, -1.26, .42, '#FF0051', '#ffffff'); await rest(); chip('Web Speech', .62, .34, 1.32, -.02, '#008BFB', '#14123C'); await rest(); chip('TypeScript', .66, .3, -.98, -.5, '#F8F9FC', '#14123C'); await rest(); const pins = pile(); for (let i = 0; i < 8; i++) for (const s of [-1, 1]) { pins.add(box(.035, .07, .03), -.29 + i * .083, .1 + s * .4, .05); pins.add(box(.07, .035, .03), s * .4, -.19 + i * .083, .05); } pcb.add(pins.mesh(metal('#eef0fa')));
  await rest();
  // Battery and speaker
  const cell = new Mesh(pebble(1.9, .62, .2, .12, .03, 2, 8), solid('#ffffff', { roughness: .4 })); cell.position.set(-.35, -.1, 0); power.add(cell); const stripe = new Mesh(box(.34, .63, .202), solid(RED)); stripe.position.set(.3, -.1, 0); power.add(stripe); const spk = new Mesh(new CylinderGeometry(.3, .3, .14, 40).rotateX(Math.PI / 2), metal('#c9d2ea', { roughness: .3 })); spk.position.set(1.32, -.1, 0); power.add(spk); const dome = new Mesh(new CylinderGeometry(.17, .22, .16, 40).rotateX(Math.PI / 2), solid(INK, { roughness: .3 })); dome.position.set(1.32, -.1, .02); power.add(dome);
  await rest();
  let size = screen.width, near = 0, zoom = 0;
  const closed = [.17, .13, .09, -.13, -.27, -.36], parts = [front, pads, view, pcb, power, back];
  return {
    root, tex, play(on: boolean) { near = on ? 1 : 0; }, pins: [pin(view, -.6, SH / 2, .05), pin(mcp, 0, .37, .06), pin(spk, .1, .3, .1)], aim: pin(lit), door: [pin(lit, -SW / 2, SH / 2), pin(lit, SW / 2, SH / 2), pin(lit, SW / 2, -SH / 2), pin(lit, -SW / 2, -SH / 2)], name: () => 1,
    update({ p, t, dt, px, py, slim }) {
      const open = ease(span(p, .18, .42)) * (1 - ease(span(p, .6, .78))), play = ease(span(p, .62, .82)); parts.forEach((g, i) => { g.position.z = mix(closed[i], g.userData.z, open); });
      body.rotation.set(mix(mix(-.12, .42, open), 0, play) - py * mix(.2, .05, play), mix(mix(.5, -.86, ease(span(p, .1, .42))), 0, play) + px * mix(.38, .09, play) * (1 - zoom * .8), mix(mix(-.1, .03, open), 0, play)); body.position.set(0, Math.sin(t * .7) * .035 * (1 - play) + play * .12, play * (slim ? 0 : 1.15 + zoom * 2.0)); zoom += (near * play - zoom) * (1 - Math.exp(-dt * 6)); body.scale.setScalar(mix(.92, 1, ease(span(p, 0, .2))) * mix(1, .9, open) * (slim ? .5 : 1));
      A.position.z = .06 - .05 * clamp(Math.sin(t * 2.3) * 8 - 7); if (screen.width !== size) { size = screen.width; tex.dispose(); } tex.needsUpdate = true;
    },
  };
}
