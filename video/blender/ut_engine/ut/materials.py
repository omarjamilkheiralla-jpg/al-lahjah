"""Materials: PBR from texture folders, toon paint, ink outline, glass, light."""
import os
import bpy
from . import config

_cache = {}


def _new(name):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    m.node_tree.nodes.clear()
    return m, m.node_tree.nodes, m.node_tree.links


def _image(path, data=False):
    img = bpy.data.images.load(path, check_existing=True)
    if data:
        img.colorspace_settings.name = "Non-Color"
    return img


def pbr(tex, scale=1.0, tint=(1, 1, 1), bump=1.0, rough=1.0, dirt=0.25, rotate=0.0):
    """Texture set <tex> from the PBR folder. scale = metres one tile covers. UVs are in metres."""
    key = ("pbr", tex, scale, tint, bump, rough, dirt, rotate)
    if key in _cache:
        return _cache[key]
    m, n, l = _new("pbr_" + tex)
    folder = os.path.join(config.TEXTURES, tex)
    files = {k: next((os.path.join(folder, f) for f in sorted(os.listdir(folder)) if "_" + k in f.lower()), None) for k in ("diff", "nor", "rough")}
    uv = n.new("ShaderNodeTexCoord")
    mp = n.new("ShaderNodeMapping")
    mp.inputs["Scale"].default_value = (1 / scale,) * 3
    mp.inputs["Rotation"].default_value = (0, 0, rotate)
    l.new(uv.outputs["UV"], mp.inputs["Vector"])
    bs = n.new("ShaderNodeBsdfPrincipled")
    out = n.new("ShaderNodeOutputMaterial")
    l.new(bs.outputs[0], out.inputs["Surface"])
    d = n.new("ShaderNodeTexImage")
    d.image = _image(files["diff"])
    l.new(mp.outputs[0], d.inputs[0])
    # large soft stains so that a tiled surface never has one flat shade
    ns = n.new("ShaderNodeTexNoise")
    ns.inputs["Scale"].default_value = 0.9
    ns.inputs["Detail"].default_value = 6
    geo = n.new("ShaderNodeNewGeometry")
    l.new(geo.outputs["Position"], ns.inputs["Vector"])
    ramp = n.new("ShaderNodeMapRange")
    ramp.inputs["From Min"].default_value, ramp.inputs["From Max"].default_value = 0.3, 0.7
    ramp.inputs["To Min"].default_value, ramp.inputs["To Max"].default_value = 1 - dirt, 1 + dirt * 0.4
    l.new(ns.outputs["Fac"], ramp.inputs["Value"])
    mul = n.new("ShaderNodeVectorMath")
    mul.operation = "MULTIPLY"
    mul.inputs[1].default_value = tint
    l.new(d.outputs[0], mul.inputs[0])
    mul2 = n.new("ShaderNodeVectorMath")
    mul2.operation = "SCALE"
    l.new(mul.outputs[0], mul2.inputs[0])
    l.new(ramp.outputs[0], mul2.inputs["Scale"])
    l.new(mul2.outputs[0], bs.inputs["Base Color"])
    if files["rough"]:
        r = n.new("ShaderNodeTexImage")
        r.image = _image(files["rough"], True)
        l.new(mp.outputs[0], r.inputs[0])
        rm = n.new("ShaderNodeMath")
        rm.operation = "MULTIPLY"
        rm.inputs[1].default_value = rough
        l.new(r.outputs[0], rm.inputs[0])
        l.new(rm.outputs[0], bs.inputs["Roughness"])
    if files["nor"]:
        t = n.new("ShaderNodeTexImage")
        t.image = _image(files["nor"], True)
        l.new(mp.outputs[0], t.inputs[0])
        nm = n.new("ShaderNodeNormalMap")
        nm.inputs["Strength"].default_value = bump
        l.new(t.outputs[0], nm.inputs["Color"])
        l.new(nm.outputs[0], bs.inputs["Normal"])
    _cache[key] = m
    return m


