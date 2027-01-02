"""Who does what in the casino film, tied to the words of the narration (video/projects/casino-clock-tower/words.json)."""
import json
import math
import os
import bpy
from mathutils import Vector
from cast.three import CAST
from ut import world
from ut.pixel import PixelActor, perform

HERE = os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
WORDS = os.path.join(HERE, "projects", "casino-clock-tower", "words.json")


def word(name, nth=1, default=0.0):
    for w in WORDLIST:
        if w["word"].lower().strip(".,?!-") == name:
            nth -= 1
            if nth == 0:
                return w["start"]
    return default


WORDLIST = json.load(open(WORDS)) if os.path.exists(WORDS) else []


def lamp(ctx, name, loc, target, power, size, color, mirror=True):
    """A light that touches only the people, so the room keeps its own mood."""
    o = world.area(ctx, name, loc, target, power, size, color)
    o.light_linking.receiver_collection = ctx.collection("characters")
    o.visible_glossy = mirror                            # soft face light must not show up as a white square on glasses and eyes
    return o


def direct(ctx):
    M = ctx.marks
    clock, leave, time_, avoided = word("clock", 1, 4.5), word("leave", 1, 9.9), word("time", 1, 8.3), word("avoided", 1, 6.6)
    so, tower, right = word("so", 1, 11.1), word("tower", 1, 15.2), word("right", 1, 15.9)

    # Pip looks for a clock, finds none, shrugs, then sees Vesper's watch
    pip = PixelActor(ctx, "pip", CAST["pip"], Vector(M["CHAR_A5"]), 0.0)
    perform(pip, [
        (-3, dict(handR=(3.6, 2.0), look=(-0.6, 0.3), turn=-0.25, browL=0.1, browR=0.1), 0.1),
        (clock - 1.3, dict(look=(-1.0, 1.0), turn=-0.45, nod=-0.12, tilt=-0.05, browL=0.5, browR=0.5), 0.25),
        (clock - 0.5, dict(look=(1.0, 1.0), turn=0.45, tilt=0.06), 0.30),
        (clock + 0.25, dict(look=(0.0, 0.0), turn=0.0, nod=0.0, tilt=0.10, browL=0.9, browR=-0.35, slantL=-0.12, slantR=-0.10), 0.20),
        (avoided - 0.5, dict(handR=(5.0, 1.2), handL=(-5.0, 1.2), shoulders=1.1, tilt=0.16, lid=0.85, browL=0.8, browR=0.8, slantL=0.15, slantR=-0.15, look=(0.2, -0.1), propturn=0.45, squash=-0.4), 0.28),
        (avoided + 0.7, dict(handR=(3.6, 2.0), handL=(0.5, -4.9), shoulders=0.0, tilt=0.0, lid=1.0, slantL=0.0, slantR=0.0, browL=0.1, browR=0.1, propturn=0.0, squash=0.0), 0.30),
        (time_ - 0.1, dict(look=(1.0, -0.2), turn=0.50, tilt=0.07, lean=0.05), 0.25),
        (leave - 0.35, dict(lid=1.25, browL=0.9, browR=0.9, squash=-0.6, nod=-0.08), 0.12),
        (leave + 0.45, dict(look=(0, 0), turn=0.0, lid=1.0, browL=0.3, browR=0.3, squash=0.0, tilt=-0.08, lean=0.0), 0.25)],
        [(-3, "flat"), (clock - 0.6, "o"), (clock + 0.25, "smirk"), (avoided - 0.4, "teeth"), (avoided + 0.8, "flat"), (leave - 0.35, "o"), (leave + 0.5, "grin")],
        [2.9, 5.2, 7.4, 9.0, 10.7])

    # Vesper is calm until she reads her own watch
    ves = PixelActor(ctx, "vesper", CAST["vesper"], Vector(M["CHAR_A4"]), 0.0)
    perform(ves, [
        (-3, dict(handR=(6.2, -3.4), look=(0.3, 0.0), lid=0.55, tilt=0.05, browL=0.0, browR=0.0), 0.1),
        (clock - 0.2, dict(look=(-0.9, 0.5), turn=-0.28, lid=0.8), 0.25),
        (avoided - 0.2, dict(look=(0.0, 0.0), turn=0.0, lid=0.6, tilt=-0.05), 0.35),
        (time_ - 0.75, dict(handR=(4.3, 2.6), look=(1.0, -0.9), turn=0.38, tilt=0.12, nod=0.14, lid=0.75), 0.32),
        (time_ + 0.45, dict(lid=1.30, browL=0.9, browR=0.9, squash=-0.9, nod=-0.05, shoulders=0.5), 0.10),
        (leave - 0.45, dict(look=(-1.0, 0.1), turn=-0.42, lid=1.15, browL=0.35, browR=0.35, slantL=0.32, slantR=-0.32, sweat=1.0, squash=0.2), 0.18),
        (leave + 0.25, dict(look=(0.0, 0.0), turn=0.0, handR=(4.9, 0.8), tilt=-0.07, shoulders=0.8), 0.22)],
        [(-3, "small"), (time_ + 0.45, "o"), (leave - 0.40, "wobble"), (leave + 0.35, "frown")],
        [1.0, 4.1, 6.3, 7.5, 10.3])

    # Otis shows the tower, enjoys the joke and strolls off before the cut
    c = ctx.camera_at(12.0)
    p = Vector(M["CHAR_B5"]) + Vector((0, 0, 0.0135))      # on the carpet
    yaw = math.atan2(c.x - p.x, -(c.y - p.y))
    ot = PixelActor(ctx, "otis", CAST["otis"], p, yaw)
    perform(ot, [
        (-3, dict(handR=(4.2, 1.5), look=(0.0, 0.0), browL=0.0, browR=0.0), 0.1),
        (so + 0.15, dict(nod=0.10, browL=0.5, browR=0.5, wiggle=0.6), 0.18),
        (so + 1.2, dict(look=(-0.9, 1.0), turn=-0.35, nod=-0.26, tilt=-0.08, browL=0.9, browR=0.9, wiggle=0.0, lean=-0.03), 0.30),
        (so + 2.0, dict(handL=(-7.0, 4.6), shoulders=0.5, squash=-0.5), 0.28),
        (tower + 0.1, dict(handL=(-6.4, 5.9)), 0.25),
        (right - 0.05, dict(look=(0.0, 0.0), turn=0.0, nod=0.06, tilt=0.10, handL=(0.5, -4.9), shoulders=0.0, browL=0.9, browR=-0.1, squash=0.0, wiggle=1.0), 0.25),
        (right + 0.45, dict(look=(0.9, 0.0), turn=0.45, tilt=0.0, browL=0.3, browR=0.3, wiggle=0.0, handR=(4.6, 2.2)), 0.25)],
        [(-3, "small"), (so + 1.2, "o"), (tower - 0.2, "smile"), (right - 0.05, "grin")],
        [11.5, 13.3, 15.0, 16.3],
        walk=dict(start=right + 0.55, steps=7, stride=0.27, beat=0.235))
    # he belongs to the second room only; he is never in view before the cut
    ctx.people = {"pip": pip, "vesper": ves, "otis": ot}
    for n, a in ctx.people.items():
        z = (a.L["head"]["z"] + a.L["torso"]["z"] + 6.0) * a.P
        d = Vector((math.sin(a.yaw), -math.cos(a.yaw), 0)) * 0.22
        ctx.marks[n + "_face"] = tuple(a.pos + d + Vector((0, 0, z)))

    lamp(ctx, "people_key", (-0.7, 7.9, 1.95), (0.45, 10.4, 1.35), 120, 0.9, (1.0, 0.90, 0.78), False)
    lamp(ctx, "people_key2", (0.9, 10.9, 2.1), (0.0, 13.2, 1.35), 115, 0.9, (1.0, 0.90, 0.78), False)
    lamp(ctx, "people_rim", (1.5, 12.2, 2.6), (0.5, 10.4, 1.3), 46, 0.5, (0.62, 0.76, 1.0))
    lamp(ctx, "people_rim2", (-1.2, 14.9, 2.6), (0.0, 13.2, 1.3), 46, 0.5, (0.62, 0.76, 1.0))
    lamp(ctx, "otis_key", (-2.9, 19.7, 1.9), p + Vector((0, 0, 1.25)), 135, 0.9, (1.0, 0.88, 0.74), False)
    lamp(ctx, "otis_rim", (0.9, 22.9, 2.9), p + Vector((0, 0, 1.2)), 70, 0.6, (0.60, 0.72, 1.0))
    # narrow strips high above: they only draw the long shiny lines on hats, hair and jackets
    for n, loc, to, e in (("gloss_a", (-0.9, 9.2, 3.1), (0.5, 10.4, 1.5), 30), ("gloss_b", (0.7, 12.0, 3.1), (0.0, 13.2, 1.5), 30), ("gloss_c", (-2.3, 21.0, 3.3), p + Vector((0, 0, 1.5)), 34)):
        o = lamp(ctx, n, loc, to, e, 1.3, (1.0, 0.96, 0.90))
        o.data.shape, o.data.size_y = "RECTANGLE", 0.10
    ctx.checks.append(checks)


