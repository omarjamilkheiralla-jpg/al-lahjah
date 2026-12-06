"""Characters for "Seeing Dad": cute realistic moles (father, baby) and an old owl, built procedurally in Blender 5 with real hair-particle fur.
Each make_* returns a dict of named parts so shots can pose them (keyframes on pivots, lids, brows)."""
import bpy, math
from mathutils import Vector
LIB = "/home/user/al-lahjah/video/blender/library/"

def update(): bpy.context.view_layer.update()
def parent(child, par, keep=True):
    """Parent so that `child` was authored in the character's REST space (root at identity): its world placement then follows root/pivot transforms."""
    update(); top = par
    while top.parent is not None: top = top.parent
    rest = top.matrix_world.inverted() @ par.matrix_world
    child.parent = par
    if keep: child.matrix_parent_inverse = rest.inverted()

def tex_mat(name, tname, scale=(1, 1, 1), tint=None, rough=None, normal=0.8):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; nd = nt.nodes; b = nd["Principled BSDF"]
    def img(suffix, cs):
        t = nd.new("ShaderNodeTexImage"); t.image = bpy.data.images.load(f"{LIB}textures/{tname}_{suffix}_1k.jpg"); t.image.colorspace_settings.name = cs; t.projection = "BOX"; t.projection_blend = 0.25
        mp = nd.new("ShaderNodeMapping"); mp.inputs[3].default_value = scale; tc = nd.new("ShaderNodeTexCoord"); nt.links.new(tc.outputs["Object"], mp.inputs[0]); nt.links.new(mp.outputs[0], t.inputs[0]); return t
    import os
    if not os.path.exists(f"{LIB}textures/{tname}_diff_1k.jpg"):
        b.inputs["Base Color"].default_value = (*(tint or (0.5, 0.5, 0.5)), 1); b.inputs["Roughness"].default_value = rough if rough is not None else 0.8; return m
    d = img("diff", "sRGB")
    if tint:
        mx = nd.new("ShaderNodeMix"); mx.data_type = "RGBA"; mx.blend_type = "MULTIPLY"; mx.inputs[0].default_value = 1; mx.inputs[7].default_value = (*tint, 1)
        nt.links.new(d.outputs[0], mx.inputs[6]); nt.links.new(mx.outputs[2], b.inputs["Base Color"])
    else: nt.links.new(d.outputs[0], b.inputs["Base Color"])
    try:
        n = img("nor", "Non-Color"); nm = nd.new("ShaderNodeNormalMap"); nm.inputs[0].default_value = normal; nt.links.new(n.outputs[0], nm.inputs[1]); nt.links.new(nm.outputs[0], b.inputs["Normal"])
        r = img("rough", "Non-Color"); nt.links.new(r.outputs[0], b.inputs["Roughness"])
    except Exception: pass
    if rough is not None and not b.inputs["Roughness"].is_linked: b.inputs["Roughness"].default_value = rough
    return m

def mat(name, color, rough=0.5, sss=0.0, metal=0.0, emit=None, emit_strength=0.0, alpha=1.0, transmission=0.0, ior=1.45):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*color, 1); b.inputs["Roughness"].default_value = rough; b.inputs["Metallic"].default_value = metal
    if sss and "Subsurface Weight" in b.inputs: b.inputs["Subsurface Weight"].default_value = sss; b.inputs["Subsurface Radius"].default_value = (0.8, 0.3, 0.2)
    if emit: b.inputs["Emission Color"].default_value = (*emit, 1); b.inputs["Emission Strength"].default_value = emit_strength
    if transmission: b.inputs["Transmission Weight"].default_value = transmission; b.inputs["IOR"].default_value = ior
    return m

def fur_mat(name, color, rough=0.35, rand=0.12):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial"); h = nt.nodes.new("ShaderNodeBsdfHairPrincipled"); h.parametrization = "COLOR"
    h.inputs["Color"].default_value = (*color, 1); h.inputs["Roughness"].default_value = rough; h.inputs["Radial Roughness"].default_value = 0.4; [setattr(i, "default_value", rand) for i in h.inputs if i.name == "Random Color" and hasattr(i, "default_value")]
    nt.links.new(h.outputs[0], out.inputs[0]); return m

