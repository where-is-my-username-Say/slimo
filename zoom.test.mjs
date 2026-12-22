import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import './slimo-zoom.js'; import './slimo-bakery.js'; import './slimo-acting.js';
const Z = globalThis.SlimoZoom, read = f => readFileSync(new URL('./' + f, import.meta.url), 'utf8');
test('pinching apart comes closer, together goes further, and never past the ends', () => {
  assert.ok(Z.pinched(8, 100, 150) < 8); assert.ok(Z.pinched(8, 150, 100) > 8); assert.ok(Math.abs(Z.pinched(Z.pinched(8, 100, 130), 130, 100) - 8) < 1e-9); assert.equal(Z.pinched(8, 100, 9e9), Z.NEAR); assert.equal(Z.pinched(8, 900, 0), Z.FAR);
  assert.ok(Z.wheeled(8, 120) > 8 && Z.wheeled(8, -120) < 8); let d = 8; for (let i = 0; i < 99; i++) d = Z.wheeled(d, 120); assert.equal(d, Z.FAR);
});
test('the settings and the page know the whole range', () => {
  const d = read('slimo-diary.js'); for (const id of ['squish', 'diary']) assert.match(d, new RegExp(`CIN\\.films\\.${id} = \\{`)); const html = read('index.html'); assert.ok(html.indexOf('slimo-zoom.js') > html.indexOf('slimo-pc.js')); for (const f of ['slimo-game.js', 'slimo-layout.js']) assert.match(read(f), new RegExp(`'dist', '[^']+', ('slide', )?${Z.NEAR}, ${Z.FAR},`));
});
test('every picture of the bakery is sound: no attribute twice, every tag closed', () => {
  const B = globalThis.SlimoBakery; for (const id of [...Object.keys(B.food), ...Object.keys(B.drink), 'cupcake']) {
    const svg = decodeURIComponent(B.picture(id).split(',').slice(1).join(',')), open = []; for (const [, end, name, rest] of svg.matchAll(/<(\/?)([a-zA-Z]+)([^>]*)>/g)) { if (end) { assert.equal(open.pop(), name, id); continue; } const names = [...rest.matchAll(/([\w:-]+)="/g)].map(m => m[1]); assert.equal(new Set(names).size, names.length, id + ' has an attribute twice in ' + name); if (!rest.endsWith('/')) open.push(name); } assert.deepEqual(open, [], id);
  }
});
test('a hop never stops half way: the curves run through their points', () => {
  const A = globalThis.SlimoActing; let still = 0; for (let u = .32; u < .95; u += .01) if (Math.abs(A.gait(u + .01, 1).y - A.gait(u, 1).y) < .0008) still++; assert.ok(still <= 2);
  assert.ok(Math.abs(A.ring(1, 0)) === 1 && Math.abs(A.ring(1, 1.9)) < .01 && A.ring(1, -1) === 0);
});
test('the films are all there and end by themselves', () => {
  const f = read('slimo-films.js'); for (const id of ['chicken', 'rescue', 'home', 'stay']) assert.match(f, new RegExp(`CIN\\.films\\.${id} = \\{\\s+long: [\\d.]+`)); const d = read('slimo-diary.js'); for (const id of ['squish', 'diary']) assert.match(d, new RegExp(`CIN\\.films\\.${id} = \\{`)); const html = read('index.html'); assert.ok(html.indexOf('slimo-films.js') > html.indexOf('slimo-prologue.js') && html.indexOf('slimo-films.js') < html.indexOf('slimo-story-ui.js'));
});
