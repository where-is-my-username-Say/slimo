// What is new in 7.0: activities, camps, lost slimes, themed loot, a Nova that always answers, the long leap, bosses that
// cannot be kited, and townsfolk who mind being slapped.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import './slimo-bakery.js'; import './slimo-acting.js'; import './slimo-isles.js'; import './slimo-world.js'; import './slimo-townlife.js'; import './slimo-network.js'; import './slimo-air-combat.js'; import './slimo-combat-core.js'; import './slimo-wilds-sets.js'; import './slimo-isle-sets.js'; import './slimo-recipes.js'; import './slimo-gear.js'; import './slimo-legend.js'; import './slimo-secrets.js'; import './slimo-plays.js'; import './slimo-fights.js'; import './slimo-story.js';import './slimo-coral.js'; import './slimo-candy.js'; import './slimo-carnival.js'; import './slimo-clock.js'; import './slimo-sky.js'; import './slimo-dark.js'; import './slimo-wilds.js'; import './slimo-spice-wreck.js'; import './slimo-salt-honey.js'; import './slimo-seas.js'; import './slimo-boss.js';import './slimo-ascend.js'; import './slimo-beasts.js'; import './slimo-realm.js';
const W = globalThis.SlimoWorld, R = globalThis.SlimoRealm, G = globalThis.SlimoGear, X = globalThis.SlimoPlays, read = f => readFileSync(new URL('./' + f, import.meta.url), 'utf8'), far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const seeded = (s = 7) => () => (s = (s * 16807) % 2147483647) / 2147483647;
function world(hero = { level: 20 }) {
  const players = new Map(), realm = new R.Realm(players, seeded()), p = { id: 1, joined: true, name: 'p1', color: 0, ranks: {}, hero: R.cleanHero({ level: 1, ...hero }), x: 0, z: 18, r: 0, vx: 0, vz: 0, kx: 0, kz: 0, vy: 0, air: 0, en: 0, dash: 0, dashTime: 0, stun: 0, attack: '', attackTime: 0, duration: 0, contactTime: 0, emote: 0, emoteAge: 0, aim: 0, ready: true, hasInput: true, ix: 0, iz: 0, inputAt: Date.now(), actions: {} };
  realm.prepare(p); players.set(1, p); realm.nextEvent = 1e9; const told = [], tell = realm.tell.bind(realm); realm.tell = (q, m) => { told.push(m); tell(q, m); }; const run = (seconds, each) => { for (let i = 0; i < Math.round(seconds * 20); i++) { p.inputAt = Date.now(); if (each?.(i) === false) return; realm.tick(.05); } }; return { realm, p, run, told, players };
}
const calm = w => { w.realm.camps = []; w.realm.monsters = []; w.realm.later = []; w.realm.tickLand = () => {}; return w; }, put = (p, q) => Object.assign(p, { x: q.x, z: q.z, vx: 0, vz: 0, kx: 0, kz: 0 });

