// The people on ships: they stand on planks, never in a barrel, and walk without jumping. The waves under the ship do not lift them.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
await import('./slimo-deckhands.js'); const D = globalThis.SlimoDeckhands;
// A flat deck of 24 by 8, a raised one behind, a mast and a heap of boxes.
const pos = [], quad = (x0, z0, x1, z1, y) => pos.push(x0, y, z0, x1, y, z0, x1, y, z1, x0, y, z0, x1, y, z1, x0, y, z1), box = (x, z, r, y, h) => { quad(x - r, z - r, x + r, z + r, y + h); for (const [a, b, c, d] of [[-r, -r, r, -r], [r, -r, r, r], [r, r, -r, r], [-r, r, -r, -r]]) pos.push(x + a, y, z + b, x + c, y, z + d, x + c, y + h, z + d, x + a, y, z + b, x + c, y + h, z + d, x + a, y + h, z + b); };
quad(-4, -6, 4, 12, 2); quad(-4, -12, 4, -6, 3.5); box(0, 3, .4, 2, 9); box(2.6, 6, .8, 2, 1); box(-2.4, -1, .7, 2, 1);
const things = [[0, 3, .4], [2.6, 6, .8], [-2.4, -1, .7]], book = { Q: { L: 12, B: 4, deck: 2 }, geo: { attributes: { position: { array: new Float32Array(pos) } } }, guns: [], slots: [], wheelAt: { x: 0, y: 3.5, z: -8 }, decks: { floor: t => t < -.5 ? 3.5 : 2, wide: () => 3.75 } };
test('everybody has a place on the planks, away from everything that stands there and from each other', () => {
  const l = D.posts(book, 6); assert.equal(l.length, 6); for (const p of l) for (const q of [p.a, p.b]) { assert.ok(Math.abs(q.x) < 3.75 && Math.abs(q.z) < 11.75); for (const [x, z, r] of things) assert.ok(Math.max(Math.abs(q.x - x), Math.abs(q.z - z)) > r + .3); assert.ok(Math.hypot(q.x, q.z + 8.8) > .8, 'not where you steer'); }
  for (let i = 0; i < l.length; i++) for (let j = 0; j < i; j++) assert.ok(Math.hypot(l[i].a.x - l[j].a.x, l[i].a.z - l[j].a.z) > 1.1); for (const w of D.rail(book, 6)) assert.ok(Math.abs(w.x) > 1.2 && Math.sign(w.x) === w.e);
});
test('they walk from place to place without a jump, at the height of the deck', () => {
  let walked = 0; for (let i = 0; i < 6; i++) { let last = null; for (let t = 0; t < 90; t += 1 / 30) { const w = D.where(book, i, 6, t); assert.ok(Math.abs(w.y - (w.z < -6 ? 3.5 : 2)) < .02, 'on the planks'); if (last) { const v = Math.hypot(w.x - last.x, w.z - last.z) * 30, turn = Math.abs(Math.atan2(Math.sin(w.yaw - last.yaw), Math.cos(w.yaw - last.yaw))) * 30; assert.ok(v < 1.5 && turn < 9, `${i} ${t.toFixed(2)} ${v} ${turn}`); walked += v / 30; } last = w; } } assert.ok(walked > 20);
});
test('no crew is measured from the waves', () => { const city = readFileSync('./slimo-city.js', 'utf8'); assert.match(city, /tools\.lift && !o\.deck/); for (const f of ['slimo-fleet-ui.js', 'slimo-sealife-ui.js', 'slimo-trade-ui.js']) assert.match(readFileSync('./' + f, 'utf8'), /HANDS\.put\(/); });

test('the deck is as solid as it looks: stairs go up, crates and walls do not let you through, a jump gets you on a crate', () => {
  const P = [], quad = (x0, z0, x1, z1, y) => P.push(x0, y, z0, x1, y, z0, x1, y, z1, x0, y, z0, x1, y, z1, x0, y, z1), wall = (x0, x1, z, y0, y1) => P.push(x0, y0, z, x1, y0, z, x1, y1, z, x0, y0, z, x1, y1, z, x0, y1, z);
  quad(-4, -5, 4, 10, 2); quad(-4, -10, 4, -5, 4); wall(-4, 1, -5, 2, 4); wall(3, 4, -5, 2, 4); for (let i = 0; i < 8; i++) quad(1, -5 + i * .25, 3, -4.75 + i * .25, 4 - (i + .5) * .25); quad(-2, 3, -1, 4, 2.8); wall(-2, -1, 3, 2, 2.8);
  const book = { Q: { L: 10, B: 4, open: false }, geo: { attributes: { position: { array: new Float32Array(P) } }, index: null }, decks: { floor: t => t < -.5 ? 4 : 2, wide: () => 4 }, guns: [], slots: [] }, D = globalThis.SlimoDeckhands, go = (o, x, z, n) => { for (let i = 0; i < n; i++) D.step(book, o, x, z, .016, 0); return o; };
  const up = go({ x: 2, z: 0, vy: 0 }, 0, -.05, 150); assert.ok(up.z < -6 && Math.abs(up.y - 4) < .1, 'up the stairs: ' + JSON.stringify(up)); const wallOff = go({ x: -2, z: 0, vy: 0 }, 0, -.05, 200); assert.ok(wallOff.z > -5 && Math.abs(wallOff.y - 2) < .1, 'the wall holds');
  const box = go({ x: -1.5, z: 1.5, vy: 0 }, 0, .05, 60); assert.ok(box.z < 3 && box.y < 2.1, 'the crate holds'); box.vy = 5.5; box.up = true; go(box, 0, .03, 60); assert.ok(Math.abs(box.y - 2.8) < .06, 'you can jump on it: ' + JSON.stringify(box)); const off = go({ x: 0, z: 0, vy: 0 }, .05, 0, 400); assert.ok(off.x < 4 && off.y > 1.9, 'nobody walks off the ship');
});
