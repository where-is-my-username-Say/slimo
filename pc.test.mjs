import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const read = f => readFileSync(new URL(f, import.meta.url), 'utf8'), game = read('./slimo-game.js');

test('keys go by their place, whatever language the keyboard has', () => {
  const c = vm.createContext({}); vm.runInContext(game.match(/function slimoKey\(event\) \{.*\}\n/)[0], c); const key = (code, k) => vm.runInContext(`slimoKey(${JSON.stringify({ code, key: k })})`, c);
  assert.equal(key('KeyW', 'ص'), 'w'); assert.equal(key('KeyD', 'ي'), 'd'); assert.equal(key('KeyA', 'A'), 'a'); assert.equal(key('Digit3', '٣'), '3'); assert.equal(key('Space', ' '), ' '); assert.equal(key('ArrowUp', 'ArrowUp'), 'arrowup'); assert.equal(key('ShiftLeft', 'Shift'), 'shift'); assert.equal(key('', 'q'), 'q');
  assert.match(game, /' ': 'jump'/); assert.match(read('./slimo-pc.js'), /event\.key !== 'Control'/);
});
test('a computer that asks for less motion still gets the jelly wobble', () => {
  assert.match(game, /reduced: false, jiggle: true/); assert.match(game, /key === 'reduced' && prefersReduced && !stored\.motionSet/); assert.match(read('./slimo-motion.js'), /settings\.jiggle === false/);
});
test('friends use the slime you use yourself, and get it back to the pool', () => {
  const f = read('./slimo-friends.js'); assert.match(f, /makeFighter\(/); assert.match(f, /animateFighter\(f, q, 2 \+ p\.id/); assert.match(game, /SlimoFriends\?\.drop\(gone\)/); assert.match(game, /!model\.root\.visible \|\| model\.full/); assert.match(game, /begin\(q, m, !m\.eyes/);
});
