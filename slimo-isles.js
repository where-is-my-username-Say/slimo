'use strict';
// The sea and the islands in it: where they lie, where their shores are, who may be where, how a boat moves and where the sea
// wind blows. Data and rules only, no drawing. Loads before slimo-world.js, which adds the islands to the map.
globalThis.SlimoIsles = (() => {
  const SEA = -1.3, EDGE = 960, TAU = Math.PI * 2, clamp = (v, a, b) => v < a ? a : v > b ? b : v, smooth = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
  // base: the camp of the guards, arena: the main boss, areas: named places, chiefs: smaller bosses. All in metres from the middle of the world.
  const list = [
    { id: 'desert', name: 'Sunken Desert', isle: true, tier: 6, level: 25, x: -640, z: 60, r: 158, color: 0xf0c070, trees: 0, wob: [.055, 3, .4, .035, 7, 1.7],
      landing: { x: -500, z: 70 }, arena: { name: 'The Swallowed Court', x: -716, z: -6, yaw: 1.35, r: 19 }, base: { name: 'Pyramid Of The Lost Sun', x: -640, z: 128, yaw: Math.PI, r: 20 },
      areas: [['oasis', 'Last Drop Oasis', -574, 22, 15], ['bones', 'The Long Ribs', -590, 150, 14], ['race', 'Dune Track', -664, 56, 26], ['pillars', 'Whispering Pillars', -640, -40, 14], ['jars', 'Jar Bazaar', -540, 118, 12]],
      chiefs: [{ kind: 'skitter', name: 'Queen Of Tails', x: -604, z: -66 }, { kind: 'glassman', name: 'The Clear King', x: -748, z: 92 }, { kind: 'jarling', name: 'Grandmother Jar', x: -556, z: 166 }],
      quick: [[-612, 74, 6.5], [-690, 34, 7], [-586, 104, 5.5], [-700, 104, 6], [-652, -8, 5.5], [-560, -18, 5], [-676, 140, 5.5]], mounts: [[-762, 40, 26, 44], [-744, -66, 24, 38], [-690, -84, 20, 30], [-786, 96, 18, 26], [-560, -72, 15, 22], [-672, 190, 16, 22], [-520, 156, 12, 15]] }
  ];
  const wobble = (q, a) => 1 + q.wob[0] * Math.sin(a * q.wob[1] + q.wob[2]) + q.wob[3] * Math.sin(a * q.wob[4] + q.wob[5]), shore = (q, x, z) => q.r * wobble(q, Math.atan2(x - q.x, z - q.z));
  // How far inside the shore of an island a point is. Below nothing: in the water.
  const depth = (q, x, z) => shore(q, x, z) - Math.hypot(x - q.x, z - q.z), isleAt = (x, z, pad = 0) => list.find(q => Math.abs(x - q.x) < q.r * 1.2 + pad && Math.abs(z - q.z) < q.r * 1.2 + pad && depth(q, x, z) > -pad) || null;

  // ------------------------------------------------------------ rules that need the map. world is the unfinished map.
  function join(W) {
    const cape = (x, z) => { const q = W.castle.along(x, z); return q.s > 236 && q.s < 432 ? Math.max(0, Math.abs(q.t) - 24) : 99; }, ring = (x, z) => Math.hypot(x / W.x, z / W.z);
    // In the open water: past the edge of the main land, not on an island, not at the castle.
    const atSea = (x, z) => ring(x, z) > 1 && !W.castle.near(x, z, 4) && !isleAt(x, z);
    // Keeps something where it may be. True when the edge of the old map does not count for it.
    function hold(p, c = .9) {
      if (ring(p.x, p.z) <= 1) return false; if (p.boat) { const d = Math.hypot(p.x, p.z); if (d > EDGE) { p.x *= EDGE / d; p.z *= EDGE / d; p.kx *= .4; p.kz *= .4; } return true; }
      const q = isleAt(p.x, p.z, 26); if (!q) return false; const d = depth(q, p.x, p.z) - 1.5 - c; if (d < 0) { const r = Math.hypot(p.x - q.x, p.z - q.z) || 1, k = (r + d) / r; p.x = q.x + (p.x - q.x) * k; p.z = q.z + (p.z - q.z) * k; if (p.kx !== undefined) { p.kx *= .5; p.kz *= .5; } } return true;
    }
    return { atSea, hold, cape, ring };
  }
  // ------------------------------------------------------------ the boat. The page and the world both call this right before a step, so they agree.
  // On water it is fast and drifts, on land it is slow and slides downhill. slope: how the ground climbs along x and z, if anybody knows.
  const BOAT = { sea: 2.15, land: .74, drift: .13, slide: 150, wind: .22 };
  function sail(p, dt, slope, sea, wind, swept) {
    if (!p.boat) { p.grip = 1; return 1; } if (sea && swept) { p.grip = BOAT.drift; const v = wind.fast * 12.5 * dt; p.kx += wind.x * v; p.kz += wind.z * v; return .22; } if (sea) { p.grip = BOAT.drift; if (wind) { p.kx += wind.x * 12.5 * 7.35 * BOAT.wind * dt; p.kz += wind.z * 12.5 * 7.35 * BOAT.wind * dt; } return BOAT.sea; }
    p.grip = .3; if (slope) { const steep = Math.hypot(slope[0], slope[1]); if (steep > .1) { p.kx -= slope[0] * BOAT.slide * dt; p.kz -= slope[1] * BOAT.slide * dt; } } return BOAT.land;
  }
  // The sea wind blows to the next island whose boss still stands. beaten: a function that knows.
  function next(beaten, boss) { return list.find(q => !beaten(boss(q.id))) || list.at(-1); }
  function windAt(x, z, to) { if (!to) return { x: 0, z: 0 }; const g = to.landing || to, dx = g.x - x, dz = g.z - z, d = Math.hypot(dx, dz) || 1, k = smooth(6, 60, d); return { x: dx / d * k, z: dz / d * k }; }
  // Where the sea is calm: along the old shore, round every island that is open to you, and on the way between them. Anywhere else you are
  // lost, or on your way to an island whose turn has not come. open: islands you have beaten, and the next one.
  const CALM = 105, WAY = 125;
  function calm(x, z, W, open) {
    if (Math.hypot(x, z) < Math.hypot(W.x * x, W.z * z) / (Math.hypot(x, z) || 1) + CALM || W.castle.near(x, z, 40)) return true; let from = { x: 0, z: 0 };
    for (const q of open) { if (Math.hypot(x - q.x, z - q.z) < q.r + CALM) return true; const dx = q.x - from.x, dz = q.z - from.z, u = clamp(((x - from.x) * dx + (z - from.z) * dz) / (dx * dx + dz * dz), 0, 1); if (Math.hypot(from.x + dx * u - x, from.z + dz * u - z) < WAY) return true; from = q; } return false;
  }
  // The current of the storm: straight to the landing of the island, or round the old land when that is in the way.
  const ROUND = 515;
  function currentAt(x, z, to) {
    const g = to.landing || to, dx = g.x - x, dz = g.z - z, d = Math.hypot(dx, dz) || 1, u = clamp(-(x * dx + z * dz) / (d * d), 0, 1), r = Math.hypot(x, z) || 1; let vx = dx / d, vz = dz / d;
    if (Math.hypot(x + dx * u, z + dz * u) < ROUND - 14 && d > 60) { const side = x * dz - z * dx > 0 ? 1 : -1, push = clamp((ROUND + 12 - r) / 60, -1, 1); vx = -z / r * side + x / r * push; vz = x / r * side + z / r * push; const l = Math.hypot(vx, vz) || 1; vx /= l; vz /= l; }
    return { x: vx, z: vz, fast: 9 + 29 * smooth(8, 120, d) };
  }
  // Waves, the same sums as in the shader of slimo-sea.js. Low near a shore.
  const WAVES = [[.9, .45, .052, .30, .9], [-.35, .94, .083, .19, 1.25], [.72, -.69, .131, .10, 1.7], [-.97, -.26, .21, .05, 2.3]];
  const wave = (x, z, t) => WAVES.reduce((h, [a, b, k, m, v]) => h + m * Math.sin((x * a + z * b) * k * TAU * .5 + t * v), 0);
  // ------------------------------------------------------------ what stands on an island. cover is the list of the whole map; everything solid goes in there.
  function furnish(q, { cover, seeded, walk }) {
    const rnd = seeded(q.id.length * 7919 + 77), things = [], put = (kind, x, z, r, height, extra = {}) => { const o = { kind, zone: q.id, x, z, r, height, yaw: 0, ...extra }; things.push(o); if (r) cover.push(o); return o; }, place = o => { const s = Math.sin(o.yaw), c = Math.cos(o.yaw); o.world = (x, z) => ({ x: o.x + x * c + z * s, z: o.z + z * c - x * s }); o.inside = (x, z, grow = 0) => Math.hypot(x - o.x, z - o.z) < o.r + grow; };
    place(q.base); place(q.arena); for (const [x, z, r, height] of q.mounts) put('mount', x, z, r * .98, height);
    const busy = (x, z, r) => depth(q, x, z) < 4 + r || cover.some(c => c.zone === q.id && Math.hypot(c.x - x, c.z - z) < c.r + r) || [q.base, q.arena].some(o => Math.hypot(o.x - x, o.z - z) < o.r + r + 5) || q.areas.some(o => Math.hypot(o.x - x, o.z - z) < o.r + r) || q.chiefs.some(o => Math.hypot(o.x - x, o.z - z) < 9 + r) || q.quick.some(([a, b, c]) => Math.hypot(a - x, b - z) < c + r + 1.5) || Math.hypot(q.landing.x - x, q.landing.z - z) < 13 + r || (q.track || []).some((g, i) => { const n = q.track[(i + 1) % q.track.length], dx = n.x - g.x, dz = n.z - g.z, u = Math.max(0, Math.min(1, ((x - g.x) * dx + (z - g.z) * dz) / (dx * dx + dz * dz))); return Math.hypot(g.x + dx * u - x, g.z + dz * u - z) < 3.4 + r; });
    const strew = (kind, n, r, height, extra = () => ({}), from = 0, to = 1) => { for (let k = 0, left = n; k < 900 && left > 0; k++) { const a = rnd() * TAU, d = Math.sqrt(from * from + rnd() * (to * to - from * from)) * q.r, x = q.x + Math.sin(a) * d, z = q.z + Math.cos(a) * d, R = r * (.75 + rnd() * .5); if (busy(x, z, R + .6)) continue; put(kind, x, z, R, height * R / r, { yaw: rnd() * TAU, s: R / r, n: Math.floor(rnd() * 9), ...extra() }); left--; } };
    ({ desert() {
      const at = id => q.areas.find(a => a.look === id), ring = (o, r, n, run, from = 0) => { for (let i = 0; i < n; i++) { const a = from + i / n * TAU; run(o.x + Math.sin(a) * r, o.z + Math.cos(a) * r, a, i); } };
      // The pyramid: walls that lean outward, a hall behind the gate, and a shut treasure room at the back that has no door.
      { const b = q.base, half = 17, wall = (x, z, r = 2.7) => { const p = b.world(x, z); put('wall', p.x, p.z, r, 9); }; for (let t = -half; t <= half; t += 2.4) { wall(t, -half); wall(-half, t); wall(half, t); if (Math.abs(t) > 5) wall(t, half); } for (let t = -14; t <= 14; t += 1.4) wall(t, -4.6, .9);
        put('pyramid', b.x, b.z, 0, 0, { yaw: b.yaw, half }); for (const [x, z] of [[-8, 3], [8, 3], [-8, 10], [8, 10]]) { const p = b.world(x, z); put('brazier', p.x, p.z, .8, 1.8, { yaw: b.yaw }); } for (const x of [-9, 9]) { const p = b.world(x, half + 6.5); put('sphinx', p.x, p.z, 2.4, 5, { yaw: b.yaw, n: x > 0 ? 1 : 0 }); } const s = b.world(0, -1.2); put('sarcophagus', s.x, s.z, 1.5, 1.4, { yaw: b.yaw }); q.vault = { ...b.world(0, -10), way: b.world(0, half + 4.5), r: 5 }; for (const x of [-10, -6, 7, 11]) { const p = b.world(x, -12 + (x & 3) * .8); put('goldpile', p.x, p.z, 1.1, .8, { n: x + 10 }); } }
      // The Swallowed Court: old columns round a bowl of soft sand, two stone faces that look at you.
      { const a = q.arena, open = g => Math.abs(Math.atan2(Math.sin(g - a.yaw), Math.cos(g - a.yaw))) < .32; ring(a, a.r + 1, 22, (x, z, g, i) => { if (!open(g)) put('column', x, z, 1.15, 5, { yaw: g, n: i, s: 1 }); }); for (const e of [-1, 1]) { const g = a.yaw + Math.PI + e * .42; put('face', a.x + Math.sin(g) * (a.r + 6), a.z + Math.cos(g) * (a.r + 6), 3.6, 8, { yaw: g + Math.PI, n: e }); } }
      { const o = at('oasis'); cover.push({ kind: 'water', zone: q.id, x: o.x, z: o.z, r: 6.6, height: .2 }); things.push({ kind: 'pool', zone: q.id, x: o.x, z: o.z, r: 7.4 }); ring(o, 9, 11, (x, z, g, i) => { if (i % 4 !== 1) put('palm', x + rnd() - .5, z + rnd() - .5, .45, 6, { yaw: g + Math.PI + rnd() - .5, s: .85 + rnd() * .4, n: i }); }); put('tent', o.x + 11.5, o.z - 7, 2.2, 3, { yaw: -2.3 }); put('fire', o.x + 8.4, o.z - 9.6, .8, .7); }
      { const o = at('bones'); for (let i = 0; i < 8; i++) for (const e of [-1, 1]) { const w = 3.4 + Math.sin((i + 1) / 9 * Math.PI) * 2.6; put('rib', o.x - 10 + i * 2.9, o.z + e * w, .5, 6, { yaw: e > 0 ? 0 : Math.PI, s: .7 + Math.sin((i + 1) / 9 * Math.PI) * .5, n: i }); } put('bigskull', o.x + 16.5, o.z, 2.8, 4.5, { yaw: Math.PI / 2 }); }
      { const o = at('race'), list = []; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, r = o.r * (1 + .24 * Math.sin(a * 3 + .6)); list.push({ x: o.x + Math.sin(a) * r, z: o.z + Math.cos(a) * r * .82 }); } q.track = list.map((p, i) => { const n = list[(i + 1) % 12], b = list[(i + 11) % 12]; return { ...p, yaw: Math.atan2(n.x - b.x, n.z - b.z) }; }); q.track.forEach((p, i) => { for (const e of [-1, 1]) put('flag', p.x + Math.cos(p.yaw) * e * 3.6, p.z - Math.sin(p.yaw) * e * 3.6, .3, 3.6, { yaw: p.yaw, n: i, side: e }); }); }
      { const o = at('pillars'); ring(o, 8.5, 9, (x, z, g, i) => put('hoodoo', x + rnd() * 2 - 1, z + rnd() * 2 - 1, 1.3 + (i % 3) * .3, 7 + (i % 4) * 1.6, { yaw: g, n: i }), .3); put('hoodoo', o.x, o.z, 2.1, 12, { n: 4 }); }
      { const o = at('jars'); for (let i = 0; i < 3; i++) { const a = i * 2.1 + .5; put('stall', o.x + Math.sin(a) * 6.4, o.z + Math.cos(a) * 6.4, 1.8, 2.8, { yaw: a + Math.PI, n: i }); } for (let i = 0; i < 15; i++) { const a = i * 2.4, d = 2.4 + (i % 4) * 2.3; const x = o.x + Math.sin(a) * d, z = o.z + Math.cos(a) * d; if (!cover.some(c => c.zone === q.id && Math.hypot(c.x - x, c.z - z) < c.r + .9)) put('jar', x, z, .6, 1.4, { yaw: a, n: i, s: .8 + (i % 3) * .25 }); } }
      { const l = q.landing; put('wreck', l.x + 7, l.z - 15, 3.4, 5, { yaw: .7 }); put('fire', l.x - 5, l.z + 6, .8, .7); put('tent', l.x - 9, l.z + 9, 2.2, 3, { yaw: 2.2 }); for (const [x, z] of [[-4, -8], [8, 10], [2, 14]]) put('palm', l.x + x, l.z + z, .45, 6, { yaw: x, s: 1.05, n: z & 7 }); }
      strew('palm', 26, .45, 6, () => ({}), .84, .95); strew('cactus', 46, .6, 3); strew('boulder', 26, 1.4, 1.7); strew('column', 14, 1, 4, () => ({ lone: true })); strew('hoodoo', 7, 1.7, 8.5, () => ({}), .3, .8); strew('bones', 9, .9, .8);
    } })[q.id]?.();
    // Monsters: the guards of the pyramid, the ones that roam, the chiefs, and the boss in its bowl. Then chests and the checkpoint.
    const nodes = [{ rank: 'boss', ...walk(q.arena.x, q.arena.z, 2.4) }], chests = [], add = (rank, kind, p, extra) => nodes.push({ rank, kind, ...p, ...extra });
    for (const [i, [x, z]] of [[-4, 7], [4.6, 7], [0, 24], [-6, 24], [6, 24], [-12, 27], [12, 27]].entries()) { const p = q.base.world(x, z); add(i < 3 ? 'elite' : 'normal', i % 2 ? 6 : 1, walk(p.x, p.z, 1.6), { guard: true }); }
    for (const c of q.chiefs) add('elite', 0, walk(c.x, c.z, 2), { chief: { kind: c.kind, name: c.name } });
    for (let n = 0, tries = 0; n < 30 && tries < 5000; tries++) { const spot = q.areas[n % 7], a = rnd() * TAU, d = spot ? Math.sqrt(rnd()) * (spot.r + 9) : Math.sqrt(rnd()) * q.r * .93, x = (spot || q).x + Math.sin(a) * d, z = (spot || q).z + Math.cos(a) * d, w = walk(x, z, 1.7); if (Math.hypot(w.x - x, w.z - z) > .1 || depth(q, x, z) < 8 || q.base.inside(x, z, 4) || q.arena.inside(x, z, 7) || Math.hypot(x - q.landing.x, z - q.landing.z) < 22 || q.quick.some(([a, b, c]) => Math.hypot(a - x, b - z) < c + 1) || nodes.some(o => Math.hypot(o.x - x, o.z - z) < 6)) continue; add(n >= 26 ? 'elite' : 'normal', n % 8, { x, z }); n++; }
    const chest = (x, z, extra = {}) => { const p = walk(x, z, 1.1); chests.push({ ...p, yaw: Math.atan2(q.x - p.x, q.z - p.z), ...extra }); }; for (const s of q.areas) if (s.look !== 'race') chest(s.x + Math.sin(s.r) * s.r * .8, s.z + Math.cos(s.r) * s.r * .8); if (q.vault) { chest(q.vault.x - 3, q.vault.z, { base: true, secret: true }); chest(q.vault.x + 3, q.vault.z, { base: true, secret: true }); } { const p = q.base.world(-11, 0); chest(p.x, p.z, { base: true }); }
    const g = q.arena.world(0, q.arena.r + 7), check = { ...walk(g.x, g.z, 1.4), zone: q.id, land: q.id, yaw: q.arena.yaw };
    return { things, nodes, chests, check };
  }
  const ground = { slope: null }; // The page puts in how steep the land is; without it boats do not slide.
  // The long, high waves of a storm. They come on top of the others.
  const GALE = [[.62, .78, .028, 2.3, 1.7], [-.88, .47, .044, 1.25, 2.2]], gale = (x, z, t) => GALE.reduce((h, [a, b, k, m, v]) => h + m * Math.sin((x * a + z * b) * k * TAU * .5 + t * v), 0);
  return Object.freeze({ GALE, gale, furnish, ground, SEA, EDGE, BOAT, WAVES, list, shore, depth, isleAt, join, sail, next, windAt, calm, currentAt, wave });
})();