def sphere(name, r, loc, scale=(1, 1, 1), m=None, seg=48):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, location=loc, segments=seg, ring_count=seg // 2); o = bpy.context.object; o.name = name; o.scale = scale; bpy.ops.object.shade_smooth()
    if m: o.data.materials.append(m)
    return o
def cone(name, r0, r1, depth, loc, rot, m, v=16):
    bpy.ops.mesh.primitive_cone_add(radius1=r0, radius2=r1, depth=depth, location=loc, rotation=rot, vertices=v); o = bpy.context.object; o.name = name; bpy.ops.object.shade_smooth(); o.data.materials.append(m); return o
def torus(name, R, r, loc, rot, m, scale=(1, 1, 1), seg=48, rseg=12):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, location=loc, rotation=rot, major_segments=seg, minor_segments=rseg); o = bpy.context.object; o.name = name; o.scale = scale; bpy.ops.object.shade_smooth(); o.data.materials.append(m); return o
def empty(name, loc=(0, 0, 0)):
    o = bpy.data.objects.new(name, None); bpy.context.collection.objects.link(o); o.location = loc; return o

def add_fur(obj, material, count, length, children=14, rough=0.03):
    mod = obj.modifiers.new("fur", "PARTICLE_SYSTEM"); st = mod.particle_system.settings
    st.type = "HAIR"; st.count = count; st.hair_length = length; st.hair_step = 4; st.child_type = "INTERPOLATED"; st.child_percent = 1; st.rendered_child_count = children
    st.child_length = 0.9; st.child_radius = 0.06; st.clump_factor = 0.4; st.roughness_1 = rough; st.roughness_endpoint = 0.015; st.root_radius = 0.7; st.tip_radius = 0.0
    obj.data.materials.append(material); st.material = len(obj.data.materials)

def _bmesh_shell(name, r, loc, scale, keep, m, thickness=0.03):
    import bmesh
    sp = sphere(name, r, loc, scale, m, 48); me = sp.data; bm = bmesh.new(); bm.from_mesh(me)
    kill = [f for f in bm.faces if not keep(sp.matrix_world @ f.calc_center_median())]
    bmesh.ops.delete(bm, geom=kill, context="FACES"); bm.to_mesh(me); bm.free()
    sd = sp.modifiers.new("s", "SOLIDIFY"); sd.thickness = thickness; sd.offset = 1; return sp

