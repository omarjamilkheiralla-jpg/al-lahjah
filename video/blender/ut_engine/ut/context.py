"""Everything one episode shares."""
import os
import bpy
from mathutils import Vector
from .mathx import track


class Context:
    def __init__(self, episode, quality="review", folder="."):
        self.ep, self.quality, self.folder = episode, quality, folder
        self.fps = episode.get("fps", 30)
        self.frames = round(episode["length"] * self.fps)
        self.props = []          # dict(obj, id, mount)
        self.solids = []         # floor, walls, trim
        self.named = {}          # props the story uses
        self.actors = {}
        self.marks = {}          # places: a point, or a function of time
        self.events = []         # footsteps, impacts, words
        self.sim = {}            # simulated props
        self.floor_z = 0.0
        self.camera = None
        self.checks = []         # extra rules a set brings along: function(ctx, rule)
        self.start_of = {}

    def path(self, name):
        return os.path.join(self.folder, name)

    def collection(self, name):
        c = bpy.data.collections.get(name)
        if not c:
            c = bpy.data.collections.new(name)
            bpy.context.scene.collection.children.link(c)
        return c

    def freeze_marks(self):
        """Middle of every named prop, where it stands before anything happens."""
        bpy.context.view_layer.update()
        for n, o in self.named.items():
            p = [o.matrix_world @ v.co for v in o.data.vertices]
            c = Vector([(min(q[i] for q in p) + max(q[i] for q in p)) / 2 for i in range(3)])
            self.start_of[n] = (c, min(q.z for q in p), max(q.z for q in p))
            self.marks.setdefault(n, c)

    def touch_path(self, action, t):
        """Finger tip path of a 'touch': points relative to the middle of the prop at rest."""
        c, *_ = self.start_of[action["at"]]
        return c + Vector(track([(k, tuple(v)) for k, v in action["path"]], t))

    def log(self, *a):
        print("[UT]", *a, flush=True)
