'use strict';
// How the ground of each new island rises and falls. Every function fills one square of heights; below the sea means under water.
// Called once by slimo-hills.js. Mountains stand exactly where slimo-isles.js blocks the way, so nobody walks through rock.
globalThis.SlimoIsleShape = (() => {
  // The part all islands share: the shore, the level places and how steep a walk may be.
  function finish(q, S, CELL, x0, z0, t, h, { flats = [], beach = 16, cliffs = () => 0, low = .15 }) {
    const { smooth, mix, SEA, noise } = t, I = globalThis.SlimoIsles, H = new Float32Array(S * S), rock = new Float32Array(S * S), X = i => x0 + i * CELL, Z = j => z0 + j * CELL;
    for (let j = 0, k = 0; j < S; j++) for (let i = 0; i < S; i++, k++) H[k] = Math.max(low, h(X(i), Z(j)));
    for (const p of flats) { let to = p.to; if (to === undefined) { const i = Math.round((p.x - x0) / CELL), j = Math.round((p.z - z0) / CELL); to = H[j * S + i] + (p.up || 0); } p.to = to; }
    const level = () => { for (const p of flats) { const n = Math.ceil((p.r + p.fade) / CELL), ci = Math.round((p.x - x0) / CELL), cj = Math.round((p.z - z0) / CELL); for (let j = Math.max(0, cj - n); j <= Math.min(S - 1, cj + n); j++) for (let i = Math.max(0, ci - n); i <= Math.min(S - 1, ci + n); i++) { const d = Math.hypot(X(i) - p.x, Z(j) - p.z), k = 1 - smooth(p.r, p.r + p.fade, d), dip = p.dip ? -p.dip * (1 - smooth(0, p.r, d)) : 0; H[j * S + i] = mix(H[j * S + i], p.to + dip, k); } } };
    level();
    // Nothing you walk on is too steep. Rock may be.
    const steep = new Float32Array(S * S); for (let j = 0, k = 0; j < S; j++) for (let i = 0; i < S; i++, k++) steep[k] = CELL * .6;
    const ease = () => { // Two walks over all squares, forward and back: nobody may stand higher above a neighbour than it may be steep.
      const D = Math.SQRT2; for (let pass = 0; pass < 2; pass++) for (let q = 0; q < S * S; q++) { const k = pass ? S * S - 1 - q : q, i = k % S, s = pass ? -1 : 1, m = steep[k], up = k - s * S, row = pass ? k < S * (S - 1) : k >= S, a = pass ? i < S - 1 : i > 0, b = pass ? i > 0 : i < S - 1; let h = H[k], t; if (a && h > (t = H[k - s] + m)) h = Math.fround(t); if (row) { if (h > (t = H[up] + m)) h = Math.fround(t); if (a && h > (t = H[up - s] + m * D)) h = Math.fround(t); if (b && h > (t = H[up + s] + m * D)) h = Math.fround(t); } H[k] = h; } };
    for (let n = 0; n < 3; n++) { ease(); level(); } ease();
    // Rock grows out of the finished ground, inside its circle.
    for (const [mx, mz, r, high] of q.mounts || []) { const n = Math.ceil(r * 1.25 / CELL), ci = Math.round((mx - x0) / CELL), cj = Math.round((mz - z0) / CELL); for (let j = Math.max(0, cj - n); j <= Math.min(S - 1, cj + n); j++) for (let i = Math.max(0, ci - n); i <= Math.min(S - 1, ci + n); i++) { const x = X(i), z = Z(j), d = Math.hypot(x - mx, z - mz) / r + (noise(x, z, 13, 31) - .5) * .34; if (d > 1.04) continue; const up = 1 - Math.max(0, d), step = up * 5, f = step - Math.floor(step), y = (Math.floor(step) + smooth(.42, .72, f)) / 5 * high * .55 * (.82 + .3 * noise(x, z, 9, 32)); /* Only the core. The mountain you see round it is cut in slimo-isle-things.js. */ const k = j * S + i; H[k] = Math.max(H[k], H[k] + y - .2); rock[k] = Math.max(rock[k], smooth(.0, .16, up)); } }
    // The shore: a beach that slides under the water, or a cliff.
    for (let j = 0, k = 0; j < S; j++) for (let i = 0; i < S; i++, k++) { const x = X(i), z = Z(j), d = I.depth(q, x, z), c = cliffs(x, z), w = mix(beach, 5, c), y = d < 0 ? SEA - 6.7 * smooth(0, mix(34, 9, c), -d) - .12 : mix(SEA + .05, H[k], smooth(mix(1, -2, c), w, d)); H[k] = y; if (c > .4 && d > -7 && d < 7) rock[k] = Math.max(rock[k], c); }
    H.rock = rock; return H;
  }
  // The giant island: one ground for all its lands. Every land has its own way of rising, and near a border they melt into each other.
  function giant(S, CELL, x0, z0, t) {
    const { noise, ridge, smooth, mix, SEA } = t, G = globalThis.SlimoGiant, soft = (x, z, r, k) => noise(x, z, r, k), step = (v, h, a = .6, b = .9) => { const n = Math.floor(v), f = v - n; return (n + smooth(a, b, f)) * h; };
    const LAND = {
      saffra: () => 1, spice: (x, z) => 1.4 + step(.2 + soft(x, z, 74, 201) * 3.6 + Math.max(0, (250 + G.GX - x) / 110), 2.5), wreck: (x, z) => .9 + 5 * soft(x, z, 46, 202) ** 1.8 + .6 * soft(x, z, 12, 203), salt: (x, z) => .8 + .5 * soft(x, z, 60, 204) + 5 * smooth(.66, .84, soft(x, z, 40, 205)),
      honey: (x, z) => 1.6 + 11 * soft(x, z, 36, 206) ** 1.6 + 2.4 * soft(x, z, 90, 207), canyon: (x, z) => 2.6 + step(soft(x, z, 52, 208) * 3.4, 3.4, .7, .92) + .8 * soft(x, z, 14, 209), bamboo: (x, z) => 1.8 + 13 * soft(x, z, 40, 210) ** 1.5 + 2 * soft(x, z, 100, 211), thunder: (x, z) => 2.4 + 4.6 * soft(x, z, 84, 212) + .7 * soft(x, z, 16, 213), temple: (x, z) => 1.8 + 9 * soft(x, z, 38, 214) ** 1.3 + 3 * soft(x, z, 13, 215)
    };
    const h = (x, z) => { let sum = 0, y = 0, least = 1e9; const d = near; for (let n = 0; n < G.lands.length; n++) { const q = G.lands[n]; d[n] = Math.hypot(q.x - x, q.z - z) + (n ? 14 * (soft(x, z, 34, 220 + n) - .5) : 0); if (d[n] < least) least = d[n]; } for (let n = 0; n < d.length; n++) { const f = Math.exp((least - d[n]) / 11); if (f < .01) continue; sum += f; y += f * LAND[G.lands[n].id](x, z); } y /= sum; const r = G.roadAt(x, z); if (r < 16) y = mix(mix(y, calm(x, z), .7), y, smooth(3, 16, r)); const a = x - G.city.x, b = z - G.city.z, c = Math.max(Math.abs(a), Math.hypot(a, Math.min(0, b))) - G.WALL; return c < 44 ? mix(1, y, smooth(6, 44, c)) : y; }, near = new Float64Array(G.lands.length), calm = (x, z) => 2 + 3.4 * soft(x, z, 120, 216);
    const flats = []; for (const q of G.lands) if (!q.city) { flats.push({ x: q.arena.x, z: q.arena.z, r: q.arena.r + 9, fade: 15, up: .6 }, { x: q.base.x, z: q.base.z, r: q.base.r + 5, fade: 15, up: 1 }); for (const o of q.areas) flats.push({ x: o.x, z: o.z, r: o.r * .8, fade: 12 }); for (const c of q.chiefs) flats.push({ x: c.x, z: c.z, r: 13, fade: 10 }); }
    const q = { whole: true, giant: false, mounts: [] /* the mountains are models: crag() in slimo-giant-things.js */ }, H = finish(q, S, CELL, x0, z0, t, h, { flats, beach: 20, cliffs: (x, z) => Math.max(smooth(.52, .64, noise(x, z, 62, 217)) * smooth(150, 190, Math.hypot(x - G.city.x, z - G.city.z)), smooth(150, 120, Math.hypot(x - G.city.x, z - G.city.z - 60))) });
    // What people built: the canals, the harbour, bridges and piers. The city lies level.
    for (let j = 0, k = 0; j < S; j++) for (let i = 0; i < S; i++, k++) { const x = x0 + i * CELL, z = z0 + j * CELL, a = x - G.city.x, b = z - G.city.z; if (Math.abs(a) > 180 || b < -140 || b > 230) continue; const s = G.coast(x, z), wet = Math.abs(a) < 97.5 && b > -40 && (b > G.QUAY - 1.5 || G.path(a, b, G.canal) < G.CW + 1.5); /* Water also under bridges and piers. The stone over the edge is a model, see canalwalls. */ if (wet) H[k] = Math.min(H[k], SEA - 1.5 - (b > G.QUAY ? 3.6 : .5) * smooth(1, 8, Math.max(-s, b > G.QUAY ? b - G.QUAY : 0))); else if (s > -.8) { if (G.inCity(x, z, 1) || b > G.QUAY - 1 && Math.abs(a) < 60) H[k] = 1; } else if (G.open(x, z) > s + .5) H[k] = Math.min(H[k], SEA - 1.5 - (b > G.QUAY ? 3.6 : .5) * smooth(1, 8, -s)); }
    return H;
  }
  // The last island: four steps, three cliffs between them and a ramp up every one. slimo-tall.js says where the edges are.
  function tall(S, CELL, x0, z0, t) {
    const { noise, smooth, mix, SEA } = t, G = globalThis.SlimoTall, { Y, HALF, cliff, ramps, onRamp } = G.slopes, H = new Float32Array(S * S), rock = new Float32Array(S * S), n = (x, z, r, k) => noise(x, z, r, k);
    const flats = [[], [], [], []]; for (const q of G.lands) { const l = flats[q.step]; l.push([q.arena.x, q.arena.z, q.arena.r + 8, 12], [q.base.x, q.base.z, q.base.r + 4, 12]); for (const o of q.areas) l.push([o.x, o.z, o.r * .8, 9]); for (const o of q.chiefs) l.push([o.x, o.z, 11, 9]); }
    // How each step rises and falls by itself.
    const own = [(x, z) => 6.5 * n(x, z, 44, 301) ** 1.5 + 1.2 * n(x, z, 13, 302), (x, z) => 7 * n(x, z, 36, 303) ** 1.4 + 1.6 * n(x, z, 14, 304), (x, z) => { const v = n(x, z, 40, 305) * 3.2, k = Math.floor(v); return (k + smooth(.62, .92, v - k)) * 2.2 + .9 * n(x, z, 11, 306); }, (x, z) => 3.6 * n(x, z, 34, 307) + .8 * n(x, z, 10, 308)];
    const flat = (i, x, z) => { let y = own[i](x, z), w = 0, to = 0; for (const [a, b, r, f] of flats[i]) { const d = Math.hypot(a - x, b - z); if (d > r + f) continue; const k = 1 - smooth(r, r + f, d); if (k > w) { w = k; to = own[i](a, b); } } y = mix(y, to, w); const r = G.roadAt(x, z); if (r < 9) y = mix(1.4 + 2.2 * n(x, z, 70, 309), y, Math.max(smooth(2.5, 9, r), w)); return Y[i] + y; };
    const ends = ramps.map(q => { const a = G.P(q.a, q.r(0)), b = G.P(q.a + q.span, q.r(1)); return [flat(q.i - 1, a.x, a.z), flat(q.i, b.x, b.z)]; });
    for (let j = 0, k = 0; j < S; j++) for (let i = 0; i < S; i++, k++) {
      const x = x0 + i * CELL, z = z0 + j * CELL, r = Math.hypot(x - G.x, z - G.z), a = Math.atan2(x - G.x, z - G.z), s = G.coast(x, z); if (s < -40) { H[k] = SEA - 6.8; continue; }
      let y = null; for (let c = 3; c >= 1; c--) { const e = r - cliff(c, a) + (n(x, z, 9, 310) - .5) * 2.4; if (e < 5) { y = flat(c, x, z); if (e > -3) { const f = smooth(-3, 4.6, e); y = mix(y, flat(c - 1, x, z), f); rock[k] = 1; } break; } } y ??= flat(0, x, z);
      const w = onRamp(x, z, 7); if (w) { const q = ends[ramps.indexOf(w.q)], up = mix(q[0], q[1], Math.min(1, Math.max(0, w.u))), side = smooth(HALF + .6, HALF + 3.2, Math.abs(w.off)), end = Math.max(0, -w.u, w.u - 1) * w.q.span * r, m = Math.max(side, smooth(0, 7, end)); y = mix(up, y, m); rock[k] = Math.max(rock[k] * smooth(.2, .9, m), .30 * (1 - m)); }
      // The shore: a beach that slides under the water, with a few black capes.
      const c = smooth(.60, .72, n(x, z, 54, 311)), b = mix(20, 5, c); H[k] = s < 0 ? SEA - 6.7 * smooth(0, mix(34, 9, c), -s) - .12 : mix(SEA + .05, y, smooth(mix(1, -2, c), b, s)); if (c > .4 && s > -7 && s < 7) rock[k] = Math.max(rock[k], c);
    }
    H.rock = rock; return H;
  }
  const shapes = {
    // The last concert: a low round island, level enough to walk on in good shoes. The way from the pier is straight.
    maestro(q, S, CELL, x0, z0, t) { const { noise } = t, a = q.arena; return finish(q, S, CELL, x0, z0, t, (x, z) => 1.6 + 1.5 * noise(x, z, 26, 401) + .3 * noise(x, z, 8, 402), { flats: [{ x: a.x, z: a.z, r: a.r + 5, fade: 9, to: 2.2 }, { x: q.landing.x, z: q.landing.z, r: 9, fade: 12, to: .7 }, { x: q.x, z: q.z - 36, r: 11, fade: 10, to: 1.9 }], beach: 13 }); },
    // Long dunes with a sharp back that all lie across the wind, red table mountains in the west, a bowl for the boss.
    desert(q, S, CELL, x0, z0, t) {
      const { noise, smooth } = t, dune = (x, z) => { const a = .55, x1 = x - q.mx, z1 = z - q.mz, u = x1 * Math.cos(a) + z1 * Math.sin(a) + noise(x, z, 70, 41) * 46, v = -x1 * Math.sin(a) + z1 * Math.cos(a), len = 34, f = ((u / len) % 1 + 1) % 1, back = f < .72 ? smooth(0, .72, f) : 1 - smooth(.72, 1, f); return back * (2.2 + 5.6 * noise(v * .7, u * .25, 40, 42)); };
      const h = (x, z) => { const track = q.areas.find(a => (a[0] || a.look) === 'race'); return 1.2 + dune(x, z) + 3.4 * noise(x, z, 90, 43) + .5 * noise(x, z, 9, 44); };
      const area = id => { const a = q.areas.find(o => (o.look || o[0]) === id); return Array.isArray(a) ? { x: a[2], z: a[3], r: a[4] } : a; }, p = id => ({ x: area(id).x, z: area(id).z });
      const flats = [{ ...q.landing, r: 12, fade: 16, to: .5 }, { x: q.arena.x, z: q.arena.z, r: q.arena.r + 9, fade: 14, to: 2.2, dip: 0 }, { x: q.base.x, z: q.base.z, r: q.base.r + 6, fade: 18, to: 5.2 }, { ...p('oasis'), r: 11, fade: 12, to: .7 }, { ...p('bones'), r: 9, fade: 12 }, { ...p('pillars'), r: 10, fade: 12, up: 2 }, { ...p('jars'), r: 10, fade: 10 }, ...q.chiefs.map(c => ({ x: c.x, z: c.z, r: 13, fade: 10 })), ...q.quick.map(([x, z, r]) => ({ x, z, r: r + 1.5, fade: 7, dip: 1.5 }))];
      return finish(q, S, CELL, x0, z0, t, h, { flats, beach: 20, cliffs: (x, z) => smooth(-735, -765, x - q.dx) * smooth(-120, -90, z - q.dz) });
    },
    // Layers of cake: flat steps with a soft edge, a valley where the gumballs roll, and the bed of the chocolate river.
    candy(q, S, CELL, x0, z0, t) {
      const { noise, smooth, mix } = t, seg = (x, z, [ax, az], [bx, bz]) => { const dx = bx - ax, dz = bz - az, u = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); return Math.hypot(ax + dx * u - x, az + dz * u - z); }, near = (list, x, z) => { let d = 1e9; for (let i = 1; i < list.length; i++) d = Math.min(d, seg(x, z, list[i - 1], list[i])); return d; };
      const h = (x, z) => { const v = noise(x, z, 58, 61) * 4.6 + .6, n = Math.floor(v), f = v - n, step = (n + smooth(.42, .86, f)) * 3.1, low = Math.min(smooth(6, 26, near(q.gums, x, z)), smooth(4, 22, near(q.river, x, z))); return 1.1 + mix(.5, step, low) + .45 * noise(x, z, 12, 62); };
      const p = id => { const a = q.areas.find(o => (o.look || o[0]) === id); return Array.isArray(a) ? { x: a[2], z: a[3] } : { x: a.x, z: a.z }; };
      const flats = [{ ...q.landing, r: 12, fade: 14, to: .6 }, { x: q.arena.x, z: q.arena.z, r: q.arena.r + 9, fade: 15, to: 3.4 }, { x: q.base.x, z: q.base.z, r: q.base.r + 5, fade: 16, to: 6.4 }, { ...p('village'), r: 14, fade: 10, to: 3 }, { ...p('falls'), r: 9, fade: 9, to: 1.6 }, { ...p('terraces'), r: 11, fade: 11, to: 7 }, { ...p('mine'), r: 10, fade: 11 }, { x: q.jar.x, z: q.jar.z, r: 8, fade: 8, to: 7 }, ...q.chiefs.map(c => ({ x: c.x, z: c.z, r: 13, fade: 9 })), ...q.syrup.map(([x, z, r]) => ({ x, z, r: r + 1.2, fade: 6, dip: .5 })), ...q.pads.map(([x, z]) => ({ x, z, r: 2.6, fade: 5 }))];
      return finish(q, S, CELL, x0, z0, t, h, { flats, beach: 14, cliffs: (x, z) => smooth(.5, .62, noise(x, z, 55, 63)) * smooth(22, 46, Math.hypot(x - q.landing.x, z - q.landing.z)) });
    },
    // Round hills like the backs of sleeping things, and a quiet way for the train between them.
    carnival(q, S, CELL, x0, z0, t) {
      const { noise, smooth, mix } = t, seg = (x, z, [ax, az], [bx, bz]) => { const dx = bx - ax, dz = bz - az, u = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); return Math.hypot(ax + dx * u - x, az + dz * u - z); }, near = (list, x, z) => { let d = 1e9; for (let i = 1; i < list.length; i++) d = Math.min(d, seg(x, z, list[i - 1], list[i])); return d; }, soft = (x, z) => 2.3 + 1.5 * noise(x, z, 70, 71);
      const h = (x, z) => mix(soft(x, z), 1.2 + 9.5 * noise(x, z, 34, 72) ** 1.9 + 3 * noise(x, z, 80, 73) + .5 * noise(x, z, 10, 74), smooth(4, 20, near(q.rail, x, z)));
      const p = id => { const a = q.areas.find(o => (o.look || o[0]) === id); return Array.isArray(a) ? { x: a[2], z: a[3] } : { x: a.x, z: a.z }; };
      const flats = [{ ...q.landing, r: 12, fade: 14, to: .7 }, { x: q.arena.x, z: q.arena.z, r: q.arena.r + 9, fade: 15, to: 3.6 }, { x: q.base.x, z: q.base.z, r: q.base.r + 5, fade: 16, to: 4.6 }, { ...p('midway'), r: 17, fade: 8, to: 2.4 }, { x: q.games.balloons[0], z: q.games.balloons[1], r: 9, fade: 8, to: 2.4 }, { ...p('maze'), r: 18, fade: 8, to: 3 }, { ...p('wheel'), r: 11, fade: 10, to: 2.6 }, { ...p('carousel'), r: 10, fade: 9, to: 2.8 }, { ...p('graves'), r: 8, fade: 10, up: 1.5 }, ...q.chiefs.map(c => ({ x: c.x, z: c.z, r: 13, fade: 9 }))];
      return finish(q, S, CELL, x0, z0, t, h, { flats, beach: 15, cliffs: (x, z) => smooth(.48, .6, noise(x, z, 50, 75)) * smooth(22, 46, Math.hypot(x - q.landing.x, z - q.landing.z)) });
    },
    // A dark back that climbs out of the sea, with the castle on it. One side has a hole in it.
    dark(q, S, CELL, x0, z0, t) {
      const { noise, smooth, mix } = t, C = globalThis.SlimoWorld.castle, up = s => 11.5 + Math.max(0, s - 286) * .05;
      const h = (x, z) => { const k = C.along(x, z), ridge = smooth(74, 24, Math.abs(k.t)) * smooth(228, 290, k.s), low = 2 + 5.5 * noise(x, z, 40, 101) ** 1.5 + 2.4 * smooth(236, 330, k.s) + 1.8 * noise(x, z, 90, 102) + .5 * noise(x, z, 10, 103); return mix(low, up(k.s) - .4, ridge); };
      const p = id => { const a = q.areas.find(o => (o.look || o[0]) === id); return Array.isArray(a) ? { x: a[2], z: a[3] } : { x: a.x, z: a.z }; }, rows = []; for (let s = 264; s <= C.stages[3].s + 24; s += 6) { const o = C.at(s); rows.push({ x: o.x, z: o.z, r: 12, fade: 9, to: up(s) }); } for (const y of C.stages) { const o = C.at(y.s); rows.push({ x: o.x, z: o.z, r: y.r + 1.6, fade: 4, to: up(y.s) }); } // The yards last: they have to be quite level.
      const flats = [{ ...q.landing, r: 12, fade: 16, to: .7 }, { x: q.base.x, z: q.base.z, r: q.base.r + 5, fade: 14, to: 5 }, { ...p('forest'), r: 13, fade: 12 }, { ...p('roses'), r: 15, fade: 10, to: 6.5 }, { ...p('crater'), r: 17, fade: 9, to: 7, dip: 4.2 }, { ...p('holes'), r: 12, fade: 10, to: 7.5 }, { ...p('toys'), r: 10, fade: 10, to: 4 }, ...q.chiefs.map(c => ({ x: c.x, z: c.z, r: 13, fade: 9 })), ...rows];
      return finish(q, S, CELL, x0, z0, t, h, { flats, beach: 13, cliffs: (x, z) => smooth(250, 300, C.along(x, z).s) * smooth(24, 46, Math.hypot(x - q.landing.x, z - q.landing.z)) });
    },
    // A city on plates: every plate is level and lies a step above the next one.
    clock(q, S, CELL, x0, z0, t) {
      const { noise, smooth } = t, h = (x, z) => { const v = noise(x, z, 64, 81) * 4.4 + .3, n = Math.floor(v), f = v - n; return 1.4 + (n + smooth(.62, .82, f)) * 2.5 + .12 * noise(x, z, 8, 82); };
      const p = id => { const a = q.areas.find(o => (o.look || o[0]) === id); return Array.isArray(a) ? { x: a[2], z: a[3] } : { x: a.x, z: a.z }; };
      const flats = [{ ...q.landing, r: 12, fade: 14, to: .7 }, { x: q.arena.x, z: q.arena.z, r: q.arena.r + 9, fade: 14, to: 6.2 }, { x: q.base.x, z: q.base.z, r: q.base.r + 5, fade: 15, to: 5 }, { ...p('square'), r: 18, fade: 10, to: 3.8 }, { ...p('yard'), r: 17, fade: 10, to: 4.4 }, { x: q.pit.x, z: q.pit.z, r: 18.5, fade: 10, to: 4 }, { ...p('belts'), r: 17, fade: 9, to: 3 }, { ...p('scrap'), r: 9, fade: 9 }, ...q.chiefs.map(c => ({ x: c.x, z: c.z, r: 13, fade: 9 })), ...q.steam.map(([x, z]) => ({ x, z, r: 2.4, fade: 4 }))];
      return finish(q, S, CELL, x0, z0, t, h, { flats, beach: 11, cliffs: (x, z) => smooth(.42, .54, noise(x, z, 60, 83)) * smooth(22, 44, Math.hypot(x - q.landing.x, z - q.landing.z)) });
    },
    // Three steps, each as high as a house on a house, and behind the last one nothing: there the map only says how high the clouds lie.
    sky(q, S, CELL, x0, z0, t) {
      const { noise, smooth } = t, I = globalThis.SlimoIsles, h = (x, z) => { const b = z - q.z, air = I.tread(x, z) === 3, rough = air ? 0 : 2.6 * noise(x, z, 34, 91) + .5 * noise(x, z, 9, 92); return 1.3 + 5 * smooth(136, 94, b) + 9.5 * smooth(89, 67, b) + 13 * smooth(29, 7, b) + 8 * smooth(-32, -58, b) + 3 * smooth(-86, -106, b) + rough; };
      const p = id => { const a = q.areas.find(o => (o.look || o[0]) === id); return Array.isArray(a) ? { x: a[2], z: a[3] } : { x: a.x, z: a.z }; };
      const flats = [{ ...q.landing, r: 12, fade: 14, to: .7 }, { ...p('kites'), r: 15, fade: 9 }, { ...p('steps'), r: 11, fade: 8 }, { ...p('garden'), r: 12, fade: 9 }, ...q.chiefs.slice(0, 2).map(c => ({ x: c.x, z: c.z, r: 13, fade: 8 })), { x: q.base.x, z: q.base.z, r: 32, fade: 7, to: 38 }, { ...p('pasture'), r: 16, fade: 7, to: 38.6 }, { ...p('cells'), r: 13, fade: 6, to: 41 }, { x: q.chiefs[2].x, z: q.chiefs[2].z, r: 10, fade: 6, to: 42.4 }, { x: q.arena.x, z: q.arena.z, r: 35, fade: 7, to: 43 }, { x: q.nest.x, z: q.nest.z, r: 8, fade: 8, to: 47 }];
      return finish(q, S, CELL, x0, z0, t, h, { flats, beach: 15, cliffs: (x, z) => smooth(100, 88, z - q.z) });
    },
    // A ring of sand, then down: a hollow as deep as a house is high, with hills of coral rock and a trench for the boss.
    coral(q, S, CELL, x0, z0, t) {
      const { noise, smooth, mix } = t, I = globalThis.SlimoIsles, floor = (x, z) => -12.6 + 4.6 * noise(x, z, 44, 51) ** 1.4 + 2.2 * noise(x, z, 17, 52) - .4, rim = (x, z) => .7 + 1.5 * noise(x, z, 40, 53), h = (x, z) => mix(rim(x, z), floor(x, z), smooth(25, 62, I.depth(q, x, z) + (noise(x, z, 26, 54) - .5) * 8));
      const p = id => { const a = q.areas.find(o => (o.look || o[0]) === id); return Array.isArray(a) ? { x: a[2], z: a[3] } : { x: a.x, z: a.z }; };
      const flats = [{ ...q.landing, r: 12, fade: 12, to: .6 }, { x: q.arena.x, z: q.arena.z, r: q.arena.r + 9, fade: 16, to: -14.6 }, { x: q.base.x, z: q.base.z, r: q.base.r + 4, fade: 14, to: -10 }, { ...p('ship'), r: 16, fade: 9, to: -11.5 }, { ...p('clams'), r: 11, fade: 10, to: -11 }, { ...p('vents'), r: 9, fade: 9 }, ...q.chiefs.map(c => ({ x: c.x, z: c.z, r: 13, fade: 9 }))];
      return finish(q, S, CELL, x0, z0, t, h, { flats, beach: 13, low: -17, cliffs: (x, z) => smooth(.56, .66, noise(x, z, 60, 55)) * smooth(20, 44, Math.hypot(x - q.landing.x, z - q.landing.z)) });
    }
  };
  return Object.freeze({ ...shapes, giant, tall });
})();
