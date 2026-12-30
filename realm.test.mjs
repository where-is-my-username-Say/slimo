import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import './slimo-bakery.js'; import './slimo-meadow-combat.js';
import './slimo-network.js';
import './slimo-wilds-sets.js'; import './slimo-isle-sets.js'; import './slimo-recipes.js'; import './slimo-gear.js';
import './slimo-legend.js';
import './slimo-secrets.js'; import './slimo-plays.js'; import './slimo-fights.js'; import './slimo-story.js';import './slimo-coral.js'; import './slimo-candy.js'; import './slimo-carnival.js'; import './slimo-clock.js'; import './slimo-sky.js'; import './slimo-dark.js'; import './slimo-wilds.js'; import './slimo-spice-wreck.js'; import './slimo-salt-honey.js'; import './slimo-canyon-bamboo.js'; import './slimo-thunder-temple.js'; import './slimo-tall-lands.js'; import './slimo-tale.js'; import './slimo-maestro.js'; import './slimo-seas.js'; import './slimo-boss.js';import './slimo-paths.js'; import './slimo-ascend.js';
import './slimo-beasts.js';
import './slimo-auto.js'; import './slimo-realm.js';
const W = globalThis.SlimoWorld, R = globalThis.SlimoRealm, read = f => readFileSync(new URL(f, import.meta.url), 'utf8');
const seeded = (s = 7) => () => (s = (s * 16807) % 2147483647) / 2147483647;
function world(hero = {}, count = 1) {
  const players = new Map(), realm = new R.Realm(players, seeded());
  for (let id = 1; id <= count; id++) { const p = { id, joined: true, name: 'p' + id, color: 0, ranks: {}, hero: R.cleanHero({ level: 1, ...hero }), x: 0, z: 18, r: 0, vx: 0, vz: 0, kx: 0, kz: 0, vy: 0, air: 0, en: 0, dash: 0, dashTime: 0, stun: 0, attack: '', attackTime: 0, duration: 0, contactTime: 0, emote: 0, emoteAge: 0, aim: 0, ready: true, inputAt: Date.now(), actions: {} }; realm.prepare(p); players.set(id, p); }
  const run = (seconds, each) => { for (let i = 0; i < seconds * 20; i++) { for (const p of players.values()) p.inputAt = Date.now(); each?.(); realm.tick(.05); } };
  const meet = (m, gap = 2, p = players.get(1)) => { const s = W.nearestWalkable(m.x, m.z + gap, .8); p.x = s.x; p.z = s.z; p.aim = p.r = Math.atan2(m.x - p.x, m.z - p.z); return p; };
  return { realm, players, p: players.get(1), run, meet, pick: (rank, zone = 'meadow') => { const open = m => { let n = 0; for (let i = 0; i < 12; i++) for (const d of [2, 4, 6, 9]) if (W.isPositionWalkable(m.x + Math.sin(i * .524) * d, m.z + Math.cos(i * .524) * d, .8)) n++; return n; }; return realm.monsters.filter(m => m.rank === rank && m.node.zone === zone && !m.node.guard).sort((a, b) => rank === 'normal' ? open(b) - open(a) : 0)[0]; } /* the one with the most room round it */ };
}
Object.assign(globalThis.SlimoRealm.GROW, { hp: 0, atk: 0 }); // Growing monsters have a test of their own in balance.test.mjs.
test('nothing on the map overlaps, floats in water or blocks a road, and every spawn is free ground', () => {
  const solid = W.cover.filter(c => !/wall|bossrim|house|tower|shed|fence|temple|bigforge|pylon|soulpillar|water|^lava$|^basalt$|^ledge$|^minehill$|^shore$|^wayside$|^trade$|^yard$|^barrow$|^pitch$/.test(c.kind)); let hits = 0;
  for (let i = 0; i < solid.length; i++) for (let j = i + 1; j < solid.length; j++) if (Math.hypot(solid[i].x - solid[j].x, solid[i].z - solid[j].z) < solid[i].r + solid[j].r - 1e-6) hits++;
  assert.equal(hits, 0); for (const c of W.cover) if (c.kind !== 'yard' && c.kind !== 'wall') assert.ok(!W.yard.near(c.x, c.z, c.r - .1), c.kind + ' stands in the yard'); // The fence of the yard is a row of circles, like a wall.
  for (const road of W.roads) for (const p of road.points) assert.ok(W.isPositionWalkable(p.x, p.z, 1.2));
  for (const n of W.nodes) assert.ok(W.isPositionWalkable(n.x, n.z, 1.4) && !W.inTown(n.x, n.z));
  assert.ok(W.isPositionWalkable(W.spawn.x, W.spawn.z, 2)); for (const n of W.npcs) assert.ok(W.inTown(n.x, n.z));
  const t = W.trees[0]; assert.equal(W.isPositionWalkable(t.x, t.z, 0), false); const free = W.nearestWalkable(t.x, t.z, 1); assert.ok(W.isPositionWalkable(free.x, free.z, 1));
});
test('damage follows the formula: power times combo, minus 65% of defence, within 8%, never below 1', () => {
  for (const [power, combo, def] of [[40, 1.3, 20], [11, 1, 3], [5, 1, 60]]) { const base = Math.max(1, Math.round(power * combo - def * .65)); for (const roll of [0, .5, 1]) { const n = R.finalDamage(power, combo, def, roll); assert.ok(n >= Math.max(1, Math.floor(base * .92)) && n <= Math.ceil(base * 1.08)); } }
});
test('no single hit can kill: normal enemies need 4 or more, elites 13, bosses 45', () => {
  const { realm, p, pick } = world({ level: 36, relics: { power: 5, luck: 5 } }); p.x = 90; p.z = 0;
  for (const [rank, least] of [['normal', 4], ['elite', 13], ['boss', 45]]) { const m = pick(rank); let n = 0; while (m.hp > 0 && n < 999) { realm.strike(p, m, 9999); n++; } assert.ok(n >= least, rank + ' ' + n); }
});
// Bypasses the tree rules so one skill can be tested alone.
const knows = (w, skills) => { w.p.hero.skills = skills; w.realm.fit(w.p); w.p.hp = w.p.maxHp; return w; };
test('a combo finisher needs the right pair inside 2.5 seconds', () => {
  for (const [gap, expected] of [[.2, true], [3, false]]) {
    const { realm, p, run, meet, pick } = knows(world({ level: 6 }), { lasso: 1, spin: 1 }), m = pick('normal'); m.maxHp = m.hp = 900; meet(m, 3); assert.equal(realm.useSkill(p, 'lasso', m).ok, true); run(gap); p.stun = 0; p.hp = p.maxHp; meet(m, 3); assert.equal(realm.useSkill(p, 'spin', m).ok, true); run(1.6);
    const combo = realm.takeFx().find(e => e.type === 'combo'); assert.equal(!!combo, expected); if (combo) { assert.equal(combo.name, 'Reel and Reap'); assert.ok(combo.hit > 0); assert.ok(realm.drops.length > 0 || realm.takeMail().some(q => q.msg.t === 'loot')); }
  }
});
test('every skill works at every rank, respects its recharge and leaves nobody stuck', () => {
  const calm = ['mega', 'shadetwin']; // The twin only repeats your slaps.
  for (const id of R.skillIds) for (const rank of [1, 2, 3]) {
    const w = knows(world({ level: 10 }), { [id]: rank }), { realm, p, run, meet, pick } = w, m = pick('normal'); m.maxHp = m.hp = 5000; meet(m, 3); p.hp = p.maxHp * .5; const life = p.hp; let low = 5000; if (id === 'garden') m.atk = 0; // only the healing counts here
    assert.equal(realm.useSkill(p, id, m).ok, true, id); assert.equal(realm.useSkill(p, id, m).ok, false); run(id === 'bubble' ? 8 : 4.5, () => { low = Math.min(low, m.hp); if (id !== 'garden') p.hp = p.maxHp; if (m.state === 'return') m.state = 'chase'; if (id === 'seedpod') m.stun = 1; /* plants stay where they grow */ meet(m, 2.2); });
    if (id === 'garden') assert.ok(p.hp > life); if (!calm.includes(id)) assert.ok(low < 5000, id + rank); assert.ok(W.isPositionWalkable(p.x, p.z, .3), id + ' left you on free ground'); assert.ok(p.beam === null && !p.leap, id);
  }
});
test('skills can be tried in town but hurt nobody there', () => { const { realm, p, run } = knows(world(), { meteor: 1 }); assert.equal(realm.useSkill(p, 'meteor').ok, true); run(2); assert.ok(W.isPositionWalkable(p.x, p.z, .3)); assert.equal(realm.monsters.every(m => m.hp === m.maxHp), true); });
test('the tree: 11 branches of 7, every path can be finished, and rules are enforced', () => {
  assert.equal(R.treeIds.length, 77); assert.equal(R.skillIds.length, 44); for (const b of Object.keys(R.branches)) assert.equal(R.treeIds.filter(id => R.tree[id].branch === b).length, 7);
  const h = { level: 36, skills: {} }; assert.notEqual(R.blocked(h, 'mega'), ''); assert.notEqual(R.blocked(h, 'wave'), '');
  for (let i = 0; i < 21; i++) { const id = R.treeIds.find(id => R.tree[id].branch === 'blade' && !R.blocked(h, id)); assert.ok(id); h.skills[id] = (h.skills[id] || 0) + 1; } assert.equal(R.spent(h, 'blade'), 21); assert.equal(R.points(h), 15); assert.deepEqual(R.cleanHero(h).skills, h.skills);
  for (const pair of Object.keys(R.combos)) for (const id of pair.split('>')) assert.ok(R.skills[id], id);
});
test('passives do what they say', () => {
  const hit = (skills, setup) => { const { realm, p, meet, pick } = knows(world({ level: 10 }), skills), m = pick('normal'); m.maxHp = m.hp = 9000; meet(m, 2); setup?.(m); let n = 0; realm.random = () => .5; for (let i = 0; i < 20; i++) n += realm.strike(p, m, 40); return n; };
  assert.ok(hit({ sticky: 3 }, m => { m.slow = 5; }) > hit({}, m => { m.slow = 5; }) * 1.15); assert.equal(knows(world(), { bigheart: 3 }).p.maxHp, 236); assert.ok(hit({ edge: 3 }) > hit({}) * 1.2); assert.ok(hit({ doom: 3 }, m => { m.hp = 3000; }) > hit({}, m => { m.hp = 3000; }) * 1.4);
  const { realm, p, meet, pick } = knows(world(), { gasp: 1 }), m = pick('normal'); meet(m, 3); realm.wound(p, 9999, m); assert.ok(p.hp > 0); p.inv = 0; realm.wound(p, 9999, m); assert.equal(p.hp, 0);
});
test('the goo shield takes the blow, then bursts; draining heals', () => {
  const { realm, p, run, meet, pick } = knows(world({ level: 5 }), { bubble: 1, drain: 1 }), m = pick('normal'); m.maxHp = m.hp = 5000; meet(m, 2); assert.equal(realm.useSkill(p, 'bubble').ok, true); assert.ok(p.ward > 20); const life = p.hp; realm.wound(p, 12, m); assert.equal(p.hp, life); p.inv = 0; realm.wound(p, 60, m); assert.ok(p.ward === 0 && m.hp < 5000 && p.hp > 0);
  p.hp = p.maxHp * .4; p.stun = 0; const low = p.hp; meet(m, 3); assert.equal(realm.useSkill(p, 'drain', m).ok, true); assert.ok(p.hp > low); run(.1);
});
test('chests open once, pay everyone close by, and come back later', () => {
  const { realm, p, run } = world({ level: 4 }), c = realm.chests[0]; realm.monsters.length = 0; p.x = c.x; p.z = c.z; realm.tick(.05); assert.ok(c.back > 200); assert.ok(realm.drops.some(d => d.coins > 0)); assert.ok(realm.takeMail().some(q => q.msg.t === 'chest')); assert.equal(realm.view(p).b.includes(c.id), false); c.back = 0; p.x += 10; realm.tick(.05); assert.equal(realm.view(p).b.includes(c.id), true); void run;
  assert.equal(W.chests.length, 87); for (const q of W.chests) assert.ok(W.isPositionWalkable(q.x, q.z, 1) && !W.inTown(q.x, q.z));
});
test('golden slimes run and pay, swarms end, and neither starts in the city', () => {
  const { realm, p, run } = world({ level: 8 }), z = W.zones[0]; realm.nextEvent = 0; p.x = 0; p.z = 18; run(1); assert.equal(realm.monsters.some(m => m.summoned < 0), false);
  for (const odds of [.1, .9]) { const at = W.nearestWalkable(z.x + 12, z.z + 12, 1); p.x = at.x; p.z = at.z; realm.monsters = []; realm.later = []; realm.swarm = null; const was = realm.random; realm.random = () => odds; realm.nextEvent = 0; p.lastHit = realm.time; realm.tick(.05); realm.random = was; if (odds < .5) { const g = realm.monsters.find(m => m.kind === 'golden'); assert.ok(g); run(3, () => { p.hp = p.maxHp; }); g.hp = 1; p.x = g.x - 1; p.z = g.z; realm.drops = []; g.hitBy.set(1, 999); realm.strike(p, g, 50); assert.ok(realm.drops.some(d => d.gear && d.gear.r >= 2)); }
    else { assert.ok(realm.swarm); run(20, () => { p.hp = p.maxHp; for (const m of realm.monsters) if (m.swarm && m.hp > 0) { m.hp = 1; realm.strike(p, m, 50); } }); assert.equal(realm.swarm, null); assert.ok(realm.takeMail().some(q => q.msg.t === 'swarm')); } }
});
test('travel takes you to the edge of a zone or home, but not out of a fight', () => {
  const { realm, p } = world({ level: 8 }); for (const z of W.zones) { p.lastHit = -99; realm.receive(p, { t: 'travel', to: z.id }); const d = Math.hypot(p.x - z.x, p.z - z.z); assert.ok(d < z.r * 1.15 && W.isPositionWalkable(p.x, p.z, .9), z.id + d); } p.lastHit = realm.time; realm.receive(p, { t: 'travel', to: 'town' }); assert.ok(!W.inTown(p.x, p.z)); p.lastHit = -99; realm.receive(p, { t: 'travel', to: 'town' }); assert.ok(W.inTown(p.x, p.z));
});
test('every monster has a body to draw, a home and an attack that can hurt', () => {
  const view = read('./slimo-land-view.js') + read('./slimo-beasts-view.js') + read('./slimo-seas-view.js') + read('./slimo-coral-view.js') + read('./slimo-candy-view.js') + read('./slimo-carnival-view.js') + read('./slimo-clock-view.js') + read('./slimo-sky-view.js') + read('./slimo-dark-view.js'); for (const id of R.kindIds) if (R.kinds[id].move !== 'boss') assert.match(view, new RegExp('\\n    \'?' + id + '\'?\\('), id); assert.equal(new Set(Object.values(R.roster).flat()).size, 127);
  for (const id of Object.values(R.roster).flatMap(l => l.slice(0, R.KINDS))) { let hurt = 0; for (let go = 0; go < 4 && !hurt; go++) { const { realm, p, run, meet } = world({ level: 20 }), room = m => { let n = 0; for (let i = 0; i < 12; i++) for (const d of [3, 6, 9]) if (W.isPositionWalkable(m.x + Math.sin(i * .524) * d, m.z + Math.cos(i * .524) * d, .8)) n++; return n; }, m = realm.monsters.filter(m => m.kind === id).sort((a, b) => room(b) - room(a)).at(go); if (!m) break; realm.monsters = [m]; meet(m, 3); p.hp = p.maxHp; run(14, () => { hurt += p.maxHp - p.hp; p.hp = p.maxHp; m.hp = m.maxHp; m.state = m.state === 'return' ? 'chase' : m.state; if (id !== 'lostghost') meet(m, Math.hypot(p.x - m.x, p.z - m.z) > 7 ? 4 : Math.hypot(p.x - m.x, p.z - m.z)); else p.stun = 0; }); } assert.ok(hurt > 0, id + ' never hit'); }
});
test('a monster you drag too far walks home and heals to full', () => {
  const { realm, p, run, meet, pick } = world(), m = pick('normal'); meet(m, 2); realm.strike(p, m, 20); assert.equal(m.state, 'chase'); assert.ok(m.hp < m.maxHp);
  const far = W.nearestWalkable(m.node.x, m.node.z - 42, 1); p.x = far.x; p.z = far.z; Object.assign(m, W.nearestWalkable(m.node.x, m.node.z - 9, 1)); realm.tick(.05); realm.tick(.05); assert.equal(m.state, 'return'); assert.equal(realm.strike(p, m, 50), 0); run(12, () => { p.hp = p.maxHp; p.x = far.x; p.z = far.z; }); assert.equal(m.hp, m.maxHp); assert.equal(m.state, 'idle');
});
test('bosses change phase twice and call helpers', () => {
  const { realm, p, run, meet, pick } = world({ level: 10 }), m = pick('boss'); meet(m, 4); realm.strike(p, m, 5); const seen = new Set(); run(60, () => { p.hp = p.maxHp; if (m.hp > 0) realm.strike(p, m, 12); for (const e of realm.takeFx()) if (e.type === 'phase') seen.add(e.phase); });
  assert.deepEqual([...seen].sort(), [1, 2]);
});
test('everyone who helps gets the XP and their own coins; towns are safe', () => {
  const { realm, p, players, meet, pick } = world({ level: 3 }, 2), m = pick('normal'), q = players.get(2); meet(m, 2); meet(m, -2, q); while (m.hp > 0) { realm.strike(p, m, 20); realm.strike(q, m, 20); }
  const mail = realm.takeMail(); assert.deepEqual(mail.filter(x => x.msg.t === 'gain').map(x => x.to).sort(), [1, 2]); assert.deepEqual(new Set(realm.drops.map(d => d.to)), new Set([1, 2]));
  q.x = 0; q.z = 20; assert.equal(realm.wound(q, 50, m), false);
});
test('heroes sent by a client are cleaned before use', () => {
  const h = R.cleanHero({ level: 9999, skills: { lasso: 50, nope: 3, gravity: 2, pogo: -2, gulp: 3 }, relics: { power: 99 }, look: { hat: '<img>', aura: 'runes', skin: 2 } });
  assert.equal(h.level, R.LEVELS); assert.deepEqual(h.skills, { lasso: 5 }); assert.equal(h.relics.power, R.RELIC_MAX); assert.deepEqual(h.look, { aura: 'runes', skin: 2 });
  assert.ok(R.spent(R.cleanHero({ level: 2, skills: Object.fromEntries(R.treeIds.map(id => [id, 3])) })) <= 2);
});
// Runs the real room host and the real game codec together.
function host() {
  const game = read('./slimo-game.js'), wire = game.slice(game.indexOf('const ROOM_CAP ='), game.indexOf('let renderer;')); let clock = 0;
  const c = vm.createContext({ WORLD: W, SlimoRealm: R, SlimoNetwork: globalThis.SlimoNetwork, ArrayBuffer, DataView, Math, Number, Date, JSON, Map, Set, Event, EventTarget, MessageEvent, queueMicrotask, crypto, setTimeout, performance: { now: () => clock }, setInterval: () => 1, clearInterval() {}, ROOM_EMOTES: ['none', 'dance', 'sit', 'wave', 'spin', 'bounce'], actions: ['slap', 'spit', 'dash', 'nova', 'jump'] });
  vm.runInContext(wire + '\n' + read('./slimo-realm-net.js'), c); const Room = vm.runInContext('SlimoRealmNet.RealmRoom', c), room = new Room();
  return { room, run(ms) { for (let t = 0; t < ms; t += 50) { clock += 50; room.run(); } }, join(hero) { const box = [], seat = room.seat(d => box.push(d)); seat.take(JSON.stringify({ t: 'join', protocol: W.protocol, name: 'Pal', color: 1, hero })); return { seat, box, json: t => box.filter(d => typeof d === 'string').map(d => JSON.parse(d)).filter(m => !t || m.t === t) }; }, decode: d => { c.data = d; return vm.runInContext('decodeRoomState(data)', c); } };
}
test('a hosted world seats friends, shares looks, monsters and chat, and frees the seat again', () => {
  const h = host(), a = h.join({ level: 4, look: { hat: 'viking' } }), b = h.join({ level: 2, look: { aura: 'runes' } }); h.run(300);
  assert.equal(a.json('joined')[0].id, 1); assert.equal(b.json('joined')[0].id, 2); const list = a.json('roster').at(-1).roster; assert.deepEqual(list.map(p => [p.level, p.look.hat || p.look.aura]), [[4, 'viking'], [2, 'runes']]);
  const states = b.box.filter(d => typeof d !== 'string'); assert.ok(states.length >= 5); assert.equal(h.decode(states.at(-1)).players.length, 2); assert.ok(b.json('realm').length >= 2);
  a.seat.take(JSON.stringify({ t: 'chat', text: 'hi' })); assert.equal(b.json('chat')[0].text, 'hi'); b.seat.leave(); assert.equal(a.json('roster').at(-1).players, 1);
});
test('a hosted world refuses another version, pauses, and slows down only when you are alone', () => {
  const h = host(), old = []; h.room.seat(d => old.push(JSON.parse(d))).take(JSON.stringify({ t: 'join', protocol: 5 })); assert.equal(old[0].t, 'error');
  h.join({ level: 1 }); h.run(1000); const t = h.room.realm.time; h.room.paused = true; h.run(1000); assert.equal(h.room.realm.time, t); h.room.paused = false; h.room.pace = () => .15; h.run(1000); assert.ok(h.room.realm.time - t < .3); h.join({ level: 1 }); const u = h.room.realm.time; h.run(1000); assert.ok(h.room.realm.time - u > .9);
});
test('player health above 200 survives the trip to the browser', () => { const h = host(), a = h.join({ level: 36, relics: { vigor: 5 } }); h.run(200); const p = h.decode(a.box.filter(d => typeof d !== 'string').at(-1)).players[0]; assert.ok(p.hp > 450, p.hp); });
test('the catalogue holds the promised items, all with a 3D builder, and drops junk from saves', async () => {
  await import('./slimo-solo.js'); const S = globalThis.SlimoSolo, wardrobe = read('./slimo-wardrobe.js') + read('./slimo-closet.js') + read('./slimo-wares.js'), n = s => S.shelves[s].filter(i => i.id !== 'none').length;
  assert.ok(n('hat') >= 12 && n('hair') >= 8 && n('aura') >= 10 && n('face') >= 12 && n('finish') + n('trail') >= 8); assert.ok(['hat', 'hair', 'aura', 'face', 'finish', 'trail'].reduce((a, s) => a + n(s), 0) >= 40);
  for (const s of ['hair', 'face']) for (const i of S.shelves[s]) if (!['none', 'duck'].includes(i.id)) assert.match(wardrobe, new RegExp('\\b' + i.id + '\\(g\\)'), i.id);
});

