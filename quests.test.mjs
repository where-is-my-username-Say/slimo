// Quests that could not be finished, the bakery, and the rain and ground that got deeper.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import './slimo-acting.js'; import './slimo-isles.js'; import './slimo-firm.js'; import './slimo-world.js'; import './slimo-network.js'; import './slimo-air-combat.js'; import './slimo-combat-core.js'; import './slimo-wilds-sets.js'; import './slimo-isle-sets.js'; import './slimo-recipes.js'; import './slimo-gear.js'; import './slimo-bakery.js'; import './slimo-legend.js'; import './slimo-secrets.js'; import './slimo-plays.js'; import './slimo-fights.js'; import './slimo-story.js';import './slimo-coral.js'; import './slimo-candy.js'; import './slimo-carnival.js'; import './slimo-clock.js'; import './slimo-sky.js'; import './slimo-dark.js'; import './slimo-wilds.js'; import './slimo-spice-wreck.js'; import './slimo-salt-honey.js'; import './slimo-canyon-bamboo.js'; import './slimo-thunder-temple.js'; import './slimo-seas.js'; import './slimo-boss.js';import './slimo-ascend.js'; import './slimo-beasts.js'; import './slimo-realm.js'; import './slimo-solo.js';
import './slimo-games.js'; import './slimo-fishing.js';
const W = globalThis.SlimoWorld, R = globalThis.SlimoRealm, X = globalThis.SlimoPlays, B = globalThis.SlimoBakery, S = globalThis.SlimoSolo, read = f => readFileSync(new URL('./' + f, import.meta.url), 'utf8');
function world(hero) {
  let s = 7; const players = new Map(), realm = new R.Realm(players, () => (s = (s * 16807) % 2147483647) / 2147483647), p = { id: 1, joined: true, name: 'p', color: 0, ranks: {}, hero: R.cleanHero(hero), x: 0, z: 18, r: 0, vx: 0, vz: 0, kx: 0, kz: 0, vy: 0, air: 0, en: 0, dash: 0, dashTime: 0, stun: 0, attack: '', attackTime: 0, duration: 0, contactTime: 0, emote: 0, emoteAge: 0, aim: 0, ready: true, hasInput: true, ix: 0, iz: 0, inputAt: Date.now(), actions: {} };
  realm.prepare(p); players.set(1, p); realm.nextEvent = 1e9; realm.camps = []; realm.monsters = []; realm.tickLand = () => {}; const told = [], tell = realm.tell.bind(realm); realm.tell = (q, m) => { told.push(m); tell(q, m); };
  return { realm, p, told, run(sec, each) { for (let i = 0; i < sec * 20; i++) { p.inputAt = Date.now(); each?.(i); realm.tick(.05); } } };
}
test('a save keeps quests of every kind the game can give', () => {
  const kinds = [...read('slimo-land.js').match(/return \{ kill: \(\) =>[^\n]*?\}\[g\.k\]\(\)/)[0].matchAll(/(?:[{,] )([a-z]+): \(\) =>/g)].map(m => m[1]); assert.ok(kinds.length >= 12);
  for (const k of kinds) { const raw = S.freshSave(); raw.world.goal = { k, t: 'meadow', n: 1, h: 0 }; assert.equal(S.readSave(JSON.parse(JSON.stringify(raw))).world.goal?.k, k, k); }
});
test('fish, rods, the ship full of fish, island stars and friends are still there tomorrow', () => {
  const raw = S.freshSave(); Object.assign(raw.world, { fish: { xp: 500, rod: 2, bait: { star: 3 }, keep: { minnow: [2, 9] }, cart: { beefish: [1, 5] }, dex: { minnow: [2, 9] }, seen: ['meadow'] }, games: { best: { cake: 9 }, n: { cake: 2 }, stars: { cake: 1 }, found: ['abc'], friends: ['desert', 'candy'] }, goal: { k: 'find', t: 'whistlingholes2', n: 1, h: 0, secret: 1 } });
  const once = S.readSave(JSON.parse(JSON.stringify(raw))).world, w = S.readSave(JSON.parse(JSON.stringify({ ...raw, world: once }))).world; assert.equal(w.fish.xp, 500); assert.equal(w.fish.rod, 2); assert.deepEqual(w.fish.keep, { minnow: [2, 9] }); assert.deepEqual(w.fish.cart, { beefish: [1, 5] }); assert.equal(w.angler, globalThis.SlimoFishing.levelOf(500).level); assert.equal(w.games.stars.cake, 1); assert.equal(w.friends, 2); assert.deepEqual(w.games.found, ['abc']); assert.equal(w.goal.secret, 1); assert.equal(R.points(R.cleanHero(w)), (w.level || 1) + 2 + Math.floor(w.angler / 3) - R.spent(R.cleanHero(w)));
});
test('everything other files ask of SlimoLand is really there', () => {
  const land = read('slimo-land.js'), api = land.slice(land.indexOf('const api = {'), land.indexOf('return api;')); for (const f of ['slimo-plays-ui.js', 'slimo-story-ui.js', 'slimo-legend-ui.js', 'slimo-bag.js']) for (const [, name] of read(f).matchAll(/\bLAND\??\.([a-zA-Z]+)/g)) assert.match(api, new RegExp('\\b' + name + '\\b'), f + ' uses ' + name);
});
test('a bubble pops at a slap, a jump slap, a spit, a dodge or the button', () => {
  const s = X.lost[0], how = { slap: [1.6, w => w.realm.press(w.p, 'slap')], spit: [4.4, w => w.realm.press(w.p, 'spit')], dash: [2.6, w => { w.p.iz = -1; w.realm.press(w.p, 'dash'); }], button: [3, w => w.realm.receive(w.p, { t: 'play', do: 'free' })], 'jump slap': [2, w => { w.realm.press(w.p, 'jump'); w.run(.2); w.realm.press(w.p, 'slap'); }] };
  for (const [name, [d, act]] of Object.entries(how)) { const w = world({ level: 20 }); Object.assign(w.p, { x: s.x, z: s.z + d }); const face = () => { w.p.aim = w.p.r = Math.PI; }; w.run(.2, face); act(w); w.run(1.6, face); assert.equal(w.told.filter(m => m.t === 'lost' && m.id === s.id).length >= 1, true, name); }
  const w = world({ level: 20 }); Object.assign(w.p, { x: s.x + 9, z: s.z }); w.realm.receive(w.p, { t: 'play', do: 'free' }); assert.equal(w.told.some(m => m.t === 'lost'), false, 'not from far away');
});
test('Star Hop can be won with the joystick alone, and nothing hurts you while you play', () => {
  const w = world({ level: 16 }), { p, realm, told } = w, q = X.plays.stars, far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), go = to => { const dx = to.x - p.x, dz = to.z - p.z, d = Math.hypot(dx, dz) || 1, k = Math.min(1, d / 1.5); p.ix = dx / d * k; p.iz = dz / d * k; }; Object.assign(p, { x: q.at.x, z: q.at.z }); p.lastHit = realm.time; realm.receive(p, { t: 'play', do: 'play', id: 'stars' }); assert.equal(realm.wound(p, 50, { x: p.x + 1, z: p.z }, {}), false);
  w.run(64, () => { const r = realm.runs.get('stars'); if (!r?.stars[0]) return; const s = [...r.stars].sort((a, b) => far(a, p) - far(b, p))[0]; go(p.air > 0 ? s : [...q.pads].sort((a, b) => far(a, s) - far(b, s))[0]); }); assert.ok(told.some(m => m.s === 'won')); assert.equal(realm.wound(p, 5, { x: p.x + 1, z: p.z }, {}), true);
});
test('the bakery: food and a drink add up, made-up ones do not count, and a cupcake saves you once', () => {
  const plain = world({ level: 10 }), both = world({ level: 10, meal: 'feast', drink: 'juice' }), odd = world({ level: 10, meal: 'juice', drink: 'toString', cakes: 99 }); assert.ok(Math.abs(both.p.maxHp - plain.p.maxHp * 1.15) <= 1); assert.equal(odd.p.hero.meal, undefined); assert.equal(odd.p.hero.drink, undefined); assert.equal(odd.p.hero.cakes, B.CAKES);
  for (const w of [both, world({ level: 10, drink: 'fizz' }), world({ level: 10, drink: 'coffee' })]) { Object.assign(w.p, { x: 100, z: -10 }); w.p.hp = w.p.maxHp * .5; const hp = w.p.hp; w.run(3); if (w === both) assert.ok(w.p.hp > hp); if (w.p.hero.drink === 'fizz') assert.ok(w.p.en > 6); if (w.p.hero.drink === 'coffee') assert.ok(w.p.pace > 1.1); }
  const c = world({ level: 10, cakes: 1 }); Object.assign(c.p, { x: 100, z: -10 }); c.run(1); c.p.inv = 0; c.realm.wound(c.p, 1e5, { x: 101, z: -10 }, {}); assert.ok(c.p.hp > c.p.maxHp * .5); assert.ok(c.told.some(m => m.t === 'cake')); c.p.inv = 0; c.realm.wound(c.p, 1e5, { x: 101, z: -10 }, {}); assert.equal(c.p.hp, 0);
  const raw = S.freshSave(); raw.world.drink = { id: 'cocoa', until: Date.now() + 9e9 }; raw.world.cakes = 50; const back = S.readSave(JSON.parse(JSON.stringify(raw))).world; assert.equal(back.drink.id, 'cocoa'); assert.ok(back.drink.until <= Date.now() + 600000); assert.equal(back.cakes, 3);
  for (const id of [...Object.keys(B.food), ...Object.keys(B.drink), 'cupcake']) assert.match(B.picture(id), /^data:image\/svg/); assert.ok(B.cost('feast', 10) > B.cost('bun', 10));
});
