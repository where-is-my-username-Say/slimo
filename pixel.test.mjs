import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import './slimo-bakery.js'; import './slimo-wilds-sets.js'; import './slimo-isle-sets.js'; import './slimo-recipes.js'; import './slimo-gear.js';
const read = f => readFileSync(new URL(f, import.meta.url), 'utf8'), G = globalThis.SlimoGear;
// The layout file runs in the page; here only its plain rules are taken out and tried on many screens.
function pads(w, h, store = null) {
  const src = read('./slimo-layout.js'), a = src.indexOf("  const ROUND = {"), b = src.indexOf('  // ------------------------------------------------------------ putting them there'), c = vm.createContext({ innerWidth: w, innerHeight: h, settings: { btn: 1, btnOp: 1, stickSize: 1 }, store });
  return vm.runInContext('(() => {' + src.slice(a, b).replace(/const probe = [^\n]*\n\s*const inset = [^\n]*\n/, 'const inset = () => ({ r: 0, b: 0, l: 0 });\n').replace('clean(readStore(KEY, null))', 'clean(store)') + ' return { ROUND, BOX, HOME, ids, clean, home, where, width }; })()', c);
}
const SCREENS = [[844, 390], [667, 375], [932, 430], [1024, 768], [390, 844], [360, 640], [430, 932]];
test('on every screen the fight buttons are inside it and none covers another', () => {
  for (const [w, h] of SCREENS) { const P = pads(w, h), list = Object.keys(P.ROUND).map(id => { const [x, y] = P.home(id); return { id, x: x * w, y: y * h, r: P.width(id, 1) / 2 }; }); for (const q of list) assert.ok(q.x - q.r >= 0 && q.x + q.r <= w && q.y - q.r >= 0 && q.y + q.r <= h, [w, h, q.id].join()); for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) { const a = list[i], b = list[j]; assert.ok(Math.hypot(a.x - b.x, a.y - b.y) > (a.r + b.r) * .93, [w, h, a.id, b.id].join(' ')); } }
});
test('a saved layout is used, kept apart for upright and sideways, and broken ones are ignored', () => {
  const mine = { land: { slap: [.5, .5, 1.4, .6], stick: ['x', 1, 1, 1], nova: [9, -4, 99, 0] }, port: { slap: [.2, .8, 1, 1] }, hack: 1 }; const P = pads(844, 390, mine), V = pads(390, 844, mine); assert.deepEqual([...P.where('slap')], [.5, .5, 1.4, .6]); assert.deepEqual([...V.where('slap')], [.2, .8, 1, 1]); assert.deepEqual([...P.where('stick')], [...P.home('stick')]); assert.deepEqual([...P.where('nova')], [1, 0, 2, .15]);
  for (const bad of [null, 5, 'x', [], { land: 7 }]) assert.deepEqual([...pads(844, 390, bad).where('jump')], [...pads(844, 390).home('jump')]);
});
await import('./slimo-gfx.js');
test('every setting has a place on one of the pages', () => {
  const game = read('./slimo-game.js'), list = read('./slimo-layout.js'), keys = [...game.slice(game.indexOf('const defaults = {'), game.indexOf('};', game.indexOf('const defaults = {'))).matchAll(/([a-zA-Z]+):/g)].map(m => m[1]).filter(k => k !== 'prefersReduced').concat(Object.keys(globalThis.SlimoGfx.defaults)); assert.ok(keys.length > 25);
  for (const k of keys) assert.equal(list.split(`['${k}', `).length - 1, 1, k); for (const p of ['Graphics', 'Controls', 'Sensitivity', 'Sound', 'Camera', 'Game']) assert.ok(list.includes(`['${p}', [`), p);
});
test('selling pays much less than buying costs, and monsters carry less', () => {
  for (const r of [0, 2, 4]) { const i = { b: 'katana', r, l: 12, u: 0, a: [] }; assert.ok(G.price(i) > G.value(i) * 10); assert.ok(G.value(i) >= 1); }
  assert.match(read('./slimo-realm.js'), /coins: \[1, 3\]/);
});
test('walking leaves no clouds: grass makes no dust and trails stay where they were put', () => {
  assert.doesNotMatch(read('./slimo-nature.js').split('\n').find(l => l.includes('rustle')), /particles\(m\.x/); const t = read('./slimo-trails.js'); assert.doesNotMatch(t, /particles\(/); for (const id of ['bubbles', 'petals', 'sparks', 'embers', 'stars', 'rainbow', 'firesteps', 'starlight']) { const art = t.match(new RegExp(id + ": '([^']+)'"))[1].split('|'); assert.equal(art.length, 7); assert.ok(art.every(l => l.length === 7), id); }
});
test('the pictures of the fight buttons are closed shapes on one board, and the skin is all vector', () => {
  const p = read('./slimo-pixel.js'); for (const id of ['slap', 'spit', 'dash', 'jump', 'nova']) { const d = p.match(new RegExp(id + ": '(M[^']+Z)'"))[1]; for (const n of d.match(/[\d.]+/g)) assert.ok(+n >= 0 && +n <= 32, id + ' ' + n); }
  assert.doesNotMatch(read('./slimo-pixel.css'), /image\/png/); assert.doesNotMatch(read('./slimo-pixel.css'), /image-rendering:pixelated/);
});
