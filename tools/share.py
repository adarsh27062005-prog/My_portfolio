"""Redo the pictures people see when a link is shared, 1200x630: the opening (public/img/og.jpg) and the top of the résumé (public/img/og/resume.jpg). The projects' own come from tools/rooms.py og.
Start the site first (npm run dev), then:  python tools/share.py [http://localhost:4321]"""
import io, sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright
url = sys.argv[1].rstrip('/') if len(sys.argv) > 1 else 'http://localhost:4321'; img = Path(__file__).resolve().parents[1] / 'public/img'; (img / 'og').mkdir(exist_ok=True)
ids = ['retinoxai', 'ifdcs', 'anomaly-intelligence', 'curio', 'signalfailure', 'casefile-ai']
# page, file, width of the window (a small window makes large words, 1040 is the lowest a poster stands in), what stays out of the picture
jobs = [('/', 'og.jpg', 1200, '.nav,[data-side]{display:none!important}'), ('/resume/', 'og/resume.jpg', 1160, '.bar{display:none!important}main{margin-top:26px!important}')]
def take(part):   # reduced motion: everything is drawn at once and stands still
    with sync_playwright() as p:
        b = p.chromium.launch(channel='chrome')
        for path, file, w, css in part:
            g = b.new_page(viewport=dict(width=w, height=round(w * 630 / 1200)), device_scale_factor=2, reduced_motion='reduce'); g.goto(url + path, wait_until='load'); g.wait_for_function("!document.documentElement.classList.contains('boot')"); g.add_style_tag(content=css); g.evaluate('document.fonts.ready'); g.wait_for_timeout(1500)
            Image.open(io.BytesIO(g.screenshot())).convert('RGB').resize((1200, 630), Image.LANCZOS).save(img / file, quality=86, optimize=True, progressive=True); g.close(); print(file, (img / file).stat().st_size)
        b.close()
with ThreadPoolExecutor(2) as e: list(e.map(take, [jobs[i::2] for i in range(2)]))
