import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import './slimo-bakery.js'; import './slimo-isles.js'; import './slimo-firm.js'; import './slimo-world.js';
import './slimo-solo.js';
const S = globalThis.SlimoSolo;
const read = f => readFileSync(new URL('./' + f, import.meta.url), 'utf8');

test('the road has four worlds of three rivals, each ending in a boss with a known power', () => {
  assert.equal(S.rivals.length, 12);
  assert.equal(new Set(S.rivals.map(r => r.id)).size, 12);
  for (const world of S.worlds) {
    assert.equal(world.rivals.length, 3);
    assert.deepEqual(world.rivals.map(r => !!r.boss), [false, false, true]);
    assert.ok(S.bossPowers[world.rivals[2].boss]);
  }
  for (const r of S.rivals) { assert.ok(r.might > 0 && r.might <= 1.1, r.id); assert.ok(S.skins[r.color]); assert.ok(S.hats.some(h => h.id === r.hat)); }
});
test('rivals only use skills that exist in the game', () => {
  const game = read('slimo-game.js'), spells = Object.keys(globalThis.SlimoWorld.spells);
  const ids = new Set(S.rivals.flatMap(r => Object.keys(r.ranks)));
  for (let wave = 1; wave <= 40; wave++) for (const id of Object.keys(S.gauntletRival(wave, 7).ranks)) ids.add(id);
  for (const id of ids) assert.ok(spells.includes(id) || new RegExp('\\n  ' + id + ': skill\\(').test(game), id);
});
test('damaged or edited saves load as valid progress', () => {
  for (const raw of [null, 4, 'x', [], {}, { xp: -5, coins: 'lots', stars: { pip: 99, nobody: 7 }, owned: ['hat:moon', 'hat:nope', 5], look: { skin: 11, hat: 'moon', trail: 'rainbow' }, build: { power: 9 }, best: null, daily: { day: '2026-01-01', quests: [null] } }]) {
    const save = S.readSave(raw, '2026-01-01');
    assert.ok(save.xp >= 0 && Number.isInteger(save.coins) && save.coins >= 0);
    assert.equal(save.daily.quests.length, 3);
    assert.ok(S.owns(save, 'hat', save.look.hat) && S.owns(save, 'skin', save.look.skin) && S.owns(save, 'trail', save.look.trail));
    assert.deepEqual(save.build, {});
  }
  const good = S.freshSave('2026-01-01'); good.coins = 500; assert.ok(S.buy(good, 'hat', 'wizard')); good.xp = 321; good.stars.pip = 5;
  assert.deepEqual(S.readSave(JSON.parse(JSON.stringify(good)), '2026-01-01'), good);
});
test('rivals unlock in order and boss hats unlock with their boss', () => {
  const save = S.freshSave();
  assert.equal(S.nextRival(save).id, 'pip'); assert.ok(S.unlocked(save, 'pip')); assert.ok(!S.unlocked(save, 'toffee'));
  save.stars.pip = 1; assert.ok(S.unlocked(save, 'toffee')); assert.ok(!S.owns(save, 'hat', 'gumdrop'));
  save.stars.baron = 1; assert.ok(S.owns(save, 'hat', 'gumdrop')); save.coins = 9999; assert.ok(!S.buy(save, 'hat', 'moon'));
});
test('buying needs enough coins and charges once', () => {
  const save = S.freshSave(); save.coins = 119; assert.ok(!S.buy(save, 'skin', 4)); save.coins = 130;
  assert.ok(S.buy(save, 'skin', 4)); assert.equal(save.coins, 10); assert.equal(save.look.skin, 4); assert.ok(!S.buy(save, 'skin', 4)); assert.equal(save.coins, 10);
});
test('stars reward a win, a clean win and the rival goal, never a loss', () => {
  const pip = S.rivalById.pip, stats = { ...S.freshStats(), trilogy: 1 };
  assert.equal(S.earnStars(pip, { won: true, lostBouts: 0, healthLeft: .8, stats }), 7);
  assert.equal(S.earnStars(pip, { won: true, lostBouts: 1, healthLeft: .8, stats: S.freshStats() }), 1);
  assert.equal(S.earnStars(pip, { won: false, lostBouts: 2, healthLeft: 0, stats }), 0);
  assert.ok(S.roadReward(pip, 0, 7, true).coins > S.roadReward(pip, 7, 7, true).coins);
});
test('daily quests are stable within a day, change between days and pay once', () => {
  assert.deepEqual(S.dailyQuests('2026-12-15'), S.dailyQuests('2026-12-15'));
  assert.ok(new Set(Array.from({ length: 12 }, (_, i) => JSON.stringify(S.dailyQuests('2026-12-' + (10 + i))))).size > 6);
  const save = S.freshSave('2026-12-15'), q = save.daily.quests[0], info = S.questInfo(q.id);
  assert.ok(!S.claimQuest(save, q.id)); assert.equal(S.addProgress(save, info.key, info.n + 50).length, 1); assert.equal(q.at, info.n);
  assert.ok(S.claimQuest(save, q.id)); assert.ok(!S.claimQuest(save, q.id)); assert.equal(save.coins, S.QUEST_COINS);
});
test('perks never exceed the points for the current level', () => {
  const fitted = S.fitBuild({ power: 3, armor: 3, fake: 3, tempo: 2 }, 5, ['power', 'armor', 'tempo']);
  assert.deepEqual(fitted, { power: 3, armor: 2 });
  assert.equal(S.levelOf(0).level, 1); assert.equal(S.levelOf(80).level, 2); assert.ok(S.levelOf(1e9).level === 60);
});
test('the gauntlet is repeatable per seed, grows, and has a boss every fifth wave', () => {
  assert.deepEqual(S.gauntletRival(13, 99), S.gauntletRival(13, 99));
  for (let w = 1; w <= 30; w++) { const r = S.gauntletRival(w, 5); assert.equal(!!r.boss, w % 5 === 0); assert.ok(r.hp > 0 && Object.values(r.ranks).every(n => n >= 1 && n <= 3)); }
  assert.ok(S.gauntletRival(21, 5).hp > S.gauntletRival(2, 5).hp);
});
test('rival AI approaches, attacks up close and always finishes a held slam', () => {
  const me = { x: 10, z: 0, hp: 100, air: 0, vy: 0, stun: 0, dashTime: 0, dash: 0, attackTime: 0, en: 0 }, foe = { x: 0, z: 0, hp: 100, air: 0, attack: '' };
  const input = { x: 0, z: 0, a: { slap: 0, spit: 0, dash: 0, nova: 0, jump: 0 } }, brain = S.newBrain(), env = { dt: 1 / 90, rng: () => .3, blocked: false };
  const style = S.practiceStyles[2];
  S.think(brain, style, me, foe, input, env); assert.ok(input.x < 0, 'walks toward the player');
  me.x = 2.4; for (let i = 0; i < 90; i++) S.think(brain, style, me, foe, input, env); assert.ok(input.a.slap > 0);
  brain.plan = { type: 'slam', t: 0, hold: .2 }; me.air = 2; input.slapHeld = false;
  S.think(brain, style, me, foe, input, env); assert.equal(input.slapHeld, true);
  for (let i = 0; i < 300; i++) { if (i > 40) me.air = 0; S.think(brain, style, me, foe, input, env); }
  assert.ok(!input.slapHeld);
});
test('solo code stays out of online play', () => {
  const game = read('slimo-game.js'), account = read('slimo-account.js'), html = read('index.html');
  assert.match(game, /if \(type !== 'bot' && code !== 'world' && !slimoAccount\?\.username\)/);
  assert.match(game, /const validColor = n => Number\.isInteger\(n\) && n >= 0 && n < 4;/);
  assert.match(game, /if \(!rank \|\| !state\.run\) return;/);
  assert.match(account, /if\(ready\) \$\('accountGate'\)\.hidden = true;/);
  assert.ok(html.indexOf('./slimo-solo.js') < html.indexOf('./slimo-game.js') && html.indexOf('./slimo-solo-ui.js') > html.indexOf('./slimo-wardrobe.js'));
  assert.equal(globalThis.SlimoWorld.protocol, 37);
});
