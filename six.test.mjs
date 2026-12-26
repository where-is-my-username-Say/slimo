import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { MeadowCombat } from './slimo-meadow-combat.js';
import './slimo-bakery.js'; import './slimo-network.js';
import './slimo-wilds-sets.js'; import './slimo-isle-sets.js'; import './slimo-recipes.js'; import './slimo-gear.js';
import './slimo-legend.js';
import './slimo-secrets.js'; import './slimo-plays.js'; import './slimo-fights.js'; import './slimo-story.js';import './slimo-coral.js'; import './slimo-candy.js'; import './slimo-carnival.js'; import './slimo-clock.js'; import './slimo-sky.js'; import './slimo-dark.js'; import './slimo-wilds.js'; import './slimo-spice-wreck.js'; import './slimo-salt-honey.js'; import './slimo-canyon-bamboo.js'; import './slimo-thunder-temple.js'; import './slimo-tall-lands.js'; import './slimo-maestro.js'; import './slimo-seas.js'; import './slimo-boss.js';import './slimo-paths.js'; import './slimo-ascend.js';
import './slimo-beasts.js';
import './slimo-auto.js'; import './slimo-realm.js';
import './slimo-weather.js';
const W = globalThis.SlimoWorld, R = globalThis.SlimoRealm, GEAR = globalThis.SlimoGear, AIR = globalThis.SlimoAirCombat, RAIN = globalThis.SlimoWeather, read = f => readFileSync(new URL(f, import.meta.url), 'utf8');
const seeded = (s = 7) => () => (s = (s * 16807) % 2147483647) / 2147483647;
function world(hero = {}) {
  const players = new Map(), realm = new R.Realm(players, seeded()), p = { id: 1, joined: true, name: 'p1', color: 0, ranks: {}, hero: R.cleanHero({ level: 1, ...hero }), x: 0, z: 18, r: 0, vx: 0, vz: 0, kx: 0, kz: 0, vy: 0, air: 0, en: 0, dash: 0, dashTime: 0, stun: 0, attack: '', attackTime: 0, duration: 0, contactTime: 0, emote: 0, emoteAge: 0, aim: 0, ready: true, inputAt: Date.now(), actions: {} };
  realm.prepare(p); players.set(1, p); const run = (seconds, each) => { for (let i = 0; i < seconds * 20; i++) { p.inputAt = Date.now(); each?.(); realm.tick(.05); } }; return { realm, p, run };
}
const weapons = Object.keys(GEAR.bases).filter(id => GEAR.bases[id].slot === 'weapon');

