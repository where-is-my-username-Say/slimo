import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import './slimo-motion.js';
const M = globalThis.SlimoMotion, read = f => readFileSync(new URL('./' + f, import.meta.url), 'utf8');
const run = (fps, path, seconds) => { const j = M.freshJiggle(), dt = 1 / fps, log = []; M.track(j, 0, 0, 0, dt); for (let t = 0; t < seconds; t += dt) { const [x, y, z] = path(t); if (M.track(j, x, y, z, dt)) M.step(j, 0, dt); log.push([t, j.body.a.x, j.hat.a.x, j.lift.x, j.arm.a.x, j.tip.a.x]); } return { j, log }; };
const dashStop = t => [t < .5 ? t * 7.35 : 3.675, 0, 0];
test('soft parts trail when starting, swing forward on a sudden stop, then settle', () => {
  const { log } = run(60, dashStop, 4);
  assert.ok(Math.min(...log.filter(r => r[0] < .25).map(r => r[1])) < -.03, 'lags behind at the start');
  assert.ok(Math.max(...log.filter(r => r[0] > .5 && r[0] < .85).map(r => r[2])) > .08, 'hat swings on after a stop');
  for (const v of log.at(-1).slice(1)) assert.ok(Math.abs(v) < .004, 'settles');
});
test('springs stay within limits and never go unstable at any frame rate', () => {
  for (const fps of [15, 30, 60, 120, 144]) {
    const { log } = run(fps, t => [Math.sin(t * 19) * 2, Math.abs(Math.sin(t * 7)) * 3, 0], 5);
    for (const [, body, hat, lift, arm, tip] of log) { for (const v of [body, hat, lift, arm, tip]) assert.ok(Number.isFinite(v)); assert.ok(Math.abs(body) <= M.PARTS.body[3] + 1e-9 && Math.abs(hat) <= M.PARTS.hat[3] + 1e-9 && Math.abs(tip) <= M.PARTS.tip[3] + 1e-9 && Math.abs(arm) <= M.PARTS.arm[3] + 1e-9); assert.ok(lift >= 0 && lift <= .42 + 1e-9, 'a hat never sinks into the head'); }
  }
});
test('teleports and pauses do not fling anything', () => {
  const j = M.freshJiggle(); M.track(j, 0, 0, 0, .016); assert.equal(M.track(j, 40, 0, 12, .016), false); assert.equal(j.hat.a.x, 0); assert.equal(M.track(j, 41, 0, 12, 0), false);
});
test('a hit pushes the body and hat along the blow', () => {
  const j = M.freshJiggle(); M.kickJiggle(j, 1, 0, 2, 0); M.step(j, 0, .03); assert.ok(j.body.a.x > 0 && j.hat.a.x > 0 && j.lift.x > 0);
});
test('impact frames last one to three drawn frames and only heavy or critical hits reach three', () => {
  assert.equal(M.impactLevel({ source: 'slap' }), 0); assert.equal(M.impactLevel({ source: 'slap', chain: 2 }), 1); assert.equal(M.impactLevel({ source: 'slap', heavy: true }), 2);
  assert.equal(M.impactLevel({ source: 'slap', heavy: true, chain: 3 }), 3); assert.equal(M.impactLevel({ source: 'slap', counter: true, heavy: true }), 3); assert.equal(M.impactLevel({ source: 'airSlam' }), 3);
  assert.deepEqual([0, 1, 2, 3].map(n => M.impactFrames(n).length), [0, 1, 2, 3]);
  assert.match(read('slimo-cinematics.js'), /IMPACT_FRAME_COOLDOWN = 450/);
});
test('owner emotes begin and end at rest', () => {
  for (const [key, { duration }] of Object.entries(M.EMOTES)) for (const t of [0, duration]) { const p = M.emotePose(key, t); assert.ok(Math.abs(p.y) < .03 && Math.abs(p.lean) < .02 && Math.abs(p.height - 1) < .08 && Math.abs(Math.sin(p.yaw)) < .02, key + ' at ' + t); }
});
test('the server alone grants owner animations: locked players are refused and the roster carries the flag', () => {
  const worker = read('worker.js'), accounts = read('accounts.mjs'), client = read('slimo-motion.js'), solo = read('slimo-solo-ui.js');
  assert.match(worker, /ROYAL_EMOTES\.has\(EMOTES\[next\]\)&&!p\.profile\.atomic\)return;/); assert.match(worker, /royal:!!p\.profile\.atomic/);
  assert.match(accounts, /votes\.length!==2 \|\| votes\[0\]\.vote!==votes\[1\]\.vote/); assert.match(accounts, /!winner\.atomic && loser\.owner/);
  assert.match(client, /const mine = \(\) => slimoAccount\?\.atomic === true;/); assert.doesNotMatch(solo, /save\.(royal|atomic)/);
});
