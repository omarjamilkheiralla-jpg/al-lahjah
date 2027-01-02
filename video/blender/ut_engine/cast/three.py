"""Pip, Otis and Vesper, from the user's character sheet (cast/sprites.json), split into parts. Faces are redrawn with more pixels so they can act."""
import json
import os
from ut.config import srgb

_S = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "sprites.json")))
PAL = [srgb(p) for p in _S["pal"]]
# a little richer than the flat sheet: lacquer needs clean, strong colour
PAL = [tuple(max(0.0, min(1.0, (c - sum(p) / 3) * 1.12 + sum(p) / 3)) for c in p) for p in PAL]
PAL[0] = (0.012, 0.014, 0.040)
PAL += [(0.96, 0.98, 1.0), (0.10, 0.55, 0.95), (0.80, 0.30, 0.26)]                     # j white, k water, l blush
SKIN = {"pip": "7", "otis": "7", "vesper": "8"}


def _head(name, rows, cols, clean, right=None):
    """Cut the head out of the sheet and wipe the drawn face (it is replaced by moving pieces)."""
    g = [list(r[:cols]) for r in _S["grids"][name][:rows]]
    for r0, r1, c0, c1, what in clean:
        for r in range(r0, r1):
            for c in range(c0, c1):
                if g[r][c] in what:
                    g[r][c] = SKIN[name]
    if right:
        for r in range(right[0], rows):
            for c in range(right[1], cols):
                g[r][c] = "."
    return ["".join(r) for r in g]


EYE = [".0000.", "000000", "000000", "000000", "000000", "000000", "000000", ".0000."]
SLIT = ["jj", "77", "77", "77", "77"]
MOUTHS = {
    "flat": ["000000"], "o": [".00.", "0000", "0000", "0000", ".00."], "small": ["0000"], "smile": ["0......0", "00....00", ".000000.", "..0000.."],
    "grin": ["00000000", "0jjjjjj0", ".0jjjj0.", "..0000.."], "frown": ["..0000..", ".000000.", "00....00", "0......0"], "smirk": ["......00", "0....000", "000000..", ".0000..."],
    "wobble": [".00..00.", "0000000.", "0..00..0"], "teeth": ["0000000000", "0jj0jj0jj0", "0jj0jj0jj0", "0000000000"]}


def _mouths(x, z, names, lift=0.0):
    return {"mouth_" + n: dict(art=MOUTHS[n], at=(x, z, lift), depth=0.7) for n in names}


PIP = dict(
    rows=40, pal=PAL, sleeve=4, height=1.66,
    torso=dict(z=13.0, depth=5.2, art=["0a0000000b0", "00400000b00", "0a440004bb0", "0a4440400b0", "0a444044bb0", "0a444044bb0", "01044044bb0", "00044044bb0", "00222222220", ".000000000."]),
    head=dict(z=9.4, pivot=9.5, front=5.4, depth=10.0, art=_head("pip", 17, 22, [(9, 15, 4, 14, "0")], (11, 18)), metal=(), **{"raise": [(5, 8, 10, 21, 1.8), (2, 5, 4, 9, 0.9)]}),
    face={
        "eyeL": dict(art=EYE, at=(-3.0, 6.0, 0.05), depth=0.6), "eyeR": dict(art=EYE, at=(3.0, 6.0, 0.05), depth=0.6),
        "slitL": dict(art=SLIT, at=(-3.0, 6.0, 0.28), depth=0.6, glow=(7, 19)), "slitR": dict(art=SLIT, at=(3.0, 6.0, 0.28), depth=0.6, glow=(7, 19)),
        "browL": dict(art=["555555", ".5555."], at=(-3.0, 8.75, 0.10), depth=0.8), "browR": dict(art=["555555", ".5555."], at=(3.0, 8.75, 0.10), depth=0.8),
        "blushL": dict(art=["ll", "ll"], at=(-4.9, 3.5, -0.25), depth=0.4), "blushR": dict(art=["ll", "ll"], at=(4.9, 3.5, -0.25), depth=0.4),
        "sweat": dict(art=[".k.", "kjk", "kkk", ".k."], at=(5.6, 7.4, 0.3), depth=0.9), **_mouths(0.0, 2.9, ("o", "flat", "smile", "smirk", "grin", "teeth"), 0.1)},
    arms=dict(upper=4.6, fore=4.6, at=(5.2, 7.0), bend=(-1, -1), front=0.0), legs=dict(length=12.0, x=3.0, ankle=1.2),
    prop=dict(art=["00000", "01990", "09990", "09910", "01120", "02420", "00100"], pivot=(2.5, 7.0), glow=(9,), depth=1.6, puff=0.25))