test('every weapon has a level it needs; nobody can wear one too early, and it works from that level on', () => {
  assert.ok(weapons.length >= 40); let high = 0;
  for (const b of weapons) {
    const item = { b, r: 2, l: 10 }, need = GEAR.minLevel(item); assert.ok(Number.isInteger(need) && need >= 1 && need <= R.LEVELS, b); high = Math.max(high, need);
    if (need > 1) { assert.equal(GEAR.locked(item, need - 1), true, b); const { realm, p } = world({ level: need - 1 }); realm.setHero(p, { level: need - 1, gear: { weapon: item } }); assert.ok(!p.hero.gear?.weapon, b + ' worn too early'); const plain = JSON.stringify(p.gear); realm.setHero(p, { level: need, gear: { weapon: item } }); assert.equal(p.hero.gear.weapon.b, b); assert.notEqual(JSON.stringify(p.gear), plain); }
    assert.equal(GEAR.locked(item, need), false, b);
  }
  assert.ok(high >= 20); assert.equal(GEAR.minLevel({ b: Object.keys(GEAR.bases).find(id => GEAR.bases[id].slot === 'armor'), r: 2, l: 1 }) > 1, false); assert.equal(GEAR.BAG, 96);
});
test('the arsenal: 30 new weapons, six land sets of four and standalone pieces, each with its own model', () => {
  const art = read('./slimo-armory.js') + read('./slimo-arsenal.js') + read('./slimo-bossgear.js') + read('./slimo-isle-armory.js') + read('./slimo-coral-armory.js') + read('./slimo-candy-armory.js') + read('./slimo-carnival-armory.js') + read('./slimo-clock-armory.js') + read('./slimo-sky-armory.js') + read('./slimo-dark-armory.js') + read('./slimo-wilds-armory.js') + read('./slimo-salt-honey-armory.js') + read('./slimo-canyon-bamboo-armory.js') + read('./slimo-thunder-temple-armory.js') + read('./slimo-tall-armory.js') + read('./slimo-recipe-armory.js'); for (const id of Object.keys(GEAR.bases)) assert.match(art, new RegExp('\\b' + id + '\\b'), id);
  for (const set of ['grove', 'bog', 'glacier', 'legion', 'arcane', 'magma']) { const own = Object.values(GEAR.bases).filter(b => b.set === set); assert.equal(own.length, 4, set); assert.equal(new Set(own.map(b => b.slot)).size, 4); assert.ok(GEAR.sets[set]); }
});
test('a swarm pays coins and only coins, and more of them than nine ordinary monsters', () => {
  const { realm, p, run } = world({ level: 20 }), z = W.zones[0], at = W.nearestWalkable(z.x + 12, z.z + 12, 1); realm.camps = []; let gear = 0, coins = 0, swarm = 0; const drop = realm.drop.bind(realm), give = realm.giveGear.bind(realm); realm.drop = (...a) => { coins += a[3]; return drop(...a); }; realm.giveGear = (...a) => { gear++; return give(...a); };
  for (let round = 0; round < 6; round++) {
    p.x = at.x; p.z = at.z; p.lastHit = realm.time; realm.monsters = []; realm.later = []; realm.drops = []; realm.swarm = null; const was = realm.random; realm.random = () => .9; realm.nextEvent = 0; realm.tick(.05); realm.random = was; assert.ok(realm.swarm);
    run(12, () => { p.hp = p.maxHp; p.inv = 9; realm.nextEvent = realm.time + 999; for (const m of realm.monsters) if (m.swarm && m.hp > 0) { m.hp = 1; realm.strike(p, m, 999); swarm++; } }); assert.equal(realm.swarm, null); assert.ok(realm.drops.every(d => !d.gear));
  }
  assert.equal(gear, 0); assert.ok(swarm >= 54); const usual = R.tiers[z.tier].coins[1] * swarm; assert.ok(coins > usual * 2, coins + ' ' + usual);
});

// ---------------------------------------------------------------- jump attack
function duel() {
  const e = new MeadowCombat(); e.now = 1000; const make = (id, x, z) => e.prepare({ id, x, z, joined: true, active: true, ready: true, inputAt: 1000, ranks: {}, color: 0, aim: 0, r: 0, vx: 0, vz: 0, kx: 0, kz: 0, ix: 0, iz: 0, air: 0, vy: 0, en: 0, dash: 0, dashTime: 0, stun: 0, attack: '', attackTime: 0, emote: 0, emoteAge: 0, profile: {} });
  const p = make(1, 0, 0), t = make(2, 0, 6); e.players.set(1, p); e.players.set(2, t); return { e, p, t, go: s => { for (let i = 0; i < s * 100; i++) e.tick(.01, 1000); } };
}
test('one jump attack per jump, a pause of 1.1 to 1.4 seconds, and a short stop on landing', () => {
  assert.ok(AIR.cooldown >= 1.1 && AIR.cooldown <= 1.4 && AIR.recovery >= .18 && AIR.recovery <= .25);
  const { e, p, go } = duel(); AIR.jump(p); p.slapHeld = false; go(.15); e.startMove(p, 'slap'); assert.equal(p.airMove, 1); assert.ok(p.airUsed); go(.02);
  for (let i = 0; i < 200 && p.airMove; i++) { const was = p.airMove; go(.01); e.startMove(p, 'slap'); assert.ok(p.airMove <= 2 && !(was === 2 && p.airMove === 1), 'struck twice in one jump'); }
  assert.ok(p.airLand > 0 && p.air === 0); assert.equal(AIR.jump(p), false); assert.equal(AIR.begin(p, () => {}), false); go(AIR.recovery + .02); assert.equal(p.airLand, 0); assert.equal(p.airUsed, false);
  assert.equal(AIR.jump(p), true); go(.1); assert.ok(p.airCool > 0); assert.equal(AIR.begin(p, () => {}), false); p.airCool = 0; p.airHeld = true; assert.equal(AIR.begin(p, () => {}), false); p.airHeld = false; assert.equal(AIR.begin(p, () => {}), true);
});