test('every activity, camp and lost slime stands on free ground, and always in the same place', () => {
  assert.equal(X.lost.length, 30); assert.equal(X.NAMES.length, 30); assert.ok(X.camps.length >= 16); assert.equal(new Set(X.playIds.map(id => X.plays[id].land)).size, 6); for (const z of W.zones) { assert.equal(X.lost.filter(s => s.zone === z.id).length, 5, z.id); assert.ok(X.camps.filter(c => c.zone === z.id).length >= 2, z.id); }
  for (const o of [...X.lost, ...X.camps, ...X.track, ...X.plays.stars.pads, X.plays.fishing.at, X.plays.cart.at]) assert.ok(W.isPositionWalkable(o.x, o.z, .5) && !W.inTown(o.x, o.z), JSON.stringify(o)); assert.ok(X.railLength > 50);
});
test('the Lantern Song is won by slapping the song back, and a wrong lantern only starts it again', () => {
  const w = calm(world()), { realm, p, run, told } = w; put(p, X.plays.lanterns.at); realm.receive(p, { t: 'play', do: 'play', id: 'lanterns' }); let wrong = false;
  run(60, () => { const r = realm.runs.get('lanterns'); if (!r) return false; if (realm.time < r.open || p.attack) return; let k = r.seq[r.n]; if (!wrong) { k = (k + 1) % 5; wrong = true; } const l = X.plays.lanterns.posts[k]; put(p, { x: l.x, z: l.z - 1.2 }); p.aim = p.r = 0; p.ix = p.iz = 0; realm.press(p, 'slap'); });
  assert.ok(told.some(m => m.s === 'again')); const won = told.find(m => m.t === 'play' && m.s === 'won'); assert.ok(won, JSON.stringify(told)); assert.equal(won.score, 1);
});
test('the Ice Dash counts twelve gates in order and ends with your time', () => {
  const { realm, p, run, told } = calm(world()); put(p, X.track[0]); realm.receive(p, { t: 'play', do: 'play', id: 'race' }); run(4); const r = realm.runs.get('race'); assert.ok(r && r.n === 1); put(p, X.track[5]); run(.2); assert.equal(r.n, 1); for (let i = 1; i < 12; i++) { put(p, X.track[i]); run(.1); } const won = told.find(m => m.s === 'won'); assert.ok(won && won.score > 0 && won.score < 10);
});
test('target practice, star hop and the cart can all be won, and walking away loses them', () => {
  { const { realm, p, run, told } = calm(world()); put(p, X.plays.range.at); realm.receive(p, { t: 'play', do: 'play', id: 'range' }); run(40, () => { for (const m of [...realm.monsters]) if (m.run === 'range') realm.strike(p, m, 50); return !told.some(m => m.s === 'won'); }); assert.ok(told.some(m => m.s === 'won')); assert.equal(realm.monsters.some(m => m.run), false); assert.ok(realm.drops.length === 0); }
  { const { realm, p, run, told } = calm(world()); put(p, X.plays.stars.at); realm.receive(p, { t: 'play', do: 'play', id: 'stars' }); let top = 0; run(50, () => { const r = realm.runs.get('stars'); if (!r) return false; const s = r.stars[0]; if (s) { p.x = s.x; p.z = s.z; if (p.air <= 0) { const b = X.plays.stars.pads.slice().sort((a, c) => far(a, s) - far(c, s))[0]; p.x = b.x; p.z = b.z; } } top = Math.max(top, p.air); }); assert.ok(top > 3, 'bounce ' + top); assert.ok(told.some(m => m.s === 'won')); }
  { const { realm, p, run, told } = calm(world({ level: 30 })); put(p, X.plays.cart.at); realm.receive(p, { t: 'play', do: 'play', id: 'cart' }); let foes = 0; run(120, () => { const r = realm.runs.get('cart'); if (!r) return false; p.hp = p.maxHp; const c = X.onRails(r.d); put(p, { x: c.x + 1.5, z: c.z }); for (const m of [...realm.monsters]) if (m.run === 'cart' && m.hp > 0) { foes++; m.hp = 1; realm.strike(p, m, 999); } }); assert.ok(foes >= 10, 'foes ' + foes); assert.ok(told.some(m => m.s === 'won')); }
  { const { realm, p, run, told } = calm(world()); put(p, X.plays.range.at); realm.receive(p, { t: 'play', do: 'play', id: 'range' }); run(1); put(p, { x: 100, z: 0 }); run(.2); assert.ok(told.some(m => m.s === 'lost')); }
});
test('fishing: pull at the splash and you have something, pull early and you have not', () => {
  const { realm, p, run, told } = calm(world()); put(p, X.plays.fishing.at); const cast = () => realm.receive(p, { t: 'play', do: 'play', id: 'fishing' }), pull = () => realm.receive(p, { t: 'play', do: 'pull' }); cast(); pull(); assert.equal(told.at(-1).s, 'early'); cast(); run(9, () => !told.some(m => m.s === 'bite')); pull(); const got = told.find(m => m.s === 'got'); assert.ok(X.fishes.some(f => f[0] === got.f)); cast(); run(12); assert.equal(told.at(-1).s, 'away');
});
test('a camp wakes when you come close, pays when its last monster falls and stays empty for a while', () => {
  for (const c of X.camps) { const { realm, p, run, told } = world({ level: 30 }); realm.tickLand = () => {}; put(p, W.nearestWalkable(c.x + 8, c.z, 1)); run(1.2, () => { p.hp = p.maxHp; }); const crew = realm.monsters.filter(m => m.camp === c.id); assert.equal(crew.length, X.crews[c.zone].n, 'camp ' + c.id); for (const m of crew) { m.hp = 1; realm.strike(p, m, 9999); } run(1.2, () => { p.hp = p.maxHp; }); assert.ok(told.some(m => m.t === 'camp' && m.id === c.id)); assert.ok(realm.drops.some(d => d.gear) || told.some(m => m.t === 'gear')); run(2); assert.equal(realm.monsters.filter(m => m.camp === c.id && m.hp > 0).length, 0); }
});
test('one slap frees a lost slime, and a save keeps only what is real', () => {
  const { realm, p, run, told } = calm(world()), s = X.lost[0]; put(p, { x: s.x, z: s.z + 1.5 }); run(.2); realm.press(p, 'slap'); run(1); assert.ok(told.some(m => m.t === 'lost' && m.id === 1));
  const c = X.clean({ lost: [3, 3, 99, -1, 'x', 1], cleared: [2, 900], best: { race: 31.26, cheat: 1, stars: -4 }, fish: { king: 2, whale: 5 }, homes: 77 }); assert.deepEqual(c.lost, [1, 3]); assert.deepEqual(c.cleared, [2]); assert.deepEqual(c.best, { race: 31.3 }); assert.deepEqual(c.fish, { king: 2 }); assert.equal(c.homes, 4); assert.deepEqual(X.clean(null).lost, []);
});
test('the adventure log has its check marks right', () => {
  const none = X.log({ plays: {}, bosses: {}, found: {} }); assert.equal(none.done, 0); assert.equal(none.lands.length, 6); const some = X.log({ plays: { best: { lanterns: 2 }, lost: X.lost.filter(s => s.zone === 'meadow').map(s => s.id) }, bosses: { brigand: 1 }, found: {} }, R.kinds, { meadow: 'brigand' }); assert.equal(some.done, 3); assert.ok(some.lands[0].rows.filter(r => !r.done).every(r => r.spot || r.name === 'Hidden shrines'));
});

