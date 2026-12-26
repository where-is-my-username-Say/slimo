import test from 'node:test';
import assert from 'node:assert/strict';
import './slimo-bakery.js'; import './slimo-meadow-combat.js';
import './slimo-network.js';
import './slimo-wilds-sets.js'; import './slimo-isle-sets.js'; import './slimo-recipes.js'; import './slimo-gear.js';
import './slimo-legend.js';
import './slimo-secrets.js'; import './slimo-plays.js'; import './slimo-fights.js'; import './slimo-story.js';import './slimo-coral.js'; import './slimo-candy.js'; import './slimo-carnival.js'; import './slimo-clock.js'; import './slimo-sky.js'; import './slimo-dark.js'; import './slimo-wilds.js'; import './slimo-spice-wreck.js'; import './slimo-salt-honey.js'; import './slimo-canyon-bamboo.js'; import './slimo-thunder-temple.js'; import './slimo-tall-lands.js'; import './slimo-maestro.js'; import './slimo-seas.js'; import './slimo-boss.js';import './slimo-paths.js'; import './slimo-ascend.js';
import './slimo-beasts.js';
import './slimo-auto.js'; import './slimo-realm.js';
import './slimo-solo.js';
const W = globalThis.SlimoWorld, R = globalThis.SlimoRealm, X = globalThis.SlimoSecrets, S = globalThis.SlimoSolo;
const seeded = (s = 7) => () => (s = (s * 16807) % 2147483647) / 2147483647;
function world(count = 1, level = 12) {
  const players = new Map(), realm = new R.Realm(players, seeded()); for (let id = 1; id <= count; id++) { const p = { id, joined: true, name: 'p' + id, color: 0, ranks: {}, hero: R.cleanHero({ level }), x: 0, z: 18, r: 0, vx: 0, vz: 0, kx: 0, kz: 0, vy: 0, air: 0, en: 0, dash: 0, dashTime: 0, stun: 0, attack: '', attackTime: 0, duration: 0, contactTime: 0, emote: 0, emoteAge: 0, aim: 0, ready: true, inputAt: Date.now(), actions: {} }; realm.prepare(p); players.set(id, p); }
  const run = (seconds, each) => { for (let i = 0; i < Math.round(seconds * 20); i++) { for (const p of players.values()) p.inputAt = Date.now(); each?.(); realm.tick(.05); } }, p = players.get(1), go = (o, gap = 2.2, q = p) => { const s = W.nearestWalkable(o.x + Math.sin(o.yaw || 0) * gap, o.z + Math.cos(o.yaw || 0) * gap, .6); q.x = s.x; q.z = s.z; q.aim = q.r = Math.atan2(o.x - q.x, o.z - q.z); };
  return { realm, players, p, run, go };
}
test('eight shrines, four cracked walls and twelve dens stand on free ground you can walk to', () => {
  assert.equal(W.shrines.length, 8); assert.equal(W.secrets.length, 4); assert.equal(W.dens.length, 12); assert.equal(new Set(W.shrines.map(s => s.zone)).size, 6); assert.equal(X.quirkIds.length, 8); for (const look of ['nook', 'fall', 'wood']) assert.ok(W.shrines.some(s => s.look === look));
  // A flood from the first road finds every one of them.
  const seen = new Set(), todo = [[0, 18]], key = (x, z) => x + ',' + z; seen.add(key(0, 18)); while (todo.length) { const [x, z] = todo.pop(); for (const [a, b] of [[2, 0], [-2, 0], [0, 2], [0, -2]]) { const k = key(x + a, z + b); if (seen.has(k) || !W.isPositionWalkable(x + a, z + b, .7)) continue; seen.add(k); todo.push([x + a, z + b]); } }
  for (const s of [...W.shrines, ...W.secrets, ...W.dens]) { let ok = false; for (let a = -3; a <= 3 && !ok; a++) for (let b = -3; b <= 3 && !ok; b++) { const x = Math.round(s.x / 2) * 2 + a, z = Math.round(s.z / 2) * 2 + b; if (seen.has(key(x, z)) && Math.hypot(x - s.x, z - s.z) < 4.4) ok = true; } assert.ok(ok, s.kind + ' ' + s.id); assert.equal(W.landAt(s.x, s.z).id, s.zone); }
});
test('a shrine blesses whoever stands close, for two minutes', () => {
  const w = world(), s = W.shrines[0]; w.realm.receive(w.p, { t: 'shrine', id: s.id }); assert.equal(w.p.quirk, ''); w.go(s); w.realm.receive(w.p, { t: 'shrine', id: s.id }); assert.equal(w.p.quirk, X.quirkOf(s.id)); assert.ok(w.realm.takeMail().some(q => q.msg.t === 'shrine' && q.msg.id === s.id)); assert.deepEqual(w.realm.view(w.p).q, [[1, 0, X.BLESS]]);
  w.realm.receive(w.p, { t: 'shrine', id: s.id }); assert.ok(w.realm.takeMail().some(q => q.msg.t === 'nope')); w.realm.monsters = []; w.realm.time += X.BLESS + 1; w.realm.tickHero(w.p, .05); assert.equal(w.p.quirk, ''); assert.equal(w.realm.view(w.p).q.length, 0); for (const bad of [99, NaN, -1]) w.realm.receive(w.p, { t: 'shrine', id: bad });
});
test('the blessings change what they say', () => {
  const bless = id => { const w = world(); w.p.quirk = id; w.p.quirkUntil = w.realm.time + 100; return w; }, beast = w => { const m = w.realm.monsters.find(m => m.rank === 'normal' && !m.node.guard); w.realm.monsters = [m]; m.maxHp = m.hp = 1e6; m.atk = 0; const s = W.nearestWalkable(m.x, m.z + 2, .8); w.p.x = s.x; w.p.z = s.z; return m; };
  { const a = bless('giant'), b = world(), ma = beast(a), mb = beast(b); ma.def = mb.def; const x = a.realm.strike(a.p, ma, 40), y = b.realm.strike(b.p, mb, 40); assert.ok(x > y * 1.12, x + ' ' + y); } { const w = bless('tiny'); beast(w); w.realm.tickHero(w.p, .05); assert.ok(w.p.pace > 1.15); }
  { const w = bless('coins'); const before = w.realm.drops.length; w.realm.drop(w.p, w.p.x, w.p.z, 100, 'normal'); assert.equal(w.realm.drops.slice(before).reduce((n, d) => n + d.coins, 0), 120); } { const w = bless('hens'); beast(w); w.p.hp = 50; w.realm.tickHero(w.p, 1); assert.ok(w.p.hp > 50); }
  { const w = bless('bounce'); beast(w); w.p.vx = 5; w.p.wasUp = true; w.p.air = 0; w.realm.tickHero(w.p, .05); assert.ok(w.p.vy > 5); } { const w = bless('hot'); beast(w); w.p.vx = 5; w.realm.tickHero(w.p, .05); assert.ok(w.realm.fields.some(f => f.kind === 'fire')); } { const w = bless('disco'), m = beast(w); let danced = 0; for (let i = 0; i < 80; i++) { m.stun = 0; w.realm.strike(w.p, m, 1); if (m.stun > 1) danced++; } assert.ok(danced > 2 && danced < 30, String(danced)); }
  { const w = world(); w.go(W.shrines[4]); w.realm.receive(w.p, { t: 'shrine', id: 5 }); assert.equal(w.p.quirk, 'twin'); assert.equal(w.realm.clones.filter(c => c.twin).length, 1); }
});
test('three slaps open a cracked wall, everyone near gets treasure, and it closes again later', () => {
  const w = world(2), c = W.secrets[0], other = w.players.get(2); w.realm.monsters = []; w.go(c, 2.4); w.go(c, 4, other); w.realm.drops = []; let n = 0; w.run(4, () => { if (!w.p.attack && n < 3) { w.go(c, 2.4); if (w.realm.startMove(w.p, 'slap')) n++; } }); assert.equal(n, 3); const mail = w.realm.takeMail(); assert.equal(mail.filter(q => q.msg.t === 'secret').length, 2); assert.equal(w.realm.view(w.p).w.find(q => q[0] === 1)[1], X.HITS);
  assert.ok(w.realm.drops.some(d => d.gear?.r >= 2) || mail.some(q => q.msg.t === 'gear' || q.msg.t === 'loot')); const crack = w.realm.cracks[0]; assert.equal(crack.hits, 0); w.realm.resolve(w.p); w.realm.time += X.REBUILD + 1; assert.equal(w.realm.view(w.p).w.find(q => q[0] === 1)[1], 0);
});
test('a runaway chest sits still, runs when you come close, and pays when it is caught', () => {
  const w = world(), d = W.dens[0], s = W.nearestWalkable(d.x + 22, d.z, .8); w.realm.nextEvent = 1e9; w.p.x = s.x; w.p.z = s.z; w.p.inv = 1e9; w.realm.monsters = []; w.run(1.2); const m = w.realm.monsters.find(m => m.kind === 'mimic' && m.den === 1); assert.ok(m); const x = m.x, z = m.z; w.realm.monsters = [m]; w.realm.dens.forEach(q => { if (q.id !== 1) q.back = 1e9; }); w.run(2); assert.equal(Math.hypot(m.x - x, m.z - z), 0); assert.equal(w.realm.view(w.p).y.length, 0);
  const n = W.nearestWalkable(d.x + 4, d.z, .8); w.p.x = n.x; w.p.z = n.z; w.run(2); assert.ok(m.awake); assert.ok(Math.hypot(m.x - x, m.z - z) > 3); assert.deepEqual(w.realm.view(w.p).y, [m.id]); w.realm.drops = []; m.hitBy.set(1, m.maxHp); m.hp = 0; w.realm.slay(m, w.p); assert.ok(w.realm.takeMail().some(q => q.msg.t === 'mimic')); assert.ok(w.realm.drops.some(q => q.gear) && w.realm.drops.some(q => q.coins)); w.run(3); assert.ok(!w.realm.monsters.some(m => m.den === 1));
});
test('found secrets are kept in the save, and only real ones', () => {
  const save = S.freshSave(); save.world.found = { shrines: [3, 3, 1, 99, 'x'], walls: [2, 7], mimics: 4 }; assert.deepEqual(S.readSave(save).world.found, { shrines: [1, 3], walls: [2], mimics: 4 }); delete save.world.found; assert.deepEqual(S.readSave(save).world.found, { shrines: [], walls: [], mimics: 0 });
});
