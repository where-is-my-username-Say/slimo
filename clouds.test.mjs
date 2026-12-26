import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
const read = f => readFileSync(new URL('./' + f, import.meta.url)), s = read('slimo-clouds.js').toString(), b = read('clouds.bin');
test('the noise of the sky is whole, spread evenly, and has no seam', () => {
  assert.equal(b.length, 80 ** 3 + 32 ** 3 + 128 ** 2 * 2 + 256 ** 2 * 3); const N = 80, at = (i, j, k) => b[(k * N + j) * N + i]; let mean = 0, inside = 0, seam = 0, n = 0; for (let i = 0; i < N ** 3; i++) mean += b[i] / N ** 3; assert.ok(mean > 100 && mean < 155, 'mean ' + mean);
  for (let k = 0; k < N; k += 3) for (let j = 0; j < N; j += 3) { inside += Math.abs(at(40, j, k) - at(41, j, k)); seam += Math.abs(at(N - 1, j, k) - at(0, j, k)); n++; } assert.ok(seam / n < inside / n * 1.7 + 2, 'seam ' + seam / n + ' inside ' + inside / n);
});
test('the sky loads before the light, the app has its file, and weak machines keep the painted one', () => {
  const h = read('index.html').toString(); assert.ok(h.indexOf('./slimo-clouds.js') > 0 && h.indexOf('./slimo-clouds.js') < h.indexOf('./slimo-graphics.js"></script>')); assert.ok('clouds.bin' in JSON.parse(read('app-files.json')).files); assert.match(s, /SlimoGfx\.cloud\(go\.quality, go\.cutback\)/); assert.match(read('slimo-game.js').toString(), /vol<\.5&&h>\.02/);
  const T = { DataTexture3D: undefined }; const g = {}; new Function('globalThis', s + ';')(Object.assign(g, { THREE: T })); assert.equal(g.SlimoClouds.pass(), null, 'an old browser simply has none'); assert.equal(g.SlimoClouds.on, false);
});
test('you can fly above the clouds', async () => { const top = +read('slimo-jet.js').toString().match(/TOP = (\d+)/)[1], high = +s.match(/HIGH = (\d+)/)[1]; assert.ok(top > high + 200); });
