import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import './slimo-bakery.js'; import './slimo-isles.js'; import './slimo-firm.js'; import './slimo-world.js';
import './slimo-hills.js';
const W = globalThis.SlimoWorld, S = globalThis.SlimoHills, read = f => readFileSync(new URL(f, import.meta.url), 'utf8');
const inside = (o, r, run) => { for (let i = 0; i < 260; i++) { const a = i * 2.399, d = r * Math.sqrt(i / 260); run(S.at(o.x + Math.sin(a) * d, o.z + Math.cos(a) * d)); } }, range = (o, r) => { let low = 1e9, high = -1e9; inside(o, r, h => { low = Math.min(low, h); high = Math.max(high, h); }); return high - low; };
test('the town, every base and every boss arena are level', () => {
  for (let x = -70; x <= 70; x += 5) for (let z = -70; z <= 70; z += 5) assert.equal(S.at(x, z), 0); for (const q of W.zones) { assert.ok(range(q.base, q.base.r) < .05, q.id + ' base'); assert.ok(range(q.arena, q.arena.r) < .05, q.id + ' arena'); } for (const q of W.ice) assert.ok(range(q, q.r - 1) < .6);
});
test('every land has real height, and each one is different', () => {
  const spread = {}; for (const q of W.zones) { const list = []; inside(q, 78, h => list.push(h)); list.sort((a, b) => a - b); spread[q.id] = list[Math.floor(list.length * .96)] - list[Math.floor(list.length * .04)]; } for (const [id, s] of Object.entries(spread)) assert.ok(s > (id === 'hollow' ? .8 : 6), id + ' ' + s.toFixed(1));
  const of = id => W.zones.find(q => q.id === id); assert.ok(S.at(of('lake').base.x, of('lake').base.z) > 15); assert.ok(S.at(of('obsidian').arena.x, of('obsidian').arena.z) > 12); let rim = 0; for (let a = 0; a < 6.28; a += .05) { const k = 1 / Math.max(Math.abs(Math.sin(a)) / (W.x + 150), Math.abs(Math.cos(a)) / (W.z + 150)); if (S.rise(Math.sin(a) * k, Math.cos(a) * k) < -1) rim++; } assert.ok(rim > 105, 'the sea lies all round: ' + rim);
});
test('roads climb gently and nothing you walk on is a wall', () => {
  for (const r of [...W.roads, ...W.spurs]) for (let i = 1; i < r.points.length; i++) { const a = r.points[i - 1], b = r.points[i], d = Math.hypot(a.x - b.x, a.z - b.z); if (d > .5) assert.ok(Math.abs(S.at(a.x, a.z) - S.at(b.x, b.z)) / d < .75, `${a.x | 0},${a.z | 0}`); }
  for (let x = -285; x <= 285; x += 7) for (let z = -270; z <= 270; z += 7) { if (W.sea.ring(x, z) > .97 || W.sea.cape(x, z) < 40) continue; const g = Math.hypot(...S.slope(x, z)); assert.ok(g < 1.45, x + ',' + z + ' ' + g.toFixed(2)); }
});
test('water lies level', () => { for (const p of W.stream) if (Math.abs(p.x) < W.x && Math.abs(p.z) < W.z) assert.ok(S.at(p.x, p.z) < .6, `${p.x | 0},${p.z | 0}`); for (const p of W.ponds) assert.ok(S.at(p.x, p.z) < .5); });
test('it is the same map every time, and fights never see it', () => {
  let sum = 0; for (let i = 0; i < S.H.length; i++) { assert.ok(Number.isFinite(S.H[i]) && S.H[i] >= S.SEA - 1e-4 && S.H[i] < 88); sum = (sum * 31 + Math.round(S.H[i] * 10)) % 1000003; } assert.equal(S.H.length, S.NX * S.NZ); assert.ok(sum !== 0);
  for (const f of ['./slimo-realm.js', './slimo-realm-net.js', './slimo-legend.js', './slimo-beasts.js', './worker.js', './slimo-combat-core.js']) assert.doesNotMatch(read(f), /SlimoHills/); assert.equal(S.lift(150, -60), 0); // Off until the open world is drawn.
});
test('hand-written shaders get the height too, and the sky does not', () => {
  const src = read('./slimo-hills.js'); assert.match(src, /ShaderMaterial\.prototype\.onBeforeCompile/); assert.match(src, /worldPosition\.y\+=hillHere/); assert.match(read('./slimo-game.js'), /groveSky\.material\.userData\.level = true/); assert.match(read('./slimo-trees.js'), /hillLift\(instanceMatrix\[3\]\.xz\)/);
});

