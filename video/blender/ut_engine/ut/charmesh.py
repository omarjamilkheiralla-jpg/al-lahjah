"""Body shapes, built from numbers. Every surface that the face, hair and QA use comes from one head function."""
import math
import bpy
import bmesh
from mathutils import Vector, Matrix
from .mathx import smooth, clamp


class Dims:
    """Proportions of one actor in metres. scale 1 = 1.62 m tall with a big round head."""

    def __init__(self, scale=1.0, head=1.0, width=1.0):
        s = scale
        self.s = s
        self.hip_z = 0.735 * s
        self.hip_x = 0.082 * s * width
        self.thigh = 0.335 * s
        self.shin = 0.330 * s
        self.ankle = 0.085 * s
        self.heel_y = 0.062 * s       # behind the ankle
        self.ball_y = -0.108 * s      # in front of the ankle
        self.toe_y = -0.178 * s
        self.spine_z = 0.83 * s
        self.chest_z = 0.95 * s
        self.neck_z = 1.085 * s
        self.head_z = 1.135 * s
        self.sh_x = 0.158 * s * width
        self.sh_z = 1.035 * s
        self.upper = 0.225 * s
        self.fore = 0.215 * s
        self.hand = 0.075 * s
        self.width = width
        self.R = Vector((0.236, 0.222, 0.232)) * s * head
        self.head_c = Vector((0, -0.012 * s, self.head_z + self.R.z * 0.93))

    @property
    def top(self):
        return self.head_c.z + self.R.z


def head_radius(d, az, el):
    """Distance factor of the head surface: slightly wider jaw, flatter crown."""
    v = math.sin(el)
    return 1 + 0.035 * math.exp(-((v + 0.34) / 0.38) ** 2) - 0.022 * max(0.0, v) ** 2


def head_point(d, az, el, lift=0.0):
    """Point on the head. az 0 = nose direction (-Y), + = the actor's left (+X). lift in metres."""
    k = head_radius(d, az, el)
    n = Vector((math.sin(az) * math.cos(el), -math.cos(az) * math.cos(el), math.sin(el)))
    p = Vector((n.x * d.R.x, n.y * d.R.y, n.z * d.R.z)) * k
    nn = Vector((n.x / d.R.x, n.y / d.R.y, n.z / d.R.z)).normalized()
    return d.head_c + p + nn * lift


def face_point(d, u, v, lift=0.0):
    """Drawing plane of the face (metres right and up of the face centre) wrapped onto the head."""
    return head_point(d, u / d.R.x, v / d.R.z, lift)


def new_object(ctx, name, verts, faces, mats, smooth_shade=True, coll="actors"):
    me = bpy.data.meshes.new(name)
    me.from_pydata([tuple(v) for v in verts], [], faces)
    me.update()
    for m in (mats if isinstance(mats, (list, tuple)) else [mats]):
        me.materials.append(m)
    if smooth_shade:
        me.polygons.foreach_set("use_smooth", [True] * len(me.polygons))
    ob = bpy.data.objects.new(name, me)
    ctx.collection(coll).objects.link(ob)
    return ob


def loft(rings, close=True):
    """Tube through rings of equal length; ends closed with fans."""
    n = len(rings[0])
    V = [p for r in rings for p in r]
    F = []
    for i in range(len(rings) - 1):
        for j in range(n):
            a, b = i * n + j, i * n + (j + 1) % n
            F.append((a, b, b + n, a + n))
    if close:
        for i, flip in ((0, True), (len(rings) - 1, False)):
            c = len(V)
            V.append(sum((Vector(p) for p in rings[i]), Vector()) / n)
            for j in range(n):
                a, b = i * n + j, i * n + (j + 1) % n
                F.append((b, a, c) if flip else (a, b, c))
    return V, F


def oval(c, rx, ry, n=28, p=2.0, frame=None):
    """Superellipse ring. frame = (x axis, y axis)."""
    X, Y = frame or (Vector((1, 0, 0)), Vector((0, 1, 0)))
    out = []
    for j in range(n):
        a = 2 * math.pi * j / n
        ca, sa = math.cos(a), math.sin(a)
        out.append(Vector(c) + X * rx * math.copysign(abs(ca) ** (2 / p), ca) + Y * ry * math.copysign(abs(sa) ** (2 / p), sa))
    return out


