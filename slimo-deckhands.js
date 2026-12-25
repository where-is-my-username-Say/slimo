'use strict';
// The people on every ship: yours, the trade ships, the fishing boats and the one that lies at the big pier. It looks at the planks and at
// everything that stands on them once for each kind of ship, and finds places where somebody really has room. They stand on the boards
// and lean with the ship, whatever the sea does under it. Pictures only. Loads before slimo-sealife-ui.js and slimo-fleet-ui.js.
globalThis.SlimoDeckhands = (() => {
  const S = Math.sin, C = Math.cos, PI = Math.PI, TAU = PI * 2, CELL = .2, ROOM = .58, clamp = (v, a, b) => v < a ? a : v > b ? b : v, wrap = a => Math.atan2(S(a), C(a)), ease = t => t * t * (3 - 2 * t);
  // ------------------------------------------------------------ where there is room. Everything in the metres of the ship.
  const maps = new WeakMap(); function map(book) {
    let m = maps.get(book); if (m) return m; const Q = book.Q, L = Q.L, W = Math.ceil(Q.B * 2 / CELL) + 4, N = Math.ceil(L * 2.2 / CELL) + 4, x0 = -W * CELL / 2, z0 = -N * CELL / 2, top = new Float32Array(W * N).fill(-99), bad = new Uint8Array(W * N), P = book.geo.attributes.position.array, idx = book.geo.index?.array, n = idx ? idx.length : P.length / 3, floor = book.decks.floor, put = (x, y, z) => { const i = Math.floor((x - x0) / CELL), j = Math.floor((z - z0) / CELL); if (i < 0 || j < 0 || i >= W || j >= N) return; const d = y - floor(clamp(z / L, -.99, .97)), k = j * W + i; if (d > .16 && d < 1.7) bad[k] = 1; else if (d > -.35 && d <= .16 && y > top[k]) top[k] = y; };
    let low = 99, high = -99; for (let t = -.98; t < .97; t += .02) { const f = floor(t); low = Math.min(low, f); high = Math.max(high, f); }
    for (let q = 0; q + 2 < n; q += 3) { const a = (idx ? idx[q] : q) * 3, b = (idx ? idx[q + 1] : q + 1) * 3, c = (idx ? idx[q + 2] : q + 2) * 3, y1 = Math.max(P[a + 1], P[b + 1], P[c + 1]), y0 = Math.min(P[a + 1], P[b + 1], P[c + 1]); if (y1 < low - .4 || y0 > high + 1.8) continue; const u = Math.hypot(P[b] - P[a], P[b + 1] - P[a + 1], P[b + 2] - P[a + 2]), v = Math.hypot(P[c] - P[a], P[c + 1] - P[a + 1], P[c + 2] - P[a + 2]), s = Math.max(1, Math.min(240, Math.ceil(Math.max(u, v) / (CELL * .7)))); for (let i = 0; i <= s; i++) for (let j = 0; j <= s - i; j++) { const f = i / s, g = j / s, h = 1 - f - g; put(P[a] * h + P[b] * f + P[c] * g, P[a + 1] * h + P[b + 1] * f + P[c + 1] * g, P[a + 2] * h + P[b + 2] * f + P[c + 2] * g); } }
    const side = bad.slice(), round = (x, z, r, bad) => { for (let j = Math.floor((z - r - z0) / CELL); j <= (z + r - z0) / CELL; j++) for (let i = Math.floor((x - r - x0) / CELL); i <= (x + r - x0) / CELL; i++) if (i >= 0 && j >= 0 && i < W && j < N && Math.hypot(x0 + (i + .5) * CELL - x, z0 + (j + .5) * CELL - z) < r) bad[j * W + i] = 1; };
    for (const g of book.guns || []) { round(g.x * .86, g.z, .62, bad); round(g.x * .92, g.z, .40, side); } for (const s of book.slots || []) if (!Q.open) { round(s[0], s[2], .5, bad); round(s[0], s[2], .30, side); } if (book.wheelAt) for (const l of [bad, side]) { round(0, book.wheelAt.z, .6, l); round(0, book.wheelAt.z - .8, .8, l); } // Cannons, places for cargo, and whoever steers.
    const at = (x, z) => { const i = Math.floor((x - x0) / CELL), j = Math.floor((z - z0) / CELL); return i < 0 || j < 0 || i >= W || j >= N ? -1 : j * W + i; }, high0 = (x, z) => { const k = at(x, z); return k < 0 ? -99 : top[k]; };
    // Room for a slime: planks all round it, of one height, and nothing on them.
    const free = (x, z, r = ROOM, no = bad) => { const y = high0(x, z); if (y < -90) return false; const n = Math.ceil(r / CELL), q = r / n; for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) { const a = i * q, b = j * q; if (a * a + b * b > r * r + .02) continue; const k = at(x + a, z + b); if (k < 0 || no[k] || Math.abs(top[k] - y) > .14) return false; } return true; };
    m = { free, edge: (x, z) => free(x, z, .42, side), y: (x, z) => { const y = high0(x, z); return y < -90 ? floor(clamp(z / L, -.98, .96)) : y; }, L, B: Q.B, sets: new Map(), rails: new Map(), book }; maps.set(book, m); return m;
  }
  const line = (m, a, b) => { const d = Math.hypot(b.x - a.x, b.z - a.z), n = Math.ceil(d / .3); for (let i = 1; i < n; i++) if (!m.free(a.x + (b.x - a.x) * i / n, a.z + (b.z - a.z) * i / n)) return false; return true; };
  const gap = (p, a, b) => { const dx = b.x - a.x, dz = b.z - a.z, l = dx * dx + dz * dz, t = l ? clamp(((p.x - a.x) * dx + (p.z - a.z) * dz) / l, 0, 1) : 0; return Math.hypot(p.x - a.x - dx * t, p.z - a.z - dz * t); }, apart = (a, b, c, d) => Math.min(gap(a, c, d), gap(b, c, d), gap(c, a, b), gap(d, a, b));
  // n places, as far from each other as the ship allows. Most have a second one near by, and a clear way to it.
  function posts(book, n) {
    const m = map(book); let l = m.sets.get(n); if (l) return l; l = []; const all = [], step = m.L > 25 ? .9 : m.L > 12 ? .6 : .25; for (let z = -m.L * .94; z < m.L * .84; z += step) for (let x = -m.B; x <= m.B; x += step) if (m.free(x, z)) all.push({ x: +x.toFixed(2), z: +z.toFixed(2) });
    while (l.length < n && all.length) { let best = null, most = -1; for (const p of all) { let d = l.length ? 99 : 9 - Math.hypot(p.x * .4, p.z - m.L * .1) * .3; for (const o of l) d = Math.min(d, gap(p, o.a, o.b)); if (d > most) { most = d; best = p; } } if (!best || l.length && most < 1.15) break;
      let to = best, way = 0; for (const p of all) { const d = Math.hypot(p.x - best.x, p.z - best.z); if (d < 1.4 || d > 4.2 || d < way || l.some(o => apart(best, p, o.a, o.b) < 1.25) || Math.abs(m.y(p.x, p.z) - m.y(best.x, best.z)) > .12 || !line(m, best, p)) continue; way = d; to = p; } l.push({ a: best, b: l.length % 3 === 2 ? best : to }); }
    m.sets.set(n, l); return l;
  }
  // Places at the rail, both sides in turn, for the rods. e: which side.
  function rail(book, n) {
    const m = map(book); let l = m.rails.get(n); if (l) return l; l = []; const rows = Math.ceil(n / 2);
    for (let i = 0; i < n; i++) { const e = i % 2 ? 1 : -1, row = Math.floor(i / 2), t0 = rows < 2 ? -.05 + e * .1 : -.52 + row / (rows - 1) * 1.02 + (e > 0 ? .04 : 0); let best = null, least = 1e9; for (let dz = -4; dz <= 4; dz += .2) for (let inn = .30; inn < 2.4; inn += .15) { const z = t0 * m.L + dz, t = z / m.L; if (t < -.94 || t > .84) continue; const x = e * (book.decks.wide(t) - inn), c = Math.abs(dz) * .22 + inn; if (c >= least || l.some(o => Math.hypot(o.x - x, o.z - z) < 1.25) || !m.edge(x, z)) continue; least = c; best = { x, z, y: m.y(x, z), e, t }; } if (!best) { const x = e * (book.decks.wide(t0) - .45), z = t0 * m.L; best = { x, z, y: m.y(x, z), e, t: t0 }; } l.push(best); }
    m.rails.set(n, l); return l;
  }
  // Where the i-th of them is right now: stands, looks about, walks over, stands there, walks back. yaw is measured from the bow.
  function where(book, i, n, time, calm = 1) {
    const l = posts(book, n), p = l[i]; if (!p) return null; const m = maps.get(book), d = Math.hypot(p.b.x - p.a.x, p.b.z - p.a.z), rest = a => { const out = Math.abs(a.x) > 1 ? Math.sign(a.x) * PI / 2 : (i % 2 ? 1 : -1) * .8; return out + (i * 1.7 % 1 - .5) * 1.1; }, ya = rest(p.a), yb = rest(p.b) + .5; if (d < .5 || !calm) { return { x: p.a.x, z: p.a.z, y: m.y(p.a.x, p.a.z), yaw: ya + S(time * .23 + i * 2) * .35, go: 0, step: 0 }; }
    const long = d / .95, wait = 5 + i * 2.3 % 4, turn = .7, all = 2 * (long + wait), u = (time + i * 7.3) % all, back = u > all / 2, v = back ? u - all / 2 : u, from = back ? p.b : p.a, to = back ? p.a : p.b, y0 = back ? yb : ya, y1 = back ? ya : yb, w = Math.atan2(to.x - from.x, to.z - from.z), mix = (a, b, k) => a + wrap(b - a) * ease(clamp(k, 0, 1)); // v: first the way over, then the rest there
    if (v < wait - turn) { const k = S(time * .31 + i * 2) * .3; return { x: from.x, z: from.z, y: m.y(from.x, from.z), yaw: v < turn ? mix(Math.atan2(from.x - to.x, from.z - to.z), y0, v / turn) : y0 + k * ease(clamp((v - turn) / 1, 0, 1)) * ease(clamp((wait - turn - v) / 1, 0, 1)), go: 0, step: 0 }; }
    if (v < wait) return { x: from.x, z: from.z, y: m.y(from.x, from.z), yaw: mix(y0, w, (v - wait + turn) / turn), go: 0, step: 0 };
    const k = clamp((v - wait) / long, 0, 1), A = .14, s = k < A ? k * k / (2 * A * (1 - A)) : k > 1 - A ? 1 - (1 - k) ** 2 / (2 * A * (1 - A)) : (k - A / 2) / (1 - A) /* sets off softly, stops softly */, g = clamp(Math.min(k, 1 - k) / A, 0, 1), x = from.x + (to.x - from.x) * s, z = from.z + (to.z - from.z) * s; return { x, z, y: m.y(x, z), yaw: w, go: g, step: s * d };
  }
  // ------------------------------------------------------------ and how they are drawn
  let E = null, Q1, Q2, UP; function lean(ship) { const T = globalThis.THREE; if (!E) { E = new T.Euler(); Q1 = new T.Quaternion(); Q2 = new T.Quaternion(); UP = new T.Vector3(0, 1, 0); } return Q1.setFromEuler(E.set(ship.g.rotation.x, ship.yaw, ship.g.rotation.z, 'YXZ')).multiply(Q2.setFromAxisAngle(UP, -ship.yaw)); }
  // p: x, y, z on the ship. yaw: in the world. The height is that of the planks, not of the waves below.
  function put(tools, kind, ship, p, yaw, o) { const a = globalThis.SlimoSea.ships.out(ship, p.x, p.y, p.z); SlimoCity.person(tools, kind, { ...o, x: a[0], y: a[1] - SlimoHills.frame[2] - .02, z: a[2], yaw, deck: lean(ship) }); return a; }
  return { map, posts, rail, where, put };
})();
