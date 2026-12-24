import test from 'node:test';
import assert from 'node:assert/strict';
import './slimo-pace.js';
// A phone: gpu is the time for a full picture, cpu the time for everything else. The screen shows a new picture every 16.7 ms.
const phone = (gpu, cpu) => scale => Math.max(1, Math.ceil(Math.max(cpu, 2 + gpu * scale * scale) / 16.67 - 1e-6)) * 16.67;
const play = (p, frame, secs) => { let t = 0, changes = 0; while (t < secs) { const ms = frame(p.scale); t += ms / 1000; if (p.sample(ms)) changes++; } return changes; };
test('a phone that cannot draw the full picture in time gets a smaller one and then stays smooth', () => { const p = SlimoPace.make(), f = phone(22, 8); play(p, f, 30); assert.ok(p.scale < .85 && p.scale >= .6, 'scale ' + p.scale); assert.ok(f(p.scale) < 17); assert.ok(play(p, f, 120) <= 6, 'keeps still'); });
test('when the picture is not what takes the time, it stays sharp', () => { const p = SlimoPace.make(); play(p, phone(6, 30), 20); assert.equal(p.scale, 1); assert.ok(play(p, phone(6, 30), 40) <= 5); });
test('a fast phone never loses a pixel, and one hiccup changes nothing', () => { const p = SlimoPace.make(); assert.equal(play(p, phone(7, 6), 60), 0); p.sample(400); p.sample(90); assert.equal(play(p, phone(7, 6), 10), 0); });
test('in a lighter place the picture grows again', () => { const p = SlimoPace.make(); play(p, phone(24, 8), 40); const low = p.scale; assert.ok(low < .9); play(p, phone(6, 6), 300); assert.ok(p.scale > .97, 'back to ' + p.scale); });