test('a monster drops its own things, the weakest only its own, and rarity is the same for all', () => {
  for (const z of X.LANDS) { const order = Object.keys(G.loot[z]), power = k => R.kinds[k].hp * R.kinds[k].atk; assert.deepEqual([...order].sort(), R.roster[z].slice(0, R.KINDS).sort(), z); for (let i = 1; i < order.length; i++) assert.ok(power(order[i]) >= power(order[i - 1]) - 1e-9, z + ' ' + order[i]); }
  const random = seeded(11), tier = { meadow: 1, hollow: 2, lake: 2, ruins: 3, crystals: 4, obsidian: 5 };
  for (const [z, kinds] of Object.entries(G.loot)) for (const kind of Object.keys(kinds)) { const parts = G.lootOf(kind), own = new Set(parts[0].items), ok = new Set(parts.flatMap(q => q.items)), count = [0, 0, 0, 0, 0]; let mine = 0, high = 0; assert.ok(Math.abs(parts.reduce((a, q) => a + q.share, 0) - 1) < 1e-9); for (let i = 0; i < 3000; i++) { const q = G.rollKind(random, kind, tier[z], 36, 'normal', 99), low = [...ok].every(id => G.bases[id].least > q.r); count[q.r]++; assert.ok(ok.has(q.b) || low, kind + ' ' + q.b); assert.ok(G.bases[q.b].least <= q.r); assert.ok(!G.bases[q.b].boss); if (q.r >= 2) { high++; if (own.has(q.b)) mine++; } } assert.ok(count[2] < 300 && count[3] < 50 && count[4] < 12, kind + count); if (kind === Object.keys(kinds)[0]) assert.equal(parts.length, 1); else if ([...own].some(id => G.bases[id].least <= 2)) assert.ok(mine / high > .6, kind + ' ' + mine / high); }
  const share = (s, r) => G.chances[s].slice(r).reduce((a, b) => a + b, 0) / G.chances[s].reduce((a, b) => a + b, 0); assert.ok(share('normal', 3) <= .01); assert.ok(share('elite', 3) < .06); assert.ok(share('boss', 4) < .05);
});

