// "Save your chicken!": the rules of the story.
import test from 'node:test';
import assert from 'node:assert/strict';
import './slimo-bakery.js'; import './slimo-world.js'; import './slimo-network.js'; import './slimo-air-combat.js'; import './slimo-combat-core.js'; import './slimo-gear.js'; import './slimo-legend.js'; import './slimo-secrets.js'; import './slimo-plays.js'; import './slimo-fights.js'; import './slimo-story.js';import './slimo-boss.js';import './slimo-ascend.js'; import './slimo-beasts.js'; import './slimo-realm.js';
const W = globalThis.SlimoWorld, R = globalThis.SlimoRealm, S = globalThis.SlimoStory, C = W.castle, far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), all = Object.fromEntries(S.minds.map(m => [m.id, 1]));
const seeded = (s = 7) => () => (s = (s * 16807) % 2147483647) / 2147483647;
function world(save = {}) {
  const players = new Map(), realm = new R.Realm(players, seeded()), p = { id: 1, joined: true, name: 'p1', color: 0, ranks: {}, hero: R.cleanHero({ level: 36, ...save, st: S.mask(save) }), x: 0, z: 18, r: 0, vx: 0, vz: 0, kx: 0, kz: 0, vy: 0, air: 0, en: 0, dash: 0, dashTime: 0, stun: 0, attack: '', attackTime: 0, duration: 0, contactTime: 0, emote: 0, emoteAge: 0, aim: 0, ready: true, hasInput: true, ix: 0, iz: 0, inputAt: Date.now(), actions: {} };
  realm.prepare(p); players.set(1, p); realm.nextEvent = 1e9; const told = [], tell = realm.tell.bind(realm); realm.tell = (q, m) => { told.push(m); tell(q, m); }; const run = (seconds, each) => { for (let i = 0; i < Math.round(seconds * 20); i++) { p.inputAt = Date.now(); if (each?.(i) === false) return; realm.tick(.05); } }; return { realm, p, run, told };
}
const put = (p, q) => Object.assign(p, { x: q.x, z: q.z, vx: 0, vz: 0, kx: 0, kz: 0 });
test('the story goes from mind to mind, to the workbench, the mix, the castle and the end', () => {
  const hero = { level: 36, bosses: {}, story: {} }, seen = []; for (const m of S.minds) { const n = S.next(hero); seen.push(n.k + ':' + (n.id || '')); if (n.k === 'bench') { hero.story.tool = true; } hero.bosses[m.id] = 1; }
  assert.deepEqual(seen, ['mind:brigand', 'mind:abomination', 'mind:necromancer', 'mind:commander', 'mind:mage', 'bench:']); hero.story.tool = true; assert.equal(S.next(hero).k, 'mix'); hero.story.final = true; for (const h of S.hall) { assert.equal(S.next(hero).id, h.id); hero.bosses[h.id] = 1; } assert.equal(S.next(hero).k, 'end'); hero.story.end = 'stay'; assert.equal(S.next(hero).k, 'done');
  assert.equal(S.next({ level: 1, bosses: {} }).ready, false); assert.equal(S.next({ level: 4, bosses: {} }).ready, true);
});
test('a save cannot skip ahead, and junk is dropped', () => {
  assert.deepEqual(S.clean({ seen: ['a', 'a', '<b>', 5], tool: 1, final: 1, end: 'x' }), { seen: ['a'], tool: true, final: true, house: false, end: '' }); assert.equal(S.clean({ final: true }).final, false); assert.equal(S.mask({ bosses: {}, story: { tool: true, final: true } }), 0); assert.equal(S.spits(S.mask({ bosses: all, story: { tool: true, final: true } })), 'final');
  assert.equal(S.spits(S.mask({ bosses: { abomination: 1 } })), 'fire'); assert.equal(S.spits(S.mask({ bosses: { abomination: 1, necromancer: 1 } })), 'turns'); assert.equal(S.spits(S.mask({ bosses: { necromancer: 1 } })), 'ice');
});
test('the castle can be walked from the mountains to the throne, and nothing else out there can', () => {
  for (let s = 262; s < 413; s += 1) { const q = C.at(s); assert.ok(W.isPositionWalkable(q.x, q.z, .9), 's ' + s); assert.ok(Math.abs(q.x) < 327 && Math.abs(q.z) < 327); } for (const t of [-18, 18]) assert.equal(C.inside(C.at(334, t).x, C.at(334, t).z, .9), false); assert.equal(W.isPositionWalkable(C.at(425).x, C.at(425).z, .9), false);
  const far0 = C.at(268); assert.ok(W.isPositionWalkable(far0.x, far0.z, 1)); const q = C.along(C.at(300, 5).x, C.at(300, 5).z); assert.ok(Math.abs(q.s - 300) < 1e-9 && Math.abs(q.t - 5) < 1e-9);
});
test('every gate holds you until its time has come', () => {
  const full = { level: 36, bosses: { ...all }, story: { tool: true, final: true } }, reach = save => { const { realm, p, run } = world(save); realm.tickHall = () => {}; put(p, C.at(270)); run(16, () => { p.hp = p.maxHp; p.ix = -.7071; p.iz = -.7071; }); return C.along(p.x, p.z).s; };
  assert.ok(reach({ level: 36, bosses: {} }) < C.gates[0]); assert.ok(reach({ level: 36, bosses: all, story: { tool: true } }) < C.gates[0]); let last = C.gates[0]; for (const [i, h] of S.hall.entries()) { const s = reach(full); assert.ok(s > last && (i > 2 || s < C.gates[i + 1]), h.id + ' ' + s); last = C.gates[i + 1] || 0; full.bosses[h.id] = 1; }
});
test('each castle boss waits in its own yard, stays there, and says who it was when it falls', () => {
  const save = { level: 36, bosses: { ...all }, story: { tool: true, final: true } }; for (const [i, h] of S.hall.slice(0, 3).entries()) { const { realm, p, run, told } = world(save), y = C.stages[i]; put(p, C.at(y.s - 9)); run(1.5, () => { p.hp = p.maxHp; p.inv = 0; }); const m = realm.monsters.find(m => m.hall === i + 1); assert.equal(m.kind, h.id); let out = 0; run(12, () => { p.hp = p.maxHp; p.stun = 0; out = Math.max(out, far(m, y)); }); assert.ok(out <= y.r + 1, h.id + ' ' + out); m.hp = 1; m.hitBy.set(1, m.maxHp); realm.strike(p, m, 9999); assert.ok(told.some(q => q.t === 'story' && q.s === 'mind' && q.id === h.id)); assert.ok(told.some(q => q.t === 'gain' && q.kind === h.id)); save.bosses[h.id] = 1; }
});
test('the Dark Lord is huge, until the shadow bursts and only a rat is left', () => {
  const save = { level: 36, bosses: { ...all, paladin: 1, elf: 1, champion: 1 }, story: { tool: true, final: true } }, { realm, p, run, told } = world(save); put(p, C.at(C.stages[3].s - 9)); run(1.5, () => { p.hp = p.maxHp; }); const m = realm.monsters.find(m => m.hall === 4); assert.equal(m.kind, 'ratking'); const big = m.size; m.hp = m.maxHp * .41; realm.strike(p, m, 200); run(.1); if (m.kind === 'ratking') realm.strike(p, m, 9999); assert.equal(m.kind, 'ratling'); assert.ok(m.size < big / 3); assert.ok(told.some(q => q.s === 'reveal')); const life = m.hp; realm.strike(p, m, 500); assert.equal(m.hp, life);
  run(6.5, () => { p.hp = p.maxHp; }); realm.strike(p, m, 50); assert.ok(m.hp < life); m.hp = 1; m.hitBy.set(1, m.maxHp); realm.strike(p, m, 9999); assert.ok(m.hp <= 0); assert.ok(told.some(q => q.t === 'gain' && q.kind === 'ratking')); assert.ok(told.some(q => q.s === 'mind' && q.id === 'ratking'));
});
test('fire burns, ice slows, two in turn, and the final spit does it all', () => {
  const spit = (bosses, story) => { const { realm, p, run } = world({ level: 36, bosses, story }); realm.camps = []; realm.tickLand = () => {}; const m = realm.monsters.find(m => m.kind === 'boar' && m.rank === 'normal'); realm.monsters = [m]; m.hp = m.maxHp = 1e6; m.stun = 99; put(p, W.nearestWalkable(m.x, m.z - 6, 1)); let slow = 0; const kinds = []; for (let n = 0; n < 4; n++) { p.aim = p.r = Math.atan2(m.x - p.x, m.z - p.z); m.slow = 0; realm.press(p, 'spit'); run(1, () => { slow = Math.max(slow, m.slow); for (const q of realm.bullets) if (q.wet && !q.was) { q.was = 1; kinds.push((q.fire ? 'f' : '') + (q.frost ? 'i' : '')); } p.stun = 0; p.hp = p.maxHp; }); } run(2); return { slow, hurt: 1e6 - m.hp, kinds: [...new Set(kinds)].sort().join() }; };
  const none = spit({}, {}), fire = spit({ abomination: 1 }, {}), ice = spit({ necromancer: 1 }, {}), two = spit({ abomination: 1, necromancer: 1 }, {}), end = spit(all, { tool: true, final: true }); assert.equal(none.kinds, ''); assert.equal(none.slow, 0); assert.equal(fire.kinds, 'f'); assert.equal(ice.kinds, 'i'); assert.equal(two.kinds, 'f,i'); assert.equal(end.kinds, 'fi'); assert.ok(fire.hurt > none.hurt * 1.3); assert.ok(ice.slow > 1); assert.ok(end.hurt > fire.hurt * 1.1);
});
test('after the end three freed slimes walk with you and fight', () => {
  const save = { level: 36, bosses: { ...all, paladin: 1, elf: 1, champion: 1, ratking: 1 }, story: { tool: true, final: true, end: 'home' } }, { realm, p, run } = world(save); realm.camps = []; realm.tickLand = () => {}; const m = realm.monsters.find(m => m.node.zone === 'meadow' && m.rank === 'normal'); put(p, W.nearestWalkable(m.x - 6, m.z, 1)); let seen = 0; const strike = realm.strike.bind(realm); realm.strike = (q, o, n, x) => { if (x?.friend) seen++; return strike(q, o, n, x); }; run(12, () => { p.hp = p.maxHp; }); assert.equal(realm.view(p).fr.length, 3); assert.ok(seen > 4, 'hits ' + seen); put(p, { x: 0, z: 20 }); run(.2); assert.equal(realm.view(p).fr, undefined);
});
test('only the Owner can watch the films again, and nothing else is heard while one plays', async () => {
  const { readFileSync } = await import('node:fs'), read = f => readFileSync(new URL(f, import.meta.url), 'utf8'), ui = read('./slimo-story-ui.js'), from = ui.indexOf('owner = () =>'), make = new Function('slimoAccount', 'const ' + ui.slice(from, ui.indexOf(';', from)) + '; return owner();');
  assert.equal(make(null), false); assert.equal(make({ username: 'x', atomic: true, beatenOwner: true }), false); assert.equal(make({ username: 'x', owner: true }), true); assert.match(ui, /function replay\(name\) \{ if \(!owner\(\)/);
  assert.match(read('./slimo-game.js'), /SlimoCinema\?\.deaf\) return false/); assert.match(read('./slimo-soundscape.js'), /!document\.hidden && !film/);
});