// ------------------------------------------------------------ swords and armour
const G = globalThis.SlimoGear;
test('every piece of gear has numbers, a 3D model and a place in the bag, and nothing else has', () => {
  const art = read('./slimo-armory.js') + read('./slimo-arsenal.js') + read('./slimo-bossgear.js') + read('./slimo-isle-armory.js') + read('./slimo-coral-armory.js') + read('./slimo-candy-armory.js') + read('./slimo-carnival-armory.js') + read('./slimo-clock-armory.js') + read('./slimo-sky-armory.js') + read('./slimo-dark-armory.js') + read('./slimo-wilds-armory.js') + read('./slimo-salt-honey-armory.js') + read('./slimo-canyon-bamboo-armory.js') + read('./slimo-thunder-temple-armory.js') + read('./slimo-tall-armory.js') + read('./slimo-recipe-armory.js'); assert.ok(G.baseIds.length >= 36); for (const slot of G.slotIds) assert.ok(G.baseIds.filter(id => G.bases[id].slot === slot).length >= 6, slot);
  for (const id of G.baseIds) { assert.match(id, /^[a-z]{2,16}$/); assert.match(art, new RegExp('\\n    \'?' + id + '\'?\\('), id); const i = G.clean({ b: id, r: 4, l: 20 }), s = G.stats(i); assert.ok(Object.values(s).some(v => v > 0), id); assert.ok(G.score(i) > 0 && G.value(i) > 0 && G.price(i) > G.value(i) * 2); }
});
test('better rarity, higher level and every upgrade always improve an item', () => {
  for (const id of G.baseIds) { const at = (r, l, u) => G.score(G.clean({ b: id, r, l, u })), low = G.bases[id].least; for (let r = low; r < 4; r++) assert.ok(at(r + 1, 15, 0) > at(r, 15, 0), id); assert.ok(at(4, 30, 0) > at(4, 10, 0), id); for (let u = 0; u < G.MAX_UP; u++) assert.ok(at(4, 20, u + 1) > at(4, 20, u), id + u); }
});
test('gear from a save or the network is checked: no unknown items, wrong slots, stacked lines or levels above the hero', () => {
  assert.equal(G.clean({ b: 'constructor', r: 4, l: 9 }), null); assert.equal(G.clean(null), null); const i = G.clean({ b: 'twig', r: 99, l: 999, u: 50, a: ['keen', 'keen', 'nope', 'quick', 'rich', 'tough'] }, 7); assert.deepEqual([i.r, i.l, i.u, i.a], [5, 7, 5, ['keen', 'quick', 'rich', 'tough']]);
  assert.equal(G.clean({ b: 'starblade', r: 0, l: 3 }).r, 4); assert.deepEqual(R.cleanHero({ level: 5, gear: { weapon: { b: 'vest', r: 1, l: 1 }, armor: { b: 'vest', r: 1, l: 30 }, hat: { b: 'vest' } } }).gear, { armor: { b: 'vest', r: 1, l: 5, u: 0, a: [] } });
});
const full = (r, l, ids = ['starblade', 'sunguard', 'dragonhelm', 'dragonplate', 'heartgem']) => Object.fromEntries(G.slotIds.map((s, i) => [s, { b: ids[i], r, l, u: 5, a: ['fierce', 'tough', 'hearty'] }]));
test('a sword hits harder and armour protects, but the best set still cannot kill in one hit or make you immortal', () => {
  const bare = world({ level: 36 }), geared = world({ level: 36, gear: full(4, 36) }), dps = w => w.realm.might(w.p); assert.ok(dps(geared) > dps(bare) * 1.25 && dps(geared) < dps(bare) * 3); assert.ok(geared.p.maxHp > bare.p.maxHp && geared.p.maxHp <= 1600);
  const m = geared.pick('normal'); let n = 0; geared.p.x = 90; geared.p.z = 0; while (m.hp > 0 && n < 99) { geared.realm.strike(geared.p, m, 9999); n++; } assert.ok(n >= 4);
  const hurt = w => { w.p.gear.block = 0; w.p.inv = 0; w.p.x = 90; w.p.z = 0; const was = w.p.hp; w.realm.wound(w.p, 100, { x: 91, z: 0 }, {}); return was - w.p.hp; }, [a, b] = [hurt(bare), hurt(geared)]; assert.ok(a > 0 && b > a * .25 && b < a * .85, a + ' ' + b);
});
test('monsters drop gear only for those who fought, bosses always do, and it is yours once you walk over it', () => {
  const w = world({ level: 8 }, 2), boss = w.pick('boss'); w.meet(boss); for (let i = 0; i < 12; i++) w.realm.strike(w.p, boss, 50); boss.hp = 1; w.realm.strike(w.p, boss, 50); const mine = w.realm.drops.filter(d => d.gear); assert.ok(mine.length >= 2 && mine.every(d => d.to === 1 && G.clean(d.gear, 8) && G.clean(d.gear, 8).l === d.gear.l));
  w.run(1); Object.assign(w.p, { x: mine[0].x, z: mine[0].z, hp: w.p.maxHp }); w.run(1.5, () => { w.p.hp = w.p.maxHp; }); const got = w.realm.takeMail().filter(q => q.msg.t === 'gear'); assert.ok(got.length >= 1 && got.every(q => q.id === 1 || q.to === 1 || q.p?.id === 1));
});
test('a new hero finds a sword on the second monster and armour by the fifth', () => {
  const w = world({ level: 1 }), found = []; for (let i = 0; i < 5; i++) { w.realm.dropGear(w.p, { rank: 'normal', tier: 1, x: w.p.x, z: w.p.z }); found.push(w.realm.drops.filter(d => d.gear).map(d => G.bases[d.gear.b].slot)); } assert.ok(found[1].includes('weapon')); assert.ok(found[4].includes('armor'));
});
test('a save keeps the bag and what you wear, and drops what is broken', async () => {
  await import('./slimo-solo.js'); const S = globalThis.SlimoSolo, raw = S.freshSave(); raw.world.level = 14; raw.world.gear = { weapon: { b: 'katana', r: 2, l: 9, u: 1, a: ['keen'] } }; raw.world.bag = [{ b: 'vest', r: 1, l: 3, n: 1 }, { b: 'junk' }, null]; const s = S.readSave(JSON.parse(JSON.stringify(raw)));
  assert.equal(s.world.gear.weapon.b, 'katana'); assert.equal(s.world.bag.length, 1); assert.equal(s.world.bag[0].n, 1); raw.world.bag = Array.from({ length: 200 }, () => ({ b: 'vest', r: 0, l: 1 })); assert.equal(S.readSave(raw).world.bag.length, G.BAG);
});
test('gear loads before everything that uses it, in the browser and on the server', () => {
  const html = read('./index.html'), at = f => html.indexOf('"./' + f); for (const [a, b] of [['slimo-gear.js', 'slimo-realm.js'], ['slimo-gear.js', 'slimo-solo.js'], ['slimo-wardrobe.js', 'slimo-armory.js'], ['slimo-armory.js', 'slimo-land.js'], ['slimo-land.js', 'slimo-bag.js']]) assert.ok(at(a) > 0 && at(a) < at(b), a); const w = read('./worker.js'); assert.ok(w.indexOf('slimo-gear.js') < w.indexOf('slimo-realm.js')); assert.match(w, /gear:p\.hero\.gear/);
});

