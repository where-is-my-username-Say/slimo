// Loose things: they fall on the ground, not through it, lie on a side in the end, break when hit hard, and set each other off.
import test from 'node:test'; import assert from 'node:assert/strict'; await import('./slimo-smash.js'); const { KINDS, Field, low, mat } = globalThis.SlimoSmash;
const run = (f, s) => { for (let i = 0; i < s * 60; i++) f.step(1 / 60); };
test('everything thrown comes to rest on the ground, flat on a side, in a few seconds', () => {
  for (const kind of Object.keys(KINDS)) for (let n = 0; n < 6; n++) { const f = new Field({ ground: () => 2 }), k = { ...KINDS[kind] }, b = f.put(kind, 0, 0, { y: 1.5 + n * .4, q: [.3 + n * .1, -.2 * n, .5, .6], v: [n - 2, 2, 3 - n], w: [n * 2, 3, -n * 3] }); b.k = { ...k, at: 0 };
    for (let i = 0; i < 60 * 12; i++) { f.step(1 / 60); assert.ok(b.y + low(b.k, b.q)[1] >= 2 - .02, kind + ' is under the ground'); assert.ok([b.x, b.y, b.z, ...b.q].every(Number.isFinite), kind); } assert.ok(b.rest, `${kind} ${n} never lies still: ${b.v.map(v => v.toFixed(2))} ${b.w.map(v => v.toFixed(2))}`); if (!k.ball) assert.ok(Math.max(...mat(b.q).slice(3, 6).map(Math.abs)) > .995, kind + ' stands on an edge'); assert.ok(b.y - 2 < Math.max(...k.half) + .02 && Math.hypot(b.x, b.z) < 14, kind); }
});
test('a slap sends a barrel away and breaks it into pieces, softly it only rolls', () => {
  const f = new Field(), b = f.put('barrel', 0, 1.6); assert.ok(b.rest); assert.equal(f.slap(0, 0, 0, { hard: 5 }), 1); run(f, .4); assert.ok(b.z > 2.1); run(f, 5); assert.ok(f.list.includes(b));
  const g = new Field(); g.put('barrel', 0, 1.6); g.slap(0, 0, 0, { hard: 14 }); run(g, .5); assert.equal(g.list.filter(q => q.kind === 'barrel').length, 0); assert.ok(g.list.filter(q => q.kind === 'plank').length >= 5); const back = new Field(); back.put('barrel', 0, -2); assert.equal(back.slap(0, 0, 0), 0);
});
test('one thing sets off the next, and a stall comes down with all its fruit', () => {
  const f = new Field(); f.put('barrel', 0, 1.5); const far = f.put('bucket', 0, 4.2); f.slap(0, 0, 0, { hard: 9 }); run(f, 2); assert.ok(Math.hypot(far.x, far.z - 4.2) > .2, 'the bucket did not move'); const s = f.stall(10, 0, 0, ['apple', 'melon']), held = f.list.filter(b => b.held === s); assert.ok(held.length > 8); run(f, 1); assert.ok(held.every(b => b.held)); f.slap(10, 2.4, Math.PI); assert.ok(s.down); run(f, 8); assert.ok(held.filter(b => f.list.includes(b)).every(b => !b.held && b.rest));
});
test('walls hold them, and there are never too many', () => {
  const f = new Field({ free: x => x < 3 }, 40); for (let i = 0; i < 12; i++) f.kick(f.put('crate', 0, i * 2), 1, 0, 16); run(f, 4); assert.ok(f.list.every(b => b.x < 3.6)); assert.ok(f.list.length <= 40);
});