def tube(points, radii, n=20, flat=1.0):
    """Tube along a polyline with round ends."""
    pts = [Vector(p) for p in points]
    rings = []
    up = None
    for i, p in enumerate(pts):
        t = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized()
        if up is None:
            up = Vector((0, 1, 0)) if abs(t.y) < 0.8 else Vector((1, 0, 0))
        x = up.cross(t).normalized()
        y = t.cross(x).normalized()
        up = y
        rings.append(oval(p, radii[i], radii[i] * flat, n, 2, (x, y)))
    return loft(rings)


def merge(ctx, name, parts, mat, voxel=None, relax=0):
    """Join several closed shapes; with voxel the result is one clean skin."""
    V, F = [], []
    for v, f in parts:
        o = len(V)
        V += list(v)
        F += [tuple(i + o for i in q) for q in f]
    ob = new_object(ctx, name, V, F, mat)
    if voxel:
        vl = bpy.context.view_layer
        for o in vl.objects:
            o.select_set(False)
        ob.select_set(True)
        vl.objects.active = ob
        ob.data.remesh_voxel_size = voxel
        ob.data.use_remesh_preserve_volume = True
        bpy.ops.object.voxel_remesh()
        if relax:
            bm = bmesh.new()
            bm.from_mesh(ob.data)
            for _ in range(relax):
                bmesh.ops.smooth_vert(bm, verts=bm.verts, factor=0.5, use_axis_x=True, use_axis_y=True, use_axis_z=True)
            bm.to_mesh(ob.data)
            bm.free()
        ob.data.polygons.foreach_set("use_smooth", [True] * len(ob.data.polygons))
        ob.data.materials.clear()
        ob.data.materials.append(mat)
    return ob


def head_mesh(d, nu=72, nv=48):
    V, F = [], []
    for i in range(nv + 1):
        el = -math.pi / 2 + math.pi * i / nv
        for j in range(nu):
            V.append(head_point(d, 2 * math.pi * j / nu, el))
    for i in range(nv):
        for j in range(nu):
            a, b = i * nu + j, i * nu + (j + 1) % nu
            F.append((a, b, b + nu, a + nu))
    return V, F


def hair_cap(d, look):
    """One hair shell with drawn locks: hairline from the look, thick rounded edge, fringe swept to one side."""
    nu, nt = 120, 26
    part = look.get("part", 0.35)

    def hairline(az):
        """Elevation of the lower edge at azimuth az."""
        a = (az + math.pi) % (2 * math.pi) - math.pi
        front = smooth(1.35, 0.75, abs(a))
        side = smooth(0.9, 1.25, abs(a)) * smooth(2.1, 1.55, abs(a))
        x = a / 0.95
        fringe = 0.60 + 0.20 * x * part * 2 + 0.10 * abs(math.sin((a - 0.25) * 5.2)) ** 0.8
        back = -0.42 + 0.05 * math.sin(a * 9)
        return fringe * front + (1 - front) * (back * (1 - side) + 0.02 * side)

    V, F = [], []
    top = math.pi / 2
    for k in range(nt + 1):
        t = k / nt
        for j in range(nu):
            az = 2 * math.pi * j / nu
            e0 = hairline(az)
            el = top + (e0 - top) * t ** 0.9
            lock = 0.010 * math.sin(az * 11 + 5 * t + 1.6 * math.sin(az * 2)) * smooth(0.12, 0.6, t)
            lift = (0.024 + lock + 0.010 * math.sin(t * math.pi)) * d.s
            if k >= nt - 1:
                lift *= 0.55 if k == nt - 1 else 0.0
            V.append(head_point(d, az, el, max(lift, -0.004)))
    for k in range(nt):
        for j in range(nu):
            a, b = k * nu + j, k * nu + (j + 1) % nu
            F.append((a, a + nu, b + nu, b))
    return V, F