test('sets: every piece exists in its slot, two and four pieces give their bonus, and all sets can be completed', () => {
  for (const [id, set] of Object.entries(G.sets)) { const own = G.baseIds.filter(b => G.bases[b].set === id); const whole = own.length === 6; assert.deepEqual(own.map(b => G.bases[b].slot).sort(), whole ? ['armor', 'boots', 'charm', 'helm', 'shield', 'weapon'] : ['armor', 'helm', 'shield', 'weapon'], id); const wear = n => G.total(Object.fromEntries(own.slice(0, n).map(b => [G.bases[b].slot, { b, r: 4, l: 10, u: 0, a: [] }]))); assert.equal(G.worn(Object.fromEntries(own.map(b => [G.bases[b].slot, { b }])))[id], own.length); assert.ok(set.twoText && set.fourText && wear(4)); }
  const bare = (b, slot) => ({ [slot]: { b, r: 2, l: 10, u: 0, a: [] } }), two = G.total({ ...bare('tricorn', 'helm'), ...bare('piratecoat', 'armor') }), other = G.total({ ...bare('tricorn', 'helm'), ...bare('vikingfur', 'armor') }); assert.ok(two.greed >= .15 && other.greed < .01);
});
test('a save keeps its goal and refuses a made-up one', async () => {
  const S = globalThis.SlimoSolo, raw = S.freshSave(); raw.world.goal = { k: 'kind', t: 'shroom', n: 5, h: 2 }; raw.world.done = 7; assert.deepEqual(S.readSave(JSON.parse(JSON.stringify(raw))).world.goal, { k: 'kind', t: 'shroom', n: 5, h: 2 }); raw.world.goal = { k: '<img>', n: 1 }; assert.equal(S.readSave(raw).world.goal, null);
});
test('the town: 30 houses, five big shops, four gates, and every door can be reached on foot from the plaza', () => {
  assert.equal(W.houses.length, 30); assert.equal(W.buildings.length, 5); assert.equal(W.gates.length, 4); for (const b of W.buildings) assert.ok(b.w > 10 && b.d > 9, b.id); const open = (x, z) => W.isPositionWalkable(x, z, .9), seen = new Set(), todo = [[0, 19]]; while (todo.length) { const [x, z] = todo.pop(), k = x + ',' + z; if (seen.has(k) || Math.max(Math.abs(x), Math.abs(z)) > 78) continue; seen.add(k); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!seen.has((x + a) + ',' + (z + b)) && open(x + a, z + b)) todo.push([x + a, z + b]); }
  const near = q => [...Array(25)].some((_, i) => seen.has((Math.round(q.x) + i % 5 - 2) + ',' + (Math.round(q.z) + Math.floor(i / 5) - 2))); for (const q of [...W.houses.map(h => h.door), ...W.gates, ...W.buildings.map(b => b.door)]) assert.ok(near(q));
});
test('the six lands: a guarded base with a chest, a boss arena you can walk into, and seven kinds of monster', () => {
  const ids = new Set(); for (const z of W.zones) {
    const own = W.nodes.filter(n => n.zone === z.id), boss = own.filter(n => n.rank === 'boss'); assert.equal(boss.length, 1, z.id); assert.ok(Math.hypot(boss[0].x - z.arena.x, boss[0].z - z.arena.z) < z.arena.r); assert.equal(own.filter(n => n.guard).length, 7, z.id);
    assert.ok(W.chests.some(c => c.zone === z.id && Math.hypot(c.x - z.base.x, c.z - z.base.z) < 16), z.id); assert.equal(R.roster[z.id].length, R.KINDS + 1); assert.ok(R.kinds[R.roster[z.id].at(-1)].move === 'boss'); ids.add(R.roster[z.id].at(-1)); assert.equal(W.landAt(z.x, z.z).id, z.id);
  }
  assert.equal(ids.size, 6);
});
test('every boss uses its own move, warns first, and can hurt you', () => {
  for (const z of W.zones) for (const move of R.moves[R.roster[z.id].at(-1)]) {
    const { realm, p, run, meet, pick } = world({ level: 20 }), m = pick('boss', z.id); realm.monsters = [m]; meet(m, 4); m.state = 'chase'; m.target = 1; m.phase = 2; m.hp = m.maxHp * .2; let hurt = 0, warned = 0; const was = R.moves[m.kind];
    for (let i = 0; i < 4; i++) { meet(m, 4); m.special = 99; m.cool = 99; if (move === 'ring' || move === 'charge') { m.plan = move; m.wind = .5; realm.telegraph(m, m.r); } else realm[move](m, p, Math.atan2(p.x - m.x, p.z - m.z)); run(3, () => { warned += realm.takeFx().filter(e => e.type === 'warn' || e.type === 'lane').length; hurt += p.maxHp - p.hp; p.hp = p.maxHp; m.special = 99; m.cool = 99; m.state = 'chase'; p.vx = p.vz = 0; if (m.wind > .05) m.r = Math.atan2(p.x - m.x, p.z - m.z); }); }
    assert.ok(was.length === 3 && warned > 0, z.id + move); assert.ok(hurt > 0, z.id + ' ' + move + ' never hit');
  }
});
test('bakery treats: one at a time, checked, and they do what they say', () => {
  const plain = world({ level: 10 }), bun = world({ level: 10, meal: 'bun' }), pie = world({ level: 10, meal: 'pie' }), wild = world({ level: 10, meal: 'toString' });
  assert.ok(Math.abs(bun.p.maxHp - plain.p.maxHp * 1.25) <= 1); assert.ok(Math.abs(pie.realm.might(pie.p) / plain.realm.might(plain.p) - 1.15) < 1e-9); assert.equal(wild.p.hero.meal, undefined); assert.equal(wild.p.maxHp, plain.p.maxHp);
  const S = globalThis.SlimoSolo, raw = S.freshSave(); raw.world.meal = { id: 'pie', until: Date.now() + 9e9 }; const back = S.readSave(JSON.parse(JSON.stringify(raw))).world.meal; assert.ok(back.id === 'pie' && back.until <= Date.now() + 600000); raw.world.meal = { id: 'x', until: 5 }; assert.equal(S.readSave(raw).world.meal, undefined);
});