test('roads, buildings and water fit the hills', () => {
  const c = { console, Math, Float32Array, document: { createElement: () => ({ getContext: () => ({}) }) } }; c.globalThis = c; c.self = c; vm.createContext(c);
  for (const f of ['three-r128.min.js', 'slimo-isles.js', 'slimo-world.js', 'slimo-hills.js']) vm.runInContext(readFileSync(new URL('./' + f, import.meta.url), 'utf8'), c);
  const r = vm.runInContext(`(() => { const S = SlimoHills, W = SlimoWorld, T = THREE; let worst = 0, area = 0, cut = 0;
    const strip = []; for (let i = 0; i < 12; i++) { const x = 130 + i * 9, z = -120 + Math.sin(i) * 9; strip.push(x, 0, z - 3, x, 0, z + 3); } const idx = []; for (let i = 0; i < 11; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(strip, 3)); g.setIndex(idx); const size = q => { const p = q.attributes.position.array, n = q.index.array; let s = 0; for (let i = 0; i < n.length; i += 3) { const [a, b, d] = [n[i] * 3, n[i + 1] * 3, n[i + 2] * 3]; s += Math.abs((p[b] - p[a]) * (p[d + 2] - p[a + 2]) - (p[d] - p[a]) * (p[b + 2] - p[a + 2])) / 2; } return s; };
    const d = S.drape(g), p = d.attributes.position.array, n = d.index.array; cut = n.length / 3; area = size(d) / size(g);
    for (let i = 0; i < n.length; i += 3) { const v = [0, 1, 2].map(e => [p[n[i + e] * 3], p[n[i + e] * 3 + 2]]), m = [(v[0][0] + v[1][0] + v[2][0]) / 3, (v[0][1] + v[1][1] + v[2][1]) / 3]; worst = Math.max(worst, Math.abs(S.at(...m) - (S.at(...v[0]) + S.at(...v[1]) + S.at(...v[2])) / 3)); }
    let hang = 0, tilt = 0; for (const o of W.structures) { const y = S.hold(o); if (typeof y !== 'number') continue; hang = Math.max(hang, y - S.at(o.x, o.z)); const q = [o.x - 1, 2, o.z - 1, o.x + 1, 2, o.z + 1]; S.straighten(q, 0, 2, y); tilt = Math.max(tilt, Math.abs(q[1] + S.at(q[0], q[2]) - q[4] - S.at(q[3], q[5]))); }
    const pairs = W.structures.filter(o => o.main && o.cx !== undefined).map(o => Math.abs(S.hold(o) - S.hold(W.structures.find(q => q !== o && q.kind === o.kind && q.cx === o.cx))));
    return { worst, area, cut, hang, tilt, pairs: Math.max(...pairs), sea: S.sea('vec4 w=modelMatrix*vec4(position,1.);') }; })()`, c);
  assert.ok(r.worst < 1e-3, 'no piece of a road crosses an edge of the ground: ' + r.worst); assert.ok(Math.abs(r.area - 1) < 1e-3 && r.cut > 60); assert.ok(r.hang < 1e-6, 'no building hangs in the air'); assert.ok(r.tilt < 1e-6, 'buildings stand straight'); assert.ok(r.pairs < 1e-6, 'both feet of an arch stand level'); assert.match(r.sea, /hillFrom/);
});
