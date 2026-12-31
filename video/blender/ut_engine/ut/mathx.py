"""Maths without bpy: easing, tracks, springs."""
import math


def clamp(x, a=0.0, b=1.0):
    return a if x < a else b if x > b else x


def mix(a, b, t):
    return a + (b - a) * t


def smooth(a, b, x):
    """Smoothstep from 0 at a to 1 at b."""
    if a == b:
        return 1.0 if x >= b else 0.0
    t = clamp((x - a) / (b - a))
    return t * t * (3 - 2 * t)


def smoother(a, b, x):
    """Quintic step: speed and acceleration are zero at both ends."""
    if a == b:
        return 1.0 if x >= b else 0.0
    t = clamp((x - a) / (b - a))
    return t * t * t * (t * (6 * t - 15) + 10)


def pulse(x, centre, width):
    return math.exp(-((x - centre) / width) ** 2)


def track(keys, t):
    """Smooth value from [(time, value), ...]; value = number or tuple."""
    if t <= keys[0][0]:
        return keys[0][1]
    for (t0, a), (t1, b) in zip(keys, keys[1:]):
        if t <= t1:
            k = smoother(t0, t1, t)
            if isinstance(a, (tuple, list)):
                return tuple(mix(p, q, k) for p, q in zip(a, b))
            return mix(a, b, k)
    return keys[-1][1]


class Spring:
    """Damped spring that follows a target: follow-through, overlap, soft aim."""

    def __init__(self, value, freq=3.0, damping=0.5):
        self.x = list(value)
        self.v = [0.0] * len(self.x)
        self.w = 2 * math.pi * freq
        self.z = damping

    def step(self, target, dt, sub=8):
        h = dt / sub
        for _ in range(sub):
            for i, goal in enumerate(target):
                a = self.w * self.w * (goal - self.x[i]) - 2 * self.z * self.w * self.v[i]
                self.v[i] += a * h
                self.x[i] += self.v[i] * h
        return tuple(self.x)


def noise1(t, seed=0):
    """Small smooth random movement, -1 to 1."""
    return (math.sin(t * 1.13 + seed * 7.1) + math.sin(t * 2.31 + seed * 3.7) * 0.6 + math.sin(t * 0.47 + seed)) / 2.6
