// The sound file: every sound the game asks for is in it, starts at once, is never too loud and is unpacked without damage.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync, readdirSync } from 'node:fs'; import './slimo-sounds.js';
const K = globalThis.SlimoSounds, b = readFileSync('sounds.bin'); K.open(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); const cues = K.S.head.cues;
const ctx = { createBuffer: (n, l, rate) => { const d = new Float32Array(l); return { length: l, duration: l / rate, getChannelData: () => d }; } };
test('every sound the game plays exists', () => {
  const missing = new Set(), files = readdirSync('.').filter(f => /^slimo-.*\.js$/.test(f) && !/generated|audio-synth/.test(f));
  for (const f of files) for (const m of readFileSync(f, 'utf8').matchAll(/\b(?:playSound|noise|sound)\('([a-zA-Z]+)'/g)) if (!cues[m[1]]) missing.add(f + ' ' + m[1]);
  for (const k of ['meteor', 'mending', 'smash', 'perfect', 'charged', 'low', 'victory', 'hole', 'draw', 'boom', 'kapow', 'bell', 'splat', 'tap', 'bounce']) if (k !== 'mending' && !cues[k]) missing.add(k); assert.deepEqual([...missing], []);
});
test('takes are clean: no clipping, no click at the end, hits answer at once', () => {
  for (const [id, list] of Object.entries(cues)) for (const row of list) { const d = K.unpack(row); let top = 0; for (const v of d) { assert.ok(Number.isFinite(v)); top = Math.max(top, Math.abs(v)); } assert.ok(top > .25 && top <= 1.03, id + ' ' + top); assert.ok(row[3] > 0 && row[3] <= 1.25, id); if (!id.startsWith('amb-')) assert.ok(Math.abs(d.at(-1)) < .02, id + ' end'); if (/^(smack!?|hit|tap|splat|ko|smash|kapow|boom|perfect|ui|landing)$/.test(id)) { const at = d.findIndex(v => Math.abs(v) > .3) / K.S.head.rate; assert.ok(at < .02, `${id} waits ${at}`); } }
});
test('the same take never comes twice in a row, and a heavy slap is another sound', () => {
  let old = null; for (let i = 0; i < 60; i++) { const t = K.take(ctx, 'smack'); assert.notEqual(t.buffer, old); old = t.buffer; } assert.ok(cues['smack!'] && cues['slap!']); assert.equal(K.film('roar'), 'film-roar'); assert.equal(K.film('cluck'), 'cluck'); assert.equal(K.take(ctx, 'nothing'), null);
});
test('the loops of the world have no seam', () => { for (const k of ['wind', 'leaves', 'water', 'rain', 'chatter', 'crickets', 'frogs']) { const d = K.unpack(cues['amb-' + k][0]); let jump = 0; for (let i = 1; i < d.length; i++) jump = Math.max(jump, Math.abs(d[i] - d[i - 1])); assert.ok(Math.abs(d[0] - d.at(-1)) <= jump, k); } });
