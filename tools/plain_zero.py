"""Take the bar out of the zero in our web copy of Hubot Sans (OFL, reserved name "Hubot", so the changed copy is called Portfolio Sans).
python plain_zero.py <in.woff2> <out.woff2>"""
import sys
from fontTools.ttLib import TTFont
from fontTools.ttLib.tables._g_l_y_f import GlyphCoordinates
t = TTFont(sys.argv[1]); G, V = t['glyf'], t['gvar'].variations
tab = next((v for f in t['GSUB'].table.FeatureList.FeatureRecord if f.FeatureTag == 'tnum' for i in f.Feature.LookupListIndex for s in t['GSUB'].table.LookupList.Lookup[i].SubTable for k, v in getattr(getattr(s, 'ExtSubTable', s), 'mapping', {}).items() if k == 'zero'), None)
for n in ('zero', tab):
    if n not in G.glyphs or G[n].isComposite() or G[n].numberOfContours != 3: print('skip', n); continue
    vs = list(V[n]); g = G[n]; a = g.endPtsOfContours[1] + 1; b = g.endPtsOfContours[2] + 1
    g.coordinates = GlyphCoordinates(list(g.coordinates)[:a]); g.flags = g.flags[:a]; g.endPtsOfContours = g.endPtsOfContours[:2]; g.numberOfContours = 2; g.recalcBounds(G)
    for v in vs: v.coordinates = v.coordinates[:a] + v.coordinates[b:]
    print('fixed', n)
for r in t['name'].names:
    if r.nameID in (1, 3, 4, 6, 16, 25): r.string = r.toUnicode().replace('Hubot Sans', 'Portfolio Sans').replace('HubotSans', 'PortfolioSans').replace('Hubot', 'Portfolio')
t.flavor = 'woff2'; t.save(sys.argv[2])
