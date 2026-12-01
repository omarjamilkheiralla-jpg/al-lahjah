"""Station short: cinematic koto + pad score and Japanese rural-rail sound effects (numpy/scipy). Writes public/japan/*.wav"""
import os
HERE = os.path.dirname(os.path.abspath(__file__))
src = open(os.path.join(HERE, "..", "eiffel-con", "make_audio.py")).read()
exec(src[: src.index("# ---------- whoosh")].replace('"eiffel"', '"japan"'))
exec(src[src.index("# ---------- whoosh"): src.index("# ---------- slam")])
exec(src[src.index("# ---------- ta-ding"): src.index("# ---------- music bed")])
def pluck(f, d, bright=0.5):
    n = int(d * SR); N = max(2, int(SR / f)); buf = rng.uniform(-1, 1, N); out = np.zeros(n); k = 0
    for i in range(n):
        out[i] = buf[k]; buf[k] = (buf[k] + buf[(k + 1) % N]) * (0.5 * (0.996 - 0.01 * (1 - bright))); k = (k + 1) % N
    return out
mf = lambda m: 440 * 2 ** ((m - 69) / 12)
# railcar horn (JR style two-tone)
d = 1.6; t = T(d); env = np.clip(t / 0.05, 0, 1) * np.clip((d - t) / 0.4, 0, 1); hn = (np.sin(2 * np.pi * 370 * t) + np.sin(2 * np.pi * 466 * t) + 0.4 * np.sin(2 * np.pi * 740 * t)) * env * 0.5; write("horn", norm(reverb(lpf(hn, 3500), 1.4, 0.4), 0.55))
# diesel railcar idle (loopable 6 s) + rail clacks
d = 6.0; t = T(d); id_ = lpf(noise(d), 240, 3) * 0.7 + np.sin(2 * np.pi * 46 * t * (1 + 0.004 * np.sin(2 * np.pi * 9 * t))) * 0.5 + np.sin(2 * np.pi * 92 * t) * 0.18; write("idle", norm(id_, 0.4))
d = 8.0; t = T(d); cl = np.zeros(len(t))
for k in range(int(d * 3.2)):
    for j, off in enumerate((0.0, 0.11)):
        i = int((k / 3.2 + off) * SR); m = int(0.05 * SR)
        if i + m < len(cl): cl[i:i + m] += bp(noise(0.05), 250, 2200) * np.exp(-np.arange(m) / (0.012 * SR)) * (0.8 if j == 0 else 0.5)
write("clack", norm(reverb(cl + lpf(noise(d), 300, 2) * 0.15, 0.4, 0.12), 0.5))
# arrival: brake squeal + air hiss
d = 3.2; t = T(d); sq = np.sin(2 * np.pi * (1800 - 500 * t / d) * t) * 0.18 * np.clip(t / 0.4, 0, 1) * np.clip((d - t) / 0.8, 0, 1) + hpf(noise(d), 3000) * 0.08 * np.clip(t / 1.2, 0, 1); hs = hpf(lpf(noise(1.0), 9000), 2000) * np.exp(-np.arange(int(SR)) / (0.4 * SR)); sq[int(1.6 * SR): int(2.6 * SR)] += hs[: int(SR)] * 0.5; write("brake", norm(reverb(sq, 0.7, 0.25), 0.5))
# train passing by (doppler-ish rumble)
d = 5.0; t = T(d); ps = lpf(noise(d), 500, 3) * np.sin(np.pi * np.clip(t / d, 0, 1)) ** 2 * 1.2 + bp(noise(d), 600, 3500) * np.sin(np.pi * np.clip(t / d, 0, 1)) ** 3 * 0.3; write("pass", norm(reverb(ps, 0.6, 0.2), 0.7))
# level-crossing bell (kan kan kan)
d = 4.0; t = T(d); bl = np.zeros(len(t))
for k in range(int(d * 2.5)):
    i = int(k * 0.4 * SR); tt = t[: len(t) - i]
    for pr, pa, dec in [(1, 1, 9), (2.4, 0.4, 14), (3.9, 0.2, 20)]: bl[i:] += np.sin(2 * np.pi * 1180 * pr * tt) * np.exp(-tt * dec) * pa * np.clip(tt / 0.001, 0, 1)
write("bell", norm(reverb(bl, 0.5, 0.15), 0.4))
# station jingle (gentle pentatonic, 5 notes)
d = 3.6; t = T(d); jn = np.zeros(len(t))
for st, nt in [(0.0, 74), (0.3, 77), (0.6, 79), (0.95, 81), (1.4, 79)]:
    i = int(st * SR); tt = t[: len(t) - i]; jn[i:] += (np.sin(2 * np.pi * mf(nt) * tt) + 0.3 * np.sin(2 * np.pi * mf(nt) * 2 * tt)) * np.exp(-tt * 2.4) * np.clip(tt / 0.004, 0, 1) * 0.5
write("jingle", norm(reverb(jn, 1.2, 0.35), 0.5))
# school bell (four-note chime)
d = 4.0; t = T(d); sb = np.zeros(len(t))
for st, nt in [(0.0, 67), (0.55, 72), (1.1, 69), (1.65, 62)]:
    i = int(st * SR); tt = t[: len(t) - i]
    for pr, pa, dec in [(1, 1, 1.3), (2.0, 0.4, 2.0), (3.0, 0.18, 3.0)]: sb[i:] += np.sin(2 * np.pi * mf(nt) * pr * tt) * np.exp(-tt * dec) * pa
