#!/usr/bin/env python3
"""Five character-style boards (SVG -> PNG with Playwright). Run: python3 make_boards.py"""
import math, random, subprocess, os, json
W, H = 1600, 1000
HAIR = {"mia": "#6a3418", "leo": "#2a2018", "ned": "#e8e4dc", "pip": "#d98a3c"}
SHIRT = {"mia": "#e8505a", "leo": "#3a86c8", "ned": "#6a9a58", "pip": "#d98a3c"}
SKIN = {"mia": "#f6d8bc", "leo": "#e8c098", "ned": "#f0cfb0", "pip": "#e8a050"}
def shade(c, k):
    c = c.lstrip("#"); r, g, b = [int(c[i:i+2], 16) for i in (0, 2, 4)]
    f = (lambda v: max(0, min(255, int(v * k))))
    return "#%02x%02x%02x" % (f(r), f(g), f(b))
def wob(r, n, amp, seed, cx=0, cy=0, ry=None):
    rg = random.Random(seed); ry = ry or r; pts = []
    for i in range(n):
        a = i / n * 2 * math.pi; k = 1 + (rg.random() - 0.5) * amp
        pts.append((cx + math.cos(a) * r * k, cy + math.sin(a) * ry * k))
    return pts
def smooth(pts):
    n = len(pts); d = "M%.1f,%.1f " % ((pts[0][0] + pts[-1][0]) / 2, (pts[0][1] + pts[-1][1]) / 2)
    for i in range(n):
        p = pts[i]; q = pts[(i + 1) % n]; d += "Q%.1f,%.1f %.1f,%.1f " % (p[0], p[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2)
    return d + "Z"
def poly(pts, fill, stroke="none", sw=0): return '<polygon points="%s" fill="%s" stroke="%s" stroke-width="%s" stroke-linejoin="round"/>' % (" ".join("%.1f,%.1f" % p for p in pts), fill, stroke, sw)
def facet_ellipse(cx, cy, rx, ry, base, seed, n=11, light=(-0.6, -0.8)):
    rg = random.Random(seed); ring = []
    for i in range(n):
        a = i / n * 2 * math.pi + 0.2; k = 1 + (rg.random() - 0.5) * 0.12; ring.append((cx + math.cos(a) * rx * k, cy + math.sin(a) * ry * k))
    ctr = (cx + (rg.random() - 0.5) * rx * 0.25, cy + (rg.random() - 0.5) * ry * 0.25 - ry * 0.12); out = ""
    for i in range(n):
        a, b = ring[i], ring[(i + 1) % n]; mx, my = (a[0] + b[0]) / 2 - cx, (a[1] + b[1]) / 2 - cy; L = math.hypot(mx, my) + 1e-6
        d = (mx / L * light[0] + my / L * light[1]); out += poly([ctr, a, b], shade(base, 1.05 - 0.28 * (d * -0.5 + 0.5) + (rg.random() - 0.5) * 0.06))
    return out
# ---------------------------------------------------------------- figures
def eyes(style, who, y=0, dx=22, s=1.0):
    if style == "bean": return f'<circle cx="{-dx}" cy="{y}" r="6" fill="#241810"/><circle cx="{dx}" cy="{y}" r="6" fill="#241810"/>'
    if style == "paper": return f'<circle cx="{-dx}" cy="{y}" r="11" fill="#fff"/><circle cx="{dx}" cy="{y}" r="11" fill="#fff"/><circle cx="{-dx+2}" cy="{y+1}" r="6" fill="#3a2a1c"/><circle cx="{dx+2}" cy="{y+1}" r="6" fill="#3a2a1c"/>'
    if style == "poly": return poly([(-dx-9, y), (-dx, y-9), (-dx+9, y), (-dx, y+9)], "#fff") + poly([(dx-9, y), (dx, y-9), (dx+9, y), (dx, y+9)], "#fff") + poly([(-dx-4, y), (-dx, y-5), (-dx+4, y), (-dx, y+5)], "#1c2a3a") + poly([(dx-4, y), (dx, y-5), (dx+4, y), (dx, y+5)], "#1c2a3a")
    if style == "clay": return "".join(f'<ellipse cx="{x}" cy="{y}" rx="13" ry="16" fill="#fffdf6"/><ellipse cx="{x+2}" cy="{y+2}" rx="8" ry="11" fill="#2a1c14"/><circle cx="{x+5}" cy="{y-3}" r="3.2" fill="#fff"/>' for x in (-dx, dx))
    return f'<circle cx="{-dx}" cy="{y}" r="3.2" fill="#1c1c1c"/><circle cx="{dx}" cy="{y}" r="3.2" fill="#1c1c1c"/>'
def mouth(style, y=26, mood="smile"):
    col = {"bean": "#241810", "paper": "#a83a3a", "poly": "#a8404a", "clay": "#9a3a3a", "ink": "#1c1c1c"}[style]; sw = {"bean": 4, "paper": 4, "poly": 4, "clay": 5, "ink": 2.6}[style]
    if mood == "sad": d = f"M-16,{y+8} Q0,{y-6} 16,{y+8}"
    elif mood == "angry": d = f"M-14,{y+6} L14,{y+4}"
    elif mood == "smug": d = f"M-14,{y+4} Q6,{y+10} 18,{y-4}"
    elif mood == "happy": return f'<path d="M-20,{y-2} Q0,{y+22} 20,{y-2} Z" fill="{"#7a2a2a" if style!="poly" else "#8a3a44"}" stroke="{col}" stroke-width="{sw-1}" stroke-linejoin="round"/>'
    elif mood == "shock": return f'<ellipse cx="0" cy="{y+4}" rx="9" ry="13" fill="#4a1414" stroke="{col}" stroke-width="2"/>'
    else: d = f"M-16,{y} Q0,{y+8} 16,{y}"
    return f'<path d="{d}" stroke="{col}" stroke-width="{sw}" fill="none" stroke-linecap="round"/>'
def brows(mood, dx=22, y=-30):
    if mood == "sad": return f'<path d="M{-dx-12},{y+6} L{-dx+10},{y-4} M{dx+12},{y+6} L{dx-10},{y-4}" stroke="#2a1c14" stroke-width="4" stroke-linecap="round"/>'
    if mood == "angry": return f'<path d="M{-dx-12},{y-4} L{-dx+10},{y+6} M{dx+12},{y-4} L{dx-10},{y+6}" stroke="#2a1c14" stroke-width="5" stroke-linecap="round"/>'
    if mood == "shock": return f'<path d="M{-dx-10},{y-6} Q{-dx},{y-14} {-dx+10},{y-6} M{dx-10},{y-6} Q{dx},{y-14} {dx+10},{y-6}" stroke="#2a1c14" stroke-width="3.4" fill="none" stroke-linecap="round"/>'
    if mood == "smug": return f'<path d="M{-dx-10},{y} L{-dx+10},{y-3} M{dx-10},{y+4} L{dx+10},{y-6}" stroke="#2a1c14" stroke-width="4" stroke-linecap="round"/>'
    return ""
def nose(style, who, y=8):
    if style == "ink": return f'<path d="M-3,{y-8} Q-12,{y+14} 4,{y+14}" stroke="#1c1c1c" stroke-width="2.6" fill="none"/>'
    if style == "clay": return f'<ellipse cx="0" cy="{y+4}" rx="7" ry="5" fill="{shade(SKIN[who],0.92)}"/>'
    return ""
def head(style, who, seed=1, mood="smile"):
    sk = SKIN[who]; hr = HAIR[who]; g = ""
    if style == "bean":
        g += f'<circle r="62" fill="{sk}" stroke="#2a1c14" stroke-width="6"/><path d="M30,-50 A62,62 0 0 1 56,20" stroke="{shade(sk,0.86)}" stroke-width="10" fill="none" stroke-linecap="round" opacity=".7"/>'
        if who == "mia": g += f'<path d="M-62,-6 Q-66,-70 0,-70 Q66,-70 62,-6 Q40,-40 0,-36 Q-40,-40 -62,-6Z" fill="{hr}" stroke="#2a1c14" stroke-width="5"/>'
        if who == "leo": g += f'<path d="M-62,-14 Q-60,-72 0,-72 Q60,-72 62,-14 Z" fill="{SHIRT[who]}" stroke="#2a1c14" stroke-width="5"/><path d="M-6,-30 Q50,-34 70,-22 L66,-14 Q30,-20 -6,-18Z" fill="{shade(SHIRT[who],.8)}" stroke="#2a1c14" stroke-width="4"/>'
        if who == "ned": g += f'<path d="M-62,0 Q-70,-40 -52,-50 M62,0 Q70,-40 52,-50" stroke="#2a1c14" stroke-width="5" fill="none"/><path d="M-60,-8 Q-72,-36 -52,-48 Q-60,-20 -50,-6Z M60,-8 Q72,-36 52,-48 Q60,-20 50,-6Z" fill="{hr}" stroke="#2a1c14" stroke-width="3"/>'
    elif style == "paper":
        g += f'<g filter="url(#rough)"><rect x="-60" y="-62" width="120" height="124" rx="38" fill="{sk}"/><rect x="-60" y="10" width="120" height="52" rx="30" fill="{shade(sk,.93)}"/></g>'
        if who == "mia": g += f'<g filter="url(#rough)"><path d="M-64,0 L-64,-52 Q0,-92 64,-52 L64,0 L50,10 L50,-30 Q0,-52 -50,-30 L-50,10Z" fill="{hr}"/></g>'
        if who == "leo": g += f'<g filter="url(#rough)"><rect x="-62" y="-72" width="124" height="46" rx="20" fill="{SHIRT[who]}"/><rect x="-8" y="-38" width="80" height="14" rx="6" fill="{shade(SHIRT[who],.8)}"/></g>'
        if who == "ned": g += f'<g filter="url(#rough)"><rect x="-72" y="-30" width="22" height="46" rx="10" fill="{hr}"/><rect x="50" y="-30" width="22" height="46" rx="10" fill="{hr}"/></g>'
    elif style == "poly":
        g += facet_ellipse(0, 0, 62, 66, sk, seed)
        if who == "mia": g += facet_ellipse(0, -30, 70, 44, hr, seed + 3, 9) + poly([(-60, -8), (-72, 46), (-48, 30), (-46, -6)], shade(hr, .8)) + poly([(60, -8), (72, 46), (48, 30), (46, -6)], shade(hr, .7))
        if who == "leo": g += poly([(-64, -12), (-46, -62), (0, -76), (46, -62), (64, -12), (0, -34)], SHIRT[who]) + poly([(-6, -34), (62, -24), (74, -14), (0, -14)], shade(SHIRT[who], .75))
        if who == "ned": g += poly([(-62, -4), (-76, -34), (-58, -48), (-52, -10)], hr) + poly([(62, -4), (76, -34), (58, -48), (52, -10)], shade(hr, .85))
    elif style == "clay":
        g += f'<ellipse cx="0" cy="70" rx="48" ry="10" fill="#000" opacity=".12"/><ellipse rx="66" ry="64" fill="url(#clay_{who})"/><ellipse cx="-26" cy="-34" rx="22" ry="12" fill="#fff" opacity=".28" transform="rotate(-25 -26 -34)"/>'
        if who == "mia": g += f'<ellipse cy="-38" rx="70" ry="36" fill="url(#clayhair_{who})"/><ellipse cx="-62" cy="10" rx="16" ry="30" fill="{hr}"/><ellipse cx="62" cy="10" rx="16" ry="30" fill="{hr}"/>'
        if who == "leo": g += f'<path d="M-66,-10 Q-66,-72 0,-72 Q66,-72 66,-10 Z" fill="url(#clayhair_{who})"/><ellipse cx="38" cy="-18" rx="40" ry="10" fill="{shade(SHIRT[who],.8)}"/>'
        if who == "ned": g += f'<ellipse cx="-64" cy="-6" rx="14" ry="24" fill="{hr}"/><ellipse cx="64" cy="-6" rx="14" ry="24" fill="{hr}"/>'
    else:
        p = smooth(wob(60, 14, 0.06, seed)); g += f'<path d="{p}" fill="#fbf3e0" stroke="#1c1c1c" stroke-width="3.4"/>'
        g += "".join(f'<line x1="{x}" y1="{y}" x2="{x+16}" y2="{y-12}" stroke="#1c1c1c" stroke-width="1.3" opacity=".55"/>' for x, y in [(18, 40), (26, 30), (34, 22), (10, 50), (-2, 54)])
        if who == "mia": g += f'<path d="M-62,-6 Q-60,-64 0,-62 Q62,-64 60,-6 L50,24 Q42,-30 0,-32 Q-42,-30 -50,24Z" fill="#1c1c1c"/>'
        if who == "leo": g += f'<path d="M-60,-14 Q-56,-66 0,-66 Q56,-66 60,-14 Z" fill="#1c1c1c"/><path d="M0,-30 Q50,-34 74,-18" stroke="#1c1c1c" stroke-width="6" fill="none"/>'
        if who == "ned": g += f'<path d="M-58,-6 Q-74,-34 -52,-50" stroke="#1c1c1c" stroke-width="2.6" fill="none"/><path d="M58,-6 Q74,-34 52,-50" stroke="#1c1c1c" stroke-width="2.6" fill="none"/>'
    g += nose(style, who) + eyes(style, who, y=-8) + mouth(style, 30, mood) + brows(mood)
    if who == "mia":
        g += f'<g transform="translate(-44,-58) rotate(-18)"><path d="M0,0 L-22,-12 L-22,12Z M0,0 L22,-12 L22,12Z" fill="#e8505a" stroke="{"#2a1c14" if style=="bean" else "none"}" stroke-width="4"/><circle r="6" fill="#b82a3a"/></g>'
    if who == "ned":
        g += f'<g fill="none" stroke="{"#2a1c14" if style!="paper" else "#5a4a3a"}" stroke-width="4"><circle cx="-22" cy="-8" r="17"/><circle cx="22" cy="-8" r="17"/><path d="M-5,-8 L5,-8"/></g>'
        mc = "#e8e4dc" if style != "ink" else "#1c1c1c"
        g += f'<path d="M-30,20 Q-14,10 0,18 Q14,10 30,20 Q14,34 0,26 Q-14,34 -30,20Z" fill="{mc}" stroke="{"#2a1c14" if style=="bean" else "none"}" stroke-width="3"/>'
    return g
def body(style, who):
    sh = SHIRT[who]; sk = SKIN[who]; pants = {"mia": "#4a4a8a", "leo": "#5a4a3a", "ned": "#7a6a4a"}.get(who, "#444")
    if style == "bean":
        return f'<path d="M-6,0 L-6,70 M6,0 L6,70" stroke="#2a1c14" stroke-width="8"/><rect x="-34" y="-4" width="68" height="84" rx="22" fill="{sh}" stroke="#2a1c14" stroke-width="6"/><path d="M-34,40 Q-70,60 -78,100 M34,40 Q70,60 78,100" stroke="#2a1c14" stroke-width="8" fill="none" stroke-linecap="round"/><path d="M-18,80 L-18,170 M18,80 L18,170" stroke="#2a1c14" stroke-width="9" stroke-linecap="round"/><ellipse cx="-22" cy="176" rx="20" ry="10" fill="{pants}" stroke="#2a1c14" stroke-width="5"/><ellipse cx="22" cy="176" rx="20" ry="10" fill="{pants}" stroke="#2a1c14" stroke-width="5"/>'
    if style == "paper":
        return f'<g filter="url(#rough)"><rect x="-44" y="-6" width="88" height="96" rx="18" fill="{sh}"/><rect x="-44" y="60" width="88" height="30" fill="{shade(sh,.88)}"/><rect x="-74" y="4" width="26" height="84" rx="13" fill="{sk}"/><rect x="48" y="4" width="26" height="84" rx="13" fill="{sk}"/><rect x="-34" y="88" width="30" height="82" rx="8" fill="{pants}"/><rect x="4" y="88" width="30" height="82" rx="8" fill="{pants}"/><rect x="-42" y="164" width="40" height="18" rx="9" fill="#3a2a1c"/><rect x="2" y="164" width="40" height="18" rx="9" fill="#3a2a1c"/></g>'
    if style == "poly":
        return poly([(-42, -4), (42, -4), (50, 90), (-50, 90)], sh) + poly([(-42, -4), (0, -4), (-6, 90), (-50, 90)], shade(sh, .8)) + poly([(-42, 2), (-74, 20), (-82, 96), (-56, 96), (-46, 40)], shade(sk, .9)) + poly([(42, 2), (74, 20), (82, 96), (56, 96), (46, 40)], shade(sk, .8)) + poly([(-40, 90), (-4, 90), (-8, 170), (-38, 170)], pants) + poly([(4, 90), (40, 90), (38, 170), (8, 170)], shade(pants, .8)) + poly([(-46, 170), (-4, 170), (-2, 186), (-52, 186)], "#3a2a1c") + poly([(4, 170), (46, 170), (52, 186), (2, 186)], "#2a1c14")
    if style == "clay":
        return f'<ellipse cx="0" cy="186" rx="70" ry="10" fill="#000" opacity=".12"/><rect x="-40" y="-8" width="80" height="106" rx="40" fill="url(#claysh_{who})"/><rect x="-72" y="6" width="30" height="76" rx="15" fill="{sk}"/><rect x="42" y="6" width="30" height="76" rx="15" fill="{sk}"/><rect x="-36" y="90" width="32" height="84" rx="16" fill="{pants}"/><rect x="4" y="90" width="32" height="84" rx="16" fill="{pants}"/><ellipse cx="-24" cy="176" rx="26" ry="14" fill="#3a2a1c"/><ellipse cx="24" cy="176" rx="26" ry="14" fill="#3a2a1c"/><ellipse cx="-14" cy="20" rx="12" ry="26" fill="#fff" opacity=".18"/>'
    return f'<path d="M-22,0 L-26,96 L26,96 L22,0" fill="{"#fbf3e0"}" stroke="#1c1c1c" stroke-width="3"/><path d="M-22,0 L-60,70 M22,0 L60,70" stroke="#1c1c1c" stroke-width="3" fill="none"/><path d="M-14,96 L-20,180 M14,96 L20,180" stroke="#1c1c1c" stroke-width="3.4"/><path d="M-30,184 Q-20,170 -4,184 Z M30,184 Q20,170 4,184Z" fill="#1c1c1c"/>'+"".join(f'<line x1="{x}" y1="{y}" x2="{x+14}" y2="{y-14}" stroke="#1c1c1c" stroke-width="1.2" opacity=".5"/>' for x, y in [(-16, 30), (-16, 50), (-18, 70), (-10, 86)])+f'<path d="M-22,0 L22,0 L26,40 L-26,40Z" fill="{sh}" opacity=".85" stroke="#1c1c1c" stroke-width="2.4"/>'
def cat_head(style, seed):
    c = SKIN["pip"]; g = ""
    if style == "bean": g = f'<path d="M-52,-30 L-44,-74 L-14,-50Z M52,-30 L44,-74 L14,-50Z" fill="{c}" stroke="#2a1c14" stroke-width="5"/><circle r="58" fill="{c}" stroke="#2a1c14" stroke-width="6"/>'
    elif style == "paper": g = f'<g filter="url(#rough)"><path d="M-54,-24 L-48,-78 L-12,-46Z M54,-24 L48,-78 L12,-46Z" fill="{shade(c,.85)}"/><rect x="-58" y="-52" width="116" height="108" rx="42" fill="{c}"/></g>'
    elif style == "poly": g = poly([(-52, -28), (-46, -80), (-10, -48)], shade(c, .8)) + poly([(52, -28), (46, -80), (10, -48)], shade(c, .7)) + facet_ellipse(0, 0, 58, 54, c, seed)
    elif style == "clay": g = f'<ellipse cx="0" cy="62" rx="46" ry="9" fill="#000" opacity=".12"/><ellipse cx="-40" cy="-46" rx="20" ry="26" fill="{shade(c,.85)}" transform="rotate(-20 -40 -46)"/><ellipse cx="40" cy="-46" rx="20" ry="26" fill="{shade(c,.8)}" transform="rotate(20 40 -46)"/><ellipse rx="62" ry="54" fill="url(#clay_pip)"/><ellipse cx="-22" cy="-30" rx="18" ry="9" fill="#fff" opacity=".28"/>'
    else: g = f'<path d="M-50,-26 L-44,-76 L-12,-46 M50,-26 L44,-76 L12,-46" fill="#fbf3e0" stroke="#1c1c1c" stroke-width="3"/><path d="{smooth(wob(56,12,0.05,seed))}" fill="#fbf3e0" stroke="#1c1c1c" stroke-width="3.4"/><path d="M-40,-30 l14,-14 M-30,-30 l14,-14 M30,-30 l14,-14" stroke="#1c1c1c" stroke-width="2"/>'
    g += eyes(style, "pip", y=-6, dx=20) + f'<path d="M-6,12 L6,12 L0,20Z" fill="{"#e8808a" if style!="ink" else "#1c1c1c"}"/>' + mouth(style, 26)
    g += '<g stroke="%s" stroke-width="2.4" opacity=".75">' % ("#fff" if style in ("clay", "poly") else "#2a1c14") + '<path d="M-26,18 L-70,10 M-26,24 L-70,28 M26,18 L70,10 M26,24 L70,28"/></g>'
    return g
def cat_body(style):
    c = SKIN["pip"]
    if style == "bean": return f'<path d="M60,40 Q110,10 96,-30" stroke="#2a1c14" stroke-width="14" fill="none" stroke-linecap="round"/><path d="M60,40 Q110,10 96,-30" stroke="{c}" stroke-width="7" fill="none" stroke-linecap="round"/><ellipse cx="0" cy="40" rx="72" ry="44" fill="{c}" stroke="#2a1c14" stroke-width="6"/><path d="M-40,76 L-40,100 M-14,80 L-14,102 M20,80 L20,102 M46,76 L46,100" stroke="#2a1c14" stroke-width="12" stroke-linecap="round"/>'
    if style == "paper": return f'<g filter="url(#rough)"><rect x="60" y="-20" width="20" height="80" rx="10" fill="{shade(c,.85)}" transform="rotate(25 70 20)"/><rect x="-72" y="2" width="144" height="84" rx="40" fill="{c}"/><rect x="-54" y="70" width="24" height="40" rx="8" fill="{shade(c,.88)}"/><rect x="30" y="70" width="24" height="40" rx="8" fill="{shade(c,.88)}"/></g>'
    if style == "poly": return poly([(60, 40), (110, 0), (120, 14), (74, 60)], shade(c, .75)) + poly([(-72, 20), (-40, -6), (40, -6), (72, 20), (66, 84), (-66, 84)], c) + poly([(-72, 20), (-40, -6), (-10, 84), (-66, 84)], shade(c, .8)) + poly([(-50, 84), (-26, 84), (-28, 110), (-54, 110)], shade(c, .7)) + poly([(26, 84), (50, 84), (54, 110), (28, 110)], shade(c, .6))
    if style == "clay": return f'<ellipse cx="0" cy="110" rx="82" ry="10" fill="#000" opacity=".12"/><path d="M60,50 Q116,30 100,-20" stroke="{shade(c,.85)}" stroke-width="22" fill="none" stroke-linecap="round"/><ellipse cx="0" cy="44" rx="76" ry="50" fill="url(#clay_pip)"/><ellipse cx="-34" cy="100" rx="18" ry="14" fill="{shade(c,.9)}"/><ellipse cx="34" cy="100" rx="18" ry="14" fill="{shade(c,.85)}"/>'
    return f'<path d="M60,40 Q110,20 96,-24" stroke="#1c1c1c" stroke-width="3.4" fill="none"/><path d="M-66,30 Q-40,-4 20,2 Q70,10 70,50 Q66,84 0,86 Q-66,84 -66,30Z" fill="#fbf3e0" stroke="#1c1c1c" stroke-width="3.2"/><path d="M-40,84 L-44,112 M-16,86 L-18,112 M24,86 L26,112 M48,80 L52,110" stroke="#1c1c1c" stroke-width="3.4"/>' + "".join(f'<line x1="{x}" y1="{y}" x2="{x+14}" y2="{y-14}" stroke="#1c1c1c" stroke-width="1.2" opacity=".5"/>' for x, y in [(-30, 70), (-14, 72), (4, 74), (22, 72)])
def character(style, who, x, y, seed):
    if who == "pip": return f'<g transform="translate({x},{y+96}) scale(1.3)">{cat_body(style)}<g transform="translate(-34,-10)">{cat_head(style, seed)}</g></g>'
    return f'<g transform="translate({x},{y+38}) scale(1.2)"><g transform="translate(0,52)">{body(style, who)}</g><g transform="translate(0,-30)">{head(style, who, seed)}</g></g>'
# ---------------------------------------------------------------- boards
STY = {
 "bean": dict(title="1  BEAN TOON  (2D, our house style)", sub="Round cream head, thick dark outline, thin stick limbs, dot eyes, one-line mouth", bg="#efe2c4", ink="#2a1c14", pal=["#f6e8d0", "#e8505a", "#3a86c8", "#6a9a58", "#e8c84a", "#2a1c14"], notes=["Head = perfect circle with a shaded rim", "6 px outline on everything, thin limbs", "Tiny dot eyes, mouth is one curve", "Hair = brush-stroke shape, one flat colour", "Best for: fast, funny, readable at phone size"]),
 "paper": dict(title="2  PAPER CUT  (2D, layered cut-outs)", sub="Rounded-square heads, torn edges, soft drop shadows, felt/paper layers", bg="#dfe8d8", ink="#3a4a3a", pal=["#f2d4b0", "#d8604e", "#4a8ac0", "#7aa860", "#f0c85a", "#5a4a3a"], notes=["Heads and bodies = rounded rectangles", "Rough torn edge + drop shadow on every layer", "Round felt eyes with white, wide red mouth", "Colours are matte, 5-6 per character", "Best for: gentle, storybook, kids-friendly tone"]),
 "poly": dict(title="3  LOW-POLY 3D  (faceted)", sub="Visible triangles, flat shading from one light, chunky blocky limbs, diamond eyes", bg="#cfdcec", ink="#1c2a3a", pal=["#f0cfb0", "#e0505a", "#3a7ac0", "#5a9a68", "#e8c050", "#2a3a4a"], notes=["Every surface is triangles lit from top-left", "Diamond eyes, angular mouth", "Blocky body parts, hard silhouettes", "Same look as our elephant video", "Best for: animals, vehicles, mechanical stories"]),
 "clay": dict(title="4  CLAY 3D  (soft, chunky)", sub="Huge round heads, capsule bodies, glossy highlights, soft contact shadows, no outlines", bg="#f2d8dc", ink="#4a2a2a", pal=["#f6d8bc", "#e8606a", "#4a90d0", "#78b068", "#f0c860", "#4a3a2a"], notes=["Everything is a soft capsule or ball", "Glossy highlight on every head", "Big glossy eyes with a white spark", "No outline, shadows do the work", "Best for: cute, emotional, close-up stories"]),
 "ink": dict(title="5  INK SKETCH  (2D, hand drawn)", sub="Tall thin bodies, wobbly pen lines, crosshatch shading, big noses, one accent colour", bg="#f6efdd", ink="#1c1c1c", pal=["#fbf3e0", "#1c1c1c", "#c8402e", "#6a6a6a", "#d8c8a0", "#f6efdd"], notes=["Lines wobble like a real pen", "Crosshatch on the shadow side only", "Tiny dot eyes, big expressive nose", "Black + paper + ONE accent (red)", "Best for: history, mystery, serious true stories"]),
}
def defs():
    d = '<defs><filter id="rough" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency="0.05" numOctaves="3" seed="4" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="5"/><feDropShadow dx="4" dy="6" stdDeviation="3" flood-opacity=".28"/></filter>'
    for who in ("mia", "leo", "ned", "pip"):
        sk = SKIN[who]; d += f'<radialGradient id="clay_{who}" cx="35%" cy="28%" r="80%"><stop offset="0" stop-color="{shade(sk,1.1)}"/><stop offset=".6" stop-color="{sk}"/><stop offset="1" stop-color="{shade(sk,.78)}"/></radialGradient>'
        d += f'<radialGradient id="clayhair_{who}" cx="35%" cy="25%" r="80%"><stop offset="0" stop-color="{shade(HAIR[who] if who!="leo" else SHIRT[who],1.25)}"/><stop offset="1" stop-color="{shade(HAIR[who] if who!="leo" else SHIRT[who],.7)}"/></radialGradient>'
        d += f'<radialGradient id="claysh_{who}" cx="30%" cy="25%" r="90%"><stop offset="0" stop-color="{shade(SHIRT[who],1.2)}"/><stop offset="1" stop-color="{shade(SHIRT[who],.72)}"/></radialGradient>'
    return d + "</defs>"
def face_row(style, who):
    out = ""
    for i, mood in enumerate(["happy", "sad", "shock", "angry", "smug"]):
        out += f'<g transform="translate({130 + i * 150},0) scale(.72)">{head(style, who, 7 + i, mood)}</g><text x="{130 + i * 150}" y="62" text-anchor="middle" font-family="Arial" font-size="15" fill="#555">{mood}</text>'
    return out
def board(key):
    s = STY[key]; svg = f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}">{defs()}<rect width="{W}" height="{H}" fill="{s["bg"]}"/>'
    if key == "ink": svg += "".join(f'<line x1="0" y1="{y}" x2="{W}" y2="{y}" stroke="#1c1c1c" stroke-opacity=".05"/>' for y in range(40, H, 28))
    svg += f'<text x="60" y="84" font-family="Lilita One, Arial Black, sans-serif" font-size="56" fill="{s["ink"]}">{s["title"]}</text><text x="60" y="124" font-family="Arial, sans-serif" font-size="24" fill="{s["ink"]}" opacity=".8">{s["sub"]}</text>'
    names = [("mia", "MIA  (girl, bob + bow)"), ("leo", "LEO  (boy, cap)"), ("ned", "NED  (glasses, moustache)"), ("pip", "PIP  (cat)")]
    for i, (who, label) in enumerate(names):
        cx = 215 + i * 350
        svg += f'<rect x="{cx-165}" y="150" width="330" height="520" rx="26" fill="#fff" opacity="{0.35 if key!="ink" else 0.5}"/>' + character(key, who, cx, 260, 3 + i) + f'<text x="{cx}" y="640" text-anchor="middle" font-family="Arial, sans-serif" font-weight="700" font-size="20" fill="{s["ink"]}">{label}</text>'
    svg += f'<text x="60" y="716" font-family="Arial, sans-serif" font-weight="700" font-size="22" fill="{s["ink"]}">EXPRESSIONS</text><g transform="translate(50,820)">{face_row(key, "mia")}</g>'
    svg += f'<g transform="translate(860,770)"><text x="0" y="-30" font-family="Arial, sans-serif" font-weight="700" font-size="22" fill="{s["ink"]}">PALETTE</text>' + "".join(f'<rect x="{i*92}" y="-8" width="80" height="60" rx="12" fill="{c}" stroke="{s["ink"]}" stroke-opacity=".35"/>' for i, c in enumerate(s["pal"])) + '</g>'
    svg += f'<g transform="translate(860,860)"><text x="0" y="0" font-family="Arial, sans-serif" font-weight="700" font-size="22" fill="{s["ink"]}">RULES</text>' + "".join(f'<text x="0" y="{30+i*24}" font-family="Arial, sans-serif" font-size="18" fill="{s["ink"]}">- {n}</text>' for i, n in enumerate(s["notes"])) + '</g></svg>'
    return svg
os.makedirs("svg", exist_ok=True)
for k in STY: open(f"svg/{k}.svg", "w").write(board(k))
print("svg ok")
