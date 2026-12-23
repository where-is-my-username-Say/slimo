'use strict';
// The island games: one on each of the fifteen islands and far lands, and no two of them alike. Each is a small world of its own, ten
// metres to every side, that is told where you stand and whether you just slapped or jumped, and tells back what happened. Rules only,
// no drawing: the page plays them, robots test them, the Worker only knows the places. Pictures: slimo-games-ui.js. Loads after slimo-world.js.
globalThis.SlimoGames = (() => {
  const TAU = Math.PI * 2, S = Math.sin, C = Math.cos, clamp = (v, a, b) => v < a ? a : v > b ? b : v, hyp = Math.hypot, R = 10;
  // stars: what you need for one, two and three. unit: what is counted. lives: how often you may go wrong, 0 if there is nothing to lose.
  const D = (id, land, name, x, z, yaw, time, lives, stars, unit, how, more = {}) => ({ id, land, name, x, z, yaw, time, lives, stars, unit, how, ...more });
  const list = [
    D('worm', 'desert', 'The Worm Is Hungry', -755, -133, 0.13, 45, 3, [8, 15, 23], 'dates', 'Eat the dates. The worm wants to eat you.'),
    D('clams', 'coral', 'Shy Clams', -1394, 634, 0, 45, 0, [20, 40, 62], 'pearls', 'Pearls grow while a clam is open. Slap to take one before it shuts.'),
    D('cake', 'candy', 'Cake For A Giant', -445, 780, 3.93, 0, 1, [6, 11, 17], 'layers', 'Slap to drop the cake. What hangs over falls off.', { view: 'side' }),
    D('clown', 'carnival', 'Do Not Wake The Clown', 474, 670, 0, 55, 3, [8, 15, 23], 'balloons', 'Steal his balloons and carry them out. When he looks, do not move.'),
    D('hands', 'clock', 'Late Again', 1200, 1235, .52, 60, 3, [20, 38, 60], 'seconds', 'Jump over the hands of the clock.'),
    D('sheep', 'sky', 'Cloud Sheep', 980, -293, 2.88, 60, 0, [4, 6, 8], 'sheep', 'They run away from you. Push them into the pen.'),
    D('path', 'dark', 'The Path That Was', -1225, -1450, 1.44, 0, 3, [2, 4, 7], 'paths', 'Look at the light. Remember it. Walk it in the dark.'),
    D('soup', 'spice', 'Soup For Forty', 492, -1857, .39, 55, 0, [2, 4, 6], 'soups', 'Fetch the spices in the right order and throw them in the pot.'),
    D('dig', 'wreck', 'Warm, Warmer', 892, -1802, 3.14, 60, 0, [3, 6, 9], 'chests', 'The ring gets redder when you are close. Slap to dig.'),
    D('mirror', 'salt', 'The Other One', 407, -2102, 0, 50, 3, [12, 24, 38], 'stars', 'Blue stars are for you, red ones for your reflection. Mind the thorns, both of you.'),
    D('bears', 'honey', 'Bears Like Honey', 997, -2037, 0, 50, 3, [12, 22, 34], 'bears', 'Slap the bears before they reach the jars.'),
    D('echo', 'canyon', 'Your Echo', 722, -2127, .39, 50, 3, [5, 10, 16], 'crystals', 'Everything you do comes back. Do not run into yourself.'),
    D('lanterns2', 'bamboo', 'Falling Wishes', 427, -2312, 0, 50, 5, [12, 22, 32], 'wishes', 'Stand under the lanterns before they touch the ground.'),
    D('drum', 'thunder', 'The Big Drum', 767, -2302, 0, 42, 0, [45, 75, 100], 'points', 'Red: slap. Blue: jump. When it reaches the ring!', { view: 'side' }),
    D('heads', 'temple', 'Which Head Blinked', 987, -2232, 0, 0, 3, [3, 6, 9], 'times right', 'One stone head winks. Do not lose it. Then slap it.')
  ];
  const byId = Object.fromEntries(list.map(q => [q.id, q])), byLand = Object.fromEntries(list.map(q => [q.land, q]));
  const starsOf = (q, score) => q.stars.filter(n => score >= n).length, near = (p, pad = 16) => list.find(q => hyp(q.x - p.x, q.z - p.z) < pad) || null;
  // One island a day is a little mad: everything there is faster. Nothing is lost if you miss it.
  const madToday = day => list[Math.abs(Math.floor(day * 7 + 3)) % list.length].id;

  // ------------------------------------------------------------ the games. g: what the page draws. me: { x, z, air }. act: { slap, jump }.
  const MAKE = {
    worm(g, rnd, w) {
      g.dates = []; g.worm = [{ x: 0, z: 8 }]; g.dir = Math.PI; g.len = 8; g.dive = 0; const put = () => { for (let i = 0; i < 20; i++) { const a = rnd() * TAU, d = 2 + rnd() * 6.8, q = { x: S(a) * d, z: C(a) * d, t: 0, gold: rnd() < .12 }; if (g.dates.every(o => hyp(o.x - q.x, o.z - q.z) > 3)) return g.dates.push(q); } }; put(); put(); put();
      return (dt, me) => {
        const h = g.worm[0], v = (3.5 + g.t * .055) * w * (g.dive > 0 ? .25 : 1); g.dive = Math.max(0, g.dive - dt); const want = Math.atan2(me.x - h.x, me.z - h.z), d = Math.atan2(S(want - g.dir), C(want - g.dir)); g.dir += clamp(d, -1.75 * dt, 1.75 * dt); const n = { x: h.x + S(g.dir) * v * dt, z: h.z + C(g.dir) * v * dt }, l = hyp(n.x, n.z); if (l > 10.5) { n.x *= 10.5 / l; n.z *= 10.5 / l; } h.x = n.x; h.z = n.z; for (let i = 1; i < g.len; i++) { const a = g.worm[i - 1], b = g.worm[i] ||= { x: a.x, z: a.z }, q = hyp(b.x - a.x, b.z - a.z); if (q > .85) { b.x = a.x + (b.x - a.x) / q * .85; b.z = a.z + (b.z - a.z) / q * .85; } }
        for (const q of g.dates) q.t += dt; const i = g.dates.findIndex(q => hyp(q.x - me.x, q.z - me.z) < 1.35); if (i >= 0) { const q = g.dates[i]; g.gain(q.gold ? 3 : 1, q); g.dates.splice(i, 1); put(); } if (g.safe <= 0 && me.air < .7 && g.worm.some((q, i) => hyp(q.x - me.x, q.z - me.z) < (i ? .85 : 1.25))) { g.lose(me); g.dive = 1.6; }
      };
    },
    clams(g, rnd, w) {
      g.clams = Array.from({ length: 7 }, (_, i) => { const a = i / 7 * TAU + .3, d = i % 2 ? 7.6 : 4.6; return { x: S(a) * d, z: C(a) * d, open: 0, st: 'shut', t: rnd() * 1.6, size: 0, stay: 2 }; }); g.stun = 0;
      return (dt, me, act) => {
        g.stun = Math.max(0, g.stun - dt); for (const c of g.clams) { c.t -= dt; const close = hyp(c.x - me.x, c.z - me.z) < 1.9; if (c.st === 'shut') { c.open = Math.max(0, c.open - dt * 9); if (c.t <= 0) { c.st = 'open'; c.size = 0; c.age = 0; c.stay = (1.7 + rnd() * 1.5) / w; g.say('open', c); } continue; } c.open = Math.min(1, c.open + dt * 5); c.age += dt; c.size = c.age < .7 ? 1 : c.age < 1.35 ? 2 : 3; c.shake = c.age > c.stay - .4;
          if (act.slap && close && !g.stun) { g.gain(c.size, c); act.slap = false; c.st = 'shut'; c.t = (1.0 + rnd() * 1.6) / w; continue; } if (c.age > c.stay) { c.st = 'shut'; c.t = (.9 + rnd() * 1.6) / w; if (close && c.size > 1) { g.score = Math.max(0, g.score - 2); g.stun = .8; g.say('bad', c); } } }
      };
    },
    cake(g, rnd, w) {
      g.layers = [{ x: 0, w: 5, c: 0 }]; g.next = { w: 5, c: 1 }; g.swing = 0; g.falls = []; g.drop = null;
      return (dt, me, act) => {
        g.swing += dt * (1.25 + Math.min(1.5, g.score * .075)) * w; g.next.x = S(g.swing) * 6.2; for (const f of g.falls) { f.vy -= 18 * dt; f.y += f.vy * dt; f.t += dt; } g.falls = g.falls.filter(f => f.t < 1.4);
        if (g.drop) { g.drop.y -= dt * 17; const top = g.layers.at(-1); if (g.drop.y <= 0) { const q = g.drop, off = q.x - top.x, over = Math.abs(off); g.drop = null; if (over >= q.w - .15) { g.falls.push({ x: q.x, w: q.w, c: q.c, y: g.layers.length, vy: 0, t: 0 }); g.over = 'end'; return g.say('bad', { x: q.x, z: 0 }); } const neat = over < .28, wide = neat ? Math.min(5, q.w + (g.neat > 1 ? .3 : 0)) : q.w - over, x = neat ? top.x : top.x + off / 2; g.neat = neat ? (g.neat || 0) + 1 : 0; if (!neat) g.falls.push({ x: x + Math.sign(off) * (wide / 2 + over / 2), w: over, c: q.c, y: g.layers.length, vy: 1, t: 0 }); g.layers.push({ x, w: wide, c: q.c }); g.gain(1, { x, z: 0, neat }); g.next = { w: wide, c: g.layers.length % 6, x: g.next.x }; } }
        else if (act.slap) { g.drop = { x: g.next.x, w: g.next.w, c: g.next.c, y: 3.2 }; g.say('drop', { x: g.next.x, z: 0 }); }
      };
    },
    clown(g, rnd, w) {
      g.look = 'sleep'; g.lt = 2.2; g.balloons = []; g.has = 0; g.ring = 7.6; const put = () => { const a = rnd() * TAU, d = 2.4 + rnd() * 1.1; g.balloons.push({ x: S(a) * d, z: C(a) * d, c: Math.floor(rnd() * 5) }); }; for (let i = 0; i < 5; i++) put(); g.eye = 0; g.px = null;
      return (dt, me) => {
        const v = g.px === null ? 0 : hyp(me.x - g.px, me.z - g.pz) / dt; g.speed = (g.speed || 0) + (v - (g.speed || 0)) * Math.min(1, dt * 14); g.px = me.x; g.pz = me.z; g.lt -= dt; g.eye = Math.atan2(me.x, me.z);
        if (g.lt <= 0) { if (g.look === 'sleep') { g.look = 'stir'; g.lt = .62 / w; g.say('stir', me); } else if (g.look === 'stir') { g.look = 'awake'; g.lt = .9 + rnd() * .9; g.grace = .16; } else { g.look = 'sleep'; g.lt = (1.1 + rnd() * 2.1) / w; } } if (g.look === 'awake') { g.grace -= dt; if (g.grace <= 0 && g.speed > 1.1 && g.safe <= 0 && hyp(me.x, me.z) < g.ring + .6) { g.lose(me); for (; g.has; g.has--) put(); } }
        if (g.has < 3) { const i = g.balloons.findIndex(q => hyp(q.x - me.x, q.z - me.z) < 1.2); if (i >= 0) { g.balloons.splice(i, 1); g.has++; g.say('pick', me); } } if (g.has && hyp(me.x, me.z) > g.ring) { g.gain(g.has, me); for (; g.has; g.has--) put(); }
      };
    },
    hands(g, rnd, w) {
      g.a = [0, Math.PI * .7]; g.v = [0, 0]; g.turn = 7;
      return (dt, me) => {
        const k = 1 + g.t * .014; g.v[0] = 1.05 * k * w * (g.flip ? -1 : 1); g.v[1] = g.t > 12 ? -.72 * k * w * (g.flip ? -1 : 1) : 0; g.turn -= dt; if (g.turn <= 0) { g.flip = !g.flip; g.turn = 6 + rnd() * 5; g.say('turn', { x: 0, z: 0 }); } g.score = Math.floor(g.t); const d = hyp(me.x, me.z), at = Math.atan2(me.x, me.z); if (d > R + .5) { if (g.safe <= 0) g.lose(me); return; }
        for (let i = 0; i < 2; i++) { if (i && g.t < 10) continue; const was = g.a[i]; g.a[i] += g.v[i] * dt; const reach = i ? 6.2 : 9.6, off = Math.abs(Math.atan2(S(g.a[i] - at), C(g.a[i] - at))) * Math.max(1, d); if (d < reach && off < .62 && me.air < .55 && g.safe <= 0) g.lose(me); }
      };
    },
    sheep(g, rnd, w) {
      g.pen = { x: 0, z: 7.2, w: 6, d: 4 }; g.sheep = Array.from({ length: 8 }, (_, i) => { const a = i / 8 * TAU, d = 3 + rnd() * 4.5; return { x: S(a) * d, z: C(a) * d * .8 - 2, yaw: a, vx: 0, vz: 0, in: false, hop: rnd() * 6 }; });
      return (dt, me) => {
        const P = g.pen; for (const s of g.sheep) { if (s.in) { s.vx *= .9; s.vz *= .9; s.x += (clamp(s.x, P.x - 1.7, P.x + 1.7) - s.x) * dt * 3; s.z += (Math.max(P.z + .2 - P.d / 2 + 1.2, s.z) - s.z) * dt * 3; continue; } let ax = 0, az = 0; const dx = s.x - me.x, dz = s.z - me.z, d = hyp(dx, dz) || 1; s.fear = d < 3.6; if (s.fear) { const k = (3.6 - d) * 9 * w; ax += dx / d * k; az += dz / d * k; } for (const o of g.sheep) if (o !== s && !o.in) { const ex = s.x - o.x, ez = s.z - o.z, e = hyp(ex, ez) || 1; if (e < 1.2) { ax += ex / e * 6; az += ez / e * 6; } } const l = hyp(s.x, s.z); if (l > 8.6) { ax -= s.x / l * (l - 8.6) * 16; az -= s.z / l * (l - 8.6) * 16; } { const gx = P.x - s.x, gz = P.z - 1.4 - s.z, e = hyp(gx, gz) || 1; if (e < 4.4) { ax += gx / e * 3.4; az += gz / e * 3.4; } } s.hop += dt * (1 + hyp(s.vx, s.vz)); if (!s.fear) { ax += S(s.hop * .4 + s.yaw) * .7; az += C(s.hop * .33) * .7; }
          s.vx = (s.vx + ax * dt) * (1 - 1.7 * dt); s.vz = (s.vz + az * dt) * (1 - 1.7 * dt); const v = hyp(s.vx, s.vz), top = 5.4; if (v > top) { s.vx *= top / v; s.vz *= top / v; } if (v > .3) s.yaw = Math.atan2(s.vx, s.vz); const z0 = s.z; s.x += s.vx * dt; s.z += s.vz * dt; const front = P.z - P.d / 2; if (s.z > front && z0 <= front && Math.abs(s.x - P.x) < P.w / 2 + .5) { s.in = true; g.gain(1, s); } else if (s.z > front && Math.abs(s.x - P.x) < P.w / 2 + .4) { s.x = P.x + Math.sign(s.x - P.x || 1) * (P.w / 2 + .4); } }
        if (g.score >= 8) g.over = 'end';
      };
    },
    path(g, rnd, w) {
      const NX = 5, NZ = 6, T = 2.5; Object.assign(g, { NX, NZ, T, st: 'show', from: -1, st0: 0, trail: [], lit: new Set(), wrong: [] }); g.at = (i, j) => ({ x: (i - (NX - 1) / 2) * T, z: (j - (NZ - 1) / 2) * T });
      const make = () => { let i = Math.floor(rnd() * NX); const l = [[i, 0]]; for (let j = 0; j < NZ - 1; j++) { const moves = Math.floor(rnd() * Math.min(3, 1 + g.score * .5)), dir = rnd() < .5 ? -1 : 1; for (let k = 0; k < moves; k++) if (i + dir >= 0 && i + dir < NX) { i += dir; l.push([i, j]); } l.push([i, j + 1]); } g.trail = g.from > 0 ? l.map(([a, b]) => [a, NZ - 1 - b]) : l; g.keys = new Set(g.trail.map(q => q.join())); g.lit = new Set(); g.wrong = []; g.st = 'show'; g.st0 = 0; g.showFor = (g.trail.length * .17 + Math.max(.35, 1.3 - g.score * .12)) / w; }; make();
      return (dt, me) => { g.st0 += dt; g.wrong = g.wrong.filter(q => (q.t += dt) < 1.2); if (g.st === 'show') { if (g.st0 > g.showFor) { g.st = 'walk'; g.st0 = 0; g.say('dark', me); } return; } const i = Math.round(me.x / T + (NX - 1) / 2), j = Math.round(me.z / T + (NZ - 1) / 2), last = g.from > 0 ? 0 : NZ - 1; if (i < 0 || j < 0 || i >= NX || j >= NZ || me.air > .15) return; const c = g.at(i, j); if (hyp(c.x - me.x, c.z - me.z) > T * .47) return; const k = i + ',' + j; if (g.keys.has(k)) { if (!g.lit.has(k)) { g.lit.add(k); g.say('step', c); } if (j === last && g.lit.size >= Math.min(g.trail.length, NZ - 1)) { g.gain(1, c); g.from *= -1; make(); } } else if (g.safe <= 0) { g.wrong.push({ ...c, t: 0 }); g.lose(me); g.st = 'show'; g.st0 = g.showFor - .9; } };
    },
    soup(g, rnd, w) {
      g.bowls = Array.from({ length: 5 }, (_, i) => { const a = i / 5 * TAU + .1; return { x: S(a) * 7.8, z: C(a) * 7.8, c: i }; }); g.has = -1; g.boil = 0; const order = () => { const n = Math.min(5, 3 + Math.floor(g.score / 3)); g.order = Array.from({ length: n }, () => Math.floor(rnd() * 5)); for (let i = 1; i < n; i++) if (g.order[i] === g.order[i - 1]) g.order[i] = (g.order[i] + 1 + Math.floor(rnd() * 3)) % 5; g.k = 0; }; order();
      return (dt, me) => { g.boil = Math.max(0, g.boil - dt); const b = g.bowls.find(b => hyp(b.x - me.x, b.z - me.z) < 1.5); if (b && g.has !== b.c) { g.has = b.c; g.say('pick', b); } if (g.has >= 0 && hyp(me.x, me.z) < 2.5) { const ok = g.has === g.order[g.k]; g.has = -1; g.boil = 1; if (!ok) { g.k = Math.max(0, g.k - 1); g.say('bad', { x: 0, z: 0 }); } else if (++g.k >= g.order.length) { g.gain(1, { x: 0, z: 0 }); order(); } else g.say('splash', { x: 0, z: 0 }); } };
    },
    dig(g, rnd, w) {
      const put = () => { let q; do { const a = rnd() * TAU, d = Math.sqrt(rnd()) * 8.8; q = { x: S(a) * d, z: C(a) * d }; } while (g.spot && hyp(q.x - g.spot.x, q.z - g.spot.z) < 5); g.spot = q; }; put(); g.holes = []; g.wait = 0; g.warm = 0; g.beep = 0;
      return (dt, me, act) => { g.wait = Math.max(0, g.wait - dt); const d = hyp(g.spot.x - me.x, g.spot.z - me.z); g.warm = clamp(1 - (d - 1.2) / 11, 0, 1); g.beep -= dt; if (g.beep <= 0) { g.beep = .12 + (1 - g.warm) ** 1.4 * 1.3; g.say('beep', me, g.warm); } if (act.slap && !g.wait) { g.holes.push({ x: me.x, z: me.z, hit: d < 1.75, t: 0 }); if (d < 1.75) { g.gain(1, g.spot); put(); } else { g.wait = 1.5 * w; g.say('bad', me); } } for (const h of g.holes) h.t += dt; if (g.holes.length > 14) g.holes.shift(); };
    },
    mirror(g, rnd, w) {
      g.items = []; g.other = { x: 0, z: 0 }; g.thorns = []; const free = q => [...g.items, ...g.thorns].every(o => hyp(o.x - q.x, o.z - q.z) > 2.6), spot = () => { for (let i = 0; i < 40; i++) { const a = rnd() * TAU, d = 1.6 + rnd() * 7, q = { x: S(a) * d, z: C(a) * d }; if (free(q)) return q; } return { x: 0, z: 0 }; }; for (let i = 0; i < 4; i++) g.items.push({ ...spot(), mine: i % 2 === 0, t: 0 }); let last = 0;
      return (dt, me) => { g.other = { x: -me.x, z: me.z }; for (const q of g.items) q.t += dt; if (g.t - last > 5 / w && g.thorns.length < 7) { last = g.t; for (let i = 0; i < 20; i++) { const q = spot(); if (hyp(q.x - me.x, q.z - me.z) > 4 && hyp(q.x + me.x, q.z - me.z) > 4) { g.thorns.push({ ...q, t: 0 }); break; } } } for (const q of g.thorns) q.t += dt;
        for (let i = 0; i < g.items.length; i++) { const q = g.items[i], who = q.mine ? me : g.other; if (hyp(q.x - who.x, q.z - who.z) < 1.35) { g.gain(1, q); g.items[i] = { ...spot(), mine: rnd() < .5, t: 0 }; } } if (g.safe <= 0 && g.thorns.some(q => q.t > 1 && (hyp(q.x - me.x, q.z - me.z) < 1.15 && me.air < .6 || hyp(q.x - g.other.x, q.z - g.other.z) < 1.15 && me.air < .6))) g.lose(me); };
    },
    bears(g, rnd, w) {
      g.bears = []; g.jars = [{ x: -.9, z: .2 }, { x: .9, z: .2 }, { x: 0, z: -.9 }]; g.wait = .6; let id = 0;
      return (dt, me, act) => { g.wait -= dt; if (g.wait <= 0) { g.wait = Math.max(.52, 1.5 - g.t * .021) / w; const a = rnd() * TAU, big = g.t > 15 && rnd() < .16; g.bears.push({ id: ++id, x: S(a) * 11, z: C(a) * 11, hp: big ? 2 : 1, big, v: (big ? 1.7 : 2.1 + rnd() * .9 + g.t * .012) * w, t: 0, away: 0, sway: rnd() * 6 }); }
        const hit = act.slap ? g.bears.filter(b => !b.away && hyp(b.x - me.x, b.z - me.z) < 3) : []; for (const b of hit) { b.hp--; const dx = b.x - me.x, dz = b.z - me.z, d = hyp(dx, dz) || 1; if (b.hp > 0) { b.x += dx / d * 2.5; b.z += dz / d * 2.5; g.say('hit', b); } else { b.away = .01; b.dx = dx / d; b.dz = dz / d; g.gain(1, b); } }
        for (const b of g.bears) { b.t += dt; if (b.away) { b.away += dt; b.x += b.dx * dt * 13; b.z += b.dz * dt * 13; continue; } const d = hyp(b.x, b.z); b.x -= b.x / d * b.v * dt; b.z -= b.z / d * b.v * dt; if (d < 1.7) { b.gone = true; g.jars.pop(); g.safe = 0; g.lose(b); } } g.bears = g.bears.filter(b => !b.gone && b.away < 1.1); };
    },
    echo(g, rnd, w) {
      g.rec = []; g.ghosts = []; const put = () => { let q; for (let i = 0; i < 20; i++) { const a = rnd() * TAU, d = Math.sqrt(rnd()) * 8.4; q = { x: S(a) * d, z: C(a) * d }; if (!g.gem || hyp(q.x - g.gem.x, q.z - g.gem.z) > 5) break; } g.gem = q; }; put();
      return (dt, me) => { g.rec.push([g.t, me.x, me.z, me.air]); const n = Math.min(5, Math.floor(g.score / 3) + (g.score ? 1 : 0)); g.ghosts = []; for (let k = 0; k < n; k++) { const at = g.t - 2.1 - k * 1.35 / w; if (at < 0) break; let i = clamp(Math.floor(at / dt) - 1, 0, g.rec.length - 1); while (i > 0 && g.rec[i][0] > at) i--; while (i < g.rec.length - 1 && g.rec[i + 1][0] <= at) i++; const q = g.rec[i], p = g.rec[Math.max(0, i - 4)]; g.ghosts.push({ x: q[1], z: q[2], air: q[3], yaw: Math.atan2(q[1] - p[1], q[2] - p[2]) }); }
        if (hyp(g.gem.x - me.x, g.gem.z - me.z) < 1.35) { g.gain(1, g.gem); put(); } if (g.safe <= 0 && g.ghosts.some(q => hyp(q.x - me.x, q.z - me.z) < 1.05 && Math.abs(q.air - me.air) < 1)) g.lose(me); };
    },
    lanterns2(g, rnd, w) {
      g.falls = []; g.wait = .3; let last = { x: 0, z: 0 };
      return (dt, me) => { g.wait -= dt; if (g.wait <= 0) { g.wait = Math.max(.75, 1.55 - g.t * .017) / w; let q; for (let i = 0; i < 12; i++) { const a = rnd() * TAU, d = Math.sqrt(rnd()) * 8.2; q = { x: S(a) * d, z: C(a) * d }; if (hyp(q.x - last.x, q.z - last.z) < 8) break; } last = q; const gold = rnd() < .10; g.falls.push({ ...q, y: 9, v: (2.5 + g.t * .022) * w * (gold ? 1.3 : 1), gold, dx: (rnd() - .5) * 1.1, dz: (rnd() - .5) * 1.1, c: Math.floor(rnd() * 4), t: 0 }); }
        for (const f of g.falls) { f.t += dt; f.y -= f.v * dt; f.x += f.dx * S(f.t * 1.6) * dt; f.z += f.dz * C(f.t * 1.3) * dt; if (f.y < 1.9 + me.air && hyp(f.x - me.x, f.z - me.z) < 1.5) { f.done = true; g.gain(f.gold ? 3 : 1, f); } else if (f.y <= 0) { f.done = true; if (f.gold) g.say('bad', f); else { g.safe = 0; g.lose(f); } } } g.falls = g.falls.filter(f => !f.done); };
    },
    drum(g, rnd, w) {
      const bpm = 104 * w, beat = 60 / bpm; g.lead = 1.9; g.notes = []; g.beat = beat; let t = 2.4, n = 0; while (t < 40.5) { const dense = n > 40 ? .55 : n > 16 ? .38 : .12; g.notes.push({ t, blue: n > 8 && rnd() < .26, hit: 0 }); if (rnd() < dense && !g.notes.at(-1).blue) { g.notes.push({ t: t + beat / 2, blue: false, hit: 0 }); } t += beat * (rnd() < .16 ? 2 : 1); n++; } g.combo = 0; g.mark = null;
      const best = g.notes.length; g.max = best * 2; return (dt, me, act) => { for (const kind of ['slap', 'jump']) if (act[kind]) { const q = g.notes.filter(q => !q.hit && q.blue === (kind === 'jump')).sort((a, b) => Math.abs(a.t - g.t) - Math.abs(b.t - g.t))[0], d = q ? Math.abs(q.t - g.t) : 9; if (d < .20) { q.hit = 1; g.combo++; const fine = d < .085; g.gain((fine ? 2 : 1) + (g.combo > 9 ? 1 : 0), { x: 0, z: 0, blue: q.blue, neat: fine }); g.mark = { text: fine ? 'Perfect' : 'Good', t: g.t }; } else { g.combo = 0; g.mark = { text: 'Too soon', t: g.t }; g.say('miss', me); } } for (const q of g.notes) if (!q.hit && g.t - q.t > .22) { q.hit = -1; g.combo = 0; g.mark = { text: 'Missed', t: g.t }; g.say('miss', me); } };
    },
    heads(g, rnd, w) {
      const N0 = 3, set = () => { g.n = Math.min(6, N0 + Math.floor(g.score / 2)); g.heads = Array.from({ length: g.n }, (_, i) => ({ i, slot: i, x: 0, z: 0 })); g.key = Math.floor(rnd() * g.n); g.st = 'wink'; g.st0 = 0; g.swaps = 3 + Math.floor(g.score * 1.1); g.swap = null; place(); }, slotAt = s => ({ x: (s - (g.n - 1) / 2) * 3.0, z: 4.6 }), place = () => { for (const h of g.heads) Object.assign(h, slotAt(h.slot)); }; set();
      return (dt, me, act) => { g.st0 += dt; if (g.st === 'wink') { if (g.st0 > 1.7) { g.st = 'mix'; g.st0 = 0; } return; } if (g.st === 'mix') { const T = Math.max(.24, .62 - g.score * .035) / w; if (!g.swap) { if (!g.swaps--) { g.st = 'pick'; g.st0 = 0; place(); return g.say('dark', me); } const a = Math.floor(rnd() * g.n); let b = Math.floor(rnd() * (g.n - 1)); if (b >= a) b++; g.swap = { a: g.heads.find(h => h.slot === a), b: g.heads.find(h => h.slot === b), t: 0 }; g.say('slide', { x: 0, z: 4.6 }); } const q = g.swap; q.t = Math.min(1, q.t + dt / T); const A = slotAt(q.a.slot), B = slotAt(q.b.slot), k = q.t * q.t * (3 - 2 * q.t), arc = S(k * Math.PI) * 1.7; q.a.x = A.x + (B.x - A.x) * k; q.a.z = A.z + arc; q.b.x = B.x + (A.x - B.x) * k; q.b.z = A.z - arc; if (q.t >= 1) { [q.a.slot, q.b.slot] = [q.b.slot, q.a.slot]; g.swap = null; place(); } return; }
        if (g.st === 'pick') { if (!act.slap) return; const h = g.heads.map(h => [hyp(h.x - me.x, h.z - me.z), h]).sort((a, b) => a[0] - b[0])[0]; if (h[0] > 3) return; g.picked = h[1].i; g.st = 'tell'; g.st0 = 0; g.right = g.picked === g.key; if (g.right) g.gain(1, h[1]); else { g.safe = 0; g.lose(h[1]); } return; } if (g.st0 > 1.1) set(); };
    }
  };
  function make(id, rnd = Math.random, mad = false) {
    const q = byId[id], g = { id, t: 0, ready: 3, score: 0, lives: q.lives, over: '', safe: 0, ev: [], left: q.time }; g.say = (k, at, v) => g.ev.push({ k, x: at?.x || 0, z: at?.z || 0, v }); g.gain = (n, at) => { const s = starsOf(q, g.score); g.score += n; g.ev.push({ k: 'good', x: at.x, z: at.z, v: n, neat: at.neat, blue: at.blue }); if (starsOf(q, g.score) > s) g.ev.push({ k: 'star', x: at.x, z: at.z, v: s + 1 }); }; g.lose = at => { g.lives--; g.safe = 1.5; g.ev.push({ k: 'hurt', x: at.x, z: at.z }); if (g.lives <= 0) g.over = 'end'; };
    const run = MAKE[id](g, rnd, mad ? 1.25 : 1); g.step = (dt, me, act = {}) => { dt = Math.min(.05, dt); if (g.over) return g; if (g.ready > 0) { const n = Math.ceil(g.ready); g.ready -= dt; if (g.ready <= 0) g.say('go', me); else if (Math.ceil(g.ready) !== n) g.say('count', me); return g; } g.t += dt; g.safe = Math.max(0, g.safe - dt); run(dt, me, act); if (q.time) { g.left = q.time - g.t; if (g.left <= 0) { g.left = 0; g.over = 'end'; if (id === 'hands') g.score = q.time; } } return g; }; return g;
  }

  // ------------------------------------------------------------ what is kept: your best, how often you came, how many stars you have
  const whole = (v, hi = 1e6) => Math.floor(clamp(Number(v) || 0, 0, hi));
  const clean = raw => { const out = { best: {}, n: {}, stars: {}, mad: {}, friends: [], found: [] }; for (const q of list) { if (raw?.best?.[q.id] > 0) out.best[q.id] = whole(raw.best[q.id]); if (raw?.n?.[q.id] > 0) out.n[q.id] = whole(raw.n[q.id]); if (raw?.stars?.[q.id] > 0) out.stars[q.id] = whole(raw.stars[q.id], 3); if (raw?.mad?.[q.id]) out.mad[q.id] = 1; } if (Array.isArray(raw?.friends)) out.friends = list.map(q => q.land).filter(id => raw.friends.includes(id)); if (Array.isArray(raw?.found)) out.found = [...new Set(raw.found.filter(s => typeof s === 'string' && /^[a-z0-9]{1,24}$/.test(s)))].slice(0, 120); return out; };
  return Object.freeze({ R, list, byId, byLand, starsOf, near, make, clean, madToday });
})();
