"""The signature, traced from a photo of it. The outline is the ink's own edge: only paper grain and the specks a dry marker leaves are gone. No letter is redrawn.

    python tools/signature.py "<photo>" [preview.png]

Writes src/data/signature.json (viewBox, the outline, and the pen's way through it for the writing animation) and tools/signature.svg.
A new photo needs new PEN points: they only steer the animation, the shape always comes from the photo."""
import json, sys
from pathlib import Path
import cv2, numpy as np

ROOT = Path(__file__).resolve().parents[1]; K = 4        # works at four times the photo's size
LONG, SMOOTH, CORNER = 22, 7, 1.5                        # how far the edge is evened out, in pixels of the photo: along straight strokes, in the letters' curves, at corners

# The pen's way, in the order it was written, in pixels of the photo. A mask follows it and uncovers the outline.
PEN = [
    [(684, 76), (560, 146), (440, 216), (330, 284), (240, 372), (184, 452), (156, 540), (146, 640), (150, 700), (196, 724), (262, 704), (330, 650), (408, 584)],
    [(528, 214), (466, 298), (408, 392), (350, 500), (304, 600), (286, 706)],
    [(526, 226), (496, 320), (456, 420), (420, 510), (364, 598), (300, 690)],
    [(46, 498), (150, 456), (260, 408), (400, 360), (540, 318), (694, 252)],
    [(228, 552), (330, 490), (430, 418), (540, 350), (670, 282)],
    [(542, 446), (500, 446), (452, 490), (434, 548), (462, 580), (504, 566), (548, 510), (556, 450), (562, 500), (664, 322), (602, 430), (552, 540), (570, 562), (630, 540)],
    [(700, 436), (668, 424), (622, 462), (604, 520), (628, 550), (668, 528), (704, 454), (690, 520), (680, 548), (716, 546), (776, 494), (800, 440), (786, 414), (748, 430), (736, 456), (760, 474), (806, 440), (840, 424), (816, 480), (796, 540), (850, 500), (904, 446), (926, 428), (882, 430), (884, 462), (922, 500), (880, 512)],
    [(988, 304), (970, 400), (938, 496), (976, 436), (1002, 432), (992, 490), (960, 574), (944, 640), (952, 692), (1010, 654), (1056, 590), (1020, 574), (900, 574), (700, 590), (520, 616), (380, 632)],
    [(504, 666), (640, 644), (780, 626), (920, 612)],
]
NICKS = [(680, 78, 24, 5), (530, 212, 22, 5), (692, 254, 26, 5), (667, 320, 15, 5), (48, 498, 20, 5)]    # rough stroke ends: where, how far around, how deep
CALM = [(110, 436, 214, 724, 34), (262, 636, 288, 676, 9)]    # the inner edge of the big loop, which the marker went over twice: from x, y to x, y, how far it is evened out


def ink(photo):
    """1 where there is ink, 0 where there is paper."""
    g = cv2.cvtColor(cv2.imdecode(np.fromfile(photo, np.uint8), 1), cv2.COLOR_BGR2GRAY).astype(np.float32)
    paper = cv2.GaussianBlur(cv2.morphologyEx(g, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (91, 91))), (0, 0), 30)
    n = np.clip(g / paper, 0, 1); t = cv2.threshold((n * 255).astype(np.uint8), 0, 255, cv2.THRESH_OTSU)[0] / 255
    a = (cv2.resize(n, None, fx=K, fy=K, interpolation=cv2.INTER_CUBIC) < t).astype(np.uint8)
    c, l, s, _ = cv2.connectedComponentsWithStats(a); a = np.isin(l, [i for i in range(1, c) if s[i, 4] > 900 * K * K]).astype(np.uint8)
    c, l, s, _ = cv2.connectedComponentsWithStats(1 - a, connectivity=4)
    for i in range(1, c):    # paper that shows through a stroke is filled, the openings of the letters stay
        area, side = s[i, 4] / K / K, min(s[i, 2], s[i, 3]) / K
        if area < 100 and not (area >= 20 and side >= 7): a[l == i] = 1
    disk = lambda r: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * round(r * K) + 1,) * 2)
    c, l, s, _ = cv2.connectedComponentsWithStats(1 - a, connectivity=4)
    for i in range(1, c):    # dry whiskers that reach into a small opening
        h = (l == i).astype(np.uint8)
        if s[i, 4] > 900 * K * K or s[i, 4] > .9 * cv2.contourArea(cv2.convexHull(np.argwhere(h)[:, ::-1].astype(np.int32))): continue
        h = cv2.morphologyEx(h, cv2.MORPH_OPEN, disk(1.1)); n, m, t, _ = cv2.connectedComponentsWithStats(h)
        if n > 1: a[(l == i) & (m != 1 + t[1:, 4].argmax())] = 1
    for x, y, r, deep in NICKS:    # only there: nothing else may grow together
        r, x, y = r * K, x * K, y * K; w = a[y - r:y + r, x - r:x + r]; o = np.zeros_like(w); cv2.circle(o, (r, r), r, 1, -1); w |= cv2.morphologyEx(np.pad(w & o, r), cv2.MORPH_CLOSE, disk(deep))[r:-r, r:-r] & o
    return a