test('a full Nova goes off from rest, mid-swing, in a dash, in the air and while stunned, and a held slap cannot eat it', () => {
  const states = { rest: () => {}, slap: w => w.realm.press(w.p, 'slap'), dash: w => w.realm.press(w.p, 'dash'), air: w => { w.realm.press(w.p, 'jump'); w.run(.25); }, 'air slap': w => { w.realm.press(w.p, 'jump'); w.run(.2); w.realm.press(w.p, 'slap'); w.run(.1); }, stunned: w => { w.p.stun = .6; } };
  for (const [name, go] of Object.entries(states)) { const w = calm(world()); put(w.p, { x: 100, z: -10 }); w.run(.5); go(w); w.p.en = 99.6; w.realm.press(w.p, 'nova'); let seen = false; w.run(.4, () => { w.realm.press(w.p, 'slap'); seen ||= w.p.attack === 'nova'; }); assert.ok(seen || w.p.attack === 'nova', name); assert.ok(w.p.en < 50, name + ' ' + w.p.en); }
  const w = calm(world()); put(w.p, { x: 100, z: -10 }); w.p.en = 98; w.realm.press(w.p, 'nova'); w.run(.2); assert.notEqual(w.p.attack, 'nova');
});
test('jump and dash carries you much further while nobody is after you, and normally in a fight', () => {
  const leap = fight => { const w = calm(world()); put(w.p, { x: 100, z: -10 }); w.run(.5); w.p.ix = 0; w.p.iz = -1; w.realm.press(w.p, 'jump'); w.run(.2); if (fight) w.p.lastHit = w.realm.time; const from = { x: w.p.x, z: w.p.z }; w.realm.press(w.p, 'dash'); w.run(.8); return far(from, w.p); }, far1 = leap(false), near1 = leap(true); assert.ok(far1 > near1 * 1.45, far1 + ' ' + near1);
  const w = calm(world()); w.p.lastHit = w.realm.time; assert.equal(w.realm.inCombat(w.p), true); w.realm.time += 5.1; assert.equal(w.realm.inCombat(w.p), false);
});
test('a boss answers someone who keeps away or runs in circles, and stays in its arena', () => {
  for (const z of W.zones) { const { realm, p, run } = world({ level: 36 }); realm.camps = []; realm.tickLand = () => {}; const m = realm.monsters.find(m => m.rank === 'boss' && m.node.zone === z.id); realm.monsters = [m]; const a = z.arena, says = {}, say = realm.say.bind(realm); realm.say = (t, ...q) => { says[t] = (says[t] || 0) + 1; return say(t, ...q); }; put(p, { x: a.x + 10, z: a.z }); m.state = 'chase'; m.target = 1; m.hitBy.set(1, 500); let out = 0, hurt = 0; const wound = realm.wound.bind(realm); realm.wound = (q, n, ...o) => { const ok = wound(q, n, ...o); if (ok) hurt++; return ok; };
    run(24, () => { p.hp = p.maxHp; p.inv = 0; const dx = p.x - a.x, dz = p.z - a.z, d = Math.hypot(dx, dz) || 1, tx = -dz / d + dx / d * (10 - d) * .4, tz = dx / d + dz / d * (10 - d) * .4, l = Math.hypot(tx, tz); p.ix = tx / l; p.iz = tz / l; out = Math.max(out, far(m, a)); }); assert.ok((says.lane || 0) + (says.warn || 0) > 8, z.id + JSON.stringify(says)); assert.ok(hurt >= 4, z.id + ' hurt ' + hurt); assert.ok(out < a.r + 1.5, z.id + ' ' + out); }
});
test('your view says whether you fight, and shows the ring of the arena', () => {
  const { realm, p } = world({ level: 36 }), m = realm.monsters.find(m => m.rank === 'boss'); assert.equal(realm.view(p).ic, undefined); const a = W.zones.find(z => z.id === m.node.zone).arena; put(p, a); m.state = 'chase'; m.target = 1; const v = realm.view(p); assert.equal(v.ic, 1); assert.deepEqual(v.br, [a.x, a.z, a.r]);
});

