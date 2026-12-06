import bpy, math, os, random
L="/home/user/al-lahjah/video/blender/library/"
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene; sc.render.engine='CYCLES'; sc.cycles.device='CPU'; sc.cycles.samples=32; sc.cycles.use_denoising=True
sc.render.resolution_x=960; sc.render.resolution_y=540
w=bpy.data.worlds.new("w"); sc.world=w; w.use_nodes=True; nt=w.node_tree
env=nt.nodes.new("ShaderNodeTexEnvironment"); env.image=bpy.data.images.load(L+"hdri/spruit_sunrise_2k.hdr")
mp=nt.nodes.new("ShaderNodeMapping"); mp.inputs[2].default_value[2]=math.radians(200); tc=nt.nodes.new("ShaderNodeTexCoord")
nt.links.new(tc.outputs[0],mp.inputs[0]); nt.links.new(mp.outputs[0],env.inputs[0]); nt.links.new(env.outputs[0], nt.nodes["Background"].inputs[0])
def mat(name):
    m=bpy.data.materials.new(name); m.use_nodes=True; n=m.node_tree.nodes; b=n["Principled BSDF"]
    for k,sock,cs in (("diff","Base Color","sRGB"),("rough","Roughness","Non-Color")):
        p=L+f"textures/{name}_{k}_1k.jpg"
        if os.path.exists(p):
            t=n.new("ShaderNodeTexImage"); t.image=bpy.data.images.load(p); t.image.colorspace_settings.name=cs
            mapn=n.new("ShaderNodeMapping"); mapn.inputs[3].default_value=(8,8,8); tcn=n.new("ShaderNodeTexCoord")
            m.node_tree.links.new(tcn.outputs[2],mapn.inputs[0]); m.node_tree.links.new(mapn.outputs[0],t.inputs[0]); m.node_tree.links.new(t.outputs[0],b.inputs[sock])
    p=L+f"textures/{name}_nor_1k.jpg"
    if os.path.exists(p):
        t=n.new("ShaderNodeTexImage"); t.image=bpy.data.images.load(p); t.image.colorspace_settings.name="Non-Color"; nm=n.new("ShaderNodeNormalMap")
        mapn=n.new("ShaderNodeMapping"); mapn.inputs[3].default_value=(8,8,8); tcn=n.new("ShaderNodeTexCoord")
        m.node_tree.links.new(tcn.outputs[2],mapn.inputs[0]); m.node_tree.links.new(mapn.outputs[0],t.inputs[0]); m.node_tree.links.new(t.outputs[0],nm.inputs[1]); m.node_tree.links.new(nm.outputs[0],b.inputs["Normal"])
    return m
bpy.ops.mesh.primitive_plane_add(size=80); 
import glob
grounds=[os.path.basename(p).split("_diff_")[0] for p in glob.glob(L+"textures/*_diff_1k.jpg")]
gname=[g for g in grounds if "grass" in g or "ground" in g][0]; print("ground",gname)
bpy.context.object.data.materials.append(mat(gname))
CACHE={}
def imp(n,loc,rot=0,s=1):
    if n not in CACHE:
        before=set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=L+f"models/{n}/{n}.gltf"); new=[o for o in bpy.data.objects if o not in before]
        root=[o for o in new if o.parent is None][0]; CACHE[n]=(root,[o for o in new]); root.location=loc; root.rotation_euler[2]=rot; root.scale=(s,s,s); return
    root,objs=CACHE[n]; mp={}
    for o in objs:
        c=o.copy(); bpy.context.collection.objects.link(c); mp[o]=c
    for o,c in mp.items():
        c.parent=mp.get(o.parent) if o.parent in mp else None
    r=mp[root]; r.location=loc; r.rotation_euler[2]=rot; r.scale=(s,s,s)
random.seed(4)
for i in range(7): imp("fir_sapling_medium",(random.uniform(-14,14),random.uniform(8,26),0),random.random()*6,random.uniform(0.8,1.3))
imp("boulder_01",(-2.5,3,0),0.5,1.2); imp("boulder_01",(3,5,0),2,0.8); imp("Lantern_01",(0.8,0.5,0),0,1.3); imp("modular_street_seating",(-1.2,1.5,0),0.2,1); imp("WoodenChair_01",(1.8,1.2,0),2.5,1)
for i in range(18): imp("grass_medium_01",(random.uniform(-6,6),random.uniform(-2,10),0),random.random()*6,random.uniform(0.7,1.3))
bpy.ops.object.light_add(type='SUN', rotation=(math.radians(78),0,math.radians(200))); bpy.context.object.data.energy=2.5
bpy.ops.object.camera_add(location=(0.5,-5.5,1.1), rotation=(math.radians(88),0,math.radians(3))); cam=bpy.context.object; sc.camera=cam; cam.data.lens=35
cam.data.dof.use_dof=True; cam.data.dof.focus_distance=6.5; cam.data.dof.aperture_fstop=2.2
sc.render.filepath="/tmp/claude-0/-home-user-al-lahjah/dd95d727-11f3-5158-8646-936ffd9fd6ea/scratchpad/pr.png"
import time; t=time.time(); bpy.ops.render.render(write_still=True); print("render",round(time.time()-t,1))
