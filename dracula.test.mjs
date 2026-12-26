import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync, existsSync } from 'node:fs';
import './slimo-tall.js'; import './slimo-isles.js'; import './slimo-firm.js'; import './slimo-world.js';
const read = f => readFileSync(new URL('./' + f, import.meta.url), 'utf8'), s = read('slimo-dracula.js'), W = globalThis.SlimoWorld;
test('he has a body and a voice for every place he sits in', () => {
  assert.ok(existsSync(new URL('./models/dracula.bin', import.meta.url))); const files = read('slimo-audio-files.js'), named = [...s.matchAll(/voice: '(\w+)'/g)].map(m => m[1]); assert.ok(named.length >= 5); for (const v of [...named, 'thanks']) { assert.ok(existsSync(new URL('./dracula-' + v + '.mp3', import.meta.url)), v); assert.ok(files.includes('"dracula-' + v + '"'), v); }
  assert.match(s, /want\?\.\('dracula'\)/, 'his body is asked for when you come near');
});
test('in the city you can walk up to him, and he takes one coin, never more than you have', () => {
  const [, x, z] = s.match(/id: 'city', x: (-?\d+), z: (-?\d+)/).map(Number), q = W.nearestWalkable(x + 2, z, .8); assert.ok(W.inTown(x, z)); assert.ok(Math.hypot(q.x - x, q.z - z) < 3.1); assert.match(s, /if \(s\.coins < 1\)/); assert.match(s, /s\.coins -= 1;/);
});
test('he looks at you now and then, not all the time and not in a fight or from the jet', () => { assert.match(s, /now - o\.seen < 180000/); assert.match(s, /SlimoMaestroUI\?\.playing/); assert.match(s, /SlimoJetUI\?\.U\.mine/); });
