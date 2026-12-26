# The music of the film of the last percent (slimo-tale-films.js, lastnote), written to its seconds: TT there and here are the same clock.
# Out: film-score.mp3. Piano, organ, bells, drums, gong, cymbals: real recordings (VCSL, CC0). Strings, horns, voices: FluidR3 (MIT).
import sys, glob, fluidsynth; sys.path.insert(0, '/home/claude/slimo/sculpt'); from film_kit import *
N = int(95 * SR); NN = dict(C=0, D=2, E=4, F=5, G=7, A=9, B=11)
def n(x): m = re.match(r'([A-G])([b#]?)(-?\d)$', x); return NN[m[1]] + {'': 0, 'b': -1, '#': 1}[m[2]] + 12 * (int(m[3]) + 1)
hz = lambda k: 440 * 2 ** ((k - 69) / 12)
def pitch(x, guess):
    # Which octave the maker of the library means: ask the recording.
    a = x[int(.3 * SR):int(1.5 * SR)]; X = np.abs(np.fft.rfft(a * np.hanning(len(a)), 1 << 18)); f = np.fft.rfftfreq(1 << 18, 1 / SR); s = lambda k: sum(X[(f > hz(k) * h * .985) & (f < hz(k) * h * 1.015)].max() / h ** .3 for h in (1, 2, 3)) - .9 * X[(f > hz(k) * 1.4) & (f < hz(k) * 1.6)].max(); return max((guess - 12, guess, guess + 12), key=s)
def bank(pat, name):
    o = {}
    for f in sorted(glob.glob(V + '**/' + pat, recursive=True)):
        m = re.search(name, os.path.basename(f)); 
        if m: o[n(m[1])] = f
    ks = sorted(o); x = [(pitch(read(o[k]), k) - k) for k in ks]; off = max(set(x), key=x.count); print(pat, ks, x); return {k + off: read(o[k], 2) for k in ks}
