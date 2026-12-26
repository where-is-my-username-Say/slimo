import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import './slimo-bakery.js'; import './slimo-isles.js'; import './slimo-firm.js'; import './slimo-world.js'; import './slimo-network.js'; import './slimo-air-combat.js'; import './slimo-combat-core.js'; import './slimo-wilds-sets.js'; import './slimo-isle-sets.js'; import './slimo-recipes.js'; import './slimo-gear.js'; import './slimo-legend.js'; import './slimo-secrets.js'; import './slimo-plays.js'; import './slimo-fights.js'; import './slimo-story.js';import './slimo-coral.js'; import './slimo-candy.js'; import './slimo-carnival.js'; import './slimo-clock.js'; import './slimo-sky.js'; import './slimo-dark.js'; import './slimo-wilds.js'; import './slimo-spice-wreck.js'; import './slimo-salt-honey.js'; import './slimo-canyon-bamboo.js'; import './slimo-thunder-temple.js'; import './slimo-tall-lands.js'; import './slimo-maestro.js'; import './slimo-seas.js'; import './slimo-boss.js';import './slimo-paths.js'; import './slimo-ascend.js'; import './slimo-beasts.js';
import './slimo-auto.js'; import './slimo-realm.js'; import './slimo-solo.js'; import './slimo-save.js'; import './slimo-guide.js';
const W = globalThis.SlimoWorld, R = globalThis.SlimoRealm, NET = globalThis.SlimoNetwork, STORE = globalThis.SlimoStore, SOLO = globalThis.SlimoSolo, GUIDE = globalThis.SlimoGuide;
const read = f => readFileSync(new URL('./' + f, import.meta.url), 'utf8');
function world(count = 1, hero = { level: 20 }) {
  const players = new Map(), realm = new R.Realm(players, () => .5), list = [];
  for (let id = 1; id <= count; id++) { const p = { id, joined: true, ready: true, inputAt: 0, name: 'P' + id, color: 0, ranks: {}, wins: 0, x: 0, z: 0, r: 0, aim: 0, ix: 0, iz: 0, vx: 0, vz: 0, kx: 0, kz: 0, vy: 0, air: 0, hp: 100, en: 0, attack: '', attackTime: 0, duration: 0, contactTime: 0, dashTime: 0, dash: 0, stun: 0, emote: 0, hero: R.cleanHero(hero) }; realm.prepare(p); players.set(id, p); list.push(p); }
  let now = 1000; const run = (t, each) => { for (let k = 0; k < Math.round(t / .05); k++) { now += 50; for (const p of list) p.inputAt = now; each?.(k); realm.tick(.05, now); } }; run(.05); return { realm, list, p: list[0], run };
}
const out = { x: W.zones[0].x, z: W.zones[0].z };
test('presses up to 150 ms early still make Slap, Slap, Heavy Chop', () => {
  for (const early of [0, .05, .1, .15]) {
    const { realm, p, run } = world(); realm.monsters = []; Object.assign(p, out); const hits = [];
    realm.press(p, 'slap'); for (let n = 0; n < 2; n++) { let guard = 0; while (p.attackTime > early + 1e-6 && guard++ < 40) run(.05); realm.press(p, 'slap'); run(early + .05); } run(1); for (const e of realm.events) if (e.type === 'slap') hits.push(e.heavy ? 'chop' : 'slap'); assert.deepEqual(hits, ['slap', 'slap', 'chop'], 'early by ' + early);
  }
});
test('a press that is far too early is forgotten, and a dodge right after a hit still works', () => {
  const { realm, p, run } = world(); realm.monsters = []; Object.assign(p, out); realm.press(p, 'slap'); realm.press(p, 'slap'); run(1); assert.equal(realm.events.filter(e => e.type === 'slap').length, 1); assert.equal(p.attack, '');
  realm.wound(p, 5, { x: p.x + 1, z: p.z }, { stun: .3 }); assert.ok(p.stun > 0); assert.equal(realm.press(p, 'dash'), true); run(.4); p.dash = 0; p.inv = 0; realm.wound(p, 5, { x: p.x + 1, z: p.z }, { stun: .5 }); run(.25); assert.equal(realm.startMove(p, 'dash'), false);
});
test('all 26 finishers fire: when they hit, when they miss, and with a third skill in between', () => {
  const pairs = Object.keys(R.combos); assert.equal(pairs.length, 26); const names = read('slimo-land-view.js') + read('slimo-paths-ui.js');
  for (const pair of pairs) for (const how of ['hit', 'miss', 'third']) {
    const [a, b] = pair.split('>'), { realm, p, run } = world(1, { level: 30 }); Object.assign(p, out); const m = realm.monsters.find(m => m.rank === 'boss' && m.node.zone === 'meadow'); realm.monsters = how === 'miss' ? [] : [m]; Object.assign(m, { maxHp: 1e6, hp: 1e6 });
    const hold = () => { p.stun = 0; p.hp = p.maxHp; m.wind = 0; m.stun = 9; m.x = p.x; m.z = p.z + 3.4; m.state = 'chase'; p.aim = 0; }; hold(); const third = ['chain', 'frost', 'bubble', 'heartnova'].find(k => k !== a && k !== b); p.hero.skills = { [a]: 1, [b]: 1, [third]: 1 };
    assert.equal(realm.useSkill(p, a, m).ok, true, pair); run(1.4, hold); assert.equal(realm.useSkill(p, b, m).ok, true, pair + ' second'); if (how === 'third') { run(.1, hold); realm.useSkill(p, third, m); } run(3, hold);
    const fired = realm.takeFx().filter(e => e.type === 'combo'); assert.equal(fired.length, 1, pair + ' ' + how); assert.equal(fired[0].name, R.combos[pair].name); if (how !== 'miss') assert.ok(fired[0].hit > 0, pair + ' hits'); assert.ok(names.includes("'" + fired[0].name + "': ["), 'has its own look');
  }
});
test('elites and bosses show every attack on the ground first', () => {
  for (const zone of W.zones) for (const rank of ['elite', 'boss']) { const { realm, p, run } = world(1, { level: 36 }); const all = realm.monsters.filter(m => m.node.zone === zone.id && m.rank === rank);
    for (const m of all) { realm.monsters = [m]; realm.shots = []; m.hp = m.maxHp; realm.takeFx(); const seen = new Map(); run(16, () => { p.hp = p.maxHp; p.respawnAt = 0; p.x = m.node.x; p.z = m.node.z + 5; p.stun = 0; p.kx = p.kz = 0; for (const e of realm.takeFx()) { if (e.type === 'warn' || e.type === 'lane') seen.set(m.id, realm.time); if (['bite', 'spit', 'quake'].includes(e.type) && e.m === m.id) assert.ok(realm.time - (seen.get(m.id) ?? -9) < 1.9, zone.id + ' ' + m.kind + ' ' + e.type); } }); assert.ok(seen.size, m.kind + ' attacks'); } }
});
test('nothing hurts a player outside the gold ring: slap, spit, spells, flying slash or meteor', () => {
  const edge = W.ring.radius;
  for (const [ax, bx] of [[edge - .6, edge + .6], [edge + .6, edge - .6], [edge + .5, edge + 2]]) {
    const { realm, list: [a, b], run } = world(2, { level: 36 }); const R2 = realm; R2.monsters = []; a.hero.skills = { wave: 3, meteor: 3, spin: 3, titansword: 3, blades: 3, chain: 3 }; let low = Infinity;
    const place = () => { Object.assign(a, { x: 0, z: ax, aim: 0, r: 0, kx: 0, kz: 0, stun: 0 }); Object.assign(b, { x: 0, z: bx, kx: 0, kz: 0 }); if (ax > bx) a.aim = Math.PI; }; const life = b.maxHp; b.hp = life;
    for (const move of ['slap', 'slap', 'slap', 'spit']) { place(); R2.press(a, move); run(.7, place); low = Math.min(low, b.hp); } for (const k of Object.keys(a.hero.skills)) { place(); R2.useSkill(a, k, b); run(1.6, place); low = Math.min(low, b.hp); } assert.equal(low, life);
  }
});
test('a shot fired inside the ring is harmless once it has left it', () => {
  const { realm, list: [a, b], run } = world(2); realm.monsters = []; Object.assign(a, { x: 0, z: 7, aim: 0 }); Object.assign(b, { x: 30, z: 30 }); realm.press(a, 'spit'); run(.4); const q = realm.bullets[0]; assert.ok(q && !W.insideRing(q.x, q.z)); assert.equal(q.armed, false);
});
test('friends move evenly even when packets arrive in bursts', () => {
  const clock = NET.playback(), frames = [], path = t => t * .006; let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647; const arrivals = []; for (let k = 0; k < 200; k++) arrivals.push({ tick: k, at: k * 50 + 40 + rnd() * 55 }); let last = 0; for (const a of arrivals) { a.at = Math.max(a.at, last); last = a.at; }
  let i = 0, before = null, worst = 0; for (let now = 0; now < 9500; now += 16) { while (i < arrivals.length && arrivals[i].at <= now) { const a = arrivals[i++]; frames.push({ at: clock.push(a.tick, a.at), poses: new Map([[2, { x: path(a.tick * 50), z: 0 }]]) }); if (frames.length > 14) frames.shift(); } const q = NET.between(frames, 2, clock.at(now)); if (!q) continue; const x = q.from.x + (q.to.x - q.from.x) * q.f; if (before !== null && now > 2500) worst = Math.max(worst, Math.abs((x - before) / 16 - .006)); before = x; } assert.ok(worst < .002, 'speed error ' + worst);
});
test('a save survives damage, a full disk and a trip through a code', async () => {
  const disk = new Map(); let full = false; globalThis.localStorage = { getItem: k => disk.get(k) ?? null, setItem(k, v) { if (full) throw Error('quota'); disk.set(k, String(v)); }, removeItem: k => disk.delete(k) };
  const save = SOLO.freshSave(); save.coins = 4321; save.world.level = 17; save.world.skills = { spin: 3, drain: 2 }; save.world.seen = ['tree', 'zmeadow', 'zruins']; save.world.gear = { helm: { b: 'tricorn', r: 2, l: 9, u: 1, a: [] } }; assert.equal(STORE.write('s', save, 1e9), true); disk.set('s', '{"coins":43'); const back = STORE.load('s'); assert.equal(back.from, 'backup'); assert.deepEqual(SOLO.readSave(back.data), SOLO.readSave(save)); assert.equal(disk.get('s.damaged'), '{"coins":43');
  let told = 0; STORE.onFail = () => told++; full = true; assert.equal(STORE.write('s', save), false); assert.equal(STORE.write('s', save), false); assert.equal(told, 1); full = false; assert.equal(STORE.write('s', save), true);
  const code = await STORE.encode(save); assert.match(code, /^SLIMO2\./); assert.deepEqual(SOLO.readSave(await STORE.decode('hello ' + code.replace(/(.{40})/g, '$1\n') + ' thanks')), SOLO.readSave(save)); await assert.rejects(STORE.decode(code.slice(0, -20) + code.slice(-8)), /missing|not a Slimo/); await assert.rejects(STORE.decode('abc'), /not a Slimo/); delete globalThis.localStorage;
  const wild = SOLO.readSave({ coins: -5, world: { level: 9e9, skills: { '__proto__': 4, spin: 'x' }, bag: [null, 7, { b: 'nope' }], seen: [1, {}] } }); assert.equal(wild.coins, 0); assert.ok(wild.world.level <= globalThis.SlimoRealm.LEVELS); assert.equal(wild.world.bag.length, 0);
});
test('the trail goes round everything, through a gate, to every place it may point at', () => {
  const ends = [...W.npcs, ...W.chests, ...W.nodes.filter(n => n.rank !== 'normal')]; for (const b of ends) { const way = GUIDE.path(W.spawn, b); assert.ok(way.length >= 2); for (let k = 2; k < way.length - 1; k++) { const p = way[k - 1], q = way[k], n = Math.ceil(Math.hypot(p.x - q.x, p.z - q.z) / .4); for (let i = 0; i <= n; i++) assert.ok(W.isPositionWalkable(p.x + (q.x - p.x) * i / n, p.z + (q.z - p.z) * i / n, .45)); } }
  for (const z of W.zones) { const way = GUIDE.path(W.spawn, z); let gate = Infinity; for (let d = 0; d < 400; d++) { const q = GUIDE.along(way, W.spawn, d); for (const g of W.gates) gate = Math.min(gate, Math.hypot(q.x - g.x, q.z - g.z)); } assert.ok(gate < 5, z.id + ' through a gate'); }
});
test('quality changes distance, shine, particles and shadows while you play', () => {
  const game = read('slimo-game.js'); assert.match(game, /settings\.parts \* \[\.5, \.85, 1\]\[settings\.quality\]/); assert.match(game, /m\.envMapIntensity = m\.userData\.shine\.env/); assert.match(read('slimo-trees.js'), /REACH\[2\] \* \[\.6, \.85, 1\]\[q\]/); assert.match(read('slimo-meadow-map.js'), /\[\.7, \.9, 1\]\[settings\.quality\]/);
});
