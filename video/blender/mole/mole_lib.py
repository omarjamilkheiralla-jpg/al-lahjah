"""Procedural cute realistic mole for Blender 5 (bpy): sculpted body, star nose, spade paws, glossy eyes, real hair-particle fur."""
import bpy, bmesh, math, random
from mathutils import Vector

def _mat(name, color, rough=0.5, sss=0.0, spec=0.5):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*color, 1); b.inputs["Roughness"].default_value = rough
    if "Subsurface Weight" in b.inputs: b.inputs["Subsurface Weight"].default_value = sss; b.inputs["Subsurface Radius"].default_value = (0.6, 0.25, 0.2)
    return m

def _hair_mat(name, color):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial"); h = nt.nodes.new("ShaderNodeBsdfHairPrincipled")
    h.parametrization = "COLOR"; h.inputs["Color"].default_value = (*color, 1); h.inputs["Roughness"].default_value = 0.35; h.inputs["Radial Roughness"].default_value = 0.4; h.inputs["Coat"].default_value = 0.0
    nt.links.new(h.outputs[0], out.inputs[0]); return m

def _sphere(name, r, loc, scale=(1, 1, 1), seg=48, mat=None, smooth=True):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, location=loc, segments=seg, ring_count=seg // 2)
    o = bpy.context.object; o.name = name; o.scale = scale
    if smooth: bpy.ops.object.shade_smooth()
    if mat: o.data.materials.append(mat)
    return o

def _cone(name, r0, r1, depth, loc, rot, mat):
    bpy.ops.mesh.primitive_cone_add(radius1=r0, radius2=r1, depth=depth, location=loc, rotation=rot, vertices=16); o = bpy.context.object; o.name = name; bpy.ops.object.shade_smooth(); o.data.materials.append(mat); return o

def make_mole(name="Mole", loc=(0, 0, 0), size=1.0, fur=(0.09, 0.09, 0.11), skin=(0.95, 0.55, 0.58), yaw=0.0, fur_count=9000, hair_len=0.07, child=14):
    """Returns the parent empty. Mole faces -Y. Height about 2.1 * size."""
    fm = _hair_mat(name + "_fur", fur); sk = _mat(name + "_skin", skin, 0.45, 0.2); body_skin = _mat(name + "_under", fur, 0.8)
    eye = _mat(name + "_eye", (0.01, 0.01, 0.012), 0.08); parts = []
    body = _sphere(name + "_body", 1.0, (0, 0.15, 1.05), (0.95, 1.0, 1.05), 56, body_skin); parts.append(body)
    head = _sphere(name + "_head", 0.78, (0, -0.55, 1.62), (1.0, 0.95, 0.92), 56, body_skin); parts.append(head)
    snout = _sphere(name + "_snout", 0.3, (0, -1.22, 1.52), (0.82, 1.25, 0.8), 32, sk); parts.append(snout)
    # star-shaped nose: 11 tentacles + centre
    nose = []
    for i in range(11):
        a = i / 11 * math.tau; c = Vector((0, -1.68, 1.52)) + Vector((math.cos(a) * 0.075, 0, math.sin(a) * 0.075))
        o = _cone(f"{name}_t{i}", 0.032, 0.012, 0.2, c + Vector((0, -0.04, 0)), (math.radians(90 + math.degrees(math.sin(a)) * 0.0), 0, 0), sk)
        o.rotation_euler = (math.radians(90) + math.sin(a) * 0.5, math.cos(a) * 0.5 * 0, math.cos(a) * 0.5); nose.append(o)
    _sphere(name + "_nosecore", 0.07, (0, -1.7, 1.52), (1, 1, 1), 16, sk)
    for s in (-1, 1):
        parts.append(_sphere(f"{name}_eye{s}", 0.125, (s * 0.36, -1.14, 1.8), (1, 0.85, 1), 32, eye))
        _sphere(f"{name}_eh{s}", 0.035, (s * 0.33, -1.25, 1.86), (1, 1, 1), 12, _mat(name + "_hl", (1, 1, 1), 0.1)); _sphere(f"{name}_lid{s}", 0.15, (s * 0.36, -1.12, 1.84), (1, 0.7, 0.9), 24, body_skin)
        # big spade paws with claws
        paw = _sphere(f"{name}_paw{s}", 0.34, (s * 0.92, -0.62, 0.95), (1.0, 0.45, 1.25), 32, sk)
        paw.rotation_euler = (0, math.radians(s * -20), math.radians(s * 12))
        for k in range(4): _cone(f"{name}_claw{s}{k}", 0.045, 0.01, 0.22, (s * (0.92 + (k - 1.5) * 0.15), -0.7, 0.5), (math.radians(165), 0, math.radians((k - 1.5) * 10)), _mat(name + "_claw", (0.9, 0.85, 0.8), 0.4))
        _sphere(f"{name}_foot{s}", 0.28, (s * 0.5, -0.1, 0.12), (1, 1.4, 0.5), 24, sk)
    _cone(name + "_tail", 0.1, 0.03, 0.4, (0, 1.1, 0.7), (math.radians(-60), 0, 0), body_skin)
    # fur on a merged emitter
    for o in bpy.data.objects: o.select_set(False)
    em = [body, head]; bpy.ops.object.select_all(action="DESELECT")
    for o in em: o.select_set(True)
    bpy.context.view_layer.objects.active = body; bpy.ops.object.join(); em = bpy.context.object; em.name = name + "_fur_emitter"
    ps_mod = em.modifiers.new("fur", "PARTICLE_SYSTEM"); ps = ps_mod.particle_system; st = ps.settings
    st.type = "HAIR"; st.count = fur_count; st.hair_length = hair_len; st.hair_step = 4; st.child_type = "INTERPOLATED"; st.child_percent = 1; st.rendered_child_count = child
    st.child_length = 0.9; st.child_radius = 0.06; st.child_roundness = 1.0; st.clump_factor = 0.4; st.roughness_1 = 0.03; st.roughness_endpoint = 0.015
    st.use_advanced_hair = False; st.root_radius = 0.7; st.tip_radius = 0.0; st.display_percentage = 100 if hasattr(st, "display_percentage") else 100
    em.data.materials.append(fm)
    em.data.materials[0] = body_skin; em.data.materials.append(fm)
    st.material = 2 if len(em.data.materials) >= 2 else 1
    root = bpy.data.objects.new(name, None); bpy.context.collection.objects.link(root)
    for o in list(bpy.data.objects):
        if o.name.startswith(name + "_") and o.parent is None: o.parent = root
    root.location = loc; root.scale = (size,) * 3; root.rotation_euler[2] = yaw
    return root