def skin_mat(name, color=(0.88, 0.55, 0.56), wrinkle=0.35):
    """pink moist skin with fine wrinkles (noise bump) and subsurface"""
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; nd = nt.nodes; b = nd["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*color, 1); b.inputs["Roughness"].default_value = 0.38
    if "Subsurface Weight" in b.inputs: b.inputs["Subsurface Weight"].default_value = 0.35; b.inputs["Subsurface Radius"].default_value = (1.0, 0.35, 0.25)
    tc = nd.new("ShaderNodeTexCoord"); no = nd.new("ShaderNodeTexNoise"); no.inputs["Scale"].default_value = 70; no.inputs["Detail"].default_value = 8; no.inputs["Roughness"].default_value = 0.7
    nt.links.new(tc.outputs["Object"], no.inputs["Vector"]); bp = nd.new("ShaderNodeBump"); bp.inputs["Strength"].default_value = wrinkle; bp.inputs["Distance"].default_value = 0.05
    nt.links.new(no.outputs["Fac"], bp.inputs["Height"]); nt.links.new(bp.outputs[0], b.inputs["Normal"])
    # darker creases
    cr = nd.new("ShaderNodeValToRGB"); cr.color_ramp.elements[0].color = (0.62, 0.32, 0.36, 1); cr.color_ramp.elements[1].color = (*color, 1); cr.color_ramp.elements[0].position = 0.35; cr.color_ramp.elements[1].position = 0.6
    nt.links.new(no.outputs["Fac"], cr.inputs[0]); nt.links.new(cr.outputs[0], b.inputs["Base Color"]); return m

def _whisker(name, base, direction, length, m, parent_obj):
    d = Vector(direction).normalized(); mid = Vector(base) + d * length / 2
    bpy.ops.mesh.primitive_cylinder_add(radius=0.006, depth=length, location=mid, vertices=6); o = bpy.context.object; o.name = name
    o.rotation_euler = d.to_track_quat("Z", "Y").to_euler(); o.data.materials.append(m); parent(o, parent_obj); return o

def make_mole(name, loc=(0, 0, 0), size=1.0, yaw=0.0, kind="dad", fur=(0.085, 0.085, 0.10), head_scale=1.0, fur_density=1.0):
    """kind: 'dad' (vest) or 'son'. Mole faces -Y, rest height about 2.1. Real mole anatomy: tapered pink snout with nostrils and whiskers, broad spade paws with five fingers and short blunt claws."""
    P = {}; root = empty(name, (0, 0, 0)); P["root"] = root
    fm = fur_mat(name + "_fur", fur); skin = skin_mat(name + "_skin"); under = mat(name + "_under", fur, 0.85)
    eye_m = mat(name + "_eye", (0.005, 0.005, 0.007), 0.04); claw_m = mat(name + "_claw", (0.86, 0.8, 0.7), 0.35, sss=0.2); whisk = mat(name + "_whisker", (0.9, 0.85, 0.8), 0.4)
    body = sphere(name + "_body", 1.0, (0, 0.15, 1.05), (0.95, 1.0, 1.05), under, 56); add_fur(body, fm, int(5000 * fur_density), 0.07); parent(body, root); P["body"] = body
    hp = empty(name + "_headpivot", (0, -0.35, 1.35)); parent(hp, root); P["head"] = hp; hp.scale = (head_scale,) * 3
    head = sphere(name + "_head", 0.78, (0, -0.55, 1.62), (1.0, 0.95, 0.92), under, 56); add_fur(head, fm, int(4500 * fur_density), 0.065); parent(head, hp)
    # snout: soft tapered cone from the face to a rounded moist pink tip with two nostrils
    sn = sphere(name + "_snout", 0.34, (0, -1.16, 1.5), (0.78, 1.45, 0.72), skin, 40); sn.rotation_euler = (math.radians(-6), 0, 0); parent(sn, hp)
    tip = sphere(name + "_nosetip", 0.17, (0, -1.74, 1.5), (1.0, 0.85, 0.8), skin, 32); parent(tip, hp); P["nose"] = tip
    for s in (-1, 1):
        n = sphere(f"{name}_nostril{s}", 0.034, (s * 0.07, -1.89, 1.52), (1, 0.5, 0.8), mat(name + "_nostril", (0.2, 0.06, 0.08), 0.3), 12); parent(n, hp)
        for k in range(4):
            a = math.radians(-18 + k * 12); _whisker(f"{name}_wh{s}{k}", (s * 0.18, -1.55, 1.5 - 0.02 * k), (s * math.cos(a) * 0.9, -0.55 + 0.15 * k, math.sin(a) * 0.35 - 0.05 * k), 0.55 - 0.04 * k, whisk, hp)
    for s, side in ((-1, "L"), (1, "R")):
        ep = empty(f"{name}_eyepivot{side}", (s * 0.37, -1.12, 1.8)); parent(ep, hp)
        e = sphere(f"{name}_eye{side}", 0.125, (s * 0.37, -1.12, 1.8), (1, 0.85, 1), eye_m, 32); parent(e, ep); P["eye" + side] = ep
        lid = sphere(f"{name}_lid{side}", 0.142, (s * 0.37, -1.11, 1.83), (1, 0.8, 0.5), under, 24); parent(lid, ep); P["lid" + side] = lid; lid.scale = (1, 0.8, 0.0001)
        br = sphere(f"{name}_brow{side}", 0.12, (s * 0.37, -1.1, 2.0), (1.1, 0.4, 0.3), mat(name + "_brow", tuple(c * 0.8 for c in fur), 0.9), 16); parent(br, hp); P["brow" + side] = br
        sh = empty(f"{name}_shoulder{side}", (s * 0.8, -0.4, 1.2)); parent(sh, root); P["shoulder" + side] = sh
        # broad spade paw: wide flat palm turned outward, five fingers fanned along the lower edge, short blunt claws
        px = s * 1.0
        palm = sphere(f"{name}_palm{side}", 0.34, (px, -0.62, 0.86), (1.0, 0.5, 1.0), skin, 40); palm.rotation_euler = (0, math.radians(s * -18), math.radians(s * 28)); parent(palm, sh)
        arm = sphere(f"{name}_arm{side}", 0.3, (s * 0.88, -0.45, 1.12), (0.85, 0.75, 1.1), skin, 28); parent(arm, sh)
        for k in range(5):
            f = (k - 2); ang = math.radians(f * 20 * s); fx = px + math.sin(ang) * 0.0 + f * 0.115 * 1.0; fy = -0.78 - abs(f) * 0.02; fz = 0.58 - abs(f) * 0.05
            fing = sphere(f"{name}_finger{side}{k}", 0.075, (fx, fy, fz), (1, 1, 1.45), skin, 16); fing.rotation_euler = (0, 0, math.radians(f * 8)); parent(fing, sh)
            c = sphere(f"{name}_claw{side}{k}", 0.06, (fx, fy - 0.045, fz - 0.15), (0.95, 0.38, 1.9), claw_m, 20); c.rotation_euler = (math.radians(-24), 0, math.radians(f * 5)); parent(c, sh)
            webb = sphere(f"{name}_web{side}{k}", 0.09, (fx, fy + 0.03, fz + 0.1), (1.0, 0.7, 1.0), skin, 12); parent(webb, sh)
        ft = sphere(f"{name}_foot{side}", 0.27, (s * 0.5, -0.12, 0.13), (1, 1.4, 0.5), skin, 24); parent(ft, root)
    tl = cone(name + "_tail", 0.1, 0.03, 0.4, (0, 1.1, 0.75), (math.radians(-60), 0, 0), under); parent(tl, root)
    if kind == "dad":
        vest_m = tex_mat(name + "_vest", "fabric_pattern_07", (3, 3, 3), tint=(0.55, 0.32, 0.17), rough=0.9)
        vest = _bmesh_shell(name + "_vest", 1.095, (0, 0.15, 1.05), (0.95, 1.0, 1.05), lambda p: 0.28 < p.z < 1.62 and not (p.y < -0.1 and abs(p.x) < 0.17), vest_m, 0.05); parent(vest, root); P["vest"] = vest
        for i in range(3): b = sphere(f"{name}_button{i}", 0.05, (0.2, -1.04 + i * 0.0, 1.45 - i * 0.3), (1, 0.6, 1), mat(name + "_btn", (0.8, 0.65, 0.3), 0.3, metal=1.0), 12); parent(b, root)
    P["mats"] = {"under": under, "skin": skin, "fur": fm}; P["pieces"] = [o for o in bpy.data.objects if o.name.startswith(name + "_")]
    root.location = loc; root.scale = (size,) * 3; root.rotation_euler[2] = yaw; update(); return P

# ---- accessories
def add_glasses(P, name):
    gold = mat(name + "_gold", (0.9, 0.7, 0.28), 0.18, metal=1.0); glass = mat(name + "_glass", (1, 1, 1), 0.02, transmission=1.0, ior=1.45)
    for s in (-1, 1):
        r = torus(f"{name}_rim{s}", 0.2, 0.017, (s * 0.37, -1.31, 1.8), (math.radians(90), 0, 0), gold, seg=40); parent(r, P["head"])
        l = sphere(f"{name}_lens{s}", 0.2, (s * 0.37, -1.31, 1.8), (1, 0.02, 1), glass, 24); parent(l, P["head"])
        a = cone(f"{name}_arm{s}", 0.014, 0.014, 0.8, (s * 0.6, -0.9, 1.8), (math.radians(90), 0, math.radians(s * 12)), gold, 8); parent(a, P["head"])
    br = cone(name + "_bridge", 0.014, 0.014, 0.2, (0, -1.31, 1.84), (0, math.radians(90), 0), gold, 8); parent(br, P["head"])
def add_scarf(P, name, color=(0.75, 0.08, 0.1)):
    m = tex_mat(name + "_scarf", "fabric_pattern_07", (4, 4, 4), tint=color, rough=0.9)
    t = torus(name + "_scarf", 0.62, 0.2, (0, -0.2, 1.38), (math.radians(-14), 0, 0), m, scale=(1.05, 1.0, 0.95)); parent(t, P["root"])
    tail = sphere(name + "_scarftail", 0.16, (0.38, -0.82, 0.95), (0.55, 0.3, 1.9), m, 16); tail.rotation_euler = (0.2, 0, -0.1); parent(tail, P["root"])
def add_head_wrap(P, name, z=1.98):
    cloth = mat(name + "_gauze", (0.93, 0.9, 0.84), 0.9)
    w = torus(name + "_wrap", 0.74, 0.085, (0, -0.52, z), (math.radians(8), 0, 0), cloth, scale=(1.0, 0.95, 1.0)); parent(w, P["head"])
    for k, (x, rz) in enumerate(((0.2, 35), (-0.15, -30))):
        b = sphere(f"{name}_wrapcross{k}", 0.3, (x, -0.62, z + 0.14), (0.35, 0.12, 0.05), cloth, 12); b.rotation_euler = (math.radians(20), 0, math.radians(rz)); parent(b, P["head"])
def add_patch(P, name, loc, rz=30, size=0.17):
    cloth = mat(name + "_patch", (0.94, 0.92, 0.86), 0.9); p = sphere(name, size, loc, (1, 0.12, 1), cloth, 16); p.rotation_euler = (0, 0, math.radians(rz)); parent(p, P["head"]); return p
def add_paw_wrap(P, name, side):
    cloth = mat(name + "_pawwrap", (0.93, 0.9, 0.84), 0.9); s = -1 if side == "L" else 1
    w = torus(name + "_pw" + side, 0.3, 0.07, (s * 0.92, -0.6, 1.02), (math.radians(90), math.radians(s * 8), 0), cloth, seg=32); parent(w, P["shoulder" + side])
def black_eye(P, side, color=(0.28, 0.08, 0.3)):
    lid = P["lid" + side]; lid.data.materials.clear(); lid.data.materials.append(mat("bruise", color, 0.5, 0.3)); lid.scale = (1.15, 0.95, 0.55)
def add_tear(P, name, side, t=0.0):
    s = -1 if side == "L" else 1; m = mat(name + "_tear", (1, 1, 1), 0.01, transmission=1.0, ior=1.33)
    d = sphere(name + "_tear" + side, 0.07, (s * 0.46, -1.2, 1.62), (0.8, 0.8, 1.5), m, 16); parent(d, P["head"]); return d

# ---- the old owl optician
def make_owl(name="Owl", loc=(0, 0, 0), size=1.0, yaw=0.0):
    P = {}; root = empty(name, (0, 0, 0)); P["root"] = root
    fm = fur_mat(name + "_feather", (0.36, 0.25, 0.15), 0.5, 0.18); cream = fur_mat(name + "_cream", (0.8, 0.7, 0.52), 0.5, 0.1)
    base = mat(name + "_base", (0.3, 0.2, 0.12), 0.8); face_m = mat(name + "_face", (0.9, 0.85, 0.72), 0.8); beak_m = mat(name + "_beak", (0.9, 0.55, 0.12), 0.35)
    body = sphere(name + "_body", 1.0, (0, 0.0, 1.15), (0.9, 0.85, 1.25), base, 48); add_fur(body, fm, 4500, 0.09); parent(body, root); P["body"] = body
    belly = sphere(name + "_belly", 0.8, (0, -0.35, 1.0), (0.82, 0.55, 1.05), face_m, 40); add_fur(belly, cream, 2500, 0.07); parent(belly, root)
    hp = empty(name + "_headpivot", (0, -0.3, 2.1)); parent(hp, root); P["head"] = hp
    head = sphere(name + "_head", 0.82, (0, -0.35, 2.5), (1.05, 0.9, 0.9), base, 48); add_fur(head, fm, 3500, 0.08); parent(head, hp)
    disk = sphere(name + "_disk", 0.62, (0, -0.95, 2.52), (1.05, 0.25, 0.9), face_m, 40); parent(disk, hp)
    for s, side in ((-1, "L"), (1, "R")):
        ey = sphere(f"{name}_eye{side}", 0.27, (s * 0.34, -1.12, 2.58), (1, 0.5, 1), mat(name + "_sclera", (0.95, 0.85, 0.55), 0.15), 32); parent(ey, hp)
        pu = sphere(f"{name}_pupil{side}", 0.15, (s * 0.34, -1.26, 2.58), (1, 0.4, 1), mat(name + "_pupil", (0.003, 0.003, 0.004), 0.03), 24); parent(pu, hp)
        lid = sphere(f"{name}_lid{side}", 0.3, (s * 0.34, -1.1, 2.6), (1.0, 0.6, 0.55), base, 24); parent(lid, hp); lid.scale = (1, 0.6, 0.0001); P["lid" + side] = lid
        wg = sphere(f"{name}_wing{side}", 0.5, (s * 0.95, 0.1, 1.2), (0.28, 0.5, 1.2), base, 32); add_fur(wg, fm, 1200, 0.1); parent(wg, root)
        ft = cone(f"{name}_foot{side}", 0.16, 0.1, 0.25, (s * 0.35, -0.55, 0.12), (math.radians(90), 0, 0), beak_m); parent(ft, root)
        tuft = cone(f"{name}_tuft{side}", 0.16, 0.0, 0.5, (s * 0.62, -0.3, 3.2), (0, math.radians(s * -20), 0), base); parent(tuft, hp)
    bk = cone(name + "_beak", 0.13, 0.01, 0.34, (0, -1.3, 2.4), (math.radians(-90), 0, 0), beak_m); parent(bk, hp)
    gold = mat(name + "_gold", (0.85, 0.7, 0.3), 0.2, metal=1.0)
    for s in (-1, 1):
        r = torus(f"{name}_rim{s}", 0.36, 0.022, (s * 0.34, -1.3, 2.58), (math.radians(90), 0, 0), gold, seg=48); parent(r, hp)
    br = cone(name + "_bridge", 0.02, 0.02, 0.22, (0, -1.3, 2.62), (0, math.radians(90), 0), gold, 8); parent(br, hp)
    cardi = tex_mat(name + "_cardi", "fabric_pattern_07", (3, 3, 3), tint=(0.25, 0.4, 0.28), rough=0.9)
    cd = _bmesh_shell(name + "_cardigan", 1.0, (0, -0.02, 1.15), (0.95, 0.9, 1.3), lambda p: 0.15 < p.z < 1.85 and not (p.y < -0.2 and abs(p.x) < 0.2), cardi, 0.06); parent(cd, root)
    P["pieces"] = [o for o in bpy.data.objects if o.name.startswith(name + "_")]
    root.location = loc; root.scale = (size,) * 3; root.rotation_euler[2] = yaw; update(); return P

# ---- posing helpers (keyframes)
def key(obj, frame, **kw):
    if "loc" in kw: obj.location = kw["loc"]; obj.keyframe_insert("location", frame=frame)
    if "rot" in kw: obj.rotation_euler = kw["rot"]; obj.keyframe_insert("rotation_euler", frame=frame)
    if "scale" in kw: obj.scale = kw["scale"]; obj.keyframe_insert("scale", frame=frame)
def eyes(P, frame, open=1.0, look=(0, 0), brow=0.0):
    """open 0..1 closes the lids; brow >0 sad (inner ends up), <0 angry; look in radians (x,z)."""
    for side in ("L", "R"):
        P["lid" + side].scale = (P["lid" + side].scale[0], P["lid" + side].scale[1], max(0.0001, (1 - open) * 1.0)); P["lid" + side].keyframe_insert("scale", frame=frame)
        b = P["brow" + side]; sg = -1 if side == "L" else 1; b.rotation_euler = (0, 0, math.radians(sg * -brow * 28)); b.keyframe_insert("rotation_euler", frame=frame)
        b.location = (0, 0, 0.03 * -brow + 0.02); b.keyframe_insert("location", frame=frame)
        P["eye" + side].rotation_euler = (look[1], 0, look[0]); P["eye" + side].keyframe_insert("rotation_euler", frame=frame)
