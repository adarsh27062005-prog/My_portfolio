"""Cuts an open word-vector model down for "Ask my résumé": 30 MB become 0.6 MB, and the answers stay the same.
Needs the folder of https://huggingface.co/minishlab/potion-base-8M (MIT): python tools/ask.py <folder>
Run it again when src/data/answers.json gets words the model doesn't know. Then: node tools/ask-test.mjs"""
import json, pathlib, re, struct, sys, unicodedata
import numpy as np

SITE = pathlib.Path(__file__).parent.parent; WORDS, DIMS, LEVELS = 12000, 96, 7        # 4 bits hold -7 to 7
model = pathlib.Path(sys.argv[1]); f = open(model / 'model.safetensors', 'rb'); n = struct.unpack('<Q', f.read(8))[0]; f.read(n)
V = np.frombuffer(f.read(), dtype='<f4').reshape(-1, 256)[:, :DIMS]; vocab = json.load(open(model / 'tokenizer.json', encoding='utf-8'))['model']['vocab']

def split(s):   # the same as split() in src/scripts/search.ts
    s = ''.join(c for c in unicodedata.normalize('NFD', s.lower()) if unicodedata.category(c) != 'Mn')
    return re.findall('[a-z0-9]+', s.replace('c++', 'cpp').replace('r&d', 'research'))

def pieces(w):
    out, i = [], 0
    while i < len(w):
        for j in range(len(w), i, -1):
            t = ('##' if i else '') + w[i:j]
            if t in vocab: out.append(vocab[t]); break
        else: return []
        i = j
    return out

ours = sorted({w for a in json.load(open(SITE / 'src/data/answers.json', encoding='utf-8')) for w in split(a[0] + ' ' + a[3].replace('|', ' '))})
common = [t for t, _ in sorted(vocab.items(), key=lambda x: x[1]) if re.fullmatch('[a-z0-9]+', t)][:WORDS]   # the model lists frequent words first
words = list(dict.fromkeys(common + ours)); X = np.array([V[pieces(w)].sum(0) if pieces(w) else np.zeros(DIMS) for w in words], dtype='f4')
size = np.linalg.norm(X, axis=1); X /= np.maximum(size, 1e-9)[:, None]; step = X.std(0) * 2.6 / LEVELS; q = np.clip(np.round(X / step), -LEVELS, LEVELS).astype(int) + 8
out = SITE / 'public/ask'; out.mkdir(exist_ok=True); (out / 'words.txt').write_text('\n'.join(words), encoding='utf-8', newline='\n')
(out / 'words.bin').write_bytes(struct.pack('<IIf', len(words), DIMS, size.max()) + step.astype('<f4').tobytes() + np.round(size / size.max() * 255).astype('u1').tobytes() + (q[:, ::2] | q[:, 1::2] << 4).astype('u1').tobytes())
print(len(words), 'words,', round((out / 'words.bin').stat().st_size / 1e6, 2), 'MB of numbers and', round((out / 'words.txt').stat().st_size / 1e6, 2), 'MB of words')
