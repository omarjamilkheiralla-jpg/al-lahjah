"""Cycles settings and frames. Numbered pictures; a stopped render continues where it was."""
import os
import time
import bpy
from . import config


def setup(ctx, quality, device="CPU", blur=0.35):
    sc = bpy.context.scene
    q = config.QUALITY[quality]
    r = sc.render
    r.engine = "CYCLES"
    r.resolution_x, r.resolution_y, r.resolution_percentage = 1080, 1920, 100
    r.resolution_x, r.resolution_y = round(1080 * q["percent"] / 200) * 2, round(1920 * q["percent"] / 200) * 2
    r.fps = ctx.fps
    sc.frame_start, sc.frame_end = 1, ctx.frames
    c = sc.cycles
    c.samples, c.adaptive_threshold, c.use_adaptive_sampling = q["samples"], q["noise"], True
    c.adaptive_min_samples = min(8, q["samples"])
    c.max_bounces = q["bounces"]
    c.diffuse_bounces, c.glossy_bounces, c.transmission_bounces, c.transparent_max_bounces = min(3, q["bounces"]), 3, 4, 24 if ctx.actors else 8
    c.caustics_reflective = c.caustics_refractive = False
    c.sample_clamp_indirect = 4
    c.use_denoising, c.denoiser = True, "OPENIMAGEDENOISE"
    c.denoising_input_passes = "RGB_ALBEDO_NORMAL"
    c.seed = 7
    c.use_animated_seed = True
    r.use_persistent_data = True
    r.use_motion_blur = blur > 0 and quality in ("review", "preview", "quick", "hd", "sharp", "final")
    r.motion_blur_shutter = blur
    r.motion_blur_position = "START"                        # opens on the frame, so a cut stays clean
    sc.view_settings.view_transform = "AgX"
    sc.view_settings.look = "AgX - Medium High Contrast"
    sc.view_settings.exposure = ctx.ep.get("exposure", 0.0)
    r.image_settings.file_format = "PNG"
    r.image_settings.color_mode = "RGB"
    if os.environ.get("UT_ENGINE") == "eevee":
        eevee(ctx, sc, quality)
    elif device == "GPU":
        gpu(sc)


def eevee(ctx, sc, quality):
    """Blender's fast renderer: works through the normal graphics driver, for cards Cycles can not use. Same scene, slightly simpler light."""
    sc.render.engine = "BLENDER_EEVEE_NEXT"
    e = sc.eevee
    want = dict(taa_render_samples=dict(layout=8, motion=16, draft=16, final=64).get(quality, 32), use_raytracing=True, use_shadows=True, shadow_ray_count=2, shadow_step_count=6, shadow_resolution_scale=1.0,
                shadow_pool_size="1024", use_fast_gi=True, fast_gi_method="GLOBAL_ILLUMINATION", fast_gi_resolution="2", use_overscan=True, overscan_size=5.0, light_threshold=0.005, bokeh_max_size=80.0, motion_blur_steps=1, gi_cubemap_resolution="512")
    for k, v in want.items():
        try:
            setattr(e, k, v)
        except (AttributeError, TypeError) as x:
            print("[UT] EEVEE setting skipped:", k, x)
    e.ray_tracing_options.resolution_scale = "1" if quality in ("hd", "final") else "2"
    for m in bpy.data.materials:                          # clear glass shows what is behind it
        if m.get("ut_glass"):
            m.surface_render_method = "BLENDED"
    for o in bpy.data.objects:
        if o.type == "LIGHT" and not o.visible_glossy:
            o.data.specular_factor = 0.0

def gpu(sc):
    p = bpy.context.preferences.addons["cycles"].preferences
    for kind in ("OPTIX", "CUDA", "HIP", "METAL", "ONEAPI"):
        try:
            p.compute_device_type = kind
        except TypeError:
            continue
        p.get_devices()
        found = [d for d in p.devices if d.type == kind]
        if found:
            big = [d for d in found if "Radeon(TM) Graphics" not in d.name and "Intel" not in d.name] or found      # not the small chip inside the processor
            for d in p.devices:
                d.use = d in big
            sc.cycles.device = "GPU"
            sc.cycles.denoising_use_gpu = True
            print("[UT] GPU:", kind, [d.name for d in big], flush=True)
            return
    print("[UT] no GPU found", "" if os.environ.get("UT_REQUIRE_GPU") else "using the processor", flush=True)
    if os.environ.get("UT_REQUIRE_GPU"):                  # never heat a laptop with a processor render
        os._exit(7)


def card():
    """Name of the card that draws; only known after the first picture, and not always without a window."""
    try:
        import gpu as g
        return g.platform.renderer_get()
    except SystemError:
        return "not told in the background"


def frames(ctx, folder, which=None, rest=0.0):
    sc = bpy.context.scene
    os.makedirs(folder, exist_ok=True)
    for f in which or range(1, ctx.frames + 1):
        path = os.path.join(folder, f"{f:04d}.png")
        if os.path.exists(path) and os.path.getsize(path) > 1000:
            continue
        sc.frame_set(f)
        sc.render.filepath = os.path.join(folder, f"part_{f:04d}.png")
        bpy.ops.render.render(write_still=True)
        os.replace(sc.render.filepath, path)
        ctx.log("frame", f)
        time.sleep(rest)