write("school", norm(reverb(sb, 1.4, 0.35), 0.5))
# wind in pines / snow wind
d = 12.0; t = T(d); wi = bp(noise(d), 200, 1100, 2) * (0.5 + 0.5 * np.sin(2 * np.pi * 0.11 * t + 1)) + hpf(lpf(noise(d), 5000), 1500) * 0.04; write("wind", norm(lpf(wi, 1500), 0.35))
# insects (autumn evening)
d = 10.0; t = T(d); ins = np.sin(2 * np.pi * 4300 * t + 4 * np.sin(2 * np.pi * 8 * t)) * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 3.2 * t))) * 0.1 + np.sin(2 * np.pi * 5200 * t) * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 2.1 * t + 1))) * 0.07; write("insects", norm(reverb(ins, 0.4, 0.2), 0.25))
# footsteps in snow (4 steps)
d = 3.0; t = T(d); fs = np.zeros(len(t))
for k in range(5):
    i = int((0.2 + k * 0.52) * SR); m = int(0.18 * SR); fs[i:i + m] += (bp(noise(0.18), 300, 2500) * np.exp(-np.arange(m) / (0.05 * SR)) + hpf(noise(0.18), 4000) * np.exp(-np.arange(m) / (0.02 * SR)) * 0.3)
write("snowstep", norm(fs, 0.5))
# footsteps on gravel/platform boards
d = 3.0; t = T(d); gs = np.zeros(len(t))
for k in range(5):
    i = int((0.2 + k * 0.5) * SR); m = int(0.1 * SR); gs[i:i + m] += (bp(noise(0.1), 500, 4000) * np.exp(-np.arange(m) / (0.02 * SR)) + np.sin(2 * np.pi * 160 * np.arange(m) / SR) * np.exp(-np.arange(m) / (0.03 * SR)) * 0.4)
write("step", norm(reverb(gs, 0.3, 0.1), 0.5))
# sakura breeze + shimmer
d = 6.0; t = T(d); sk = bp(noise(d), 300, 1800, 2) * (0.5 + 0.5 * np.sin(2 * np.pi * 0.22 * t)) * 0.4 + sum(np.sin(2 * np.pi * f * t) * (0.5 + 0.5 * np.sin(2 * np.pi * (0.3 + i * 0.07) * t)) * 0.03 for i, f in enumerate([1568, 1976, 2349, 2637])); write("sakura", norm(reverb(sk, 1.2, 0.3), 0.35))
# door open pshh, paper, clock tick, sleepy breath
d = 0.9; t = T(d); dr = hpf(lpf(noise(d), 8000), 1500) * np.exp(-t * 4) * 0.7; dr[: int(0.05 * SR)] += bp(noise(0.05), 200, 1500)[: int(0.05 * SR)] * 0.6; write("door", norm(reverb(dr, 0.4, 0.15), 0.5))
d = 0.12; t = T(d); tk = bp(noise(d), 1500, 6000) * np.exp(-t * 120) + np.sin(2 * np.pi * 900 * t) * np.exp(-t * 90) * 0.5; write("tick", norm(tk, 0.5))
d = 1.2; t = T(d); sg = bp(noise(d), 500, 2500) * np.sin(np.pi * np.clip(t / d, 0, 1)) ** 1.5; write("breath", norm(sg, 0.35))
d = 0.5; t = T(d); sw = hpf(lpf(noise(d), 5000), 700) * np.sin(np.pi * np.clip(t / d, 0, 1)) ** 2 * 0.7; write("swish", norm(reverb(sw, 0.3, 0.1), 0.4))
# SCORE: koto motif + warm pad + sparse piano, D minor pentatonic-ish (D E G A B), 60 bpm, 66 s; swells at the truth and the end
bpm = 66; beat = 60 / bpm; DUR = 68.0; N = int(DUR * SR); sc = np.zeros(N)
def add(x, i, g=1.0):
    j = min(len(x), N - i)
    if j > 0: sc[i:i + j] += x[:j] * g
scale = [62, 64, 67, 69, 71, 74, 76, 79]
motif = [(0, 0, 2), (1, 2, 1), (2, 3, 1), (3, 2, 2), (5, 4, 2), (6, 3, 1), (7, 2, 1), (8, 0, 3)]
for bar in range(int(DUR / (beat * 4))):
    base = bar * 4 * beat
    for (bt, ix, ln) in motif[(bar % 2) * 4: (bar % 2) * 4 + 4]:
        i = int((base + (bt % 4) * beat * 0.9 + 0.1) * SR); add(lpf(pluck(mf(scale[(ix + bar) % 8] + (12 if bar % 3 == 0 else 0)), 2.2 * ln, 0.55), 5000), i, 0.35)
    chord = [[50, 57, 62], [48, 55, 60], [43, 50, 55], [45, 52, 57]][bar % 4]
    tt = T(beat * 4.2); padv = sum(np.sin(2 * np.pi * mf(c) * tt) + 0.4 * np.sin(2 * np.pi * mf(c) * 2.005 * tt) for c in chord) * np.sin(np.pi * np.clip(tt / (beat * 4.2), 0, 1)) ** 1.2 * 0.05; add(lpf(padv, 1800), int(base * SR))
    if bar % 2 == 1:
        i = int((base + 2 * beat) * SR); tt = T(2.5); pn = (np.sin(2 * np.pi * mf(74 + (bar % 3) * 2) * tt) + 0.3 * np.sin(4 * np.pi * mf(74 + (bar % 3) * 2) * tt)) * np.exp(-tt * 1.6) * np.clip(tt / 0.004, 0, 1) * 0.12; add(lpf(pn, 4000), i)
sc = reverb(sc, 1.8, 0.35)[:N]; sc = norm(sc, 0.6); sc[: int(1.5 * SR)] *= np.linspace(0, 1, int(1.5 * SR)); sc[-int(4 * SR):] *= np.linspace(1, 0, int(4 * SR)); write("bed", sc)
print("ok")
