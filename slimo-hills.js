'use strict';
// The shape of the land. One height map for the whole world: rolling woods, a low swamp, a climb to the Frozen Peaks, red terraces,
// dunes round the Arcane Tower and a volcano side, with mountains all round the edge. The town, the bases and the boss arenas are level.
// Fights, walking and the server stay on a flat map. Only what you see is lifted: every shader reads the same map, so ground, grass,
// trees, monsters, effects and shadows always agree. Heights are measured from where you stand, so nothing else has to know about them.
// Loads right after the world map and before anything is drawn.
globalThis.SlimoHills = (() => {
  const W = globalThis.SlimoWorld, ISLES = globalThis.SlimoIsles, SEA = ISLES.SEA, CELL = 3; let NX = Math.round(W.wide / CELL) + 1, NZ = Math.round(W.deep / CELL) + 1, WIDE = (NX - 1) * CELL, DEEP = (NZ - 1) * CELL, H = new Float32Array(NX * NZ);
  ISLES.dry(1); // While the land is made, piers and decks do not count as land.
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, smooth = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); }, mix = (a, b, k) => a + (b - a) * k;
  // ------------------------------------------------------------ noise that is the same on every device
  const hash = (i, j) => { let h = Math.imul(i, 374761393) + Math.imul(j, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
  const value = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return mix(mix(hash(i, j), hash(i + 1, j), u), mix(hash(i, j + 1), hash(i + 1, j + 1), u), v); };
  const noise = (x, z, size, seed = 0) => { x = x / size + seed * 17.3; z = z / size - seed * 9.1; return value(x, z) * .6 + value(x * 2.1 + 5, z * 2.1) * .28 + value(x * 4.3, z * 4.3 + 8) * .12; }, ridge = (x, z, size, seed) => 1 - Math.abs(noise(x, z, size, seed) * 2 - 1) * 1.9;
  // ------------------------------------------------------------ the six lands
  const LAND = {
    meadow: (x, z) => 1 + 15 * noise(x, z, 46, 1) ** 1.9 + 3 * noise(x, z, 17, 2),
    hollow: (x, z) => .8 + 10 * noise(x, z, 24, 3) ** 1.3 + 9 * smooth(60, 120, Math.abs(x)) * noise(x, z, 40, 4),
    lake: (x, z) => 12 * smooth(96, 235, -z) + 13 * Math.max(0, ridge(x, z, 50, 5)) ** 1.6 * smooth(90, 150, -z) + 2 * noise(x, z, 15, 6),
    ruins: (x, z) => { const t = noise(x, z, 52, 7) * 7.5, n = Math.floor(t), f = t - n; return (n + smooth(.5, .84, f)) * 2.7 - 4 + .7 * noise(x, z, 11, 8); },
    crystals: (x, z) => 4.4 * (1 + Math.sin(x * .058 + z * .031 + noise(x, z, 60, 9) * 7)) + 7 * noise(x, z, 34, 10) ** 2,
    obsidian: (x, z) => 11 * smooth(105, 235, -x) + 12 * Math.max(0, ridge(x, z, 44, 11)) ** 1.7 * smooth(84, 140, -x) + 2 * noise(x, z, 13, 12)
  };
  // How far the levelled places stand above the land around them. Bosses live higher up.
  const BASE = { meadow: 2.5, hollow: 1.2, lake: 2.5, ruins: 3.5, crystals: 2.5, obsidian: 3 }, ARENA = { meadow: 4, hollow: 1.4, lake: 4.5, ruins: 4, crystals: 5, obsidian: 3 };
  const PLACES = { 'Lantern Glade': -2.5, 'Mushroom Hollow': -3.5, 'Firefly Rest': 7, 'Drowned Chapel': -.6, 'Mangrove Maze': 0, 'Poison Vents': .5, 'The Old Stones': 5, 'Howling Pass': -3, 'Red Trenches': -3, 'Siege Line': 4.5, 'Canyon Cut': -4, 'Crystal Garden': 2, 'The Moon Gate': 7, 'Mana Rift': -4, 'Basalt Steps': 4, 'Smoking Field': -2, 'Old Mine': 2 };
  const LEVEL = new Set(['trunkarch', 'greatstump', 'tent', 'sunktower', 'drain', 'chapel', 'temple', 'watchtower', 'magetower', 'bigforge', 'mine', 'ruinarch', 'moongate', 'smelter', 'redshed', 'gantry', 'altar', 'monolith', 'obelisk', 'pylon', 'column']);
  function build() {
    const X = i => i * CELL - WIDE / 2, Z = j => j * CELL - DEEP / 2, town = W.town.half, near = new Float64Array(6), road = new Float32Array(NX * NZ), each = run => { for (let j = 0, k = 0; j < NZ; j++) for (let i = 0; i < NX; i++, k++) run(k, X(i), Z(j), i, j); };
    // Squares close to a list of points, with the distance to the nearest.
    const reach = (points, far) => { const d = new Float32Array(NX * NZ).fill(1e9), n = Math.ceil(far / CELL); for (const p of points) { const ci = Math.round((p.x + WIDE / 2) / CELL), cj = Math.round((p.z + DEEP / 2) / CELL), m = n + Math.ceil((p.r || 0) / CELL); for (let j = Math.max(0, cj - m); j <= Math.min(NZ - 1, cj + m); j++) for (let i = Math.max(0, ci - m); i <= Math.min(NX - 1, ci + m); i++) { const k = j * NX + i, q = Math.hypot(X(i) - p.x, Z(j) - p.z) - (p.r || 0); if (q < d[k]) d[k] = q; } } return d; };
    const stream = reach(W.stream, 40), ponds = reach(W.ponds, 18), lava = reach(W.lava, 12);
    each((k, x, z) => {
      const wob = (noise(x, z, 38, 20) - .5) * 26; let least = 1e9, sum = 0, h = 0; W.zones.forEach((q, n) => { near[n] = Math.hypot(q.x - x - wob, q.z - z + wob); if (near[n] < least) least = near[n]; }); W.zones.forEach((q, n) => { const f = Math.exp((least - near[n]) / 13); if (f < .01) return; sum += f; h += f * LAND[q.id](x, z); }); h /= sum;
      const out = Math.max(Math.abs(x), Math.abs(z)); h *= smooth(town + 5, town + 44, out); road[k] = out < town + 60 ? 99 : Math.min(99, W.roadDistance(x, z));
      // The coast. A beach climbs slowly out of the water, first sand, then a low dune, then the land. A cape rises at once and ends in rock.
      // Under water a wide shelf runs out from every beach, so the sea there is shallow and bright.
      h = Math.max(0, h); const s = W.sea.coast(x, z); if (s > 120) { H[k] = h; return; } const rock = W.sea.rocky(x, z), bump = noise(x, z, 13, 27) - .5, u = Math.max(0, 2 - s), dune = SEA + (s < 2 ? 0 : 3.3 * (1 - Math.exp(-(s - 2) / 24)) + .5 * smooth(12, 34, s) * (noise(x, z, 19, 25) - .3)), low = mix(dune, h, smooth(30, 88, s)), high = SEA + smooth(-4, 15, s) * (4.6 + 3.4 * smooth(10, 50, s) + 5 * bump) + Math.max(0, h - 5) * smooth(14, 70, s);
      const shelf = Math.min(7, .046 * u + 6 * smooth(26, 96, u) + .25 * smooth(4, 20, u) * bump), drop = Math.min(7, .1 * u + 7 * smooth(3, 30, u)), P = W.sea.peak, d = Math.hypot(x - P.x, z - P.z) * (1 + .12 * Math.sin(Math.atan2(x - P.x, z - P.z) * 5 + 1) + .16 * (noise(x, z, 17, 29) - .5)); let y = mix(low, high, rock) - mix(shelf, drop, rock);
      if (d < P.r) y = Math.max(y, 2 + P.high * Math.max(0, 1 - d / P.r) ** 1.12 * (.90 + .20 * ridge(x, z, 13, 31))); H[k] = y;
    });
    const at0 = (x, z) => H[clamp(Math.round((z + DEEP / 2) / CELL), 0, NZ - 1) * NX + clamp(Math.round((x + WIDE / 2) / CELL), 0, NX - 1)], level = [];
    for (const q of W.zones) { level.push({ x: q.base.x, z: q.base.z, r: q.base.r + 6, to: at0(q.base.x, q.base.z) + BASE[q.id], fade: 20 }, { x: q.arena.x, z: q.arena.z, r: q.arena.r + 8, to: at0(q.arena.x, q.arena.z) + ARENA[q.id], fade: q.id === 'obsidian' ? 26 : 20 }); for (const a of q.areas || []) if (PLACES[a.name] !== undefined) level.push({ x: a.x, z: a.z, r: a.r * .75, to: Math.max(0, at0(a.x, a.z) + PLACES[a.name]), fade: 17, soft: true }); }
    if (W.yard) level.push({ x: W.yard.x, z: W.yard.z, r: 14.6, to: at0(W.yard.x, W.yard.z), fade: 15 }); // Your yard stands level.
    if (W.pitch) level.push({ x: W.pitch.x, z: W.pitch.z, r: 27, to: at0(W.pitch.x, W.pitch.z), fade: 15 }); // The Egg Ball field.
    for (const b of W.barrows || []) level.push({ x: b.x, z: b.z, r: 13.5, to: at0(b.x, b.z), fade: 14 });
    for (const q of W.ice) level.push({ x: q.x, z: q.z, r: q.r + 3, to: Math.max(0, at0(q.x, q.z) - 2), fade: 15 });
    const flatten = (list, hard) => { for (const p of list) { const n = Math.ceil((p.r + p.fade) / CELL), ci = Math.round((p.x + WIDE / 2) / CELL), cj = Math.round((p.z + DEEP / 2) / CELL); if (hard) { let low = 1e9; for (let j = cj - n; j <= cj + n; j++) for (let i = ci - n; i <= ci + n; i++) if (Math.hypot(X(i) - p.x, Z(j) - p.z) <= p.r) low = Math.min(low, H[j * NX + i]); p.to = low; } for (let j = Math.max(0, cj - n); j <= Math.min(NZ - 1, cj + n); j++) for (let i = Math.max(0, ci - n); i <= Math.min(NX - 1, ci + n); i++) { const d = Math.hypot(X(i) - p.x, Z(j) - p.z), k = 1 - smooth(p.r, p.r + p.fade, d); if (k > 0) H[j * NX + i] = mix(H[j * NX + i], p.to, hard ? d <= p.r ? 1 : 0 : k); } } };
    flatten(level);
    const water = () => each(k => { if (H[k] < 0) return; if (stream[k] < 40) H[k] *= smooth(3, 24, stream[k]); if (ponds[k] < 18) H[k] *= smooth(.2, 5, ponds[k]); });
    each(k => { if (lava[k] < 12) H[k] = Math.max(Math.min(0, H[k]), H[k] - 1.5 * (1 - smooth(1, 8, lava[k]))); }); water();
    // Roads are calmer than the land beside them.
    const blur = (from, r, times) => { let a = from.slice(), b = new Float32Array(a.length); const run = (n, m, at) => { for (let j = 0; j < m; j++) { let s = 0; for (let i = -r; i <= r; i++) s += a[at(clamp(i, 0, n - 1), j)]; for (let i = 0; i < n; i++) { b[at(i, j)] = s / (r * 2 + 1); s += a[at(Math.min(n - 1, i + r + 1), j)] - a[at(Math.max(0, i - r), j)]; } } [a, b] = [b, a]; }; for (let t = 0; t < times; t++) { run(NX, NZ, (i, j) => j * NX + i); run(NZ, NX, (j, i) => j * NX + i); } return a; };
    const calm = blur(H, 2, 3), soft = blur(H, 1, 1); each(k => { H[k] = mix(soft[k], calm[k], 1 - smooth(2.4, 12, road[k])); });
    flatten(level.filter(p => !p.soft)); flatten(W.structures.filter(o => LEVEL.has(o.kind)).concat(W.shrines, W.totems, W.secrets || []).map(o => ({ x: o.x, z: o.z, r: Math.max(1.6, o.r || 1) + 1.4, to: at0(o.x, o.z), fade: 5 })).concat(W.structures.filter(o => o.main && o.cx !== undefined).map(o => ({ x: o.cx, z: o.cz, r: Math.hypot(o.x - o.cx, o.z - o.cz) + (o.r || 1) + 1.5, to: at0(o.cx, o.cz), fade: 8 }))) /* both feet of an arch on one level, and the road between them */.concat(W.trade ? [{ ...spot(W.trade.house, 0, .5), r: 9, fade: 11 }, ...W.trade.depots.map(d => ({ ...spot(d, 0, -.6), r: 6, fade: 8 }))].map(o => ({ ...o, to: at0(o.x, o.z) })) : [])); water();
    function spot(o, a, b) { const q = o.world(a, b); return { x: q.x, z: q.z }; } // Houses of the trade stand on level ground.
    // Nothing you can walk on is steeper than you would believe of a slime. Terraces may be steeper, the mountains as steep as they like.
    const most = new Float32Array(NX * NZ); each((k, x, z) => { const edge = W.sea.ring(x, z); const P = W.sea.peak; most[k] = CELL * (Math.hypot(x - P.x, z - P.z) < P.r + 6 ? 3.4 : edge > .95 && W.sea.rocky(x, z) > .3 || edge > .995 ? 1.7 : road[k] < 5 ? .34 : W.landAt(x, z)?.id === 'ruins' ? .92 : .62); });
    const ease = () => { // Two walks over all squares, forward and back: nobody may stand higher above a neighbour than it may be steep.
      const D = Math.SQRT2; for (let pass = 0; pass < 2; pass++) for (let q = 0; q < NX * NZ; q++) { const k = pass ? NX * NZ - 1 - q : q, i = k % NX, s = pass ? -1 : 1, m = most[k], up = k - s * NX, row = pass ? k < NX * (NZ - 1) : k >= NX, a = pass ? i < NX - 1 : i > 0, b = pass ? i > 0 : i < NX - 1; let h = H[k], t; if (a && h > (t = H[k - s] + m)) h = Math.fround(t); if (row) { if (h > (t = H[up] + m)) h = Math.fround(t); if (a && h > (t = H[up - s] + m * D)) h = Math.fround(t); if (b && h > (t = H[up + s] + m * D)) h = Math.fround(t); } H[k] = h; } };
    const pads = level.filter(p => !p.soft); for (let n = 0; n < 4; n++) { ease(); ease(); flatten(pads, true); }
    water(); each((k, x, z) => { if (z > 90 && road[k] < 9) H[k] *= 1 - (1 - smooth(4, 10, road[k])) * smooth(90, 108, z) * (1 - smooth(78, 100, Math.hypot(x, z - 190))); /* boardwalks lie level */ const o = Math.max(Math.abs(x), Math.abs(z)); if (o <= town + 4) H[k] = 0; }); for (let n = 0; n < 3; n++) { ease(); flatten(pads, true); }
    { const h = W.boathouse; if (h) flatten([{ x: h.x + Math.sin(h.yaw) * 2.6, z: h.z + Math.cos(h.yaw) * 2.6, r: 7.4, to: at0(h.x, h.z) + .3, fade: 9 }]); } // The boat house stands on a terrace, so the hill behind it does not swallow its door.
    { const y = W.trade?.yard; if (y) { // The shipyard stands on level sand cut into the slope behind it. In front the beach runs down to the water as before.
      const o = y.world(0, -2.5), to = clamp(at0(y.x, y.z), .3, 1.6), R = 15, FADE = 13, n = Math.ceil((R + FADE) / CELL), ci = Math.round((o.x + WIDE / 2) / CELL), cj = Math.round((o.z + DEEP / 2) / CELL);
      for (let j = Math.max(0, cj - n); j <= Math.min(NZ - 1, cj + n); j++) for (let i = Math.max(0, ci - n); i <= Math.min(NX - 1, ci + n); i++) { const k = j * NX + i, d = Math.hypot(X(i) - o.x, Z(j) - o.z), w = 1 - smooth(R, R + (H[k] > to ? FADE : 4), d); if (w > 0 && !pads.some(p => Math.hypot(X(i) - p.x, Z(j) - p.z) <= p.r - 1.6)) H[k] = mix(H[k], to, w); } } }
  }
  build();
  // Now the whole sea with everything in it. HOME is the piece made above. Under water the map holds the level of the sea, so what floats
  // stands on it, and bed says how much deeper the ground really is: the ground mesh gets that baked in.
  const HOME = { NX, NZ, WIDE, DEEP, bed: new Float32Array(NX * NZ) }, FAR = ISLES.EDGE, PX = Math.ceil((FAR - WIDE / 2) / CELL), PZ = Math.ceil((FAR - DEEP / 2) / CELL), deepMap = new Map(); {
    const small = H, big = new Float32Array((NX + 2 * PX) * (NZ + 2 * PZ)).fill(SEA), BX = NX + 2 * PX; for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const h = small[j * NX + i]; HOME.bed[j * NX + i] = Math.min(0, h - SEA); big[(j + PZ) * BX + i + PX] = Math.max(h, SEA); }
    H = big; NX = BX; NZ += 2 * PZ; WIDE = (NX - 1) * CELL; DEEP = (NZ - 1) * CELL;
    // An island that was carried away keeps its hills: noise is read where the island once stood.
    var moved = (mx, mz) => ({ noise: (x, z, size, seed) => noise(x - mx, z - mz, size, seed), ridge: (x, z, size, seed) => ridge(x - mx, z - mz, size, seed) });
    // Each island: its own piece, made by slimo-isle-shape.js, on the same grid.
    for (const q of ISLES.list) { const shape = globalThis.SlimoIsleShape?.[q.id]; if (!shape) continue; const n = Math.ceil(q.r * ISLES.REACH / CELL), ci = Math.round((q.x + WIDE / 2) / CELL), cj = Math.round((q.z + DEEP / 2) / CELL), S = n * 2 + 1, h = shape(q, S, CELL, (ci - n) * CELL - WIDE / 2, (cj - n) * CELL - DEEP / 2, { ...moved(q.mx, q.mz), smooth, mix, clamp, hash, SEA }), bed = new Float32Array(S * S); for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const v = h[j * S + i]; const x = (ci - n + i) * CELL - WIDE / 2, z = (cj - n + j) * CELL - DEEP / 2, hollow = q.hollow && ISLES.depth(q, x, z) > q.hollow - 14; /* the floor of a hollow is real ground, though it lies under the sea */ bed[j * S + i] = hollow ? 0 : Math.min(0, v - SEA); H[(cj - n + j) * NX + ci - n + i] = hollow ? v : Math.max(v, SEA, H[(cj - n + j) * NX + ci - n + i]); } deepMap.set(q.id, { S, bed, rock: h.rock, x0: (ci - n) * CELL - WIDE / 2, z0: (cj - n) * CELL - DEEP / 2, i0: ci - n, j0: cj - n }); }
  }
  // The giant island is one big piece; each of its lands gets a window of it.
  for (const [G, make, n, name] of [[globalThis.SlimoGiant, globalThis.SlimoIsleShape?.giant, 216, 'giant'], [globalThis.SlimoTall, globalThis.SlimoIsleShape?.tall, 170, 'tall']]) { if (G && make) { const ci = Math.round((G.x + WIDE / 2) / CELL), cj = Math.round((G.z + DEEP / 2) / CELL), S = n * 2 + 1, x0 = (ci - n) * CELL - WIDE / 2, z0 = (cj - n) * CELL - DEEP / 2, h = make(S, CELL, x0, z0, { ...moved(G.GX || 0, G.GZ || 0), smooth, mix, clamp, hash, SEA }), bed = new Float32Array(S * S); for (let j = 0; j < S; j++) { const v = cj - n + j; if (v < 0 || v >= NZ) continue; for (let i = 0; i < S; i++) { const y = h[j * S + i], k = v * NX + ci - n + i; bed[j * S + i] = Math.min(0, y - SEA); H[k] = Math.max(y, SEA, H[k]); } } deepMap.set(name, { S, bed, rock: h.rock, x0, z0, i0: ci - n, j0: cj - n });
    for (const q of G.lands) { const m = q.giant === 2 ? Math.min(n, Math.ceil((q.r * 1.12 + (q.step ? 0 : 70)) / CELL)) : Math.ceil(q.r * 2.25 / CELL) /* the widest land reaches 330 m from its middle */, i0 = Math.max(ci - n, Math.round((q.x + WIDE / 2) / CELL) - m), j0 = Math.max(cj - n, Math.round((q.z + DEEP / 2) / CELL) - m), s = m * 2 + 1, b = new Float32Array(s * s).fill(-7), r = new Float32Array(s * s); for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) { const u = i0 + i - ci + n, v = j0 + j - cj + n; if (u >= S || v >= S) continue; b[j * s + i] = bed[v * S + u]; r[j * s + i] = h.rock[v * S + u]; } deepMap.set(q.id, { S: s, bed: b, rock: r, x0: i0 * CELL - WIDE / 2, z0: j0 * CELL - DEEP / 2, i0, j0 }); } } }
  // How high the ground is above the sea, under water too. For the colour of the water and its foam.
  function rise(x, z) { if (x < -20000 && FZ) return Math.max(-9, globalThis.SlimoEarth?.glance(x, z) ?? -9); if (x < -9000) return FZ?.on ? Math.max(-9, FZ.F.height(...FZ.local(x, z)) ?? -9) : -9; if (ISLES.gone(x, z)) return -6; /* Far below the clouds the sea goes on. */ const h = bare(x, z); if (h > SEA + .001 || h < SEA - .01) return h - SEA; const look = (bed, S, T2, x0, z0) => { const i = Math.round((x - x0) / CELL), j = Math.round((z - z0) / CELL); return i < 0 || j < 0 || i >= S || j >= T2 ? -7 : bed[j * S + i]; }; const home = Math.abs(x) < HOME.WIDE / 2 && Math.abs(z) < HOME.DEEP / 2 ? look(HOME.bed, HOME.NX, HOME.NZ, -HOME.WIDE / 2, -HOME.DEEP / 2) : -7; const big = z < globalThis.SlimoGiant?.TOP + 60 ? deepMap.get('giant') : x > 1700 && deepMap.get('tall'); if (big && x >= big.x0 && z >= big.z0 && x < big.x0 + big.S * CELL && z < big.z0 + big.S * CELL) return Math.max(home, look(big.bed, big.S, big.S, big.x0, big.z0)); for (const q of ISLES.list) { const d = deepMap.get(q.id); if (d && Math.abs(x - q.x) < q.r * ISLES.REACH - CELL && Math.abs(z - q.z) < q.r * ISLES.REACH - CELL) return Math.max(home, look(d.bed, d.S, d.S, d.x0, d.z0)); } return home; }
  // Across a boardwalk the ground is level: every corner near one takes the height of the way at the nearest plank.
  { const was = H.slice(), read = (x, z) => { const u = (x + WIDE / 2) / CELL, v = (z + DEEP / 2) / CELL, i = Math.floor(u), j = Math.floor(v), k = j * NX + i; return mix(mix(was[k], was[k + 1], u - i), mix(was[k + NX], was[k + NX + 1], u - i), v - j); }, near = new Map(); for (const b of W.boards || []) { const y = read(b.x, b.z), ci = Math.round((b.x + WIDE / 2) / CELL), cj = Math.round((b.z + DEEP / 2) / CELL); for (let j = cj - 2; j <= cj + 2; j++) for (let i = ci - 2; i <= ci + 2; i++) { const d = Math.hypot(i * CELL - WIDE / 2 - b.x, j * CELL - DEEP / 2 - b.z), k = j * NX + i; if (d < 5 && d < (near.get(k)?.d ?? 9)) near.set(k, { d, y }); } } for (const [k, q] of near) H[k] = q.y; }
  // The garages at the piers stand on level ground, as high as the sand in front of their door. The slope behind is cut away.
  for (const d of W.trade?.docks || []) { const g = d.garage; if (!g || d.id === 'saffra') continue; const q0 = g.world(0, 9), q1 = g.world(0, 14), read = (x, z) => H[Math.round((z + DEEP / 2) / CELL) * NX + Math.round((x + WIDE / 2) / CELL)], to = Math.max(.25, Math.min(read(q0.x, q0.z), read(q1.x, q1.z) + .7) + .1), R = 20, n = Math.ceil(R / CELL), ci = Math.round((g.x + WIDE / 2) / CELL), cj = Math.round((g.z + DEEP / 2) / CELL), s = Math.sin(g.yaw), c = Math.cos(g.yaw);
    for (let j = cj - n; j <= cj + n; j++) for (let i = ci - n; i <= ci + n; i++) { const k = j * NX + i, dx = i * CELL - WIDE / 2 - g.x, dz = j * CELL - DEEP / 2 - g.z, a = Math.abs(dx * c - dz * s) - g.half - 2.4, b = dx * s + dz * c, v = Math.max(-b - g.deep - 2.4, b - g.deep - 2.6), off = Math.hypot(Math.max(0, a), Math.max(0, v)), w = 1 - smooth(0, H[k] > to ? 9 : 5, off); if (w > 0 && H[k] > SEA + .3) H[k] = mix(H[k], to, w); } }
  // The same two triangles per square as the ground mesh, so a foot never sinks in or floats.
  const GF = globalThis.SlimoGiant, FZ = globalThis.SlimoFarzone; function at(x, z) { return x < -20000 && globalThis.SlimoEarth ? Math.max(SEA, globalThis.SlimoEarth.glance(x, z)) : x < -9000 ? FZ ? FZ.height(x, z) : SEA : GF && Math.abs(x - GF.city.x) < 105 && z > GF.city.z - 41 && z < GF.city.z + 156 && GF.floor(x, z) ? 1 : ISLES.floorHigh(x, z, bare(x, z)); }
  function bare(x, z) { const u = clamp((x + WIDE / 2) / CELL, 0, NX - 1.001), v = clamp((z + DEEP / 2) / CELL, 0, NZ - 1.001), i = u | 0, j = v | 0, f = u - i, g = v - j, k = j * NX + i, b = H[k + 1], c = H[k + NX]; if (f + g < 1) { const a = H[k]; return a + (b - a) * f + (c - a) * g; } const d = H[k + NX + 1]; return d + (c - d) * (1 - f) + (b - d) * (1 - g); }
  const slope = (x, z) => ISLES.floorAt(x, z).d > 0 ? [0, 0] : [(at(x + 2, z) - at(x - 2, z)) / 4, (at(x, z + 2) - at(x, z - 2)) / 4];

  // ------------------------------------------------------------ the same for every shader
  // frame: on or off, -, height where you stand, height where the shadow picture was taken.
  const lean = new Float32Array(4), frame = new Float32Array(4), T = globalThis.THREE, can = !!T && (() => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; } })();
  const PARS = `#define HILLS
    uniform highp sampler2D hillMap;uniform highp vec4 hillFrame;uniform highp vec4 hillLean;
    highp float hillAt(highp vec2 p){if(p.x<-9000.)return hillFrame.z+dot(clamp(p-hillLean.xy,-30.,30.),hillLean.zw);highp vec2 q=clamp((p+vec2(${(WIDE / 2).toFixed(1)},${(DEEP / 2).toFixed(1)}))/${CELL.toFixed(1)},vec2(0.),vec2(${(NX - 1.001).toFixed(3)},${(NZ - 1.001).toFixed(3)}));ivec2 i=ivec2(q);highp vec2 f=q-vec2(i);highp float b=texelFetch(hillMap,i+ivec2(1,0),0).r,c=texelFetch(hillMap,i+ivec2(0,1),0).r;if(f.x+f.y<1.){highp float a=texelFetch(hillMap,i,0).r;return a+(b-a)*f.x+(c-a)*f.y;}highp float d=texelFetch(hillMap,i+ivec2(1,1),0).r;return d+(c-d)*(1.-f.x)+(b-d)*(1.-f.y);}
    highp float hillRaw(highp vec2 p){return hillFrame.x>0.?hillAt(p):0.;}
    highp float hillFrom(){return hillFrame.x*(projectionMatrix[3][3]==1.?hillFrame.w:hillFrame.z);} // Only the shadow picture is drawn without perspective.
    highp float hillLift(highp vec2 p){return hillRaw(p)-hillFrom();}
    vec3 hillNormal(highp vec2 p){if(hillFrame.x<=0.)return vec3(0.,1.,0.);return normalize(vec3(hillAt(p-vec2(2.4,0.))-hillAt(p+vec2(2.4,0.)),4.8,hillAt(p-vec2(0.,2.4))-hillAt(p+vec2(0.,2.4))));}
  `;
  let map = null;
  if (can) {
    map = new T.DataTexture(H, NX, NZ, T.RedFormat, T.FloatType); map.magFilter = map.minFilter = T.NearestFilter; map.generateMipmaps = false; map.needsUpdate = true; map.clone = () => map; // One texture for all, also where three.js copies uniforms.
    const C = T.ShaderChunk, uniforms = () => ({ hillMap: { value: map }, hillFrame: { value: frame }, hillLean: { value: lean } });
    C.clipping_planes_pars_vertex += '\n' + PARS;
    C.project_vertex = C.project_vertex.replace('gl_Position = projectionMatrix * mvPosition;', `
      #ifdef HILLS
        highp vec4 hillWorld=vec4(transformed,1.);
        #ifdef USE_INSTANCING
          hillWorld=instanceMatrix*hillWorld;
        #endif
        hillWorld=modelMatrix*hillWorld;
        #ifdef HILL_NONE
          highp float hillHere=hillFrame.x*hillFrame.z; // Already lifted as a whole, see solid() below.
        #else
          highp float hillHere=hillRaw(hillWorld.xz);
        #endif
        #ifdef HILL_VIEWLESS
          mvPosition.xyz+=mat3(modelViewMatrix)*(inverse(mat3(modelMatrix))*vec3(0.,hillHere-hillFrom(),0.));
        #else
          mvPosition.xyz+=viewMatrix[1].xyz*(hillHere-hillFrom());
        #endif
      #endif
      gl_Position = projectionMatrix * mvPosition;`);
    C.worldpos_vertex = C.worldpos_vertex.replace('worldPosition = modelMatrix * worldPosition;', 'worldPosition = modelMatrix * worldPosition;\n#ifdef HILLS\nworldPosition.y+=hillHere-hillFrame.x*hillFrame.w;\n#endif\n');
    for (const [id, s] of Object.entries(T.ShaderLib)) { if (!s?.uniforms || !s.vertexShader) continue; Object.assign(s.uniforms, uniforms()); if (['depth', 'distanceRGBA', 'points', 'dashed'].includes(id)) s.vertexShader = '#define HILL_VIEWLESS\n' + s.vertexShader; if (id === 'sprite') s.vertexShader = s.vertexShader.replace('vec4 mvPosition = modelViewMatrix * vec4( 0.0, 0.0, 0.0, 1.0 );', 'vec4 mvPosition = modelViewMatrix * vec4( 0.0, 0.0, 0.0, 1.0 );\nmvPosition.xyz+=mat3(modelViewMatrix)*(inverse(mat3(modelMatrix))*vec3(0.,hillLift(modelMatrix[3].xz),0.));'); }
    T.LineBasicMaterial.prototype.defines = { HILL_VIEWLESS: '' };
    // Hand-written shaders: the finished point is taken back into the world, lifted there, and drawn again. A shader that calls hillLift
    // itself only gets the map. userData.level leaves one alone, such as the sky.
    T.ShaderMaterial.prototype.onBeforeCompile = function (shader) {
      if (this.isRawShaderMaterial || this.userData.level || !shader.vertexShader.includes('projectionMatrix')) return; Object.assign(shader.uniforms, uniforms()); if (shader.vertexShader.includes('hillLift')) { shader.vertexShader = PARS + shader.vertexShader; return; }
      shader.vertexShader = PARS + shader.vertexShader.replace(/void\s+main\s*\(\s*\)/, 'void hillMain()') + `
        void main(){hillMain();if(hillFrame.x<=0.||gl_Position.x==2.&&gl_Position.z==2.)return;highp mat4 P=projectionMatrix;highp vec3 v;
          if(P[3][3]==1.)v=vec3((gl_Position.xy-P[3].xy)/vec2(P[0][0],P[1][1]),(gl_Position.z-P[3][2])/P[2][2]);else{highp float w=gl_Position.w;v=vec3((gl_Position.xy+P[2].xy*w)/vec2(P[0][0],P[1][1]),-w);}
          highp vec3 at=cameraPosition+v*mat3(viewMatrix);gl_Position+=P*vec4(viewMatrix[1].xyz*hillLift(at.xz),0.);}`;
    };
    // What is culled is culled where it is drawn.
    const sees = T.Frustum.prototype.intersectsSphere, ball = new T.Sphere();
    T.Frustum.prototype.intersectsSphere = function (s) { if (!frame[0]) return sees.call(this, s); ball.copy(s); ball.center.y += at(s.center.x, s.center.z) - frame[2]; if (Math.max(Math.abs(s.center.x), Math.abs(s.center.z)) + s.radius > W.town.half + 4) ball.radius += Math.min(12, .8 + s.radius * .38); return sees.call(this, ball); }; T.Frustum.prototype.intersectsSphere.plain = sees;
  }
  // ------------------------------------------------------------ every frame
  const S = {}, lift = (x, z) => { if (!frame[0]) return 0; const d = S.deck ? S.deck(x, z) : null; /* on the deck of the ship that carries you: slimo-fleet-ui.js */ return d !== null ? d - frame[2] : at(x, z) - frame[2] + (S.swell ? S.swell(x, z) : 0); }, deckRise = (x, z) => { const d = S.deck && frame[0] ? S.deck(x, z) : null; return d !== null ? Math.max(0, d - at(x, z)) : 0; }; let fresh = true;
  // Follows the height under you, a little softly, so small steps do not shake the picture.
  function follow(on, x, z, dt) { if (x < -9000 && (FZ?.on || x < -20000 && FZ)) { const e = 3; lean[0] = x; lean[1] = z; lean[2] = clamp((at(x + e, z) - at(x - e, z)) / (2 * e), -.6, .6); lean[3] = clamp((at(x, z + e) - at(x, z - e)) / (2 * e), -.6, .6); } on = can && on; if (!on) { frame[0] = 0; fresh = true; return; } const to = at(x, z); frame[2] = fresh || Math.abs(to - frame[2]) > 5 ? to : frame[2] + (to - frame[2]) * (1 - Math.exp(-14 * dt)); frame[0] = 1; fresh = false; }
  // Keeps the camera out of the hills, also the ones between you and it, and looks a little up when the way goes up.
  let close = 1, raise = 0;
  // In the castle the camera may end up behind a wall. Then everything from it up to the inside of that wall is cut away, like a
  // doll's house, so you always see yourself and who is hitting you.
  function clip(cam, x, z, on) {
    const C = W.castle, at0 = cam.position; let near = .13;
    if (on && C?.inside(x, z) && !C.inside(at0.x, at0.z, .4)) {
      const e = cam.matrixWorld.elements; cam.updateMatrixWorld(); const fx = -e[8], fy = -e[9], fz = -e[10], floor = lift(x, z), deep = (px, py, pz) => (px - at0.x) * fx + (py - at0.y) * fy + (pz - at0.z) * fz; let k = 0; while (k < 1 && C.inside(x + (at0.x - x) * k, z + (at0.z - z) * k)) k += .02;
      near = Math.max(.13, Math.min(deep(x, floor + .2, z) - 1.55, deep(x + (at0.x - x) * k, floor, z + (at0.z - z) * k) + .7));
    }
    if (Math.abs(cam.near - near) > .001) { cam.near = near; cam.updateProjectionMatrix(); }
  }
  const land = (x, z) => at(x, z) - frame[2] + (S.swell ? S.swell(x, z) : 0); // Without decks: the lens is lifted onto those by the ship itself.
  function camera(spot, target, x, z, dt = .016) {
    if (!frame[0]) { raise = 0; close = 1; return; }
    const over = s => { let need = 0; for (let i = 2; i <= 6; i++) { const k = i / 6, px = x + (spot.x - x) * k * s, pz = z + (spot.z - z) * k * s, y = 1.1 + (spot.y - 1.1) * k; need = Math.max(need, (land(px, pz) + (k > .7 ? 1.15 : .7) - y) / k); } return need; };
    // With a steep slope or a cliff behind you the camera comes nearer. Only climbing would put it so high that you lose sight of yourself.
    let want = 1; while (want > .3 && over(want) > 2.2) want -= .1; close += (want - close) * (1 - Math.exp(-(want < close ? 14 : 3) * dt)); if (close < .995) { spot.x = x + (spot.x - x) * close; spot.z = z + (spot.z - z) * close; } const need = Math.min(over(1), 6);
    raise += (need - raise) * (1 - Math.exp(-(need > raise ? 16 : 5) * dt)); spot.y += raise; const ahead = (land(x + (target.x - x) * .5, z + (target.z - z) * .5) + land(target.x, target.z)) * .5; target.y += clamp(ahead * .62, -5, 3.4) + raise * .3; { const t = clamp(Math.max((raise - .5) / 2.2, (1 - close) * 1.8), 0, .92); if (t > 0) { target.x += (x - target.x) * t; target.z += (z - target.z) * t; target.y += (.9 - target.y) * t; } } // From high up it looks at you, not out to sea.
  }
  // Living things stay whole on a slope. Their materials are marked with solid(), so the shader leaves them alone, and the game lifts
  // them itself: stand() puts a slime on the hill, leaning with it, and gives back a way to undo that after drawing.
  const solid = m => { for (const q of Array.isArray(m) ? m : [m]) if (q && !q.isShaderMaterial && q.defines?.HILL_NONE === undefined) { q.defines = { ...(q.defines || {}), HILL_NONE: '' }; q.needsUpdate = true; } return m; }, solidAll = o => { o.traverse(c => { if (c.material) solid(c.material); }); return o; };
  const shade = can ? solid(new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking })) : undefined, UP = T && new T.Vector3(0, 1, 0), N = T && new T.Vector3(), Q = T && new T.Quaternion(), B1 = T && new T.Quaternion(), E = T && new T.Euler(), A = T && new T.Matrix4(), B = T && new T.Matrix4(), none = () => {};
  function stand(m, dt = .016) {
    if (!frame[0] || !m?.root) return none; const r = m.root, x0 = r.position.x, z0 = r.position.z, off = m.perch?.off /* on a big ship you do not stand in the middle of it */, x = x0 + (off ? off[0] : 0), z = z0 + (off ? off[1] : 0), g = slope(x, z), k = 1 - Math.exp(-12 * dt), l = m.lean ||= { x: 0, z: 0 }, hold = Math.max(0, 1 - r.position.y * 1.4) * .72; l.x += (g[0] * hold - l.x) * k; l.z += (g[1] * hold - l.z) * k;
    const y = r.position.y, turn = r.quaternion.clone(), cloth = m.cloth, was = cloth && cloth.matrix.clone(), sit = m.perch, up = sit ? at(x, z) - frame[2] + sit.y : lift(x, z); if (sit) Q.setFromEuler(E.set(sit.pitch, sit.yaw, sit.roll, 'YXZ')).multiply(B1.setFromAxisAngle(UP, -sit.yaw)); else Q.setFromUnitVectors(UP, N.set(-l.x, 1, -l.z).normalize()); r.position.set(x, r.position.y + up, z); r.quaternion.premultiply(Q); r.updateMatrixWorld();
    if (cloth) { A.makeTranslation(x, y + up, z).multiply(B.makeRotationFromQuaternion(Q)).multiply(B.makeTranslation(-x0, -y, -z0)); cloth.matrix.premultiply(A); cloth.matrixWorldNeedsUpdate = true; }
    return () => { r.position.set(x0, y, z0); r.quaternion.copy(turn); if (cloth) { cloth.matrix.copy(was); cloth.matrixWorldNeedsUpdate = true; } };
  }
  // ------------------------------------------------------------ buildings, roads and water on a hill
  // The shader lifts every corner by the ground under it, which bends whatever is wide. So a building is built with that bend taken off
  // again, corner by corner, and stands straight at one height: the lowest ground under its foot, so nothing hangs in the air.
  const POSTS = new Set(['palisade', 'stakewall', 'rootwall', 'runewall', 'basalt', 'chainpost', 'stakes', 'icespike', 'barricade']), BENDS = new Set(['bridge', 'board']), feet = new WeakMap();
  // The height a thing stands at. 'part': each post of a fence stands by itself. null: it follows the ground.
  function hold(o) {
    if (!can || !o?.kind || BENDS.has(o.kind)) return null; if (POSTS.has(o.kind)) return 'part'; let y = feet.get(o); if (y !== undefined) return y;
    const a = o.yaw || 0, r = (o.r || 1) * .85, w = Math.max(r, (o.len || 0) / 2), foot = (cx, cz) => { let low = at(cx, cz); for (let i = 0; i < 12; i++) { const b = i / 12 * Math.PI * 2, x = Math.sin(b) * w, z = Math.cos(b) * r; low = Math.min(low, at(cx + x * Math.cos(a) + z * Math.sin(a), cz + z * Math.cos(a) - x * Math.sin(a))); } return Math.max(low, at(cx, cz) - Math.min(4, (o.height || 2) * .4)); };
    y = foot(o.x, o.z); if (o.cx !== undefined) y = Math.min(y, foot(o.cx * 2 - o.x, o.cz * 2 - o.z)); /* Two feet of one arch. */ feet.set(o, y); return y;
  }
  // What has to be added to a point of it at x, z. A part of a fence is given by its box.
  const settle = (o, x, z) => { const y = hold(o); return typeof y === 'number' ? y - at(x, z) : 0; };
  // Takes the bend off corners a to b of a list of points.
  function straighten(pos, a, b, y) {
    if (y === 'part') { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = a; i < b; i++) { x0 = Math.min(x0, pos[i * 3]); x1 = Math.max(x1, pos[i * 3]); z0 = Math.min(z0, pos[i * 3 + 2]); z1 = Math.max(z1, pos[i * 3 + 2]); } if (Math.max(x1 - x0, z1 - z0) > 1.9) return; y = at((x0 + x1) / 2, (z0 + z1) / 2); for (const [x, z] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1]]) y = Math.min(y, at(x, z)); }
    for (let i = a; i < b; i++) pos[i * 3 + 1] += y - at(pos[i * 3], pos[i * 3 + 2]);
  }
  // Cuts a flat thing that lies on the ground along the edges of the ground itself, so it can never dip under it.
  function drape(g) {
    if (!can) return g; const names = Object.keys(g.attributes), size = names.map(n => g.attributes[n].itemSize), px = names.indexOf('position'), off = []; let wide = 0; names.forEach((n, i) => { off[i] = wide; wide += size[i]; }); const X = off[px], idx = g.index ? g.index.array : null, count = idx ? idx.length : g.attributes.position.count, out = [], index = [], seen = new Map();
    const U = v => (v[X] + WIDE / 2) / CELL, V = v => (v[X + 2] + DEEP / 2) / CELL, axes = [U, V, v => U(v) + V(v)], read = i => { const v = []; names.forEach((n, k) => { const a = g.attributes[n]; for (let e = 0; e < size[k]; e++) v.push(a.array[i * size[k] + e]); }); return v; };
    const put = v => { let rest = 0; for (let e = 0; e < wide; e++) if (e !== X && e !== X + 2) rest = rest * 1.37 + v[e]; const key = (Math.round((v[X] + WIDE) * 180) * 262144 + Math.round((v[X + 2] + DEEP) * 180)) * 8192 + (Math.round(rest * 60) & 8191); let i = seen.get(key); if (i === undefined) { i = out.length; out.push(v); seen.set(key, i); } return i; };
    const level = q => { const u = q.map(U), w = q.map(V), i0 = Math.max(0, Math.floor(Math.min(...u))), i1 = Math.min(NX - 1, Math.ceil(Math.max(...u))), j0 = Math.max(0, Math.floor(Math.min(...w))), j1 = Math.min(NZ - 1, Math.ceil(Math.max(...w))), h = H[j0 * NX + i0]; for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) if (H[j * NX + i] !== h) return false; return true; };
    for (let t = 0; t < count; t += 3) {
      const tri = [0, 1, 2].map(e => read(idx ? idx[t + e] : t + e)); let parts = [tri];
      if (!level(tri)) for (const f of axes) { const next = []; for (const q of parts) { let least = 1e9, most = -1e9; for (const v of q) { const n = f(v); if (n < least) least = n; if (n > most) most = n; } const lo = Math.floor(least + 1e-4), hi = Math.ceil(most - 1e-4); if (hi - lo < 2) { next.push(q); continue; }
        for (let c = lo; c < hi; c++) { let p = q; for (const [edge, sign] of [[c, 1], [c + 1, -1]]) { const r = []; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], da = (f(a) - edge) * sign, db = (f(b) - edge) * sign; if (da >= -1e-7) r.push(a); if (da > 1e-7 && db < -1e-7 || da < -1e-7 && db > 1e-7) { const k = da / (da - db); const v = new Array(wide); for (let e = 0; e < wide; e++) v[e] = a[e] + (b[e] - a[e]) * k; r.push(v); } } p = r; if (p.length < 3) break; } if (p.length > 2) next.push(p); } } parts = next; }
      for (const q of parts) { const n = q.map(put); for (let i = 2; i < n.length; i++) if (n[0] !== n[i - 1] && n[i - 1] !== n[i] && n[0] !== n[i]) index.push(n[0], n[i - 1], n[i]); }
    }
    const made = new T.BufferGeometry(); names.forEach((n, k) => { const a = new Float32Array(out.length * size[k]); out.forEach((v, i) => { for (let e = 0; e < size[k]; e++) a[i * size[k] + e] = v[off[k] + e]; }); made.setAttribute(n, new T.BufferAttribute(a, size[k])); }); made.setIndex(index); return made;
  }
  // Water does not climb. Its shader gets the height of the sea instead of the ground under it.
  const sea = code => can ? code.replace('vec4 w=modelMatrix*vec4(position,1.);', 'vec4 w=modelMatrix*vec4(position,1.);w.y-=hillFrom();/* instead of hillLift */') : code;

  // Runs something with the hills switched off, such as a photo of a hat.
  function off(run) { const was = frame[0]; frame[0] = 0; try { return run(); } finally { frame[0] = was; } }
  // The ground itself: one corner for each number in the map.
  function ground() { const g = new T.PlaneGeometry(HOME.WIDE, HOME.DEEP, HOME.NX - 1, HOME.NZ - 1), p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) p.setZ(i, HOME.bed[i]), uv.setXY(i, p.getX(i) / W.wide + .5, p.getY(i) / W.deep + .5);
    // For the coast: how much sand lies here, how rocky it is, and what colour the sand has in this land.
    const SAND = { meadow: [.96, .87, .69], hollow: [.90, .80, .60], lake: [.93, .92, .89], ruins: [.96, .77, .55], crystals: [.98, .83, .80], obsidian: [.30, .275, .29] }, coast = new Float32Array(p.count * 2), sand = new Float32Array(p.count * 3), zones = W.zones.map(q => [q.x, q.z, SAND[q.id]]), near = new Float64Array(zones.length);
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = -p.getY(i), s = W.sea.coast(x, z); coast[i * 2] = Math.max(-60, Math.min(90, s)); coast[i * 2 + 1] = W.sea.rocky(x, z); if (Math.hypot(x - W.sea.peak.x, z - W.sea.peak.z) < W.sea.peak.r + 4) coast[i * 2] = Math.min(36, s), coast[i * 2 + 1] = 1; if (s > 90) continue; let least = 1e9, sum = 0; zones.forEach((q, n) => { near[n] = Math.hypot(q[0] - x, q[1] - z); least = Math.min(least, near[n]); }); zones.forEach((q, n) => { const f = Math.exp((least - near[n]) / 11); sum += f; for (let e = 0; e < 3; e++) sand[i * 3 + e] += f * q[2][e]; }); for (let e = 0; e < 3; e++) sand[i * 3 + e] /= sum; }
    g.setAttribute('coast', new T.BufferAttribute(coast, 2)); g.setAttribute('sand', new T.BufferAttribute(sand, 3)); return g; }
  // Cuts the ground into tiles that share its corners, so only what is in sight is drawn. Tiles in the mountains need no more either.
  function tile(floor, n = 7) { // Each tile is one draw call; small ones cost more calls than the triangles they save.
    const { NX, NZ } = HOME, home = (i, j) => (j + PZ) * (NX + 2 * PX) + i + PX, g = floor.geometry, idx = g.index.array, wide = NX - 1, deep = NZ - 1, p = g.attributes.position, all = []; for (let b = 0; b < n; b++) for (let a = 0; a < n; a++) {
      const i0 = Math.floor(a * wide / n), i1 = Math.floor((a + 1) * wide / n), j0 = Math.floor(b * deep / n), j1 = Math.floor((b + 1) * deep / n), list = []; let low = 1e9, high = -1e9; for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) { const o = (j * wide + i) * 6; for (let e = 0; e < 6; e++) list.push(idx[o + e]); const h = H[home(i, j)] + HOME.bed[j * NX + i]; low = Math.min(low, h); high = Math.max(high, h); }
      const q = new T.BufferGeometry(); for (const k of Object.keys(g.attributes)) q.setAttribute(k, g.attributes[k]); q.setIndex(list); const x = p.getX(j0 * NX + i0), y = p.getY(j0 * NX + i0), x1 = p.getX(j1 * NX + i1), y1 = p.getY(j1 * NX + i1), c = new T.Vector3((x + x1) / 2, (y + y1) / 2, 0); q.boundingSphere = new T.Sphere(c, Math.hypot(x1 - x, y1 - y) / 2 + (high - low) * .5); { const b = q.boundingBox = new T.Box3(); for (const e of [x, x1]) for (const o of [y, y1]) b.expandByPoint(c.clone().set(e, o, 0)); for (const o of list) { const v = p.getZ(o); if (v < b.min.z) b.min.z = v; if (v > b.max.z) b.max.z = v; } q.userData.exact = true; } /* for slimo-cull.js */ all.push(q);
    } floor.geometry = all.shift(); floor.frustumCulled = true; for (const q of all) { const m = new T.Mesh(q, floor.material); m.receiveShadow = floor.receiveShadow; m.renderOrder = floor.renderOrder; floor.add(m); }
  }
  // The floors of the garages at the piers lie as high as the highest ground under them.
  for (const d of W.trade?.docks || []) { const g = d.garage; if (!g) continue; let top = -9; for (let a = -g.half - .7; a <= g.half + .8; a += 1) for (let b = -g.deep - .6; b <= g.deep + .2; b += 1) { const q = g.world(a, b); top = Math.max(top, bare(q.x, q.z)); } g.floor.y0 = g.floor.y1 = top + .05 - ISLES.SEA; }
  ISLES.dry(0); return Object.assign(S, { tile, H, NX, NZ, CELL, WIDE, DEEP, SEA, HOME, deepMap, rise, noise, ridge, at, lift, deckRise, slope, frame, lean, follow, camera, clip, solid, solidAll, stand, hold, settle, straighten, drape, sea, shade, off, ground, PARS, can, map, shadowAt(x, z) { frame[3] = at(x, z); } });
})();