def simple(name, color, rough=0.5, metal=0.0, wear=0.2, bump=0.12):
    """Procedural painted or metal surface with wear."""
    key = ("simple", name, color, rough, metal)
    if key in _cache:
        return _cache[key]
    m, n, l = _new(name)
    bs = n.new("ShaderNodeBsdfPrincipled")
    out = n.new("ShaderNodeOutputMaterial")
    l.new(bs.outputs[0], out.inputs[0])
    tc = n.new("ShaderNodeTexCoord")
    ns = n.new("ShaderNodeTexNoise")
    ns.inputs["Scale"].default_value = 14
    ns.inputs["Detail"].default_value = 8
    l.new(tc.outputs["Object"], ns.inputs["Vector"])
    cr = n.new("ShaderNodeValToRGB")
    cr.color_ramp.elements[0].position, cr.color_ramp.elements[1].position = 0.35, 0.68
    cr.color_ramp.elements[0].color = (*[c * (1 - wear) for c in color], 1)
    cr.color_ramp.elements[1].color = (*[min(1, c * (1 + wear)) for c in color], 1)
    l.new(ns.outputs["Fac"], cr.inputs[0])
    l.new(cr.outputs[0], bs.inputs["Base Color"])
    bs.inputs["Metallic"].default_value = metal
    bs.inputs["Roughness"].default_value = rough
    bp = n.new("ShaderNodeBump")
    bp.inputs["Strength"].default_value = bump
    l.new(ns.outputs["Fac"], bp.inputs["Height"])
    l.new(bp.outputs[0], bs.inputs["Normal"])
    _cache[key] = m
    return m


def light(name, color, strength):
    m, n, l = _new(name)
    e = n.new("ShaderNodeEmission")
    e.inputs[0].default_value = (*color, 1)
    e.inputs[1].default_value = strength
    o = n.new("ShaderNodeOutputMaterial")
    l.new(e.outputs[0], o.inputs[0])
    return m


def toon(name, color, pattern=None, color2=None, scale=1.0, fill=0.16, rim=0.45, cloth=0.0, gloss=0.0):
    """Drawn paint that still takes real light and real shadows.
    pattern: None, 'stripes', 'checks', 'dots', 'strokes'. fill = own light so shadows stay coloured. rim = darker edge."""
    m, n, l = _new("toon_" + name)
    tc = n.new("ShaderNodeTexCoord")
    base = n.new("ShaderNodeRGB")
    base.outputs[0].default_value = (*color, 1)
    col = base.outputs[0]
    if pattern:
        c2 = n.new("ShaderNodeRGB")
        c2.outputs[0].default_value = (*(color2 or color), 1)
        sep = n.new("ShaderNodeSeparateXYZ")
        at = n.new("ShaderNodeAttribute")     # painted on the rest shape, so it bends with the body
        at.attribute_name = "pat"
        l.new(at.outputs["Vector"], sep.inputs[0])

        def math(op, a, b=None):
            k = n.new("ShaderNodeMath")
            k.operation = op
            for i, v in enumerate((a, b)):
                if v is None:
                    continue
                if hasattr(v, "links"):
                    l.new(v, k.inputs[i])
                else:
                    k.inputs[i].default_value = v
            return k.outputs[0]

        def band(axis, freq, width):
            f = math("FRACT", math("MULTIPLY", sep.outputs[axis], freq))
            return math("LESS_THAN", f, width)

        if pattern == "stripes":
            mask = band(0, scale, 0.42)
        elif pattern == "checks":
            mask = math("MULTIPLY", math("ADD", band(0, scale, 0.5), band(1, scale, 0.5)), 0.5)
        elif pattern == "dots":
            v = n.new("ShaderNodeTexVoronoi")
            v.inputs["Scale"].default_value = scale
            v.inputs["Randomness"].default_value = 0.0
            l.new(at.outputs["Vector"], v.inputs["Vector"])
            mask = math("LESS_THAN", v.outputs["Distance"], 0.26)
        else:                                  # brush strokes, for hair
            w = n.new("ShaderNodeTexWave")
            w.inputs["Scale"].default_value = scale
            w.inputs["Distortion"].default_value = 2.2
            w.inputs["Detail"].default_value = 2
            l.new(at.outputs["Vector"], w.inputs["Vector"])
            r = n.new("ShaderNodeMapRange")
            r.inputs["From Min"].default_value, r.inputs["From Max"].default_value = 0.72, 0.95
            l.new(w.outputs["Fac"], r.inputs["Value"])
            mask = r.outputs[0]
        mx = n.new("ShaderNodeMix")
        mx.data_type = "RGBA"
        l.new(mask, mx.inputs[0])
        l.new(col, mx.inputs[6])
        l.new(c2.outputs[0], mx.inputs[7])
        col = mx.outputs[2]
    # soft tone variation, like paper and dry paint
    ns = n.new("ShaderNodeTexNoise")
    ns.inputs["Scale"].default_value = 60 if cloth else 5
    ns.inputs["Detail"].default_value = 3
    l.new(tc.outputs["Generated"], ns.inputs["Vector"])
    mr = n.new("ShaderNodeMapRange")
    amp = cloth or 0.05
    mr.inputs["To Min"].default_value, mr.inputs["To Max"].default_value = 1 - amp, 1 + amp
    l.new(ns.outputs["Fac"], mr.inputs["Value"])
    lw = n.new("ShaderNodeLayerWeight")
    lw.inputs["Blend"].default_value = 0.32
    rr = n.new("ShaderNodeMapRange")
    rr.inputs["From Min"].default_value, rr.inputs["From Max"].default_value = 0.35, 0.95
    rr.inputs["To Min"].default_value, rr.inputs["To Max"].default_value = 1.0, 1 - rim
    l.new(lw.outputs["Facing"], rr.inputs["Value"])
    k = n.new("ShaderNodeMath")
    k.operation = "MULTIPLY"
    l.new(mr.outputs[0], k.inputs[0])
    l.new(rr.outputs[0], k.inputs[1])
    sc = n.new("ShaderNodeVectorMath")
    sc.operation = "SCALE"
    l.new(col, sc.inputs[0])
    l.new(k.outputs[0], sc.inputs["Scale"])
    tb = n.new("ShaderNodeBsdfToon")
    tb.inputs["Size"].default_value = 0.80
    tb.inputs["Smooth"].default_value = 0.22
    l.new(sc.outputs[0], tb.inputs["Color"])
    em = n.new("ShaderNodeEmission")
    em.inputs[1].default_value = fill
    l.new(sc.outputs[0], em.inputs[0])
    add = n.new("ShaderNodeAddShader")
    l.new(tb.outputs[0], add.inputs[0])
    l.new(em.outputs[0], add.inputs[1])
    sh = add.outputs[0]
    if gloss:
        g = n.new("ShaderNodeBsdfToon")
        g.component = "GLOSSY"
        g.inputs["Size"].default_value = 0.25
        g.inputs["Smooth"].default_value = 0.1
        g.inputs["Color"].default_value = (gloss,) * 3 + (1,)
        a2 = n.new("ShaderNodeAddShader")
        l.new(sh, a2.inputs[0])
        l.new(g.outputs[0], a2.inputs[1])
        sh = a2.outputs[0]
    out = n.new("ShaderNodeOutputMaterial")
    l.new(sh, out.inputs[0])
    return m


