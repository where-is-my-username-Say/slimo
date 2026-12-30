'use strict';
// Your own yard and the lost chickens. The rules: what is saved, how many eggs were laid while you were away, what stands where, and where the twelve
// chickens sit that fled when the yard was robbed. Every one you bring home lives in your yard. Eggs only buy things for the yard, never strength.
// Pictures: slimo-coop-ui.js. Bodies: sculpt/make-coop.mjs. The fence and what is solid: W.yard in slimo-world.js. Loads after slimo-world.js and slimo-plays.js.
globalThis.SlimoCoop = (() => {
  const W = globalThis.SlimoWorld, whole = (v, top) => Number.isFinite(v) ? Math.floor(Math.max(0, Math.min(top, v))) : 0, hyp = Math.hypot;
  const EGG = 3 * 3600e3, LEVELS = [{ most: 10, name: 'Small coop' }, { most: 20, name: 'Coop with nests', coins: 2500, eggs: 10 }, { most: 36, name: 'Coop with a bell tower', coins: 20000, eggs: 30 }], GROW = 20 * 60e3;
  // Six places for things, and what can stand there. r: how much room it takes.
  const PLACES = [[-2.9, -6.6, 'Left of the gate'], [2.9, -6.6, 'Right of the gate'], [8.7, -5.7, 'Corner by the road'], [8.6, -1.1, 'By the east fence'], [-8.9, .2, 'By the west fence'], [2.6, 3.6, 'Between pond and coop']];
  const DECO = { sign: { name: 'Signpost', eggs: 3, r: .4 }, bench: { name: 'Bench', eggs: 5, r: .8 }, lantern: { name: 'Lantern', eggs: 6, r: .35 }, table: { name: 'Table for three', eggs: 9, r: .9 }, tree: { name: 'Apple tree', eggs: 12, r: .4 }, well: { name: 'Well', eggs: 15, r: .85 }, mill: { name: 'Windmill', eggs: 20, r: .75 }, statue: { name: 'Statue of you', eggs: 28, r: .6 } }, decoIds = Object.keys(DECO), PLANTS = { a: { name: 'Tulips', eggs: 2 }, b: { name: 'Sunflowers', eggs: 3 }, c: { name: 'Berries', eggs: 3 } };
  // ------------------------------------------------------------ the twelve. how: what you have to do. All places are worked out from the world, so none stands in a wall.
  const zone = id => W.zones.find(z => z.id === id), near = (x, z, r = 1.2) => { const p = W.nearestWalkable(x, z, r); return { x: +p.x.toFixed(2), z: +p.z.toFixed(2) }; };
  const LOST = (() => {
    const camps = globalThis.SlimoPlays?.camps || [];
    // An open spot near there: room to walk around it, no tree over it, not in the middle of the road.
    const open = (x, z, r = 2) => { for (let d = 0; d < 26; d += 1.5) for (let i = 0, n = Math.max(1, Math.round(d * 3)); i < n; i++) { const a = i / n * 6.283, px = x + Math.sin(a) * d, pz = z + Math.cos(a) * d; if (W.isPositionWalkable(px, pz, r) && W.roadDistance(px, pz) > 3.2 && (r < 2 || camps.every(c => hyp(c.x - px, c.z - pz) > 15)) && !W.trees.some(t => hyp(t.x - px, t.z - pz) < 4.6 + (t.s || 1))) return { x: +px.toFixed(2), z: +pz.toFixed(2) }; } return near(x, z); };
    const campOf = (land, n) => camps.filter(c => (c.land || W.landAt(c.x, c.z)?.id) === land)[n] || zone(land), beside = (q, a, d) => open(q.x + Math.sin(a) * d, q.z + Math.cos(a) * d, 1.4), used = [], treeNear = (x, z) => { let best = null, least = 1e9; for (const t of W.trees) { const d = hyp(t.x - x, t.z - z); if (d < least && t.r && !W.inTown(t.x, t.z, 4) && W.roadDistance(t.x, t.z) < 16 && W.isPositionWalkable(t.x + (t.r || .5) + 1.1, t.z, .8) && !used.includes(t)) { least = d; best = t; } } used.push(best); { let way = 0, least = 1e9; for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283, px = best.x + Math.sin(a) * (best.r + 2.4), pz = best.z + Math.cos(a) * (best.r + 2.4), d = W.roadDistance(px, pz); if (W.isPositionWalkable(px, pz, 1) && d < least) { least = d; way = a; } } return { x: best.x, z: best.z, tree: true, r: best.r, way }; } };
    const offshore = () => { for (let i = 0; i < 460; i++) { const a = 1.95 + i * .013, s = Math.sin(a), c = Math.cos(a); for (let d = .9; d < 1.35; d += .01) { const x = s * W.x * d, z = c * W.z * d; if (W.sea.coast(x, z) < -16) { const free = !W.stacks.some(o => hyp(o.x - x, o.z - z) < o.r + 7); if (free && !(W.trade?.docks || []).some(k => hyp(k.x - x, k.z - z) < 130) && W.sea.coast(x, z) > -30) return { x: +x.toFixed(1), z: +z.toFixed(1) }; break; } } } return { x: 0, z: W.z * 1.1 }; };
    const isle = (id, a, d) => { const q = W.isles.find(q => q.id === id); return q ? near(q.x + Math.sin(a) * q.r * d, q.z + Math.cos(a) * q.r * d) : near(0, 100); }, mine = W.structures.find(o => o.kind === 'mine');
    return [
      { name: 'Clover', how: 'tree', color: 0xffffff, land: 'Whispering Woods', hint: 'High up in a tree by the road.', ...treeNear(128, -62) },
      { name: 'Ginger', how: 'run', color: 0xf0a860, land: 'Whispering Woods', hint: 'She runs in circles in the Lantern Glade.', ...open(150, -112) },
      { name: 'Maple', how: 'cage', color: 0xc87a4a, land: 'Whispering Woods', hint: 'Bandits keep her in a cage in their camp.', ...beside(campOf('meadow', 0), 1.2, 4.6) },
      { name: 'Moss', how: 'tree', color: 0xb8c890, land: 'Murky Swamp', hint: 'She flew into a tree and does not dare to come down.', ...treeNear(14, 138) },
      { name: 'Pearl', how: 'cage', color: 0xe8e0f0, land: 'Murky Swamp', hint: 'A cage beside a slime pit.', ...beside(campOf('hollow', 1), 4, 4.8) },
      { name: 'Snowy', how: 'ice', color: 0xeaf6ff, land: 'Frozen Peaks', hint: 'Caught in a storm. She stands very, very still.', ...open(-22, -150) },
      { name: 'Frosty', how: 'ice', color: 0xc8dcf0, land: 'Frozen Peaks', hint: 'Frozen, somewhere on the way to the crypt.', ...open(-38, -196) },
      { name: 'Rusty', how: 'cage', color: 0xd86a4a, land: 'Crimson Barracks', hint: 'The war camp took her as a mascot.', ...beside(campOf('ruins', 0), 5, 5) },
      { name: 'Shadow', how: 'shy', color: 0x6a6470, land: 'Forge Wastes', hint: 'It is dark in the Old Mine. Stand very still.', ...near(mine.x + .4, mine.z + 1.5, .7) },
      { name: 'Sailor', how: 'raft', color: 0xd8e8f4, land: 'The sea', hint: 'She floats on a raft off the south coast. You need a boat.', ...offshore() },
      { name: 'Dune', how: 'run', color: 0xf0d8a0, land: 'the desert island', hint: 'Far out, where it is hot. She is fast.', ...isle('desert', 2, .45) },
      { name: 'Coral', how: 'shy', color: 0xffa8b0, land: 'the coral island', hint: 'She listens to the sea and is easily scared.', ...isle('coral', 4, .5) }];
  })(), COUNT = LOST.length;
  // ------------------------------------------------------------ the save. hens: which are home. at: when the eggs were last counted, part: a piece of the next egg.
  function clean(raw) {
    if (!raw || typeof raw !== 'object') return null; const own = Array.isArray(raw.own) ? decoIds.filter(id => raw.own.includes(id)) : [], put = PLACES.map((_, i) => own.includes(raw.put?.[i]) ? raw.put[i] : ''); for (let i = 0; i < put.length; i++) if (put[i] && put.indexOf(put[i]) < i) put[i] = '';
    return { hens: [...new Set((Array.isArray(raw.hens) ? raw.hens : []).filter(n => Number.isInteger(n) && n >= 0 && n < COUNT))].sort((a, b) => a - b), level: Math.max(1, whole(raw.level, LEVELS.length)), eggs: whole(raw.eggs, 9999), nest: whole(raw.nest, LEVELS[2].most), part: Number.isFinite(raw.part) ? Math.max(0, Math.min(.9999, raw.part)) : 0, at: whole(raw.at, 9e15), own, put, beds: [0, 1].map(i => { const b = raw.beds?.[i]; return b && Object.hasOwn(PLANTS, String(b.k)) ? { k: b.k, at: whole(b.at, 9e15) } : null; }), told: whole(raw.told, 1) };
  }
  const fresh = now => clean({ at: now });
  // Counts what was laid since the last time. Nothing is simulated while you are away: it is the time that has passed, and the nests can only hold so many.
  function lay(y, now) { if (!(y.at > 0) || y.at > now) { y.at = now; return y.nest; } const gone = now - y.at, most = LEVELS[y.level - 1].most, n = y.hens.length * gone / EGG + y.part; y.at = now; const got = Math.floor(n); y.part = n - got; y.nest += got; if (y.nest >= most) { y.nest = most; y.part = 0; } return y.nest; }
  const collect = (y, now) => { lay(y, now); const n = y.nest; y.nest = 0; y.eggs = Math.min(9999, y.eggs + n); return n; };
  function rescue(y, i) { if (!LOST[i] || y.hens.includes(i)) return false; y.hens.push(i); y.hens.sort((a, b) => a - b); return true; }
  const next = y => LEVELS[y.level] || null, canBuild = (y, coins) => { const n = next(y); return !!n && coins >= n.coins && y.eggs >= n.eggs; };
  function build(save, y) { if (!canBuild(y, save.coins)) return false; const n = next(y); save.coins -= n.coins; y.eggs -= n.eggs; y.level++; return true; }
  function buy(y, id) { const d = DECO[id]; if (!d || y.own.includes(id) || y.eggs < d.eggs) return false; y.eggs -= d.eggs; y.own.push(id); const free = y.put.indexOf(''); if (free >= 0) y.put[free] = id; return true; }
  function put(y, i, id) { if (i < 0 || i >= PLACES.length || id && !y.own.includes(id)) return false; const was = id ? y.put.indexOf(id) : -1; if (was >= 0) y.put[was] = y.put[i]; y.put[i] = id || ''; return true; }
  function sow(y, i, k, now) { const p = PLANTS[k]; if (!p || i < 0 || i > 1 || y.eggs < p.eggs) return false; y.eggs -= p.eggs; y.beds[i] = { k, at: now }; return true; }
  const grown = (b, now) => b ? Math.max(.12, Math.min(1, (now - b.at) / GROW)) : 0;
  // What friends get to see of it, as one short word: hens . coop . what stands where . beds . cups
  const pack = (y, cups = 0, now = Date.now()) => [y.hens.reduce((n, i) => n | 1 << i, 0).toString(36), y.level, y.put.map(id => id ? decoIds.indexOf(id) + 1 : 0).join(''), y.beds.map(b => b ? b.k + Math.round(grown(b, now) * 9) : '-0').join(''), Math.min(18, cups).toString(36)].join('.');
  function unpack(text) { const m = /^([0-9a-z]{1,4})\.([1-3])\.([0-8]{6})\.((?:[abc-]\d){2})\.([0-9a-i])$/.exec(String(text || '')); if (!m) return null; const mask = parseInt(m[1], 36); return { hens: LOST.map((_, i) => i).filter(i => mask >> i & 1), level: +m[2], put: [...m[3]].map(c => +c ? decoIds[c - 1] : ''), beds: [0, 1].map(i => m[4][i * 2] === '-' ? null : { k: m[4][i * 2], g: m[4][i * 2 + 1] / 9 }), cups: parseInt(m[5], 36) }; }
  // What is solid because somebody put it there. The big things always are: slimo-world.js.
  function solids(putList) { const Y = W.yard, l = Y.solids; l.length = 0; putList.forEach((id, i) => { if (id) { const [a, b] = PLACES[i]; l.push({ kind: 'yard', ...Y.at(a, b), r: DECO[id].r, height: 1.4 }); } }); }
  return Object.freeze({ EGG, LEVELS, GROW, PLACES, DECO, decoIds, PLANTS, LOST, COUNT, clean, fresh, lay, collect, rescue, next, canBuild, build, buy, put, sow, grown, pack, unpack, solids });
})();
if (typeof module === 'object') module.exports = globalThis.SlimoCoop;
