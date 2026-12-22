"""Rebuild the NitroStack 2nd Runner-Up trophy from the photo and render a turntable.
blender -b -P trophy.py -- <outdir> <font.ttf> <w> <h> <samples> <frames> <start> <end>
Frames are real cut-outs (alpha is the trophy's silhouette), cropped to the area the turning trophy sweeps."""
import bpy, sys, math, bmesh
from mathutils import Vector
out,font,W,H,SPP,N,A,B=[a if i<2 else int(a) for i,a in enumerate(sys.argv[sys.argv.index("--")+1:])]
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene
def srgb(h): 
    c=[int(h[i:i+2],16)/255 for i in (1,3,5)]; return [x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4 for x in c]
INK,RED,BLUE=srgb("#14123C"),srgb("#FF0051"),srgb("#008BFB")
root=bpy.data.objects.new("root",None); sc.collection.objects.link(root)
def mesh(name,verts,faces,mat,bev=0,parent=True,smooth=False):
    me=bpy.data.meshes.new(name); me.from_pydata(verts,[],faces); me.validate(); bm=bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(me); bm.free()
    o=bpy.data.objects.new(name,me); sc.collection.objects.link(o); me.materials.append(mat)
    if bev: m=o.modifiers.new("b","BEVEL"); m.width=bev; m.segments=2; m.limit_method="ANGLE"; m.angle_limit=.5
    if parent: o.parent=root
    return o
def glass(name,ior,tint=(1,1,1)):
    m=bpy.data.materials.new(name); m.use_nodes=True; p=m.node_tree.nodes["Principled BSDF"]
    p.inputs["Base Color"].default_value=(*tint,1); p.inputs["Roughness"].default_value=.0; p.inputs["IOR"].default_value=ior; p.inputs["Transmission Weight"].default_value=1; return m
def emit(name,c,s):
    m=bpy.data.materials.new(name); m.use_nodes=True; nt=m.node_tree; nt.nodes.clear(); e=nt.nodes.new("ShaderNodeEmission"); o=nt.nodes.new("ShaderNodeOutputMaterial"); e.inputs[0].default_value=(*c,1); e.inputs[1].default_value=s; nt.links.new(e.outputs[0],o.inputs[0]); return m
G=glass("crystal",1.5,(.985,.99,1)); D=glass("diamond",1.9)
def frustum(z0,w0,d0,z1,w1,d1):
    v=[(-w0,-d0,z0),(w0,-d0,z0),(w0,d0,z0),(-w0,d0,z0),(-w1,-d1,z1),(w1,-d1,z1),(w1,d1,z1),(-w1,d1,z1)]
    return v,[(0,1,2,3),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]
# column (wider at the top, as in the photo), stepped base
mesh("column",*frustum(0,.40,.17,2.5,.50,.21),G,.012)
mesh("base1",*frustum(-.52,.62,.44,-.004,.47,.29),G,.014)
mesh("base2",*frustum(-1.02,.80,.60,-.524,.64,.46),G,.016)
# faceted ball
bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2,radius=.19,location=(0,0,2.5+.175)); ball=bpy.context.object; ball.data.materials.append(G); ball.parent=root
# brilliant cut
n=16; z=2.5+.30; vs=[]; fs=[]
def ring(r,zz,off=0,k=n): 
    i=len(vs); vs.extend([(r*math.cos((a+off)*2*math.pi/k),r*math.sin((a+off)*2*math.pi/k),zz) for a in range(k)]); return i
cul=len(vs); vs.append((0,0,z)); r1=ring(.33,z+.26); r2=ring(.615,z+.50,.5); g2=ring(.615,z+.545,.5); c1=ring(.50,z+.645); t=ring(.36,z+.70,.5)
for i in range(n):
    j=(i+1)%n
    fs+= [(cul,r1+i,r1+j),(r1+i,r2+i,r1+j),(r1+j,r2+i,r2+j),(r2+i,r2+j,g2+j,g2+i),(g2+i,c1+j,c1+i) if 0 else (g2+i,g2+j,c1+j),(g2+i,c1+j,c1+i),(c1+i,c1+j,t+i),(c1+j,t+j,t+i)]
fs.append(tuple(t+i for i in range(n))); mesh("diamond",vs,fs,D)
# etching: blue fill, bright rim, just inside the front face
F=bpy.data.fonts.load(font); edge=emit("edge",(.93,.96,1),1.0); fill=emit("fill",srgb("#1E8CFF"),1.0); ln=emit("line",(.93,.96,1),1.0)
def y_at(zz): return -(.17+.04*zz/2.5)-.0035
def text(s,zz,size,mat,dy=0,off=0,sp=1):
    c=bpy.data.curves.new(s,"FONT"); c.body=s; c.font=F; c.size=size; c.align_x="CENTER"; c.align_y="CENTER"; c.offset=off; c.extrude=.0006; c.space_character=sp
    o=bpy.data.objects.new(s,c); sc.collection.objects.link(o); c.materials.append(mat); o.location=(0,y_at(zz)-dy,zz); o.rotation_euler=(math.radians(90)-math.atan(.04/2.5)*-1,0,0); o.parent=root
for s,zz,size,sp in [("NitroStack",2.33,.128,1),("NitroStack",1.92,.135,1),("Hackathon",1.785,.135,1),("2026",1.65,.135,1),("SECOND",1.40,.125,1.12),("RUNNER-UP",1.265,.125,1.1)]:
    text(s,zz,size,edge,0,.0026,sp); text(s,zz,size,fill,.0022,-.0026,sp)
