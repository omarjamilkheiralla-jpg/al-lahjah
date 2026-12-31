"""Mouth shapes from words with times, scaled by how loud the voice really is."""
import wave
import numpy as np
from .mathx import clamp, smooth

# spelled sounds -> (mouth shape, strength, relative length)
SOUND = {
    "AA": ("v_AI", 1.0, 1.5), "AE": ("v_AI", 0.85, 1.3), "AH": ("v_AI", 0.55, 0.9), "AY": ("v_AI", 0.95, 1.5), "EH": ("v_E", 0.8, 1.1), "IH": ("v_E", 0.6, 0.9),
    "IY": ("v_E", 0.9, 1.2), "EY": ("v_E", 0.9, 1.4), "OW": ("v_O", 1.0, 1.5), "AO": ("v_O", 0.9, 1.4), "UH": ("v_U", 0.7, 1.0), "UW": ("v_U", 1.0, 1.4), "ER": ("v_U", 0.6, 1.0),
    "M": ("v_MBP", 1.0, 0.8), "B": ("v_MBP", 1.0, 0.7), "P": ("v_MBP", 1.0, 0.7), "F": ("v_FV", 1.0, 0.8), "V": ("v_FV", 1.0, 0.8), "L": ("v_L", 0.9, 0.7), "TH": ("v_L", 0.9, 0.8),
    "N": ("v_L", 0.6, 0.7), "NG": ("v_E", 0.35, 0.7), "D": ("v_L", 0.6, 0.6), "T": ("v_S", 0.6, 0.6), "S": ("v_S", 0.9, 0.9), "Z": ("v_S", 0.9, 0.9), "SH": ("v_U", 0.6, 0.9), "CH": ("v_U", 0.6, 0.9),
    "K": ("v_E", 0.35, 0.6), "G": ("v_E", 0.35, 0.6), "R": ("v_U", 0.55, 0.7), "W": ("v_U", 0.9, 0.7), "Y": ("v_E", 0.6, 0.6), "HH": ("v_AI", 0.3, 0.5)}
SHAPES = sorted({v[0] for v in SOUND.values()})


def loudness(path, step=0.01):
    """Voice level 0..1 every `step` seconds."""
    with wave.open(path) as w:
        a = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32768
        if w.getnchannels() > 1:
            a = a.reshape(-1, w.getnchannels()).mean(1)
        n = int(w.getframerate() * step)
    a = a[: len(a) // n * n].reshape(-1, n)
    r = np.sqrt((a ** 2).mean(1))
    r = np.convolve(r, np.ones(5) / 5, "same")
    return clamp_array(r / (np.percentile(r, 92) + 1e-6))


def clamp_array(a):
    return np.clip(a, 0, 1)


def sounds(line):
    """[(start, end, shape, strength)] in episode seconds. line = one 'say' entry of the score."""
    out = []
    for w in line["words"]:
        ph = w["sounds"].split()
        total = sum(SOUND[p][2] for p in ph)
        t = w["from"]
        for p in ph:
            dur = (w["to"] - w["from"]) * SOUND[p][2] / total
            out.append((line["at"] + t - line.get("cut", 0), line["at"] + t + dur - line.get("cut", 0), SOUND[p][0], SOUND[p][1]))
            t += dur
    return out


def weights(line, snd, level, t):
    """Shape weights at time t. Neighbour sounds blend; the mouth leads the voice by about 40 ms."""
    out = {}
    tt = t + 0.04
    for a, b, shape, k in snd:
        ease = 0.055
        w = smooth(a - ease, a + ease * 0.6, tt) * (1 - smooth(b - ease * 0.6, b + ease, tt))
        if w > 0:
            i = int((tt - line["at"] + line.get("cut", 0)) / 0.01)
            loud = float(level[i]) if 0 <= i < len(level) else 0.0
            closed = shape in ("v_MBP", "v_FV", "v_S")
            out[shape] = max(out.get(shape, 0), w * k * (1 if closed else 0.35 + 0.75 * loud))
    s = sum(out.values())
    if s > 1.15:
        out = {q: v * 1.15 / s for q, v in out.items()}
    return out