// ---------------------------------------------------------------- world
test('the world is much bigger, its six lands differ in what stands there, and nothing stands in a road', () => {
  assert.ok(W.x * W.z > 208 * 196 * 2); const kinds = W.zones.map(z => new Set(W.structures.filter(s => s.zone === z.id).map(s => s.kind)));
  for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) if (i !== j) { const own = [...kinds[i]].filter(k => !kinds[j].has(k)); assert.ok(own.length >= 5, W.zones[i].id + ' is too much like ' + W.zones[j].id); }
  for (const s of W.structures) if (s.r && s.r < 9 && !['lilylamp', 'islet'].includes(s.kind) && W.cover.includes(s)) assert.ok(W.roads.every(r => r.points.every(p => Math.hypot(p.x - s.x, p.z - s.z) > s.r + .6)), s.kind + ' blocks a road');
  for (const z of W.zones) { assert.equal(z.areas.length, 3); for (const a of z.areas) { assert.equal(W.landAt(a.x, a.z).id, z.id); const n = W.nearestWalkable(a.x, a.z, 1); assert.ok(Math.hypot(n.x - a.x, n.z - a.z) < a.r, a.name); } }
  assert.equal(new Set(W.zones.flatMap(z => z.areas.map(a => a.name))).size, 18);
});
test('the old trees, bushes and flowers are gone: only slimo-trees.js and slimo-flora.js make plants', () => {
  for (const f of ['slimo-game.js', 'slimo-city.js', 'slimo-lands.js', 'slimo-places.js', 'slimo-meadow-map.js']) { const s = read('./' + f); assert.doesNotMatch(s, /\b(willow|deadtree|bogtree|bush|treeTrunk|canopy|foliageGeo|bloomGeo|flowerStalk)\s*[:=(]/i, f); }
  const hedge = read('./slimo-city.js').match(/hedge: p => \{[^\n]*/)[0]; assert.doesNotMatch(hedge, /p\(ball/); for (const look of new Set(W.trees.map(t => t.look).filter(Boolean))) assert.match(read('./slimo-trees.js'), new RegExp('\\b' + look + '\\b'), look);
});
test('24 new monsters, four in each land, with their own bodies and ways to fight', () => {
  const B = globalThis.SlimoBeasts; assert.equal(B.ids.length, 24); for (const z of W.zones) assert.equal(B.ids.filter(id => B.list[id].land === z.id).length, 4); assert.ok(new Set(B.ids.map(id => B.list[id].move)).size >= 12);
  const ids = new Set(W.nodes.map(n => n.zone + Math.round(n.x / 20) + ',' + Math.round(n.z / 20))); assert.ok(ids.size > 120, 'monsters are spread out');
});

// ---------------------------------------------------------------- weather
test('the weather is the same for everybody, changes smoothly and always dries up again', () => {
  const seen = new Set(); let was = RAIN.at(0), rainy = 0; for (let s = 0; s <= RAIN.CYCLE * 4; s++) { const q = RAIN.at(s * 1000); assert.deepEqual(q, RAIN.at(s * 1000)); for (const k of ['cloud', 'rain', 'wet']) { assert.ok(q[k] >= 0 && q[k] <= 1); assert.ok(Math.abs(q[k] - was[k]) < .12, k + ' jumps at ' + s); } if (q.rain > .05) { rainy++; assert.ok(q.cloud > .6); } seen.add(q.name); was = q; }
  assert.deepEqual([...seen].sort(), ['clear', 'clearing', 'overcast', 'rain']); assert.ok(rainy / (RAIN.CYCLE * 4) > .1 && rainy / (RAIN.CYCLE * 4) < .4); for (let n = 0; n < 5; n++) assert.equal(RAIN.at(n * RAIN.CYCLE * 1000).wet, 0);
});
test('rain can be switched off and on, and puddles fade instead of vanishing', () => {
  RAIN.step(0, 99, 2); RAIN.step(0, 99, 2); assert.equal(RAIN.now.wet, 1); let last = 1, steps = 0; while (RAIN.now.wet > 0) { RAIN.step(0, .1, 1); assert.ok(last - RAIN.now.wet < .02); last = RAIN.now.wet; steps++; } assert.ok(steps > 50); assert.equal(RAIN.now.rain, 0);
  RAIN.step(0, 99, 2, 1); assert.equal(RAIN.now.fall, 0, 'no rain where it snows'); const lake = W.zones.find(z => z.id === 'lake'); assert.equal(RAIN.frozenAt(lake.x, lake.z), 1); assert.equal(RAIN.frozenAt(0, 0), 0); assert.match(read('./slimo-game.js'), /'weather', 'Weather/);
});
test('the puddle mirror gives its memory back when the ground is dry, and is never larger than it must be', () => {
  const g = read('./slimo-graphics.js'); assert.match(g, /puddle\.held = false; mirrorTarget\.t\?\.dispose\(\); mirrorTarget\.t = null/); assert.match(g, /mirrorTarget\.t\?\.dispose\(\); mirrorTarget\.t = new T\.WebGLRenderTarget/);
});
test('rain is quieter in the streets than in the open, and silences the birds', () => {
  const c = vm.createContext({ console, SlimoWorld: W, globalThis: { SlimoWorld: W }, clamp: (v, a, b) => Math.max(a, Math.min(b, v)), settings: {}, state: { p: [] }, localSlot: 0 }); vm.runInContext(read('./slimo-soundscape.js'), c); const S = vm.runInContext('globalThis.SlimoSoundscape', c), b = W.buildings[0], z = W.zones[0];
  const open = S.mix(z.x, z.z, 0, 1), street = S.mix(b.x, b.z, 0, 1); assert.ok(open.rain > street.rain * 2 && street.rain > 0); assert.equal(S.mix(z.x, z.z, 0, 0).rain, 0); assert.ok(open.birds < S.mix(z.x, z.z, 0, 0).birds * .3);
});
test('shields turn light slaps from the front until a heavy blow, burrowers dig, blink cats appear behind you', () => {
  const only = (id, hero = { level: 20 }) => { const w = world(hero), seen = {}, say = w.realm.say.bind(w.realm); w.realm.say = (t, ...a) => { seen[t] = (seen[t] || 0) + 1; return say(t, ...a); }; w.realm.nextEvent = 1e9; w.realm.camps = []; const m = w.realm.monsters.find(m => m.kind === id && m.rank === 'normal'); w.realm.monsters = [m]; const s = W.nearestWalkable(m.x, m.z + 6, 1); w.p.x = s.x; w.p.z = s.z; return { ...w, m, seen }; };
  { const { realm, p, m, seen } = only('nutling'); m.hp = m.maxHp = 1e4; m.r = Math.atan2(p.x - m.x, p.z - m.z); realm.strike(p, m, 100, { basic: true }); const light = 1e4 - m.hp; assert.equal(seen.clang, 1); realm.strike(p, m, 100, { basic: true, heavy: true }); assert.equal(seen.shieldbreak, 1); m.hp = 1e4; realm.strike(p, m, 100, { basic: true }); assert.ok(1e4 - m.hp > light * 3); }
  for (const [id, sign] of [['riftworm', 'dig'], ['lurker', 'erupted'], ['blinker', 'blink'], ['wardog', 'aggro']]) { const { realm, p, m, run, seen } = only(id); let n = 0; run(48, () => { p.hp = p.maxHp; m.hp = m.maxHp; if (n++ % 70 === 0) { const s = W.nearestWalkable(m.x + 5.5, m.z, 1); p.x = s.x; p.z = s.z; } }); assert.ok(seen[sign], id + ' ' + sign); }
});
