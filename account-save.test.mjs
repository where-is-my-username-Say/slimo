import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
// The account server cleans a save with the same rules as the game, but only with the files it loads. This loads exactly those.
const text = readFileSync(new URL('./accounts.mjs', import.meta.url), 'utf8'); for (const [, f] of text.matchAll(/import '(\.\/slimo-[\w-]+\.js)'/g)) await import(f);
test('the online save keeps everything the game keeps', () => {
  const W = globalThis.SlimoWorld, S = globalThis.SlimoSolo, legend = readFileSync(new URL('./slimo-legend.js', import.meta.url), 'utf8'), solo = readFileSync(new URL('./slimo-solo.js', import.meta.url), 'utf8');
  for (const [, name] of (legend.slice(legend.indexOf('function cleanWorld'), legend.indexOf('const progress')) + solo.slice(solo.indexOf('function readSave'))).matchAll(/globalThis\.(Slimo\w+)/g)) assert.ok(globalThis[name], name + ' is missing in accounts.mjs: its part of the save would be lost online');
  const raw = S.freshSave('2026-12-01'); Object.assign(raw.world, { level: 60, isles: W.isles.map(q => q.id), ship: { s: 5, own: [1, 2, 3, 5], up: {}, hp: 1 }, fish: { xp: 900 }, trade: { done: 4, coins: 900 }, cores: 12 }); raw.daily.quests[0].at = 1;
  const once = S.readSave(raw, '2026-12-01'), again = S.readSave(JSON.parse(JSON.stringify(once)), '2026-12-01'); assert.deepEqual(again, once); assert.equal(once.world.isles.length, W.isles.length); assert.ok(once.world.ship.own.includes(5)); assert.equal(once.world.fish.xp, 900); assert.equal(once.world.trade.done, 4); assert.equal(once.daily.quests[0].at, 1);
});
