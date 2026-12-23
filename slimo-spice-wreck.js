'use strict';
// Two lands of the giant island. The Spice Terraces: eight that grow, brew, roll and bite, and the Grand Boil, a soup three hundred years
// old. Wreck Bay: eight that would not leave their ships, and the Fleet Eater, who wears one. Pure rules, built from the pieces in
// slimo-wilds.js. Looks: slimo-wilds-view.js. Bodies: sculpt/make-spice.mjs, sculpt/make-wreck.mjs.
(() => {
  if (!globalThis.SlimoGiant) return; // Without the giant island there is nowhere for them to live.
  const { K, add, S, C, TAU, far, wrap } = globalThis.SlimoWilds, tier = id => globalThis.SlimoGiant.tiers[globalThis.SlimoGiant.byId[id].tier - 13], turnTo = (m, t) => Math.atan2(t.x - m.x, t.z - m.z), way = (o, a, d) => ({ x: o.x + S(a) * d, z: o.z + C(a) * d });
  // ------------------------------------------------------------ the Spice Terraces
  add({
    id: 'spice', boss: 'grandboil', tier: tier('spice'),
    kinds: {
      pepperling: K('Pepperling', .94, 1.05, 1.05, 4.6, 'hotbreath', 6.6, 3.3, 0xd8301c), mortar: K('Old Mortar', 1.02, 1.5, 1.15, 3, 'grind', 7, 3.9, 0x8a8478), saffrona: K('Saffrona', .96, .95, 1, 4.6, 'petals', 11, 3.6, 0x9a5ad8), camelo: K('Spice Camel', 1.06, 1.45, 1.1, 3.8, 'bigspit', 13, 3.9, 0xd0a060),
      cinnasnake: K('Cinnasnake', 1, 1.1, 1.15, 4.4, 'unroll', 9.5, 3.4, 0xa0602c), nutbeetle: K('Nutmeg Roller', .98, 1.3, 1.1, 3.6, 'nutroll', 12, 4, 0xc8783a), teapotter: K('Tea Genie', .92, 1, 1, 3.8, 'teatime', 12, 4.2, 0x2f8f9a, { fly: true }), ragcrow: K('Ragcrow', .96, 1.15, 1, 4, 'murder', 13, 3.9, 0x4a6a8a),
      grandboil: K('The Grand Boil', 2.3, 1.35, 1.2, 3.6, 'boss', 5, 2, 0xe8702c)
    },
    roster: ['pepperling', 'mortar', 'saffrona', 'camelo', 'cinnasnake', 'nutbeetle', 'teapotter', 'ragcrow', 'pepperling', 'cinnasnake', 'saffrona', 'grandboil'], ARMOUR: { mortar: 3 },
    WANT: { hotbreath: 4.4, grind: 4.6, petals: 7, bigspit: 9, unroll: 6.4, nutroll: 7.5, teatime: 8, murder: 9 }, WIND: { hotbreath: .75, grind: .8, petals: .65, bigspit: .8, unroll: .7, nutroll: .75, teatime: .7, murder: .7 }, SHY: ['petals', 'bigspit', 'teatime', 'murder'],
    TELL: {
      hotbreath: (R, m) => R.say('warn', m.x, m.z, { r: 1.6, t: m.wind, m: m.id }), grind: (R, m) => R.say('warn', m.x, m.z, { r: 2.8, t: m.wind, m: m.id }), petals: () => {}, bigspit: () => {}, teatime: () => {}, murder: () => {},
      unroll: (R, m, t, a) => R.line(m, a, 9.5, .85, m.wind + .12, 1.15, { k: 'bark' }), nutroll: (R, m, t, a) => R.lane(m, 9, 1.1, m.wind, a)
    },
    GO: {
      // It breathes for as long as it has breath. Behind it you are safe.
      hotbreath: (R, m, t, big) => { R.face(m, t); R.breathe(m, { k: 'fire', l: big ? 8.4 : 6.8, w: big ? .5 : .4, t: big ? 1.9 : 1.25, turn: big ? 1.15 : .85, hurt: .5 }); R.again(m, t, big ? 2 : 1.35, () => { m.stun = Math.max(m.stun, .55); if (big) for (const e of [-.5, 0, .5]) { const p = way(m, m.r + e, 4.4); R.pool(m, p.x, p.z, { r: 1.5, time: 3, k: 'ember', hurt: .22 }); } }); },
      // Once, twice, three times. Every blow runs out over the ground; hop over it.
      grind: (R, m, t, big) => { const n = big ? 4 : 2; for (let i = 0; i < n; i++) R.again(m, t, i * .62 + .01, p => { R.face(m, p); R.say('wland', m.x, m.z, { m: m.id, r: 2.6, k: 'dust' }); R.hurt(m, m.x, m.z, 2.6, 1.05, { push: 9, launch: 4, stun: .15 }); R.swell(m, m.x, m.z, big ? 9.5 : 7, 7.6, .7, 2.4); }); },
      // Three petals leave together, open like a flower, and come home. The way back counts too.
      petals: (R, m, t, big) => { const a = R.face(m, t), n = big ? 5 : 3; for (let i = 0; i < n; i++) { const e = i - (n - 1) / 2; R.mover(m, { k: 'petal', p: 'boom', a: a + e * .34, L: 8.6, A: 2.2, s: e < 0 ? -1 : 1, T: 1.9, r: .75, h: 1.1, hurt: .75, push: 4, every: .8 }); } if (big) R.again(m, t, 1.1, p => { const b = turnTo(m, p); for (const s of [-1, 1]) R.mover(m, { k: 'petal', p: 'orbit', a: b, L: 1.4, v: 3.4, turn: 3.2 * s, T: 2, r: .75, h: 1.1, hurt: .75, push: 4 }); }); },
      bigspit: (R, m, t, big) => { const n = big ? 4 : 2; for (let i = 0; i < n; i++) R.again(m, t, i * .4 + .01, p => { R.face(m, p); const at = R.lead(p, .55); R.lob(m, at, { k: 'spit', t: .85, r: 2.3, h: 3.6, y: 2.4, s: 1.2, hurt: .85, pool: { r: 2.4, time: 4.5, slow: .45, hurt: 0, k: 'spit' } }); }); R.again(m, t, .5, p => { for (const e of [-1, 1]) { const at = way(p, R.random() * TAU, 3); R.lob(m, at, { k: e > 0 ? 'saffron' : 'paprika', t: 1, r: 1.9, h: 5, hurt: .75 }); } }); },
      // The line was the first bite. Then it is rolled up where you do not expect it.
      unroll: (R, m, t, big) => { m.kx += S(m.r) * 26; m.kz += C(m.r) * 26; const n = big ? 3 : 1; for (let i = 0; i < n; i++) R.again(m, t, .5 + i * .62, p => { const a = R.face(m, p) + (i % 2 ? .2 : 0); R.line(m, a, 9.5, .85, .5, 1, { k: 'bark' }); R.again(m, p, .5, () => { m.kx += S(a) * 20; m.kz += C(a) * 20; }); }); },
      nutroll: (R, m, t, big) => { const n = big ? 4 : 2; m.ball = R.time + n * .85; for (let i = 0; i < n; i++) R.again(m, t, i * .85 + .01, p => { const a = R.face(m, p); R.rush(m, a, 7, 15.5, { k: 'roll' }); }); R.again(m, t, n * .85 + .05, () => { m.ball = 0; m.stun = Math.max(m.stun, 1); R.say('puffed', m.x, m.z, { m: m.id }); }); },
      // Tea for you, boiling. Tea for its friends, just right.
      teatime: (R, m, t, big) => { const a = R.face(m, t), n = big ? 6 : 4; for (let i = 0; i < n; i++) { const e = (i - (n - 1) / 2) * .32, d = Math.max(3, Math.min(10, far(m, t))), p = way(m, a + e, d + (i % 2 ? 1.2 : -.8)); R.lob(m, p, { k: 'tea', t: .6 + i * .09, r: 1.6, h: 2.6, y: 1.6, s: .7, hurt: .6, pool: { r: 1.7, time: 3.4, hurt: .26, k: 'tea' } }); } R.cheer(m, 9, big ? .22 : .12, 'tea'); },
      murder: (R, m, t, big) => { const n = big ? 5 : 3; for (let i = 0; i < n; i++) R.again(m, t, i * .28 + .01, p => { const a = R.face(m, p) + (i % 2 ? -1 : 1) * .34, d = Math.min(14, far(m, p) + 4); R.mover(m, { k: 'crow', p: 'boom', a, L: d, A: 3.4, s: i % 2 ? 1 : -1, T: 1.7, r: .7, h: 1.4, hurt: .7, push: 5, every: .7 }); }); }
    },
    moves: { grandboil: ['ladle', 'soupwave', 'stew', 'boilover'] }, LONG: { ladle: 3, soupwave: 2.6, stew: 3.4, boilover: 3.6 },
    trials: { grandboil: { share: .4, name: 'Soup Of The Day', beats: [[1.9, 2.8, 4.2], [2.2, 3.7, 4.4]], fake: [[3.4], [2.9]] } },
    scripts: { grandboil: { gap: 1.7, list: [['ladle', 'trial', 'stew', 'rest', 'soupwave', 'rest'], ['boilover', 'ladle', 'trial', 'soupwave', 'rest', 'stew', 'rest'], ['stew', 'boilover', 'trial', 'ladle', 'soupwave', 'rest', 'boilover', 'ladle', 'rest']] } },
    BOSS: {
      // The ladle goes round: left, right, and at the end all the way.
      ladle: (R, m, t) => { const n = 2 + m.phase; m.cool = Math.max(m.cool, 1 + n * .85); m.rooted = R.time + n * .85; for (let i = 0; i < n; i++) R.later1(m, i * .85 + .01, () => { const p = R.players.get(m.target) || t, last = i === n - 1, a = R.face(m, p); R.sector(m, a, last ? 7.6 : 9.4, last ? Math.PI : .95, last ? .95 : .72, last ? 1.3 : 1.1, { k: 'ladle', s: i % 2 ? -1 : 1, h: 1.3 }); if (last) R.later1(m, .95, () => { m.open = Math.max(m.open || 0, R.time + .8); }); }); },
      // It slops over. The rings have to be jumped, one after the other.
      soupwave: (R, m) => { const n = 2 + m.phase; m.cool = Math.max(m.cool, 1 + n * .7); R.say('wcry', m.x, m.z, { m: m.id, t: .7 }); R.say('warn', m.x, m.z, { r: 4, t: .7, m: m.id }); for (let i = 0; i < n; i++) R.later1(m, .7 + i * .7, () => { R.say('wland', m.x, m.z, { m: m.id, r: 3.6, k: 'soup' }); R.hurt(m, m.x, m.z, 3.4, 1, { push: 12, launch: 5 }); R.swell(m, m.x, m.z, 17, 8.8, .85, 3.4); }); },
      // What is in it: dumplings that roll after you when they land, and carrots that stay where they fall.
      stew: (R, m, t) => { const n = 5 + m.phase * 2; m.cool = Math.max(m.cool, 1.2 + n * .3); for (let i = 0; i < n; i++) R.later1(m, .2 + i * .3, () => { const p = R.players.get(m.target) || t, at = i % 3 === 2 ? way(p, R.random() * TAU, 3.5) : R.lead(p, .7), roll = i % 2 === 0; R.lob(m, at, { k: roll ? 'dumpling' : 'carrot', t: 1, r: 2.1, h: 7, y: 5, s: 1.3, hurt: .95, then: roll ? (x, z) => { const q = R.players.get(m.target) || t; R.mover(m, { k: 'dumpling', x, z, a: Math.atan2(q.x - x, q.z - z), v: 7.6, T: 1.7, r: 1, h: 1.5, hurt: .8, push: 10 }); } : null }); }); },
      // The floor of the arena is a stove. Every second plate goes on.
      boilover: (R, m, t) => { const A = globalThis.SlimoWorld.isles.find(q => q.id === 'spice').arena, turn = R.random() * TAU, rings = m.phase > 1 ? [[0, 1], [6.8, 5], [13.6, 9], [20, 12]] : [[0, 1], [7.4, 4], [14.6, 8]]; m.cool = Math.max(m.cool, 2.2); R.say('wcry', m.x, m.z, { m: m.id, t: 1.2 }); void t; for (const [d, k] of rings) for (let i = 0; i < k; i++) { const p = way(A, turn + (i / k) * TAU + d, d); R.burstSoft(m, p.x, p.z, 2.7, 1.25, .9); R.later1(m, 1.27, () => R.pool(m, p.x, p.z, { r: 2.7, time: 4.2, hurt: .34, k: 'soup' })); } }
    },
    FX: {
      // Every third hit you breathe chilli.
      chillibreath: (R, p, at, a) => { R.say('wset', p.x, p.z, { k: 'chilli', i: p.id, a: +a.toFixed(3) }); for (let i = 0; i < 3; i++) R.after(.08 + i * .13, () => { if (!R.alive(p)) return; for (const m of R.near(p.x, p.z, 7.5)) if (Math.abs(wrap(Math.atan2(m.x - p.x, m.z - p.z) - a)) < .62 || far(m, p) < 2) R.strike(p, m, 11, { push: 3, stun: .12, heavy: true, el: 'Fire' }); }); },
      // Three crows look for three enemies.
      crows: (R, p, at, a, list) => { for (let i = 0; i < 4; i++) { const m = list[i % Math.max(1, list.length)], x = m ? m.x : at.x + S(i * 2) * 2, z = m ? m.z : at.z + C(i * 2) * 2; R.say('wset', p.x, p.z, { k: 'crow', i: p.id, x2: +x.toFixed(2), z2: +z.toFixed(2), n: i, t: .3 + i * .08 }); R.after(.3 + i * .08, () => { if (R.alive(p)) R.blast(p, m?.hp > 0 ? m.x : x, m?.hp > 0 ? m.z : z, 1.8, 14, { push: 3, lift: 3, stun: .3, heavy: true, el: 'Blade' }); }); } },
      // A ladle of soup from nowhere. It burns them and warms you.
      soupladle: (R, p, at) => { R.say('wset', at.x, at.z, { k: 'ladle', i: p.id, t: .36 }); R.after(.36, () => { if (!R.alive(p)) return; const n = R.blast(p, at.x, at.z, 3.6, 34, { push: 6, lift: 6, stun: .5, heavy: true, el: 'Fire' }); R.mend(p, .015 * Math.min(4, n)); R.field({ kind: 'soup', owner: p.id, x: at.x, z: at.z, r: 3.2, time: 2.6, every: .5, power: 7, el: 'Fire' }); }); }
    }
  });
  // ------------------------------------------------------------ Wreck Bay
  add({
    id: 'wreck', boss: 'fleeteater', tier: tier('wreck'),
    kinds: {
      barnaclad: K('Barnaclad', 1.02, 1.5, 1.15, 3, 'clamp', 5.6, 3.4, 0x6f8f98), bellbuoy: K('Bell Buoy', 1, 1.35, 1.05, 3.4, 'toll', 7.5, 4.2, 0xc89040), netter: K('The Netter', .98, 1.2, 1.05, 4, 'netcast', 11, 3.8, 0xe8b83a), gullrobber: K('Gull Robber', .92, .95, 1, 5.8, 'divebomb', 13, 3.4, 0xf4f2ea, { fly: true }),
      keelhound: K('Keelhound', 1, 1.1, 1.15, 5.8, 'pounce3', 9.5, 3.3, 0x8a6040), figurehead: K('Figurehead', .98, 1.05, 1.05, 3.8, 'siren', 12, 4.2, 0x2f7f8a, { fly: true }), bottler: K('Storm In A Bottle', .98, 1.15, 1, 3.5, 'bottlesea', 12, 3.8, 0x9fe0d0), kegger: K('Short Fuse', .98, 1.25, 1.1, 3.8, 'kegs', 12, 3.9, 0x9a6638),
      fleeteater: K('The Fleet Eater', 2.5, 1.4, 1.2, 3.6, 'boss', 5.4, 2, 0xb8483a)
    },
    roster: ['barnaclad', 'bellbuoy', 'netter', 'gullrobber', 'keelhound', 'figurehead', 'bottler', 'kegger', 'keelhound', 'gullrobber', 'kegger', 'fleeteater'], ARMOUR: { barnaclad: 4 },
    WANT: { clamp: 3.4, toll: 4.6, netcast: 7, divebomb: 7, pounce3: 6, siren: 8, bottlesea: 8, kegs: 8 }, WIND: { clamp: .75, toll: .85, netcast: .8, divebomb: .65, pounce3: .5, siren: .85, bottlesea: .75, kegs: .8 }, SHY: ['netcast', 'siren', 'bottlesea', 'kegs'],
    TELL: {
      clamp: (R, m, t, a) => R.sector(m, a, 4.6, .8, m.wind, 1.25, { k: 'clam', push: 6 }), toll: (R, m) => R.say('warn', m.x, m.z, { r: 3, t: m.wind, m: m.id }), netcast: () => {}, siren: (R, m) => R.say('warn', m.x, m.z, { r: 2.2, t: m.wind, m: m.id }), bottlesea: () => {}, kegs: () => {},
      divebomb: (R, m, t, a) => R.lane(m, 13, 1.2, m.wind, a), pounce3: (R, m, t) => { m.aim2 = R.lead(t, .35); R.say('warn', m.aim2.x, m.aim2.z, { r: 2, t: m.wind + .5 }); }
    },
    GO: {
      // The clam shuts. Then everything that lives on him lets go at once.
      clamp: (R, m, t, big) => { R.again(m, t, .45, () => { R.say('needles', m.x, m.z, { m: m.id }); const n = big ? 16 : 10; for (let j = 0; j < (big ? 2 : 1); j++) R.again(m, t, j * .4 + .01, () => { for (let i = 0; i < n; i++) R.shot(m, (i + j * .5) / n * TAU, 9.5, m.atk * .6, { look: 'barnaclad', life: 1.15 }); }); }); },
      toll: (R, m, t, big) => { const n = big ? 5 : 3; for (let i = 0; i < n; i++) R.again(m, t, i * .8 + .01, () => { R.say('wtoll', m.x, m.z, { m: m.id, n: i }); R.hurt(m, m.x, m.z, 2.8, .9, { push: 10, launch: 3 }); R.swell(m, m.x, m.z, big ? 12 : 9, i % 2 ? 9.6 : 6.6, .75, 2.6); }); },
      // A net that lands on you holds you. He walks over slowly, because he has the time.
      netcast: (R, m, t, big) => { const n = big ? 3 : 1; for (let i = 0; i < n; i++) R.again(m, t, i * .55 + .01, p => { R.face(m, p); const at = R.lead(p, .5); R.lob(m, at, { k: 'net', t: .8, r: 2.4, h: 3.4, y: 1.9, s: 1.2, hurt: .45, then: (x, z) => R.each(q => { if (q.air < 1 && Math.hypot(q.x - x, q.z - z) < 2.5) { R.tie(q, 1.7, .85); R.say('wnet', q.x, q.z, { i: q.id, t: 1.7 }); } }) }); }); R.again(m, t, n * .55 + .7, p => { const a = R.face(m, p); R.lane(m, 8, 1, .45, a); R.again(m, p, .45, () => R.rush(m, a, 6, 15, { k: 'dash' })); }); },
      divebomb: (R, m, t, big) => { const run = (a, i) => { m.r = a; m.vy = 3; m.air = .4; R.rush(m, a, 7, 18, { k: 'dive' }); const s = { x: m.x, z: m.z }; for (let j = 1; j < 4; j++) { const p = way(s, a, 1.5 + j * 3); R.lob(m, p, { k: 'egg', t: .5 + j * .12, r: 1.7, h: 2, y: 3, s: .8, hurt: .7, from: s }); } void i; }; run(m.r, 0); if (big) for (const w of [1.05, 2.1]) R.again(m, t, w, p => { const a = R.face(m, p); R.lane(m, 13, 1.2, .35, a); R.again(m, p, .35, () => run(a, 1)); }); },
      pounce3: (R, m, t, big) => { const n = big ? 5 : 3, hop = (i, at) => { R.leap(m, at, { r: i === n - 1 ? 2.9 : 2, hurt: i === n - 1 ? 1.15 : .8, k: 'wood', max: 9, then: () => { if (i < n - 1) R.again(m, t, .18, p => { const q = R.lead(p, .4); R.again(m, p, .12, () => hop(i + 1, q)); }); else m.stun = Math.max(m.stun, .6); } }); }; hop(0, m.aim2 || t); },
      // Her song pulls. What comes on it is the sea.
      siren: (R, m, t, big) => { R.face(m, t); R.say('wsong', m.x, m.z, { m: m.id, t: 1.5, r: 12 }); for (let i = 0; i < 8; i++) R.again(m, t, i * .18 + .01, () => R.drag(m, 12, big ? 3.4 : 2.5)); const n = big ? 4 : 2; for (let i = 0; i < n; i++) R.again(m, t, .35 + i * .5, p => { const a = turnTo(m, p) + (i % 2 ? .16 : -.16); R.mover(m, { k: 'wave', a, v: 7.5, T: 1.7, r: .8, w: 2.4, h: 1.05, hurt: .85, push: 12, launch: 4 }); }); },
      bottlesea: (R, m, t, big) => { const a = R.face(m, t), n = big ? 5 : 3; for (let i = 0; i < n; i++) { const e = i - (n - 1) / 2; R.mover(m, { k: 'wavelet', p: 'snake', a: a + e * .3, v: 7.2, A: 1.5, turn: 5.5, s: i % 2 ? 1 : -1, T: 1.8, r: .85, h: 1.1, hurt: .75, push: 7 }); } R.again(m, t, .6, p => { const at = R.lead(p, .6); R.rise(m, at.x, at.z, 2.4, .8, 1, { k: 'bolt', h: 9 }); if (big) for (let i = 0; i < 3; i++) { const q = way(at, i * 2.1, 4.2); R.rise(m, q.x, q.z, 2, 1.1 + i * .15, .85, { k: 'bolt', h: 9 }); } }); },
      // A keg rolls, stops, thinks about it, and goes off.
      kegs: (R, m, t, big) => { const n = big ? 4 : 2; for (let i = 0; i < n; i++) R.again(m, t, i * .45 + .01, p => { const a = R.face(m, p) + (i % 2 ? .14 : -.08), d = Math.min(12, far(m, p) + 1); R.mover(m, { k: 'keg', p: 'fall', a, L: d, T: 1.05, r: .75, h: 1.3, hurt: .5, push: 8, end: at => { if (m.hp > 0) { R.say('wkeg', at.x, at.z, { t: .55 }); R.burstSoft(m, at.x, at.z, 3, .55, 1.15); R.after(.56, () => R.say('wboom', at.x, at.z, { r: 3 })); } } }); }); }
    },
    moves: { fleeteater: ['clawclap', 'broadside', 'anchorswing', 'hightide'] }, LONG: { clawclap: 2.9, broadside: 3.4, anchorswing: 3.6, hightide: 3.8 },
    trials: { fleeteater: { share: .4, name: 'Three Bells', beats: [[2, 3.4, 4.1], [1.8, 2.6, 4.3]], fake: [[2.8], [3.5]] } },
    scripts: { fleeteater: { gap: 1.7, list: [['clawclap', 'trial', 'broadside', 'rest', 'anchorswing', 'rest'], ['hightide', 'clawclap', 'trial', 'anchorswing', 'rest', 'broadside', 'rest'], ['broadside', 'hightide', 'trial', 'clawclap', 'anchorswing', 'rest', 'hightide', 'broadside', 'rest']] } },
    BOSS: {
      // Left claw, right claw, and then both meet where you are.
      clawclap: (R, m, t) => { const n = 2 + m.phase; m.cool = Math.max(m.cool, 1 + n * .8); m.rooted = R.time + n * .8; for (let i = 0; i < n; i++) R.later1(m, i * .8 + .01, () => { const p = R.players.get(m.target) || t, a = R.face(m, p), last = i === n - 1; if (!last) R.line(m, a + (i % 2 ? .1 : -.1), 13, 1.7, .7, 1.1, { k: 'claw' }); else { for (const e of [-1, 1]) R.line(m, a + e * .32, 14, 1.8, .85, 1.1, { k: 'claw' }); R.later1(m, .85, () => { m.open = Math.max(m.open || 0, R.time + .9); }); } }); },
      // The guns still work. The rows walk over the deck; between them there is room for one slime.
      broadside: (R, m, t) => { const rows = 3 + m.phase; m.ball = R.time + rows * .55 + .6; m.cool = Math.max(m.cool, 1.2 + rows * .55); for (let j = 0; j < rows; j++) R.later1(m, .25 + j * .55, () => { const p = R.players.get(m.target) || t, a = turnTo(m, p), side = a + Math.PI / 2, shift = (R.random() - .5) * 2.4; for (let i = -3; i <= 3; i++) { const at = way(way(p, side, i * 4.5 + shift), a, (j - 1) * 1.4 * (j % 2 ? -1 : 1)); R.lob(m, at, { k: 'ball', t: 1.05, r: 1.75, h: 6, y: 3.6, s: 1, hurt: .95 }); } }); },
      // The anchor goes round it on its chain, a little further every time. Jump the chain.
      anchorswing: (R, m) => { const n = 1 + Math.min(1, m.phase); m.cool = Math.max(m.cool, 3); m.rooted = R.time + 3; R.say('wcry', m.x, m.z, { m: m.id, t: .8 }); R.say('warn', m.x, m.z, { r: 5.4, t: .8, m: m.id }); R.later1(m, .8, () => { for (let i = 0; i < n; i++) for (let d = 0; d < 3; d++) R.mover(m, { k: d === 2 ? 'anchor' : 'chain', p: 'orbit', a: m.r + i * Math.PI, L: 3.2 + d * 2.1, v: d * .55, turn: 2.7, T: 2.7, r: d === 2 ? 1.5 : .8, h: 1.15, hurt: d === 2 ? 1.1 : .7, push: 12, launch: 4, every: .9 }); }); R.later1(m, 3.5, () => { m.open = Math.max(m.open || 0, R.time + .7); }); },
      // The tide comes in three times. There is one door in every wall.
      hightide: (R, m, t) => { const n = 2 + m.phase; m.cool = Math.max(m.cool, 1.4 + n * .95); R.say('wcry', m.x, m.z, { m: m.id, t: 1 }); const p0 = R.players.get(m.target) || t, base = turnTo(m, p0); for (let i = 0; i < n; i++) R.later1(m, .6 + i * .95, () => { const p = R.players.get(m.target) || t, a = i % 2 ? base + Math.PI / 2 * (R.random() < .5 ? -1 : 1) : turnTo(m, p), from = way(p, a, -13); R.say('wtide', from.x, from.z, { a: +a.toFixed(3), w: 15 }); R.wall(m, { k: 'wave', a, x: from.x, z: from.z, n: 7, w: 2.2, v: 9.4, T: 2.9, h: 1.05 }); }); }
    },
    FX: {
      // A dinner bell for everybody round you.
      dinnerbell: (R, p) => { R.say('wset', p.x, p.z, { k: 'bell', i: p.id }); for (const j of [0, 1]) R.after(.1 + j * .28, () => { if (R.alive(p)) R.blast(p, p.x, p.z, 4.2 + j * 1.6, 16, { push: j ? 10 : 0, lift: 2, stun: j ? .5 : .3, heavy: true, el: 'Force' }); }); },
      powderkeg: (R, p, at, a) => { const d = Math.min(9, Math.max(3, far(at, p))), q = way(p, Math.atan2(at.x - p.x, at.z - p.z), d); R.say('wset', p.x, p.z, { k: 'keg', i: p.id, x2: +q.x.toFixed(2), z2: +q.z.toFixed(2), t: .42 }); void a; R.after(.44, () => { if (!R.alive(p)) return; R.say('wboom', q.x, q.z, { r: 3.4, i: p.id }); R.blast(p, q.x, q.z, 3.5, 31, { push: 13, lift: 7, stun: .5, heavy: true, el: 'Fire' }); }); },
      broadsides: (R, p, at, a, list) => { for (let i = 0; i < 6; i++) { const m = list[i % Math.max(1, list.length)], x = (m ? m.x : at.x) + S(i * 2.4) * (i > 2 ? 1.6 : 0), z = (m ? m.z : at.z) + C(i * 2.4) * (i > 2 ? 1.6 : 0), t = .3 + i * .07; R.say('wset', p.x, p.z, { k: 'ball', i: p.id, x2: +x.toFixed(2), z2: +z.toFixed(2), t, n: i }); R.after(t, () => { if (!R.alive(p)) return; R.say('wboom', x, z, { r: 2.2, i: p.id }); R.blast(p, x, z, 2.3, 15, { push: 6, lift: 5, stun: .3, heavy: true, el: 'Fire' }); }); } }
    }
  });
})();