def flat(name, color, glow=0.55):
    """Drawn face parts: mostly own colour, a little room light."""
    m, n, l = _new("flat_" + name)
    d = n.new("ShaderNodeBsdfDiffuse")
    d.inputs[0].default_value = (*color, 1)
    e = n.new("ShaderNodeEmission")
    e.inputs[0].default_value = (*color, 1)
    e.inputs[1].default_value = glow
    a = n.new("ShaderNodeAddShader")
    o = n.new("ShaderNodeOutputMaterial")
    l.new(d.outputs[0], a.inputs[0])
    l.new(e.outputs[0], a.inputs[1])
    l.new(a.outputs[0], o.inputs[0])
    return m


def ink():
    """Outline hull: only its inside, only for the camera."""
    if "ink" in _cache:
        return _cache["ink"]
    m, n, l = _new("ink_outline")
    e = n.new("ShaderNodeEmission")
    e.inputs[0].default_value = (*config.INK, 1)
    t = n.new("ShaderNodeBsdfTransparent")
    g = n.new("ShaderNodeNewGeometry")
    lp = n.new("ShaderNodeLightPath")
    inv = n.new("ShaderNodeMath")
    inv.operation = "SUBTRACT"
    inv.inputs[0].default_value = 1
    l.new(g.outputs["Backfacing"], inv.inputs[1])
    mul = n.new("ShaderNodeMath")
    mul.operation = "MULTIPLY"
    l.new(inv.outputs[0], mul.inputs[0])
    l.new(lp.outputs["Is Camera Ray"], mul.inputs[1])
    mx = n.new("ShaderNodeMixShader")
    l.new(mul.outputs[0], mx.inputs[0])
    l.new(t.outputs[0], mx.inputs[1])
    l.new(e.outputs[0], mx.inputs[2])
    o = n.new("ShaderNodeOutputMaterial")
    l.new(mx.outputs[0], o.inputs[0])
    _cache["ink"] = m
    return m