mesh("rule",[(-.21,y_at(2.17),2.165),(.21,y_at(2.17),2.165),(.21,y_at(2.17),2.177),(-.21,y_at(2.17),2.177)],[(0,1,2,3)],ln)
# environment: camera sees flat ink (so frames sit seamlessly on the page); glass sees a painted studio
import numpy as np
w=bpy.data.worlds.new("w"); sc.world=w; w.use_nodes=True; nt=w.node_tree; bgc=nt.nodes["Background"]; bgc.inputs[0].default_value=(*INK,1); bgc.inputs[1].default_value=1
EW,EH=2048,1024; az=(np.arange(EW)+.5)/EW*2*np.pi-np.pi; el=(np.arange(EH)+.5)/EH*np.pi-np.pi/2; AZ,EL=np.meshgrid(az,el)
dx,dy,dz=np.cos(EL)*np.cos(AZ)*-1*-1,np.cos(EL)*np.sin(AZ)*-1*-1,np.sin(EL)   # u=.5 looks down +X in blender equirect
def lobe(v,p): v=np.array(v,float); v/=np.linalg.norm(v); return np.clip(dx*v[0]+dy*v[1]+dz*v[2],0,1)**p
def ss(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def strip(c,wd,lo,hi): d=np.abs((AZ-math.radians(c)+np.pi)%(2*np.pi)-np.pi); return (1-ss(math.radians(wd)*.55,math.radians(wd),d))*ss(math.radians(lo),math.radians(lo+14),EL)*(1-ss(math.radians(hi-14),math.radians(hi),EL))
R,Bl,I=np.array(RED),np.array(BLUE),np.array(INK); wh=np.array([1,1,1.])
E=np.zeros((EH,EW,3))+I*1.6
add=lambda m,c,k: np.add(E,(m*k)[...,None]*c,out=E)
add(lobe((-1,.55,.05),5),R,1.15); add(lobe((1,.55,.05),5),Bl,1.25)            # behind left / right: what the column refracts
add(lobe((-.32,1,-.30),13),R,1.25); add(lobe((.30,1,.34),13),Bl,1.35)            # directly behind, split diagonally
add(lobe((0,.2,1),9),wh,1.5); add(lobe((0,.1,-1),7),np.array([1,.86,.93]),.75) # top light, base glow
add(strip(-131,3.6,-30,60),wh,1.7); add(strip(-50,2.8,-45,45),wh,1.4); add(strip(-97,1.2,-60,70),wh,.7); add(strip(-160,12,-40,40),Bl,.7); add(strip(-20,12,-40,40),R,.7)  # front strip boxes for crisp edges
add(strip(150,9,-20,50),R,1.6); add(strip(28,9,-20,50),Bl,1.6)
img=bpy.data.images.new("env",EW,EH,float_buffer=True); img.colorspace_settings.name="Non-Color"; img.pixels.foreach_set(np.dstack([E,np.ones((EH,EW))]).astype(np.float32).ravel()); img.update()
te=nt.nodes.new("ShaderNodeTexEnvironment"); te.image=img; b2=nt.nodes.new("ShaderNodeBackground"); mx=nt.nodes.new("ShaderNodeMixShader"); lp=nt.nodes.new("ShaderNodeLightPath")
nt.links.new(te.outputs[0],b2.inputs[0]); nt.links.new(lp.outputs["Is Camera Ray"],mx.inputs[0]); nt.links.new(b2.outputs[0],mx.inputs[1]); nt.links.new(bgc.outputs[0],mx.inputs[2]); nt.links.new(mx.outputs[0],nt.nodes["World Output"].inputs[0])
cam=bpy.data.cameras.new("c"); co=bpy.data.objects.new("c",cam); sc.collection.objects.link(co); sc.camera=co; cam.lens=62; co.location=(0,-8.6,.55); co.rotation_euler=(Vector((0,0,1.17))-co.location).to_track_quat("-Z","Y").to_euler()
r=sc.render; r.engine="CYCLES"; r.resolution_x,r.resolution_y=W,H; r.resolution_percentage=100; r.image_settings.file_format="PNG"; r.image_settings.color_mode="RGBA"; r.film_transparent=True
r.use_border=r.use_crop_to_border=True; r.border_min_x,r.border_max_x,r.border_min_y,r.border_max_y=185/880,695/880,1-1223/1232,1-16/1232
sc.view_settings.view_transform="Standard"; sc.view_settings.look="None"
cy=sc.cycles; cy.samples=SPP; cy.use_adaptive_sampling=True; cy.adaptive_threshold=.02; cy.use_denoising=True; cy.max_bounces=16; cy.transmission_bounces=16; cy.glossy_bounces=8; cy.caustics_reflective=False; cy.caustics_refractive=False; cy.sample_clamp_indirect=6
pr=bpy.context.preferences.addons["cycles"].preferences
for t in ("OPTIX","CUDA"):
    try: pr.compute_device_type=t; pr.get_devices(); break
    except Exception as e: print("no",t,e)
for d in pr.devices: d.use=d.type==pr.compute_device_type; print(d.name,d.type,d.use)
cy.device="GPU"; cy.denoiser="OPTIX" if pr.compute_device_type=="OPTIX" else "OPENIMAGEDENOISE"
for f in range(A,B):
    root.rotation_euler[2]=2*math.pi*f/N; r.filepath=f"{out}/f{f:03d}.png"; bpy.ops.render.render(write_still=True)
