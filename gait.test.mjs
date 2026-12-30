import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
for (const f of ['giant', 'tall', 'isles', 'world', 'network', 'meadow-combat', 'wilds-sets', 'isle-sets', 'recipes', 'gear', 'bakery', 'legend', 'secrets', 'plays', 'fights', 'story', 'coral', 'candy', 'carnival', 'clock', 'sky', 'dark', 'wilds', 'spice-wreck', 'salt-honey', 'canyon-bamboo', 'thunder-temple', 'tall-lands', 'maestro', 'seas', 'farboss', 'zimovey', 'boss', 'paths', 'ascend', 'beasts', 'realm', 'gait', 'acting']) await import('./slimo-' + f + '.js');
const G = globalThis.SlimoGait, K = globalThis.SlimoRealm.kinds, A = globalThis.SlimoActing, TAU = Math.PI * 2;
const walk = (kind, speed, seconds, fps = 60, m = { kind, id: 3, size: K[kind].size }, turn = 0) => { const log = []; for (let i = 0; i < seconds * fps; i++) { G.step(m, speed / fps, turn / fps, 1 / fps); log.push({ ...G.pose(kind, m, i / fps), pace: m.pace, go: m.go }); } return [m, log]; };
test('every monster has its own way to get about, and no name is wrong or given twice', () => {
  for (const k of Object.keys(K)) assert.ok(G.way[k], k); const all = Object.values(G.WAYS).flatMap(l => l.split(' ')); assert.equal(new Set(all).size, all.length); for (const k of all) assert.ok(K[k], k);
});
test('no pose is ever wild: finite, on or above the ground, upright, and smooth from frame to frame', () => {
  for (const kind of Object.keys(K)) for (const [speed, turn] of [[0, 0], [3, 0], [9, 5], [13, -7]]) { let last = null; for (const q of walk(kind, speed, 2, 60, undefined, turn)[1]) { for (const v of [q.y, q.pitch, q.roll, q.yaw, q.tall, q.wide]) assert.ok(Number.isFinite(v)); assert.ok(q.y > -.1 * K[kind].size && q.y < .6 * K[kind].size && Math.abs(q.pitch) <= .4 && Math.abs(q.roll) <= .42 && q.tall > .7 && q.tall < 1.3, kind); if (last) assert.ok(Math.abs(q.y - last.y) < .17 * K[kind].size && Math.abs(q.roll - last.roll) < .1 && Math.abs(q.tall - last.tall) < .15, kind + ' jumps'); last = q; } }
});
test('steps follow the ground: twice as far is more steps, big ones take fewer, and it stands still when it stands', () => {
  const steps = (k, v, s) => { const [m, l] = walk(k, v, 3, 60, { kind: k, id: 1, size: s }); return (m.pace - l[0].pace) / TAU; }; assert.ok(steps('bandit', 2, 1) < steps('bandit', 4, 1)); assert.ok(steps('bandit', 4, 2) < steps('bandit', 4, 1));
  const [m] = walk('bandit', 4, 1); walk('bandit', 0, 2, 60, m); const p = m.pace; walk('bandit', 0, 1, 60, m); assert.ok(Math.abs(m.pace - p) < .02 && m.go < .01 && Math.abs(Math.sin(m.pace)) < .03, 'legs together');
});
test('the old walk is one switch away, and the new one keeps the same small quick bounce', () => {
  const run = old => { globalThis.SlimoOldWalk = old; const m = { yaw: 0 }, log = []; for (let i = 0; i < 180; i++) log.push(A.body(m, { vx: 0, vz: i < 120 ? 7.5 : 0, vy: 0, air: 0, dashTime: 0, stun: 0, attack: '' }, 1 / 60, i / 60, 0, false)); globalThis.SlimoOldWalk = false; return log; }, a = run(true), b = run(false);
  for (let i = 0; i < 180; i++) assert.ok(Math.abs(a[i].y - b[i].y) < 1e-9, 'same height, same beat'); assert.ok(b.slice(40, 120).every(q => q.pitch > 0) && a.slice(40, 120).every(q => q.pitch <= 0)); assert.ok(b.slice(40, 120).some(q => q.swing > .8) && b.slice(40, 120).some(q => q.swing < -.8));
  const game = readFileSync(new URL('./slimo-game.js', import.meta.url), 'utf8'); assert.match(game, /\['oldwalk', 'Old walk/); assert.match(game, /SlimoOldWalk = settings\.oldwalk === true/);
});
