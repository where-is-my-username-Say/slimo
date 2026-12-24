import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const read = f => readFileSync(new URL('./' + f, import.meta.url), 'utf8');
function harness() {
  const c = vm.createContext({ console, Math, performance, clamp: (v, a, b) => Math.max(a, Math.min(b, v)), audio: null }); c.globalThis = c; for (const f of ['slimo-isles.js', 'slimo-world.js', 'slimo-audio-synth.js', 'slimo-soundscape.js']) vm.runInContext(read(f), c); return c;
}
test('every loop is audible, never clips and repeats without a click', () => {
  const c = harness(), ids = vm.runInContext('Object.keys(SlimoSoundscape.loops)', c); assert.deepEqual([...ids], ['wind', 'leaves', 'water', 'rain', 'chatter', 'crickets', 'frogs']);
  for (const id of ids) { const d = vm.runInContext(`SlimoSoundscape.make('${id}')`, c); let top = 0, sum = 0, jump = 0; for (let i = 0; i < d.length; i++) { assert.ok(Number.isFinite(d[i]), id); top = Math.max(top, Math.abs(d[i])); sum += d[i] * d[i]; if (i) jump = Math.max(jump, Math.abs(d[i] - d[i - 1])); } assert.ok(top <= .801 && top > .5, id + ' ' + top); assert.ok(Math.sqrt(sum / d.length) > .015, id); assert.ok(Math.abs(d[0] - d[d.length - 1]) <= jump * 1.05, id + ' seam'); }
});
test('the mix follows the place and the hour', () => {
  const c = harness(), mix = (x, z, n) => vm.runInContext(`SlimoSoundscape.mix(${x},${z},${n})`, c), W = vm.runInContext('SlimoWorld', c), t = W.buildings.find(b => b.id === 'arena'), f = W.props.find(p => p.kind === 'fountain'), forge = W.buildings.find(b => b.id === 'forge');
  assert.ok(mix(t.x, t.z, 0).chatter > mix(60, 60, 0).chatter); assert.equal(mix(130, -70, 0).chatter, 0); assert.ok(mix(f.x + 2, f.z, 0).water > .2); assert.ok(mix(forge.x, forge.z, 0).clang > .9); assert.equal(mix(130, -70, 0).crickets, 0); assert.ok(mix(130, -70, 1).crickets > .1); assert.equal(mix(130, -70, 1).birds, 0); assert.ok(mix(0, 126, 1).frogs > mix(0, 126, 0).frogs); assert.equal(mix(130, -70, 1).frogs, 0);
});
test('the game knows every new sound, and each one can be made', () => {
  const c = harness(), game = read('slimo-game.js'), set = game.match(/const generatedCues = new Set\(\[([^\]]+)\]/)[1]; c.ctx = { createBuffer: (n, l) => { const d = new Float32Array(l); return { length: l, getChannelData: () => d }; } };
  for (const id of ['swoosh', 'smash', 'kapow', 'boing', 'squish', 'levelup', 'roar', 'chestopen', 'tweet', 'hoot', 'flap', 'rustle', 'cluck', 'clang', 'snore', 'giggle', 'whistle', 'creak']) { assert.ok(set.includes(`'${id}'`), id); c.id = id; const d = vm.runInContext('SlimoAudioSynth.createBank(ctx).get(id).getChannelData(0)', c); let top = 0; for (const v of d) { assert.ok(Number.isFinite(v)); top = Math.max(top, Math.abs(v)); } assert.ok(top > .04 && top <= .851, id + ' ' + top); }
});
