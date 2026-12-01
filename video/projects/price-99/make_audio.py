"""Price short: sound effects + upbeat shop-pop bed (numpy/scipy; helpers reused from the Eiffel audio script). Writes public/price/*.wav"""
import os
HERE = os.path.dirname(os.path.abspath(__file__))
src = open(os.path.join(HERE, "..", "eiffel-con", "make_audio.py")).read()
exec(src[: src.index("# ---------- whoosh")].replace('"eiffel"', '"price"'))
exec(src[src.index("# ---------- whoosh"): src.index("# ---------- slam")])
exec(src[src.index("# ---------- email click"): src.index("# ---------- police whistle")])
exec(src[src.index("# ---------- ta-ding"): src.index("# ---------- music bed")])
d = 0.28; t = T(d); b = np.sin(2 * np.pi * 1850 * t) * np.clip(t / 0.004, 0, 1) * np.clip((d - t) / 0.03, 0, 1); write("beep", norm(reverb(b, 0.25, 0.08), 0.5))
d = 1.2; t = T(d); dr = bp(noise(d), 500, 3000) * np.exp(-t * 14) * 0.5; bl = sum(a * np.sin(2 * np.pi * f * t) * np.exp(-t * dec) for f, a, dec in [(2093, 1, 4), (3136, 0.5, 5), (4186, 0.3, 7)]); bl *= np.clip(t / 0.002, 0, 1); write("cha", norm(reverb(dr + bl * 0.6, 0.5, 0.15), 0.6))
d = 0.12; t = T(d); tk = bp(noise(d), 1500, 6000) * np.exp(-t * 120) + np.sin(2 * np.pi * 900 * t) * np.exp(-t * 90) * 0.5; write("tick", norm(tk, 0.5))
d = 1.6; t = T(d); ch = np.zeros(len(t))
for st, f in [(0.0, 784), (0.28, 659)]: i = int(st * SR); tt = t[: len(t) - i]; ch[i:] += np.sin(2 * np.pi * f * tt) * np.exp(-tt * 3.2) * np.clip(tt / 0.004, 0, 1)
write("chime", norm(reverb(ch, 0.9, 0.3), 0.5))
d = 1.1; t = T(d); sg = bp(noise(d), 500, 2500) * np.sin(np.pi * np.clip(t / d, 0, 1)) ** 1.5; write("sigh", norm(sg, 0.4))
# fabric swish (hangers / price tags swinging)
d = 0.5; t = T(d); sw = hpf(lpf(noise(d), 5000), 700) * np.sin(np.pi * np.clip(t / d, 0, 1)) ** 2 * 0.7; sw += np.sin(2 * np.pi * 2400 * t) * np.exp(-t * 30) * 0.05; write("swish", norm(reverb(sw, 0.3, 0.1), 0.45))
# heartbeat thump
d = 0.6; t = T(d); hb = np.zeros(len(t))
for st in (0.0, 0.2): i = int(st * SR); tt = t[: len(t) - i]; hb[i:] += np.sin(2 * np.pi * (70 * np.exp(-tt * 10) + 45) * tt) * np.exp(-tt * 14)
write("beat", norm(lpf(hb, 300), 0.8))
# sparkle ding up
d = 1.0; t = T(d); sp = np.zeros(len(t))
for k, f in enumerate([1568, 1976, 2349, 3136]): i = int(k * 0.06 * SR); tt = t[: len(t) - i]; sp[i:] += np.sin(2 * np.pi * f * tt) * np.exp(-tt * 7) * 0.5
write("sparkle", norm(reverb(sp, 0.6, 0.25), 0.5))
# pop (sticker / badge)
d = 0.25; t = T(d); pp = np.sin(2 * np.pi * (500 + 900 * np.exp(-t * 40)) * t) * np.exp(-t * 28); write("pop", norm(pp, 0.6))
# crowd murmur swell + happy gasp
d = 2.0; t = T(d); cm = bp(noise(d), 200, 1200, 2) * np.sin(np.pi * np.clip(t / d, 0, 1)) ** 1.5; write("crowd", norm(cm, 0.4))
d = 0.5; t = T(d); gs = bp(noise(d), 600, 3000) * np.sin(np.pi * np.clip(t / d, 0, 1)) ** 1.4; write("gasp", norm(gs, 0.5))
d = 12.0; t = T(d); am = bp(noise(d), 150, 700, 2) * (0.5 + 0.5 * np.sin(2 * np.pi * 0.13 * t)) + hpf(lpf(noise(d), 4000), 2000) * 0.03; write("amb", norm(am, 0.3))
# bed: bright shop-pop, C major 118 bpm
bpm = 118; beat = 60 / bpm; DUR = 75.0; N = int(DUR * SR); bed = np.zeros(N); mf = lambda m: 440 * 2 ** ((m - 69) / 12)
prog = [(48, [60, 64, 67]), (45, [57, 60, 64]), (41, [57, 60, 65]), (43, [55, 59, 62])]
def add(x, i):
    j = min(len(x), N - i)
    if j > 0: bed[i:i + j] += x[:j]
for b in range(int(DUR / (beat * 4))):
    bass, chord = prog[b % 4]
    for k in range(4):
        note = bass + [0, 0, 7, 0][k]; d = beat * 0.45; tt = T(d); add(lpf(np.sin(2 * np.pi * mf(note) * tt) * np.exp(-tt * 7) * np.clip(tt / 0.004, 0, 1), 800) * 0.6, int((b * 4 + k) * beat * SR))
    for k in (0.5, 1.5, 2.5, 3.5):
        i = int((b * 4 + k) * beat * SR); tt = T(0.25)
        for nt in chord: f0 = mf(nt + 12); x = np.sin(2 * np.pi * f0 * tt) * np.exp(-tt * 16) * np.clip(tt / 0.002, 0, 1) * 0.08; add(lpf(x, 4500), i)
    for k in range(8): i = int((b * 4 + k * 0.5) * beat * SR); m = int(0.04 * SR); add(hpf(noise(0.04), 6000) * np.exp(-np.arange(m) / (0.01 * SR)) * (0.04 if k % 2 else 0.025), i)
bed = reverb(bed, 0.6, 0.15)[:N]; bed = norm(bed, 0.55); bed[: int(1.0 * SR)] *= np.linspace(0, 1, int(1.0 * SR)); bed[-int(3 * SR):] *= np.linspace(1, 0, int(3 * SR)); write("bed", bed)
print("ok")