def even(p, calm=False):
    """Evens a closed edge out along its length. Where it turns sharply it stays where it was."""
    d = np.hypot(*np.diff(np.vstack([p, p[:1]]), axis=0).T); s = np.r_[0, np.cumsum(d)]; m = max(24, int(s[-1])); q = np.c_[[np.interp(np.linspace(0, s[-1], m, endpoint=False), s, np.r_[p[:, i], p[0, i]]) for i in (0, 1)]].T
    f = np.fft.rfftfreq(m) * 2 * np.pi; blur = lambda v, r: np.fft.irfft(np.fft.rfft(v, axis=0) * np.exp(-.5 * (f * r) ** 2)[:, None], m, axis=0)
    far = lambda g: 2 * blur(q, g) - blur(blur(q, g), g)      # the second pass gives back what the first one shrinks
    def bend(k, g): e = blur(q, g); a, b = e - np.roll(e, k, 0), np.roll(e, -k, 0) - e; return np.abs(np.arctan2(a[:, 0] * b[:, 1] - a[:, 1] * b[:, 0], (a * b).sum(1)))
    def zone(v, lo, hi, r): w = np.clip((v - lo) / (hi - lo), 0, 1); w = np.array([w[(np.arange(-r, r + 1) + i) % m].max() for i in range(m)]); return np.clip(blur(w[:, None], r * .7), 0, 1)
    k = min(26, m // 8); c = zone(bend(k, 6), .3, .75, 12); soft = far(min(LONG, m / 45)) * (1 - c) + far(min(SMOOTH, m / 45)) * c; near = blur(q, CORNER)
    turn = bend(13, 3); w = zone(turn, .7, 1.1, 9)
    p = near * w + soft * (1 - w)
    if calm:
        for x0, y0, x1, y1, g in CALM:
            v = ((q[:, 0] > x0) & (q[:, 0] < x1) & (q[:, 1] > y0) & (q[:, 1] < y1)).astype(float); v = np.clip(blur(v[:, None], 7), 0, 1); p = far(g) * v + p * (1 - v); turn = turn * (v[:, 0] < .3)
    return p, turn


def fit(p, a, b, tol, out):
    """Schneider's curve fitting: as few cubic curves as the tolerance allows."""
    n = len(p); chord = np.linalg.norm(p[-1] - p[0])
    if n < 4: out.append((p[0], p[0] + a * chord / 3, p[-1] + b * chord / 3, p[-1])); return
    u = np.r_[0, np.cumsum(np.hypot(*np.diff(p, axis=0).T))]; u /= u[-1]
    for _ in range(5):
        B = np.c_[(1 - u) ** 3, 3 * u * (1 - u) ** 2, 3 * u ** 2 * (1 - u), u ** 3]; A1, A2 = a * B[:, 1:2], b * B[:, 2:3]; r = p - (B[:, :1] + B[:, 1:2]) * p[0] - (B[:, 2:3] + B[:, 3:]) * p[-1]
        M = np.array([[(A1 * A1).sum(), (A1 * A2).sum()], [(A1 * A2).sum(), (A2 * A2).sum()]]); x = np.linalg.lstsq(M, np.array([(A1 * r).sum(), (A2 * r).sum()]), rcond=None)[0]
        if x.min() < 1e-3 * chord or x.max() > 3 * chord: x = np.array([chord / 3] * 2)
        c = np.array([p[0], p[0] + a * x[0], p[-1] + b * x[1], p[-1]]); e = B @ c - p; err = np.hypot(*e.T); i = int(err.argmax())
        if err[i] < tol: out.append(tuple(c)); return
        d1 = 3 * ((1 - u) ** 2)[:, None] * (c[1] - c[0]) + 6 * (u * (1 - u))[:, None] * (c[2] - c[1]) + 3 * (u ** 2)[:, None] * (c[3] - c[2]); u = np.clip(u - (e * d1).sum(1) / np.maximum((d1 * d1).sum(1), 1e-9), 0, 1); u[0], u[-1] = 0, 1
        if np.any(np.diff(u) < 0): u = np.maximum.accumulate(u)
    i = min(max(i, 2), n - 3); t = p[max(0, i - 3)] - p[min(n - 1, i + 3)]; t = t / (np.linalg.norm(t) or 1); fit(p[:i + 1], a, t, tol, out); fit(p[i:], -t, b, tol, out)


def curves(p, turn, tol=.55):
    m = len(p); top = [i for i in range(m) if turn[i] > 1.3 and turn[i] == turn[(np.arange(-14, 15) + i) % m].max()]
    if not top: top = [0]
    out = []
    for i, j in zip(top, top[1:] + [top[0] + m]):
        s = p[np.arange(i, j + 1) % m]; k = min(3, len(s) - 1); a, b = s[k] - s[0], s[-1 - k] - s[-1]
        if len(top) == 1 and turn[i] < 1.3: a = s[k] - s[-1 - k]; b = -a
        fit(s, a / (np.linalg.norm(a) or 1), b / (np.linalg.norm(b) or 1), tol, out)
    return out


def centred(q, a):
    """The pen's points, moved into the middle of the ink wherever a stroke runs alone. Returns the line, and how wide the pen is on it."""
    q = np.array(q, float); P = np.vstack([2 * q[0] - q[1], q, 2 * q[-1] - q[-2]]); line = []
    for i in range(1, len(P) - 2):
        o, b, c, d = P[i - 1:i + 3]; l = np.linalg.norm(c - b); t1, t2 = c - o, d - b; h1, h2 = b + t1 / np.linalg.norm(t1) * l / 3, c - t2 / np.linalg.norm(t2) * l / 3; u = np.linspace(0, 1, max(3, int(l / 3)), endpoint=False)[:, None]; line.append((1 - u) ** 3 * b + 3 * u * (1 - u) ** 2 * h1 + 3 * u ** 2 * (1 - u) * h2 + u ** 3 * c)
    p = np.vstack(line + [q[-1:]]); H, W = a.shape; wide = np.full(len(p), 34.); r = np.arange(-32, 32.1, .5); m0 = len(r) // 2
    even_out = lambda v, g, mode: cv2.GaussianBlur(np.pad(v, ((14, 14), (0, 0)), mode='edge') if mode == 'edge' else np.pad(v, ((14, 14), (0, 0)), mode='reflect', reflect_type='odd'), (1, 27), 1, sigmaY=g)[14:-14]
    for _ in range(3):
        t = even_out(np.gradient(p, axis=0), 2, 'edge'); t /= np.linalg.norm(t, axis=1)[:, None]; n = np.c_[-t[:, 1], t[:, 0]]; off, ok = np.zeros(len(p)), np.zeros(len(p), bool)
        for i in range(len(p)):
            v = ((p[i] + r[:, None] * n[i]) * K).astype(int); on = a[np.clip(v[:, 1], 0, H - 1), np.clip(v[:, 0], 0, W - 1)] > 0; k = np.flatnonzero(on)
            if not len(k): continue
            m = k[np.abs(k - m0).argmin()]
            if abs(m - m0) > 18: continue
            lo, hi = m, m
            while lo > 0 and on[lo - 1]: lo -= 1
            while hi < len(r) - 1 and on[hi + 1]: hi += 1
            if 22 < r[hi] - r[lo] < 42: off[i] = (r[lo] + r[hi]) / 2; ok[i] = True; wide[i] = r[hi] - r[lo]
        if ok.any(): ok &= np.abs(wide - np.median(wide[ok])) < 6
        ok = np.array([ok[max(0, i - 7):i + 8].all() for i in range(len(p))])      # near a crossing the edges belong to two strokes: there the pen just goes on
        if not ok.any(): break
        x = np.arange(len(p)); off = even_out(np.interp(x, x[ok], off[ok])[:, None], 6, 'edge'); p = p + np.clip(off, -9, 9) * n
    e = p[[0, -1]].copy(); p = even_out(p, 2.4, 'odd'); p[[0, -1]] = e; return p, float(np.percentile(wide[ok], 88)) if ok.any() else 38.


def drawn(p):
    """The line as a few curves."""
    out = []; t = lambda v: v / (np.linalg.norm(v) or 1); fit(p, t(p[2] - p[0]), t(p[-3] - p[-1]), 1.1, out)
    return f'M{p[0][0]:.0f} {p[0][1]:.0f}' + ''.join('C' + ' '.join(f'{v:.0f}' for v in np.array(c[1:]).ravel()) for c in out)


if __name__ == '__main__':
    a = ink(sys.argv[1]); edges, inside = cv2.findContours(a, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE); d, n = '', 0; poly = []
    for c, (_, _, _, up) in zip(edges, inside[0]):
        c = (c[:, 0].astype(float) + .5) / K
        if len(c) < 40: continue
        p, turn = even(c, up >= 0 and np.ptp(c, axis=0).min() > 150); b = curves(p, turn); n += len(b); poly.append(p)
        x, y = [round(v * 10) for v in b[0][0]]; d += f'M{x / 10:g} {y / 10:g}'    # relative steps in tenths of a pixel keep the file small
        for q in b:
            v = [round(float(t) * 10) for t in np.array(q[1:]).ravel()]; r = [v[0] - x, v[1] - y, v[2] - x, v[3] - y, v[4] - x, v[5] - y]; x, y = v[4], v[5]; d += 'c' + ' '.join(f'{t / 10:g}' for t in r)
        d += 'z'
    d = d.replace(' -', '-')
    way = [centred(q, a) for q in PEN]; pen, wide = [drawn(p) for p, _ in way], [max(38, w + 5) for _, w in way]
    lo, hi = np.vstack(poly).min(0) - 3, np.vstack(poly).max(0) + 3; box = f'{lo[0]:.0f} {lo[1]:.0f} {hi[0] - lo[0]:.0f} {hi[1] - lo[1]:.0f}'
    (ROOT / 'src/data/signature.json').write_text(json.dumps({'viewBox': box, 'd': d, 'wide': [round(w) for w in wide], 'pen': pen}, separators=(',', ':')), encoding='utf-8')
    (ROOT / 'tools/signature.svg').write_text(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{box}"><path fill-rule="evenodd" d="{d}"/></svg>\n', encoding='utf-8')
    # How true is it? The finished curves, filled, against the ink in the photo.
    m = np.zeros_like(a)
    pts = [np.round((p * K) - .5).astype(np.int32) for p in poly]; cv2.fillPoly(m, pts, 1)
    both, one = int((m & a).sum()), int((m | a).sum()); far = cv2.distanceTransform(1 - a, cv2.DIST_L2, 5)[m == 1].max() / K, cv2.distanceTransform(a, cv2.DIST_L2, 5)[m == 0].max() / K
    print(f'{n} curves, {len(d) / 1024:.1f} KB, box {box}; same area as the ink: {both / one:.2%}; furthest from its edge: {max(far):.1f} px of the photo ({hi[0] - lo[0]:.0f} wide)')
    u = np.zeros_like(a)
    for (p, _), w in zip(way, wide): cv2.polylines(u, [np.round(p * K).astype(np.int32)], False, 1, round(w * K))
    print('the pen: widths', [round(w) for w in wide], f'; it uncovers {(u & m).sum() / m.sum():.1%} of the outline, the rest comes at the end')
    if len(sys.argv) > 2: cv2.imwrite(sys.argv[2], cv2.resize(255 - m * 255, None, fx=.5, fy=.5, interpolation=cv2.INTER_AREA))
