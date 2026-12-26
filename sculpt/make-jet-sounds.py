# python3 make-jet-sounds.py outdir : the layers of the jet's sound, dry, without any Doppler in them. Loops repeat exactly every PERIOD seconds (made
# from whole waves only) and are written three times over, so that the game can loop inside them whatever the encoder adds at the ends.
import numpy as np, sys, wave
R = 44100; P = 3; N = R * P; rng = np.random.default_rng(5); out = sys.argv[1]
f = np.fft.rfftfreq(N, 1 / R)
def noise(shape): # noise whose spectrum is shape(f)
    m = shape(np.maximum(f, 1)); m[0] = 0; return norm(np.fft.irfft(m * np.exp(2j * np.pi * rng.random(len(f))) * rng.rayleigh(1, len(f)), N))
def norm(x): return x / (np.sqrt((x ** 2).mean()) + 1e-12)
def slow(hz, depth): # a wave that wanders, for swelling
    n = norm(np.fft.irfft(np.where((f > 0) & (f < hz), 1, 0) * np.exp(2j * np.pi * rng.random(len(f))), N)); return np.clip(1 + depth * n, .15, 3)
def band(a, b, up=2, dn=2): return lambda f: 1 / np.sqrt(1 + (a / f) ** (2 * up)) / np.sqrt(1 + (f / b) ** (2 * dn))
def save(name, x, peak, loop=True):
    if loop: x = np.tile(x, 3)
    x = np.tanh(x / np.abs(x).max() * 1.25) / np.tanh(1.25) * peak
    with wave.open(f'{out}/{name}.wav', 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(R); w.writeframes((x * 32000).astype('<i2').tobytes())
# Exhaust: wide, deep, never even. Two bands that swell on their own.
roar = noise(band(38, 210, 2, 1.0)) * slow(5, .22) * 1.0 + noise(band(240, 1100, 2, 1.1)) * slow(9, .30) * .42 + noise(band(900, 4200, 1.5, 1.4)) * slow(16, .4) * .12
save('jet-roar', roar, .9)
# Crackle of the afterburner: thousands of small shocks, each a hard edge and a soft way back.
c = np.zeros(N)
for _ in range(int(190 * P)):
    i = rng.integers(N); a = rng.pareto(2.2) + .25; tau = rng.uniform(.0006, .0035); n = int(tau * 7 * R); k = np.arange(n) / R; w = a * (np.exp(-k / tau) - .42 * np.exp(-k / (tau * 2.4))); np.add.at(c, (i + np.arange(n)) % N, w)
C = np.fft.rfft(c); c = norm(np.fft.irfft(C * band(120, 5200, 1, 1.6)(np.maximum(f, 1)), N)); c = np.sign(c) * np.minimum(np.abs(c), 7)
save('jet-crackle', c * slow(7, .35) + noise(band(60, 260, 2, 1.4)) * .7 * slow(6, .3), .92)
# Compressor and turbine: blades that pass, a fan that saws, air through narrow gaps.
t = np.arange(N) / R; w = np.zeros(N)
def tone(hz, amp, wide):
    global w
    lo, hi = hz * (1 - wide), hz * (1 + wide); w += amp * norm(np.fft.irfft(np.exp(-((f - hz) / (hz * wide)) ** 2) * np.exp(2j * np.pi * rng.random(len(f))), N))
for hz, a, wd in [(1470, .34, .0016), (2205, .62, .0011), (2940, .20, .0014), (4410, .34, .0012), (3307, .16, .0018), (6615, .10, .0016), (735, .20, .003), (5145, .07, .002)]: tone(hz, a, wd)
for k in range(6, 26): tone(k * 122.5, .055 * np.exp(-((k - 13) / 7) ** 2), .0022)
w = w * slow(6, .10) + noise(band(1500, 5200, 2, 2)) * .20 * slow(8, .2); save('jet-whine', w, .8)
save('jet-rumble', noise(band(22, 78, 3, 2.0)) * slow(1.6, .42) + noise(band(70, 170, 2, 2)) * slow(3, .5) * .22, .95)
save('jet-wind', noise(band(420, 1700, 1.4, 1.2)) * slow(3.5, .30) + noise(band(2400, 7000, 2, 2)) * slow(7, .45) * .18, .8)
def shot(sec): n = int(R * sec); return np.arange(n) / R, n
def filt(x, shape): n = len(x); q = np.fft.rfftfreq(n, 1 / R); return np.fft.irfft(np.fft.rfft(x) * shape(np.maximum(q, 1)), n)
# The afterburner lights: a cough, then it catches.
t, n = shot(1.7); e = np.exp(-t * 3.0) * np.minimum(1, t / .012); x = filt(rng.standard_normal(n), band(45, 420, 2, 1.0)); x = norm(x) * e + .9 * np.sin(2 * np.pi * (44 * t + 34 * (1 - np.exp(-t * 9)) / 9)) * np.exp(-t * 4.2) * 1.5; q = np.zeros(n); q[:int(.05 * R)] = norm(filt(rng.standard_normal(n), band(500, 3500)))[:int(.05 * R)] * np.linspace(1, 0, int(.05 * R)); x[int(.09 * R):] += 0; save('jet-light', np.r_[q[:int(.07 * R)] * .8, x], .95, False)
# Two shocks, from the nose and from the tail, and then the whole country answers.
t, n = shot(6.5); x = np.zeros(n)
for at, a in [(.0, 1.0), (.115, .92)]:
    i = int(at * R); m = int(.09 * R); k = np.arange(m) / m; x[i:i + m] += a * np.where(k < .5, 1 - 4 * k, -1 + 4 * (k - .5)) * np.minimum(1, k * 90) * np.minimum(1, (1 - k) * 30)
ir = rng.standard_normal(n) * np.exp(-t * .95) * np.minimum(1, t / .25); ir = filt(ir, lambda q: band(34, 260, 2, 1.0)(q))
for d, a in [(.34, .5), (.61, .4), (1.05, .33), (1.6, .28), (2.3, .2)]: ir[int(d * R):int(d * R) + 900] += a * 3 * np.hanning(900) * np.abs(ir).max()
L = 2 ** int(np.ceil(np.log2(2 * n))); tail = np.fft.irfft(np.fft.rfft(x, L) * np.fft.rfft(ir, L), L)[:n]; crack = filt(rng.standard_normal(n), band(180, 2600)) * (np.exp(-t * 34) + np.where(t > .115, np.exp(-(t - .115) * 60), 0)); x = x * 1.0 + tail / np.abs(tail).max() * .62 + crack / np.abs(crack).max() * .55; x *= np.minimum(1, (6.5 - t) / 1.5); save('jet-boom', filt(x, band(22, 6000, 1, 1)), .98, False)
# Oil under pressure moves a flap.
t, n = shot(.55); x = norm(filt(rng.standard_normal(n), band(700, 2600))) * .3 + np.sin(2 * np.pi * (310 * t + 260 * t * t)) * .5 + np.sin(2 * np.pi * (620 * t + 520 * t * t)) * .25; save('jet-servo', x * np.minimum(1, t / .03) * np.minimum(1, (.55 - t) / .12), .5, False)
