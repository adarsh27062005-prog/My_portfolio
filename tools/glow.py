"""The glint that crosses a button, as a tiny picture.
A see-through CSS gradient makes the GPU build its own program (about 200 ms, in the middle of a scroll); a picture does not.
python tools/glow.py  ->  public/img/glint.webp"""
import numpy as np
from PIL import Image
n = 96; y, x = np.mgrid[0:n, 0:n]; r = np.hypot(x - (n - 1) / 2, y - (n - 1) / 2) / (n / 2)
def make(stops, out):   # stops: (radius, r, g, b, alpha)
    s = np.array(stops, float); c = [np.interp(r, s[:, 0], s[:, i]) for i in range(1, 5)]; k = np.clip((1 - r) * 6, 0, 1); a = c[3] * np.minimum(1, k * k * (3 - 2 * k) + (r < .8))
    Image.fromarray(np.dstack([*c[:3], a * 255]).round().astype(np.uint8), 'RGBA').save(out, quality=80, alpha_quality=90, method=6)
make([(0, 255, 255, 255, .62), (1, 255, 255, 255, 0)], 'public/img/glint.webp')