def canvas(name, path):
    """A picture on canvas: colours smeared like brush strokes, a warm varnish, woven bump."""
    m, n, l = _new("canvas_" + name)
    uv = n.new("ShaderNodeUVMap")
    ns = n.new("ShaderNodeTexNoise")
    ns.inputs["Scale"].default_value = 170
    ns.inputs["Detail"].default_value = 2
    l.new(uv.outputs[0], ns.inputs["Vector"])
    mx = n.new("ShaderNodeVectorMath")
    mx.operation = "MULTIPLY_ADD"
    mx.inputs[1].default_value = (0.010, 0.014, 0)
    l.new(ns.outputs["Color"], mx.inputs[0])
    l.new(uv.outputs[0], mx.inputs[2])
    im = n.new("ShaderNodeTexImage")
    im.image = bpy.data.images.load(path, check_existing=True)
    l.new(mx.outputs[0], im.inputs[0])
    tone = n.new("ShaderNodeGamma")
    tone.inputs[1].default_value = 0.8
    l.new(im.outputs[0], tone.inputs[0])
    var = n.new("ShaderNodeMix")
    var.data_type, var.blend_type = "RGBA", "MULTIPLY"
    var.clamp_result = True
    var.inputs[0].default_value = 1
    var.inputs[7].default_value = (0.80, 0.62, 0.42, 1)
    l.new(tone.outputs[0], var.inputs[6])
    bs = n.new("ShaderNodeBsdfPrincipled")
    bs.inputs["Roughness"].default_value = 0.42
    l.new(var.outputs[2], bs.inputs["Base Color"])
    bp = n.new("ShaderNodeBump")
    bp.inputs["Strength"].default_value = 0.35
    bp.inputs["Distance"].default_value = 0.004
    l.new(ns.outputs["Fac"], bp.inputs["Height"])
    l.new(bp.outputs[0], bs.inputs["Normal"])
    out = n.new("ShaderNodeOutputMaterial")
    l.new(bs.outputs[0], out.inputs[0])
    return m


def art(name, glow=0.0, rough=0.35, tile=None, coat=0.0, bump=0.0, tint=(1, 1, 1), dark=False):
    """Our own printed or back-lit graphic. glow = own light. tile = metres one picture covers (UVs in metres); none = picture fills the card."""
    key = ("art", name, glow, rough, tile, coat, bump, tint, dark)
    if key in _cache:
        return _cache[key]
    m, n, l = _new("art_" + name.split("/")[-1])
    bs, out, im, uv = (n.new("ShaderNode" + k) for k in ("BsdfPrincipled", "OutputMaterial", "TexImage", "TexCoord"))
    l.new(bs.outputs[0], out.inputs[0])
    im.image = _image(config.art_path(name))
    im.extension = "REPEAT"
    mp = n.new("ShaderNodeMapping")
    mp.inputs["Scale"].default_value = (1 / tile,) * 3 if tile else (1, 1, 1)
    l.new(uv.outputs["UV"], mp.inputs[0])
    l.new(mp.outputs[0], im.inputs[0])
    mul = n.new("ShaderNodeMix")
    mul.data_type, mul.blend_type = "RGBA", "MULTIPLY"
    mul.inputs[0].default_value = 1
    mul.inputs[7].default_value = (*tint, 1)
    l.new(im.outputs[0], mul.inputs[6])
    if dark:                                             # a backdrop: only its own light, no spots from lamps on it
        bs.inputs["Base Color"].default_value = (0, 0, 0, 1)
        bs.inputs["Specular IOR Level"].default_value = 0
    else:
        l.new(mul.outputs[2], bs.inputs["Base Color"])
    bs.inputs["Roughness"].default_value = rough
    bs.inputs["Coat Weight"].default_value = coat
    bs.inputs["Coat Roughness"].default_value = 0.06
    if glow:
        l.new(mul.outputs[2], bs.inputs["Emission Color"])
        bs.inputs["Emission Strength"].default_value = glow
        m.cycles.emission_sampling = "NONE"              # many small screens: they shine, the lamps do the lighting
    if bump:
        ns = n.new("ShaderNodeTexNoise")
        ns.inputs["Scale"].default_value = 260
        l.new(uv.outputs["UV"], ns.inputs["Vector"])
        bp = n.new("ShaderNodeBump")
        bp.inputs["Strength"].default_value = bump
        bp.inputs["Distance"].default_value = 0.004
        l.new(ns.outputs["Fac"], bp.inputs["Height"])
        l.new(bp.outputs[0], bs.inputs["Normal"])
    _cache[key] = m
    return m