PIANO = bank('JHPiano_Sus_Close_*_vl4_rr1.wav', r'Close_([A-G]#?\d)'); ORG = bank('NT5_Man3Quiet_*.wav', r'Quiet_([A-G]#?\d)'); PED = bank('NT5_PedalQuiet_*.wav', r'Quiet_([A-G]#?\d)'); BELL = bank('chimes_*.wav', r'chimes_([A-G]#?\d)')
def one(f): return read(glob.glob(V + '**/' + f, recursive=True)[0], 2)
dry = np.zeros((2, N)); far = np.zeros((2, N))
def tone(b, t, k, v, d=None, rise=.0, fall=.35, wetk=1.0):
    k = n(k) if isinstance(k, str) else k; q = min(b, key=lambda i: abs(i - k)); r = 2 ** ((k - q) / 12); x = np.array([speed(c, r) for c in b[q]]); x = x / np.abs(x).max()
    if d and x.shape[1] < (d + fall) * SR: # held pipes: go round in the middle of the tone
        a, z = int(.22 * x.shape[1]), int(.80 * x.shape[1]); m = min((z - a) // 3, int(1.1 * SR)); w = np.sin(np.linspace(0, 1, m) * np.pi / 2); y = x[:, :z].copy()
        while y.shape[1] < (d + fall) * SR: p = x[:, a:z].copy(); p[:, :m] = p[:, :m] * w + y[:, -m:] * w[::-1]; y = np.concatenate([y[:, :-m], p], 1)
        x = y
    if d: x = x[:, :int((d + fall) * SR)]; e = curve(x.shape[1], [(0, 0 if rise else 1), (max(rise, .001), 1), (d, 1), (d + fall, 0)]); x = x * e
    put(dry, x, t, v); put(far, x, t, v * wetk)
def hit(f, t, v, wetk=1.0, env=None, r=1): x = one(f); x = x / np.abs(x).max(); x = np.array([speed(c, r) for c in x]) if r != 1 else x; x = x * curve(x.shape[1], env) if env else x; put(dry, x, t, v); put(far, x, t, v * wetk)
TIM = {}
for i in (1, 2, 3, 4):
    x = read(glob.glob(V + f'**/Timpani{i}_Hit_v3_rr[13]_Sum.wav', recursive=True)[0]); a = x[int(.15 * SR):int(1.2 * SR)]; X = np.abs(np.fft.rfft(a * np.hanning(len(a)), 1 << 18)); f = np.fft.rfftfreq(1 << 18, 1 / SR); s = (f > 60) & (f < 220); TIM[round(69 + 12 * np.log2(f[s][X[s].argmax()] / 440))] = i
print('timpani', TIM)
def tim(t, k, v, lev=3):
    k = n(k); q = min(TIM, key=lambda i: abs(i - k)); fs = sorted(glob.glob(V + f'**/Timpani{TIM[q]}_Hit_v{lev}_rr*_Sum.wav', recursive=True)); x = read(fs[int(t * 97) % len(fs)], 2); x = np.array([speed(c, 2 ** ((k - q) / 12)) for c in x / np.abs(x).max()]); put(dry, x, t, v); put(far, x, t, v)
def roll(t, z, k, a, b, lev=2):
    r = np.random.default_rng(int(t * 10)); i = t
    while i < z: tim(i, k, (a + (b - a) * ((i - t) / (z - t)) ** 1.7) * r.uniform(.85, 1.1), lev); i += .083 + r.uniform(-.008, .008)
# The orchestra: (start, who, notes, seconds, how hard, [loudness at the start, in the middle, at the end])
E = []; WHO = dict(str=48, trem=44, slow=49, cel=42, cb=43, hrn=60, brs=61, aah=52, ooh=53, vln=40, pizz=45, vla=41); PAN = dict(str=54, trem=78, slow=58, cel=82, cb=90, hrn=46, brs=74, aah=64, ooh=60, vln=40, pizz=84, vla=70)
def play(who, t, k, d, v=80, sw=None): E.append((t, who, [n(q) for q in k.split()], d, v, sw))
# ---- 0: the blow, and the bar that does not go on
hit('bdrum_fff_rr1.wav', .02, .55); [tone(PIANO, .02, k, .34) for k in ('C1', 'C2', 'G2')]; hit('gong_p.wav', .1, .20)
play('trem', .02, 'C3 Eb3 G3 C4', 1.0, 96); play('vln', 1.1, 'G6', 4.3, 40, (.0, .5, 0)); hit('susCymb1_bow_13.wav', 1.2, .10, 1.5, [(0, 0), (1, 1), (3.4, .5), (4.3, 0), (99, 0)])
# ---- 6.3: a room far away. Little, low; it leaves the voices alone.
tone(PED, 6.0, 'C2', .065, 20.0, 1.5, 2.5); tone(PED, 24.4, 'C2', .08, 7.6, 1.5, .6); tone(ORG, 6.4, 'C3', .012, 10.0, 2.5, 3); tone(ORG, 25.0, 'G2', .018, 6.6, 3, .5)
def fate(t, step, a, z, v, bk=PIANO, d=None):
    for i in range(3): tone(bk, t + i * step, a, v * (.80 + .06 * i), step * 1.2, 0, .5)
    tone(bk, t + 3 * step, z, v, d)
fate(8.55, .36, 'G2', 'Eb2', .20); tone(PIANO, 9.63, 'Eb1', .14)
play('cel', 13.7, 'Ab2', 1.3, 50, (.2, .7, .5)); play('cel', 15.0, 'G2', 2.0, 50, (.6, .5, 0)); play('slow', 14.0, 'C3 Eb3', 4.4, 38, (0, .6, .5))
play('slow', 16.8, 'C3 G3', 2.8, 44, (.3, .6, .6)); play('ooh', 16.8, 'C3 Eb3', 2.8, 44, (0, .5, .6)); play('slow', 19.5, 'C3 Ab3 Db4', 2.4, 48, (.5, .8, .7)); play('ooh', 19.5, 'Db3 F3', 2.4, 46, (.4, .7, .6)); play('slow', 21.8, 'B2 F3 D4', 1.9, 50, (.6, .9, .1)); tone(PIANO, 23.25, 'G1', .22); tone(PIANO, 23.25, 'G2', .12)
play('cel', 25.2, 'C2 C3', 5.6, 52, (0, .5, .9)); play('trem', 26.6, 'C3 Eb3', 3.6, 40, (0, .4, .8)); play('cb', 25.2, 'C2', 6.6, 60, (.2, .5, 1)); roll(28.6, 31.9, 'G2', .02, .15)
# da da da — and the propellers are the last note
for i, t in enumerate((31.95, 32.30, 32.65)):
    play('cel', t, 'G2 G3', .30, 104 + i * 4); play('cb', t, 'G2', .30, 108); play('hrn', t, 'G3', .30, 92 + i * 5); tim(t, 'G2', .34 + i * .04, 4); [tone(PIANO, t, k, .20, .4, 0, .25) for k in ('G1', 'G2')]
B = .35; T0 = 33.0
hit('bdrum_fff_rr1.wav', T0, .62); tim(T0, 'C2', .5, 4); [tone(PIANO, T0, k, .30, 1.6, 0, 1.2) for k in ('Eb1', 'C1', 'Eb2')]; play('brs', T0, 'C3 Eb3 G3', 1.25, 104, (1, .6, .3)); play('hrn', T0, 'C4 Eb4', 1.25, 100, (1, .6, .3)); play('cb', T0, 'C2', 1.3, 116)
BAR = [('C2 C3', 'C3 Eb3 G3'), ('Ab1 Ab2', 'C3 Eb3 Ab3'), ('F1 F2', 'C3 F3 Ab3'), ('G1 G2', 'B2 D3 G3')]
for b, (r, c) in enumerate(BAR):
    for i in range(4):
        t = T0 + (b * 4 + i) * B; v = 70 + b * 9 + (14 if i == 0 else 0)
        if t < 38.55:
            play('cel', t, r, B * .42, v); play('cel', t + B / 2, r.split()[1], B * .36, v - 18); play('pizz', t, r.split()[1], .3, v); 
            if b: play('vla', t, c, B * .40, v - 12)
            if i == 0: tim(t, r.split()[0].replace('1', '2'), .26 + b * .05); hit('bassdrum_hit_mp1.wav', t, .30 + b * .06)
            if i == 3 and b: tim(t + B / 2, 'G2', .16)
play('hrn', 34.4, 'C4', 1.4, 78, (.5, .9, .8)); play('hrn', 35.8, 'Eb4 Ab3', 1.4, 86, (.7, 1, .9)); play('hrn', 37.2, 'G4 B3', 1.4, 94, (.8, 1, 1)); play('brs', 35.8, 'F2 C3 F3', 1.35, 70, (.4, .8, .9)); play('brs', 37.2, 'G2 D3 G3', 1.35, 86, (.6, 1, 1)); play('str', 36.2, 'Ab4 Ab5', 1.0, 70, (.2, .8, .9)); play('str', 37.2, 'B4 B5 D5', 1.4, 86, (.7, 1, 1)); hit('susCymb1_cresc_4s.wav', 34.9, .16, 1, [(0, 1), (3.75, 1), (4.0, .2), (6, 0), (99, 0)])
hit('bdrum_fff_rr1.wav', 38.6, .55); tim(38.6, 'C2', .4, 4); play('cb', 38.6, 'C2', .5, 110); play('cel', 38.6, 'C2 C3', .5, 110); play('brs', 38.6, 'C2 G2 C3', .5, 96)
# ---- 40.2: the hall again. A piano that was not finished.
for t, k, v in ((40.3, 'C3', .13), (40.72, 'G3', .09), (41.14, 'C4', .09), (41.56, 'Eb4', .13), (42.02, 'C3', .10), (42.44, 'Ab3', .09), (42.86, 'C4', .09), (43.28, 'F4', .15)): tone(PIANO, t, k, v, 2.6, 0, 1.5, 1.6)
play('slow', 40.4, 'C5 G5', 3.2, 34, (0, .5, .5)); play('trem', 43.5, 'B4 C5', 3.0, 44, (0, .35, 1)); play('cb', 44.2, 'C2', 2.4, 60, (0, .3, 1)); tone(PIANO, 47.9, 'C1', .22); play('vln', 47.7, 'G5', 1.6, 34, (.2, .5, 0))
# ---- 49.4: over the sea to the city: wide, and no way back
CH = [(49.4, 2.2, 'C2 G2', 'C3 Eb3 G3 C4', 'Eb4 G4', 'G5'), (51.6, 2.2, 'Ab1 Ab2', 'C3 Eb3 Ab3 C4', 'Eb4 Ab4', 'Ab5'), (53.8, 2.2, 'F2 C3', 'C3 F3 Ab3 C4', 'F4 Ab4', 'C6'), (56.0, 2.05, 'G1 G2', 'B2 D3 G3 B3', 'D4 F4 B4', 'B5')]
for i, (t, d, lo, mi, ch, top) in enumerate(CH):
    v = 74 + i * 8; play('cb', t, lo.split()[0], d, v + 14, (.8, .9, .9)); play('cel', t, lo, d, v, (.7, 1, .9)); play('slow', t, mi, d, v - 4, (.6, 1, .9)); play('aah', t, ch, d, v - 4, (.4, .9, .9)); play('str', t, top + ' ' + top[:-1] + str(int(top[-1]) - 1), d, v - 6, (.5, 1, .9)); tone(PED, t, lo.split()[0].replace('1', '2'), .06, d, .3, .5)
    for q, w in ((0, .32), (.42, .20), (1.1, .26), (1.52, .16)): tim(t + q, 'C2' if i != 3 else 'G2', (w + i * .03) if t + q < 58 else 0, 3)
play('hrn', 54.6, 'C4', .7, 84); play('hrn', 55.3, 'Eb4', .7, 88); play('hrn', 56.0, 'D4', 2.0, 96, (.8, 1, 1)); play('brs', 56.0, 'G2 D3 G3', 2.0, 80, (.3, .8, 1.1)); hit('susCymb1_cresc_7.5s.wav', 50.9, .17, 1, [(0, 1), (7.05, 1), (7.25, .12), (9, 0), (99, 0)])
# 58.2: it is let go. Everything stops. What is left is one voice.
for t, k, d in ((58.9, 'G5', 1.75), (60.6, 'F5', 1.45), (62.0, 'Eb5', 1.15), (63.1, 'Ab4 C5 Eb5', 1.7), (64.7, 'G4 B4 D5', 1.9)): play('ooh', t, k, d, 72 if ' ' in k else 80, (.5, 1, .7)); play('aah', t, k.split()[-1], d, 50, (.3, .8, .5))
play('slow', 60.6, 'C4 Ab4', 2.6, 40, (0, .7, .8)); play('slow', 63.1, 'C3 Ab3 Eb4', 1.7, 62, (.5, 1, .8)); play('slow', 64.7, 'G2 D3 B3', 2.0, 56, (.8, .8, 0)); tone(PED, 60.6, 'F2', .07, 2.4, .8, .8); tone(PED, 63.1, 'Ab1', .10, 1.6, .5, .6); tone(PED, 64.7, 'G1', .10, 1.8, .4, 1.2); hit('gong_p.wav', 63.1, .18)
# 66.6: the harbour. One thin note, and then not even that. From 68.5 on there is silence until long after the front.
play('vln', 66.3, 'G6', 2.1, 44, (.3, .45, 0)); hit('susCymb1_bow_7.wav', 66.2, .05, 1.5, [(0, 0), (.8, 1), (2, 0), (99, 0)])
# ---- 76: what stands there
for i, (t, d, lo, mi, ch) in enumerate(((76.2, 3.0, 'C2', 'C3 G3 C4', 'C3 G3'), (79.2, 2.8, 'Ab1', 'C3 Ab3 Eb4', 'C4 Eb4'), (82.0, 2.6, 'F1', 'C3 Ab3 F4', 'Ab3 F4 C5'), (84.6, 2.5, 'C2', 'C3 G3 Eb4 G4', 'C4 G4 Eb5'))):
    v = 56 + i * 8; sw = (.3 if i == 0 else .6, .9, .9 if i < 3 else .1); play('aah', t, ch, d, v, sw); play('slow', t, mi, d, v, sw); play('cb', t, lo.replace('1', '2') if lo[0] in 'C' else lo, d, v + 20, sw); tone(PED, t, lo, .11, d, .6, .9); [tone(ORG, t, k, .050 + i * .012, d, .5, .8) for k in mi.split()]
for t, v in ((77.6, .13), (80.9, .15), (84.2, .17)): tone(BELL, t, 'C4', v, None, 0, 0, 1.8)
hit('gong_f.wav', 82.0, .16); hit('bassdrum_cresc_med.wav', 80.0, .22)
# ---- 87.6: water. The same four notes, far away, on one piano.
fate(90.3, .62, 'G3', 'Eb3', .17, d=None); tone(PIANO, 92.16, 'C2', .11); play('vln', 88.2, 'G5', 3.8, 28, (0, .5, 0)); play('slow', 92.2, 'C3', 2.2, 30, (.0, .6, 0))
# ---------------------------------------------------------------- the orchestra plays
def orchestra():
    out = np.zeros((2, N))
    for who in WHO:
        mine = [e for e in E if e[1] == who]; fs = fluidsynth.Synth(gain=.5, samplerate=float(SR), channels=16) ; fid = fs.sfload('/usr/share/sounds/sf2/FluidR3_GM.sf2'); free = [0.] * 16; ev = []
        for t, _, ks, d, v, sw in sorted(mine, key=lambda e: e[0]):
            c = min((i for i in range(16) if i != 9), key=lambda i: free[i] if free[i] > t - .8 else -1 + i * .001); free[c] = t + d; [ev.append((t, 2, c, k, v)) for k in ks]; [ev.append((t + d, 0, c, k, 0)) for k in ks]; s = sw or (1, 1, 1); ev.append((t - .002, 1, c, 11, int(min(127, s[0] * 108))))
            if sw: [ev.append((t + d * i / 40, 1, c, 11, int(min(127, 108 * np.interp(i / 40, [0, .5, 1], s))))) for i in range(41)]
        for c in range(16):
            if c != 9: fs.program_select(c, fid, 0, WHO[who]); fs.cc(c, 7, 110); fs.cc(c, 10, PAN[who]); fs.cc(c, 91, 0); fs.cc(c, 93, 0)
        ev.sort(key=lambda e: (e[0], e[1])); pos = 0; got = []
        for t, kind, c, a, b in ev:
            i = min(N, max(0, int(t * SR)))
            if i > pos: got.append(fs.get_samples(i - pos)); pos = i
            fs.noteon(c, a, b) if kind == 2 else fs.noteoff(c, a) if kind == 0 else fs.cc(c, a, b)
        if pos < N: got.append(fs.get_samples(N - pos))
        x = np.concatenate(got).reshape(-1, 2).T / 32768; fs.delete(); LEV = dict(str=.8, trem=.9, slow=.95, cel=1.0, cb=1.1, hrn=.75, brs=.7, aah=.85, ooh=.9, vln=.5, pizz=.7, vla=.7)[who]; out += x * LEV * 1.7
    return out
O = orchestra(); put(dry, O, 0); put(far, O, 0)
ir = hall(3.4); mixd = dry * .72 + wet(np.array([high(c, 90) for c in far]), ir, .42)
# Nothing of the music hangs into the silence, and the last second of every part is dark.
gate = curve(N, [(0, 1), (5.5, 1), (6.1, .5), (6.6, 1), (58.15, 1), (58.24, .16), (58.9, .5), (59.4, 1), (67.4, 1), (68.5, 0), (75.6, 0), (76.2, 1), (87.0, 1), (87.9, .25), (88.6, 1), (93.4, 1), (94.9, 0), (95, 0)]); mixd *= gate; mixd = np.array([high(c, 28) for c in mixd])
def level(x, a, b): return 20 * np.log10(rms(x[:, int(a * SR):int(b * SR)]) + 1e-9)
# A slow hand on the fader keeps the parts together.
for a, b in ((0, 6), (6.3, 32), (33, 39), (40, 46.5), (49.4, 58), (59, 66), (76.5, 87), (88.5, 94)): print(f'{a:5}-{b:5} {level(mixd, a, b):6.1f} dB')
mixd = mixd * .80 / np.quantile(np.abs(mixd), .9997); mixd = np.where(np.abs(mixd) > .7, np.sign(mixd) * (.7 + .22 * np.tanh((np.abs(mixd) - .7) / .22)), mixd)
np.save('/home/claude/snd/out/score.npy', mixd.astype(np.float32)); save(mixd, '/home/claude/slimo/film-score.mp3', 112)
for a, b in ((0, 6), (6.3, 32), (33, 39), (40, 46.5), (49.4, 58), (59, 66), (68.6, 75), (76.5, 87), (88.5, 94)): print(f'{a:5}-{b:5} {level(mixd, a, b):6.1f} dB  phone {level(np.array([high(c, 260, 4) for c in mixd]), a, b):6.1f}')
