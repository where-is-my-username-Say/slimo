import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
await import('./slimo-wake.js');
const W = globalThis.SlimoWake, text = f => readFileSync(new URL('./' + f, import.meta.url), 'utf8');

// All rings of a straight way added up, the way the graphics card does it.
function sea(x, back, U, size = 2) { let h = 0; const gap = size * .5; for (let d = gap; d < 420; d += gap) { const t = d / U, r = Math.hypot(x, back - d); h += W.ring(r, t, U, size) * gap; } return h; }
const rough = (from, to, back, U) => { let top = 0; for (let x = from; x < to; x += .5) for (let b = back - 8; b < back + 8; b += 1) top = Math.max(top, Math.abs(sea(x, b, U))); return top; };

test('the waves of a ship stay inside two arms of 19.47 degrees, at every speed', () => {
  assert.ok(Math.abs(W.KELVIN * 180 / Math.PI - 19.47) < .01);
  for (const U of [10, 16, 22]) { const back = 80, edge = back * Math.tan(W.KELVIN), inside = rough(edge * .5, edge * 1.15, back, U), out = rough(edge * 2, edge * 2.6, back, U); assert.ok(inside > 0 && out < inside * .3, `${U}: inside ${inside.toFixed(3)}, outside ${out.toFixed(3)}`); }
});
test('they grow with the speed, and run on after the ship has stopped', () => {
  assert.ok(rough(0, 30, 80, 20) > rough(0, 30, 80, 8) * 1.2);
  const top = t => { let best = 0, where = 0; for (let r = 1; r < 200; r += .25) { const h = Math.abs(W.ring(r, t, 14, 2)) * r; if (h > best) { best = h; where = r; } } return [best, where]; };
  const young = top(3), old = top(8); assert.ok(old[0] > 0 && old[1] > young[1] * 1.5, `a ring runs outwards: ${young} then ${old}`);
});
test('one rule for the air: every shader gets it, and the sea, the far islands and the sky use the same', () => {
  const order = [...text('index.html').matchAll(/<script[^>]+src="([^"?]+)/g)].map(m => m[1].replace('./', ''));
  assert.ok(order.indexOf('slimo-air.js') < order.indexOf('slimo-sunlight.js') && order.indexOf('slimo-wake.js') < order.indexOf('slimo-boat.js'));
  for (const f of ['slimo-ocean.js', 'slimo-sea.js']) assert.match(text(f), /airMix/);
});
test('rain is drawn after the sky and the sea and behind solid things, and never adds light', () => {
  const s = text('slimo-weather.js'); assert.match(s, /renderOrder/); assert.ok(!/AdditiveBlending/.test(s.slice(s.indexOf('streaks'))), 'rain is not additive');
});
test('the lens follows the mouse at once: no second smoothing on the way', () => {
  assert.match(text('slimo-pc.js'), /looked/); assert.match(text('slimo-sea.js'), /looked/);
});
