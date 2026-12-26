# Tools for make-film-score.py and make-film-sounds.py: reading recordings, filters, a room to play in, and writing mp3.
# Recordings: Versilian Community Sample Library (CC0), ESC-50 (only the clips marked CC0), Kenney (CC0), fastmotion foley (CC0), FluidR3 (MIT).
import subprocess, os, re, glob, numpy as np
from scipy import signal
SR = 44100
V = '/home/claude/snd/vcsl/'; ESC = '/home/claude/snd/esc/'; LAB = '/home/claude/lab/snd/'
C = {}
def read(f, ch=1):
    if (f, ch) not in C: C[f, ch] = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', str(ch), '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32).astype(np.float64).reshape(-1, ch).T
    x = C[f, ch]; return (x[0] if ch == 1 else x).copy()
FREE = {b for b in re.findall(r'\[(\d-\d+-[A-Z])\.\w+\][^\n]*\[CC0\]', open(ESC + 'LICENSE').read())}
def esc(n, a=0, b=None):
    k = n.rsplit('-', 1)[0]; assert k in FREE, n; x = read(ESC + 'audio/' + n + '.wav'); x = x[int(a * SR):None if b is None else int(b * SR)]; return ends(x - x.mean(), .004, .01)
def ken(n): f = [p for p in glob.glob(LAB + '**/' + n + '.*', recursive=True)]; assert f, n; return read(f[0])
def ends(x, a=.005, b=.02):
    x = x.copy(); n = min(len(x) // 2, int(a * SR)); m = min(len(x) // 2, int(b * SR)); 
    if n: x[:n] *= np.linspace(0, 1, n)
    if m: x[-m:] *= np.linspace(1, 0, m)
    return x
def speed(x, r): n = int(len(x) / r); return np.interp(np.arange(n) * r, np.arange(len(x)), x)
def low(x, f, o=2): return signal.sosfilt(signal.butter(o, f, 'low', fs=SR, output='sos'), x)
def high(x, f, o=2): return signal.sosfilt(signal.butter(o, f, 'high', fs=SR, output='sos'), x)
def norm(x, v=1.0): return x * v / (np.abs(x).max() + 1e-9)
def rms(x): return (x ** 2).mean() ** .5
def curve(n, pts): return np.interp(np.arange(n) / SR, [p[0] for p in pts], [p[1] for p in pts])
def put(o, x, t, v=1.0):
    i = int(t * SR); a = max(0, -i); n = min(x.shape[-1] - a, o.shape[-1] - max(i, 0))
    if n > 0: o[..., max(i, 0):max(i, 0) + n] += x[..., a:a + n] * v
def soft(x, k=1.0): return np.tanh(x * k) / np.tanh(k)
def loop(x, n, f=.8):
    # A piece of n seconds whose end runs into its beginning with equal power.
    a = int(n * SR); m = int(f * SR); y = x[:a + m].copy(); assert len(y) == a + m, (len(x) / SR, n + f); w = np.linspace(0, 1, m); y[:m] = y[:m] * np.sin(w * np.pi / 2) + y[a:a + m] * np.cos(w * np.pi / 2); return y[:a]
def long(x, n, f=.7, seed=1):
    # Longer than the recording: pieces of it from other places, one into the next.
    r = np.random.default_rng(seed); m = int(f * SR); o = np.zeros(int(n * SR)); i = 0; L = len(x); size = min(L, int(3.2 * SR))
    while i < len(o):
        a = r.integers(0, max(1, L - size)); p = x[a:a + size].copy(); w = np.sin(np.linspace(0, 1, m) * np.pi / 2); p[:m] *= w; p[-m:] *= w[::-1]; put(o, p, i / SR); i += size - m
    return o
def hall(secs, bright=4200, dark=900, pre=.02, seed=3):
    r = np.random.default_rng(seed); n = int(secs * 1.2 * SR); t = np.arange(n) / SR; e = 10 ** (-3 * t / secs); out = []
    for _ in range(2):
        z = r.standard_normal(n); a = low(z, bright, 1); b = low(z, dark, 1) * 1.8; w = np.exp(-t * 3 / secs); y = (a * w + b * (1 - w)) * e; y = np.concatenate([np.zeros(int(pre * SR)), y]); out.append(y / (y ** 2).sum() ** .5)
    return np.array(out)
def wet(x, ir, v): 
    if x.ndim == 1: x = np.array([x, x])
    return np.array([signal.fftconvolve(x[i], ir[i])[:x.shape[1]] * v for i in (0, 1)])
def save(x, f, kb=80):
    ch = 1 if x.ndim == 1 else 2; p = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', str(ch), '-i', '-', '-c:a', 'libmp3lame', '-b:a', f'{kb}k', '-map_metadata', '-1', f], stdin=subprocess.PIPE); p.communicate((x.T if ch == 2 else x).astype(np.float32).tobytes()); assert p.returncode == 0
    y = read(f, ch); C.pop((f, ch)); print(f'{os.path.basename(f):24s} {y.shape[-1] / SR:5.2f}s peak {np.abs(y).max():.2f} rms {rms(y):.3f} {os.path.getsize(f) // 1024} KB'); return y
