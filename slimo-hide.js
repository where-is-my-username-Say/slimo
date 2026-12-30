'use strict';
// What nothing can be seen of is not drawn. The houses of both cities are boxes without holes; a thing is hidden when all
// eight corners of its own box lie behind the same house, or when it stays below the skyline: the houses, the city wall, the hills
// and the mountains in the west together, each no nearer than it really is. Whatever is in doubt counts as seen.
// Rules only, no drawing. Loads after slimo-world.js and slimo-giant.js; hide.test.mjs tests it.
globalThis.SlimoHide = (() => {
  const W = globalThis.SlimoWorld, S = Math.sin, C = Math.cos, SLIM = .35; let all = null, sets = [], list = [], eye = { x: 0, y: 0, z: 0 }, count = 0;
  function boxes() {
    if (all) return all; const box = (x, z, w, d, yaw, top) => ({ x, z, w: w / 2 - SLIM, d: d / 2 - SLIM, c: C(yaw || 0), s: S(yaw || 0), low: -4, top: top - .3, r: Math.hypot(w, d) / 2 });
    // The front of a shop stands open, so there the house is only as deep as its closed part.
    const home = h => { const s = h.shop; if (!s) return box(h.x, h.z, h.w, h.d, h.yaw, h.top); const cut = 1.8, p = s.side ? h.world(-s.side * cut / 2, 0) : h.world(0, -cut / 2); return box(p.x, p.z, h.w - (s.side ? cut : 0), h.d - (s.side ? 0 : cut), h.yaw, h.top); };
    all = [...(W.houses || []).map(home), ...(W.houses || []).filter(h => h.wing).map(h => box(h.wing.x, h.wing.z, h.wing.w, h.wing.d, 0, h.wing.top))]; const G = globalThis.SlimoGiant; if (G?.boxes) for (const b of G.boxes) { const y = G.TOP || 0; if (b.w > 4 && b.d > 4 && b.high > 5) all.push({ ...box(b.x, b.z, b.w, b.d, b.yaw, y + b.high), low: y - 6 }); }
    // The roofs, as steps that fit inside them (shape: slimo-townhouse.js).
    for (const h of W.houses || []) { const across = h.n % 3 === 1, R = across ? h.w * .42 : 4.7 + h.n % 3 * .4; for (const f of [.25, .5, .75]) { const k = 1 - f; all.push({ x: h.x, z: h.z, w: h.w / 2 * (across ? k : 1) - .1, d: h.d / 2 * (across ? 1 : k) - .1, c: C(h.yaw || 0), s: S(h.yaw || 0), low: -4, top: h.top + R * f - .15, r: Math.hypot(h.w, h.d) / 2, wall: 1, W: h.w / 2, D: h.d / 2, T: h.top + R }); } }
    // The city wall between its towers. Battlements do not count.
    const L = W.town?.half; if (L) for (const s of [-1, 1]) for (const e of [-1, 1]) { const m = s * (L + 7) / 2, w = L - 14.5; all.push({ x: m, z: e * L, w: w / 2, d: .5, c: 1, s: 0, low: -4, top: 4.4, r: w / 2, wall: 1 }, { x: e * L, z: m, w: .5, d: w / 2, c: 1, s: 0, low: -4, top: 4.4, r: w / 2, wall: 1 }); }
    const g = G?.boxes ? all.filter(b => b.low > -4) : []; for (const l of [all.filter(b => b.low === -4), g]) if (l.length) l === g ? town(l) : town(l, true); return all;
  }
  // Every city is one set, asked only when you are near it. old: gone with the old island after the bomb.
  function town(l, old = false) { const x = l.reduce((s, b) => s + b.x, 0) / l.length, z = l.reduce((s, b) => s + b.z, 0) / l.length; sets.push({ x, z, r: Math.max(...l.map(b => Math.hypot(b.x - x, b.z - z) + b.r)) + REACH, l, old }); }
  // More houses, told by whoever builds them. h: x, z, w, d, yaw, y (the ground), h (up to the eaves), roof: how high it is above them, front: its gable looks to the street.
  function more(houses) { boxes(); const l = []; for (const h of houses) { const c = C(h.yaw || 0), s = S(h.yaw || 0), r = Math.hypot(h.w, h.d) / 2, low = h.y - 6; l.push({ x: h.x, z: h.z, w: h.w / 2 - .15, d: h.d / 2 - .15, c, s, r, low, top: h.y + h.h - .4, wall: 1 }); if (h.roof) for (const f of [.25, .5, .75]) l.push({ x: h.x, z: h.z, w: h.w / 2 * (h.front ? 1 - f : 1) - .15, d: h.d / 2 * (h.front ? 1 : 1 - f) - .15, c, s, r, low, top: h.y + h.h - .5 + h.roof * f, wall: 1, W: h.w / 2, D: h.d / 2, T: h.y + h.h + h.roof }); } town(l); }
  // Once per picture, when the eye has its place: which houses are close and tall enough to hide anything.
  // While the eye has moved less than a hand (.15) the answer of before is used again: every house here is .3 smaller than it is and the land .5 lower, so nothing you see goes missing.
  let kept = '', out = 0; function frame(x, y, z) {
    const key = [sets.length, !!globalThis.SlimoRuins?.on, !!globalThis.SlimoFarroadUI?.stands, globalThis.SlimoHills?.frame?.[0] || 0, all9, typeof settings === 'object' ? settings.quality : 9, globalThis.SlimoLoad?.k ?? 1].join(); if (turn && key === kept && Math.abs(x - eye.x) < .15 && Math.abs(y - eye.y) < .15 && Math.abs(z - eye.z) < .15) { count = 0; return out; } kept = key;
    eye = { x, y, z }; count = 0; list = []; far.length = 0; turn++; land = ground(x, y, z); const gone = globalThis.SlimoRuins?.on; boxes(); const drawn = typeof settings === 'object' ? 125 * ([.7, .9, 1][settings.quality] ?? .7) * (globalThis.SlimoLoad?.k ?? 1) - 18 : REACH; /* further away the old city is not drawn: slimo-meadow-map.js. What is not there hides nothing. */ for (const t of sets) { if (t.old && gone || Math.hypot(x - t.x, z - t.z) > t.r) continue; for (const b of t.l) { const dx = x - b.x, dz = z - b.z, d = Math.hypot(dx, dz); if (d - b.r > REACH || t.old && d > drawn || y > b.top + 40) continue; const ex = dx * b.c - dz * b.s, ez = dx * b.s + dz * b.c; if (Math.abs(ex) < (b.W || b.w) + .4 && Math.abs(ez) < (b.D || b.d) + .4 && y < (b.T || b.top) + .4) continue; /* from inside, walls let you see through */ const q = { b, ex, ez, d: d - b.r }; far.push(q); if (d <= 75 && y <= b.top + 14 && !b.wall) list.push(q); } }
    skyline(); list.sort((p, q) => p.d - q.d); if (list.length > 16) list.length = 16; return out = list.length || far.length || (land ? 1 : 0);
  }
  // Does the line from the eye to this point go through the house?
  function behind(q, x, y, z) {
    const { b, ex, ez } = q, dx = x - b.x, dz = z - b.z, vx = dx * b.c - dz * b.s - ex, vz = dx * b.s + dz * b.c - ez, vy = y - eye.y; let a = 0, e = 1;
    if (Math.abs(vx) < 1e-6) { if (Math.abs(ex) > b.w) return false; } else { const m = (-b.w - ex) / vx, n = (b.w - ex) / vx; a = Math.max(a, Math.min(m, n)); e = Math.min(e, Math.max(m, n)); }
    if (Math.abs(vz) < 1e-6) { if (Math.abs(ez) > b.d) return false; } else { const m = (-b.d - ez) / vz, n = (b.d - ez) / vz; a = Math.max(a, Math.min(m, n)); e = Math.min(e, Math.max(m, n)); }
    if (Math.abs(vy) < 1e-6) { if (eye.y < b.low || eye.y > b.top) return false; } else { const m = (b.low - eye.y) / vy, n = (b.top - eye.y) / vy; a = Math.max(a, Math.min(m, n)); e = Math.min(e, Math.max(m, n)); }
    return a <= e;
  }
  // The skyline. All round the eye in narrow slices: how steep you must look up, at the least, to see over what stands there. One value for
  // every distance (SHELL), since only what is nearer than a thing can hide it. A house counts where both edges of a slice meet it.
  const REACH = 170, BINS = 512, STEP = Math.PI * 2 / BINS, SHELL = Array.from({ length: 30 }, (_, i) => 4 * 1.25 ** i), N = SHELL.length, NONE = -1e9, sky = new Float32Array(BINS * N), filled = new Int32Array(BINS), far = [], ES = new Float64Array(BINS + 1), EC = new Float64Array(BINS + 1); for (let i = 0; i <= BINS; i++) { ES[i] = S(i * STEP); EC[i] = C(i * STEP); }
  let turn = 0, land = null, all9 = false; /* for tests: the land counts without being drawn */ const shell = d => { let i = 0; while (i < N && SHELL[i] < d) i++; return i; }, cut = [0, 0];
  function cross(q, i) { const { b, ex, ez } = q, s = ES[i], c = EC[i], vx = s * b.c - c * b.s, vz = s * b.s + c * b.c; let a = -1e9, e = 1e9; if (Math.abs(vx) < 1e-9) { if (Math.abs(ex) > b.w) return false; } else { const m = (-b.w - ex) / vx, n = (b.w - ex) / vx; a = Math.max(a, Math.min(m, n)); e = Math.min(e, Math.max(m, n)); } if (Math.abs(vz) < 1e-9) { if (Math.abs(ez) > b.d) return false; } else { const m = (-b.d - ez) / vz, n = (b.d - ez) / vz; a = Math.max(a, Math.min(m, n)); e = Math.min(e, Math.max(m, n)); } if (a > e || a <= .05) return false; cut[0] = a; cut[1] = e; return true; }
  const slice = (dx, dz) => { let a = Math.atan2(dx, dz) / STEP; return a < 0 ? a + BINS : a; };
  function skyline() {
    sky.fill(NONE); for (const q of far) { const { b } = q, dx = b.x - eye.x, dz = b.z - eye.z, d = Math.hypot(dx, dz), wide = d <= b.r + .01 ? BINS / 2 : Math.asin(Math.min(1, b.r / d)) / STEP + 1, mid = slice(dx, dz), i0 = Math.floor(mid - wide), i1 = Math.ceil(mid + wide), h = b.top - eye.y; let was = false, near = 0, back = 0;
      for (let k = i0; k <= i1; k++) { const i = (k % BINS + BINS) % BINS, hit = cross(q, i), n1 = cut[0], f1 = cut[1]; if (hit && was) { const up = h > 0 ? h / Math.max(near, n1) : h / (Math.min(back, f1) * .97), s = shell(Math.max(back, f1) + .1), at = ((i + BINS - 1) % BINS) * N + s; if (s < N && up > sky[at]) sky[at] = up; } was = hit; near = n1; back = f1; } } }
  // The hills and the far mountains: maps of heights, walked outward along a slice. Every step takes the lowest ground within reach of the coarsest mesh that is drawn there.
  const maps = new Map(); function lowest(src, r) { const key = src.id + r; let m = maps.get(key); if (m && m.stamp === src.stamp) return m.v; const { NX, NZ, h } = src, a = new Float32Array(NX * NZ), v = new Float32Array(NX * NZ); for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { let q = 1e9; for (let k = Math.max(0, i - r); k <= Math.min(NX - 1, i + r); k++) q = Math.min(q, h[j * NX + k]); a[j * NX + i] = q; } for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { let q = 1e9; for (let k = Math.max(0, j - r); k <= Math.min(NZ - 1, j + r); k++) q = Math.min(q, a[k * NX + i]); v[j * NX + i] = q; } maps.set(key, { v, stamp: src.stamp }); return v; }
  function ground(x, y, z) {
    const J = globalThis.SlimoFjord, H = globalThis.SlimoHills; let src = null;
    if (J && x < J.X0 + J.D * J.NX + 300 && x > J.X0 - 300 && Math.abs(z) < -J.Z0 + 300) { if (all9 || globalThis.SlimoFarroadUI?.stands) src = { id: 'fjord', h: J.map(), NX: J.NX, NZ: J.NZ, D: J.D, X0: J.X0, Z0: J.Z0, end: 1900, thick: [[200, 1], [650, 2], [1e9, 4]], stamp: 0, slack: .5 }; }
    else if (H?.H && (all9 || H.frame[0]) && Math.abs(x) < H.WIDE / 2 - 20 && Math.abs(z) < H.DEEP / 2 - 20 && !globalThis.SlimoRuins?.on) src = { id: 'hills', h: H.H, NX: H.NX, NZ: H.NZ, D: H.CELL, X0: -H.WIDE / 2, Z0: -H.DEEP / 2, end: 330, thick: [[1e9, 2]], stamp: 0, slack: .8 };
    if (!src) return null; const i = Math.round((x - src.X0) / src.D), j = Math.round((z - src.Z0) / src.D); if (i >= 0 && j >= 0 && i < src.NX && j < src.NZ && y < src.h[j * src.NX + i] + .4) return null; /* under the ground nothing is sure */ return src;
  }
  function fill(i) {
    filled[i] = turn; const o = i * N; if (land) { const { NX, NZ, D, X0, Z0, end, thick, slack } = land, a = (i + .5) * STEP, s = S(a), c = C(a); let k = 0, v = lowest(land, thick[0][1]), d = D * 3; while (d < end) { while (d > thick[k][0]) v = lowest(land, thick[++k][1]); const r = thick[k][1], p = Math.round((eye.x + s * d - X0) / D), q = Math.round((eye.z + c * d - Z0) / D); if (p >= 0 && q >= 0 && p < NX && q < NZ) { const h = v[q * NX + p] - slack - eye.y, up = h > 0 ? h / (d + D) : h / Math.max(1, d - D), n = shell(d + D * (r + 1)); if (n < N && up > sky[o + n]) sky[o + n] = up; } d += D * Math.max(1, r * .8); } }
    for (let n = 1; n < N; n++) if (sky[o + n - 1] > sky[o + n]) sky[o + n] = sky[o + n - 1];
  }
  // Does everything between these two corners stay below the skyline?
  function below(x0, y0, z0, x1, y1, z1) {
    if (!land && !far.length) return false; const nx = Math.max(x0 - eye.x, 0, eye.x - x1), nz = Math.max(z0 - eye.z, 0, eye.z - z1), d = Math.hypot(nx, nz); if (d < 4) return false; let s = shell(d); if (s >= N || SHELL[s] > d) s--; if (s < 0) return false;
    const h = y1 - eye.y, up = h > 0 ? h / d : h / Math.hypot(Math.max(eye.x - x0, x1 - eye.x), Math.max(eye.z - z0, z1 - eye.z)), mx = (x0 + x1) / 2 - eye.x, mz = (z0 + z1) / 2 - eye.z, mid = Math.atan2(mx, mz); let a = 0, b = 0; for (let k = 0; k < 4; k++) { const vx = (k & 1 ? x1 : x0) - eye.x, vz = (k & 2 ? z1 : z0) - eye.z; let t = Math.atan2(vx, vz) - mid; if (t > Math.PI) t -= Math.PI * 2; else if (t < -Math.PI) t += Math.PI * 2; if (t < a) a = t; if (t > b) b = t; }
    const i0 = Math.floor((mid + a) / STEP), i1 = Math.floor((mid + b) / STEP); for (let k = i0; k <= i1; k++) { const i = (k % BINS + BINS) % BINS; if (filled[i] !== turn) fill(i); if (sky[i * N + s] <= up) return false; } return true;
  }
  // Is everything between these two corners behind one house, or below the skyline? The far top corner says no most of the time, so it goes first.
  function box(x0, y0, z0, x1, y1, z1) {
    for (const q of list) { if (!behind(q, x1, y1, z1) || !behind(q, x0, y1, z0) || !behind(q, x1, y1, z0) || !behind(q, x0, y1, z1) || !behind(q, x0, y0, z0) || !behind(q, x1, y0, z1) || !behind(q, x1, y0, z0) || !behind(q, x0, y0, z1)) continue; count++; return true; }
    if (below(x0, y0, z0, x1, y1, z1)) { count++; return true; } return false;
  }
  // For looking into it: which houses stand between the eye and a point.
  const who = (x, y, z) => { const d = Math.hypot(x - eye.x, z - eye.z), i = Math.floor(slice(x - eye.x, z - eye.z)); return far.filter(q => cross(q, i) && cut[1] < d).map(q => [Math.round(q.b.x), Math.round(q.b.z), +(q.b.w * 2).toFixed(1), +(q.b.d * 2).toFixed(1), +q.b.top.toFixed(1), +cut[0].toFixed(1), +((q.b.top - eye.y) / cut[0]).toFixed(3)]).concat([['eye', +eye.x.toFixed(1), +eye.y.toFixed(1), +eye.z.toFixed(1), 'up', +((y - eye.y) / d).toFixed(3), land?.id]]); };
  const ball = (x, y, z, r) => (list.length > 0 || far.length > 0 || !!land) && box(x - r, y - r, z - r, x + r, y + r, z + r);
  return Object.freeze({ frame, more, who, get inside() { return far.length; }, box, ball, sure(v) { all9 = v; }, get eye() { return eye; }, get near() { return list.length || far.length || (land ? 1 : 0); }, get count() { return count; } });
})();
