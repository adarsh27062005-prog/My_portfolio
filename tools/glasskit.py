"""The site's glass: one material, one studio, one render setup. Used by letters.py and plates.py so they match trophy.py."""
import bpy, math
import numpy as np

def srgb(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return [x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c]
INK, RED, BLUE = srgb("#14123C"), srgb("#FF0051"), srgb("#008BFB")

def start():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    return bpy.context.scene

def glass(name, ior=1.5, tint=(.985, .99, 1), rough=0.0, density=0.0, body=(.10, .14, .62)):
    """Clear crystal. `density` fills it with colour, so thick parts go deep and thin edges stay bright."""
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; p = nt.nodes["Principled BSDF"]
    p.inputs["Base Color"].default_value = (*tint, 1); p.inputs["Roughness"].default_value = rough
    p.inputs["IOR"].default_value = ior; p.inputs["Transmission Weight"].default_value = 1
    if density:
        a = nt.nodes.new("ShaderNodeVolumeAbsorption"); a.inputs["Color"].default_value = (*body, 1); a.inputs["Density"].default_value = density
        nt.links.new(a.outputs[0], nt.nodes["Material Output"].inputs["Volume"])
    return m

def emit(name, c, s=1.0):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear()
    e = nt.nodes.new("ShaderNodeEmission"); o = nt.nodes.new("ShaderNodeOutputMaterial")
    e.inputs[0].default_value = (*c, 1); e.inputs[1].default_value = s; nt.links.new(e.outputs[0], o.inputs[0]); return m

def studio(sc, extra=None, base=1.6, top=((1, 1, 1), 1.5), floor=((1, .86, .93), .75)):
    """A painted room: ink everywhere, red to the left, blue to the right, white strip lights for the edges."""
    w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True; nt = w.node_tree
    EW, EH = 2048, 1024
    az = (np.arange(EW) + .5) / EW * 2 * np.pi - np.pi; el = (np.arange(EH) + .5) / EH * np.pi - np.pi / 2; AZ, EL = np.meshgrid(az, el)
    dx, dy, dz = np.cos(EL) * np.cos(AZ), np.cos(EL) * np.sin(AZ), np.sin(EL)
    def lobe(v, p): v = np.array(v, float); v /= np.linalg.norm(v); return np.clip(dx * v[0] + dy * v[1] + dz * v[2], 0, 1) ** p
    def ss(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
    def strip(c, wd, lo, hi):
        d = np.abs((AZ - math.radians(c) + np.pi) % (2 * np.pi) - np.pi)
        return (1 - ss(math.radians(wd) * .55, math.radians(wd), d)) * ss(math.radians(lo), math.radians(lo + 14), EL) * (1 - ss(math.radians(hi - 14), math.radians(hi), EL))
    R, B, I, W = np.array(RED), np.array(BLUE), np.array(INK), np.ones(3)
    E = np.zeros((EH, EW, 3)) + I * base
    add = lambda m, c, k: np.add(E, (m * k)[..., None] * c, out=E)
    add(lobe((-1, .55, .05), 5), R, 1.15); add(lobe((1, .55, .05), 5), B, 1.25)
    add(lobe((-.32, 1, -.30), 13), R, 1.25); add(lobe((.30, 1, .34), 13), B, 1.35)
    add(lobe((0, .2, 1), 9), np.array(top[0]), top[1]); add(lobe((0, .1, -1), 7), np.array(floor[0]), floor[1])
    add(strip(-131, 3.6, -30, 60), W, 1.7); add(strip(-50, 2.8, -45, 45), W, 1.4); add(strip(-97, 1.2, -60, 70), W, .7)
    add(strip(-160, 12, -40, 40), B, .7); add(strip(-20, 12, -40, 40), R, .7); add(strip(150, 9, -20, 50), R, 1.6); add(strip(28, 9, -20, 50), B, 1.6)
    if extra: extra(add, lobe, strip, R, B, W)
    img = bpy.data.images.new("env", EW, EH, float_buffer=True); img.colorspace_settings.name = "Non-Color"
    img.pixels.foreach_set(np.dstack([E, np.ones((EH, EW))]).astype(np.float32).ravel()); img.update()
    te = nt.nodes.new("ShaderNodeTexEnvironment"); te.image = img
    nt.links.new(te.outputs[0], nt.nodes["Background"].inputs[0]); nt.nodes["Background"].inputs[1].default_value = 1

def cycles(sc, w, h, spp, bounces=16):
    r = sc.render; r.engine = "CYCLES"; r.resolution_x, r.resolution_y, r.resolution_percentage = w, h, 100
    r.image_settings.file_format = "PNG"; r.image_settings.color_mode = "RGBA"; r.film_transparent = True
    sc.view_settings.view_transform = "Standard"; sc.view_settings.look = "None"
    c = sc.cycles; c.samples = spp; c.use_adaptive_sampling = True; c.adaptive_threshold = .02; c.use_denoising = True
    c.max_bounces = c.transmission_bounces = bounces; c.glossy_bounces = 8; c.caustics_reflective = c.caustics_refractive = False; c.sample_clamp_indirect = 6
    pr = bpy.context.preferences.addons["cycles"].preferences
    for t in ("OPTIX", "CUDA"):
        try: pr.compute_device_type = t; pr.get_devices(); break
        except Exception as e: print("no", t, e)
    for d in pr.devices: d.use = d.type == pr.compute_device_type
    c.device = "GPU"; c.denoiser = "OPTIX" if pr.compute_device_type == "OPTIX" else "OPENIMAGEDENOISE"

def shoot(sc, path):
    sc.render.filepath = path; bpy.ops.render.render(write_still=True)
