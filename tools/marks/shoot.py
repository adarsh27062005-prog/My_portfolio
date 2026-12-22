"""python tools/marks/shoot.py [name …]  (dev server running, marks.astro copied to src/pages) -> public/img/when/<name>.webp"""
import io, sys
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright
OUT = Path(__file__).resolve().parents[2] / 'public/img/when'; NAMES = [a for a in sys.argv[1:] if '/' not in a and '\\' not in a] or 'msc cit excel cloud mern uiux analytics quantum genesis ambassador'.split(); sheet = next((a for a in sys.argv[1:] if '/' in a or '\\' in a), None); ims = []
with sync_playwright() as p:
    b = p.chromium.launch(args=['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist']); g = b.new_page(viewport=dict(width=800, height=500), device_scale_factor=2); g.on('pageerror', lambda e: print('ERR', str(e)[:300])); g.on('console', lambda m: m.type == 'error' and print(m.text[:300]))
    g.goto('http://localhost:4321/marks', wait_until='load'); g.wait_for_function('window.ready', timeout=30000)
    for n in NAMES:
        for _ in range(2): g.evaluate('n=>mark(n)', n); g.wait_for_timeout(120)
        im = Image.open(io.BytesIO(g.screenshot())).convert('RGB').resize((800, 500), Image.LANCZOS); im.save(OUT / f'{n}.webp', quality=80, method=6); ims.append(im)
    b.close()
if sheet:
    s = Image.new('RGB', (4 * 468, ((len(ims) - 1) // 4 + 1) * 296), '#888'); [s.paste(im.resize((460, 288), Image.LANCZOS), (i % 4 * 468, i // 4 * 296)) for i, im in enumerate(ims)]; s.save(sheet)
print('done', len(ims))