OTIS = dict(
    rows=42, pal=PAL, sleeve=13, height=1.74,
    torso=dict(z=15.0, depth=5.2, art=["0c000000060", "00d0ddd0600", "0cdd000d660", "0cddd4d4460", "0cddd0dd660", "0cddd0dd660", "010dd4dd660", "00ddd0dd660", "00ddd0dd660", ".000000000."], **{"raise": [(3, 4, 5, 9, 0.7), (6, 7, 5, 6, 0.7)]}),
    head=dict(z=9.4, pivot=10.0, front=5.3, depth=10.0, art=_head("otis", 17, 20, [(9, 14, 4, 16, "06"), (14, 15, 6, 15, "0"), (15, 16, 7, 13, "0")]), **{"raise": [(5, 8, 1, 19, 2.0)]}),
    face={
        "glasses": dict(art=["6666666666..6666666666", "6666666666..6666666666", "66......66..66......66", "66......666666......66", "66......666666......66", "66......66..66......66", "6666666666..6666666666", "6666666666..6666666666"], at=(0.0, 6.0, 0.35), depth=0.8),
        "eyeL": dict(art=["jjjjjj"] * 4, at=(-3.0, 6.0, 0.0), depth=0.5), "eyeR": dict(art=["jjjjjj"] * 4, at=(3.0, 6.0, 0.0), depth=0.5),
        "slitL": dict(art=["00", "00", "00", "00"], at=(-3.0, 6.0, 0.16), depth=0.5), "slitR": dict(art=["00", "00", "00", "00"], at=(3.0, 6.0, 0.16), depth=0.5),
        "browL": dict(art=["eeeeeee", "eeeeee."], at=(-3.1, 8.45, 0.45), depth=0.9), "browR": dict(art=["eeeeeee", ".eeeeee"], at=(3.1, 8.45, 0.45), depth=0.9),
        "moustache": dict(art=[".......0000.......", "00...00000000...00", "000000000000000000", ".0000000..0000000."], at=(0.0, 3.2, 0.35), depth=1.1),
        **_mouths(0.0, 1.75, ("small", "smile", "grin", "o"), 0.05)},
    arms=dict(upper=4.8, fore=4.8, at=(5.3, 7.2), bend=(-1, -1)), legs=dict(length=14.0, x=3.0, ankle=1.2),
    prop=dict(art=["...0...", "...4...", "..040..", ".0aa40.", "0401040", "0000000"], pivot=(3.5, 6.0), metal=(4, 10), depth=3.0))

VESPER = dict(
    rows=42, pal=PAL, sleeve=18, height=1.70,
    torso=dict(z=16.0, depth=4.8, art=["0g0000000h0", "00i00000h00", "0gii000i660", "0giii4i44h0", "0giii0iihh0", "0giii0iih60", "010ii4iih60", "00iii0iih60", "00iii0ii660", ".000000000."], **{"raise": [(3, 4, 5, 9, 0.7), (6, 7, 5, 6, 0.7)]}),
    head=dict(z=9.4, pivot=9.5, front=5.1, depth=10.0, art=[r if i < 16 else r[:0].ljust(19, ".") for i, r in enumerate(_head("vesper", 16, 19, [(8, 14, 4, 14, "0")]))], **{"raise": [(0, 6, 1, 16, 1.2), (9, 16, 16, 18, 1.0), (6, 16, 1, 3, 1.0)]}),
    face={
        "eyeL": dict(art=EYE, at=(-2.9, 5.9, 0.05), depth=0.6), "eyeR": dict(art=EYE, at=(2.7, 5.9, 0.05), depth=0.6),
        "slitL": dict(art=SLIT, at=(-2.9, 5.9, 0.28), depth=0.6, glow=(7, 19)), "slitR": dict(art=SLIT, at=(2.7, 5.9, 0.28), depth=0.6, glow=(7, 19)),
        "lashL": dict(art=["00..", ".000"], at=(-4.6, 7.4, 0.1), depth=0.7), "lashR": dict(art=["..00", "000."], at=(4.4, 7.4, 0.1), depth=0.7),
        "browL": dict(art=["666666", ".66666"], at=(-2.9, 8.8, 0.15), depth=0.8), "browR": dict(art=["666666", "66666."], at=(2.7, 8.8, 0.15), depth=0.8),
        "blushL": dict(art=["lll", "lll"], at=(-3.7, 2.9, -0.2), depth=0.4), "blushR": dict(art=["lll", "lll"], at=(3.5, 2.9, -0.2), depth=0.4),
        "sweat": dict(art=[".k.", "kjk", "kkk", ".k."], at=(5.0, 8.2, 0.5), depth=0.9), **_mouths(-0.1, 2.5, ("small", "frown", "o", "wobble", "teeth"), 0.1)},
    arms=dict(upper=4.6, fore=4.6, at=(5.2, 7.3), bend=(-1, -1)), legs=dict(length=15.0, x=3.0, ankle=1.2),
    prop=dict(art=["..010..", "..000..", "..000..", "..040..", ".04440.", "0470740", "0470040", "0477740", ".04440.", "..000.."], pivot=(3.5, 1.0), metal=(4,), glow=(7,), depth=2.4))

CAST = {"pip": PIP, "otis": OTIS, "vesper": VESPER}
