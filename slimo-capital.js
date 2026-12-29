'use strict';
// Veliky Morozgrad, the capital of the Snow Elves, as a place you can walk through: four gates, avenues from each of them, four ring streets, a frozen canal with
// nine bridges, four hundred houses in blocks, a market, and the palace on its terrace. Pure rules (what stands where, how high, where you can walk), told as angle
// and distance from the middle; slimo-farzone.js lays it into the Farlands, slimo-capital-view.js draws it. Loads before slimo-farzone.js.
globalThis.SlimoCapital = (() => {
  const S = Math.sin, C = Math.cos, PI = Math.PI, TAU = 2 * PI, hyp = Math.hypot, clamp = (v, a, b) => v < a ? a : v > b ? b : v, soft = v => { v = clamp(v, 0, 1); return v * v * (3 - 2 * v); }, turn = a => Math.atan2(S(a), C(a));
  const X = 3382, Z = 3118, R = 505, Y = 22, HILL = 28.4, STEP = TAU / 32, T0 = Math.atan2(3040 - X, 3490 - Z), GATES = [['M02', 0], ['M03', 8], ['M04', 16], ['M05', 27]].map(([id, n]) => ({ id, n, a: turn(T0 + n * STEP) }));
  // Streets that run from the middle outwards: the four avenues, and smaller ones between them. They all cross the canal and climb the terrace.
  const RAYS = [...GATES.map(g => ({ a: g.a, w: 8, gate: g.id })), ...[0, 1.62, -3.12, -2.5, -1.24].map(a => ({ a, w: 5, gate: null }))].sort((p, q) => p.a - q.a), RINGS = [[212, 5], [272, 5], [364, 6.5], [476, 5]], CANAL = [235, 257], TERRACE = 181, FOOT = 205, MARKET = GATES[0].a;
  const at = (a, r) => [X + S(a) * r, Z + C(a) * r], polar = (x, z) => [Math.atan2(x - X, z - Z), hyp(x - X, z - Z)], rnd = (a, b, c) => { let n = Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) + Math.imul(c | 0, 1440662683) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
  // The nearest street from the middle: how far beside its line you are (only on its own side of the middle).
  function ray(x, z) { let best = null; const dx = x - X, dz = z - Z; for (const q of RAYS) { const u = dx * S(q.a) + dz * C(q.a); if (u < 0) continue; const v = Math.abs(dx * C(q.a) - dz * S(q.a)); if (!best || v - q.w < best.v - best.q.w) best = { q, u, v }; } return best; }
  // How high the city lies there. null: not in the city, the land decides. near: from 0 (land) to 1 (city), for the slope outside of the wall.
  function height(x, z) {
    const dx = x - X, dz = z - Z, r = hyp(dx, dz); if (r > R + 9) return null; if (r < TERRACE) return HILL; if (r < FOOT) { const q = ray(x, z); return q && q.v < q.q.w + 1 ? Y + (HILL - Y) * clamp((FOOT - q.u) / (FOOT - TERRACE), 0, 1) : Y; }
    if (r > CANAL[0] && r < CANAL[1]) { const q = ray(x, z); return q && q.v < q.q.w + 1.2 ? Y + 1.1 * S((q.u - CANAL[0]) / (CANAL[1] - CANAL[0]) * PI) : Y - 2.4; } return Y; }
  const near = (x, z) => { const r = hyp(x - X, z - Z); return r > R + 60 ? 0 : 1 - soft((r - R - 9) / 50); };
  // How far you stand inside of what can be walked: over the canal only on bridges, up the terrace only by the stairs. Walls of houses are solid things of their own.
  function room(x, z) { const r = hyp(x - X, z - Z), c = Math.abs(r - (CANAL[0] + CANAL[1]) / 2) - (CANAL[1] - CANAL[0]) / 2 - .5, t = r < TERRACE ? TERRACE - .5 - r : r - TERRACE - .7, open = Math.min(c, t); if (open > 6) return open; const q = ray(x, z); return q ? Math.max(open, q.q.w - q.v) : open; }
  const inside = (x, z, m = 0) => hyp(x - X, z - Z) < R - m;

  // ------------------------------------------------------------ the two shopping halls: a long street under glass on each side of the avenue, open to the market.
  // Measures in the hall itself: u along it, v across it (plus: towards the market). The nave is 16 wide, twenty shops lie on both sides of it.
  const MALL = { R: 419, HALF: 57.5, FRONT: 23, BACK: 28, NAVE: 8, CROSS: 7, BAY: 10, DESK: 14.5, ROOM: 18.5, DOOR: 4.5, LOGGIA: 27.2 };
  const WARES = [['furs', 'hats', 'dolls', 'clocks', 'books', 'lamps', 'carpets', 'jewels', 'music', 'blades'], ['bread', 'tea', 'fish', 'fruit', 'cheese', 'sweets', 'honey', 'spice', 'pots', 'flowers']];
  const MALLS = [['pass', 'The Winter Passage', 1, 0], ['rows', 'The Frost Rows', -1, 1]].map(([id, name, e, look]) => { const a = MARKET + e * 78 / MALL.R, [x, z] = at(a, MALL.R), yaw = a + PI, k = C(yaw), s = S(yaw), m = { id, name, look, a, x, z, yaw, e, place: (u, v) => [x + u * k + v * s, z + v * k - u * s], local: (X1, Z1) => { const dx = X1 - x, dz = Z1 - z; return [dx * k - dz * s, dx * s + dz * k]; } };
    // Five shops in each of the four wings. side: which side of the nave, face: where the keeper looks.
    m.shops = []; for (const side of [1, -1]) for (const w of [-1, 1]) for (let i = 0; i < 5; i++) { const u = w * (MALL.CROSS + MALL.BAY * (i + .5)), n = m.shops.length, go = m.place(u, side * 12.4), him = m.place(u, side * 16.4); m.shops.push({ id: 'mz.' + id + n, n, type: WARES[look][(i + (w > 0 ? 5 : 0) + (side > 0 ? 0 : 3)) % 10], u, side, x: go[0], z: go[1], kx: him[0], kz: him[1], yaw: yaw + (side > 0 ? PI : 0) }); } return m; });
  // In which hall you stand: { m, u, v } or null.
  function mall(X1, Z1, more = 0) { for (const m of MALLS) { if (Math.abs(X1 - m.x) > 70 || Math.abs(Z1 - m.z) > 70) continue; const [u, v] = m.local(X1, Z1); if (Math.abs(u) < MALL.HALF + more && v < MALL.FRONT + more && v > -MALL.BACK - more) return { m, u, v }; } return null; }
  // No house may stand in a hall, before its front or in the lanes round it.
  const kept = (X1, Z1, r) => MALLS.some(m => { const [u, v] = m.local(X1, Z1); return Math.abs(u) < MALL.HALF + 5 + r && v > -MALL.BACK - 1.5 - r && v < 46 + r; });
  function malls({ box, post }) { const L = MALL; for (const m of MALLS) { let n = 0; const b = (u0, u1, v0, v1, h = 16) => { const [x, z] = m.place((u0 + u1) / 2, (v0 + v1) / 2); box('mz.' + m.id + '.w' + n++, x, z, m.yaw, Math.abs(u1 - u0) / 2, Math.abs(v1 - v0) / 2, h); }, p = (u, v, r, h = 16) => { const [x, z] = m.place(u, v); post('mz.' + m.id + '.p' + n++, x, z, r, h); };
      for (const w of [-1, 1]) { const u = q => w * q; for (const side of [1, -1]) { const out = side > 0 ? L.FRONT : L.BACK; b(u(L.CROSS - .3), u(L.HALF), side * (L.DESK - .5), side * out); /* counters and all behind them */ b(u(L.DOOR), u(L.CROSS), side * (out - .8), side * out); b(u(L.HALF - .8), u(L.HALF), side * L.DOOR, side * out); for (let i = 0; i <= 5; i++) b(u(L.CROSS + i * L.BAY) - .45, u(L.CROSS + i * L.BAY) + .45, side * (L.NAVE - .5), side * L.DESK); }
        p(u(L.HALF), L.FRONT, 3.2, 26); p(u(L.HALF), -L.BACK, 3.2, 26); p(u(7.6), 25.6, 2.2, 22); for (let i = 1; i < 5; i++) p(u(L.CROSS + i * L.BAY), L.LOGGIA, .55, 6); for (const q of [24, 42]) p(u(q), 0, 1.35, 3); for (const q of [12, 32, 52]) for (const side of [1, -1]) if (q !== 52) p(u(q - 5 + 0), side * 6.55, .75, 3); }
      p(0, 0, 2.1, 12); } }

  // ------------------------------------------------------------ what is built. kit: thing, box, post of slimo-farzone.js.
  // Houses stand shoulder to shoulder in rows and look to their street. Between the rows lie yards, and lanes lead through.
  const ROWS = [[283.5, -1, 11, 1], [351.5, 1, 11.5, 2], [377.5, -1, 11.5, 3], [464, 1, 11, 4], [421, -1, 11, 5], [317.5, 1, 11, 6], [399.5, 1, 11, 7], [442.5, -1, 10.5, 8]]; let HOUSES = null; const YARDS = [];
  function houses() {
    if (HOUSES) return HOUSES; HOUSES = []; const free = (a, r, half) => RAYS.every(q => { const d = Math.abs(turn(a - q.a)); return d > 1.2 || S(d) * r > q.w + half + 1.6; });
    for (const [r, face, deep, row] of ROWS) { let a = -PI + .01 * row, k = 0; while (a < PI - .02) { const w = 10.5 + rnd(k, row, 1) * 5.5, half = w / 2, da = w / r; const mid = a + da / 2, lane = rnd(Math.floor(mid * r / 58), row, 2), gap = Math.abs((mid * r + lane * 20) % 58) < 4.2; k++; a = mid + da / 2 + .012 / (r / 300);
        if (gap || !free(mid, r, half)) { a -= da * .62; continue; } if (r > 340 && r < 390 && Math.abs(turn(mid - MARKET)) * r < 64 || r > 370 && kept(...at(mid, r), 7.6)) continue; /* the market square and its halls */ if (row > 4 && rnd(k, row, 3) < .16) { if (rnd(k, row, 13) < .8) YARDS.push(at(mid, r)); continue; } /* a yard with a tree */
        const h = (row === 1 || row === 2 ? 9.5 : 7.2) + Math.floor(rnd(k, row, 4) * 3) * 1.7, [x, z] = at(mid, r); HOUSES.push({ id: 'mz.h' + row + '.' + k, kind: 'mzhouse', x, z, yaw: face > 0 ? mid : mid + PI, w, d: deep, h, tone: Math.floor(rnd(k, row, 5) * 6), roof: Math.floor(rnd(k, row, 6) * 4), shop: (row === 2 || row === 3) && rnd(k, row, 7) < .55 ? 1 + Math.floor(rnd(k, row, 8) * 5) : 0, front: rnd(k, row, 9) < .34, n: k, row }); } }
    // Which side walls can be seen: where a lane or a street lies beside the house.
    for (const h of HOUSES) { h.a = Math.atan2(h.x - X, h.z - Z); } HOUSES.forEach((h, i) => { const see = q => !q || q.row !== h.row || Math.abs(turn(q.a - h.a)) * hyp(h.x - X, h.z - Z) > (q.w + h.w) / 2 + 1.2, a = see(HOUSES[i - 1]), b = see(HOUSES[i + 1]), out = Math.abs(turn(h.yaw - h.a)) < 1; h.left = out ? a : b; h.right = out ? b : a; });
    return HOUSES; }
  // The palace: three great halls and the towers round them.
  const HALLS = [[0, 0, 104, 60, 62], [-76, 14, 50, 46, 44], [76, 14, 50, 46, 44]], SPIRES = [[0, 6, 19, 114], [-36, 24, 10, 86], [36, 24, 10, 86], [-36, -26, 9, 95], [36, -26, 9, 95], [-100, 31, 8, 70], [100, 31, 8, 70]];
  const CORNERS = RAYS.flatMap((q, i) => { const n = RAYS[(i + 1) % RAYS.length], a = q.a + turn(n.a - q.a) / 2; return [{ a, r: 175.5, tall: 30 + 10 * rnd(i, 5, 5), dome: i % 3 }]; });
  function build(kit) {
    const { thing, box, post } = kit; for (const h of houses()) { thing(h.id, h.kind, h.x, h.z, h.yaw, { ...h, y: Y }); box(h.id, h.x, h.z, h.yaw, h.w / 2 + .1, h.d / 2 + .1, h.h + 5); }
    HALLS.forEach(([x, z, w, , d], i) => box('mz.hall' + i, X + x, Z + z, 0, w / 2 + 1.6, d / 2 + 1.6, 60)); SPIRES.slice(5).forEach(([x, z, r], i) => post('mz.spire' + i, X + x, Z + z, r * 1.15, 80)); box('mz.porch', X, Z + 35, 0, 17, 4.6, 24); malls(kit); thing('mz.malls', 'mzmalls', ...at(MARKET, MALL.R), MARKET, { y: Y });
    CORNERS.forEach((c, i) => { const [x, z] = at(c.a, c.r); thing('mz.corner' + i, 'mzcorner', x, z, c.a, { ...c, h: c.tall, y: HILL }); post('mz.corner' + i, x, z, 5.6, 60); });
    thing('mz.palace', 'mzpalace', X, Z, 0, { y: HILL }); thing('mz.streets', 'mzstreets', X, Z, 0, { y: Y });
    // Lamps along the avenues, on the bridges and round the market; firs in the palace court.
    let n = 0; const lamp = (a, r, off, y = Y) => { const [x, z] = at(a, r), px = x + C(a) * off, pz = z - S(a) * off, id = 'mz.lamp' + n++; thing(id, 'lamp', px, pz, 0, { y }); post(id, px, pz, .3, 6); }; for (const q of RAYS) { for (const r of q.gate ? [288, 322, 346, 384, 418, 452] : [306, 398, 444]) for (const e of [-1, 1]) if (!(q.a === MARKET && r > 335 && r < 395)) lamp(q.a, r, e * (q.w - .9)); }
    for (const [i, u, v] of [[1, -46, 0], [2, 46, 0], [3, -26, 22], [4, 26, 22], [5, -26, -21], [6, 26, -21]]) lamp(MARKET + u / 364, 364 + v, 0);
    // Firs: in tubs along the avenues, in the yards, and in rows in the court of the palace.
    let m = 0; const fir = (x, z, y, h, tub) => { const id = 'mz.fir' + m++; thing(id, 'mzfir', x, z, rnd(m, 1, 21) * 6, { y, h, tub }); post(id, x, z, tub ? .95 : .5, 7); }; for (const [x, z] of YARDS) fir(x, z, Y, 5 + 3 * rnd(Math.round(x), Math.round(z), 22), 0); for (const e of [-1, 1]) for (let i = 0; i < 4; i++) { fir(X + e * (22 + i * 13), Z + 98, HILL, 5.4, 1); fir(X + e * (30 + i * 13), Z + 152, HILL, 4.4, 1); } for (const q of RAYS) if (q.gate) for (const r of [280, 334, 400, 435, 466]) for (const e of [-1, 1]) if (!(q.a === MARKET && r > 325 && r < 401)) { const [x, z] = at(q.a, r); fir(x + C(q.a) * e * (q.w + 1.7), z - S(q.a) * e * (q.w + 1.7), Y, 3.6, 1); }
    // Guards of ice on both sides of the great door, fire in iron bowls before them.
    for (const e of [-1, 1]) { for (const [i, u, v] of [[1, 25, 64], [2, 46, 64]]) { const id = 'mz.guard' + e + i; thing(id, 'mzguard', X + e * u, Z + v, 0, { y: HILL }); post(id, X + e * u, Z + v, 1.9, 10); } for (const [i, u, v] of [[1, 18, 72], [2, 18, 112], [3, 18, 146]]) { const id = 'mz.bowl' + e + i; thing(id, 'mzbowl', X + e * u, Z + v, 0, { y: HILL }); post(id, X + e * u, Z + v, .8, 3); } }
    // The market: the frost star on its column, stalls round it.
    { const [x, z] = at(MARKET, 364); thing('mz.star', 'mzstar', x, z, MARKET, { y: Y }); post('mz.star', x, z, 4.4, 20); let k = 0; for (const [u, v, face] of [[-20, 19, PI], [-34, 18.6, PI], [20, 19, PI], [34, 18.6, PI], [-19, -19, 0], [-33, -18.6, 0], [19, -19, 0], [33, -18.6, 0], [-48, 19, PI], [48, 19, PI], [-47, -18.6, 0], [47, -18.6, 0], [-56, 6, PI / 2], [56, 6, -PI / 2], [-56, -5, PI / 2], [56, -5, -PI / 2]]) { const a = MARKET + u / 364, [sx, sz] = at(a, 364 + v), id = 'mz.stall' + k; thing(id, 'mzstall', sx, sz, a + face, { y: Y, n: k++ }); box(id, sx, sz, a + face, 2.7, 1.5, 4); } const [cx, cz] = at(MARKET - 13 / 364, 353); thing('mz.cp', 'shrine', cx, cz, MARKET, { y: Y }); post('mz.cp', cx, cz, .8, 4); }
    GATES.slice(1).forEach(g => { const [x, z] = at(g.a, 440); thing('mz.sign' + g.id, 'sign', x + C(g.a) * 10.4, z - S(g.a) * 10.4, g.a + PI, { y: Y, text: [{ M03: 'To the lake', M04: 'To the north', M05: 'To the ridge' }[g.id], 'Market'] }); post('mz.sign' + g.id, x + C(g.a) * 10.4, z - S(g.a) * 10.4, .4, 4); }); }
  const place = { MARKET: at(MARKET + 12 / 364, 356), COURT: at(0, 140), M03: at(GATES[1].a, 478), M04: at(GATES[2].a, 478), M05: at(GATES[3].a, 478) };
  return Object.freeze({ X, Z, R, Y, HILL, STEP, T0, GATES, RAYS, RINGS, CANAL, TERRACE, FOOT, MARKET, HALLS, SPIRES, CORNERS, at, polar, ray, height, near, room, inside, houses, build, place, MALL, MALLS, mall, rnd, turn, soft });
})();
