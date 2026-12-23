import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import './slimo-wilds-sets.js'; import './slimo-isle-sets.js'; import './slimo-recipes.js'; import './slimo-gear.js';
const G = globalThis.SlimoGear, R = globalThis.SlimoRecipes, item = (b, r = 3, o = {}) => ({ b, r: Math.max(r, G.bases[b].least), l: 20, u: 0, a: [], ...o });

test('every recipe is made of two real things of its own kind, and no pair is used twice', () => {
  const seen = new Set(); for (const q of R.list) { for (const p of [q.a, q.b]) { assert.ok(G.bases[p], q.id + ' ' + p); assert.equal(G.bases[p].slot, q.slot, q.id); assert.ok(!G.bases[p].made); } const k = [q.a, q.b].sort().join(); assert.ok(!seen.has(k)); seen.add(k); assert.ok(q.name && q.hint.length > 20 && q.text); assert.ok(!q.hint.includes(q.name)); }
});
test('merging gives the new thing, better than both, and keeps the best of the two', () => {
  for (const q of R.list) { const a = item(q.a, 3, { u: 2, a: ['keen'] }), b = item(q.b, 4, { l: 44 }), m = G.merge(a, b); assert.equal(m.b, q.id); assert.equal(m.r, Math.max(a.r, b.r)); assert.equal(m.l, Math.max(44, G.bases[q.id].minLevel)); assert.equal(m.u, 2); assert.equal(m.a[0], 'keen'); assert.equal(new Set(m.a).size, m.a.length); assert.deepEqual(G.merge(b, a).b, m.b); for (const p of [a, b]) assert.ok(G.score(m) > G.score({ ...p, l: m.l, r: m.r, u: m.u, a: m.a }), q.id + ' against ' + p.b); assert.deepEqual(G.clean(m), m); }
});
test('what does not belong together stays as it is', () => { assert.equal(G.merge(item('pan'), item('katana')), null); assert.equal(G.merge(item('pan', 1), item('baguette', 1)), null); const x = item('pan'); assert.equal(G.merge(x, x), null); assert.equal(G.merge(null, x), null); });
test('a merged sword has both effects and counts for both sets', () => { const t = G.total({ weapon: item('steamfang') }); assert.ok(t.fxs.includes('frost') && t.fxs.includes('burn')); const w = G.worn({ weapon: item('buzzcutlass') }); assert.equal(w.pirate, 1); assert.equal(w.bee, 1); });
test('merged things never drop from monsters', () => { let n = 0; const rnd = () => (n = (n * 16807 + 11) % 2147483647) / 2147483647; for (let i = 0; i < 4000; i++) assert.ok(!G.bases[G.roll(rnd, 1 + i % 12, 60, 'boss').b].made); });
test('every recipe has a shape', () => { const s = ['slimo-recipe-armory.js', 'slimo-wilds-armory.js', 'slimo-salt-honey-armory.js', 'slimo-canyon-bamboo-armory.js', 'slimo-thunder-temple-armory.js'].map(f => readFileSync(new URL(f, import.meta.url), 'utf8')).join(''); for (const q of R.list) assert.ok(s.includes('    ' + q.id + '(g, r) {'), q.id); });
test('the book keeps only real finds, once', () => assert.deepEqual(R.clean(['eclipse', 'eclipse', 'nope', 4]), ['eclipse']));
