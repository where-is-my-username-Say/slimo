// The storm song and everything that moves with it: rules only, no sound and no picture.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import './slimo-isles.js'; import './slimo-storm.js';
const M = globalThis.SlimoStorm, I = globalThis.SlimoIsles;
test('the song starts in a storm at sea only, and does not flicker', () => { assert.ok(M.should(false, .6, true)); assert.ok(!M.should(false, .6, false)); assert.ok(!M.should(false, .25, true)); assert.ok(M.should(true, .25, true)); assert.ok(!M.should(true, .1, true)); });
test('the clock follows the song, also over the end of the loop', () => { let t = 10; for (let i = 0; i < 400; i++) t = M.clock(t, 1 / 60, 10.12 + (i + 1) / 60); assert.ok(Math.abs(t - 10.12 - 400 / 60) < .02); const long = M.BAR * M.BARS; assert.ok(M.clock(long - .01, .02, .015) < .05); assert.equal(M.clock(3, .016, 40), 40); });
test('the big wave lifts you on the first beat of every fourth bar, wherever you are', () => {
  const [a, b, k, , v] = I.GALE[0]; assert.ok(Math.abs(Math.PI * 2 / v - M.BAR * M.WAVE) < .01);
  for (const [x, z, vx] of [[0, 400, 0], [-812, 90, 9], [430, -700, 14]]) { let sea = 77, bar = 0, X = x, worst = 0; for (let i = 0; i < 60 * 60; i++) { const dt = 1 / 60; bar += dt / M.BAR; X += vx * dt; sea += dt * M.pull(X, z, sea, bar); if (i > 60 * 25) { const at = (X * a + z * b) * k * Math.PI + sea * v, want = Math.PI / 2 + Math.PI * 2 * bar / M.WAVE; worst = Math.max(worst, Math.abs(Math.atan2(Math.sin(at - want), Math.cos(at - want)))); } } assert.ok(worst < 1.1, x + ' ' + worst); }
});
test('the file is there and as long as the clock thinks', () => { const n = readFileSync(new URL('./music-storm.mp3', import.meta.url)).length; assert.ok(Math.abs(n * 8 / 64000 - M.BAR * M.BARS) < .4); });
