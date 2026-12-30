import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
// The account server cleans a save with the same rules as the game, but only with the files it loads. This loads exactly those.
const text = readFileSync(new URL('./accounts.mjs', import.meta.url), 'utf8'); for (const [, f] of text.matchAll(/import '(\.\/slimo-[\w-]+\.js)'/g)) await import(f);
test('the online save keeps everything the game keeps', () => {
  const W = globalThis.SlimoWorld, S = globalThis.SlimoSolo, legend = readFileSync(new URL('./slimo-legend.js', import.meta.url), 'utf8'), solo = readFileSync(new URL('./slimo-solo.js', import.meta.url), 'utf8');
  for (const [, name] of (legend.slice(legend.indexOf('function cleanWorld'), legend.indexOf('const progress')) + solo.slice(solo.indexOf('function readSave'))).matchAll(/globalThis\.(Slimo\w+)/g)) assert.ok(globalThis[name], name + ' is missing in accounts.mjs: its part of the save would be lost online');
  const raw = S.freshSave('2026-12-01'); Object.assign(raw.world, { level: 60, isles: W.isles.map(q => q.id), ship: { s: 5, own: [1, 2, 3, 5], up: {}, hp: 1 }, fish: { xp: 900 }, trade: { done: 4, coins: 900 }, cores: 12 }); raw.daily.quests[0].at = 1;
  const once = S.readSave(raw, '2026-12-01'), again = S.readSave(JSON.parse(JSON.stringify(once)), '2026-12-01'); assert.deepEqual(again, once); assert.equal(once.world.isles.length, W.isles.length); assert.ok(once.world.ship.own.includes(5)); assert.equal(once.world.fish.xp, 900); assert.equal(once.world.trade.done, 4); assert.equal(once.daily.quests[0].at, 1);
});
test('what you built, found and won lives in fields of its own, next to everything older', async () => {
  for (const f of ['recipes', 'coop', 'happen', 'finds', 'eggball', 'chick']) await import(`./slimo-${f}.js`); const S = globalThis.SlimoSolo, raw = S.freshSave('2026-12-01'), RC = globalThis.SlimoRecipes, known = RC.list?.[0]?.id ?? RC.list?.[0] ?? Object.keys(RC.byId || {})[0];
  Object.assign(raw.world, { finds: known ? [known] : [], hidden: { r: [0, 3], pages: [1], map: 1, chest: 1, acorn: 0 }, ball: { won: 2, played: 5, goals: 9 }, yard: { hens: [1, 4], level: 2, eggs: 31, own: ['well'], put: ['well'], at: 5 }, chick: { on: 1, xp: 80, hats: ['bow', 'cap'], hat: 'cap' } });
  let s = raw; for (let i = 0; i < 3; i++) s = S.readSave(JSON.parse(JSON.stringify(s)), '2026-12-01'); assert.deepEqual(s.world.hidden, { r: [0, 3], pages: [1], map: 1, chest: 1, acorn: 0 }); assert.deepEqual(s.world.ball, { won: 2, played: 5, goals: 9 }); assert.deepEqual(s.world.yard.hens, [1, 4]); assert.equal(s.world.yard.eggs, 31); assert.equal(s.world.chick.hat, 'cap'); assert.ok(Array.isArray(s.world.finds), 'the recipes are still a list');
  // Somebody who knew recipes before the secrets came gets an empty box of secrets, not a list.
  const old = S.freshSave('2026-12-01'); old.world.finds = known ? [known] : []; const o = S.readSave(old, '2026-12-01'); assert.ok(o.world.hidden === undefined || Array.isArray(o.world.hidden.r));
});
