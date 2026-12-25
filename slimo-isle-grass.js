'use strict';
// Where grass grows on the islands, how high and in which colour. slimo-ground.js draws it with the same blades as on the main
// island: it asks for a window of ground round you, and the window moves along when you walk. Loads before slimo-graphics.js.
globalThis.SlimoIsleGrass = (() => {
  const SIZE = 168, STEP = 2, N = SIZE / STEP, HALF = SIZE / 2, MOVE = 24, TILE = 4, I = () => globalThis.SlimoIsles, H = () => globalThis.SlimoHills;
  // thick: how much of the ground is covered. tall: 1 is a meadow. dry: share of straw. a, b: two colours that change over the land. gaps: how large the bare patches are.
  const LANDS = {
    sky: { below: 36.6, thick: 1, tall: .85, dry: .05, a: [98, 146, 72], b: [138, 172, 86], gaps: .30 }, honey: { thick: 1, tall: 1, dry: .10, a: [112, 146, 58], b: [150, 172, 66], gaps: .28 },
    bamboo: { thick: .9, tall: .75, dry: .08, a: [80, 124, 58], b: [112, 146, 70], gaps: .36 }, temple: { thick: .85, tall: 1.05, dry: .04, a: [56, 104, 52], b: [82, 128, 58], gaps: .40 },
    breaker: { thick: .62, tall: .95, dry: .55, a: [122, 150, 78], b: [150, 166, 92], gaps: .50 }, hanging: { thick: .85, tall: 1.15, dry: .10, a: [66, 118, 58], b: [92, 142, 66], gaps: .40 }, windbone: { thick: .50, tall: .90, dry: .85, a: [156, 156, 112], b: [132, 134, 104], gaps: .58 },
    thunder: { thick: .95, tall: 1.55, dry: .95, a: [176, 152, 92], b: [198, 172, 100], gaps: .34 }, spice: { thick: .60, tall: .85, dry: .75, a: [150, 134, 82], b: [122, 130, 70], gaps: .50 },
    wreck: { thick: .55, tall: 1.15, dry: .55, a: [138, 140, 86], b: [164, 158, 104], gaps: .54 }, canyon: { thick: .38, tall: .85, dry: 1, a: [190, 140, 92], b: [204, 158, 100], gaps: .60 },
    carnival: { thick: .80, tall: .95, dry: .30, a: [76, 88, 68], b: [98, 104, 74], gaps: .40 }, dark: { thick: .75, tall: 1.05, dry: .45, a: [70, 76, 78], b: [92, 88, 100], gaps: .42 }
  };
  const smooth = (a, b, v) => { v = Math.min(1, Math.max(0, (v - a) / (b - a))); return v * v * (3 - 2 * v); }, hash = (x, y) => { const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return v - Math.floor(v); };
  const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), m = (a, b, t) => a + (b - a) * t; return m(m(hash(i, j), hash(i + 1, j), u), m(hash(i, j + 1), hash(i + 1, j + 1), u), v); };
  // What stands or lies on an island and must stay free of grass. Found once for each island.
  const bare = new Map(), BARE = /floor|pool|pond|steps|stair|court|rails|bridge|digsite|crater|bath|pan|square|quay|plaza|slab|mudbath|pave|terrace|merry|gearworks|well|field/;
  function clearing(q) { if (bare.has(q.id)) return bare.get(q.id); const l = [[q.arena.x, q.arena.z, q.arena.r + 3]]; if (q.base) l.push([q.base.x, q.base.z, (q.base.r || Math.max(q.base.w || 0, q.base.d || 0) * .6 || 8) + 1]); for (const o of q.things) if (BARE.test(o.kind)) l.push([o.x, o.z, Math.max(o.r || 0, 2.2) + .8]); bare.set(q.id, l); return l; }
  const none = [0, 0, 0, 1, 100, 120, 70];
  function grass(x, z, W, near) {
    const GI = globalThis.SlimoGiant, isles = I(); let q = isles.isleAt(x, z, 0); if (!q) return none; if (q.giant === true && GI) q = isles.all.find(o => o.id === GI.lands[GI.own(x, z).i]?.id) || q; const L = LANDS[q.id]; if (!L) return none;
    const y = H().at(x, z); if (y < isles.SEA + 1.7 || y > (L.below || 99)) return none; if (!W.isPositionWalkable(x, z, .35)) return none;
    const e = 1.4, steep = Math.hypot(H().at(x + e, z) - H().at(x - e, z), H().at(x, z + e) - H().at(x, z - e)) / (2 * e); if (steep > .85) return none;
    let k = smooth(1.7, 3.0, y - isles.SEA) * smooth(.85, .5, steep); if (q.giant && GI) k *= smooth(3.4, 5.2, (q.giant === 2 ? globalThis.SlimoTall : GI).roadAt(x, z)); for (const [a, b, r] of near(q)) { const d = Math.hypot(a - x, b - z); if (d < r + 1.5) { k *= smooth(r - .5, r + 1.5, d); if (!k) return none; } }
    const wide = noise(x * .055 + 7, z * .055), fine = noise(x * .21, z * .21 + 5), have = smooth(L.gaps - .16, L.gaps + .10, wide * .68 + fine * .32), t = noise(x * .035 + 31, z * .035);
    return [L.thick * k * have, smooth(.2, .8, fine), L.dry, L.tall, L.a[0] + (L.b[0] - L.a[0]) * t, L.a[1] + (L.b[1] - L.a[1]) * t, L.a[2] + (L.b[2] - L.a[2]) * t];
  }
  function create(T, W) {
    const tex = d => { const t = new T.DataTexture(d, N, N, T.RGBAFormat); t.minFilter = t.magFilter = T.LinearFilter; t.needsUpdate = true; return t; }, sheet = () => { const mask = new Uint8Array(N * N * 4), paint = new Uint8Array(N * N * 4).fill(128); return { mask, paint, maskMap: tex(mask), paintMap: tex(paint), x: 1e9, z: 1e9, tw: SIZE / TILE, th: SIZE / TILE, grows: new Uint8Array((SIZE / TILE) ** 2), any: false }; };
    let now = sheet(), next = sheet(), row = -1, close;
    // The window for a point, or null where no island is near. A new one is made a few rows a frame while the old one is still in use.
    function at(x, z, hurry) {
      if (!I()?.isleAt(x, z, 60)) { row = -1; return null; }
      if (row < 0 && Math.max(Math.abs(x - now.x), Math.abs(z - now.z)) > MOVE) { next.x = Math.round(x / TILE) * TILE; next.z = Math.round(z / TILE) * TILE; next.grows.fill(0); next.any = false; row = 0; const box = new Map(); close = q => { let l = box.get(q.id); if (!l) box.set(q.id, l = clearing(q).filter(([a, b, r]) => Math.abs(a - next.x) < HALF + r && Math.abs(b - next.z) < HALF + r)); return l; }; }
      if (row >= 0) {
        const jump = Math.max(Math.abs(x - now.x), Math.abs(z - now.z)) > HALF, to = jump || hurry ? N : Math.min(N, row + 2);
        for (; row < to; row++) for (let i = 0; i < N; i++) { const px = next.x - HALF + (i + .5) * STEP, pz = next.z - HALF + (row + .5) * STEP, g = grass(px, pz, W, close), k = (row * N + i) * 4, u = ((N - 1 - row) * N + i) * 4; next.mask[k] = g[0] * 255; next.mask[k + 1] = g[1] * 255; next.mask[k + 2] = g[2] * 255; next.mask[k + 3] = 255 / Math.max(1, g[3]) * 1; if (g[3] < 1) next.mask[k + 1] *= g[3]; next.paint[u] = g[4]; next.paint[u + 1] = g[5]; next.paint[u + 2] = g[6]; next.paint[u + 3] = 255; if (g[0] > .03) { next.grows[(row * STEP / TILE | 0) * next.tw + (i * STEP / TILE | 0)] = 1; next.any = true; } }
        if (row >= N) { next.maskMap.needsUpdate = next.paintMap.needsUpdate = true; [now, next] = [next, now]; row = -1; }
      }
      return now.any && now.x < 1e8 ? now : null;
    }
    return { at, SIZE };
  }
  return { create, grass, LANDS };
})();
