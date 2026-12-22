'use strict';
// How the ground of each new island rises and falls. Every function fills one square of heights; below the sea means under water.
// Called once by slimo-hills.js. Mountains stand exactly where slimo-isles.js blocks the way, so nobody walks through rock.
globalThis.SlimoIsleShape = (() => {
  // The part all islands share: the shore, the level places and how steep a walk may be.
  function finish(q, S, CELL, x0, z0, t, h, { flats = [], beach = 16, cliffs = () => 0 }) {
    const { smooth, mix, SEA, noise } = t, I = globalThis.SlimoIsles, H = new Float32Array(S * S), rock = new Float32Array(S * S), X = i => x0 + i * CELL, Z = j => z0 + j * CELL;
    for (let j = 0, k = 0; j < S; j++) for (let i = 0; i < S; i++, k++) H[k] = Math.max(.15, h(X(i), Z(j)));
    for (const p of flats) { let to = p.to; if (to === undefined) { const i = Math.round((p.x - x0) / CELL), j = Math.round((p.z - z0) / CELL); to = H[j * S + i] + (p.up || 0); } p.to = to; }
    const level = () => { for (const p of flats) { const n = Math.ceil((p.r + p.fade) / CELL), ci = Math.round((p.x - x0) / CELL), cj = Math.round((p.z - z0) / CELL); for (let j = Math.max(0, cj - n); j <= Math.min(S - 1, cj + n); j++) for (let i = Math.max(0, ci - n); i <= Math.min(S - 1, ci + n); i++) { const d = Math.hypot(X(i) - p.x, Z(j) - p.z), k = 1 - smooth(p.r, p.r + p.fade, d), dip = p.dip ? -p.dip * (1 - smooth(0, p.r, d)) : 0; H[j * S + i] = mix(H[j * S + i], p.to + dip, k); } } };
    level();
    // Nothing you walk on is too steep. Rock may be.
    const steep = new Float32Array(S * S); for (let j = 0, k = 0; j < S; j++) for (let i = 0; i < S; i++, k++) steep[k] = CELL * .6;
    const ease = () => { const D = Math.SQRT2; for (const [a, b, s] of [[0, S * S, 1], [S * S - 1, -1, -1]]) for (let k = a; k !== b; k += s) { const i = k % S, j = k / S | 0; for (const [x, y, l] of [[-s, 0, 1], [0, -s, 1], [-s, -s, D], [s, -s, D]]) { const u = i + x, v = j + y; if (u < 0 || v < 0 || u >= S || v >= S) continue; const top = H[v * S + u] + steep[k] * l; if (H[k] > top) H[k] = top; } } };
    for (let n = 0; n < 3; n++) { ease(); level(); } ease();
    // Rock grows out of the finished ground, inside its circle.
    for (const [mx, mz, r, high] of q.mounts || []) { const n = Math.ceil(r * 1.25 / CELL), ci = Math.round((mx - x0) / CELL), cj = Math.round((mz - z0) / CELL); for (let j = Math.max(0, cj - n); j <= Math.min(S - 1, cj + n); j++) for (let i = Math.max(0, ci - n); i <= Math.min(S - 1, ci + n); i++) { const x = X(i), z = Z(j), d = Math.hypot(x - mx, z - mz) / r + (noise(x, z, 13, 31) - .5) * .34; if (d > 1.04) continue; const up = 1 - Math.max(0, d), step = up * 5, f = step - Math.floor(step), y = (Math.floor(step) + smooth(.42, .72, f)) / 5 * high * (.82 + .3 * noise(x, z, 9, 32)); const k = j * S + i; H[k] = Math.max(H[k], H[k] + y - .2); rock[k] = Math.max(rock[k], smooth(.0, .16, up)); } }
    // The shore: a beach that slides under the water, or a cliff.
    for (let j = 0, k = 0; j < S; j++) for (let i = 0; i < S; i++, k++) { const x = X(i), z = Z(j), d = I.depth(q, x, z), c = cliffs(x, z), w = mix(beach, 5, c), low = d < 0 ? SEA - 6.7 * smooth(0, mix(34, 9, c), -d) - .12 : mix(SEA + .05, H[k], smooth(mix(1, -2, c), w, d)); H[k] = low; if (c > .4 && d > -7 && d < 7) rock[k] = Math.max(rock[k], c); }
    H.rock = rock; return H;
  }
  const shapes = {
    // Long dunes with a sharp back that all lie across the wind, red table mountains in the west, a bowl for the boss.
    desert(q, S, CELL, x0, z0, t) {
      const { noise, smooth } = t, dune = (x, z) => { const a = .55, u = x * Math.cos(a) + z * Math.sin(a) + noise(x, z, 70, 41) * 46, v = -x * Math.sin(a) + z * Math.cos(a), len = 34, f = ((u / len) % 1 + 1) % 1, back = f < .72 ? smooth(0, .72, f) : 1 - smooth(.72, 1, f); return back * (2.2 + 5.6 * noise(v * .7, u * .25, 40, 42)); };
      const h = (x, z) => { const track = q.areas.find(a => (a[0] || a.look) === 'race'); return 1.2 + dune(x, z) + 3.4 * noise(x, z, 90, 43) + .5 * noise(x, z, 9, 44); };
      const area = id => { const a = q.areas.find(o => (o.look || o[0]) === id); return Array.isArray(a) ? { x: a[2], z: a[3], r: a[4] } : a; }, p = id => ({ x: area(id).x, z: area(id).z });
      const flats = [{ ...q.landing, r: 12, fade: 16, to: .5 }, { x: q.arena.x, z: q.arena.z, r: q.arena.r + 5, fade: 14, to: 2.2, dip: 0 }, { x: q.base.x, z: q.base.z, r: q.base.r + 6, fade: 18, to: 5.2 }, { ...p('oasis'), r: 11, fade: 12, to: .7 }, { ...p('bones'), r: 9, fade: 12 }, { ...p('pillars'), r: 10, fade: 12, up: 2 }, { ...p('jars'), r: 10, fade: 10 }, ...q.chiefs.map(c => ({ x: c.x, z: c.z, r: 9, fade: 10 })), ...q.quick.map(([x, z, r]) => ({ x, z, r: r + 1.5, fade: 7, dip: 1.5 }))];
      return finish(q, S, CELL, x0, z0, t, h, { flats, beach: 20, cliffs: (x, z) => smooth(-735, -765, x) * smooth(-120, -90, z) });
    }
  };
  return Object.freeze(shapes);
})();
