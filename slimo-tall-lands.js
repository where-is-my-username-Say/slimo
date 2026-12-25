'use strict';
// The monsters of the last island (slimo-tall.js), three kinds for every step and what sits at the end of each: the Wavemaker on the
// coast, the Old Canopy in the jungle, the Last Giant on the ridge and the First Dragon on the crown. Pure rules, built from the pieces
// in slimo-wilds.js. Bodies: sculpt/make-tall.mjs. Loads after slimo-thunder-temple.js.
(() => {
  if (!globalThis.SlimoTall || !globalThis.SlimoWilds?.add) return;
  const { K, add, S, C, TAU, far } = globalThis.SlimoWilds, G = globalThis.SlimoTall, W = globalThis.SlimoWorld, PI = Math.PI, turnTo = (m, t) => Math.atan2(t.x - m.x, t.z - m.z), way = (o, a, d) => ({ x: o.x + S(a) * d, z: o.z + C(a) * d }), arena = id => W.isles.find(q => q.id === id).arena, tier = id => G.tiers[G.byId[id].step], who = (R, m, t) => R.players.get(m.target) || t;
  const warn = r => (R, m) => R.say('warn', m.x, m.z, { r, t: m.wind, m: m.id }), lane = (l, w) => (R, m, t, a) => R.lane(m, l, w, m.wind, a), none = () => {};
  // Pieces that several of them use. star: a ring of things that go outwards.
  const star = (R, m, n, o, from = R.random() * TAU) => { for (let i = 0; i < n; i++) R.mover(m, { ...o, a: from + i / n * TAU }); };
  const roster = (a, b, c, boss) => [a, b, c, a, c, b, a, b, c, a, b, boss];

  // ------------------------------------------------------------ the Breaker Coast
  add({
    id: 'breaker', boss: 'wavemaker', tier: tier('breaker'),
    kinds: {
      plankcrab: K('Plank Crab', 1.12, 1.7, 1.2, 4.2, 'plankslam', 10, 3.8, 0xd8583c), driftman: K('Driftwood Man', 1.14, 1.6, 1.25, 3.6, 'chainswing', 11, 4, 0x8a7258), stormgull: K('Storm Gull', 1.04, 1.1, 1.2, 6, 'gulldive', 14, 3.5, 0xf4f2ea, { fly: true }),
      wavemaker: K('The Wavemaker', 2.4, 1.75, 1.2, 3.4, 'boss', 6.4, 2, 0x4fc8d8)
    },
    roster: roster('plankcrab', 'stormgull', 'driftman', 'wavemaker'), ARMOUR: { plankcrab: 4 },
    WANT: { plankslam: 5, chainswing: 6.5, gulldive: 9 }, WIND: { plankslam: .7, chainswing: .8, gulldive: .6 }, SHY: ['gulldive'],
    TELL: { plankslam: lane(8, 1.4), chainswing: warn(5.4), gulldive: lane(13, 1.2) },
    GO: {
      // The plank comes down flat. Then it runs sideways, because it can.
      plankslam: (R, m, t, big) => { const hit = a => { R.line(m, a, 8, 1.4, .02, 1.15, { k: 'bark' }); R.say('wland', m.x, m.z, { m: m.id, r: 3, k: 'wood' }); }; hit(m.r); for (let i = 1; i < (big ? 4 : 2); i++) R.again(m, t, i * .7, p => { const a = turnTo(m, p) + (i % 2 ? 1.3 : -1.3); R.rush(m, a, 5, 16, { k: 'dash' }); R.again(m, p, .42, q => { const b = R.face(m, q); R.lane(m, 8, 1.4, .3, b); R.again(m, q, .3, () => hit(b)); }); }); R.again(m, t, big ? 3.1 : 1.8, p => R.wall(m, { k: 'wave', a: turnTo(m, p), x: m.x, z: m.z, n: big ? 5 : 3, w: 1.6, v: 9, T: 1.5, h: 1.1, hurt: .8 })); },
      // An anchor on a chain, all the way round, and then straight at you.
      chainswing: (R, m, t, big) => { const n = big ? 3 : 2; for (let i = 0; i < n; i++) R.again(m, t, i * .55 + .01, () => { R.say('wland', m.x, m.z, { m: m.id, r: 5, k: 'dust' }); R.hurt(m, m.x, m.z, 5.4, .95, { push: 12, launch: 4 }); R.swell(m, m.x, m.z, 8 + i * 2, 9, .6, 1.3); }); R.again(m, t, n * .55 + .35, p => { const a = R.face(m, p); R.lane(m, 14, .9, .45, a); R.again(m, p, .45, () => { R.mover(m, { k: 'anchor', p: 'boom', a, L: 14, T: 1.6, r: 1.1, h: 1.4, hurt: 1.1, push: -9 }); if (big) for (const e of [-1, 1]) R.mover(m, { k: 'anchor', p: 'boom', a: a + e * .5, L: 12, T: 1.6, r: 1, h: 1.4, hurt: .9, push: -7 }); }); }); },
      gulldive: (R, m, t, big) => { const n = big ? 4 : 2; for (let i = 0; i < n; i++) R.again(m, t, i * .75 + .01, p => { const a = i ? R.face(m, p) : m.r; R.rush(m, a, 8, 17, { k: 'dash' }); if (i < n - 1) R.again(m, p, .5, q => R.lane(m, 13, 1.2, .25, turnTo(m, q))); }); R.again(m, t, n * .75 + .2, p => { for (let i = 0; i < (big ? 7 : 4); i++) R.lob(m, i ? way(p, R.random() * TAU, 1 + R.random() * 3) : R.lead(p, .5), { k: 'mud', t: .7 + i * .08, r: 1.5, h: 4, y: 3, hurt: .6 }); star(R, m, big ? 9 : 6, { k: 'quill', v: 13, T: 1, r: .5, h: 1.4, hurt: .55, push: 4 }); }); }
    },
    moves: { wavemaker: ['tidewall', 'shellspin', 'deepcall', 'mountainstep'] }, LONG: { tidewall: 5.4, shellspin: 5.2, deepcall: 5, mountainstep: 3.8 },
    trials: { wavemaker: { share: .4, name: 'Do Not Breathe With The Sea', beats: [[1.4, 2.0, 3.0, 3.6, 4.6], [1.6, 2.4, 2.9, 4.4]], fake: [[2.5], [2.0, 3.8]] } },
    scripts: { wavemaker: { gap: 1.4, list: [['tidewall', 'trial', 'mountainstep', 'rest', 'deepcall', 'rest'], ['tidewall', 'shellspin', 'rest', 'trial', 'deepcall', 'rest', 'mountainstep', 'rest'], ['shellspin', 'deepcall', 'rest', 'trial', 'tidewall', 'mountainstep', 'rest', 'tidewall', 'shellspin', 'rest']] } },
    BOSS: {
      // It nods, and the sea comes over the wall. There is one gap in every wave.
      tidewall: (R, m, t) => { const n = 3 + m.phase; m.cool = Math.max(m.cool, 1.4 + n * .95); R.say('wcry', m.x, m.z, { m: m.id, t: 1 }); for (let i = 0; i < n; i++) R.later1(m, .4 + i * .95, () => { const p = who(R, m, t), a = i % 2 ? R.random() * TAU : turnTo(m, p), from = way(p, a, -15); R.wall(m, { k: 'wave', a, x: from.x, z: from.z, n: 7, w: 2.2, v: 11.5, T: 2.8, h: 1.25, hurt: 1.05 }); }); },
      // Head in, legs in. A mountain that turns.
      shellspin: (R, m, t) => { const n = 3 + m.phase; m.cool = Math.max(m.cool, 1.2 + n * 1.0); for (let i = 0; i < n; i++) R.later1(m, i * 1.0 + .01, () => { const p = who(R, m, t), a = R.face(m, R.lead(p, .3)); R.lane(m, 17, 2.4, .45, a); R.later1(m, .45, () => { R.rush(m, a, 9, 17, { k: 'roll' }); star(R, m, 6 + m.phase * 2, { k: 'shard', v: 10, T: 1.5, r: .6, h: 1.2, hurt: .6, push: 6 }); }); }); R.later1(m, n * 1.0 + .5, () => { m.open = Math.max(m.open || 0, R.time + 1.6); }); },
      // It calls down, and the water below answers under your feet.
      deepcall: (R, m, t) => { const n = 9 + m.phase * 4; m.cool = Math.max(m.cool, 1.4 + n * .22); R.say('wcry', m.x, m.z, { m: m.id, t: 1 }); R.breathe(m, { k: 'water', l: 13, w: .34, t: 2.0, turn: .7, hurt: .55, push: 10 }); for (let i = 0; i < n; i++) R.later1(m, .3 + i * .22, () => { const p = who(R, m, t), at = i % 3 ? way(p, R.random() * TAU, 1.5 + R.random() * 6) : R.lead(p, .8); R.rise(m, at.x, at.z, 2.1, .95, 1, { k: 'geyser', h: 5 }); }); },
      mountainstep: (R, m, t) => { const n = 2 + m.phase; void t; m.cool = Math.max(m.cool, 1 + n * .9); m.rooted = R.time + n * .9; for (let i = 0; i < n; i++) R.later1(m, .3 + i * .9, () => { R.say('wland', m.x, m.z, { m: m.id, r: 5, k: 'dust' }); R.hurt(m, m.x, m.z, 5, 1.2, { push: 14, launch: 6 }); R.swell(m, m.x, m.z, 22, 9 + i, .85, 1.6); const a = R.random() * TAU; for (let j = 0; j < 6; j++) { const q = way(m, a + j / 6 * TAU, 9 + i * 1.5); R.rise(m, q.x, q.z, 1.8, .8, .9, { k: 'crystal', h: 3 }); } }); }
    },
    FX: { bigbreaker: (R, p, at) => { const b = Math.atan2(at.x - p.x, at.z - p.z), s = S(b), c = C(b); R.say('wset', at.x, at.z, { k: 'crack', i: p.id }); for (let i = 0; i < 5; i++) R.after(.05 + i * .1, () => { if (!R.alive(p)) return; const u = 2 + i * 2.6, x = p.x + s * u, z = p.z + c * u; R.say('wup', x, z, { r: 2.2, t: .05, k: 'geyser', h: 3 + i }); for (const m of R.near(x, z, 3.6)) R.strike(p, m, 17, { push: 9, lift: 6, stun: .35, heavy: true, el: 'Storm' }); }); } }
  });

  // ------------------------------------------------------------ the Hanging Jungle
  add({
    id: 'hanging', boss: 'oldcanopy', tier: tier('hanging'),
    kinds: {
      longarm: K('Two Storeys Of Arm', 1.16, 1.65, 1.3, 4.6, 'longswing', 11, 3.8, 0x7a4a34), lampmoth: K('Lamp Moth', 1.06, 1.15, 1.2, 4.8, 'dustlight', 13, 3.8, 0xb8f0c8, { fly: true }), fernback: K('Fernback', 1.14, 1.5, 1.25, 5.4, 'fernrush', 12, 3.7, 0x4f9a5a),
      oldcanopy: K('The Old Canopy', 2.3, 1.8, 1.22, 4, 'boss', 6.2, 2, 0x9af07a)
    },
    roster: roster('fernback', 'longarm', 'lampmoth', 'oldcanopy'), ARMOUR: { fernback: 2 },
    WANT: { longswing: 6, dustlight: 9, fernrush: 8 }, WIND: { longswing: .7, dustlight: .7, fernrush: .65 }, SHY: ['dustlight'],
    TELL: { longswing: (R, m) => R.say('bcone', m.x, m.z, { k: m.kind, m: m.id, a: +m.r.toFixed(3), h: 1.2, r: 8, t: m.wind }), dustlight: none, fernrush: lane(14, 1.4) },
    GO: {
      // Left, right, and then both, and you were never out of reach.
      longswing: (R, m, t, big) => { const n = big ? 4 : 2; for (let i = 0; i < n; i++) R.again(m, t, i * .6 + .01, p => { const a = i ? R.face(m, p) : m.r; R.sector(m, a, 8, 1.2, i ? .32 : .02, 1, { k: 'paw', s: i % 2 ? -1 : 1, push: 13 }); }); R.again(m, t, n * .6 + .35, p => { R.leap(m, R.lead(p, .4), { r: 3.6, hurt: 1.25, k: 'dust', max: 12 }); R.again(m, p, .6, () => R.swell(m, m.x, m.z, 11, 9, .8, 1.5)); }); },
      dustlight: (R, m, t, big) => { const n = big ? 8 : 5; for (let i = 0; i < n; i++) R.again(m, t, i * .16 + .01, p => R.mover(m, { k: 'pollen', p: 'snake', a: turnTo(m, p) + (i - (n - 1) / 2) * .22, v: 7, A: 1.6, turn: 4, s: i % 2 ? 1 : -1, T: 2.4, r: .7, h: 1.8, hurt: .6, push: 3 })); R.again(m, t, .9, p => { for (let i = 0; i < (big ? 5 : 3); i++) { const at = i ? way(p, i * 2.1 + R.random(), 3) : R.lead(p, .6); R.rise(m, at.x, at.z, 2, .9, .95, { k: 'moon', h: 4 }); R.pool(m, at.x, at.z, { r: 2, time: 4, wait: .9, slow: .5, hurt: .15, k: 'pollen' }); } }); },
      fernrush: (R, m, t, big) => { const go = a => R.rush(m, a, 9, 17, { k: 'dash', trail: { r: 1.2, time: 2.6, slow: .4, hurt: .15, k: 'venom' } }); go(m.r); for (let i = 1; i < (big ? 4 : 2); i++) R.again(m, t, i * 1.0, p => { const a = R.face(m, p); R.lane(m, 14, 1.4, .35, a); R.again(m, p, .35, () => go(a)); }); R.again(m, t, big ? 4.1 : 1.8, p => { R.face(m, p); for (let i = 0; i < 6; i++) { const q = way(m, m.r, 2.5 + i * 1.8); R.rise(m, q.x, q.z, 1.4, .3 + i * .1, .9, { k: 'root', h: 2.4 }); } }); }
    },
    moves: { oldcanopy: ['antlersweep', 'rootgarden', 'thousandleaves', 'forestrun'] }, LONG: { antlersweep: 3.6, rootgarden: 4.2, thousandleaves: 4.2, forestrun: 4 },
    trials: { oldcanopy: { share: .4, name: 'Walk Like A Leaf', beats: [[1.6, 2.6, 3.1, 4.2], [1.4, 1.9, 3.1, 3.6, 4.8]], fake: [[2.1, 3.7], [2.5]] } },
    scripts: { oldcanopy: { gap: 1.4, list: [['antlersweep', 'trial', 'forestrun', 'rest', 'rootgarden', 'rest'], ['thousandleaves', 'antlersweep', 'trial', 'rootgarden', 'rest', 'forestrun', 'rest'], ['rootgarden', 'forestrun', 'trial', 'thousandleaves', 'antlersweep', 'rest', 'forestrun', 'thousandleaves', 'rest']] } },
    BOSS: {
      antlersweep: (R, m, t) => { const n = 3 + m.phase; m.cool = Math.max(m.cool, 1 + n * .8); m.rooted = R.time + n * .8; for (let i = 0; i < n; i++) R.later1(m, i * .8 + .01, () => { const p = who(R, m, t), a = R.face(m, p); R.sector(m, a, 10, 1.3, .55, 1.1, { k: 'rake', push: 14, s: i % 2 ? -1 : 1 }); R.later1(m, .57, () => { for (let j = -2 - m.phase; j <= 2 + m.phase; j++) R.mover(m, { k: 'needle', a: a + j * .24, v: 13, T: 1.4, r: .5, h: 1.3, hurt: .6, push: 5 }); }); }); },
      // The ground remembers that it was a forest. Rings of roots, from the outside to the middle and back.
      rootgarden: (R, m, t) => { const A = arena('hanging'), n = 3 + m.phase; void t; m.cool = Math.max(m.cool, 1.6 + n * .8); R.say('wcry', m.x, m.z, { m: m.id, t: 1 }); for (let j = 0; j < n; j++) R.later1(m, .4 + j * .8, () => { const r = j % 2 ? 6 + j * 2 : 19 - j * 2, k = Math.round(r * 1.5), gap = Math.floor(R.random() * k); for (let i = 0; i < k; i++) { const e = (i - gap + k) % k; if (e < 3) continue; const q = way(A, i / k * TAU, r); R.rise(m, q.x, q.z, 1.9, .95, 1, { k: 'Roots', h: 3.4 }); } }); },
      thousandleaves: (R, m, t) => { const n = 12 + m.phase * 5; m.cool = Math.max(m.cool, 1.4 + n * .17); m.rooted = R.time + n * .17; const base = turnTo(m, t), arms = 3 + (m.phase > 1); for (let i = 0; i < n; i++) R.later1(m, .3 + i * .17, () => { for (let j = 0; j < arms; j++) R.mover(m, { k: 'petal', a: base + i * .27 + j * TAU / arms, v: 8.5, T: 2.6, r: .55, h: 1.3, hurt: .55, push: 4 }); }); R.later1(m, .6 + n * .17, () => { m.open = Math.max(m.open || 0, R.time + 1.4); }); },
      forestrun: (R, m, t) => { const n = 3 + m.phase; m.cool = Math.max(m.cool, 1.2 + n * .95); for (let i = 0; i < n; i++) R.later1(m, i * .95 + .01, () => { const a = R.face(m, R.lead(who(R, m, t), .25)); R.lane(m, 18, 2.2, .42, a); R.later1(m, .42, () => { R.rush(m, a, 11, 20, { k: 'dash' }); for (let k = 0; k < 6; k++) { const q = way(m, a, 3 + k * 2.6); for (const e of [-1, 1]) { const o = way(q, a + e * PI / 2, 3.4); R.rise(m, o.x, o.z, 1.5, .5 + k * .08, .85, { k: 'root', h: 2.8 }); } } }); }); }
    },
    FX: { fallenforest: (R, p, at, a, list) => { R.say('wset', at.x, at.z, { k: 'crack', i: p.id }); for (let i = 0; i < 5; i++) { const m = list[i % Math.max(1, list.length)], x = m ? m.x : at.x + S(i * 1.3) * 2, z = m ? m.z : at.z + C(i * 1.3) * 2, t = .08 + i * .1; R.say('wup', x, z, { r: 1.7, t, k: 'Roots', h: 3 }); R.after(t, () => { if (R.alive(p)) { const n = R.blast(p, x, z, 2.3, 20, { push: 1, lift: 5, stun: .5, heavy: true, el: 'Poison' }); if (n) R.mend(p, .006 * Math.min(4, n)); } }); } } }
  });

  // ------------------------------------------------------------ Windbone Ridge
  add({
    id: 'windbone', boss: 'lastgiant', tier: tier('windbone'),
    kinds: {
      cliffram: K('Cliff Ram', 1.14, 1.6, 1.35, 5.4, 'headfirst', 13, 3.8, 0xe8e0d0), waitguard: K('The One Who Waited', 1.16, 1.8, 1.25, 3.2, 'oldspear', 11, 4, 0x9a9890), galewing: K('Galewing', 1.12, 1.25, 1.3, 6, 'galedrop', 14, 3.6, 0x6a86a8, { fly: true }),
      lastgiant: K('The Last Giant', 2.5, 1.9, 1.25, 3.4, 'boss', 6.6, 2, 0xffc070)
    },
    roster: roster('cliffram', 'waitguard', 'galewing', 'lastgiant'), ARMOUR: { waitguard: 5, cliffram: 2 },
    WANT: { headfirst: 9, oldspear: 6, galedrop: 9 }, WIND: { headfirst: .8, oldspear: .7, galedrop: .65 }, SHY: ['galedrop'],
    TELL: { headfirst: lane(17, 1.4), oldspear: lane(11, .8), galedrop: none },
    GO: {
      headfirst: (R, m, t, big) => { const go = a => { R.rush(m, a, 11, 18, { k: 'dash' }); R.again(m, t, .85, () => { R.say('wland', m.x, m.z, { m: m.id, r: 3, k: 'dust' }); R.swell(m, m.x, m.z, 9, 9, .7, 1.4); for (let i = 0; i < 4; i++) { const q = way(m, a + (i - 1.5) * .6, 3.4); R.rise(m, q.x, q.z, 1.4, .35, .8, { k: 'block', h: 5 }); } }); }; go(m.r); for (let i = 1; i < (big ? 3 : 2); i++) R.again(m, t, i * 1.5, p => { const a = R.face(m, p); R.lane(m, 17, 1.4, .45, a); R.again(m, p, .45, () => go(a)); }); R.again(m, t, big ? 4.4 : 2.9, () => { m.stun = Math.max(m.stun, .8); }); },
      // Three thrusts that it has had four hundred years to think about.
      oldspear: (R, m, t, big) => { const n = big ? 5 : 3; for (let i = 0; i < n; i++) R.again(m, t, i * .48 + .01, p => { const a = i ? R.face(m, p) : m.r; R.line(m, a, 11, .8, i ? .28 : .02, .95, { k: 'glass' }); }); R.again(m, t, n * .48 + .4, () => { R.sector(m, m.r, 7, 3.1, .4, 1.1, { k: 'pole', push: 13 }); if (big) R.again(m, t, .45, () => R.swell(m, m.x, m.z, 12, 9, .8, 1.5)); }); },
      galedrop: (R, m, t, big) => { for (let i = 0; i < (big ? 7 : 4); i++) R.again(m, t, i * .14 + .01, p => R.mover(m, { k: 'gust', a: turnTo(m, p) + (i - (big ? 3 : 1.5)) * .26, v: 12, T: 1.5, r: .8, h: 1.3, hurt: .65, push: 11 })); R.again(m, t, .95, p => R.leap(m, R.lead(p, .45), { r: 3.2, hurt: 1.2, k: 'dust', max: 14 })); if (big) R.again(m, t, 1.8, p => { const a = R.face(m, p); R.lane(m, 14, 1.4, .3, a); R.again(m, p, .3, () => R.rush(m, a, 9, 18, { k: 'dash' })); }); }
    },
    moves: { lastgiant: ['bothhands', 'rockfall', 'oldbreath', 'longstep'] }, LONG: { bothhands: 3.8, rockfall: 4.4, oldbreath: 4, longstep: 4 },
    trials: { lastgiant: { share: .4, name: 'He Counts Very Slowly', beats: [[1.8, 3.4, 4.0, 5.2], [1.6, 2.2, 3.8, 5.0]], fake: [[2.6], [2.9, 4.4]] } },
    scripts: { lastgiant: { gap: 1.4, list: [['bothhands', 'trial', 'longstep', 'rest', 'rockfall', 'rest'], ['oldbreath', 'bothhands', 'trial', 'rockfall', 'rest', 'longstep', 'rest'], ['rockfall', 'longstep', 'trial', 'oldbreath', 'bothhands', 'rest', 'longstep', 'rockfall', 'rest']] } },
    BOSS: {
      bothhands: (R, m, t) => { const n = 3 + m.phase; m.cool = Math.max(m.cool, 1 + n * .9); m.rooted = R.time + n * .9; for (let i = 0; i < n; i++) R.later1(m, i * .9 + .01, () => { const p = who(R, m, t), a = R.face(m, p); if (i % 3 === 2) { R.say('warn', m.x, m.z, { r: 7.4, t: .75, m: m.id }); R.later1(m, .75, () => { R.say('wland', m.x, m.z, { m: m.id, r: 7, k: 'dust' }); R.hurt(m, m.x, m.z, 7.4, 1.25, { push: 13, launch: 6 }); R.swell(m, m.x, m.z, 22, 10, .8, 2); }); } else R.line(m, a, 15, 2.2, .6, 1.15, { k: 'kick' }); }); },
      // The roof of the world, in pieces. Every other place is safe, and then the other way round.
      rockfall: (R, m, t) => { const A = arena('windbone'), n = 3 + Math.min(2, m.phase), D = 5.6; void t; m.cool = Math.max(m.cool, 1.4 + n * .95); R.say('wcry', m.x, m.z, { m: m.id, t: 1 }); for (let j = 0; j < n; j++) R.later1(m, .2 + j * .95, () => { for (let q = -4; q <= 4; q++) for (let r = -4; r <= 4; r++) { if ((q + r + j + 8) % 2) continue; const x = A.x + q * D * .9, z = A.z + r * D * .9; if (Math.hypot(x - A.x, z - A.z) > 21) continue; R.rise(m, x, z, 2.6, 1.05, 1, { k: 'block', h: 10 }); } }); },
      oldbreath: (R, m, t) => { const n = 2 + m.phase; m.cool = Math.max(m.cool, 1.4 + n * 1.0); for (let i = 0; i < n; i++) R.later1(m, .2 + i * 1.0, () => { const a = R.face(m, who(R, m, t)); for (let j = -3 - m.phase; j <= 3 + m.phase; j++) R.mover(m, { k: 'gust', a: a + j * .25, v: 11, T: 2, r: .9, h: 1.35, hurt: .75, push: 12 }); R.wall(m, { k: 'herd', a: a + PI / 2, ...way(m, a - PI / 2, 14), n: 6, w: 2.2, v: 10, T: 2.8, h: 1.25, hurt: .9 }); }); },
      longstep: (R, m, t) => { const n = 3 + m.phase; m.cool = Math.max(m.cool, 1 + n * .95); for (let i = 0; i < n; i++) R.later1(m, i * .95 + .01, () => { R.leap(m, R.lead(who(R, m, t), .35), { r: 4.6, hurt: 1.25, k: 'dust', max: 14 }); R.later1(m, .56, () => { R.swell(m, m.x, m.z, 16, 9.5, .8, 2); star(R, m, 6, { k: 'pebble', v: 12, T: 1.2, r: .6, h: 1.3, hurt: .6, push: 5 }); }); }); }
    },
    FX: { giantsteps: (R, p, at) => { for (let i = 0; i < 2; i++) R.after(.1 + i * .34, () => { if (!R.alive(p)) return; R.say('wset', at.x, at.z, { k: 'fist', i: p.id, t: .2 }); R.after(.2, () => { if (R.alive(p)) R.blast(p, at.x, at.z, 4.4 + i, 44 + i * 18, { push: 6, lift: 8, stun: .6, heavy: true, el: 'Force' }); }); }); } }
  });

  // ------------------------------------------------------------ the Crown
  add({
    id: 'crown', boss: 'firstdragon', tier: tier('crown'),
    kinds: {
      starknight: K('Knight With A Star', 1.14, 1.7, 1.35, 4.4, 'starblade', 11, 3.8, 0xf0d080), cometfox: K('Comet Fox', 1.1, 1.3, 1.35, 6.8, 'comettail', 13, 3.5, 0xffe0a0), skyjelly: K('Sky Jelly', 1.1, 1.4, 1.25, 3.4, 'nightrain', 13, 4, 0xb0a0ff, { fly: true }),
      firstdragon: K('The First Dragon', 2.6, 2, 1.28, 4.4, 'boss', 6.8, 2, 0xffd860)
    },
    roster: roster('starknight', 'cometfox', 'skyjelly', 'firstdragon'), ARMOUR: { starknight: 5 },
    WANT: { starblade: 6, comettail: 8, nightrain: 9 }, WIND: { starblade: .65, comettail: .55, nightrain: .75 }, SHY: ['nightrain'],
    TELL: { starblade: (R, m) => R.say('bcone', m.x, m.z, { k: m.kind, m: m.id, a: +m.r.toFixed(3), h: 1.1, r: 7, t: m.wind }), comettail: lane(15, 1.2), nightrain: none },
    GO: {
      starblade: (R, m, t, big) => { const n = big ? 5 : 3; for (let i = 0; i < n; i++) R.again(m, t, i * .5 + .01, p => { const a = i ? R.face(m, p) : m.r; R.sector(m, a, 7, 1.1, i ? .26 : .02, .95, { k: 'glaive', s: i % 2 ? -1 : 1, push: 9 }); if (i % 2) R.mover(m, { k: 'spark', a, v: 15, T: 1.1, r: .7, h: 1.3, hurt: .7, push: 5 }); }); R.again(m, t, n * .5 + .35, p => { const at = R.lead(p, .4); R.rise(m, at.x, at.z, 2.6, .8, 1.2, { k: 'moon', h: 6 }); star(R, m, big ? 10 : 6, { k: 'shard', v: 11, T: 1.3, r: .5, h: 1.3, hurt: .55, push: 4 }); }); },
      comettail: (R, m, t, big) => { const n = big ? 6 : 3; for (let i = 0; i < n; i++) R.again(m, t, i * .5 + .01, p => { const a = i ? turnTo(m, p) + (i % 2 ? .5 : -.5) * (i < n - 1 ? 1 : 0) : m.r; R.rush(m, a, 6, 20, { k: 'dash', trail: { r: 1.3, time: 2.2, hurt: .3, k: 'ember' } }); }); R.again(m, t, n * .5 + .3, p => { for (let i = 0; i < (big ? 6 : 4); i++) { const at = i ? way(p, i * 1.7, 2.8) : R.lead(p, .5); R.lob(m, at, { k: 'firework', t: .8 + i * .07, r: 1.8, h: 6, hurt: .8 }); } }); },
      nightrain: (R, m, t, big) => { const n = big ? 11 : 7; for (let i = 0; i < n; i++) R.again(m, t, i * .2 + .01, p => { const at = i % 2 ? way(p, R.random() * TAU, 1.5 + R.random() * 3) : R.lead(p, .75); R.rise(m, at.x, at.z, 1.8, .85, .9, { k: 'crystal', h: 3 }); }); R.again(m, t, .5, p => { for (const e of [-1, 1]) R.mover(m, { k: 'glassbit', p: 'orbit', a: turnTo(m, p) + e, L: 2, v: 2.4, turn: e * 2.2, T: 3, r: .8, h: 1.6, hurt: .6, push: 5 }); }); }
    },
    moves: { firstdragon: ['dragonfire', 'fallingstars', 'crownflight', 'tailofages', 'worldring'] }, LONG: { dragonfire: 4, fallingstars: 4.6, crownflight: 4.4, tailofages: 3.6, worldring: 4.4 },
    trials: { firstdragon: { share: .4, name: 'Before There Was A Sky', beats: [[1.4, 1.9, 2.9, 3.4, 4.4, 5.0], [1.6, 2.6, 3.1, 4.0, 5.2]], fake: [[2.4, 3.9], [2.1]] } },
    scripts: { firstdragon: { gap: 1.3, list: [['tailofages', 'dragonfire', 'trial', 'crownflight', 'rest', 'fallingstars', 'rest'], ['worldring', 'tailofages', 'trial', 'dragonfire', 'fallingstars', 'rest', 'crownflight', 'rest'], ['crownflight', 'worldring', 'trial', 'fallingstars', 'dragonfire', 'rest', 'tailofages', 'crownflight', 'worldring', 'rest']] } },
    BOSS: {
      dragonfire: (R, m, t) => { m.cool = Math.max(m.cool, 4); m.rooted = R.time + 3; R.face(m, who(R, m, t)); R.breathe(m, { k: 'fire', l: 16, w: .36, t: 2.8, turn: .85 + m.phase * .12, hurt: .6, push: 7 }); for (let i = 0; i < 5 + m.phase * 2; i++) R.later1(m, .5 + i * .32, () => { const p = who(R, m, t), at = way(p, R.random() * TAU, 1 + R.random() * 4); R.lob(m, at, { k: 'firework', t: 1, r: 2, h: 7, y: 5, hurt: .8, pool: { r: 1.8, time: 3, hurt: .25, k: 'ember' } }); }); },
      // The stars it kept. They fall in lines, and between the lines there is just enough room.
      fallingstars: (R, m, t) => { const A = arena('crown'), n = 4 + m.phase; m.cool = Math.max(m.cool, 1.6 + n * .8); R.say('wcry', m.x, m.z, { m: m.id, t: 1 }); for (let j = 0; j < n; j++) R.later1(m, .3 + j * .8, () => { const a = R.random() * PI, off = R.random() * 6; for (let l = -3; l <= 3; l++) for (let k = -5; k <= 5; k++) { const o = way(way(A, a + PI / 2, l * 7.4 + off - 3), a, k * 4.2); if (Math.hypot(o.x - A.x, o.z - A.z) < 26) R.rise(m, o.x, o.z, 2.1, 1, 1, { k: 'moon', h: 8 }); } }); void t; },
      crownflight: (R, m, t) => { const n = 3 + m.phase; m.cool = Math.max(m.cool, 1.4 + n * 1.0); for (let i = 0; i < n; i++) R.later1(m, i * 1.0 + .01, () => { const at = R.lead(who(R, m, t), .4); R.leap(m, at, { r: 5, hurt: 1.3, k: 'dust', max: 18 }); R.later1(m, .56, () => { R.swell(m, m.x, m.z, 20, 10, .85, 2); star(R, m, 8 + m.phase * 2, { k: 'flame', v: 11, T: 1.7, r: .7, h: 1.3, hurt: .65, push: 6 }); }); }); R.later1(m, n + .6, () => { m.open = Math.max(m.open || 0, R.time + 1.4); }); },
      tailofages: (R, m, t) => { const n = 2 + m.phase; m.cool = Math.max(m.cool, 1 + n * .95); m.rooted = R.time + n * .95; for (let i = 0; i < n; i++) R.later1(m, i * .95 + .01, () => { const a = R.face(m, who(R, m, t)); if (i % 2) R.sector(m, a + PI, 13, 1.5, .55, 1.15, { k: 'clap', push: 16 }); R.sector(m, a, 12, 1.25, .55, 1.15, { k: 'claws', s: i % 2 ? -1 : 1, push: 15 }); R.later1(m, .6, () => { for (let j = -3; j <= 3; j++) R.mover(m, { k: 'spark', a: a + j * .3, v: 12, T: 1.6, r: .7, h: 1.3, hurt: .65, push: 5 }); }); }); },
      worldring: (R, m, t) => { const A = arena('crown'), n = 3 + m.phase; void t; m.cool = Math.max(m.cool, 1.6 + n * .85); m.rooted = R.time + n * .85; R.say('wcry', m.x, m.z, { m: m.id, t: 1 }); for (let j = 0; j < n; j++) R.later1(m, .3 + j * .85, () => { R.swell(m, m.x, m.z, 30, 10 + j, .9, 2.2); const r = 8 + (j % 3) * 6, k = Math.round(r * 1.4); for (let i = 0; i < k; i++) if (i % 5) { const q = way(A, i / k * TAU + j, r); R.rise(m, q.x, q.z, 1.9, 1.0, .95, { k: j % 2 ? 'crystal' : 'bolt', h: 4 }); } }); }
    },
    FX: { dragonstars: (R, p, at, a, list) => { R.say('wset', at.x, at.z, { k: 'dragon', i: p.id, a: +Math.atan2(at.x - p.x, at.z - p.z).toFixed(3), l: 14, t: .7 }); for (let i = 0; i < 6; i++) { const m = list[i % Math.max(1, list.length)], x = m ? m.x : at.x + S(i) * 2, z = m ? m.z : at.z + C(i) * 2; R.after(.14 + i * .1, () => { if (!R.alive(p)) return; R.say('wup', x, z, { r: 1.8, t: .03, k: 'moon', h: 5 }); R.blast(p, x, z, 2.6, 22, { push: 2, lift: 5, stun: .4, heavy: true, el: 'Fire' }); }); } } }
  });
  void far;
})();
