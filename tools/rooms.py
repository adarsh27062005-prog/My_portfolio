"""Photographs the six machines and the Earth: for the project pages, for visitors without real-time graphics, and for link previews.
Start the development server first (npm run dev), then: python tools/rooms.py [shape ...] [project ...]     without names: everything"""
import base64, io, os, pathlib, sys
from PIL import Image
from playwright.sync_api import sync_playwright

OUT = pathlib.Path(__file__).parent.parent / 'public/img/rooms'; OUT.mkdir(parents=True, exist_ok=True)
IDS = ['retinoxai', 'ifdcs', 'anomaly-intelligence', 'curio', 'signalfailure', 'casefile-ai', 'earth']; ROOM = [0, 2, 3, 4, 5, 6, 1]   # their places on the flight (src/data/legs.ts)
START = [.5, .66, .40, .47, .40, .24, .7]   # the moment on each timeline. src/scripts/case.ts starts its live machine at the same one
# one per shape of screen (src/components/Shot.astro picks). The machine is as big as the live one when the shapes match
SHAPES = {'235': (1880, 800, 1), '210': (1806, 860, 1), '196': (1880, 960, 1), '182': (1748, 960, 1), '172': (1686, 980, 1), '155': (1550, 1000, 1), '135': (1350, 1000, 1), '60': (450, 750, 2), '45': (430, 956, 2), 'og': (1200, 630, 1), 'close': (800, 1000, 1)}
SHOT = """([i, p, slim]) => { const { E, R, sets, frame } = __dir, s = sets[i], c = s.camera; c.position.set(0, 0, 8); c.rotation.set(0, 0, 0); frame(s); s.m.update({ p, t: 3, dt: .016, px: 0, py: 0, slim }); if (s.wall.w.value) s.wall.wo.value = 1; s.dust?.light(i ? .5 : 0); R.shadowMap.needsUpdate = true; E.draw(s, 1); return R.domElement.toDataURL('image/png').split(',')[1]; }"""

# Close-ups for the four steps of every project page: (moment, centre x, centre y, height, extra turn), in shares of a 16:9 frame.
CLOSE = [
    [(.5, .22, .42, .62), (.88, .62, .32, .5), (.5, .57, .42, .6), (.5, .84, .6, .56)],
    [(.3, .76, .46, .7), (.6, .36, .6, .55), (.88, .46, .74, .5), (1, .62, .64, .46)],
    [(.02, .5, .5, 1.12), (.5, .76, .42, .84), (.88, .38, .6, .42), (1, .44, .24, .42)],
    [(.5, .47, .47, .74, 1.95), (.2, .5, .45, .6), (.45, .62, .55, .4), (.5, .395, .28, .36, 1.8)],
    [(.45, .5, .32, .5), (.6, .83, .7, .5), (.3, .3, .66, .42), (.6, .38, .63, .42)],
    [(.4, .5, .45, .8), (1, .72, .52, .5), (.02, .5, .5, .95), (1, .69, .43, 1.08)],
]
NEAR = """([i, p, x, y, h, turn = 0]) => { const { E, R, sets } = __dir, s = sets[i], W = 800, H = 1000, fh = H / h, fw = fh * 16 / 9, c = s.camera; c.position.set(0, 0, 8); c.rotation.set(0, 0, 0); s.dust?.light(0); s.m.update({ p, t: 3, dt: .016, px: 0, py: 0, slim: false }); s.m.root.rotation.y += turn; s.m.root.updateMatrixWorld(true); c.aspect = 16 / 9; c.setViewOffset(fw, fh, x * fw - W / 2, y * fh - H / 2 + fh * .035, W, H); c.updateProjectionMatrix(); s.wall.wo.value = 0; R.shadowMap.needsUpdate = true; E.draw(s, 1); s.m.root.rotation.y -= turn; return R.domElement.toDataURL('image/png').split(',')[1]; }"""

with sync_playwright() as p:
    b = p.chromium.launch(args=['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'])
    for shape in [a for a in sys.argv[1:] if a in SHAPES] or SHAPES:
        w, h, d = SHAPES[shape]; slim = d == 2; box = (1440, 810) if shape == 'close' else (w, h)   # the close-ups come from the wide layout
        c = b.new_context(viewport=dict(width=box[0], height=box[1]), device_scale_factor=d, is_mobile=slim, has_touch=slim); g = c.new_page(); g.goto(os.environ.get('URL', 'http://localhost:4321/') + '#retinoxai', wait_until='load')
        g.wait_for_function("document.querySelectorAll('[data-stop][data-ready]').length===7", timeout=90000); g.evaluate("([w,h,d])=>{__dir.E.size(w,h,d)}", [w, h, d]); g.wait_for_timeout(300)
        for i, name in enumerate(IDS):
            if set(sys.argv) & set(IDS) and name not in sys.argv: continue
            if shape == 'close':
                for k, spot in enumerate(CLOSE[i] if i < 6 else []): Image.open(io.BytesIO(base64.b64decode(g.evaluate(NEAR, [ROOM[i], *spot])))).convert('RGB').resize((640, 800), Image.LANCZOS).save(OUT / f'{name}-part{k + 1}.webp', quality=82, method=6)
                continue
            im = Image.open(io.BytesIO(base64.b64decode(g.evaluate(SHOT, [ROOM[i], START[i], slim])))).convert('RGB')
            if shape == 'og' and i > 5: continue
            if shape == 'og': im.save(OUT / f'{name}-og.jpg', quality=88, optimize=True, progressive=True)
            else: im.save(OUT / f'{name}-{shape}.webp', quality=84, method=6)
        c.close(); print(shape, 'done', flush=True)
    b.close()
