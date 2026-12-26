import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import vm from 'node:vm';
import './slimo-bakery.js'; import './slimo-meadow-combat.js';
import './slimo-network.js';
import './slimo-wilds-sets.js'; import './slimo-isle-sets.js'; import './slimo-recipes.js'; import './slimo-gear.js';
import './slimo-legend.js';
import './slimo-secrets.js'; import './slimo-plays.js'; import './slimo-fights.js'; import './slimo-story.js';import './slimo-coral.js'; import './slimo-candy.js'; import './slimo-carnival.js'; import './slimo-clock.js'; import './slimo-sky.js'; import './slimo-dark.js'; import './slimo-wilds.js'; import './slimo-spice-wreck.js'; import './slimo-salt-honey.js'; import './slimo-canyon-bamboo.js'; import './slimo-thunder-temple.js'; import './slimo-tall-lands.js'; import './slimo-maestro.js'; import './slimo-seas.js'; import './slimo-boss.js';import './slimo-paths.js'; import './slimo-ascend.js';
import './slimo-beasts.js';
import './slimo-auto.js'; import './slimo-realm.js';
import './slimo-solo.js';
const W = globalThis.SlimoWorld, R = globalThis.SlimoRealm, L = globalThis.SlimoLegend, G = globalThis.SlimoGear, S = globalThis.SlimoSolo, read = f => readFileSync(new URL(f, import.meta.url), 'utf8');
const seeded = (s = 7) => () => (s = (s * 16807) % 2147483647) / 2147483647;
function world(hero = {}, count = 1) {
  const players = new Map(), realm = new R.Realm(players, seeded());
  for (let id = 1; id <= count; id++) { const p = { id, joined: true, name: 'p' + id, color: 0, ranks: {}, hero: R.cleanHero({ level: 1, ...hero }), x: 0, z: 18, r: 0, vx: 0, vz: 0, kx: 0, kz: 0, vy: 0, air: 0, en: 0, dash: 0, dashTime: 0, stun: 0, attack: '', attackTime: 0, duration: 0, contactTime: 0, emote: 0, emoteAge: 0, aim: 0, ready: true, inputAt: Date.now(), actions: {} }; realm.prepare(p); players.set(id, p); }
  const run = (seconds, each) => { for (let i = 0; i < Math.round(seconds * 20); i++) { for (const p of players.values()) p.inputAt = Date.now(); each?.(); realm.tick(.05); } };
  const meet = (m, gap = 2, p = players.get(1)) => { const s = W.nearestWalkable(m.x, m.z + gap, .8); p.x = s.x; p.z = s.z; p.aim = p.r = Math.atan2(m.x - p.x, m.z - p.z); return p; };
  const open = m => { let n = 0; for (let i = 0; i < 12; i++) for (const d of [2, 4, 6, 9]) if (W.isPositionWalkable(m.x + Math.sin(i * .524) * d, m.z + Math.cos(i * .524) * d, .8)) n++; return n; };
  const pick = (rank, zone = 'meadow') => realm.monsters.filter(m => m.rank === rank && m.node.zone === zone && !m.node.guard).sort((a, b) => rank === 'normal' ? open(b) - open(a) : 0)[0]; // The one with the most room round it.
  // One patient monster that cannot die, alone with the player.
  const dummy = (gap = 2) => { const m = pick('normal'); realm.monsters = [m]; m.maxHp = m.hp = 1e6; m.atk = 0; meet(m, gap); return m; };
  return { realm, players, p: players.get(1), run, meet, pick, dummy };
}
// ---- phase 1
Object.assign(globalThis.SlimoRealm.GROW, { hp: 0, atk: 0 }); // Growing monsters have a test of their own in balance.test.mjs.
test('the hit streak climbs 1, 1.25, 1.5, 2 and speeds up slaps, feet and coins', () => {
  assert.deepEqual([0, 9, 10, 24, 25, 49, 50, 500].map(n => L.STREAK[L.streakTier(n)].mult), [1, 1, 1.25, 1.25, 1.5, 1.5, 2, 2]);
  assert.equal(L.streakTier(5, true), 1); for (let i = 1; i < 4; i++) assert.ok(L.STREAK[i].pace > L.STREAK[i - 1].pace && L.STREAK[i].haste < L.STREAK[i - 1].haste);
  const w = world(), m = w.dummy(); const slow = (w.realm.startMove(w.p, 'slap'), w.p.duration); w.p.attack = ''; w.p.attackTime = 0;
  for (let i = 0; i < 50; i++) { w.realm.time += .12; w.realm.strike(w.p, m, 1); } assert.equal(w.p.streak, 50); assert.equal(w.p.tier, 3); w.run(.05); assert.ok(w.p.pace > 1.1);
  w.p.stun = 0; w.p.combo = 0; assert.ok(w.realm.startMove(w.p, 'slap')); assert.ok(Math.abs(w.p.duration - slow * .83) < .02);
});
test('many hits in one instant count once; being hurt, a pause or the town end the streak', () => {
  const w = world(), m = w.dummy(); for (let i = 0; i < 9; i++) w.realm.strike(w.p, m, 1); assert.equal(w.p.streak, 1);
  for (let i = 0; i < 12; i++) { w.realm.time += .12; w.realm.strike(w.p, m, 1); } assert.equal(w.p.tier, 1); w.p.inv = 0; w.realm.wound(w.p, 5, m, {}); assert.equal(w.p.streak, 0); assert.ok(w.realm.takeMail().some(q => q.msg.t === 'streak' && q.msg.lost === 13));
  w.realm.time += .2; w.realm.strike(w.p, m, 1); assert.equal(w.p.streak, 1); w.realm.time += L.STREAK_WAIT + .1; w.realm.tickHero(w.p, .05); assert.equal(w.p.streak, 0);
  w.p.tier = 3; w.p.streak = 60; w.p.streakAt = w.realm.time; w.p.x = 0; w.p.z = 20; w.realm.tickHero(w.p, .05); assert.equal(w.p.pace, 1);
});
test('a full streak doubles the coins a monster drops and nothing else', () => {
  const coins = tier => { const w = world(), m = w.pick('normal'); w.meet(m); w.realm.monsters = [m]; w.p.tier = tier; w.p.streak = [0, 10, 25, 50][tier]; w.p.streakAt = w.realm.time; w.realm.drops = []; const seen = []; const drop = Object.getPrototypeOf(Object.getPrototypeOf(w.realm)).drop; w.realm.hitOnce = 0; const old = w.realm.random; w.realm.random = () => .5; m.hitBy.set(1, m.maxHp); m.hp = 0; w.realm.slay(m, w.p); w.realm.random = old; return w.realm.drops.reduce((n, d) => n + (d.coins || 0), 0); };
  const base = coins(0); assert.ok(base > 0); assert.ok(Math.abs(coins(3) / base - 2) < .35, coins(3) + ' ' + base); assert.ok(coins(1) >= base);
});
// ---- phase 2
test('each mutation level offers three choices, and a save keeps only one that fits', () => {
  for (const l of L.MUT_LEVELS) assert.equal(L.choices(l).length, 3); assert.deepEqual(L.owed({ 5: 'split' }, 16), [10, 15]);
  assert.deepEqual(L.cleanMuts({ 5: 'split', 10: 'gel', 15: 'gel', 20: 'cold', 99: 'x' }, 15), { 5: 'split', 15: 'gel' });
  assert.deepEqual(R.cleanHero({ level: 10, muts: { 5: 'echo', 10: 'volt', 15: 'gel' }, soul: 'mage', pet: 'owl' }).muts, { 5: 'echo', 10: 'volt' }); assert.equal(R.cleanHero({ level: 3, soul: 'constructor' }).soul, undefined);
});
test('Split-Core leaves a decoy every fourth slap; monsters go for it and it bursts', () => {
  const w = world({ level: 5, muts: { 5: 'split' } }), m = w.dummy(1.8); let n = 0;
  w.run(6, () => { if (!w.p.attack && n < 4 && w.p.stun <= 0) { w.meet(m, 1.8); if (w.realm.startMove(w.p, 'slap')) n++; } }); assert.equal(w.p.slaps, 4); const puffs = w.realm.takeFx().filter(e => e.type === 'puff');
  w.run(3); assert.equal(w.realm.clones.filter(c => c.decoy).length, 0); assert.ok(puffs.length + w.realm.takeFx().filter(e => e.type === 'puff').length >= 1);
});
test('Voltaic Membrane leaves lightning after a perfect dodge, Artillery Gel a puddle after a charged spit', () => {
  const a = world({ level: 10, muts: { 10: 'volt' } }), m = a.dummy(); a.realm.emit('perfect', a.p.x, a.p.z, { i: 1 }); a.run(.5); assert.ok(a.realm.fields.filter(f => f.kind === 'volt').length >= 4); const hp = m.hp; a.run(1, () => { a.p.x = m.x; a.p.z = m.z + 1; }); assert.ok(m.hp < hp);
  for (const charged of [true, false]) { const b = world({ level: 15, muts: { 15: 'gel' } }), t = b.dummy(4); b.realm.spawnBullet(b.p, b.p.aim, 10, { charged }); b.run(2); assert.equal(b.realm.fields.filter(f => f.kind === 'fire').length, charged ? 1 : 0); }
});
test('every other mutation does what its card says', () => {
  { const w = world({ level: 10, muts: { 10: 'spring' } }); w.dummy(8); w.realm.startMove(w.p, 'dash'); const short = w.p.dash, v = world({ level: 10 }); v.dummy(8); v.realm.startMove(v.p, 'dash'); assert.ok(short < v.p.dash * .7); }
  { const w = world({ level: 10, muts: { 10: 'ghost' } }), m = w.dummy(1.6), hp = m.hp; w.realm.startMove(w.p, 'dash'); w.run(.9); assert.ok(m.hp < hp); }
  { const w = world({ level: 15, muts: { 15: 'scatter' } }); w.dummy(9); w.realm.startMove(w.p, 'spit'); let most = 0; w.run(.6, () => { most = Math.max(most, w.realm.bullets.length); }); assert.equal(most, 3); }
  { const w = world({ level: 15, muts: { 15: 'rubber' } }), m = w.dummy(4), o = { ...m, id: 9999, x: m.x + 3, hitBy: new Map(), hits: undefined }; w.realm.monsters.push(o); w.realm.spawnBullet(w.p, w.p.aim, 10, {}); w.run(1); assert.ok(o.hp < 1e6); }
  { const w = world({ level: 20, muts: { 20: 'cold' } }), m = w.dummy(2); w.p.en = 100; assert.ok(w.realm.startMove(w.p, 'nova')); w.run(1.5); assert.ok(w.realm.takeFx().some(e => e.type === 'freeze' || e.type === 'mhit')); assert.ok(m.hp < 1e6); }
  { const w = world({ level: 20, muts: { 20: 'warm' } }); w.dummy(2); w.p.en = 100; w.p.hp = 20; w.realm.startMove(w.p, 'nova'); w.run(1.2); assert.ok(w.p.hp > 20 + w.p.maxHp * .15); }
  { const w = world({ level: 20, muts: { 20: 'pull' } }), m = w.dummy(9); w.p.en = 100; const d = Math.hypot(m.x - w.p.x, m.z - w.p.z); w.realm.startMove(w.p, 'nova'); w.run(.5); assert.ok(Math.hypot(m.x - w.p.x, m.z - w.p.z) < d - 2); }
  { const w = world({ level: 25, muts: { 25: 'belly' } }); w.dummy(3); w.realm.emit('airSlam', w.p.x, w.p.z, { i: 1, power: 1, r: 4 }); assert.ok(w.realm.fields.some(f => f.kind === 'fire')); }
  { const w = world({ level: 25, muts: { 25: 'rebound' } }); w.dummy(3); w.p.dash = 2; w.realm.emit('airSlam', w.p.x, w.p.z, { i: 1, power: 1, r: 4 }); assert.equal(w.p.dash, 0); }
  { const w = world({ level: 30, muts: { 30: 'second' } }), m = w.dummy(2); w.p.hp = w.p.maxHp * .35; w.p.inv = 0; w.realm.wound(w.p, w.p.maxHp * .12, m, {}); assert.ok(w.p.ward > 0); w.p.ward = 0; w.p.inv = 0; w.realm.time += 5; w.realm.wound(w.p, 5, m, {}); assert.equal(w.p.ward, 0); }
  { const w = world({ level: 30, muts: { 30: 'storm' } }), m = w.dummy(1.6); w.p.streak = 30; w.p.tier = 2; w.p.streakAt = w.realm.time; w.realm.startMove(w.p, 'slap'); w.run(.4); assert.ok(w.realm.takeFx().some(e => e.type === 'bolt')); }
});
test('boss souls: knives, fire when hurt, bone helpers, sparks', () => {
  { const w = world({ level: 10, soul: 'brigand' }); w.dummy(5); w.p.slaps = 4; w.realm.startMove(w.p, 'slap'); let most = 0; w.run(.4, () => { most = Math.max(most, w.realm.shots.filter(s => s.look === 'brigand').length); }); assert.equal(most, 5); }
  { const w = world({ level: 10, soul: 'warlord' }), m = w.dummy(2); w.p.inv = 0; w.realm.wound(w.p, 5, m, {}); assert.ok(m.hp < 1e6); }
  { const w = world({ level: 10, soul: 'necromancer' }), list = w.realm.monsters.filter(m => m.rank === 'normal').slice(0, 6); for (const m of list) { m.hitBy.set(1, m.maxHp); m.hp = 0; w.realm.slay(m, w.p); } assert.equal(w.realm.clones.filter(c => c.bone).length, 1); }
  { const w = world({ level: 10, soul: 'commander' }), m = w.dummy(2); for (let i = 0; i < 5; i++) { w.realm.time += .2; w.realm.strike(w.p, m, 1); } assert.equal(w.p.tier, 1); }
  const raw = S.freshSave(); raw.world.soul = 'mage'; assert.equal(S.readSave(raw).world.soul, ''); raw.world.bosses = { mage: 1 }; assert.equal(S.readSave(raw).world.soul, 'mage');
});
// ---- phase 3
test('twelve totems stand on free ground, two in every land, always in the same places', () => {
  assert.equal(W.totems.length, 12); for (const z of W.zones) assert.equal(W.totems.filter(t => t.zone === z.id).length, 2);
  for (const t of W.totems) { assert.equal(W.landAt(t.x, t.z).id, t.zone); assert.ok(!W.inTown(t.x, t.z, 18)); const q = W.nearestWalkable(t.x, t.z, 1); assert.ok(Math.hypot(q.x - t.x, q.z - t.z) < 3); }
  const c = vm.createContext({ Math, console }); vm.runInContext(read('./slimo-isles.js') + read('./slimo-world.js'), c); assert.equal(JSON.stringify(vm.runInContext('SlimoWorld.totems', c)), JSON.stringify(W.totems));
});
test('a cursed totem locks the ring, sends elites with affixes and pays three times over', () => {
  const w = world({ level: 8 }), t = W.totems[0], s = W.nearestWalkable(t.x, t.z + 2.5, .8); w.p.x = s.x; w.p.z = s.z; w.realm.monsters = []; w.realm.touch(w.p, t.id); w.run(3, () => { w.p.hp = w.p.maxHp; });
  const list = w.realm.monsters.filter(m => m.totem === t.id); assert.equal(list.length, 3); assert.equal(new Set(list.map(m => m.affix)).size, 3); assert.ok(list.every(m => m.rank === 'elite' && m.loot === 3)); const view = w.realm.view(w.p); assert.equal(view.o.find(o => o[0] === t.id)[1], 1); assert.equal(view.x.length, 3);
  w.p.x = t.x + 40; w.run(.05); assert.ok(Math.hypot(w.p.x - t.x, w.p.z - t.z) <= L.TOTEM.r); w.realm.takeMail(); w.realm.receive(w.p, { t: 'travel', to: 'town' }); assert.ok(w.realm.takeMail().some(q => q.msg.t === 'nope')); assert.ok(!W.inTown(w.p.x, w.p.z));
  for (const m of list) { m.hitBy.set(1, m.maxHp); m.hp = 0; w.realm.slay(m, w.p); } assert.ok(w.realm.takeMail().some(q => q.msg.t === 'totem' && q.msg.won === 1)); assert.ok(w.realm.drops.some(d => d.gear?.r >= 2));
  w.p.x = s.x; w.p.z = s.z; w.realm.touch(w.p, t.id); assert.equal(w.realm.totems[0].fight, null);
});
test('losing a totem clears its monsters, and the affixes work', () => {
  const w = world({ level: 8 }), t = W.totems[2], s = W.nearestWalkable(t.x, t.z + 2.5, .8); w.p.x = s.x; w.p.z = s.z; w.realm.monsters = []; w.realm.touch(w.p, t.id); w.run(2.5, () => { w.p.hp = w.p.maxHp; }); const by = a => w.realm.monsters.find(m => m.affix === a), v = by('vampiric'), b = by('explosive');
  v.hp = v.maxHp / 2; w.p.inv = 0; w.realm.wound(w.p, 4, v, {}); assert.ok(v.hp > v.maxHp / 2 + 1); assert.ok(by('swift').speed > v.speed * 1.1 || by('swift').kind !== v.kind);
  w.p.air = 0; b.x = w.p.x; b.z = w.p.z; b.hitBy.set(1, 1); b.hp = 0; w.realm.slay(b, w.p); const hp = w.p.hp = w.p.maxHp; w.realm.monsters = w.realm.monsters.filter(m => m === v); v.cool = 999; w.run(1.3, () => { w.p.inv = 0; w.p.air = 0; w.p.x = b.x; w.p.z = b.z; }); assert.ok(w.p.hp < hp);
  w.run(46, () => { w.p.hp = w.p.maxHp; v.hp = v.maxHp; }); assert.equal(w.realm.monsters.filter(m => m.totem).length, 0); assert.ok(w.realm.takeMail().some(q => q.msg.t === 'totem' && q.msg.lost));
});
test('a chased golden slime leaves coins, and everyone sees where it is', () => {
  const w = world({ level: 4 }, 2), a = w.p, spot = w.pick('normal'); w.meet(spot, 4); const m = { id: 5000, summoned: -1, kind: 'golden', gone: w.realm.time + 32, node: { zone: 'meadow', tier: 1, rank: 'elite', x: spot.x, z: spot.z } }; w.realm.born(m); m.state = 'chase'; m.target = 1; w.realm.monsters = [m]; w.realm.drops = []; w.run(4, () => { w.meet(m, 5); }); assert.ok(w.realm.drops.filter(d => d.to === 1).length + w.realm.takeMail().filter(q => q.msg.t === 'loot').length >= 3);
  const far = w.players.get(2); far.x = -100; far.z = -60; assert.equal(w.realm.view(far).g.length, 1);
});
// ---- phase 4
test('three items of one rarity fuse into the next; nothing else does', () => {
  const mk = (b, r, l) => G.clean({ b, r, l, u: 2, a: r ? ['keen'] : [] }), roll = seeded(3), three = [mk('katana', 2, 9), mk('vest', 2, 12), mk('katana', 2, 4)], out = G.fuse(three, roll);
  assert.equal(out.r, 3); assert.equal(out.l, 12); assert.equal(out.u, 0); assert.ok(['katana', 'vest'].includes(out.b)); assert.equal(out.a.length, 2);
  assert.equal(G.fuse(three.slice(0, 2)), null); assert.equal(G.fuse([three[0], three[0], three[1]]), null); assert.equal(G.fuse([three[0], three[1], mk('vest', 1, 4)]), null);
  const gold = [1, 2, 3].map(n => G.clean({ b: 'katana', r: 4, l: 20 + n, u: 0, a: ['keen'] })), top = G.fuse(gold, roll); assert.equal(top.r, G.MYTHIC); assert.ok(G.perks[top.p]); assert.equal(top.a.length, 4); assert.equal(new Set(top.a).size, 4); assert.equal(G.fuse([top, G.clean({ ...top }), G.clean({ ...top })]), null);
  const s = G.clean(JSON.parse(JSON.stringify(top))); assert.deepEqual(s, top); for (let i = 0; i < 4000; i++) assert.ok((G.roll(roll, 1 + i % 5, 30, 'boss')?.r || 0) < 5); for (let r = 0; r < 4; r++) assert.ok(G.fuseCost(r + 1).coins > G.fuseCost(r).coins); assert.equal(G.fuseCost(5), null);
});
test('pets are earned, fetch coins from further away and help now and then', () => {
  assert.equal(L.petIds.length, 8); for (const id of L.petIds) assert.equal(L.hasPet({}, id), false); assert.ok(L.hasPet({ kills: 100 }, 'spark')); const raw = S.freshSave(); raw.world.pet = 'owl'; assert.equal(S.readSave(raw).world.pet, ''); raw.world.bosses = { necromancer: 2 }; assert.equal(S.readSave(raw).world.pet, 'owl');
  const w = world({ level: 3, pet: 'spark' }), m = w.dummy(4); m.state = 'chase'; m.target = 1; w.p.petAt = 0; w.run(.2); assert.ok(m.hp < 1e6); const spot = W.nearestWalkable(w.p.x + 10, w.p.z, .6); w.realm.drops.push({ id: 7777, to: 1, x: spot.x, z: spot.z, coins: 9, until: w.realm.time + 30, born: w.realm.time - 2 }); w.run(2.5); assert.ok(!w.realm.drops.some(d => d.id === 7777));
  const q = world({ level: 3, pet: 'pebble' }), foe = q.dummy(3); q.p.petAt = 0; q.p.inv = 0; assert.equal(q.realm.wound(q.p, 9, foe, {}), false); q.p.inv = 0; assert.equal(q.realm.wound(q.p, 9, foe, {}), true);
});
// ---- phase 5
test('the bounty board shows three fair contracts and changes every four hours', () => {
  const now = 1.8e12; for (const level of [1, 4, 9, 16, 25, 36]) { const c = L.contracts(now, level, R); assert.deepEqual(c.list.map(q => q.k), ['hunt', 'rush', 'combo']); assert.ok(R.kinds[c.list[0].t] && R.kinds[c.list[1].t].move === 'boss'); for (const q of c.list) assert.ok(q.coins > 20 && !q.cores); assert.deepEqual(L.contracts(now + 1000, level, R), c); }
  assert.notDeepEqual(new Set(Array.from({ length: 12 }, (_, i) => L.contracts(now + i * L.BOUNTY_TIME, 20, R).list[0].t)).size, 1); for (const e of L.errands) { assert.ok(W.inTown(e.at.x, e.at.z)); assert.ok(W.isPositionWalkable(e.at.x, e.at.z, .5), e.id); for (const s of e.spots || []) assert.ok(W.isPositionWalkable(s.x, s.z, .5), e.id); } assert.equal(L.errands.length, 6);
});
test('duel wins in the ring count in a row until you lose', () => {
  const w = world({}, 3); w.realm.emit('ko', 0, 0, { i: 2, j: 1 }); w.realm.emit('ko', 0, 0, { i: 3, j: 1 }); assert.equal(w.p.duel, 2); w.realm.emit('ko', 0, 0, { i: 1, j: 3 }); assert.equal(w.p.duel, 0); assert.equal(w.players.get(3).duel, 1);
});
test('boss fights are timed from the first hit', () => {
  const w = world({ level: 10 }), b = w.pick('boss'); w.meet(b, 3); w.realm.monsters = [b]; w.realm.strike(w.p, b, 1); w.realm.time += 42; b.hitBy.set(1, b.maxHp); b.hp = 0; w.realm.slay(b, w.p); const q = w.realm.takeMail().find(q => q.msg.t === 'bosstime'); assert.equal(q.msg.time, 42); assert.equal(q.msg.kind, b.kind); assert.equal(w.realm.records[0].time, 42);
});
// ---- phase 6
test('the raid slime comes once per slot, pays by share and only where it is switched on', () => {
  const w = world({ level: 8 }, 3); w.realm.now = 0; w.realm.tickRaid(); assert.ok(!w.realm.monsters.some(m => m.raid)); w.realm.raids = true; w.realm.now = 1; w.realm.tickRaid(); w.realm.now = L.RAID.every * 1000 + 1; w.realm.tickRaid(); w.realm.tickRaid(); const m = w.realm.monsters.filter(m => m.raid); assert.equal(m.length, 1); const b = m[0]; assert.ok(!W.inTown(b.x, b.z)); assert.ok(b.maxHp > w.pick('boss').maxHp);
  w.realm.takeMail(); b.hitBy.set(1, 700); b.hitBy.set(2, 295); b.hitBy.set(3, 5); b.hp = 0; w.realm.slay(b, w.p); const raid = w.realm.takeMail().filter(q => q.msg.t === 'raid'); assert.equal(raid.length, 2); const sum = id => w.realm.drops.filter(d => d.to === id).reduce((n, d) => n + (d.coins || 0), 0); assert.ok(sum(1) > sum(2) && sum(2) > 0 && sum(3) === 0); assert.equal(w.realm.records.length, 0); assert.ok(!w.realm.monsters.some(m => m.raid && m.hp > 0));
  for (let slot = 0; slot < 4; slot++) { const v = world({ level: 30 }), r = v.realm.raid(slot); assert.ok(!W.inTown(r.x, r.z)); assert.ok(Math.hypot(r.x - W.gates[slot].x, r.z - W.gates[slot].z) < 40); }
});
function harness() {
  const db = new DatabaseSync(':memory:'), sql = { exec(q, ...a) { const s = db.prepare(q), rows = s.columns().length ? s.all(...a) : (s.run(...a), []); return { toArray: () => rows }; } };
  class AuthError extends Error { constructor(m, s) { super(m); this.status = s; } }
  const context = vm.createContext({ DurableObject: class {}, AuthError, Date, URL, Headers, Response, TextDecoder, JSON, console, SlimoWorld: W, SlimoLegend: L, SlimoSolo: S }), Accounts = vm.runInContext(read('./accounts.mjs').replace(/^import .*;\n/gm, '').replace('export class', 'class') + '\nSlimoAccounts', context);
  const api = new Accounts({ storage: { sql, transactionSync: f => f() } }, { SLIMO_ORIGIN: 'https://slimo.test' }); for (const id of ['ann', 'bob']) api.run('INSERT INTO players(id,username,owner) VALUES(?,?,?)', id, id, 0); api.session = async r => ({ id: r.headers.get('X-Test-User') || 'ann' });
  const post = (path, data, user = 'ann', origin = 'https://slimo.test') => api.route(new Request('https://api/' + path, { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: origin, 'X-Test-User': user }, body: JSON.stringify(data) })), get = (path, user = 'ann') => api.route(new Request('https://api/' + path, { headers: { 'X-Test-User': user } }));
  return { api, db, post, get };
}
test('cloud save: stored clean, versioned, private, and never overwrites a newer one', async () => {
  const { post, get, db } = harness(), save = S.freshSave(); save.coins = 777; save.world.level = 9; save.evil = 'x'.repeat(50); assert.equal((await (await get('api/slimo/save')).json()).save, null);
  const one = await (await post('api/slimo/save', { save, rev: 0 })).json(); assert.equal(one.rev, 1); const back = await (await get('api/slimo/save')).json(); assert.equal(back.save.coins, 777); assert.equal(back.save.evil, undefined); assert.equal(back.rev, 1); assert.equal((await (await get('api/slimo/save', 'bob')).json()).save, null);
  const clash = await post('api/slimo/save', { save: S.freshSave(), rev: 0 }); assert.equal(clash.status, 409); assert.equal((await clash.json()).save.coins, 777); assert.equal((await (await post('api/slimo/save', { save, rev: 1 })).json()).rev, 2);
  await assert.rejects(() => post('api/slimo/save', { save: [], rev: 2 })); await assert.rejects(() => post('api/slimo/save', { save, rev: -1 })); await assert.rejects(() => post('api/slimo/save', { save, rev: 2 }, 'ann', 'https://evil.test')); db.close();
});
test('leaderboards keep the best of each player, refuse nonsense and prefer times the server measured', async () => {
  const { api, post, get, db } = harness(); const send = async (board, value, user) => { api.run("DELETE FROM vault WHERE key LIKE 'score:%'"); return (await post('api/slimo/score', { board, value }, user)).json(); };
  assert.equal((await send('gauntlet', 12, 'ann')).best, true); assert.equal((await send('gauntlet', 9, 'ann')).best, false); await send('gauntlet', 20, 'bob'); let top = (await (await get('api/slimo/boards?board=gauntlet')).json()).top; assert.deepEqual(top.map(t => [t.name, t.value]), [['bob', 20], ['ann', 12]]);
  for (const [b, v] of [['gauntlet', 9999], ['gauntlet', 'x'], ['warlord', 1], ['warlord', 1e9], ['nope', 5], ['__proto__', 5]]) await assert.rejects(() => send(b, v, 'ann')); await assert.rejects(() => get('api/slimo/boards?board=constructor'));
  await send('warlord', 80, 'ann'); await post('internal/score', { players: ['ann', 'ghost'], board: 'warlord', value: 80 }); await post('internal/score', { players: ['bob'], board: 'warlord', value: 61.26 }); top = (await (await get('api/slimo/boards?board=warlord')).json()).top; assert.deepEqual(top.map(t => [t.name, t.value, t.sure]), [['bob', 61.3, true], ['ann', 80, true]]); db.close();
});
test('an old 3.1 save loads without losing anything', () => {
  const old = S.freshSave(); for (const k of ['muts', 'soul', 'pet', 'cores', 'counts', 'times', 'board', 'folk']) delete old.world[k]; old.coins = 4321; old.world.level = 17; old.world.kills = 800; old.world.bosses = { brigand: 2 }; const s = S.readSave(JSON.parse(JSON.stringify(old))); assert.equal(s.coins, 4321); assert.equal(s.world.level, 17); assert.deepEqual(s.world.muts, {}); assert.equal(s.world.cores, 0); assert.deepEqual(L.owed(s.world.muts, 17), [5, 10, 15]); assert.ok(L.progress(s) > L.progress(S.freshSave()));
});
