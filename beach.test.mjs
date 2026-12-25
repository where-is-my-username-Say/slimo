// The page and the server must end the land at the same place, or a slime on the beach is thrown to and fro.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import './slimo-giant.js'; import './slimo-tall.js'; import './slimo-isles.js'; import './slimo-firm.js'; import './slimo-world.js';
const W = globalThis.SlimoWorld;
test('the page holds you with the coast of the server on every beach', () => {
  const s = readFileSync(new URL('./slimo-game.js', import.meta.url), 'utf8'), i = s.indexOf('function contain(p) {'), body = s.slice(i, s.indexOf('\n}\n', i) + 2), contain = new Function('inMeadow', 'WORLD', 'arenaSize', 'runCover', 'mode', 'state', body + ';return contain;')(() => true, W, () => ({ x: W.x, z: W.z }), () => [], 'public', {}); let wide = 0;
  for (let a = 0; a < 6.28; a += .02) for (let e = .9; e < 1.4; e += .01) { const p = { x: Math.sin(a) * W.x * e, z: Math.cos(a) * W.z * e, kx: 0, kz: 0, size: 1, air: 0 }; if (!W.isPositionWalkable(p.x, p.z, .9)) continue; if (e > 1.02) wide++; const { x, z } = p; contain(p); assert.ok(Math.hypot(p.x - x, p.z - z) < .01, `thrown at ${x | 0}, ${z | 0}`); } assert.ok(wide > 500);
});
