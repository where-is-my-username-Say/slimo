import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import './slimo-isles.js'; import './slimo-firm.js'; import './slimo-world.js'; import './slimo-townlife.js';
const L = globalThis.SlimoTownLife, W = globalThis.SlimoWorld, seeded = (s = 9) => () => (s = s * 16807 % 2147483647) / 2147483647;
function town(count, seconds, env = {}, each) { const roll = seeded(), list = Array.from({ length: count }, (_, i) => L.settle({ i, side: (i % 7 - 3) * .2, speed: 1 + i % 10 * .08 }, roll)); for (const s of list) s.busy = () => list.filter(q => q.goal.market).length; const e = { night: false, rain: false, roll, ...env }; for (let n = 0; n < seconds * 20; n++) { L.meet(list, e, .05); for (const s of list) L.step(s, .05, e, !!s.talk); each?.(list, n / 20); } return list; }
test('there is plenty to do, all over the city, and never inside the fight ring', () => {
  const kinds = {}; for (const p of L.places) { kinds[p.kind] = (kinds[p.kind] || 0) + 1; for (const q of p.slots) { assert.ok(Math.hypot(q.x, q.z) > L.RING - 1.1, p.kind); assert.ok(W.isPositionWalkable(q.x, q.z, .4), p.kind); } } assert.equal(kinds.home, 30); assert.ok(kinds.shop >= 6 && kinds.garden >= 4 && kinds.bench >= 3 && kinds.look >= 10, JSON.stringify(kinds));
});
test('every place can be reached on foot from every house', () => { for (const p of L.places) { const m = L.mapTo(p); for (const h of L.homes) assert.notEqual(L.ahead(m, h.x, h.z).left, 65535, p.kind + ' ' + p.id + ' from ' + h.house); } });
test('ten minutes in the city: everybody does several things, goes home and comes out again, and nobody walks through walls', () => {
  const did = new Map(), home = new Set(), shopped = new Set(); let inRing = 0, seen = 0, bad = 0, talks = 0, most = 0; const list = town(46, 600, {}, (all, t) => { let market = 0; for (const s of all) { if (s.show > .9) { seen++; const d = Math.hypot(s.px, s.pz); if (d < 10) inRing++; if (d < 20) market++; if (!W.isPositionWalkable(s.px, s.pz, .3)) bad++; } if (s.state === 'busy') { if (!did.has(s)) did.set(s, new Set()); did.get(s).add(s.doing); } if (s.state === 'inside') home.add(s); if (s.carry) shopped.add(s); if (s.talk) talks++; } most = Math.max(most, market); });
  assert.ok(home.size > 40, 'went in: ' + home.size); assert.ok(shopped.size > 12, 'shopped: ' + shopped.size); assert.ok([...did.values()].filter(q => q.size >= 2).length > 30); assert.ok(inRing / seen < .01, 'in the ring ' + inRing / seen); assert.ok(bad / seen < .01, 'in walls ' + bad / seen); assert.ok(talks > 50); assert.ok(most <= 16, 'near the middle at once: ' + most);
  const parts = new Set(list.map(s => (s.px > 0 ? 'e' : 'w') + (s.pz > 20 ? 's' : s.pz < -20 ? 'n' : 'm'))); assert.ok(parts.size >= 5, 'all over the city');
});
test('at night nearly everyone sleeps at home, and rain sends people indoors', () => {
  const inside = l => l.filter(s => s.state === 'inside').length; assert.ok(inside(town(40, 400, { night: true })) >= 30); assert.ok(inside(town(40, 300, { rain: true })) > inside(town(40, 300)));
});
test('eighteen shops line the streets: all different, a keeper for each, and people buy in most of them', () => {
  assert.equal(W.shops.length, 18); assert.equal(new Set(W.shops.map(s => s.type)).size, 18); assert.ok(W.houses.every(h => h.top >= 11 && h.floors >= 3), 'tall houses');
  for (const s of W.shops) { assert.ok(W.isPositionWalkable(s.go.x, s.go.z, .7), s.type); assert.ok(!W.isPositionWalkable(s.x, s.z, .3), 'solid counter ' + s.type); assert.ok(W.isPositionWalkable(s.house.door.x, s.house.door.z, .7), 'door free ' + s.type); }
  const look = readFileSync(new URL('./slimo-townhouse.js', import.meta.url), 'utf8'); new Function(look)(); for (const s of W.shops) { const q = globalThis.SlimoTownhouse.SHOPS[s.type]; assert.ok(q.who && q.says.length >= 2 && q.cloth.length === 2, s.type); assert.ok(look.split(`${s.type}: (p`).length === 3, 'goods and sign ' + s.type); }
  for (const p of L.places) p.sold = 0; town(60, 900); const open = L.places.filter(p => p.counter && p.sold); assert.ok(open.length >= 13, 'shops with a sale: ' + open.length);
});
test('every street shop sells from a real shelf', () => { const Q = globalThis.SlimoTownhouse.SHOPS, known = { bakery: ['', 'drink', 'pocket'], tailor: ['hat', 'hair', 'face'], curios: ['face'], alchemist: ['aura', 'finish', 'trail', 'skin'] }; for (const s of W.shops) { const q = Q[s.type]; assert.ok(known[q.shop]?.includes(q.tab), s.type); assert.ok(q.name && q.text.length < 32); } });
