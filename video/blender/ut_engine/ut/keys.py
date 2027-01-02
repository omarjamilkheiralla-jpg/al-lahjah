"""F-curves from arrays, and places the camera or an actor can look at."""
import bpy
import numpy as np
from mathutils import Vector


class Keys:
    """Collects one value per frame, writes them as f-curves at the end."""

    def __init__(self, owner, n, label):
        self.owner, self.n, self.data, self.label = owner, n, {}, label

    def set(self, path, frame_index, values):
        for i, v in enumerate(values):
            self.data.setdefault((path, i), np.zeros(self.n))[frame_index] = v

    def write(self, first_frame, step=1.0, hold=()):
        """hold = indices whose value stays until the next key: a cut, without motion blur across it."""
        self.owner.animation_data_create()
        act = bpy.data.actions.new(self.label)
        self.owner.animation_data.action = act
        frames = first_frame + np.arange(self.n) * step
        kinds = np.full(self.n, 1, dtype=np.int32)
        for h in hold:
            kinds[h] = 0
        for (path, i), v in self.data.items():
            if np.ptp(v) < 1e-7 and path.startswith("key_blocks") and abs(v[0]) < 1e-7:
                continue
            fc = act.fcurves.new(path, index=i)
            fc.keyframe_points.add(self.n)
            co = np.empty(self.n * 2)
            co[0::2], co[1::2] = frames, v
            fc.keyframe_points.foreach_set("co", co)
            fc.keyframe_points.foreach_set("interpolation", kinds)     # linear, one key per frame
            fc.update()


def place(point, ctx, t):
    """A look target: 'camera', a mark or prop of the set, an actor, or a point."""
    if isinstance(point, (list, tuple)):
        return Vector(point)
    if point == "aim":                                   # whatever the camera points at (fast pans)
        return Vector(ctx.cam_aim[max(0, min(ctx.frames - 1, int(round(t * ctx.fps))))])
    if point == "camera":
        return Vector(ctx.camera_at(t))
    if callable(ctx.marks.get(point)):
        return Vector(ctx.marks[point](t))
    return Vector(ctx.marks[point])
