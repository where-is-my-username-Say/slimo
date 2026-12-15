import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import './slimo-knockout.js';
const K = globalThis.SlimoKnockout, read = f => readFileSync(new URL('./' + f, import.meta.url), 'utf8');
test('each kind of finishing hit picks its own knockout, and reduced motion always melts', () => {
  assert.equal(K.kindFor('slap'), 'launch'); assert.equal(K.kindFor('spit'), 'launch'); assert.equal(K.kindFor(undefined), 'launch');
  assert.equal(K.kindFor('nova'), 'pop'); assert.equal(K.kindFor('airSlam'), 'pancake'); assert.equal(K.kindFor('suplex'), 'pancake');
  for (const s of ['slap', 'nova', 'airSlam']) assert.equal(K.kindFor(s, true), 'melt');
});
test('shapes stay finite and positive, and settle into a puddle', () => {
  for (let t = 0; t < 6; t += 1 / 60) for (const s of [K.meltShape(t), K.pancakeShape(t), K.popShape(Math.min(t, K.POP_AT))]) { assert.ok(s.high > .05 && s.high < 2, 'height ' + s.high); assert.ok(s.wide > .5 && s.wide < 2.2, 'width ' + s.wide); }
  assert.ok(Math.abs(K.meltShape(4).high - K.MELT_HIGH) < .01); assert.ok(Math.abs(K.pancakeShape(5).wide - K.MELT_WIDE) < .01);
});
test('knockouts never touch fight state', () => {
  const code = read('slimo-knockout.js'); assert.doesNotMatch(code, /\bstate\.|\bsend\(|\bevent\(/);
});
