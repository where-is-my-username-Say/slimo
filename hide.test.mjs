import test from 'node:test';
import assert from 'node:assert/strict';
import './slimo-isles.js'; import './slimo-firm.js'; import './slimo-world.js'; import './slimo-hide.js';
const H = globalThis.SlimoHide, W = globalThis.SlimoWorld;
test('a thing right behind a house is hidden, and what looks out past it is not', () => {
  const h = W.houses.find(h => h.n === 8), a = h.world(0, h.d / 2 + 6), b = h.world(0, -h.d / 2 - 3); assert.ok(H.frame(a.x, 3, a.z) > 0);
  assert.equal(H.ball(b.x, 1.5, b.z, 1), true); assert.equal(H.ball(b.x, h.top + 60, b.z, 1), false); assert.equal(H.box(b.x - 40, 0, b.z - 40, b.x + 40, 4, b.z + 40), false); const front = h.world(0, h.d / 2 + 2); assert.equal(H.ball(front.x, 1.5, front.z, 1), false);
});
test('nothing that can be seen is ever called hidden: lines from the eye to every hidden ball all meet a house', () => {
  let n = 0, seed = 7; const roll = () => (seed = seed * 16807 % 2147483647) / 2147483647, solid = (x, y, z) => W.houses.some(h => [[h.x, h.z, h.w, h.d, h.yaw, h.top], ...(h.wing ? [[h.wing.x, h.wing.z, h.wing.w, h.wing.d, 0, h.wing.top]] : [])].some(([X, Z, w, d, yaw, top]) => { const dx = x - X, dz = z - Z, c = Math.cos(yaw), s = Math.sin(yaw); return y < top && Math.abs(dx * c - dz * s) < w / 2 && Math.abs(dx * s + dz * c) < d / 2; }));
  for (let i = 0; i < 1500; i++) { const e = W.nearestWalkable((roll() - .5) * 130, (roll() - .5) * 130, .5), y = 1 + roll() * 6; H.frame(e.x, y, e.z); for (let j = 0; j < 6; j++) { const x = (roll() - .5) * 140, z = (roll() - .5) * 140, r = .5 + roll() * 3; if (!H.ball(x, 1.5, z, r)) continue; n++; for (let k = 0; k < 4; k++) { const px = x + (roll() - .5) * 2 * r, py = 1.5 + (roll() - .5) * 2 * r, pz = z + (roll() - .5) * 2 * r; let hit = false; for (let q = 0; q <= 400 && !hit; q++) { const f = q / 400; hit = solid(e.x + (px - e.x) * f, y + (py - y) * f, e.z + (pz - e.z) * f); } assert.ok(hit); } } }
  assert.ok(n > 300, 'hidden balls: ' + n);
});
test('far from any city it costs nothing', () => { assert.equal(H.frame(500, 3, 0), 0); assert.equal(H.ball(520, 1, 0, 1), false); });
