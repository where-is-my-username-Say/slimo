import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import './slimo-bubbles.js';
const B = globalThis.SlimoBubbles;
const read = name => readFileSync(new URL('./' + name, import.meta.url), 'utf8');

test('a selection walks through every state once and ignores events that make no sense', () => {
  const seen = [], log = name => () => seen.push(name);
  const m = B.createMachine({ SPAWNING: log('SPAWNING'), AWAITING_CHOICE: log('AWAITING_CHOICE'), ABSORBING: log('ABSORBING'), COMPLETE: log('COMPLETE'), IDLE: log('IDLE') });
  assert.equal(m.state, 'IDLE');
  assert.equal(m.send('choose', 1), false); assert.equal(m.send('spawn'), true);
  assert.equal(m.send('choose', 1), false, 'cannot pick a bubble that is still rising');
  m.tick(.5); assert.equal(m.time, .5); m.send('ready'); assert.equal(m.time, 0);
  assert.equal(m.send('choose', 1), true); assert.equal(m.send('choose', 2), false, 'cannot pick twice');
  m.send('fused'); m.send('done');
  assert.deepEqual(seen, ['SPAWNING', 'AWAITING_CHOICE', 'ABSORBING', 'COMPLETE', 'IDLE']);
});
test('every busy state can be abandoned', () => {
  for (const [state, next] of Object.entries(B.STEPS)) if (state !== 'IDLE') assert.equal(next.reset, 'IDLE', state);
});
test('rise paths start at the core and end exactly in place', () => {
  const a = { x: 0, y: .05, z: -1 }, b = { x: 3, y: .3, z: -2 }, c = { x: 2, y: 3, z: 0 }, d = { x: 2, y: 2, z: 1 };
  assert.deepEqual(B.bezier(a, b, c, d, 0), a); assert.deepEqual(B.bezier(a, b, c, d, 1), d);
});
test('the three bubbles fit on the screen and never overlap', () => {
  for (const aspect of [.42, .46, .56, 1.33, 1.78, 2.17, 2.4]) {
    const L = B.layout(aspect), half = Math.tan(L.fov * Math.PI / 360);
    for (const s of L.spots) {
      const away = L.dist - s.f; // Distance from the camera, close enough for a framing check.
      assert.ok(Math.abs(s.x) + L.r * 1.02 < half * away * aspect, `side edge at ${aspect}`);
      assert.ok(Math.abs(s.y - (L.height + (L.aim - L.height) * away / L.dist)) + L.r < half * away, `top edge at ${aspect}`);
    }
    for (let i = 0; i < 3; i++) for (let j = 0; j < i; j++) assert.ok(Math.hypot(L.spots[i].x - L.spots[j].x, L.spots[i].y - L.spots[j].y) > L.r * 2.2);
  }
  assert.equal(B.layout(2, 1).spots.length, 1); assert.equal(B.layout(2, 2).spots.length, 2);
});
test('the skin dents where the bubble enters, rings outwards and settles', () => {
  assert.ok(B.ripple(0, .03) < -.2); assert.ok(Math.abs(B.ripple(1.6, .03)) < .02, 'far side is still');
  const far = Array.from({ length: 60 }, (_, i) => Math.abs(B.ripple(1.2, i / 60))); assert.ok(Math.max(...far) > .02, 'the wave arrives');
  for (let d = 0; d < 2.5; d += .1) { assert.ok(Math.abs(B.ripple(d, 1.9)) < .002); for (let t = 0; t < 2; t += .05) assert.ok(Math.abs(B.ripple(d, t)) < .45); }
  const shader = read('slimo-game.js'); for (const n of ['-.36*exp(-d*d*4.-t*6.)', 'sin(d*8.-t*23.)*exp(-d*.7-t*3.1)*.16']) assert.ok(shader.includes(n), 'shader matches the formula');
});
test('time slows to 0.15 and the picker is wired to the game loop', () => {
  assert.equal(B.TIMES.slow, .15); const game = read('slimo-game.js'), html = read('index.html');
  assert.match(game, /SlimoBubbles\?\.timeScale/); assert.match(game, /SlimoBubbles\?\.frame\(dt\)/);
  assert.ok(html.indexOf('./slimo-game.js') < html.indexOf('./slimo-bubbles.js') && html.indexOf('./slimo-motion.js') < html.indexOf('./slimo-bubbles.js'));
});
