'use strict';
// Rock: mountains, buttes, basalt and crystal cliffs. Every one is its own shape, made from where it stands, so no two are alike.
// Only numbers come out of here: points, normals and colours, three corners to a triangle. slimo-sea.js puts them on the islands,
// slimo-places.js on the main island. Loads before both.
globalThis.SlimoRocks = (() => {
  const S = Math.sin, C = Math.cos, TAU = Math.PI * 2, clamp = v => v < 0 ? 0 : v > 1 ? 1 : v, mix = (a, b, t) => a + (b - a) * t, smooth = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); };
  const hash = (x, y) => { const v = S(x * 127.1 + y * 311.7) * 43758.5453; return v - Math.floor(v); };
  const lat = (i, j) => { let n = Math.imul(i, 374761393) + Math.imul(j, 668265263) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
  const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return mix(mix(lat(i, j), lat(i + 1, j), u), mix(lat(i, j + 1), lat(i + 1, j + 1), u), v); };
  const ridged = (x, y) => { let v = 0, a = .55; for (let k = 0; k < 3; k++) { v += a * (1 - Math.abs(noise(x, y) * 2 - 1)); x = x * 2.1 + 7.3; y = y * 2.1 - 3.1; a *= .5; } return v; };
  const lin = v => v <= .04045 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4), rgb = h => [lin((h >> 16 & 255) / 255), lin((h >> 8 & 255) / 255), lin((h & 255) / 255)], blend = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)], dim = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
  function heap() {
    const pos = [], nor = [], col = [];
    // A net of points, rows by columns, closed round. Each face keeps part of its own hard edge, the rest is soft.
    const len = (x, y, z) => Math.sqrt(x * x + y * y + z * z);
    const net = (P, rows, n, paint, hard = .55, blocks = false) => {
      const soft = new Float64Array(P.length * 3), faces = [], flat = [], q = [0, 0, 0], mid = [0, 0, 0, 0];
      const face = (a, b, c) => { const A = P[a], B = P[b], D = P[c], ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2], vx = D[0] - A[0], vy = D[1] - A[1], vz = D[2] - A[2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, l = len(x, y, z); if (l < 1e-6) return; soft[a * 3] += x; soft[a * 3 + 1] += y; soft[a * 3 + 2] += z; soft[b * 3] += x; soft[b * 3 + 1] += y; soft[b * 3 + 2] += z; soft[c * 3] += x; soft[c * 3 + 1] += y; soft[c * 3 + 2] += z; faces.push(a, b, c); flat.push(x / l, y / l, z / l); };
      for (let j = 0; j < rows - 1; j++) for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + (i + 1) % n, c = a + n, d = b + n; if (blocks || (i + j) % 2) { face(a, b, d); face(a, d, c); } else { face(a, b, c); face(b, d, c); } }
      let wa = -1, wj = -1, was = null; // With blocks both halves of a square have one colour, so bands of stone run clean round the wall.
      for (let f = 0; f < faces.length; f += 3) {
        const a = faces[f], b = faces[f + 1], c = faces[f + 2], j = Math.floor(a / n), i = a % n; q[0] = flat[f]; q[1] = flat[f + 1]; q[2] = flat[f + 2]; let k0 = was;
        if (!blocks || wa !== a || wj !== j) { const u = P[a], v = blocks ? P[j * n + (i + 1) % n] : P[b], w = blocks ? P[(j + 1) * n + i] : P[c], e = blocks ? P[(j + 1) * n + (i + 1) % n] : null; for (let k = 0; k < 4; k++) mid[k] = e ? (u[k] + v[k] + w[k] + e[k]) / 4 : (u[k] + v[k] + w[k]) / 3; k0 = was = paint(mid, q, mid[3], j); wa = a; wj = j; }
        for (let t = 0; t < 3; t++) { const e = faces[f + t], p = P[e], o = e * 3, sl = len(soft[o], soft[o + 1], soft[o + 2]) || 1, x = mix(soft[o] / sl, q[0], hard), y = mix(soft[o + 1] / sl, q[1], hard), z = mix(soft[o + 2] / sl, q[2], hard), l = len(x, y, z) || 1, tone = .90 + .20 * clamp(p[3]); pos.push(p[0], p[1], p[2]); nor.push(x / l, y / l, z / l); col.push(k0[0] * tone, k0[1] * tone, k0[2] * tone); }
      }
    };
    const tri = (a, b, c, k) => { const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2], q = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx], l = Math.hypot(...q) || 1; for (const p of [a, b, c]) { pos.push(...p); nor.push(q[0] / l, q[1] / l, q[2] / l); col.push(...k); } };
    // A straight pillar with n sides that leans a little; its top is a cut face or a point.
    const pillar = (x, y, z, r, h, n, turn, [lx, lz], side, top, point = 0) => { const ring = (k, w, yy) => { const a = turn + k / n * TAU; return [x + lx * (yy - y) + S(a) * w, yy, z + lz * (yy - y) + C(a) * w]; }, y1 = y + h * (1 - point), tip = [x + lx * h, y + h, z + lz * h]; for (let k = 0; k < n; k++) { const c = dim(side, .84 + .30 * hash(k + x * 7, z)), a = ring(k, r, y), b = ring(k + 1, r, y), d = ring(k, r * .96, y1), e = ring(k + 1, r * .96, y1); tri(a, b, e, dim(c, .92)); tri(a, e, d, c); tri(d, e, tip, point ? dim(top, .86 + .3 * hash(k, x)) : top); } };
    return { pos, nor, col, net, tri, pillar };
  }

  // ------------------------------------------------------------ mountains
  // lo, mid, hi: rock from foot to crest. cap: what lies on flat places. steps: how much the rock breaks into benches. fall: how sheer it is. from: above this share of the height the cap lies everywhere it can.
  const LOOKS = {
    desert: { lo: 0x8a4526, mid: 0xb8623a, hi: 0xd98a52, band: 0xe8b27a, cap: 0xe4b878, steps: .92, n: 6, fall: 1.0, from: 2, flat: .80, broad: 1 },
    coral: { lo: 0x3f3a66, mid: 0x55508a, hi: 0x7a70ac, band: 0x8a7fc0, cap: 0xf08aa0, steps: .5, n: 5, fall: 1.1, from: 2, flat: .82 },
    candy: { lo: 0x6a3a26, mid: 0x8a4e34, hi: 0xb87050, band: 0xf2a8bc, cap: 0xfff2ea, steps: .72, n: 5, fall: 1.15, from: .46, flat: .60 },
    carnival: { lo: 0x40365c, mid: 0x564874, hi: 0x776a96, band: 0x8d7fae, cap: 0x6a7f5a, steps: .55, n: 5, fall: 1.25, from: 2, flat: .74 },
    clock: { lo: 0x4c3c34, mid: 0x6e5444, hi: 0x967458, band: 0xb88a50, cap: 0xb8925e, steps: .8, n: 7, fall: 1.05, from: 2, flat: .82 },
    sky: { lo: 0x646c80, mid: 0x8690a6, hi: 0xaab4c8, band: 0xc0c8d6, cap: 0xffffff, steps: .35, n: 5, fall: 1.35, from: .42, flat: .50 },
    lake: { lo: 0x567090, mid: 0x7a96b6, hi: 0xa4bcd6, band: 0xbcd2e6, cap: 0xffffff, steps: .35, n: 5, fall: 1.35, from: .34, flat: .46 },
    dark: { lo: 0x332c4c, mid: 0x4a4066, hi: 0x6c5f90, band: 0x8272ac, cap: 0x5f7a4a, steps: .3, n: 5, fall: 1.7, from: 2, flat: .78 }
  };
  // o: { x, z, r (round its foot), high, look }. ground(x, z): how high the land is there. Points come out in the world.
  function mountain(o, ground) {
    const q = typeof o.look === 'string' ? LOOKS[o.look] || LOOKS.sky : o.look, K = heap(), seed = o.x * .371 + o.z * .533, h1 = n => hash(n, seed), R = o.r, N = R > 14 ? 60 : 48, M = R > 14 ? 17 : 14, base = ground(o.x, o.z), lo = rgb(q.lo), mid = rgb(q.mid), hi = rgb(q.hi), band = rgb(q.band), cap = rgb(q.cap);
    // One main summit off the middle, and shoulders along a crest that runs through it.
    const crest = h1(1) * TAU, tops = [[S(crest) * .08, C(crest) * .08, 1, 1.0]]; for (let i = 0; i < 5; i++) { const side = i % 2 ? 1 : -1, a = crest + (side > 0 ? 0 : Math.PI) + (h1(i + 5) - .5) * 1.5, d = .28 + .10 * i * .5 + h1(i + 12) * .14; tops.push([S(a) * d, C(a) * d, (.80 - .10 * i) * (.82 + .3 * h1(i + 20)), .74 - i * .05]); }
    const raw = (x, z) => { const l = Math.hypot(x, z); let v = 0; for (const [a, b, t, w] of tops) { const d = Math.hypot(x - a, z - b) / w, g = Math.atan2(x - a, z - b), rib = Math.abs(S(g * 2.5 + seed + t * 9 + d * 1.2)); v = Math.max(v, t * Math.pow(clamp(1 - d * (1.02 + .20 * rib)), q.fall)); } return v * smooth(1, .80, l) + .10 * smooth(1, .86, l) * (1 - v); };
    const high = (x, z) => { const l = Math.hypot(x, z); let v = raw(x, z); const e = smooth(0, .12, v) * (1 - v * .72), r = ridged(x * 3.2 + seed, z * 3.2 - seed); v = v + (r - .52) * .46 * e + (noise(x * 13 + seed, z * 13) - .5) * .07 * e; v = clamp(v);
      const n = q.n, tilt = (noise(x * 1.7 + 3, z * 1.7 + seed) - .5) * .9, s = v * n + tilt, k = Math.floor(s), f = s - k, y = (k + (f < .44 ? f * .30 : f < .72 ? .132 + (f - .44) * 2.72 : .894 + (f - .72) * .38) - tilt) / n; return mix(v, y, q.steps * smooth(0, .12, v)) * smooth(1, .93, l); };
    const P = []; for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const t = Math.pow(j / (M - 1), .86), a = (i + (j % 2) * .5) / N * TAU, wob = 1 + (noise(S(a) * 2.2 + seed, C(a) * 2.2) - .5) * .20 * (1 - t), l = (1 - t) * wob, x = S(a) * l + tops[0][0] * t, z = C(a) * l + tops[0][1] * t, v = j ? high(x / Math.max(1, wob), z / Math.max(1, wob)) : 0, X = o.x + x * R, Z = o.z + z * R, foot = ground(X, Z) - (j ? .5 : 1.4), wide = ridged(x * 3.2 + seed, z * 3.2 - seed); P.push([X, foot + Math.max(0, base + o.high - foot) * v, Z, smooth(.25, .75, wide) * .8 + .2 * v]); }
    K.net(P, M, N, ([x, y, z], [, up], open) => {
      const t = clamp((y - base) / o.high), s = t * q.n + (noise(x * .22 + seed, z * .22) - .5) * .9, f = s - Math.floor(s); let c = blend(lo, mid, smooth(0, .42, t + open * .16)); c = blend(c, hi, smooth(.34, .95, t + (open - .5) * .3)); c = blend(c, band, (f > .46 && f < .64 ? .62 : 0) * (.4 + .6 * q.steps)); c = dim(c, .74 + .40 * open);
      const lie = up > q.flat + (noise(x * .5, z * .5) - .5) * .16 && t > .05, white = t > q.from + (noise(x * .35 + 5, z * .35) - .5) * .34 && up > .28; return lie || white ? dim(cap, .92 + .12 * open) : c; });
    return K;
  }

  // ------------------------------------------------------------ buttes: sheer walls with ribs and cracks, a slope of rubble at the foot, a hard lid
  const WALLS = {
    ruins: { foot: 0xb4663e, a: 0xc4744a, b: 0xdc9264, c: 0xf0c294, lid: 0xe8b07c, top: 0xe4ba8a, turf: 0xc8aa54 },
    crystals: { foot: 0x75629a, a: 0x8571ac, b: 0xa18cc6, c: 0xc6b2e2, lid: 0x9a86c0, top: 0x9f90bc, turf: 0x7fb0a8 },
    lake: { foot: 0x4f6888, a: 0x5f7c9e, b: 0x7f9cbc, c: 0xa8c2da, lid: 0x8fabc8, top: 0xf6fbff, turf: 0xffffff }
  };
  function butte(o, ground, look) {
    const icy = look === 'lake', q = typeof look === 'object' ? look : WALLS[look] || WALLS.ruins, K = heap(), seed = o.x * .371 + o.z * .533, N = o.r > 4 ? 34 : 26, base = ground(o.x, o.z), H = o.height, R = o.r, tone = Object.fromEntries(Object.entries(q).map(([k, v]) => [k, rgb(v)])), ribs = 4 + Math.floor(hash(seed, 2) * 3);
    // The lid lies at two or three heights, so the outline is stepped.
    const lean = hash(seed, 9) * TAU, level = a => { const s = C(a - lean), t = C(a * 2 - lean * 1.7 + 1); return s > .52 ? .66 + .04 * S(seed) : t > .72 ? .84 : 1; };
    const ROWS = [[-.12, 1.20], [.05, 1.10], [.20, .97], [.30, .90], [.44, .91], [.47, .86], [.70, .85], [.74, .88], [.93, .87], [.97, .90], [1, .84]], TONE = [0, 0, .5, 2, 1, 2, 1.4, 2, 1, 3], P = [];
    ROWS.forEach(([t, w], j) => { for (let i = 0; i < N; i++) { const a = i / N * TAU, g = Math.abs(S(a * ribs / 2 + seed + S(a * 2 + seed) * .4)), crack = smooth(.30, .0, g), fine = noise(S(a) * 5 + seed, C(a) * 5 + t * 2.2) - .5, wall = smooth(.12, .3, t), top = level(a) - (icy ? .20 * noise(S(a) * 2.6 + seed, C(a) * 2.6) : 0), wavy = j > 2 && j < 9 ? (noise(S(a) * 2.2 + 9, C(a) * 2.2 + seed) - .5) * (icy ? .34 : .13) : 0, r = R * (w - crack * (icy ? .34 : .24) * wall + fine * (icy ? .34 : .20) * (t > .3 ? 1.2 : 1) - wall * (icy ? .10 : .02) * t + (j < 2 ? (noise(a * 3, seed) - .5) * .12 : 0)), x = o.x + S(a) * r, z = o.z + C(a) * r, foot = ground(x, z) - base; P.push([x, base + (j ? (t + wavy) * H * mix(1, top, smooth(.2, .7, t)) + foot * Math.pow(1 - clamp(t), 5) : foot - .7), z, clamp(.25 + g * .75)]); } });
    const rows = ROWS.length + 2; for (const [w, up] of [[.46, .02], [0, .03]]) for (let i = 0; i < N; i++) { const a = i / N * TAU, r = R * w * .84; P.push([o.x + S(a) * r, base + H * (mix(level(a), 1, w ? .35 : 1) + up) + (noise(a * 3, seed + 4) - .5) * .25 * (w ? 1 : 0), o.z + C(a) * r, .8]); }
    K.net(P, rows, N, ([x, y, z], [, up], open, j) => { const t = (y - base) / H, grain = noise(x * 1.6 + seed, z * 1.6 + y * 2.1);
      if (j >= ROWS.length - 1) return look === 'lake' ? tone.top : noise(x * .7 + seed, z * .7) > .56 ? tone.turf : tone.top; if (look === 'lake' && t > .30 && (up > .42 || grain > .70 && t > .72)) return tone.top;
      const k = icy && TONE[j] === 2 ? 1.2 : TONE[j], c = k === 0 ? blend(tone.foot, tone.a, grain * .6) : k === 3 ? tone.lid : k === 2 ? tone.c : blend(tone.a, tone.b, clamp(k - .5 + t * .5)); return dim(c, (.70 + .42 * open) * (.90 + .20 * grain)); }, .7, true);
    // Blocks that fell off.
    for (let i = 0; i < 5; i++) { const a = seed + i * 2.4, d = R * (1.04 + hash(i, seed) * .16), w = R * (.10 + .12 * hash(i, seed + 3)), x = o.x + S(a) * d, z = o.z + C(a) * d; K.pillar(x, ground(x, z) - .3, z, w, w * 1.3 + .3, 5, a, [(hash(i, 5) - .5) * .5, (hash(i, 6) - .5) * .5], dim(tone.b, .9), look === 'lake' ? tone.top : tone.c); }
    return K;
  }
  // Basalt: a bundle of six-sided columns, tall in the middle, broken off at every height.
  function basalt(o, ground, colours = [0x5c545c, 0x7a7078, 0xa0949a, 0xff6a24]) {
    const K = heap(), seed = o.x * .371 + o.z * .533, base = ground(o.x, o.z), w = Math.max(.42, o.r * .215), [dark, side, top, hot] = colours.map(rgb), lean = [(hash(seed, 1) - .5) * .10, (hash(seed, 2) - .5) * .10], pick = hash(seed, 3) * 6; let n = 0;
    for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) { const x = (i + j * .5) * w * 1.76, z = j * w * 1.524, d = Math.hypot(x, z) / o.r; if (d > .98) continue; n++; const k = hash(i * 3.1 + seed, j * 5.7), step = 1 - d * d * .62 - .30 * k - .22 * Math.max(0, C(Math.atan2(x, z) - pick)) * d, h = Math.max(.12, d < .15 ? 1 : step) * o.height, X = o.x + x, Z = o.z + z, g = ground(X, Z) - .8, c = blend(dark, side, .3 + .7 * hash(i, j + seed)); K.pillar(X, g, Z, w * 1.01, base + h - g, 6, Math.PI / 6 * 0, lean, c, blend(top, side, k * .6)); if (k > .86 && d > .5) K.pillar(X, base + h - .05, Z, w * .5, .10, 6, .3, lean, hot, hot); }
    for (let i = 0; i < 6; i++) { const a = seed + i * 1.9, d = o.r * (.98 + hash(i, seed) * .2), x = o.x + S(a) * d, z = o.z + C(a) * d; K.pillar(x, ground(x, z) - .4, z, w * .55, w * (.8 + hash(i, 4)), 6, a, [(hash(i, 7) - .5) * .9, (hash(i, 8) - .5) * .9], dim(side, .85), top); }
    return K;
  }
  // Crystals that broke through a wall: a few large, many small, all pointing away from the middle.
  function crystals(K, o, ground, colours = [0x7a4fe0, 0xb48cff, 0x5fd8f0]) { const seed = o.x * .71 + o.z * .33, C3 = colours.map(rgb), base = ground(o.x, o.z); for (let g = 0; g < 3; g++) { const a = seed + g * 2.2, up = g ? .1 + .5 * hash(g, seed) : .9, d = g ? o.r * .82 : o.r * .25; for (let i = 0; i < 5; i++) { const b = a + (i - 2) * .32, s = i === 2 ? 1 : .35 + .4 * hash(i, seed + g), out = g ? .75 : .25, x = o.x + S(b) * d, z = o.z + C(b) * d; K.pillar(x, base + up * o.height, z, o.r * .11 * s + .05, o.r * .75 * s + .4, 6, i, [S(b) * out + (i - 2) * .1, C(b) * out], C3[(i + g) % 3 === 0 ? 2 : 0], C3[(i + g) % 3 === 0 ? 2 : 1], .42); } } return K; }
  return { mountain, butte, basalt, crystals, LOOKS, WALLS, heap, noise, hash, ridged };
})();