test('two players find a short way to each other, in order, and fall back to the server when it breaks', async () => {
  const made = []; class Channel { constructor(label) { this.label = label; this.readyState = 'connecting'; this.bufferedAmount = 0; } send(d) { if (this.cut) throw Error('cut'); this.other.onmessage?.({ data: d }); } }
  class Peer { constructor() { made.push(this); this.list = []; } createDataChannel(l) { const c = new Channel(l); this.list.push(c); return c; } async createOffer() { return { type: 'offer', sdp: 'offer' }; } async createAnswer() { return { type: 'answer', sdp: 'answer' }; } async setLocalDescription(d) { this.localDescription = d; } async setRemoteDescription(d) { this.remoteDescription = d; if (d.type === 'answer') setTimeout(() => { const far = made[1]; for (const c of this.list) { const o = new Channel(c.label); c.other = o; o.other = c; c.readyState = o.readyState = 'open'; far.ondatachannel({ channel: o }); c.onopen?.(); o.onopen?.(); } }, 0); } async addIceCandidate() {} close() {} }
  const c = vm.createContext({ console, performance, setTimeout, clearTimeout, setInterval, clearInterval, WORLD: W, SlimoRealm: R, SlimoNetwork: globalThis.SlimoNetwork, TextEncoder, TextDecoder, RTCPeerConnection: Peer, EventTarget, Event }); vm.runInContext(read('./slimo-realm-net.js'), c); const way = vm.runInContext('SlimoRealmNet.way', c), got = [], server = []; let a, b;
  const late = f => setTimeout(f, 5); a = way(m => late(() => b.take(JSON.parse(m))), true, d => got.push(d)); b = way(m => late(() => a.take(JSON.parse(m))), false, d => got.push(d));
  for (let i = 0; i < 400; i++) { const m = 'm' + i; if (!b.send(m)) { server.push(m); late(() => got.push(m)); } await new Promise(k => setTimeout(k, 2)); }
  await new Promise(k => setTimeout(k, 60)); assert.ok(a.direct && b.direct, 'connected'); assert.ok(server.length > 0 && server.length < 400); const words = got.filter(d => d[0] === 'm'); assert.equal(words.length, 400); assert.ok(words.every((d, i) => d === 'm' + i), 'nothing lost, nothing out of order');
  for (const p of made) for (const ch of p.list) ch.cut = ch.other.cut = true; assert.equal(a.send('x'), false); assert.equal(b.send('x'), false); assert.equal(a.direct, false); a.stop(); b.stop();
});

