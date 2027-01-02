"""A small modelling kit: boxes, profiles, turned parts, tubes and picture cards joined into one clean mesh with UVs in metres."""
import math
import bpy
import bmesh
from mathutils import Matrix, Vector


class Build:
    def __init__(self):
        self.v, self.f, self.m, self.uv, self.smooth, self.mats = [], [], [], [], [], []
        self.M = Matrix()                                # place for the parts that follow

    def _mat(self, m):
        if m not in self.mats:
            self.mats.append(m)
        return self.mats.index(m)

    def add(self, verts, faces, mat, uvs=None, smooth=False, grain=None):
        """uvs: one list per face, or None for a projection in metres with the grain along the long side."""
        k, i = len(self.v), self._mat(mat)
        verts = [Vector(p) for p in verts]
        if uvs is None:
            lo = [min(p[a] for p in verts) for a in range(3)]
            hi = [max(p[a] for p in verts) for a in range(3)]
            g = grain if grain is not None else max(range(3), key=lambda a: hi[a] - lo[a])
            o = (hash((round(lo[0], 2), round(lo[1], 2), round(lo[2], 2))) % 97) / 31      # no two boards the same
            uvs = []
            for f in faces:
                n = Vector((0, 0, 0))
                for a in range(len(f)):
                    n += verts[f[a]].cross(verts[f[(a + 1) % len(f)]])
                ax = max(range(3), key=lambda a: abs(n[a]))
                p, q = [a for a in range(3) if a != ax]
                if q == g:
                    p, q = q, p
                uvs.append([(verts[a][p] + o, verts[a][q] + o) for a in f])
        self.v += [self.M @ p for p in verts]
        for f, u in zip(faces, uvs):
            self.f.append(tuple(a + k for a in f))
            self.uv += u
            self.m.append(i)
            self.smooth.append(smooth)
        return self

    def box(self, lo, hi, mat, bevel=0.0, grain=None, seg=1):
        bm = bmesh.new()
        c = [bm.verts.new((x, y, z)) for x in (lo[0], hi[0]) for y in (lo[1], hi[1]) for z in (lo[2], hi[2])]
        for f in ((0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)):
            bm.faces.new([c[i] for i in f])
        return self._bm(bm, mat, bevel, grain, seg)

    def prism(self, profile, x0, x1, mat, bevel=0.0, axis="x", seg=1):
        """Closed outline [(y, z), ...] pulled from x0 to x1 (axis 'y': outline is (x, z))."""
        bm = bmesh.new()
        P = (lambda x, a, b: (x, a, b)) if axis == "x" else (lambda y, a, b: (a, y, b))
        A = [bm.verts.new(P(x0, *p)) for p in profile]
        B = [bm.verts.new(P(x1, *p)) for p in profile]
        n = len(profile)
        bm.faces.new(A)
        bm.faces.new(B[::-1])
        for i in range(n):
            bm.faces.new((A[i], B[i], B[(i + 1) % n], A[(i + 1) % n]))
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
        return self._bm(bm, mat, bevel, None, seg)

    def _bm(self, bm, mat, bevel, grain, seg):
        if bevel:
            bmesh.ops.bevel(bm, geom=bm.edges[:], offset=bevel, segments=seg, affect="EDGES", profile=0.6, clamp_overlap=True)
        bm.verts.index_update()
        bm.normal_update()
        self.add([v.co.copy() for v in bm.verts], [[v.index for v in f.verts] for f in bm.faces], mat, grain=grain)
        bm.free()
        return self

    def lathe(self, profile, at, mat, n=20, axis="z", smooth=True):
        """Turned part: [(radius, height), ...] about an axis through 'at'. Ends are closed."""
        V, F, U = [], [], []
        P = {"z": lambda a, r, h: (r * math.cos(a), r * math.sin(a), h), "x": lambda a, r, h: (h, r * math.cos(a), r * math.sin(a)), "y": lambda a, r, h: (r * math.cos(a), -h, r * math.sin(a))}[axis]
        prof = [(max(r, 0.0002), h) for r, h in profile]
        for r, h in prof:
            V += [Vector(at) + Vector(P(2 * math.pi * j / n, r, h)) for j in range(n)]
        for i in range(len(prof) - 1):
            for j in range(n):
                k = (j + 1) % n
                F.append((i * n + j, i * n + k, (i + 1) * n + k, (i + 1) * n + j))
                R = max(prof[i][0], 0.02) * 2 * math.pi / n
                U.append([(j * R, prof[i][1]), ((j + 1) * R, prof[i][1]), ((j + 1) * R, prof[i + 1][1]), (j * R, prof[i + 1][1])])
        F += [tuple(range(n))[::-1], tuple((len(prof) - 1) * n + j for j in range(n))]
        U += [[(V[a].x, V[a].y) for a in F[-2]], [(V[a].x, V[a].y) for a in F[-1]]]
        return self.add(V, F, mat, U, smooth)

    def ring(self, profile, at, mat, n=40, axis="y"):
        """Closed hoop: the outline [(radius, height), ...] goes all the way round."""
        P = {"z": lambda a, r, h: (r * math.cos(a), r * math.sin(a), h), "y": lambda a, r, h: (r * math.cos(a), -h, r * math.sin(a))}[axis]
        k = len(profile)
        V = [Vector(at) + Vector(P(2 * math.pi * j / n, r, h)) for r, h in profile for j in range(n)]
        F = [(i * n + j, i * n + (j + 1) % n, ((i + 1) % k) * n + (j + 1) % n, ((i + 1) % k) * n + j) for i in range(k) for j in range(n)]
        return self.add(V, F, mat, None, False)

    def disc(self, c, r, depth, face, edge, n=64):
        """Round plate that faces -Y with a picture on its front; a closed solid."""
        c = Vector(c)
        A = [c + Vector((r * math.cos(2 * math.pi * j / n), 0, r * math.sin(2 * math.pi * j / n))) for j in range(n)]
        B = [p + Vector((0, depth, 0)) for p in A]
        k = len(self.v)
        self.add(A + B, [tuple(range(n)), tuple(range(n, 2 * n))[::-1]], face, [[(0.5 + 0.5 * math.cos(2 * math.pi * j / n), 0.5 + 0.5 * math.sin(2 * math.pi * j / n)) for j in range(n)]] * 2)
        i = self._mat(edge)
        for j in range(n):
            self.f.append((k + j, k + n + j, k + n + (j + 1) % n, k + (j + 1) % n))
            self.uv += [(0, 0), (0, depth), (0.1, depth), (0.1, 0)]
            self.m.append(i)
            self.smooth.append(True)
        return self

    def slab(self, h0, z0, h1, z1, th, mat, x0=None, x1=None):
        """Sloping side of a four-sided roof on the -Y side: half width h0 at z0, h1 at z1. Closed."""
        a, b = x0 if x0 is not None else h0, x1 if x1 is not None else h1
        V = [(-a, -h0, z0), (a, -h0, z0), (b, -h1, z1), (-b, -h1, z1), (-a + th, -h0 + th, z0), (a - th, -h0 + th, z0), (b - th, -h1 + th, z1), (-b + th, -h1 + th, z1)]
        return self.add(V, [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)], mat, grain=2)

    def tube(self, pts, r, mat, n=8):
        pts = [Vector(p) for p in pts]
        V, F = [], []
        up = Vector((0.013, 0.021, 1)).normalized()
        for i, p in enumerate(pts):
            d = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized()
            a = d.cross(up if abs(d.dot(up)) < 0.95 else Vector((1, 0, 0))).normalized()
            b = d.cross(a)
            V += [p + (a * math.cos(2 * math.pi * j / n) + b * math.sin(2 * math.pi * j / n)) * r for j in range(n)]
        for i in range(len(pts) - 1):
            F += [(i * n + j, (i + 1) * n + j, (i + 1) * n + (j + 1) % n, i * n + (j + 1) % n) for j in range(n)]
        F += [tuple(range(n)), tuple((len(pts) - 1) * n + j for j in range(n))[::-1]]
        return self.add(V, F, mat, None, True)

    def card(self, c, right, up, mat, thick=0.0, edge=None):
        """A picture: centre, half-width vector, half-height vector. thick > 0 = a closed plate with the picture on its front."""
        c, r, u = Vector(c), Vector(right), Vector(up)
        P = [c - r - u, c + r - u, c + r + u, c - r + u]
        self.add(P, [(0, 1, 2, 3)], mat, [[(0, 0), (1, 0), (1, 1), (0, 1)]])
        if thick:
            n = r.cross(u).normalized() * thick
            Q = [p - n for p in P]
            self.add(P + Q, [(7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)], edge or mat)
        return self

    def reel(self, x0, x1, y, z, r, mat, u0, u1, view=0.95, n=14):
        """Curved reel strip that bulges to -Y; the picture covers 'view' radians up and down."""
        V, F, U = [], [], []
        for i in range(n + 1):
            a = -view + 2 * view * i / n
            V += [(x0, y - r * math.cos(a) + r, z + r * math.sin(a)), (x1, y - r * math.cos(a) + r, z + r * math.sin(a))]
        for i in range(n):
            k = i * 2
            F.append((k, k + 1, k + 3, k + 2))
            U.append([(u0, i / n), (u1, i / n), (u1, (i + 1) / n), (u0, (i + 1) / n)])
        return self.add(V, F, mat, U, True)

    def drum(self, x0, x1, r, mat, u0, u1, n=54):
        """Turning reel about the X axis; the middle row of the picture faces -Y."""
        V, F, U = [], [], []
        for i in range(n):
            a = 2 * math.pi * i / n
            V += [(x0, -r * math.cos(a), r * math.sin(a)), (x1, -r * math.cos(a), r * math.sin(a))]
        for i in range(n):
            j, a, b = (i + 1) % n, 0.5 + i / n, 0.5 + (i + 1) / n
            F.append((i * 2, i * 2 + 1, j * 2 + 1, j * 2))
            U.append([(u0, a), (u1, a), (u1, b), (u0, b)])
        return self.add(V, F, mat, U, True)

    def mesh(self, name):
        me = bpy.data.meshes.new(name)
        me.from_pydata([tuple(p) for p in self.v], [], self.f)
        for m in self.mats:
            me.materials.append(m)
        me.polygons.foreach_set("material_index", self.m)
        me.polygons.foreach_set("use_smooth", self.smooth)
        uv = me.uv_layers.new(name="UVMap")
        uv.data.foreach_set("uv", [c for p in self.uv for c in p])
        me.update()
        return me


