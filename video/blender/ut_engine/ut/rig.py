"""Skeleton with native IK. The armature object stays at the world origin, so bone space = world space and a foot can be locked exactly."""
import math
import bpy
from mathutils import Matrix, Vector


def build(ctx, name, d):
    arm = bpy.data.armatures.new(name + "_rig")
    ob = bpy.data.objects.new(name + "_rig", arm)
    ctx.collection("actors").objects.link(ob)
    vl = bpy.context.view_layer
    vl.objects.active = ob
    bpy.ops.object.mode_set(mode="EDIT")
    eb = arm.edit_bones

    def bone(n, head, tail, parent=None, connect=False, deform=True, roll=None):
        b = eb.new(n)
        b.head, b.tail = Vector(head), Vector(tail)
        if parent:
            b.parent = eb[parent]
            b.use_connect = connect
        b.use_deform = deform
        if roll:
            b.align_roll(Vector(roll))
        return b

    f = (0, -1, 0)
    s = d.s
    bone("pelvis", (0, 0, d.hip_z), (0, 0, d.spine_z), roll=f)
    bone("spine", (0, 0, d.spine_z), (0, 0, d.chest_z), "pelvis", True, roll=f)
    bone("chest", (0, 0, d.chest_z), (0, 0, d.neck_z), "spine", True, roll=f)
    bone("neck", (0, 0, d.neck_z), (0, 0, d.head_z), "chest", True, roll=f)
    bone("head", (0, 0, d.head_z), (0, 0, d.top), "neck", True, roll=f)
    top = d.head_c + Vector((0.02 * s, 0.02 * s, d.R.z * 1.05))
    bone("hair.1", top, top + Vector((0.03, 0.02, 0.05)) * s, "head", roll=f)
    bone("hair.2", top + Vector((0.03, 0.02, 0.05)) * s, top + Vector((0.075, 0.035, 0.075)) * s, "hair.1", True, roll=f)
    for m, sd in ((1, "L"), (-1, "R")):
        hip = Vector((m * d.hip_x, 0, d.hip_z))
        ank = Vector((m * d.hip_x, 0.006 * s, d.ankle))
        knee = Vector((m * d.hip_x, -0.022 * s, d.ankle + d.shin * 0.995))
        ball = Vector((m * d.hip_x, d.ball_y, 0.026 * s))
        toe = Vector((m * d.hip_x, d.toe_y, 0.022 * s))
        bone("thigh." + sd, hip, knee, "pelvis", roll=f)
        bone("shin." + sd, knee, ank, "thigh." + sd, True, roll=f)
        bone("foot." + sd, ank, ball, "shin." + sd, True, roll=(0, 0, 1))
        bone("toe." + sd, ball, toe, "foot." + sd, True, roll=(0, 0, 1))
        sh = Vector((m * d.sh_x, 0.004 * s, d.sh_z))
        a = Vector((m * 0.62, 0.03, -0.785)).normalized()
        el = sh + a * d.upper
        b = Vector((m * 0.62, -0.06, -0.785)).normalized()
        wr = el + b * d.fore
        bone("clavicle." + sd, (m * 0.03 * s, 0, d.sh_z + 0.01 * s), sh, "chest", roll=f)
        bone("upper." + sd, sh, el, "clavicle." + sd, True, roll=f)
        bone("fore." + sd, el, wr, "upper." + sd, True, roll=f)
        hd = wr + b * d.hand
        bone("hand." + sd, wr, hd, "fore." + sd, True, roll=f)
        side = Vector((0, -1, 0))                       # rest: thumb and index side points forward
        for i in range(4):
            o = side * (0.026 - 0.0175 * i) * s
            r0 = hd + o - b * (0.004 * s * abs(i - 1))
            L = (0.030, 0.034, 0.031, 0.025)[i] * s
            bone(f"finger{i}.1.{sd}", r0, r0 + b * L, "hand." + sd, roll=f)
            bone(f"finger{i}.2.{sd}", r0 + b * L, r0 + b * L * 1.85, f"finger{i}.1.{sd}", True, roll=f)
        t0 = wr + b * 0.022 * s + side * 0.026 * s
        t1 = t0 + (b * 0.55 + side * 0.85).normalized() * 0.034 * s
        bone("thumb.1." + sd, t0, t1, "hand." + sd, roll=f)
        bone("thumb.2." + sd, t1, t1 + (b * 0.85 + side * 0.5).normalized() * 0.028 * s, "thumb.1." + sd, True, roll=f)
        # controls: free in the world
        bone("ctl_foot." + sd, ank, ball, deform=False, roll=(0, 0, 1))
        bone("ctl_knee." + sd, knee + Vector((0, -0.6, 0)), knee + Vector((0, -0.7, 0)), deform=False)
        bone("ctl_hand." + sd, wr, hd, deform=False, roll=f)
        bone("ctl_elbow." + sd, el + Vector((m * 0.15, 0.5, -0.05)), el + Vector((m * 0.15, 0.6, -0.05)), deform=False)
    bpy.ops.object.mode_set(mode="OBJECT")
    for pb in ob.pose.bones:
        pb.rotation_mode = "QUATERNION"
    for sd in "LR":
        _ik(ob, "thigh." + sd, "shin." + sd, "ctl_foot." + sd, "ctl_knee." + sd)
        _ik(ob, "upper." + sd, "fore." + sd, "ctl_hand." + sd, "ctl_elbow." + sd)
        for b, c in (("foot.", "ctl_foot."), ("hand.", "ctl_hand.")):
            k = ob.pose.bones[b + sd].constraints.new("COPY_ROTATION")
            k.target, k.subtarget = ob, c + sd
    ob.hide_render = True
    ob["ut_bones"] = len(arm.bones)
    return ob


def _ik(ob, base, tip, target, pole):
    k = ob.pose.bones[tip].constraints.new("IK")
    k.target, k.subtarget, k.pole_target, k.pole_subtarget = ob, target, ob, pole
    k.chain_count, k.iterations = 2, 60
    k.use_stretch = False
    b, t, p = ob.data.bones[base], ob.data.bones[tip], ob.data.bones[pole].head_local
    axis = b.tail_local - b.head_local
    normal = (t.tail_local - b.head_local).cross(p - b.head_local)
    proj = normal.cross(axis)
    x = b.matrix_local.to_3x3().col[0]
    ang = x.angle(proj)
    if x.cross(proj).angle(axis) < 1:
        ang = -ang
    k.pole_angle = ang


def basis(ob, bone, world, parent_world=None):
    """matrix_basis that puts a bone at a world matrix. parent_world = the parent's world matrix (None for controls)."""
    b = ob.data.bones[bone]
    if b.parent is None:
        return b.matrix_local.inverted() @ world
    rel = b.parent.matrix_local.inverted() @ b.matrix_local
    return rel.inverted() @ parent_world.inverted() @ world


def child_world(ob, bone, parent_world, local=None):
    """World matrix of a bone from its parent's, with an optional extra local rotation."""
    b = ob.data.bones[bone]
    rel = b.parent.matrix_local.inverted() @ b.matrix_local
    m = parent_world @ rel
    return m @ local if local is not None else m
