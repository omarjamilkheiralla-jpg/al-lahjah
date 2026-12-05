import bpy, os, sys, math, time
from mathutils import Vector
M="/tmp/claude-0/-home-user-al-lahjah/dd95d727-11f3-5158-8646-936ffd9fd6ea/scratchpad/models_dl/"
files=sys.argv[sys.argv.index("--")+1:]
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene; sc.render.engine='CYCLES'; sc.cycles.device='CPU'; sc.cycles.samples=32; sc.cycles.use_denoising=True
sc.render.resolution_x=1280; sc.render.resolution_y=640
# sky
w=bpy.data.worlds.new("w"); sc.world=w; w.use_nodes=True; nt=w.node_tree
env=nt.nodes.new("ShaderNodeTexEnvironment"); env.image=bpy.data.images.load("/tmp/claude-0/-home-user-al-lahjah/dd95d727-11f3-5158-8646-936ffd9fd6ea/scratchpad/assets_t/sky.hdr")
nt.links.new(env.outputs[0], nt.nodes["Background"].inputs[0]); nt.nodes["Background"].inputs[1].default_value=1.0
bpy.ops.mesh.primitive_plane_add(size=200); g=bpy.context.object
gm=bpy.data.materials.new("g"); gm.use_nodes=True; gm.node_tree.nodes["Principled BSDF"].inputs[0].default_value=(0.25,0.35,0.15,1); g.data.materials.append(gm)
x=0; objs=[]
for f in files:
    before=set(bpy.data.objects)
    bpy.ops.wm.fbx_import(filepath=M+f) if hasattr(bpy.ops.wm,"fbx_import") else bpy.ops.import_scene.fbx(filepath=M+f)
    new=[o for o in bpy.data.objects if o not in before]
    meshes=[o for o in new if o.type=='MESH']
    if not meshes: print("no mesh",f); continue
    mn=Vector((1e9,)*3); mx=Vector((-1e9,)*3)
    for o in meshes:
        for c in o.bound_box:
            v=o.matrix_world@Vector(c); mn=Vector(map(min,mn,v)); mx=Vector(map(max,mx,v))
    size=mx-mn; root=[o for o in new if o.parent is None]
    s=4.0/max(size.x,size.y,size.z)
    for o in root: o.scale=(s,s,s); o.location.x+= x-(mn.x+mx.x)/2*s; o.location.y-=(mn.y+mx.y)/2*s; o.location.z-=mn.z*s
    x+=max(size.x,size.y)*s+1.2; print(f, [round(v,2) for v in size], "mats", [m.name for o in meshes for m in o.data.materials][:3])
bpy.ops.object.light_add(type='SUN', rotation=(math.radians(50),0,math.radians(35))); bpy.context.object.data.energy=3
cx=x/2; bpy.ops.object.camera_add(location=(cx,-x*0.9,x*0.35), rotation=(math.radians(76),0,0)); cam=bpy.context.object; cam.data.lens=35; sc.camera=cam
sc.render.filepath="/tmp/claude-0/-home-user-al-lahjah/dd95d727-11f3-5158-8646-936ffd9fd6ea/scratchpad/gal.png"
t=time.time(); bpy.ops.render.render(write_still=True); print("render",round(time.time()-t,1))
