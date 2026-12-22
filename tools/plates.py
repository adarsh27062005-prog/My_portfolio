"""One slab of the glass stack: the page's cut-corner shape, bevelled, seen from above without perspective, so slabs can be stacked and moved with plain 2D transforms.
blender -b -P plates.py -- <outdir> <width px> <samples> <names, comma separated>
Also writes plate.json: where the top face lies in the picture, for the logos that sit on it."""
import bpy, bmesh, sys, math, os, json
import numpy as np
from mathutils import Matrix, Vector
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import glasskit as k
out, PX, SPP, names = sys.argv[sys.argv.index("--") + 1:][:4]; PX, SPP = int(PX), int(SPP)
W, D, CUT, TH, RIM, TURN, TILT = 3.0, 2.0, .36, .17, .13, math.radians(16), math.radians(44)
E = lambda n, d: float(os.environ.get(n, d))

def outline(i):
    """The facet shape pulled in by i on every side (cuts keep their angle)."""
    a, b = W / 2 - i, D / 2 - i; c = CUT - i * (2 - math.sqrt(2)); return [(-a, b), (a - c, b), (a, b - c), (a, -b), (-a + c, -b), (-a, -b + c)]

def slab(mat):
    rings = [(RIM * .55, 0), (0, TH * .30), (0, TH * .52), (RIM, TH)]; v = [(x, y, z) for i, z in rings for x, y in outline(i)]; n = 6
    f = [tuple(range(n))[::-1], tuple(range(3 * n, 4 * n))] + [(r * n + i, r * n + (i + 1) % n, (r + 1) * n + (i + 1) % n, (r + 1) * n + i) for r in range(3) for i in range(n)]
    me = bpy.data.meshes.new("slab"); me.from_pydata(v, [], f); bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new("slab", me); bpy.context.scene.collection.objects.link(o); me.materials.append(mat); b = o.modifiers.new("b", "BEVEL"); b.width = .009; b.segments = 3; b.limit_method = "ANGLE"; b.angle_limit = .3; o.rotation_euler[2] = TURN; return o

def panel(name, img, size, mat, turn):
    """A glowing sheet the camera never sees directly, only through or on the glass."""
    h, w = img.shape[:2]; im = bpy.data.images.new(name, w, h, float_buffer=True); im.colorspace_settings.name = "Non-Color"; im.pixels.foreach_set(np.dstack([img, np.ones((h, w))]).astype(np.float32).ravel()); im.update()
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); t = nt.nodes.new("ShaderNodeTexImage"); t.image = im; t.extension = "EXTEND"; e = nt.nodes.new("ShaderNodeEmission"); q = nt.nodes.new("ShaderNodeOutputMaterial"); nt.links.new(t.outputs[0], e.inputs[0]); nt.links.new(e.outputs[0], q.inputs[0])
    bpy.ops.mesh.primitive_plane_add(size=1); o = bpy.context.object; o.scale = (*size, 1); o.matrix_world = mat @ Matrix.Diagonal((*size, 1, 1)); o.data.materials.append(m); o.visible_camera = o.visible_shadow = False; return o

def glow(reds, blues, seed):
    """The light inside one slab: dark in the middle where the logos sit, colour towards the corners, a few slanted rays."""
    H, WW = 400, 600; v, u = np.mgrid[0:H, 0:WW]; u = u / WW * 2 - 1; v = v / H * 2 - 1; c = np.zeros((H, WW, 3)) + np.array(k.INK) * E("BODY", 1.5)
    for (x, y, r, a), col in [(q, k.RED) for q in reds] + [(q, k.BLUE) for q in blues]: c += (a * np.exp(-(((u - x) * 1.35) ** 2 + (v - y) ** 2) / (2 * r * r)))[..., None] * np.array(col)
    rng = np.random.default_rng(seed); w = u * 1.5 - v * .42
    for _ in range(7):
        x, d, a = rng.uniform(-1.5, 1.5), rng.uniform(.012, .10), rng.uniform(.03, .11); band = 1 / (1 + np.exp(-(w - x) / .012)) * (1 - 1 / (1 + np.exp(-(w - x - d) / .012))); c += (band * a * E("RAY", 1))[..., None] * np.array([.55, .7, 1.])
    return c

