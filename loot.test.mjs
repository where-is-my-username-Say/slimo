import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import './slimo-bakery.js'; import './slimo-meadow-combat.js';
import './slimo-network.js';
import './slimo-wilds-sets.js'; import './slimo-isle-sets.js'; import './slimo-recipes.js'; import './slimo-gear.js';
import './slimo-legend.js';
import './slimo-secrets.js'; import './slimo-plays.js'; import './slimo-fights.js'; import './slimo-story.js';import './slimo-coral.js'; import './slimo-candy.js'; import './slimo-carnival.js'; import './slimo-clock.js'; import './slimo-sky.js'; import './slimo-dark.js'; import './slimo-wilds.js'; import './slimo-spice-wreck.js'; import './slimo-salt-honey.js'; import './slimo-canyon-bamboo.js'; import './slimo-thunder-temple.js'; import './slimo-tall-lands.js'; import './slimo-maestro.js'; import './slimo-seas.js'; import './slimo-boss.js';import './slimo-paths.js'; import './slimo-ascend.js';
import './slimo-beasts.js';
import './slimo-auto.js'; import './slimo-realm.js';
import './slimo-solo.js';
const G = globalThis.SlimoGear, R = globalThis.SlimoRealm, S = globalThis.SlimoSolo, read = f => readFileSync(new URL(f, import.meta.url), 'utf8');
const BOSSES = [...Object.entries(R.roster).filter(q => !globalThis.SlimoIsles.list.some(i => i.id === q[0])).map(q => q[1].at(-1)), 'raid'];
function seeded(a) { return () => { a = a * 1664525 + 1013904223 >>> 0; return a / 2 ** 32; }; }
test('every boss has six things of its own, one for each place, and they make a set', () => {
  assert.deepEqual(Object.keys(G.bossItems).sort(), [...BOSSES].sort());
  for (const b of BOSSES) { const list = G.bossItems[b].map(id => G.bases[id]); assert.deepEqual(list.map(i => i.slot).sort(), ['armor', 'boots', 'charm', 'helm', 'shield', 'weapon'], b); assert.equal(new Set(list.map(i => i.set)).size, 1); assert.ok(G.sets[list[0].set].fx); assert.ok(list.every(i => i.least === 3)); }
});
test('nothing but the boss itself gives them: not monsters, chests, shops or other bosses', () => {
  const random = seeded(7); for (let i = 0; i < 6000; i++) { const q = G.roll(random, 5, 36, ['normal', 'elite', 'boss', 'shop'][i % 4]); assert.ok(!G.bases[q.b].boss); }
  for (const b of BOSSES) for (let i = 0; i < 200; i++) { const q = G.special(random, b, 3, 20, 3); assert.equal(G.bases[q.b].boss, b); assert.deepEqual(G.clean(q, 36), q); assert.ok(q.r >= 3); } assert.equal(G.special(random, 'nutling', 1, 5, 9), null);
});
test('the chance is the one on the map, and the fourth win in a row always pays', () => {
  const random = seeded(3); let hit = 0, sword = 0; for (let i = 0; i < 20000; i++) { const q = G.special(random, 'mage', 4, 30); if (q) { hit++; if (G.bases[q.b].slot === 'weapon') sword++; } }
  assert.ok(Math.abs(hit / 20000 - G.specialChance) < .015); assert.ok(Math.abs(sword / 20000 - G.SPECIAL.weapon) < .01); for (let i = 0; i < 500; i++) assert.ok(G.special(random, 'mage', 4, 30, G.SURE - 1));
  assert.deepEqual(G.cleanLuck({ mage: 99, brigand: 2, evil: 3, raid: 'x' }), { brigand: 2, mage: 3 });
});
test('forty new auras, all in the shop, all made of parts that exist, from cheap to very expensive', () => {
  const src = read('./slimo-auras.js'), list = src.slice(src.indexOf('LIST = {'), src.indexOf('// ------------------------------------------------------------ the pictures')), ids = [...list.matchAll(/^    (\w+): \{ /gm)].map(m => m[1]); assert.equal(ids.length, 40);
  const shop = S.shelves.aura; for (const id of ids) assert.ok(shop.find(i => i.id === id)?.cost > 0, id); assert.equal(shop.filter(i => i.id !== 'none').length, 50);
  const make = src.slice(src.indexOf('const MAKE = {'), src.indexOf('shapes = {}')); for (const [, s] of list.matchAll(/shape: '(\w+)'/g)) assert.match(make, new RegExp('\\b' + s + ': \\(\\)'), s); for (const [, s] of list.matchAll(/sprite: '(\w+)'/g)) assert.match(src, new RegExp('\\b' + s + ': c =>'), s);
  const cost = shop.map(i => i.cost); assert.ok(Math.max(...cost) >= 50000); assert.ok(cost.filter(c => c > 0 && c <= 500).length >= 5); assert.deepEqual(cost, [...cost].sort((a, b) => a - b));
});
test('every new hat, hair, face, trail and skin is drawn, has its own name and fits the network rules', () => {
  const art = read('./slimo-wardrobe.js') + read('./slimo-closet.js') + read('./slimo-wares.js'), trails = read('./slimo-trails.js'), count = s => S.shelves[s].filter(i => i.id !== 'none').length; assert.ok(count('hat') >= 55 && count('hair') >= 16 && count('face') >= 24 && count('trail') >= 18 && count('finish') >= 11);
  for (const s of ['hat', 'hair', 'face']) for (const i of S.shelves[s]) if (!['none', 'duck', 'crown'].includes(i.id)) assert.match(art, new RegExp('\\b' + i.id + '\\(g\\)'), i.id);
  for (const i of S.shelves.trail) if (i.id !== 'none') { const a = trails.match(new RegExp(i.id + ": '([^']+)'"))[1].split('|'); assert.equal(a.length, 7, i.id); assert.ok(a.every(l => l.length === 7), i.id); } const order = read('./slimo-wardrobe.js').match(/finishIds = \[([^\]]+)\]/)[1]; for (const i of S.shelves.finish) assert.ok(order.includes(`'${i.id}'`), i.id);
  for (const [slot, list] of Object.entries(S.shelves)) { assert.equal(new Set(list.map(i => i.id)).size, list.length); assert.equal(new Set(list.map(i => i.name)).size, list.length, slot); if (slot !== 'skin') for (const i of list) assert.equal(R.cleanHero({ look: { [slot]: i.id } }).look[slot], i.id); }
});
test('all sixteen skills have their own picture and their own body movement', () => {
  const fx = read('./slimo-skillfx.js'), cast = fx.slice(fx.indexOf('const CAST = {'), fx.indexOf('const LAND = {')), moves = fx.slice(fx.indexOf('const MOVES = {'), fx.indexOf('function pose(')), up = read('./slimo-ascend-ui.js'), cast2 = up.slice(up.indexOf('FX.CAST'), up.indexOf('FX.LAND')), moves2 = up.slice(up.indexOf('FX.MOVES')); const four = read('./slimo-paths-ui.js'), cast3 = four.slice(four.indexOf('FX.CAST'), four.indexOf('FX.MOVES')), moves3 = four.slice(four.indexOf('FX.MOVES')); for (const id of R.skillIds) { if (['shadow', 'winter', 'wild', 'tide'].includes(R.tree[id].branch)) { assert.match(cast3, new RegExp('\\b' + id + ': '), id); assert.match(moves3, new RegExp('\\b' + id + ': '), id); continue; } if (R.branches[R.tree[id].branch].needs) { assert.match(cast2, new RegExp('\\n    ' + id + ': '), id); assert.match(moves2, new RegExp('\\n    ' + id + ': \\['), id); continue; } assert.match(cast, new RegExp('\\n    ' + id + ': '), id); if (id !== 'wreck') assert.match(moves, new RegExp('\\b' + id + ': \\['), id); }
  assert.match(read('./slimo-game.js'), /SlimoSkillFx\.nova\(q, local\)/); assert.match(fx, /blendSrcAlpha: T\.ZeroFactor, blendDstAlpha: T\.OneFactor/);
});
test('the seven boss sets work: the third hit does its thing, hurts, and leaves nothing behind for ever', () => {
  for (const b of BOSSES) {
    const players = new Map(), realm = new R.Realm(players, seeded(5)), gear = Object.fromEntries(G.bossItems[b].map(id => [G.bases[id].slot, { b: id, r: 4, l: 30 }])), p = { id: 1, joined: true, name: 'p', color: 0, ranks: {}, hero: R.cleanHero({ level: 36, gear }), x: 0, z: 0, r: 0, vx: 0, vz: 0, kx: 0, kz: 0, vy: 0, air: 0, en: 0, dash: 0, dashTime: 0, stun: 0, attack: '', attackTime: 0, duration: 0, contactTime: 0, emote: 0, emoteAge: 0, aim: 0, ready: true, inputAt: Date.now(), actions: {} };
    realm.prepare(p); players.set(1, p); const at = globalThis.SlimoWorld.nearestWalkable(globalThis.SlimoWorld.zones[0].x, globalThis.SlimoWorld.zones[0].z, 1); Object.assign(p, { x: at.x, z: at.z, attackAim: 0, inv: 99 }); realm.monsters.length = 0; realm.nextEvent = 1e9; const m = { id: 99, summoned: -1, kind: 'sprout', node: { zone: 'meadow', tier: 1, rank: 'normal', x: at.x, z: at.z + 3 } }; realm.born(m); Object.assign(m, { x: at.x, z: at.z + 2.6, hp: 1e6, maxHp: 1e6, state: 'idle' }); realm.monsters.push(m); realm.tickMonsters = () => {};
    assert.ok(p.gear.fxs.includes(G.sets[G.bases[G.bossItems[b][0]].set].fx), b); for (let n = 0; n < 12; n++) { realm.setPower(p); for (let i = 0; i < 12; i++) { p.inputAt = Date.now(); m.x = at.x; m.z = at.z + 2.6; realm.tick(.05); } }
    assert.ok(m.hp < 1e6, b + ' does nothing'); assert.ok(realm.clones.length <= 4); for (let i = 0; i < 200; i++) { p.inputAt = Date.now(); realm.tick(.05); } assert.equal(realm.clones.length + realm.fields.length + realm.shots.length, 0, b);
  }
});
