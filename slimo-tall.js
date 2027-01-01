'use strict';
// The last island, far in the east: one mountain in four steps, each a land of its own. Where its shore, its cliffs, its ramps and roads
// are, whose ground a place is, how high it lies and what stands there. And the wave: nobody builds a ship on this side of the sea that it
// does not break, but one. Data and rules only, the browser and the Worker both run this file. Loads after slimo-giant.js, before
// slimo-isles.js. Shapes: slimo-tall-things.js. Monsters: slimo-tall-lands.js. What the wave looks like: slimo-bigwave.js.
globalThis.SlimoTall = (() => {
  const S = Math.sin, C = Math.cos, PI = Math.PI, TAU = PI * 2, X = 2200, Z = -430, clamp = (v, a, b) => v < a ? a : v > b ? b : v, smooth = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); }, mix = (a, b, t) => a + (b - a) * t, wrap = a => Math.atan2(S(a), C(a));
  // R: how far out the shore and the three cliffs are. Y: how high each step lies.
  const R = [402, 286, 191, 106], Y = [2.2, 42, 84, 130], HALF = 5.4, wob = a => 7 * S(a * 3 + 1.1) + 4.5 * S(a * 5 - .6) + 2.4 * S(a * 11 + 2), P = (a, r) => ({ x: X + S(a) * r, z: Z + C(a) * r });
  const cliff = (i, a) => i ? R[i] + wob(a + i * 1.9) * (i === 3 ? .55 : .8) : R[0] + 12 * S(a * 2 + .7) + 9 * S(a * 4 - 1) + 5 * S(a * 7 + 2) + 2.6 * S(a * 15) - 20 * Math.exp(-((wrap(a + PI / 2) / .10) ** 2)); // A small bay where the pier is.
  // Three ramps, cut into the cliffs. a: where it begins, span: how far round it goes. It begins outside the cliff and ends inside.
  const ramps = [[1, .33, .40], [2, 2.30, .60], [3, 4.20, 1.20]].map(([i, a, span]) => ({ i, a, span, r: u => { u = clamp(u, 0, 1); return cliff(i, a + span * u) + mix(12, -13, u); } }));
  // Where on a ramp a point is: u along it, 0 below and 1 above, off: metres from its middle, outwards. Nothing when it is far from it.
  function onRamp(x, z, pad = 0) { const dx = x - X, dz = z - Z, r = Math.hypot(dx, dz), a = Math.atan2(dx, dz); for (const q of ramps) { if (Math.abs(r - R[q.i]) > 34 + pad) continue; const m = q.a + q.span / 2, d = wrap(a - m), u = d / q.span + .5, e = pad / (r * q.span); if (u < -e || u > 1 + e) continue; const off = r - q.r(u); if (Math.abs(off) < HALF + pad) return { q, u, off }; } return null; }
  const land = (id, name, i, level, color, more) => { const q = { id, name, isle: true, giant: 2, step: i, live: true, tier: 21 + i, level, x: X, z: Z, r: R[i], color, trees: 0, wob: [0, 1, 0, 0, 1, 0], quick: [], mounts: [], chiefs: [], ...more }, at = o => Object.assign(o, P(o.a, o.d)); at(q.landing); for (const o of [q.arena, q.base]) { at(o); o.yaw = o.look ?? 0; delete o.look; } q.chiefs.forEach(at); q.mounts = q.mounts.map(([a, d, r, h]) => { const o = P(a, d); return [o.x, o.z, r, h]; }); q.areas = q.areas.map(([look, name, a, d, r]) => ({ look, name, ...P(a, d), r, zone: id })); q.mark = P(more.mark[0], more.mark[1]);
    q.pick = rnd => { const a = rnd() * TAU, o = R[i] - 4, n = i < 3 ? R[i + 1] + 4 : 0; return P(a, Math.sqrt(n * n + rnd() * (o * o - n * n))); }; return q; };
  // Which way a gate looks: a is where it stands, turn: 0 looks out to sea, PI / 2 along the ring.
  const lands = [
    land('breaker', 'Breaker Coast', 0, 90, 0x7fb89a, { landing: { a: -PI / 2, d: 366 }, mark: [-1.2, 345], arena: { name: 'The Turtle Yard', a: 1.75, d: 357, look: 1.75 + PI, r: 26 }, base: { name: 'Wreckers’ Rest', a: 2.72, d: 355, look: 2.72 + PI, r: 19 }, chiefs: [{ kind: 'plankcrab', name: 'The Harbour Master', a: -.42, d: 350 }, { kind: 'driftman', name: 'Four Ships In One', a: -2.42, d: 345 }],
      areas: [['highwreck', 'The Ship On The Rock', -1.95, 340, 15], ['shells', 'Shell Garden', -.85, 355, 14], ['pools', 'Tide Pools', -.02, 352, 15], ['boards', 'Board Rack Beach', 1.12, 358, 14], ['firstfall', 'Where The Water Lands', 2.22, 310, 14], ['posts', 'The Counting Posts', -2.86, 350, 13]], mounts: [[.72, 364, 11, 24], [1.42, 372, 9, 18], [3.05, 372, 10, 22], [-2.15, 376, 9, 20], [-.62, 380, 8, 16], [.18, 380, 8, 17]] }),
    land('hanging', 'Hanging Jungle', 1, 100, 0x3f9a5a, { landing: { a: .84, d: 262 }, mark: [1.9, 240], arena: { name: 'Under The Old Canopy', a: -.95, d: 226, look: -.95, r: 24 }, base: { name: 'The Rope Houses', a: 1.62, d: 223, look: 1.62, r: 19 }, chiefs: [{ kind: 'longarm', name: 'Uncle Two Storeys', a: .12, d: 236 }, { kind: 'lampmoth', name: 'The Moon’s Mistake', a: -2.05, d: 236 }],
      areas: [['midfall', 'The Middle Fall', 2.16, 214, 13], ['bridges', 'Three Rope Bridges', .42, 232, 13], ['glowcaps', 'Night Garden', -.32, 230, 13], ['bigroot', 'The Root That Came Down', -1.55, 232, 13], ['nesttree', 'Nest As Big As A House', -2.72, 236, 13]], mounts: [[1.22, 270, 8, 22], [-.62, 272, 8, 20], [-1.8, 272, 7, 18], [3.02, 270, 8, 20], [-2.38, 212, 8, 22]] }),
    land('windbone', 'Windbone Ridge', 2, 110, 0xa8a49a, { landing: { a: 3.06, d: 166 }, mark: [.05, 150], arena: { name: 'The Giant’s Lap', a: .72, d: 139, look: .72, r: 23 }, base: { name: 'Fort Hold On', a: -2.55, d: 135, look: -2.55, r: 19 }, chiefs: [{ kind: 'cliffram', name: 'Old Head First', a: 1.62, d: 148 }, { kind: 'galewing', name: 'She Who Steers', a: -.42, d: 162 }],
      areas: [['ribs', 'Walk Through The Ribs', 2.05, 146, 13], ['statues', 'The Ones Who Waited', 1.2, 150, 11], ['harps', 'Wind Harps', .14, 146, 11], ['skull', 'The Listening Skull', -.62, 143, 10], ['topfall', 'Where The Water Begins To Fall', 2.52, 130, 10]], mounts: [[2.3, 176, 7, 24], [-.1, 178, 7, 22], [1.42, 178, 6, 20], [.42, 178, 6, 18]] }),
    land('crown', 'The Crown', 3, 120, 0xf0e2b0, { landing: { a: 5.62, d: 80 }, mark: [0, 0], arena: { name: 'The Seat Of The First Dragon', a: 2.36, d: 24, look: 2.36 + PI, r: 28 }, base: { name: 'The Last Camp', a: 3.86, d: 66, look: .72, r: 19 }, chiefs: [{ kind: 'starknight', name: 'The Lamp That Stayed', a: -.12, d: 68 }, { kind: 'cometfox', name: 'Tail Of The Year', a: 1.12, d: 78 }],
      areas: [['starpool', 'The Star Pool', .42, 58, 11], ['stairs', 'Stairs To Nothing', 1.75, 78, 9], ['bells', 'Bells Of The Four Winds', 3.12, 80, 9]], mounts: [[.12, 97, 8, 40], [.62, 98, 9, 56], [1.18, 99, 8, 44], [1.72, 98, 10, 62], [2.26, 97, 8, 46], [2.80, 98, 10, 66], [3.36, 97, 8, 42], [3.9, 99, 8, 50], [-.42, 97, 7, 36]] })
  ], byId = Object.fromEntries(lands.map(q => [q.id, q])), city = null;
  const tiers = [[104000, 422, 2780, 3060], [131000, 460, 3080, 3600], [165000, 501, 3400, 4240], [208000, 546, 3760, 5000]].map(([hp, def, atk, xp], i) => ({ hp, def, atk, elite: 3.5, big: 3.5 + i * .06, cap: 200 + i * 7, xp, coins: [380 + i * 45, 500 + i * 60] }));

  // ------------------------------------------------------------ roads: a round on every step, the ramps between them, a way to every gate
  const roads = []; {
    // How far out the round runs: past arenas and camps on the side where there is room.
    const usual = [324, 251, 166, 72], past = [303, 268, 172, 72], round = i => a => { let r = usual[i]; for (const o of [lands[i].arena, lands[i].base]) { const k = smooth(.30 + 20 / o.d, .10 + 22 / o.d, Math.abs(wrap(a - o.a))); r = mix(r, past[i], k); } return r; };
    for (let i = 0; i < 3; i++) { const f = round(i), p = []; const n = Math.round(TAU * usual[i] / 2.5); for (let k = 0; k <= n; k++) { const a = k / n * TAU, o = P(a, f(a) + 2.2 * S(a * 9)); p.push([o.x, o.z]); } roads.push(p); }
    const line = (a, b) => { const l = Math.hypot(b.x - a.x, b.z - a.z), n = Math.max(1, Math.round(l / 2.5)), p = []; for (let k = 0; k <= n; k++) { const u = k / n, w = Math.min(3, l * .05) * S(u * PI) * S(a.x + b.z); p.push([mix(a.x, b.x, u) + (b.z - a.z) / l * w, mix(a.z, b.z, u) - (b.x - a.x) / l * w]); } roads.push(p); };
    for (const q of ramps) { const p = [], n = Math.round(q.span * R[q.i] / 2.5); for (let k = 0; k <= n; k++) { const u = k / n, o = P(q.a + q.span * u, q.r(u)); p.push([o.x, o.z]); } roads.push(p); const f0 = round(q.i - 1), a0 = q.a - 14 / R[q.i], a1 = q.a + q.span + 14 / R[q.i]; line(P(a0, f0(a0)), P(q.a, q.r(0))); if (q.i < 3) line(P(q.a + q.span, q.r(1)), P(a1, round(q.i)(a1))); else { const top = P(q.a + q.span, q.r(1)), gate = P(5.5, 24); line(top, gate); line(gate, lands[3].areas[0]); line(gate, P(3.86, 40)); } }
    line(P(-PI / 2, 386), P(-PI / 2, 324));
    for (const q of lands.slice(0, 3)) for (const o of [q.arena, q.base]) line(P(o.a, round(q.step)(o.a)), P(o.a, o.d + (round(q.step)(o.a) > o.d ? 1 : -1) * (o.r + 2)));
  }
  const cells = new Map(); for (const p of roads) for (const q of p) { const k = Math.floor(q[0] / 24) * 4096 + Math.floor(q[1] / 24); if (!cells.has(k)) cells.set(k, []); cells.get(k).push(q); } const roadAt = (x, z) => { let d = 99; const i = Math.floor(x / 24), j = Math.floor(z / 24); for (let a = i - 1; a <= i + 1; a++) for (let b = j - 1; b <= j + 1; b++) for (const q of cells.get(a * 4096 + b) || []) { const e = Math.hypot(q[0] - x, q[1] - z); if (e < d) d = e; } return d; };

  // ------------------------------------------------------------ whose ground it is
  const near = (x, z, pad = 0) => Math.abs(x - X) < 510 + pad && Math.abs(z - Z) < 510 + pad, was0 = (x, z) => cliff(0, Math.atan2(x - X, z - Z)) - Math.hypot(x - X, z - Z), GC = globalThis.SlimoGiant;
  const open = GC?.Coast ? GC.Coast({ X, Z, W: 510, D: 510, old: was0, capes: [[24, 62, 40, 13, 10], [62, 84, 50, 14, -14], [112, 80, 48, 14, 16], [150, 56, 40, 13, -8], [204, 82, 50, 14, 16], [238, 58, 38, 12, 0], [318, 84, 50, 14, -16]], bays: [[42, 58, 26, 0], [86, 54, 24, 0], [132, 50, 24, 0], [178, 54, 24, 0], [222, 54, 24, 0], [296, 50, 22, 0], [345, 54, 24, 0]], islets: [[42, 52, 17], [90, 56, 21], [134, 54, 13], [180, 60, 19], [342, 56, 16], [350, 82, 10]], firm: () => [...lands.filter(q => q.step === 0).flatMap(GC.placed), ...roads.flatMap(l => (l.pts || l).filter((p, i) => i % 3 === 0).map(p => [p[0] ?? p.x, p[1] ?? p.z, 15]))], calm: [[X - 400, Z, 90, 150]] }) : was0, coast = open;
  const who = { i: 0, j: 0, gap: 0 }; function own(x, z) { const a = Math.atan2(x - X, z - Z), r = Math.hypot(x - X, z - Z); let i = 0; while (i < 3 && r < cliff(i + 1, a)) i++; const up = i < 3 ? r - cliff(i + 1, a) : 1e9, down = i ? cliff(i, a) - r : 1e9; who.i = i; who.j = i < 3 && up < down ? i + 1 : Math.max(0, i - 1); who.gap = Math.min(up, down); return who; }
  // How far from every edge a point is, on its own step. A ramp counts as firm ground.
  const EDGE = 5.2; function depth(q, x, z) { const c = coast(x, z), o = own(x, z), w = onRamp(x, z, 4); if (o.i !== q.step) return -Math.max(.5, o.gap) - Math.abs(o.i - q.step) * 20; if (w && Math.abs(w.off) < HALF) return Math.min(c, HALF + 1.5 - Math.abs(w.off)); return Math.min(c, o.gap - EDGE + 1.5, w ? Math.abs(w.off) - HALF : 1e9); }
  const landAt = (x, z, pad = 0) => near(x, z, pad) && coast(x, z) > -pad ? lands[own(x, z).i] : null;
  // Nobody walks up a cliff or falls off one: back to the side you are on. A ramp has two sides and two ends.
  function wall(p, c = .9) {
    const dx = p.x - X, dz = p.z - Z, r = Math.hypot(dx, dz) || 1; if (r > R[1] + 24) return false; const a = Math.atan2(dx, dz), to = v => { p.x = X + dx / r * v; p.z = Z + dz / r * v; if (p.kx !== undefined) { p.kx *= .5; p.kz *= .5; } return true; }, w = onRamp(p.x, p.z, 1.4);
    if (w) { const mid = r - w.off, side = Math.abs(w.off), end = Math.min(w.u, 1 - w.u) * w.q.span * r; if (side <= HALF) { if (end > 3 && side > HALF - c * .6) return to(mid + Math.sign(w.off) * (HALF - c * .6)); return false; } if (end > 4) return to(mid + Math.sign(w.off) * (HALF + 1.4)); }
    const o = own(p.x, p.z), k = o.gap; if (k >= EDGE - 1) return false; const i = o.i < 3 && Math.abs(r - cliff(o.i + 1, a)) <= k + .01 ? o.i + 1 : o.i, e = cliff(i, a); for (const q of ramps) if (q.i === i) { const u = wrap(a - q.a - q.span / 2) / q.span + .5, m = 7 / (r * q.span); if (u > -m && u < m && r > q.r(0) - HALF && r < q.r(0) + HALF || u > 1 - m && u < 1 + m && r > q.r(1) - HALF && r < q.r(1) + HALF) return false; } return to(r > e ? e + EDGE - 1 + .05 : e - EDGE + 1 - .05);
  }
  // Something between you: a cliff. Nobody sees or bites through forty metres of rock.
  const apart = (a, b) => near(a.x, a.z) && near(b.x, b.z) && coast(a.x, a.z) > 0 && own(a.x, a.z).i !== own(b.x, b.z).i && !onRamp(a.x, a.z, 1) && !onRamp(b.x, b.z, 1);

  // ------------------------------------------------------------ the wave
  // It lives in the water round the island. Whoever comes nearer than NEAR metres to the shore has it behind him. It needs RISE seconds to
  // reach him. Only the biggest ship there is rides over it.
  const WAVE = { near: 330, rise: 10, high: 70, fly: 3.6, ship: 'ark' };
  // Where a ship is t seconds after the wave took it: q has x, z, a.
  const flight = (q, t) => { const d = 15 * t; return { x: q.x + S(q.a) * d, z: q.z + C(q.a) * d }; };
  const inWave = (x, z) => { if (!near(x, z, WAVE.near + 30)) return false; const s = coast(x, z); return s < -14 && s > -WAVE.near; };

  // ------------------------------------------------------------ what stands on it. t: tools of slimo-isles.js furnish()
  const wild = {
    breaker: t => { t.groves('tallpalm', 26, 5, 12, .5, 11); t.groves('blackrock', 20, 4, 9, 1.5, 2.2); t.strew('wavewood', 40, .8, 1); t.strew('bigshell', 26, 1.1, 1.6); t.strew('hullpiece', 16, 1.6, 4); t.groves('seagrape', 34, 7, 8, 0, 0); t.groves('beachgrass', 60, 14, 9, 0, 0); },
    hanging: t => { t.groves('cliffpalm', 18, 5, 13, .7, 9); t.groves('umbrellatree', 15, 4, 16, 1.2, 15); t.groves('giantfern', 30, 6, 8, .5, 2); t.strew('glowcap', 46, .6, 1.8); t.strew('mossblock', 30, 1.4, 1.8); t.groves('hangflower', 26, 6, 8, 0, 0); t.groves('fern', 70, 14, 9, 0, 0); t.strew('tuft', 200, 0, 0); },
    windbone: t => { t.strew('slatespike', 40, 1.2, 5); t.groves('greyrock', 22, 4, 8, 1.4, 1.8); t.strew('bonerib', 22, .6, 5); t.strew('cairn', 24, .7, 2); t.strew('bentpine', 26, .5, 5); t.strew('windflag', 16, .3, 4); t.groves('ridgegrass', 60, 14, 9, 0, 0); },
    crown: t => { t.groves('starcrystal', 13, 4, 7, .8, 3); t.strew('snowrock', 26, 1.4, 1.8); t.strew('goldpillar', 12, .9, 7); t.strew('frostpine', 26, .7, 6); t.groves('starflower', 40, 10, 8, 0, 0); }
  };
  const ring = (n, run, from = 0) => { for (let i = 0; i < n; i++) run(from + i / n * TAU, i); };
  const camp = (t, q, kind, gap = .27, r = 18.8, n = 34) => { const b = q.base; ring(n, a => { const f = wrap(a - b.yaw); if (Math.abs(f) > gap) t.put('wall', b.x + S(a) * r, b.z + C(a) * r, 1.75, 6); }); t.put(kind, b.x, b.z, 0, 0, { yaw: b.yaw }); return (k, x, z, r, h, extra = {}) => { const p = b.world(x, z); t.put(k, p.x, p.z, r, h, { yaw: b.yaw, ...extra }); }; }, round = (o, r, n, run, from = 0) => ring(n, (a, i) => { const x = o.x + S(a) * r, z = o.z + C(a) * r; if (roadAt(x, z) > 4.6) run(x, z, a, i); }, from);
  const places = {
    breaker: (t, q) => {
      const b = camp(t, q, 'wreckersrest'); b('wall', 0, -10.5, 5, 8); for (const e of [-1, 1]) { b('wall', e * 11, -4, 2.8, 6); b('crateheap', e * 8, 8, 1.2, 1.5, { n: e + 2 }); }
      { const o = t.at('highwreck'); t.put('shiponrock', o.x, o.z, 0, 0, { yaw: .7 }); t.put('wall', o.x, o.z, 6.4, 20); }
      { const o = t.at('shells'); t.put('mothershell', o.x, o.z, 3.4, 6, { yaw: 2 }); round(o, 9, 8, (x, z, a, i) => t.put('bigshell', x, z, 1.1, 1.6, { yaw: a, n: i, s: 1.3 }), .3); }
      { const o = t.at('pools'); t.put('tidepools', o.x, o.z, 0, 0, {}); for (const [x, z] of [[-6, 5], [7, 3], [0, -8]]) t.put('blackrock', o.x + x, o.z + z, 1.5, 2, { n: 3, s: 1.2 }); }
      { const o = t.at('boards'); for (let i = 0; i < 6; i++) t.put('boardrack', o.x - 9 + i * 3.6, o.z + (i % 2 ? 3 : -3), .9, 3.4, { yaw: i % 2 ? .2 : -.2, n: i }); t.put('beachhut', o.x, o.z + 10, 2.8, 5, { yaw: PI }); }
      { const o = t.at('posts'); for (let i = 0; i < 9; i++) t.put('countpost', o.x + (i % 3 - 1) * 6, o.z + (Math.floor(i / 3) - 1) * 6, .45, 5, { n: i, yaw: i }); }
    },
    hanging: (t, q) => {
      const b = camp(t, q, 'ropehouses'); for (const [x, z] of [[0, -11], [-10, -5], [10, -5]]) b('wall', x, z, 2.2, 14);
      { const o = t.at('bridges'); t.put('ropebridges', o.x, o.z, 0, 0, { yaw: .5 }); for (const [x, z] of [[-9, -5], [8, -7], [1, 9]]) t.put('wall', o.x + x * C(.5) + z * S(.5), o.z + z * C(.5) - x * S(.5), 1.6, 14); }
      { const o = t.at('glowcaps'); round(o, 7.5, 7, (x, z, a, i) => t.put('glowcap', x, z, 1.1, 3, { yaw: a, n: i, s: 2.2 + i % 3 * .4 })); t.put('glowcap', o.x, o.z, 1.6, 6, { n: 4, s: 4 }); }
      { const o = t.at('bigroot'); t.put('bigroot', o.x, o.z, 0, 0, { yaw: 1.1 }); for (const e of [-1, 0, 1]) t.put('wall', o.x + S(1.1) * e * 6, o.z + C(1.1) * e * 6, 2.1, 6); }
      { const o = t.at('nesttree'); t.put('nesttree', o.x, o.z, 2.6, 18, { yaw: 1 }); }
    },
    windbone: (t, q) => {
      const b = camp(t, q, 'holdfort'); b('wall', 0, -10, 4.4, 8); for (const e of [-1, 1]) b('wall', e * 10, 2, 2.4, 6);
      { const o = t.at('ribs'), y = -.55; t.put('greatribs', o.x, o.z, 0, 0, { yaw: y }); for (let i = 0; i < 6; i++) for (const e of [-1, 1]) { const u = -11 + i * 4.4; t.put('wall', o.x + S(y) * u + C(y) * e * 6, o.z + C(y) * u - S(y) * e * 6, .8, 9); } }
      { const o = t.at('statues'); for (let i = 0; i < 5; i++) { const a = -.8 + i * .4, x = o.x + S(a + 1.2) * 8, z = o.z + C(a + 1.2) * 8; t.put('waitgiant', x, z, 1.7, 9, { yaw: a + 1.2 + PI, n: i }); } }
      { const o = t.at('harps'); for (let i = 0; i < 4; i++) t.put('windharp', o.x - 7 + i * 4.8, o.z + (i % 2 ? 2.5 : -2.5), 1.1, 6, { yaw: .3 * i, n: i }); }
      { const o = t.at('skull'); t.put('greatskull', o.x, o.z, 4.6, 7, { yaw: 2.4 }); }
    },
    crown: (t, q) => {
      const b = camp(t, q, 'lastcamp'); b('wall', 0, -10, 4, 6); for (const e of [-1, 1]) b('wall', e * 9.5, -4, 2.4, 5);
      { const o = t.at('starpool'); t.put('starpool', o.x, o.z, 0, 0, {}); round(o, 9.4, 9, (x, z, a, i) => t.put('starcrystal', x, z, .9, 3.4, { yaw: a, n: i, s: 1.1 + i % 3 * .2 })); }
      { const o = t.at('stairs'); t.put('skystairs', o.x, o.z, 0, 0, { yaw: 1.75 }); t.put('wall', o.x, o.z, 3, 12); }
      { const o = t.at('bells'); for (let i = 0; i < 4; i++) { const a = i * PI / 2 + .4; t.put('windbell', o.x + S(a) * 5.4, o.z + C(a) * 5.4, .8, 6, { yaw: a, n: i }); } }
    }
  };
  // The faces of the cliffs: pieces side by side, each as wide as its share of the round. They belong to the step below. FALL: one water
  // falls over all three, always on the same side.
  const FALL = [2.22, 2.16, 2.56]; // for the cliffs 1, 2 and 3: it lands on the step below
  function build(q, t) {
    places[q.id](t, q); const i = q.step; if (i < 3) { const n = Math.round(TAU * R[i + 1] / 11); for (let k = 0; k < n; k++) { const a = (k + .5) / n * TAU, r = ramps[i], u = wrap(a - r.a - r.span / 2) / r.span + .5; const o = P(a, cliff(i + 1, a)), cut = u > -.02 && u < 1.02; t.put('cliffface', o.x, o.z, 0, 0, { yaw: a, n: k, step: i, wide: TAU * R[i + 1] / n, u: cut ? clamp(u, 0, 1) : -1, wet: Math.abs(wrap(a - FALL[i])) * R[i + 1] < 9 }); } const f = P(FALL[i], cliff(i + 1, FALL[i]) + 1.5); t.put('skyfall', f.x, f.z, 0, 0, { yaw: FALL[i], step: i }); const m = P(FALL[i], cliff(i + 1, FALL[i]) + 9); t.put('fallpool', m.x, m.z, 6.2, .6, { yaw: FALL[i], step: i }); }
    { const r = ramps[i]; if (r) { const n = Math.round(r.span * R[r.i] / 6); for (let k = 0; k <= n; k++) { const u = k / n, a = r.a + r.span * u, o = P(a, r.r(u) + HALF - .3); if (u > .06) t.put('ramprail', o.x, o.z, 0, 0, { yaw: a, n: k, step: i }); } } }
    wild[q.id](t);
  }
  const level = (x, z) => own(x, z).i, slopes = { R, Y, HALF, cliff, ramps, onRamp, wob, FALL };
  return Object.freeze({ tiers, x: X, z: Z, r: R[0], lands, byId, city, roads, roadAt, open, coast, own, depth, landAt, near, wall, apart, level, slopes, build, P, WAVE, inWave, flight, dock: { a: -PI / 2, d: cliff(0, -PI / 2) } });
})();