# Each slab holds its own light, so no two in the stack look copied. (x, y, radius, strength), x right, y back.
LOOK = dict(
    a=([(1.02, -.95, .42, 1.3), (-.2, 1.25, .3, .5)], [(-1.05, .95, .5, 1.5), (.6, -1.3, .3, .5)]),
    b=([(-1.05, -.9, .42, 1.2)], [(1.0, .9, .55, 1.7), (-.4, 1.2, .3, .8)]),
    c=([(1.05, .85, .46, 1.35), (-1.1, .2, .26, .7)], [(-.9, -1.0, .5, 1.5)]),
    d=([(-1.05, .95, .45, 1.2)], [(1.02, -.9, .52, 1.6), (.1, 1.3, .3, .7)]),
    e=([(1.0, -.9, .5, 1.5), (.9, .95, .3, .7)], [(-1.05, -.2, .5, 1.4)]),
    f=([(-.95, -1.0, .45, 1.25), (.2, 1.25, .3, .6)], [(1.05, .3, .5, 1.6)]))
for j, name in enumerate(names.split(",")):
    sc = k.start(); k.studio(sc, top=((.55, .68, 1), .8), floor=((.16, .14, .55), .5)); spin = Matrix.Rotation(TURN, 4, "Z")
    slab(k.glass("slab", 1.45, rough=E("ROUGH", .05), density=E("DENSITY", .35), body=(.35, .35, .9)))
    panel("glow", glow(*LOOK[name], ord(name)) * E("GLOW", 1.1), (W * 1.12, D * 1.16), spin @ Matrix.Translation((0, 0, -.10)), 0)
    # a slanted window, mirrored on the polished top
    g = np.zeros((64, 256, 3)); x = np.linspace(-1, 1, 256); g += (np.exp(-((x + .1) / .16) ** 4) + .55 * np.exp(-((x - .42) / .05) ** 4))[None, :, None] * np.array([.8, .9, 1.]) * E("GLINT", 5)
    away = Vector((0, math.cos(TILT), math.sin(TILT))); panel("glint", g, (3.4, 9), Matrix.Translation(away * 3 + Vector((.35 * math.sin(ord(name)), 0, 0))) @ (away * -1).to_track_quat("Z", "Y").to_matrix().to_4x4() @ Matrix.Rotation(math.radians(24), 4, "Z"), 0)
    ux, uy = math.cos(TURN), math.sin(TURN) * math.sin(TILT); vx, vy = -math.sin(TURN), math.cos(TURN) * math.sin(TILT)
    span = W * abs(ux) + D * abs(vx); high = W * abs(uy) + D * abs(vy) + TH * math.cos(TILT); fw, fh = span * 1.03, high * 1.05; PY = round(PX * fh / fw / 2) * 2
    k.cycles(sc, PX, PY, SPP, 14); cam = bpy.data.cameras.new("c"); co = bpy.data.objects.new("c", cam); sc.collection.objects.link(co); sc.camera = co
    cam.type = "ORTHO"; cam.sensor_fit = "HORIZONTAL"; cam.ortho_scale = fw; mid = Vector((0, 0, TH / 2)); co.location = mid + Vector((0, -math.cos(TILT), math.sin(TILT))) * 9; co.rotation_euler = (mid - co.location).to_track_quat("-Z", "Y").to_euler()
    k.shoot(sc, f"{out}/{name}.png")
s = PX / fw; cx, cy = PX / 2, PY / 2 - TH / 2 * math.cos(TILT) * s
# u runs along the long side to the right, v towards the reader; both in picture widths per unit
json.dump(dict(w=PX, h=PY, slab=[W, D], rim=RIM, lift=round(TH * math.cos(TILT) * s / PX, 5), unit=round(math.cos(TILT) * s / PX, 5), o=[round(cx / PX, 5), round(cy / PX, 5)], u=[round(ux * s / PX, 5), round(-uy * s / PX, 5)], v=[round(-vx * s / PX, 5), round(vy * s / PX, 5)]), open(f"{out}/plate.json", "w")); print("DONE", PX, PY)
