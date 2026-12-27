# The voices of the general, the commander, the harbour radio and Dracula: cut out of four takes made with ElevenLabs v4 (voices designed for this game,
# takes chosen by the owner, 27 Dec 2026). python3 sculpt/cut-voices.py <folder with g.mp3 d1.mp3 d2.mp3 u.mp3>. These win over sculpt/make-voices.py.
import sys, subprocess as sp, numpy as np
from scipy.signal import butter, sosfilt
SR, D = 44100, sys.argv[1]
def load(f): return np.frombuffer(sp.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32).astype(float)
T = {n: load(f'{D}/{n}.mp3') for n in ('g', 'd1', 'd2', 'u')}
CUT = { 'tale-u1': ('u', .24, 3.54, -17), 'tale-u2': ('u', 4.84, 9.69, -17), 'tale-u3': ('u', 11.05, 15.39, -16.5),
  'tale-g1': ('g', 0, 1.92, -16), 'tale-g2': ('g', 2.98, 4.39, -17), 'tale-g3': ('g', 5.76, 6.62, -17), 'tale-g4': ('g', 8.03, 8.78, -18),
  'dracula-evening': ('d1', 0, 5.32, -16.5), 'dracula-egg': ('d1', 6.47, 9.06, -16.5), 'dracula-shh': ('d1', 9.56, 14.17, -16.5), 'dracula-sun': ('d1', 15.60, 19.70, -16.5),
  'dracula-warm': ('d2', 0, 5.89, -16.5), 'dracula-thanks': ('d2', 7.21, 11.53, -16.5), 'dracula-captain': ('d2', 12.78, 18.68, -16.5), 'dracula-way': ('d2', 19.64, 23.79, -16.5) }
def loud(x):
    r = sp.run(['ffmpeg', '-hide_banner', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-af', 'ebur128', '-f', 'null', '-'], input=x.astype(np.float32).tobytes(), capture_output=True).stderr.decode()
    return float(r.rsplit('I:', 1)[1].split()[0])
def edge(x, a=.012, b=.09):
    x = x.copy(); n, m = int(a * SR), int(b * SR); x[:n] *= np.linspace(0, 1, n); x[-m:] *= np.linspace(1, 0, m) ** 2; return x
def save(n, x, want):
    x = np.concatenate([x, np.zeros(max(0, int(.8 * SR) - len(x)))])
    for _ in range(3):
        x = x * 10 ** ((want - loud(x)) / 20); p = np.abs(x); x = np.where(p > .7, np.sign(x) * (.7 + .22 * np.tanh((p - .7) / .22)), x)
    sp.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-map_metadata', '-1', '-b:a', '96k', n + '.mp3'], input=x.astype(np.float32).tobytes(), check=True)
    print(n, round(len(x) / SR, 2), 's', round(loud(x), 1), 'LUFS', 'peak', round(np.abs(x).max(), 2))
def take(t, a, b): x = T[t]; return edge(x[max(0, int((a - .03) * SR)):int((b + .10) * SR)])
for n, (t, a, b, want) in CUT.items(): save(n, take(t, a, b), want)
# The harbour radio: a small loudspeaker, a hiss while the key is held, a click on either side.
rng = np.random.default_rng(7); v = np.concatenate([take('g', 10.12, 11.12), np.zeros(int(.35 * SR)), take('g', 11.97, 12.78)]); v = np.concatenate([np.zeros(int(.38 * SR)), v, np.zeros(int(.35 * SR))])
band = lambda x, lo, hi: sosfilt(butter(4, [lo, hi], 'band', fs=SR, output='sos'), x)
v = np.tanh(band(v, 380, 2900) / np.abs(v).max() * 5) * .5; h = band(rng.normal(size=len(v)), 500, 3200) * .035; k = np.ones(len(v)); n = int(.02 * SR); k[:n] = np.linspace(0, 1, n); k[-n:] = np.linspace(1, 0, n)
tail = band(rng.normal(size=int(.16 * SR)), 600, 3400) * .22 * np.linspace(1, 0, int(.16 * SR)) ** .5
save('tale-radio', np.concatenate([(v + h) * k, tail, np.zeros(int(.1 * SR))]), -19)