test('the first twenty levels are friendlier, but never against a boss', () => {
  const hurt = (level, rank, summoned) => { const { realm, p } = world({ level }), m = realm.monsters.find(m => m.rank === rank); Object.assign(m, { summoned }); Object.assign(p, { x: m.x, z: m.z, inv: 0, air: 0, hp: p.maxHp, ward: 0 }); const a = p.hp; realm.random = () => .5; realm.wound(p, 20, m); return a - p.hp; };
  assert.ok(hurt(1, 'normal') <= 13 && hurt(20, 'normal') >= 19 && hurt(10, 'normal') < 17); assert.ok(hurt(1, 'boss') >= 19); assert.ok(hurt(1, 'normal', 7) >= 19); assert.equal(R.young({ level: 1 }), 1); assert.equal(R.young({ level: 20 }), 0); assert.equal(R.young({ level: 90 }), 0);
  assert.match(read('./slimo-land.js'), /h\.xp \+= q\.xp \* \(h\.level < R\.EASY \? 2 : 1\)/);
});

test('big health reaches the screen whole', () => {
  const game = read('./slimo-game.js'), at = game.indexOf('const wireLife'), c = vm.createContext({ Math }); vm.runInContext(game.slice(at, game.indexOf('\n', at)).replace('const wireLife', 'var wireLife').replace(', readLife', '; var readLife'), c);
  for (const hp of [0, .1, 99.9, 1600, 2000, 2001, 6500, 12345, 47000]) { const n = c.wireLife(hp); assert.ok(n >= 0 && n < 65536); assert.equal(c.readLife(n), hp); }
  assert.match(game, /maxHp: Number\.isFinite\(p\.maxHp\) \? clamp\(p\.maxHp, 1, 1e6\)/);
});