test('slapping a citizen never hurts, makes it jump, shout and run off, and then it comes back', () => {
  const said = [], ctx = { performance: { now: () => 0 }, settings: { quality: 2, reduced: false }, rollFx: () => .4, playSound() {}, particles() {}, fighters: [{ vx: 0, vz: 0 }], state: { p: [{ maxHp: 10, hp: 10 }] }, angleDiff: (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a)), globalThis: { SlimoWorld: W, SlimoActing: globalThis.SlimoActing, SlimoTownLife: globalThis.SlimoTownLife, SlimoTalk: { say: (who, at, text) => said.push(text), icon() {} } } };
  const C = new Function(...Object.keys(ctx), read('slimo-city.js') + ';return SlimoCity;')(...Object.values(ctx)), none = new Proxy({}, { get: (o, k) => k === 'at' ? () => {} : { put() {} } }), me = { x: 0, z: 0, r: 0, dashTime: 0, hp: 10, attack: '', attackTime: 0, duration: .4, attackAim: 0 };
  for (let i = 0; i < 40; i++) C.citizens(none, .05, i * .05, me); const s = C.folk.find(s => s.role === 'stroll' && s.i < 20); me.x = s.x; me.z = s.z - 2; me.attack = 'slap'; me.attackTime = .1; me.attackAim = 0; C.citizens(none, .05, 2, me);
  assert.ok(s.scared > 5); assert.ok(C.LINES.slap.some(l => said.includes(l))); assert.equal(me.hp, 10); assert.equal('hp' in s, false); me.attack = ''; me.attackTime = 0; const from = { x: me.x, z: me.z }; let most = 0; for (let i = 0; i < 150; i++) { C.citizens(none, .05, 2 + i * .05, me); most = Math.max(most, far(s, from)); } assert.ok(most > 4.5, 'ran ' + most); for (let i = 0; i < 200; i++) C.citizens(none, .05, 10 + i * .05, me); assert.equal(s.scared, 0); assert.ok(Math.hypot(s.ox, s.oz) < .5);
  // Twenty kinds of people, and each takes it in its own way. The brave ones do not run.
  assert.equal(new Set(C.folk.map(s => s.kind)).size, 20); const ways = new Set(); for (const q of C.folk) { C.slap(q, q.x - 1, q.z, 5); ways.add(q.how); assert.ok(q.how === 'brave' ? q.scared < 4 : q.scared >= 5, q.kind); } assert.deepEqual([...ways].sort(), ['bounce', 'brave', 'flop', 'spin']);
});
test('every land, the city and a boss have their own tune, and every file is there', () => {
  const files = new Function(read('slimo-audio-files.js') + ';return AUDIO_FILES;')(), ctx = {}; let at = { x: 0, z: 30 }; globalThis.SlimoPlaysUI = { V: { ring: null } }; const M = new Function('state', 'performance', 'audio', read('slimo-music.js').replace('globalThis.SlimoMusic = ', 'return ').replace("'use strict';", ''))({ get p() { return [at]; } }, { now: () => 0 }, null); const seen = new Set([M.want(at)]);
  for (const z of W.zones) { at = { x: z.x, z: z.z }; seen.add(M.want(at)); } seen.add(M.want(at, true)); assert.equal(seen.size, 8); for (const n of seen) assert.ok(readFileSync(new URL(files[n], import.meta.url)).length > 5e4, n);
  at = { x: 0, z: 30 }; assert.equal(M.pick(0), 'music-town'); at = { x: W.zones[1].x, z: W.zones[1].z }; assert.equal(M.pick(1000), 'music-town'); assert.equal(M.pick(4000), M.LAND[W.zones[1].id]); delete globalThis.SlimoPlaysUI;
});
test('the city map names every shop, stand, gate, block and the ring, and can lead you to each', () => {
  const C = new Function('$', 'state', 'view', 'publicRoom', 'setText', 'showBossDrops', read('slimo-city-map.js').replace('globalThis.SlimoCityMap = ', 'return ').replace("'use strict';", ''))(() => ({}), {}, {}, {}, () => {}, () => {}); assert.equal(C.spots.length, W.buildings.length + W.stands.length + 2 + 4 + 1 + 6); for (const s of C.spots) assert.ok(W.isPositionWalkable(s.go.x, s.go.z, .5) && s.text && s.short, s.name); assert.equal(W.houses.length >= 30, true);
});
test('the Nova button is only refused on the peaceful streets of the city', () => {
  const game = read('slimo-game.js'), from = game.indexOf('function trigger(action)'), body = game.slice(from, game.indexOf('\n}\n', from) + 2), run = (safe, ring) => { let sent = 0; new Function('actions', 'mode', 'state', 'gameReady', 'publicRoom', 'globalThis', 'roomCanFight', 'clock', 'toast', 'inputCounts', 'lastRepeat', 'predictPublicAttack', 'sendRoomInput', 'let lastSafeHint=-9;' + body + ';trigger("nova")')(['nova'], 'public', { phase: 'fight', p: [{ hp: 5 }] }, () => true, { id: 1 }, { SlimoLand: { busy: false, safe: () => safe, swing() {} } }, () => ring, 9, () => {}, { nova: 0 }, {}, () => {}, () => sent++); return sent; };
  assert.equal(run(false, false), 1); assert.equal(run(false, true), 1); assert.equal(run(true, false), 0);
});
