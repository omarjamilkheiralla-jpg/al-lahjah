"""Supermarket short: music bed + sound effects (numpy/scipy synthesis, helpers reused from the Eiffel audio script). Writes public/store/*.wav"""
import os
HERE = os.path.dirname(os.path.abspath(__file__))
src = open(os.path.join(HERE, "..", "eiffel-con", "make_audio.py")).read()
exec(src[: src.index("# ---------- whoosh")].replace('"eiffel"', '"store"'))
exec(src[src.index("# ---------- whoosh"): src.index("# ---------- slam")])
exec(src[src.index("# ---------- email click"): src.index("# ---------- police whistle")])
exec(src[src.index("# ---------- ta-ding"): src.index("# ---------- music bed")])
# scanner beep (two quick high tones)
d = 0.28; t = T(d); b = np.sin(2 * np.pi * 1850 * t) * np.clip(t / 0.004, 0, 1) * np.clip((d - t) / 0.03, 0, 1); write("beep", norm(reverb(b, 0.25, 0.08), 0.5))
# error buzz
d = 0.7; t = T(d); eb = (np.sign(np.sin(2 * np.pi * 150 * t)) * 0.5 + np.sin(2 * np.pi * 300 * t) * 0.3) * np.clip((d - t) / 0.08, 0, 1) * np.clip(t / 0.01, 0, 1); write("error", norm(reverb(lpf(eb, 2500), 0.3, 0.1), 0.55))
# register cha-ching: drawer slide + bell
d = 1.2; t = T(d); dr = bp(noise(d), 500, 3000) * np.exp(-t * 14) * 0.5; bl = sum(a * np.sin(2 * np.pi * f * t) * np.exp(-t * dec) for f, a, dec in [(2093, 1, 4), (3136, 0.5, 5), (4186, 0.3, 7)]); bl *= np.clip(t / 0.002, 0, 1); write("cha", norm(reverb(dr + bl * 0.6, 0.5, 0.15), 0.6))
# automatic door chime (two soft notes)
d = 1.6; t = T(d); ch = np.zeros(len(t))
for st, f in [(0.0, 784), (0.28, 659)]:
    i = int(st * SR); tt = t[: len(t) - i]; ch[i:] += np.sin(2 * np.pi * f * tt) * np.exp(-tt * 3.2) * np.clip(tt / 0.004, 0, 1)
write("chime", norm(reverb(ch, 0.9, 0.3), 0.5))
# shopping cart wheel rattle + squeak
d = 2.0; t = T(d); rt = np.zeros(len(t))
for k in range(int(d * 22)):
    i = int((k / 22 + rng.uniform(0, 0.01)) * SR); m = int(0.02 * SR)
    if i + m < len(rt): rt[i:i + m] += bp(noise(0.02), 800, 5000) * np.exp(-np.arange(m) / (0.005 * SR)) * rng.uniform(0.3, 1)
sq = np.sin(2 * np.pi * (1500 + 400 * np.sin(2 * np.pi * 3 * t)) * t) * 0.07 * np.clip(t / 0.3, 0, 1) * np.clip((d - t) / 0.4, 0, 1)
write("cart", norm(reverb(lpf(rt, 7000) + sq, 0.4, 0.12), 0.45))
# sigh: breath noise
d = 1.1; t = T(d); sg = bp(noise(d), 500, 2500) * np.sin(np.pi * np.clip(t / d, 0, 1)) ** 1.5; write("sigh", norm(sg, 0.4))
# clock tick
d = 0.12; t = T(d); tk = bp(noise(d), 1500, 6000) * np.exp(-t * 120) + np.sin(2 * np.pi * 900 * t) * np.exp(-t * 90) * 0.5; write("tick", norm(tk, 0.5))
# turn signal tick-tock
d = 0.4; t = T(d); ts = np.zeros(len(t))
for st, f in [(0.0, 1400), (0.2, 1000)]: i = int(st * SR); tt = t[: len(t) - i]; ts[i:] += np.sin(2 * np.pi * f * tt) * np.exp(-tt * 70) + bp(noise(0.4), 1000, 4000)[: len(tt)] * np.exp(-tt * 100) * 0.4
write("turn", norm(ts, 0.45))
# paper bag crinkle
d = 1.0; t = T(d); cr = np.zeros(len(t))
for k in range(40):
    i = int(rng.uniform(0, 0.9) * SR); m = int(0.02 * SR); cr[i:i + m] += hpf(noise(0.02), 2500) * np.exp(-np.arange(m) / (0.005 * SR)) * rng.uniform(0.3, 1)
write("bag", norm(reverb(cr, 0.3, 0.1), 0.5))
# belt hum loop
d = 8.0; t = T(d); bh = lpf(noise(d), 300, 2) * 0.6 + np.sin(2 * np.pi * 62 * t) * 0.25 + np.sin(2 * np.pi * 124 * t) * 0.08; write("belt", norm(bh, 0.28))
# store ambience: quiet room tone with far chatter swells
d = 12.0; t = T(d); am = bp(noise(d), 150, 700, 2) * (0.5 + 0.5 * np.sin(2 * np.pi * 0.13 * t)) + hpf(lpf(noise(d), 4000), 2000) * 0.03; write("amb", norm(am, 0.3))
# traffic light click + engine idle for the dashboard
d = 6.0; t = T(d); en = (np.sin(2 * np.pi * 48 * t * (1 + 0.01 * np.sin(2 * np.pi * 7 * t))) * 0.5 + lpf(noise(d), 200, 2) * 0.4); write("idle", norm(en, 0.3))
# music bed: light comic pizzicato, C major, 112 bpm
bpm = 112; beat = 60 / bpm; DUR = 70.0; N = int(DUR * SR); bed = np.zeros(N); mf = lambda m: 440 * 2 ** ((m - 69) / 12)
prog = [(48, [60, 64, 67]), (53, [60, 65, 69]), (55, [59, 62, 67]), (48, [60, 64, 67])]
def add(x, i):
    j = min(len(x), N - i)
    if j > 0: bed[i:i + j] += x[:j]
for b in range(int(DUR / (beat * 4))):
    bass, chord = prog[b % 4]
    for k in range(4):
        note = bass + [0, 7, 0, 4][k]; d = beat * 0.5; tt = T(d); add(lpf(np.sin(2 * np.pi * mf(note) * tt) * np.exp(-tt * 8) * np.clip(tt / 0.004, 0, 1), 800) * 0.6, int((b * 4 + k) * beat * SR))
    for k in (0.5, 1.5, 2.5, 3.5):
        i = int((b * 4 + k) * beat * SR); tt = T(0.3)
        for nt in chord: f0 = mf(nt + 12); x = np.sin(2 * np.pi * f0 * tt) * np.exp(-tt * 14) * np.clip(tt / 0.002, 0, 1) * 0.08; add(lpf(x, 4500), i)
    for k in range(8): i = int((b * 4 + k * 0.5) * beat * SR); m = int(0.04 * SR); add(hpf(noise(0.04), 6000) * np.exp(-np.arange(m) / (0.01 * SR)) * 0.03, i)
bed = reverb(bed, 0.7, 0.15)[:N]; bed = norm(bed, 0.55); bed[: int(1.2 * SR)] *= np.linspace(0, 1, int(1.2 * SR)); bed[-int(3 * SR):] *= np.linspace(1, 0, int(3 * SR)); write("bed", bed)
print("ok")
