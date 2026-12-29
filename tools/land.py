"""One bit per point of a Fibonacci sphere: land or water. From Natural Earth's coastlines (public domain), no borders."""
import json,base64,sys; import numpy as np; from PIL import Image, ImageDraw
t=json.load(open(sys.argv[1])); sx,sy=t['transform']['scale']; tx,ty=t['transform']['translate']; W,H=3600,1800
arcs=[]
for a in t['arcs']:
    p=np.cumsum(np.array(a),0)*[sx,sy]+[tx,ty]; arcs.append(p)
im=Image.new('L',(W,H),0); d=ImageDraw.Draw(im); xy=lambda p:[((x+180)/360*W,(90-y)/180*H) for x,y in p]
def ring(r): return np.concatenate([arcs[i] if i>=0 else arcs[~i][::-1] for i in r])
gs=t['objects']['land']; gs=gs.get('geometries',[gs])
for g in gs:
    for poly in (g['arcs'] if g['type']=='MultiPolygon' else [g['arcs']]):
        for k,r in enumerate(poly): d.polygon(xy(ring(r)),fill=0 if k else 255)
m=np.array(im)>0; N=int(sys.argv[3]); i=np.arange(N); y=1-2*(i+.5)/N; lon=(i*137.50776405003785)%360-180; lat=np.degrees(np.arcsin(y))
on=m[np.clip(((90-lat)/180*H).astype(int),0,H-1),np.clip(((lon+180)/360*W).astype(int),0,W-1)]
json.dump(dict(n=N,bits=base64.b64encode(np.packbits(on)).decode()),open(sys.argv[2],'w')); print(N,'points,',int(on.sum()),'on land'); im.resize((900,450)).save(sys.argv[2].replace('land.json','')+'../../.backup/land.png') if len(sys.argv)>4 else None
