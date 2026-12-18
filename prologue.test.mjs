// The first film, the living shadow and the Update button.
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync, existsSync } from 'node:fs';
const read = f => readFileSync(new URL('./' + f, import.meta.url), 'utf8');
test('bodies of shadow are closed, joined shapes', () => {
  class V { constructor(...a) { this.a = a; } } class Geometry { constructor() { this.attributes = {}; } setAttribute(n, a) { this.attributes[n] = a; } setIndex(i) { this.index = i; } computeBoundingSphere() {} }
  const T = { BufferGeometry: Geometry, Float32BufferAttribute: class { constructor(a, n) { this.array = a; this.count = a.length / n; } }, Color: class { convertSRGBToLinear() { return this; } }, Vector3: V }, c = vm.createContext({ THREE: T, console, Math }); c.globalThis = c; vm.runInContext(read('slimo-shade.js'), c);
  const S = c.SlimoShade, ball = S.carve(p => Math.hypot(...p) - 1, [-1.3, -1.3, -1.3], [1.3, 1.3, 1.3], .2), p = ball.attributes.position.array, edges = new Map(); for (let i = 0; i < p.length; i += 3) assert.ok(Math.abs(Math.hypot(p[i], p[i + 1], p[i + 2]) - 1) < .06);
  for (let i = 0; i < ball.index.length; i += 3) for (let j = 0; j < 3; j++) { const a = ball.index[i + j], b = ball.index[i + (j + 1) % 3], k = Math.min(a, b) + ':' + Math.max(a, b); edges.set(k, (edges.get(k) || 0) + 1); } assert.ok([...edges.values()].every(n => n === 2));
  for (const [f, lo, hi, step] of [[S.torso, [-1.9, -1.45, -1.75], [1.9, 5.8, 1.85], .2], [S.limb, [-.6, -1.75, -.6], [1.5, .6, 2.4], .12]]) { const g = S.carve(f, lo, hi, step); assert.ok(g.attributes.position.count > 400); assert.ok(g.attributes.normal.array.every(Number.isFinite)); for (let i = 0; i < 3; i++) for (let k = i; k < g.attributes.position.array.length; k += 3) { const v = g.attributes.position.array[k]; assert.ok(v > lo[i] + step * .5 && v < hi[i] - step * .5); } }
});
test('the Update button only trusts a newer, well-formed version, and every number agrees', () => {
  const node = () => ({ append() {}, hidden: false, textContent: '' }), c = vm.createContext({ console, document: { createElement: node, addEventListener() {} }, $: node, addEventListener() {}, setTimeout() {}, Date, Number }); c.globalThis = c; vm.runInContext(read('slimo-update.js'), c); const U = c.SlimoUpdate, here = JSON.parse(read('app-version.json'));
  assert.equal(here.code, U.VERSION.code); assert.equal(here.name, U.VERSION.name); assert.equal(U.newer(U.clean(here)), false); assert.equal(U.newer(U.clean({ code: here.code + 1, name: '9.9' })), true); for (const bad of [null, {}, { code: '99', name: '1' }, { code: 99, name: '<b>' }, { code: -1, name: '1' }, { code: 1.5, name: '1' }]) assert.equal(U.clean(bad), null);
  assert.ok(JSON.parse(read('vercel.json')).headers.some(h => h.source === '/app-version.json' && h.headers.some(q => q.key === 'Access-Control-Allow-Origin')));
});
test('looking far up and down swings the camera without ever turning it over', () => {
  const g = read('slimo-game.js'), from = g.indexOf('const LOOK = {'), part = g.slice(from, g.indexOf('function aimCamera', from)), look = new Function('clamp', part + 'return { LOOK, lookFar };')((v, a, b) => Math.max(a, Math.min(b, v))), p3 = (x, y, z) => ({ x, y, z, set(a, b, c) { Object.assign(this, { x: a, y: b, z: c }); } }); let last = null;
  for (let pitch = look.LOOK.up; pitch <= look.LOOK.down; pitch += .05) { const q = Math.max(-.15, Math.min(.49, pitch)), spot = p3(.98, 2.68 + q * 3.8, -7.25), target = p3(0, 1.05 - Math.tan(q - .14) * 12, 17); look.lookFar(pitch, spot, target, 0, 1.2, 0); const a = Math.atan2(target.y - spot.y, Math.hypot(target.x - spot.x, target.z - spot.z)); assert.ok(target.z > spot.z && Math.abs(a) < 1.55 && spot.y > .5); if (last !== null) assert.ok(a < last + 1e-6 && last - a < .12, pitch + ' ' + a); last = a; } assert.ok(last < -1.3);
});
test('the first film has its place, its light and its sound', () => {
  const s = read('slimo-prologue.js'); assert.match(s, /CIN\.films\.world = \{/); assert.match(s, /SlimoCastle\.forget\(\)/); assert.ok(existsSync(new URL('./atomic-fx.mp3', import.meta.url))); assert.match(read('slimo-audio-files.js'), /"atomic-fx"/); const h = read('index.html'), at = f => h.indexOf('"./' + f + '"'); assert.ok(at('slimo-shade.js') > 0 && at('slimo-shade.js') < at('slimo-cinema.js') && at('slimo-cinema.js') < at('slimo-prologue.js') && at('slimo-prologue.js') < at('slimo-story-ui.js')); assert.ok(at('slimo-update.js') < at('slimo-layout.js'));
});
test('the lighter drawing keeps its promises', () => {
  const m = read('slimo-meadow-map.js'), r = read('slimo-run-view.js'), g = read('slimo-game.js');
  assert.match(m, /e \* px <= \.5 \* d/); assert.match(m, /m\.layers\.mask & 64/); assert.match(read('slimo-shadows.js'), /!o\.userData\.low/);
  assert.match(r, /cull: !shadow/); assert.match(r, /wet = \(globalThis\.SlimoWeather\?\.now\.wet \|\| 0\) > \.03/); assert.match(r, /L\.err \* r \* px <= \.5/);
  const at = g.indexOf('meadowExpansion.lod?.(camera)'), aim = g.indexOf('aimCamera(Math.min(dt'), draw = g.indexOf("(typeof SlimoGraphics === 'object' ? SlimoGraphics : sunLighting).render("); assert.ok(aim > 0 && at > aim && draw > at);
});