def checks(ctx, rule):
    from ut.qa import _tree
    bad, slip, low = [], 0.0, 0.0
    near = [q for q in [p["obj"] for p in ctx.props] + ctx.solids]
    for n, a in ctx.people.items():
        for s in "LR":
            prev, was = None, False
            for r in a.track:
                x, z = r["feet"][s]
                low = min(low, z)
                still = not any(q[0] == s and q[1] - 1e-6 <= r["t"] <= q[2] + 1e-6 for q in a.steps)
                if still and was and prev is not None:
                    slip = max(slip, abs(x - prev))
                prev, was = x, still
        for f in list(range(1, ctx.frames + 1, 45)) + ([round((a.steps[-1][2]) * 30)] if a.steps else []):
            bpy.context.scene.frame_set(f)
            c = a.parts["torso"].matrix_world.translation
            for o in near:
                b = [o.matrix_world @ Vector(v) for v in o.bound_box]
                if all(min(v[i] for v in b) - 0.4 < c[i] < max(v[i] for v in b) + 0.4 for i in (0, 1)):
                    t = _tree(o)
                    for part in ("torso", "head", "prop", "shoeL", "shoeR", "handL"):
                        p = a.parts[part]
                        up = p.matrix_world.copy()
                        up.translation.z += 0.006
                        if _tree(p, up).overlap(t):
                            bad.append(f"{n} {part} x {o.name} frame {f}")
    rule("people touch nothing but the floor", not bad, len(bad), 0, bad)
    rule("standing feet do not slide (m per frame)", slip < 0.001, round(slip, 5), 0.001)
    rule("feet are not in the floor (m)", low > -0.001, round(low, 4), 0)
    a, b = ctx.people["pip"].pos, ctx.people["vesper"].pos
    rule("people keep apart (m)", (a - b).length > 0.9, round((a - b).length, 2), 0.9)
    faces = {n: len({r["mouth"] for r in p.track}) for n, p in ctx.people.items()}
    rule("faces change", all(v >= 4 for v in faces.values()), faces, ">= 4 mouths each")
