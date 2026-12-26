# python3 make-weather-sounds.py outdir : rain, sea and thunder in stereo. Loops are made of whole waves only, so they repeat without a seam, and written
# with half a second of themselves at both ends, so that the game can loop inside them whatever the encoder adds.
import numpy as np, sys, wave
R = 44100; rng = np.random.default_rng(11); out = sys.argv[1]
def F(n): return np.fft.rfftfreq(n, 1 / R)
def norm(x): return x / (np.sqrt((x ** 2).mean()) + 1e-12)
def noise(n, shape):
    f = np.maximum(F(n), 1); m = shape(f); m[0] = 0; return norm(np.fft.irfft(m * np.exp(2j * np.pi * rng.random(len(f))) * rng.rayleigh(1, len(f)), n))
def band(a, b, up=2, dn=2): return lambda f: 1 / np.sqrt(1 + (a / f) ** (2 * up)) / np.sqrt(1 + (f / b) ** (2 * dn))
def filt(x, shape): return np.fft.irfft(np.fft.rfft(x) * shape(np.maximum(F(len(x)), 1)), len(x))
def slow(n, hz, depth, low=.15): f = F(n); q = norm(np.fft.irfft(np.where((f > 0) & (f < hz), 1, 0) * np.exp(2j * np.pi * rng.random(len(f))), n)); return np.clip(1 + depth * q, low, 3)
def save(name, L, Q, peak, loop=True):
    if loop: k = R // 2; L = np.r_[L[-k:], L, L[:k]]; Q = np.r_[Q[-k:], Q, Q[:k]]
    top = max(np.abs(L).max(), np.abs(Q).max()); x = np.stack([L, Q], 1) / top * 1.2; x = np.tanh(x) / np.tanh(1.2) * peak
    with wave.open(f'{out}/{name}.wav', 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(R); w.writeframes((x * 32000).astype('<i2').tobytes())
def drops(n, rate, lo, hi, loud, deep=0): # single drops: a short ring each, left or right
    L = np.zeros(n); Q = np.zeros(n)
    for _ in range(int(rate * n / R)):
        i = rng.integers(n); hz = np.exp(rng.uniform(np.log(lo), np.log(hi))); tau = rng.uniform(.002, .011) * (1 + deep); m = int(tau * 7 * R); t = np.arange(m) / R; a = (rng.pareto(2.6) + .2) * loud; w = a * np.sin(2 * np.pi * hz * t * (1 + deep * t * 12)) * np.exp(-t / tau) * np.minimum(1, t / .0006); p = rng.random(); j = (i + np.arange(m)) % n; np.add.at(L, j, w * np.cos(p * 1.57)); np.add.at(Q, j, w * np.sin(p * 1.57))
    return L, Q
def pair(f): return f(), f()
# Soft rain: leaves and sand, every drop alone. Hard rain: one wide roar with heavy drops in front.
n = R * 9; a, b = pair(lambda: noise(n, band(1500, 7500, 1.3, 1.6)) * .30 * slow(n, 3, .12)); l, r = drops(n, 900, 1500, 7000, .55); l2, r2 = drops(n, 60, 500, 1400, .9, 1); save('rain-soft', a + l + l2, b + r + r2, .7)
a, b = pair(lambda: noise(n, band(420, 5200, 1.1, 1.3)) * .9 * slow(n, 2, .14) + noise(n, band(90, 380, 2, 1.5)) * .45 * slow(n, 1.2, .25)); l, r = drops(n, 1500, 900, 5000, .5); l2, r2 = drops(n, 130, 260, 900, 1.1, 1.4); save('rain-hard', a + l + l2, b + r + r2, .8)
# The shore: every wave comes from far, breaks from one side to the other, and runs back through the sand with a long hiss.
n = R * 24; t = np.arange(n) / R; L = np.zeros(n); Q = np.zeros(n); far = pair(lambda: noise(n, band(70, 420, 2, 1.4)) * .10 * slow(n, .5, .3)); hiss = [noise(n, band(1900, 9000, 1.4, 1.6)) for _ in range(2)]; body = [noise(n, band(170, 1500, 1.6, 1.2)) for _ in range(2)]; low = noise(n, band(45, 170, 2, 2))
for at, size, side in [(1.2, .9, .2), (6.9, 1.0, -.25), (12.1, .7, .35), (18.2, 1.05, -.1)]:
    u = (t - at) % 24; u = np.where(u > 20, u - 24, u)
    for k, sgn in ((0, -1), (1, 1)):
        d = u - .35 * side * sgn; rise = 1 / (1 + np.exp(-(d - 1.1) * 4.2)); br = rise * np.exp(-np.maximum(0, d - 1.5) * .95); back = 1 / (1 + np.exp(-(d - 2.3) * 2.4)) * np.exp(-np.maximum(0, d - 2.8) * .62); w = body[k] * br * .75 + low * br * .5 + hiss[k] * (br * .30 + back * .34); (L if k == 0 else Q)[:] += w * size
save('sea-shore', L + far[0], Q + far[1], .8)
# The open sea: long slow swells, water that slaps, wind over it.
n = R * 16; t = np.arange(n) / R; sw = [.55 + .45 * np.sin(2 * np.pi * (3 * t / 16) + p) * .6 + .25 * np.sin(2 * np.pi * (5 * t / 16) + p * 2.3) for p in (0, 1.1)]; o = []
for k in range(2):
    x = noise(n, band(60, 330, 1.8, 1.2)) * (.35 + .65 * sw[k]) + noise(n, band(420, 2300, 1.3, 1.2)) * .34 * np.clip(sw[k], .08, 2) ** 1.7 * slow(n, 2.5, .3) + noise(n, band(2500, 8000, 1.6, 1.8)) * .10 * np.clip(sw[k], 0, 2) ** 2.4; o.append(x)
l, r = drops(n, 7, 240, 700, .55, 3); save('sea-open', o[0] + l, o[1] + r, .8)
# Thunder: near it cracks and tears, far away it only rolls.
def thunder(name, sec, near):
    n = int(R * sec); t = np.arange(n) / R; x = [np.zeros(n), np.zeros(n)]; at = .02
    for k in range(int(9 + near * 9)):
        a = np.exp(-at * (.75 if near < .5 else .55)) * rng.uniform(.4, 1); d = t - at; e = np.where(d > 0, np.minimum(1, d / (.012 + (1 - near) * .25)) * np.exp(-np.maximum(0, d) * rng.uniform(1.1, 3.2)), 0); pan = rng.random()
        s = noise(n, band(24, 150 + near * 160 * np.exp(-at), 2, 1.1)) * e * a
        x[0] += s * np.sqrt(1 - pan); x[1] += s * np.sqrt(pan); at += rng.exponential(.24 + at * .10)
        if at > sec * .6: break
    if near > .5:
        for q in x:
            c = noise(n, band(500, 5200, 1.3, 1.1)); g = np.exp(-t * 17) + sum(np.where(t > a, np.exp(-(t - a) * 26), 0) * b for a, b in ((.07, .8), (.12, .5), (.21, .65), (.34, .3))); q += c * g * 1.7
    f = np.minimum(1, (sec - t) / (sec * .4)); save(name, x[0] * f, x[1] * f, .95, False)
thunder('thunder-near', 6.5, 1); thunder('thunder-far-1', 8, .2); thunder('thunder-far-2', 7, 0)
