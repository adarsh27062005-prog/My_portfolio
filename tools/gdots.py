"""250 evenly spread points inside the Google G, each with its colour. Writes src/data/gdots.json: x, y in 0..1 of the logo's box, and 0 red, 1 blue, 2 yellow, 3 green."""
import json, numpy as np
from matplotlib.path import Path
from matplotlib.transforms import Affine2D
import re
D = ["M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z",
     "M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z",
     "M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z",
     "M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"]
def flat(d):
    t = re.findall(r'[a-zA-Z]|-?\d*\.\d+|-?\d+', d); i = 0; p = np.zeros(2); out = []; c = ''
    def num(n):
        nonlocal i; v = [float(x) for x in t[i:i + n]]; i += n; return v
    last = p
    while i < len(t):
        if t[i].isalpha(): c = t[i]; i += 1
        if c in 'zZ': continue
        r = p if c.islower() else 0
        if c in 'Mm': p = np.array(num(2)) + r; out.append(p); last = p
        elif c in 'Ll': p = np.array(num(2)) + r; out.append(p); last = p
        elif c in 'Hh': p = np.array([num(1)[0] + (p[0] if c == 'h' else 0), p[1]]); out.append(p); last = p
        elif c in 'Vv': p = np.array([p[0], num(1)[0] + (p[1] if c == 'v' else 0)]); out.append(p); last = p
        elif c in 'CcSs':
            a = 2 * p - last if c in 'Ss' else np.array(num(2)) + r; b = np.array(num(2)) + r; e = np.array(num(2)) + r; q = p
            for k in np.linspace(0, 1, 25)[1:]: out.append((1 - k) ** 3 * q + 3 * (1 - k) ** 2 * k * a + 3 * (1 - k) * k * k * b + k ** 3 * e)
            p, last = e, b
    return np.array(out)
n = 340; g = (np.stack(np.meshgrid(np.arange(n), np.arange(n)), -1).reshape(-1, 2) + .5) / n * 48; sets = [g[Path(flat(d)).contains_points(g)] for d in D]; area = [len(s) for s in sets]; share = np.array(area) / sum(area) * 250; k = np.floor(share).astype(int); k[np.argsort(k - share)[:250 - k.sum()]] += 1
rng = np.random.default_rng(4); P = np.concatenate(sets); L = np.concatenate([np.full(len(s), i) for i, s in enumerate(sets)]); C = np.concatenate([s[rng.choice(len(s), m, False)] for s, m in zip(sets, k)]); cl = np.concatenate([np.full(m, i) for i, m in enumerate(k)])
for it in range(70):
    d = ((P[:, None, :] - C[None]) ** 2).sum(-1) + 1e6 * (L[:, None] != cl[None]); a = d.argmin(1); C = np.array([P[a == j].mean(0) if (a == j).any() else C[j] for j in range(250)])
dd = np.sqrt(((C[:, None] - C[None]) ** 2).sum(-1)) + 99 * np.eye(250); print('per colour', k, 'closest', dd.min().round(2), 'median gap', np.median(dd.min(1)).round(2), 'of 48')
json.dump([[round(x / 48, 4), round(y / 48, 4), int(c)] for (x, y), c in zip(C, cl)], open('src/data/gdots.json', 'w'), separators=(',', ':'))
