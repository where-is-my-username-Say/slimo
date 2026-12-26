# What is heard in the film of the last percent besides voices and music: cut from recordings, layered, and written one sound to a file (film-*.mp3).
# Who plays what and when: slimo-film-sound.js. ESC-50 (only clips marked CC0), Kenney (CC0), fastmotion foley (CC0), VCSL (CC0).
import sys, glob; sys.path.insert(0, '/home/claude/slimo/sculpt'); from film_kit import *
OUT = '/home/claude/slimo/'
def vc(f): return read(glob.glob(V + '**/' + f, recursive=True)[0])
def mixof(n, *p):
    o = np.zeros(int(n * SR))
    for x, t, v in p: put(o, norm(x), t, v)
    return o
def fin(x, name, v=.9, kb=72, a=.002, b=.08): return save(norm(ends(x, a, b), v), OUT + 'film-' + name + '.mp3', kb)
def even(x, w=1.0):
    # A steady bed: slow changes of loudness go away.
    e = np.sqrt(np.maximum(low(x ** 2, 1 / w, 1), 1e-9)); return x / np.maximum(e, np.median(e) * .3)
R = np.random.default_rng(11)
# ---- the explosion, in five separate recordings; the sixth is the one the player gave: film-shock.mp3
snap = mixof(1.4, (esc('2-117616-A-48', 0, .7), 0, .9), (high(esc('4-165845-A-45', 0, .5), 400), .001, .45), (vc('Anvil_Hit1_v3_rr1_Mid.wav')[:SR], .003, .10), (vc('bdrum_fff_rr1.wav')[:SR], .0, .7)); fin(soft(snap, 1.6), 'snap', .72)
bass = mixof(6.5, (speed(vc('bdrum_fff_rr1.wav'), .55), 0, 1), (speed(vc('bdrum3_fff_rr1.wav'), .62), .11, .55), (low(speed(vc('gong_fff.wav'), .36), 130), .02, .7), (low(speed(esc('5-156999-A-19', 1.0, 5), .5), 110), .05, .7)); fin(soft(low(bass, 190), 1.5) * curve(len(bass), [(0, 1), (3, .7), (6.5, 0)]), 'bass', .95, 56)
th = lambda n, r, a=0, b=None: speed(esc(n, a, b), r)
rum = mixof(24, (low(long(th('1-17808-A-12', .7), 23, 1.4, 4), 240), 0, .55), (th('5-156999-A-19', .5, 1.0), 0, .9), (th('4-161519-A-19', .55, 1.7), 3.6, .7), (th('4-156993-A-19', .5, .5), 8.2, .6), (th('5-156999-A-19', .42, 1.0), 11.5, .5), (th('4-161519-A-19', .42, 1.7), 16, .4)); fin(low(rum, 900) * curve(len(rum), [(0, .3), (.7, 1), (5, .85), (14, .5), (24, 0)]), 'rumble', .9, 64, .02, 2)
deb = np.zeros(int(7.5 * SR)); stones = [ken('impactMining_00%d' % i) for i in (0, 1, 3, 4)] + [ken('impactPlank_medium_00%d' % i) for i in range(5)] + [ken('impactWood_heavy_00%d' % i) for i in (0, 1, 2, 4)] + [ken('impactGeneric_light_00%d' % i) for i in range(5)]
for i in range(150): t = 6.4 * R.beta(1.1, 2.9); put(deb, norm(speed(stones[R.integers(len(stones))], R.uniform(.55, 1.5))), t, R.uniform(.06, .5) * (1 - t / 7.4) ** 1.3)
put(deb, norm(high(long(esc('3-94344-A-25'), 7, .5, 9), 700)) * curve(7 * SR, [(0, .2), (.3, 1), (2, .5), (7, 0)]), 0, .30); fin(soft(norm(high(deb, 110)), 1.4), 'debris', .9)
gl = np.zeros(int(4.5 * SR)); panes = [esc('3-20337%d-A-39' % i, 0, 1.2) for i in (1, 3, 4, 5)] + [esc('2-173559-A-39', 0, 1.4), esc('2-112213-A-39', .5, 2.2), esc('5-233605-A-39', .4, 1.2)]
for i in range(26): t = .0 if i == 0 else 3.4 * R.beta(1.1, 2.6); put(gl, norm(speed(panes[R.integers(len(panes))], R.uniform(.8, 1.25))), t, R.uniform(.12, .55) * (1 - t / 4.4))
fin(low(gl, 9500), 'glass')
rat = np.zeros(int(6 * SR)); tins = [ken('impactTin_medium_00%d' % i) for i in range(5)] + [ken('impactPlate_light_00%d' % i) for i in range(5)] + [ken('impactMetal_light_00%d' % i) for i in range(5)]; t = 0
while t < 5.6: put(rat, norm(speed(tins[R.integers(len(tins))], R.uniform(.7, 1.15))), t, R.uniform(.25, .8) * np.exp(-t * .62)); t += R.uniform(.022, .075) * (1 + t * .45)
put(rat, norm(high(long(esc('4-165845-A-45', .5), 5.8, .5, 5), 250)) * curve(int(5.8 * SR), [(0, 1), (1.4, .6), (5.8, 0)]), 0, .5); fin(rat, 'rattle')
ech = np.zeros(int(16 * SR))
for t, v, f, r in ((0, 1, 520, .62), (3.1, .6, 400, .54), (6.6, .5, 320, .5), (10, .2, 260, .46)): x = low(th('4-156993-A-19' if t in (0, 6.6) else '5-156999-A-19', r, .6 if t in (0, 6.6) else 1.0), f); put(ech, norm(ends(x, .25, .6)), t, v)
fin(ech, 'echo', .85, 56, .02, 1.5)
# ---- beds. They go round without a seam.
def bed(x, n, name, v, kb=64): x = loop(x, n); save(x * v / max(rms(x) * 4.2, np.abs(x).max()), OUT + 'film-' + name + '.mp3', kb)
bed(low(even(long(speed(esc('1-32373-A-35'), .8), 14, 1.2, 2)), 520) + .05 * even(high(long(esc('5-207811-A-35'), 14, 1.2, 3), 300)), 11, 'room', .8, 56)
bed(even(long(high(esc('1-29532-A-16'), 160), 14, 1.4, 5)) + .8 * even(low(long(esc('3-117504-A-16'), 14, 1.4, 6), 600)), 12, 'wind', .8)
pr = esc('3-193767-A-47', 3.0, 5.0); prop = even(long(pr, 12, .5, 7)) ; bed(prop + .7 * low(even(long(speed(pr, .5), 12, .8, 8)), 300) + .35 * even(high(long(esc('2-74361-A-47'), 12, 1, 4), 500)), 9.5, 'props', .85, 72)
# ---- machines and metal
latch, lock, ratch = ken('mechanical-latch-heavy'), ken('mechanical-lock-heavy'), ken('mechanical-ratchet-heavy')
fin(mixof(2.6, (speed(ratch, .5), 0, .35), (speed(ratch, .46), .75, .35), (low(speed(esc('5-191497-A-33', .05, 1.0), .42), 2600), .02, .85), (speed(vc('BrakeDrum1_Hammer_v2_rr1_Mid.wav')[:SR], .5), 1.80, .5), (speed(ken('impactPlate_heavy_002'), .55), 1.8, .9)), 'doors')
fin(mixof(1.5, (speed(latch, .6), 0, .6), (speed(lock, .6), .02, .6), (speed(ken('impactMetal_heavy_001'), .5), .10, 1), (speed(vc('BrakeDrum2_Hammer1_v2_rr1_Mid.wav')[:SR], .62), .10, .4), (vc('bassdrum_hit_ff.wav')[:SR], .10, .5)), 'clank')
sheet = esc('5-117773-A-16', 2.7, 3.7); fab = ken('foley-fabric-slide'); ftouch = ken('foley-fabric-touch')
fin(mixof(1.1, (speed(fab, .8), 0, .8), (high(sheet, 200), .05, .5), (speed(ken('impactSoft_heavy_000'), .8), .10, .9), (speed(ftouch, .7), .13, .8)), 'cloth-1'); fin(mixof(2.6, (speed(fab, .45), 0, .8), (speed(sheet, .7), .06, .9), (speed(ken('impactSoft_heavy_001'), .5), .32, 1), (vc('bassdrum_hit_ff.wav')[:SR], .33, .55), (speed(ftouch, .4), .36, .7), (speed(fab, .55), .7, .4), (speed(ftouch, .5), 1.1, .3), (speed(ftouch, .6), 1.5, .2)), 'cloth-2')
fin(mixof(1.6, (speed(ken('impactPunch_heavy_000'), .7), 0, 1), (vc('bdrum_fff_rr1.wav')[:int(1.5 * SR)], 0, .8), (ken('impactPlank_medium_002'), .004, .5), (speed(ken('impactGlass_light_001'), .8), .01, .25), (ken('foley-paper-slide'), .10, .3)), 'blow')
fin(mixof(1.8, (speed(ken('impactSoft_heavy_002'), .55), 0, 1), (speed(ken('impactMetal_medium_002'), .5), .02, .4), (low(esc('3-94344-A-25', 4.0, 5), 500), 0, .5), (speed(ken('impactTin_medium_003'), .6), .09, .25)), 'gear')
# ---- people
for i, (a, x) in enumerate((('a', 1.0), ('b', .86), ('c', 1.12))): fin(low(mixof(.95, (speed(fab, .9 * x), 0, .8), (speed(ftouch, .8 * x), .22 + i * .05, .5), (speed(ken('foley-card-slide'), .5 * x), .1, .10)), 5200), 'coat-' + a, .7, 56)
st = esc('1-155858-A-25'); hall1 = esc('1-155858-C-25')
for k, (f, a) in zip('abcd', (('footstep_concrete_000', .8), ('footstep_concrete_002', .76), ('footstep_concrete_003', .84), ('footstep_concrete_001', .79))): fin(mixof(.5, (high(speed(ken(f), a), 140), 0, .8), (speed(ken('impactSoft_medium_00' + str('abcd'.index(k))), .9), 0, .12)), 'step-' + k, .8, 56)
def breath(x, r=1): x = high(speed(x, r), 260, 3); return low(x, 5200)
br = esc('3-112557-A-23', 2.45, 3.6); b2 = esc('4-205526-A-23', .75, 1.65); b3 = esc('5-234335-A-23', .25, 1.0)
for k, x in (('a', breath(b3, .85)), ('b', breath(b2, .9)), ('c', breath(br, .82))): fin(x * np.hanning(len(x)) ** .5, 'breath-' + k, .7, 56, .06, .12)
tap = mixof(.35, (ken('impactWood_light_001'), 0, .5), (speed(ken('impactSoft_medium_001'), 1.4), 0, .8)); fin(tap, 'tap', .7, 56); fin(low(esc('4-181708-A-32', .9, 4.9), 3600), 'keys', .8, 56, .1, .4)
fin(mixof(2.4, *[(speed(ken('foley-paper-' + ('slide', 'touch')[i % 2]), R.uniform(.7, 1.2)), i * .16 + R.uniform(0, .1), R.uniform(.3, .8) * (1 - i / 14)) for i in range(12)]), 'paper', .8)
