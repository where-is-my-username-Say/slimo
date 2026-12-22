'use strict';
// Shows the way. Finds a path on the world's own grid, so it goes round houses, walls and ponds and through the gates,
// then draws arrows on the ground ahead of you and a beam of light at the end. Loads after slimo-land.js.
globalThis.SlimoGuide = (() => {
  const W = globalThis.SlimoWorld, far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  // One grid for a piece of land: its middle, half its size, and a spot everybody can reach.
  function mapOf(CX, CZ, RX, RZ, START) {
  const STEP = 2, NX = Math.ceil(RX * 2 / STEP) + 1, NZ = Math.ceil(RZ * 2 / STEP) + 1, N = NX * NZ, BODY = .9;
  const px = i => (i % NX) * STEP - RX + CX, pz = i => Math.floor(i / NX) * STEP - RZ + CZ;
  const known = new Uint8Array(N), cost = new Float32Array(N), from = new Int32Array(N), mark = new Uint32Array(N), done = new Uint32Array(N); let run = 0;
  // 1 = open ground, 2 = blocked, 3 = road. Looked up once per spot.
  function ground(i) { if (known[i]) return known[i]; const x = px(i), z = pz(i); return known[i] = !W.isPositionWalkable(x, z, BODY) ? 2 : [W.grid.kinds.ROAD, W.grid.kinds.PLAZA].includes(W.grid.at(x, z)) ? 3 : 1; }
  // Little corners nobody can walk to are treated as blocked, so a way never starts or ends in one.
  let sealed = false;
  function seal() { sealed = true; const s = nearest(START), seen = new Uint8Array(N), list = [s]; seen[s] = 1; while (list.length) { const i = list.pop(), x = i % NX; for (const [n, ok] of [[i - 1, x > 0], [i + 1, x < NX - 1], [i - NX, i >= NX], [i + NX, i < N - NX]]) if (ok && !seen[n] && ground(n) !== 2 && clear(i, n)) { seen[n] = 1; list.push(n); } } for (let i = 0; i < N; i++) if (!seen[i]) known[i] = 2; }
  // Something thin can stand between two open spots, so the middle is looked at too. Also once per spot.
  const HX = NX * 2, half = new Uint8Array(HX * NZ * 2);
  function clear(a, b) { const x = a % NX + b % NX, z = Math.floor(a / NX) + Math.floor(b / NX), h = z * HX + x; return (half[h] ||= W.isPositionWalkable(x * STEP / 2 - RX + CX, z * STEP / 2 - RZ + CZ, BODY - .2) ? 1 : 2) === 1; }
  function nearest(p) { const cx = Math.round((p.x - CX + RX) / STEP), cz = Math.round((p.z - CZ + RZ) / STEP); let best = -1, least = Infinity; for (let r = 0; r < 7 && best < 0; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue; const x = cx + i, z = cz + j; if (x < 0 || z < 0 || x >= NX || z >= NZ) continue; const n = z * NX + x; if (ground(n) === 2) continue; const d = Math.hypot(px(n) - p.x, pz(n) - p.z); if (d < least) { least = d; best = n; } } return best; }
  const open = (a, b) => { const d = far(a, b), n = Math.ceil(d / .5); for (let k = 1; k < n; k++) if (!W.isPositionWalkable(a.x + (b.x - a.x) * k / n, a.z + (b.z - a.z) * k / n, BODY - .1)) return false; return true; };
  // A* with a small heap. Roads are a little cheaper, so the way looks like one a person would choose.
  function path(a, b) {
    if (!sealed) seal(); const s = nearest(a), g = nearest(b); if (s < 0 || g < 0) return [{ x: b.x, z: b.z }]; run++; const heap = [s], score = [0], gx = px(g), gz = pz(g), guess = i => Math.hypot(px(i) - gx, pz(i) - gz) * .8;
    const push = (i, f) => { let k = heap.length; heap.push(i); score.push(f); while (k) { const u = k - 1 >> 1; if (score[u] <= f) break; heap[k] = heap[u]; score[k] = score[u]; k = u; } heap[k] = i; score[k] = f; };
    const pop = () => { const top = heap[0], i = heap.pop(), f = score.pop(), n = heap.length; if (n) { let k = 0; for (;;) { let c = 2 * k + 1; if (c >= n) break; if (c + 1 < n && score[c + 1] < score[c]) c++; if (score[c] >= f) break; heap[k] = heap[c]; score[k] = score[c]; k = c; } heap[k] = i; score[k] = f; } return top; };
    mark[s] = run; cost[s] = 0; from[s] = -1; let found = false;
    while (heap.length) {
      const i = pop(); if (done[i] === run) continue; done[i] = run; if (i === g) { found = true; break; } const x = i % NX, z = (i - x) / NX;
      for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dz || x + dx < 0 || z + dz < 0 || x + dx >= NX || z + dz >= NZ) continue; const n = i + dx + dz * NX, kind = ground(n); if (kind === 2 || done[n] === run || dx && dz && (ground(i + dx) === 2 || ground(i + dz * NX) === 2) || !clear(i, n)) continue;
        const c = cost[i] + STEP * (dx && dz ? 1.414 : 1) * (kind === 3 ? .8 : 1); if (mark[n] === run && cost[n] <= c) continue; mark[n] = run; cost[n] = c; from[n] = i; push(n, c + guess(n));
      }
    }
    if (!found) return [{ x: b.x, z: b.z }]; const cells = []; for (let i = g; i >= 0; i = from[i]) cells.push({ x: px(i), z: pz(i) }); cells.reverse(); cells[0] = { x: a.x, z: a.z }; cells.push({ x: b.x, z: b.z });
    const out = [cells[0]]; for (let k = 0; k < cells.length - 1;) { let j = Math.min(cells.length - 1, k + 12); while (j > k + 1 && !open(cells[k], cells[j])) j--; out.push(cells[j]); k = j; } return out; // Straightened wherever nothing is in the way.
  }
    return path;
  }
  const maps = new Map(); // The old land and every island have their own; over open water the way is a straight line.
  function path(a, b) { const I = globalThis.SlimoIsles, p = I.isleAt(a.x, a.z, 4), q = I.isleAt(b.x, b.z, 4); if (p !== q || W.sea.atSea(a.x, a.z)) return [{ x: a.x, z: a.z }, { x: b.x, z: b.z }]; const id = q?.id || ''; if (!maps.has(id)) maps.set(id, q ? mapOf(q.x, q.z, q.r * 1.12, q.r * 1.12, q.landing) : mapOf(0, 0, W.x, W.z, W.spawn)); return maps.get(id)(a, b); }
  // The point `ahead` metres further along a way, seen from the closest point on it to p.
  function along(way, p, ahead) {
    let best = { d: Infinity, k: 0, u: 0 }; for (let k = 0; k < way.length - 1; k++) { const a = way[k], b = way[k + 1], x = b.x - a.x, z = b.z - a.z, l = x * x + z * z || 1, u = Math.max(0, Math.min(1, ((p.x - a.x) * x + (p.z - a.z) * z) / l)), d = Math.hypot(a.x + x * u - p.x, a.z + z * u - p.z); if (d < best.d - .01) best = { d, k, u }; }
    let left = ahead, { k, u } = best; for (; k < way.length - 1; k++, u = 0) { const a = way[k], b = way[k + 1], l = far(a, b) || .001, rest = l * (1 - u); if (left <= rest) { const t = u + left / l; return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, yaw: Math.atan2(b.x - a.x, b.z - a.z), off: best.d, end: false }; } left -= rest; } const e = way.at(-1); return { x: e.x, z: e.z, yaw: 0, off: best.d, end: true };
  }
  const length = (way, p) => { let n = 0; for (let k = 1; k < way.length; k++) n += far(way[k - 1], way[k]); return n; };

  // ------------------------------------------------------------ following it
  let to = null, way = null, planned = 0, smooth = null;
  // next() may give a new target at any time, for a goal that moves. It returns null when there is nothing to point at.
  function set(target, next) { to = target ? { near: 4, ...target, next } : null; way = null; smooth = null; planned = 0; }
  function update(p, now) {
    if (!to) return null; if (to.next && now > (to.asked || 0)) { const q = to.next(); if (!q) { set(null); return null; } if (!way || far(q, to) > 3) planned = 0; Object.assign(to, q, { asked: now + 900 }); }
    const d = far(p, to); if (d < to.near) { if (!to.next) { set(null); return null; } return { ...to, d, yaw: Math.atan2(to.x - p.x, to.z - p.z), here: true }; }
    if (!way || now > planned && (along(way, p, 0).off > 5 || far(way.at(-1), to) > 2.5)) { way = path(p, to); planned = now + 700; }
    const q = along(way, p, 5); return { ...to, d, yaw: Math.atan2(q.x - p.x, q.z - p.z), here: false };
  }
  // Arrows that run ahead of you along the way, and the light at the end. tools are the instanced banks of slimo-land-view.js.
  function draw(tools, time, p, still) {
    if (!to) return; const { at, floor, cube, rod, aura, rings } = tools, d = far(p, to), c = to.color ?? 0xffd45c;
    if (way && d > to.near) { const roll = still ? 0 : time * 1.6 % 1; for (let i = 0; i < 7; i++) { const a = 2.6 + (i + roll) * 2.4, q = along(way, p, a); if (q.end) break; const s = Math.min(1, (a - 2.2) / 1.5, (19 - a) / 4); if (s <= 0) continue; 
      // Almost flat on the ground: each half starts beside the tip and runs back, so the point always shows the way to walk.
      const cx = Math.cos(q.yaw), sz = Math.sin(q.yaw), y = .16 + i * .004, lean = 1.45; for (const e of [-1, 1]) { const x = q.x + cx * e * .3 * s, z = q.z - sz * e * .3 * s; at(x, y, z, .24 * s, .98 * s, .05, q.yaw, lean, e * .74); rod.put(0xd2f86a); at(x, y - .05, z, .42 * s, 1.16 * s, .05, q.yaw, lean, e * .74); cube.put(0x24401c); } } }
    if (d < 75 && d > 1.5) { const r = to.r || 1.3; at(to.x, 6, to.z, .22, 12, .22); aura.put(0x8a6a20); at(to.x, .08, to.z, r + (still ? 0 : Math.sin(time * 3) * .1), 1, r + (still ? 0 : Math.sin(time * 3) * .1), time); rings.put(c); at(to.x, .06, to.z, r * .8, 1, r * .8); floor.put(c); }
  }
  return { path, along, length, set, update, draw, get target() { return to; }, get way() { return way; } };
})();
