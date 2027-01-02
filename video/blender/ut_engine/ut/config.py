"""Units, paths, quality presets and the house palette. Metres, seconds, Z up."""
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
VIDEO = os.path.dirname(os.path.dirname(ROOT))
MODELS = os.environ.get("UT_MODELS", os.path.join(VIDEO, "public", "ph_models"))
TEXTURES = os.environ.get("UT_TEXTURES", os.path.join(VIDEO, "public", "ph_tex"))
SKIES = os.environ.get("UT_SKIES", os.path.join(VIDEO, "public", "ph_sky"))

# percent of 1080x1920, Cycles samples, adaptive noise threshold
QUALITY = {
    "layout": dict(percent=25, samples=8, noise=0.2, bounces=2),
    "motion": dict(percent=40, samples=10, noise=0.2, bounces=2),            # 432x768, only to judge the movement
    "draft": dict(percent=34, samples=16, noise=0.1, bounces=3),
    "review": dict(percent=50, samples=32, noise=0.05, bounces=4),
    "preview": dict(percent=53.3334, samples=16, noise=0.08, bounces=3),       # 576x1024, good enough to judge, about 40 s a frame on 4 cores
    "hd": dict(percent=66.667, samples=32, noise=0.05, bounces=4),
    "quick": dict(percent=66.667, samples=20, noise=0.08, bounces=3),       # 720x1280, a whole film in the shortest time
    "sharp": dict(percent=100, samples=40, noise=0.05, bounces=4),          # 1080x1920 for a whole film
    "final": dict(percent=100, samples=96, noise=0.02, bounces=6),
}

INK = (0.012, 0.008, 0.010)
SKIN = (0.92, 0.80, 0.63)


def srgb(hex_color):
    """'#rrggbb' to linear RGB."""
    h = hex_color.lstrip("#")
    out = []
    for i in (0, 2, 4):
        c = int(h[i:i + 2], 16) / 255
        out.append(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4)
    return tuple(out)


def art_path(name):
    """A picture drawn by our own tools, '<group>/<name>'."""
    return os.path.join(os.environ.get("UT_ART", os.path.join(VIDEO, "public", "ut_art")), *name.split("/")) + ".jpg"