def put(ctx, me, name, at=(0, 0, 0), rot=0.0, group="props", kind="prop", mount=None):
    """Place a built mesh. kind: 'prop' and 'solid' are both measured by the checker; 'free' is not."""
    o = bpy.data.objects.new(name, me)
    ctx.collection(group).objects.link(o)
    o.matrix_world = Matrix.Translation(at) @ Matrix.Rotation(math.radians(rot), 4, "Z")
    if kind == "prop":
        ctx.props.append(dict(obj=o, id=name.split(".")[0], mount=mount))
    elif kind == "solid":
        ctx.solids.append(o)
    return o


def cutaway(ctx, obj, x, y, keep_x, keep_y, mat, name, group):
    """Copy of a mesh of closed solids with one corner sliced out (everything on the far side of BOTH planes). Cut faces are closed and get 'mat'.
    The corner removed is x' on the side -keep_x and y' on the side -keep_y."""
    me = obj.data.copy()
    me.name = name
    k = len(me.materials)
    me.materials.append(mat)
    M = obj.matrix_world

    def half(bm, co, no):
        """keep the side no points to"""
        r = bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=co, plane_no=no, clear_inner=True, clear_outer=False, dist=1e-6)
        edges = [e for e in r["geom_cut"] if isinstance(e, bmesh.types.BMEdge) and e.is_boundary]
        seen = set()
        for e in edges:                                  # close every loop on its own
            if e in seen:
                continue
            loop, stack = [], [e]
            while stack:
                q = stack.pop()
                if q in seen:
                    continue
                seen.add(q)
                loop.append(q)
                stack += [w for v in q.verts for w in v.link_edges if w in edges_set(edges) and w not in seen]
            try:
                fs = bmesh.ops.contextual_create(bm, geom=loop)["faces"]
            except RuntimeError:
                fs = []
            for f in fs:
                f.material_index = k

    cache = {}

    def edges_set(e):
        return cache.setdefault(id(e), set(e))

    inv = M.inverted()
    px, py = inv @ Vector((x, y, 0)), inv @ Vector((x, y, 0))
    nx, ny = inv.to_3x3() @ Vector((keep_x, 0, 0)), inv.to_3x3() @ Vector((0, keep_y, 0))
    a = bmesh.new()
    a.from_mesh(me)
    half(a, px, nx)
    cache.clear()
    b = bmesh.new()
    b.from_mesh(me)
    half(b, px, -nx)
    cache.clear()
    half(b, py, ny)
    t = bpy.data.meshes.new("tmp")
    b.to_mesh(t)
    a.from_mesh(t)
    uv = a.loops.layers.uv.active
    for f in a.faces:                                    # cut faces get UVs in metres
        if f.material_index == k and uv:
            for lp in f.loops:
                c = lp.vert.co
                lp[uv].uv = (c.z, c.x + c.y)
    a.to_mesh(me)
    a.free()
    b.free()
    bpy.data.meshes.remove(t)
    return put(ctx, me, name, M.translation, 0, group, "free")
