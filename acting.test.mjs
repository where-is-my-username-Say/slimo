import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import './slimo-bakery.js'; import './slimo-acting.js';
const A = globalThis.SlimoActing, TAU = Math.PI * 2, read = f => readFileSync(new URL('./' + f, import.meta.url), 'utf8');
const stand = (o = {}) => ({ vx: 0, vz: 0, vy: 0, air: 0, dashTime: 0, stun: 0, attack: '', ...o });
const play = (fps, seconds, at, m = { yaw: 0 }, calm = false) => { const log = []; for (let n = 0; n < seconds * fps; n++) log.push(A.body(m, at(n / fps), 1 / fps, n / fps, 0, calm)); return log; };
test('a hop is one smooth loop: flat on landing, off the ground in the middle, never below it', () => {
  let last = A.gait(0, 1); for (let u = 0; u <= 2; u += .005) { const g = A.gait(u, 1); assert.ok(g.y >= 0); assert.ok(Math.abs(g.y - last.y) < .04 && Math.abs(g.stretch - last.stretch) < .05, 'no jump at ' + u); last = g; }
  assert.ok(A.gait(.1, 1).stretch < .8 && A.gait(.1, 1).y === 0); assert.ok(A.gait(.6, 1).y > .4); assert.deepEqual(A.gait(.6, 0), { y: 0, stretch: 1, pitch: 0, spread: 0, along: 0, ground: false });
});
test('somersaults and rolls begin and end upright', () => {
  assert.equal(A.somersault(A.JUMP), 0); assert.ok(Math.abs(A.somersault(-A.JUMP) - TAU) < 1e-9); assert.equal(A.roll(A.DASH).angle, 0); assert.ok(Math.abs(A.roll(0).angle - TAU) < 1e-9);
  for (const angle of [0, TAU]) for (const v of A.pivot(angle, 1)) assert.ok(Math.abs(v) < 1e-9); assert.ok(Math.abs(A.pivot(Math.PI, 1)[0] - 2) < 1e-9, 'upside down it stands twice its middle higher');
});
test('every idle act and photo pose is finite, and acts start and end at rest', () => {
  for (const [name, long] of Object.entries(A.ACTS)) { for (let t = 0; t <= long; t += .02) for (const v of Object.values(A.act(name, t))) assert.ok(Number.isFinite(v)); for (const t of [0, long - 1e-4]) { const p = A.act(name, t); assert.ok(Math.abs(p.y) < .02 && Math.abs(p.stretch - 1) < .02 && Math.abs(p.roll) < .02 && Math.abs(Math.sin(p.yaw)) < .02, name + ' at ' + t); } }
  for (const name of Object.keys(A.POSES)) for (const t of [0, 1.3, 99]) for (const v of Object.values(A.hold(name, t))) assert.ok(Number.isFinite(v)); assert.equal(A.hold('__proto__', 1).y, 0);
});
test('walking hops, stopping settles, and it looks the same at 20 and at 144 frames a second', () => {
  for (const fps of [20, 60, 144]) { const log = play(fps, 4, t => stand(t < 2 ? { vz: 7.5 } : {})); assert.ok(Math.max(...log.slice(0, fps * 2).map(q => q.y)) > .11, 'hops at ' + fps); const end = log.at(-1); assert.ok(end.y < .02, 'stands at ' + fps); for (const q of log) for (const v of Object.values(q)) if (typeof v === 'number') assert.ok(Number.isFinite(v)); }
});
test('only a running jump turns over, and breaking it off never snaps', () => {
  const jump = run => t => { const vy = A.JUMP - 17 * t; return stand({ vz: run ? 7.5 : 0, vy, air: Math.max(0, A.JUMP * t - 8.5 * t * t) }); };
  assert.ok(Math.max(...play(60, 1.2, jump(true)).map(q => q.rollAngle)) > 5); assert.equal(Math.max(...play(60, 1.2, jump(false)).map(q => q.rollAngle)), 0);
  const cut = play(60, 1.2, t => ({ ...jump(true)(t), airMove: t > .5 ? 1 : 0 })); for (let i = 1; i < cut.length; i++) { const d = Math.abs(cut[i].rollAngle - cut[i - 1].rollAngle) % TAU; assert.ok(Math.min(d, TAU - d) < 1.1); } assert.equal(cut.at(-1).rollAngle, 0);
});
test('reduced motion: no flips, no rolls, no idling, small hops', () => {
  for (const q of play(60, 8, t => stand(t < 1 ? { vz: 7.5, dashTime: .1 } : t < 2 ? { vz: 7.5 } : {}), { yaw: 0 }, true)) { assert.equal(q.rollAngle, 0); assert.ok(q.y < .2); assert.equal(q.yaw, 0); }
});
test('postcards: one for every place, kept by the save, and the page loads both files in the right order', async () => {
  const html = read('index.html'), photo = read('slimo-photo.js'); assert.ok(html.indexOf('slimo-acting.js') < html.indexOf('slimo-game.js') && html.indexOf('slimo-photo.js') > html.indexOf('slimo-pc.js'));
  await import('./slimo-isles.js'); await import('./slimo-world.js'); await import('./slimo-solo.js'); const S = globalThis.SlimoSolo, save = S.freshSave(); for (const z of globalThis.SlimoWorld.zones) save.totals['card' + z.id[0].toUpperCase() + z.id.slice(1)] = 1; save.totals.cardCastle = save.totals.cardAll = 1; const back = S.readSave(JSON.parse(JSON.stringify(save))); assert.deepEqual(back.totals, save.totals);
  assert.match(photo, /if \(!s\.totals\[q\.key\]\)/, 'coins only the first time'); assert.match(photo, /owned\(\) === PLACES\.length && !s\.totals\.cardAll/);
});