def brushed(name, color, rough=0.3):
    """Brushed metal: fine lines along the piece, darker in worn places."""
    key = ("brushed", name, color, rough)
    if key in _cache:
        return _cache[key]
    m, n, l = _new(name)
    bs, out, tc, mp, fine, wear, cr, rr, bp = (n.new("ShaderNode" + k) for k in ("BsdfPrincipled", "OutputMaterial", "TexCoord", "Mapping", "TexNoise", "TexNoise", "ValToRGB", "MapRange", "Bump"))
    l.new(bs.outputs[0], out.inputs[0])
    l.new(tc.outputs["UV"], mp.inputs[0])
    mp.inputs["Scale"].default_value = (6, 420, 6)
    l.new(mp.outputs[0], fine.inputs["Vector"])
    fine.inputs["Scale"].default_value = 1
    fine.inputs["Detail"].default_value = 3
    l.new(tc.outputs["Object"], wear.inputs["Vector"])
    wear.inputs["Scale"].default_value = 5
    wear.inputs["Detail"].default_value = 7
    cr.color_ramp.elements[0].position, cr.color_ramp.elements[1].position = 0.34, 0.66
    cr.color_ramp.elements[0].color = (*[c * 0.55 for c in color], 1)
    cr.color_ramp.elements[1].color = (*color, 1)
    l.new(wear.outputs["Fac"], cr.inputs[0])
    l.new(cr.outputs[0], bs.inputs["Base Color"])
    bs.inputs["Metallic"].default_value = 1
    l.new(fine.outputs["Fac"], rr.inputs[0])
    rr.inputs[3].default_value, rr.inputs[4].default_value = rough * 0.75, rough * 1.35
    l.new(rr.outputs[0], bs.inputs["Roughness"])
    bp.inputs["Strength"].default_value = 0.10
    bp.inputs["Distance"].default_value = 0.0008
    l.new(fine.outputs["Fac"], bp.inputs["Height"])
    l.new(bp.outputs[0], bs.inputs["Normal"])
    _cache[key] = m
    return m


def lamp(name, color, strength):
    """Glass of a bulb or shade that is switched on. Shines to the eye; the light in the room comes from real lamps beside it."""
    key = ("lamp", name, color, strength)
    if key not in _cache:
        m, n, l = _new(name)
        e, o = n.new("ShaderNodeEmission"), n.new("ShaderNodeOutputMaterial")
        w = n.new("ShaderNodeLayerWeight")
        r = n.new("ShaderNodeValToRGB")
        r.color_ramp.elements[0].color = (*[min(1, c * 1.10 + 0.03) for c in color], 1)
        r.color_ramp.elements[1].color = (*[c * 0.5 for c in color], 1)
        l.new(w.outputs["Facing"], r.inputs[0])
        ns, tc, mx = n.new("ShaderNodeTexNoise"), n.new("ShaderNodeTexCoord"), n.new("ShaderNodeMix")      # uneven old glass, never one flat tone
        ns.inputs["Scale"].default_value = 2.3
        ns.inputs["Detail"].default_value = 4
        l.new(tc.outputs["Object"], ns.inputs["Vector"])
        cr = n.new("ShaderNodeValToRGB")
        cr.color_ramp.elements[0].position, cr.color_ramp.elements[1].position = 0.34, 0.64
        cr.color_ramp.elements[0].color, cr.color_ramp.elements[1].color = (0.50, 0.34, 0.20, 1), (1, 1, 1, 1)
        l.new(ns.outputs["Fac"], cr.inputs[0])
        mx.data_type, mx.blend_type = "RGBA", "MULTIPLY"
        mx.inputs[0].default_value = 1
        l.new(r.outputs[0], mx.inputs[6])
        l.new(cr.outputs[0], mx.inputs[7])
        l.new(mx.outputs[2], e.inputs[0])
        e.inputs[1].default_value = strength
        l.new(e.outputs[0], o.inputs[0])
        m.cycles.emission_sampling = "NONE"
        _cache[key] = m
    return _cache[key]
