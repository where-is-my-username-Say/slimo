'use strict';
// The road to the Farlands: the sea in the far west, only for whoever can fly there. First between mountains that stand in the water, then two jets come
// out of nowhere, then two warships, and at the end, before the storm, a carrier as long as a street. The same rule for every gun out here: it shoots until
// it is empty, you turn away and throw flares when a missile is close (not before), and while it loads its armour stands open: only then it can break.
// This is your own fight, your own game reckons it. Pure rules, no drawing (slimo-farroad-ui.js). Loads after slimo-jet.js.
globalThis.SlimoFarroad = (() => {
  const J = globalThis.SlimoJet, S = Math.sin, C = Math.cos, PI = Math.PI, hyp = Math.hypot, clamp = (v, a, b) => v < a ? a : v > b ? b : v, wrap = a => Math.atan2(S(a), C(a)), near = (r, dt) => 1 - Math.exp(-r * dt), M = 1e6;
  const GATE = -2560, WIDE = J.ROAD.wide, END = J.ROAD.end, ENTRY = { x: -2480, z: 0 }, STORM = -8650, LEVEL = 125;
  // The way through the mountains, and where everybody waits.
  const mid = x => 210 * S((x + 2700) / 330) * clamp((-2700 - x) / 300, 0, 1) * clamp((x + 4750) / 300, 0, 1), PLACE = { jets: -4550, ships: [{ x: -5750, z: -190, a: .5 }, { x: -6060, z: 230, a: 2.7 }], boss: { x: -7750, z: 0, a: PI * .5 } };
  let seed = 41; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const ROCKS = (() => { const out = []; for (let i = 0; i < 34; i++) { const x = -2820 - i * 56, side = i % 2 ? 1 : -1, r = 62 + rnd() * 46, c = mid(x); out.push({ x, z: c + side * (r + 46 + rnd() * 26), r, h: 150 + rnd() * 270, n: i }); if (i % 2 === 0) out.push({ x: x - 20, z: c - side * (260 + rnd() * 160), r: 90 + rnd() * 60, h: 240 + rnd() * 240, n: i + 40 }); } for (let i = 0; i < 16; i++) { const a = i * 2.4, x = -5150 - i * 205; out.push({ x, z: (i % 2 ? 1 : -1) * (560 + rnd() * 260), r: 60 + rnd() * 70, h: 90 + rnd() * 240, n: i + 80, a }); } return out; })();
  // Arches: two rocks and a bridge of stone high over the water.
  const ARCHES = [-3240, -3800, -4360].map((x, i) => ({ x, z: mid(x), wide: 78, y: 118 + i * 22, a: Math.atan2(mid(x - 6) - mid(x + 6), -12) }));
  const edge = (r, a, n) => r * (1 + .13 * S(a * 3 + n) + .08 * S(a * 7 + n * 2.3));
  function rock(x, z) { let h = 0; for (const q of ROCKS) { const dx = x - q.x, dz = z - q.z; if (Math.abs(dx) > q.r * 1.3 || Math.abs(dz) > q.r * 1.3) continue; const d = hyp(dx, dz) / edge(q.r, Math.atan2(dx, dz), q.n); if (d < 1) h = Math.max(h, q.h * (1 - d ** 5) ** .8 * (1 - .28 * d)); } return h; }
  // The deck and the tower of the big one, and the hulls of the others, so nobody flies through steel.
  const SHIP = { L: 78, B: 9.5, deck: 9 }, BIG = { L: 168, B: 38, deck: 24 };
  const inShip = (s, x, z, q) => { const dx = x - s.x, dz = z - s.z, c = C(s.a), n = S(s.a), along = dx * n + dz * c, off = dx * c - dz * n; return Math.abs(along) < q.L && Math.abs(off) < q.B ? [off, along] : null; };
  function solid(R, x, z) { let h = rock(x, z); if (R) { for (const s of R.ships) if (s.sink < 1) { const at = inShip(s, x, z, SHIP); if (at) h = Math.max(h, (Math.abs(at[1]) < 30 ? 32 : 14) - s.sink * 40); } const b = R.boss; if (b) { const at = inShip(b, x, z, BIG); if (at) h = Math.max(h, at[0] < -20 && Math.abs(at[1] - 5) < 34 ? 66 : BIG.deck + 2); } } return h; }
  // Guns. at: across, up, along. k: gun shells you can see come, cell missiles, rail one long shot along a red line.
  const SHIPGUNS = [[0, 12, 50, 'gun'], [0, 15, 33, 'gun'], [0, 13, -40, 'gun'], [0, 12, -58, 'cell']], BIGGUNS = [[-36, 21, 118, 'gun'], [36, 21, 112, 'gun'], [38, 21, -10, 'gun'], [-38, 21, -58, 'gun'], [-36, 21, -120, 'gun'], [34, 21, -132, 'gun'], [-37, 20, 66, 'cell'], [37, 20, 48, 'cell'], [0, 27, 150, 'rail']];
  const LIFE = { jet: 100 * M, gun: 100 * M, cell: 100 * M, big: 230 * M, bigcell: 280 * M, rail: 800 * M };
  const arm = (list, big) => list.map(([x, y, z, k], i) => { const max = k === 'rail' ? LIFE.rail : k === 'cell' ? big ? LIFE.bigcell : LIFE.cell : big ? LIFE.big : LIFE.gun; return { i, x, y, z, k, hp: max, max, yaw: x > 0 ? PI / 2 : x < 0 ? -PI / 2 : z > 0 ? 0 : PI, pitch: .1, heat: 0, fell: 0 }; });
  const world = (s, g) => { const c = C(s.a), n = S(s.a); return { x: s.x + g.x * c + g.z * n, y: g.y - (s.sink || 0) * 40, z: s.z - g.x * n + g.z * c }; };

  // stage: 1 between the mountains, 2 the two jets, 3 the two ships, 4 the big one, 5 it is beaten, 6 you have stood on it, the way is open.
  function make(stage = 1) { const R = { stage: 0, t: 0, time: 0, jets: [], ships: [], boss: null, shells: [], miss: [], shots: [], say: [], flare: -99, rest: {}, ammo: null, hurt: 0, loads: 0 }; go(R, stage); return R; }
  const tell = (R, k, o = {}) => R.say.push({ e: k, ...o });
  const START = { 1: [-2620, 90, 0], 2: [PLACE.jets + 330, 120, 0], 3: [-5180, 120, 0], 4: [-7050, 150, 0], 5: [-7300, 120, 0], 6: [-7750, 60, 0] };
  function go(R, stage) { R.stage = stage; R.t = 0; R.shells.length = R.miss.length = R.shots.length = 0; R.jets = []; R.boss = stage >= 3 ? { ...PLACE.boss, guns: arm(BIGGUNS, true), mode: 'fire', t: 0, n: 0, sink: 0, awake: false, ray: null } : null; R.ships = stage === 3 || stage === 2 ? PLACE.ships.map((q, i) => ({ ...q, i, guns: arm(SHIPGUNS), mode: i ? 'load' : 'fire', t: 0, n: 0, sink: 0 })) : []; if (stage >= 5 && R.boss) for (const g of R.boss.guns) { g.hp = 0; g.fell = 9; } tell(R, 'stage', { stage }); }
  const alive = g => g.hp > 0, sum = s => s.guns.reduce((a, g) => a + Math.max(0, g.hp), 0);

  // ------------------------------------------------------------ what comes at you
  function missile(R, from, by) { R.miss.push({ id: ++R.time * 100 + R.miss.length, x: from.x, y: from.y, z: from.z, a: from.a ?? 0, p: from.p ?? .9, v: 60, t: 0, by, lost: false }); tell(R, 'launch', { x: from.x, y: from.y, z: from.z }); }
  function lead(j, x, y, z, v) { let t = hyp(j.x - x, j.y - y, j.z - z) / v; const vx = S(j.a) * C(j.p) * j.v, vy = S(j.p) * j.v, vz = C(j.a) * C(j.p) * j.v; for (let i = 0; i < 2; i++) t = hyp(j.x + vx * t - x, j.y + vy * t - y, j.z + vz * t - z) / v; return [j.x + vx * t, j.y + 1.7 + vy * t, j.z + vz * t, t]; }
  function shell(R, at, j, wide, v = 250) { const [x, y, z] = lead(j, at.x, at.y, at.z, v), d = hyp(x - at.x, y - at.y, z - at.z) || 1, e = d * wide, q = [x + (Math.random() - .5) * e - at.x, y + (Math.random() - .5) * e * .7 - at.y, z + (Math.random() - .5) * e - at.z], l = hyp(...q); R.shells.push({ x: at.x, y: at.y, z: at.z, vx: q[0] / l * v, vy: q[1] / l * v, vz: q[2] / l * v, t: 0 }); tell(R, 'shell', { x: at.x, y: at.y, z: at.z }); }
  function wound(R, n, k) { R.hurt += n; tell(R, 'hit', { n, by: k }); }
  function fly(R, j, dt) {
    for (let i = R.shells.length - 1; i >= 0; i--) { const q = R.shells[i]; q.t += dt; const x = q.x + q.vx * dt, y = q.y + q.vy * dt, z = q.z + q.vz * dt, dx = x - q.x, dy = y - q.y, dz = z - q.z, u = clamp(((j.x - q.x) * dx + (j.y + 1.7 - q.y) * dy + (j.z - q.z) * dz) / (dx * dx + dy * dy + dz * dz), 0, 1), d = hyp(q.x + dx * u - j.x, q.y + dy * u - j.y - 1.7, q.z + dz * u - j.z); q.near = Math.min(q.near ?? 99, d); if (d < 4.6) { wound(R, 55, 'shell'); R.shells.splice(i, 1); continue; } Object.assign(q, { x, y, z }); if (q.t > 5.5 || y < 0) { if (y < 0) tell(R, 'splash', { x, z }); R.shells.splice(i, 1); } }
    for (let i = R.miss.length - 1; i >= 0; i--) { const q = R.miss[i]; q.t += dt; q.v = Math.min(215, q.v + 110 * dt); const dx = j.x - q.x, dy = j.y + 1.7 - q.y, dz = j.z - q.z, d = hyp(dx, dy, dz); q.d = d;
      // Flares help when it is close: thrown too early they have burnt out, too late it is already there.
      if (!q.lost && R.time - R.flare < 1.5 && d < 240 && d > 16) { q.lost = true; q.t = Math.max(q.t, 7); tell(R, 'fooled'); }
      if (!q.lost && q.t > .5) { const want = Math.atan2(dx, dz), up = Math.atan2(dy, hyp(dx, dz)), k = 1.25 * dt; q.a = wrap(q.a + clamp(wrap(want - q.a), -k, k)); q.p += clamp(up - q.p, -k, k); } else if (q.lost) q.p -= .5 * dt;
      q.x += S(q.a) * C(q.p) * q.v * dt; q.z += C(q.a) * C(q.p) * q.v * dt; q.y += S(q.p) * q.v * dt; if (!q.lost && d < 7.5) { wound(R, 230, 'missile'); tell(R, 'bang', { x: q.x, y: q.y, z: q.z, k: .8 }); R.miss.splice(i, 1); continue; } if (q.t > 10 || q.y < 0 || rock(q.x, q.z) > q.y) { tell(R, 'bang', { x: q.x, y: Math.max(1, q.y), z: q.z, k: .6 }); R.miss.splice(i, 1); } }
  }

  // ------------------------------------------------------------ the two jets. They fly by the same rules as you.
  function jets(R, j, dt) {
    if (R.stage === 2 && !R.jets.length && R.t > .1 && !R.called) { R.called = true; for (const e of [-1, 1]) R.jets.push({ id: e, x: j.x - S(j.a) * 260 + C(j.a) * e * 50, y: j.y + 46, z: j.z - C(j.a) * 260 - S(j.a) * e * 50, a: j.a, p: 0, r: 0, v: 235, phase: 'fly', t: 0, hp: LIFE.jet, max: LIFE.jet, cool: 5 + e, gun: 0, flares: 1, way: 'pass', wt: 2.6 }); tell(R, 'jets'); }
    for (const q of R.jets) {
      if (q.hp <= 0) { q.dead = (q.dead || 0) + dt; q.p = Math.max(-1.2, q.p - .5 * dt); q.r += 3.2 * dt; q.x += S(q.a) * C(q.p) * q.v * dt; q.z += C(q.a) * C(q.p) * q.v * dt; q.y += S(q.p) * q.v * dt; if (q.y < 2 && !q.gone) { q.gone = true; tell(R, 'bang', { x: q.x, y: 2, z: q.z, k: 1.6 }); } continue; }
      const dx = j.x - q.x, dy = j.y - q.y, dz = j.z - q.z, d = hyp(dx, dz), to = Math.atan2(dx, dz), off = Math.abs(wrap(to - q.a)); q.wt -= dt; q.cool -= dt;
      if (q.way === 'pass' && q.wt < 0) { q.way = 'hunt'; q.wt = 12; } else if (q.way === 'hunt' && (d < 62 || q.wt < 0)) { q.way = 'break'; q.wt = 3 + Math.random() * 1.6; q.side = Math.random() < .5 ? -1 : 1; } else if (q.way === 'break' && q.wt < 0) { q.way = 'hunt'; q.wt = 13; }
      const inn = clamp((Math.abs(q.z) - 520) / 200, 0, 1), aim = q.way === 'pass' ? { a: q.a, p: .03 } : q.way === 'break' ? { a: wrap(to + PI * .62 * q.side), p: clamp(.35 + (90 - q.y) * .004, -.3, .6) } : { a: to, p: clamp(Math.atan2(dy, d), -.6, .6) }; if (inn > 0) aim.a = Math.atan2(PLACE.jets - 300 - q.x, -q.z); if (q.y > 380) aim.p = Math.min(aim.p, -.15);
      J.step(q, { aim, fast: q.way !== 'hunt' || d > 520, slow: q.way === 'hunt' && d < 130, engine: 1.1 }, dt, (x, z) => rock(x, z)); q.hover = false; q.v = Math.max(q.v, 52); q.burn = q.way !== 'hunt' || d > 520 ? 1.25 : .4;
      if (q.way === 'hunt' && off < .42 && d < 620 && d > 110 && q.cool < 0 && R.miss.length < 2) { q.cool = 7.5 + Math.random() * 3; missile(R, { x: q.x, y: q.y, z: q.z, a: q.a, p: q.p }, 'jet'); }
      if (q.way === 'hunt' && off < .16 && d < 270) { q.gun -= dt; if (q.gun < 0) { q.burst = ((q.burst || 0) + 1) % 9; q.gun = q.burst ? .11 : 1.7; shell(R, { x: q.x + S(q.a) * 9, y: q.y + 1.4, z: q.z + C(q.a) * 9 }, j, .05, 330); } }
    }
    if (R.stage === 2 && R.jets.length && R.jets.every(q => q.hp <= 0)) { R.down = (R.down || 0) + dt; if (R.down > 4) { tell(R, 'jetsdown'); R.stage = 3; R.t = 0; tell(R, 'stage', { stage: 3 }); } }
  }

  // ------------------------------------------------------------ ships. One turn: 9 to 10 seconds of fire, then 8 to load.
  function guns(R, s, j, dt, big) {
    s.t += dt; const d0 = hyp(j.x - s.x, j.z - s.z), live = s.guns.filter(alive); if (!live.length) return; const FIRE = big ? 10 : 9, LOAD = big ? 9 : 8.5;
    if (s.mode === 'fire' && s.t > FIRE) { s.mode = 'load'; s.t = 0; s.n = 0; s.ray = null; tell(R, 'load', { x: s.x, z: s.z, big }); } else if (s.mode === 'load' && s.t > LOAD) { s.mode = 'fire'; s.t = 0; tell(R, 'fire', { x: s.x, z: s.z, big }); }
    for (const g of live) { const w = world(s, g), dx = j.x - w.x, dz = j.z - w.z, up = Math.atan2(j.y - w.y, hyp(dx, dz)); g.heat += ((s.mode === 'load' ? 1 : 0) - g.heat) * near(2.4, dt); if (s.mode === 'fire') { const want = wrap(Math.atan2(dx, dz) - s.a); g.yaw = wrap(g.yaw + clamp(wrap(want - g.yaw), -1.4 * dt, 1.4 * dt)); g.pitch += (clamp(up, -.05, 1.3) - g.pitch) * near(3, dt); } else g.pitch += (-.08 - g.pitch) * near(1.6, dt); }
    if (s.mode !== 'fire' || d0 > (big ? 900 : 760)) { if (s.mode === 'fire' && d0 > 760) s.t = Math.min(s.t, 1); return; }
    const barrels = live.filter(g => g.k === 'gun'), cells = live.filter(g => g.k === 'cell'), rail = live.find(g => g.k === 'rail');
    s.next = (s.next ?? .8) - dt; if (barrels.length && s.next < 0 && s.t > .9) { const g = barrels[s.n++ % barrels.length], w = world(s, g); s.next = (big ? .27 : .36) + (barrels.length < 3 ? .1 : 0); const sh = .06 + S(s.n * .9) * .02, b = 9; shell(R, { x: w.x + S(s.a + g.yaw) * C(g.pitch) * b, y: w.y + 1.2 + S(g.pitch) * b, z: w.z + C(s.a + g.yaw) * C(g.pitch) * b }, j, sh); g.kick = 1; }
    if (cells.length) { const beats = big ? [2.2, 5.2, 8.2] : [2.8, 6.8], k = beats.findIndex((b, i) => s.t >= b && s.t - dt < b); if (k >= 0 && R.miss.length < 3) { const g = cells[k % cells.length], w = world(s, g); missile(R, { ...w, y: w.y + 3, a: Math.atan2(j.x - w.x, j.z - w.z), p: 1.35 }, 'ship'); } }
    // The long gun: a red line shows where. It follows you, stands still for a moment, then it fires.
    if (big && rail && barrels.length <= 3) { if (!s.ray && s.t > 1.5 && s.t < 7.4 && (s.pause = (s.pause || 0) - dt) < 0) s.ray = { t: 0 }; if (s.ray) { const q = s.ray, w = world(s, rail); q.t += dt; if (q.t < 1.5) { const [x, y, z] = lead(j, w.x, w.y, w.z, 900), l = hyp(x - w.x, y - w.y, z - w.z), n = [(x - w.x) / l, (y - w.y) / l, (z - w.z) / l]; const k = q.n ? near(5, dt) : 1; q.n = q.n ? q.n.map((v, i) => v + (n[i] - v) * k) : n; Object.assign(q, { x: w.x, y: w.y, z: w.z }); } else if (q.t > 2.05 && !q.shot) { q.shot = true; const l = hyp(...q.n), n = q.n.map(v => v / l), rx = j.x - q.x, ry = j.y + 1.7 - q.y, rz = j.z - q.z, along = rx * n[0] + ry * n[1] + rz * n[2], off = hyp(rx - n[0] * along, ry - n[1] * along, rz - n[2] * along); q.n = n; tell(R, 'ray', { x: q.x, y: q.y, z: q.z, n }); if (along > 0 && off < 9) wound(R, 380, 'ray'); } if (q.t > 2.5) { s.ray = null; s.pause = 1.1; } } }
  }
  function ships(R, j, dt) {
    for (const s of R.ships) { if (!s.guns.some(alive)) { if (!s.sink) tell(R, 'sink', { i: s.i, x: s.x, z: s.z }); s.sink = Math.min(1, s.sink + dt / 11); continue; } s.a = wrap(s.a + .012 * dt * (s.i ? -1 : 1)); s.x += S(s.a) * 3.2 * dt; s.z += C(s.a) * 3.2 * dt; if (R.stage === 3) guns(R, s, j, dt, false); }
    for (const s of [...R.ships, ...(R.boss ? [R.boss] : [])]) for (const g of s.guns) { if (g.kick) g.kick = Math.max(0, g.kick - dt * 6); if (g.hp <= 0) g.fell += dt; }
    if (R.stage === 3 && R.ships.length && R.ships.every(s => s.sink > .5)) { tell(R, 'shipsdown'); go(R, 4); R.ships = []; }
    const b = R.boss; if (b && R.stage === 4) { if (!b.awake && hyp(j.x - b.x, j.z - b.z) < 640) { b.awake = true; b.t = 0; tell(R, 'boss'); } if (b.awake) guns(R, b, j, dt, true); if (!b.guns.some(alive)) { R.stage = 5; R.t = 0; R.shells.length = R.miss.length = 0; b.ray = null; tell(R, 'beaten'); } }
  }

  // ------------------------------------------------------------ what you do to them
  function targets(R, j) {
    const out = [], add = (id, x, y, z, size, hp, open, ref) => { const dx = x - j.x, dy = y - j.y, dz = z - j.z, d = hyp(dx, dy, dz), on = (dx * S(j.a) * C(j.p) + dy * S(j.p) + dz * C(j.a) * C(j.p)) / d; if (d < 900 && on > .74) out.push({ id, x, y, z, size, hp, open, ref, d, off: Math.acos(clamp(on, -1, 1)) }); };
    for (const q of R.jets) if (q.hp > 0) add('j' + q.id, q.x, q.y + 1.7, q.z, 5, q.hp / q.max, true, q); const all = R.stage === 3 ? R.ships : R.stage === 4 && R.boss?.awake ? [R.boss] : []; for (const s of all) for (const g of s.guns) if (alive(g)) { const w = world(s, g); add((s.i ?? 'b') + ':' + g.i, w.x, w.y + 2, w.z, g.k === 'rail' ? 9 : 5, g.hp / g.max, s.mode === 'load', { s, g }); }
    return out.sort((a, b) => a.off * 60 + a.d * .02 - (a.open ? 9 : 0) - b.off * 60 - b.d * .02 + (b.open ? 9 : 0)); }
  const where = ref => ref.g ? (() => { const w = world(ref.s, ref.g); return { x: w.x, y: w.y + 1.5, z: w.z }; })() : { x: ref.x, y: ref.y + 1.7, z: ref.z };
  function harm(R, ref, n, k) {
    const w = where(ref); if (ref.g) { if (!alive(ref.g)) return; if (ref.s.mode !== 'load') { tell(R, 'armour', w); return; } } else { if (ref.hp <= 0) return; if (k === 'heat' && ref.flares > 0) { ref.flares--; tell(R, 'dodge', w); return; } }
    const q = ref.g || ref; q.hp = Math.max(0, q.hp - n); tell(R, 'harm', { ...w, n, dead: q.hp <= 0 }); if (q.hp <= 0) tell(R, ref.g ? 'gunoff' : 'jetoff', { ...w, k: ref.g?.k, left: ref.g ? ref.s.guns.filter(alive).length : R.jets.filter(q => q.hp > 0).length }); }
  // Your weapons out here, with the same numbers as at home. Tells whether something left the jet.
  function fire(R, j, kit, k, id) {
    const W = J.WEAPONS[k], all = targets(R, j), lock = all.find(q => q.id === id) || all[0]; R.ammo ??= { list: [] }; R.ammo.list = R.ammo.list.filter(t => t > R.time); if (k === 'heat') { if (!lock || R.ammo.list.length >= kit.n || R.time < (R.wait || 0)) return false; R.wait = R.time + .3; R.ammo.list.push((R.ammo.list.at(-1) || R.time) + kit.reload); R.shots.push({ k, ref: lock.ref, t: .4 + lock.d / 380, n: kit.damage }); tell(R, 'shot', { w: k, id: lock.id, t: .4 + lock.d / 380 }); return true; }
    if (!kit.w.includes(k) || R.time < (R.rest[k] || 0)) return false; const n = kit.damage * W.damage; if (k === 'swarm') { if (!all.length) return false; for (let i = 0; i < W.n; i++) { const q = all[i % all.length], t = .45 + i * .13 + q.d / 380; R.shots.push({ k, ref: q.ref, t, n }); tell(R, 'shot', { w: k, id: q.id, t, late: i * .13 }); } } else if (k === 'rail') { const line = all.filter(q => S(q.off) * q.d < W.wide + q.size); if (!line.length && lock && lock.off < .2) line.push(lock); tell(R, 'myray', lock && lock.off < .2 ? { x: lock.x, y: lock.y, z: lock.z } : {}); for (const q of line) harm(R, q.ref, n, k); } else { if (!lock) return false; const t = 1 + lock.d / 230; R.shots.push({ k, ref: lock.ref, t, n, r: W.r + 14 }); tell(R, 'shot', { w: k, id: lock.id, t }); } R.rest[k] = R.time + W.rest; return true; }
  function burst(R, j, kit) { const q = targets(R, j).filter(q => q.d < 420 && S(q.off) * q.d < 5 + q.size * .5 + q.d * .035)[0]; if (q) harm(R, q.ref, 1.25 * M * kit.gun, 'gun'); return q; }
  function land(R, dt) { for (let i = R.shots.length - 1; i >= 0; i--) { const q = R.shots[i]; if ((q.t -= dt) > 0) continue; R.shots.splice(i, 1); const w = where(q.ref); tell(R, 'burst', { ...w, k: q.k }); harm(R, q.ref, q.n, q.k); if (q.r) for (const s of [...R.ships, ...(R.boss ? [R.boss] : [])]) for (const g of s.guns) if (alive(g) && g !== q.ref.g) { const o = world(s, g); if (hyp(o.x - w.x, o.y - w.y, o.z - w.z) < q.r * 1.6) harm(R, { s, g }, q.n * .6, q.k); } } }

  // One step. j: your jet, as slimo-jet.js moves it. Afterwards R.hurt says what you lost and R.say what happened.
  function step(R, j, dt) { dt = clamp(dt, 0, .05); R.time += dt; R.t += dt; R.hurt = 0; if (R.stage === 1 && j.x < PLACE.jets + 40) { go(R, 2); R.called = false; R.down = 0; } if (R.stage === 2) jets(R, j, dt); else if (R.jets.length) jets(R, j, dt); ships(R, j, dt); fly(R, j, dt); land(R, dt); }
  const left = (R, kit) => kit.n - (R.ammo ? R.ammo.list.filter(t => t > R.time).length : 0), wait = (R, k) => Math.max(0, (R.rest[k] || 0) - R.time);
  return Object.freeze({ GATE, WIDE, END, ENTRY, STORM, LEVEL, PLACE, ROCKS, ARCHES, SHIP, BIG, SHIPGUNS, BIGGUNS, LIFE, START, mid, rock, edge, solid, make, go, step, targets, fire, burst, harm, where, world, sum, alive, left, wait });
})();
