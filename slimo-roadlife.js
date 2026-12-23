'use strict';
// Who is out on the six big roads: porters, traders with a cart, a guard patrol, children, a farmer with hens, a bard. They walk between
// the city and the lands, rest half way, and when two of them meet they stop, talk and swap what they carry. Rules only:
// slimo-roadlife-ui.js moves and draws them. Loads after slimo-world.js. roadlife.test.mjs tests it.
globalThis.SlimoRoadLife = (() => {
  const W = globalThis.SlimoWorld, FROM = 24, far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  // back: how far behind the first one somebody walks. side: how far beside him.
  const PARTIES = {
    porter: { speed: 1.45, carry: 'box', list: [['strong', 0, 0]] }, cart: { speed: 1.15, cart: true, list: [['farmer', 0, 0], ['mum', .5, 2.3]] }, post: { speed: 2.3, carry: 'bag', list: [['post', 0, 0]] },
    patrol: { speed: 1.25, list: [['guard', 0, -.9], ['guard', .1, .95]] }, kids: { speed: 2.0, list: [['kid', 0, 0], ['bloom', 1.8, .7], ['kid', 3.3, -.5]] }, hens: { speed: 1.0, hens: 3, list: [['cook', 0, 0]] },
    bard: { speed: 1.05, list: [['bard', 0, 0]] }, couple: { speed: .9, carry: 'bun', list: [['granny', 0, -.8], ['gent', .1, .9]] }, scholar: { speed: .95, list: [['scholar', 0, 0]] }, miner: { speed: 1.2, carry: 'box', list: [['miner', 0, 0]] },
    trader: { speed: 1.05, cart: true, list: [['fisher', 0, 0]] }, friends: { speed: 1.3, carry: 'jar', list: [['punk', 0, -.8], ['cat', .5, .8]] }
  };
  // The order in which they fill the roads. Weak phones only get the first ones.
  const ORDER = ['cart', 'porter', 'patrol', 'kids', 'trader', 'couple', 'hens', 'miner', 'post', 'bard', 'cart', 'friends', 'scholar', 'porter', 'kids', 'trader', 'patrol', 'couple'], WARES = ['box', 'bag', 'jar', 'bun'];
  const stopOf = way => W.stops.find(q => q.way === way) || null;
  // Places to sit at a rest stop: round the fire, as far as you can go without standing in it.
  const seats = q => [[-1.9, .2], [1.6, -.4], [-.3, 1.9], [1.7, 1.7], [-2.1, 1.9], [.6, 3.0]].map(([a, b]) => ({ ...q.world(a, b), who: null, face: { ...q.world(-.1, .5) } })), benches = new Map(W.stops.map(q => [q.way, seats(q)]));

  function make(i, roll = Math.random) {
    const kind = ORDER[i % ORDER.length], P = PARTIES[kind], w = W.ways[i % W.ways.length], p = { i, kind, way: w.to, s: FROM + (w.long - FROM - 10) * (((i * .37) + .13) % 1), dir: i % 2 ? 1 : -1, speed: P.speed, cart: !!P.cart, load: P.cart ? 3 + i % 4 : 0, hens: P.hens || 0, state: 'walk', t: 0, quiet: 0, rested: false, act: '' };
    p.list = P.list.map(([who, back, side], n) => ({ who, back, side, n, carry: n ? '' : P.carry || '', px: 0, pz: 0, yaw: 0, act: '', say: false, seat: null })); place(p); void roll; return p;
  }
  const road = p => W.ways.find(w => w.to === p.way);
  // Everybody keeps to the right, so two who meet pass each other.
  function spot(p, m) { const w = road(p), a = W.wayAt(w, p.s - p.dir * m.back), yaw = a.yaw + (p.dir < 0 ? Math.PI : 0), side = m.side * .75 - .95; return { x: a.x + Math.cos(yaw) * side, z: a.z - Math.sin(yaw) * side, yaw }; }
  function place(p) { for (const m of p.list) { const q = spot(p, m); m.px = q.x; m.pz = q.z; m.yaw = q.yaw; } }
  const leave = p => { for (const m of p.list) { if (m.seat?.who === m) m.seat.who = null; m.seat = null; m.act = ''; m.say = false; } p.mate = null; };
  // env: rain, night, roll() from 0 to 1, seen(p): somebody is looking at them.
  function step(p, dt, env) {
    p.quiet = Math.max(0, p.quiet - dt); const w = road(p), end = w.long - 9, pace = p.speed * (env.rain ? 1.35 : 1);
    if (p.state === 'walk') {
      p.s += p.dir * pace * dt; const q = stopOf(p.way); for (const m of p.list) { const to = spot(p, m); go(m, to, pace * 1.7, dt); m.yaw = to.yaw; m.act = ''; m.go = pace; }
      if (q && !p.rested && Math.abs(p.s - q.s) < .5) { p.rested = true; const free = benches.get(p.way).filter(s => !s.who); if (free.length >= p.list.length && env.roll() < (env.night || env.rain ? .9 : .5)) { p.state = 'rest'; p.t = (env.night ? 60 : 16) + env.roll() * 24; p.list.forEach((m, n) => { m.seat = free[n]; free[n].who = m; }); return; } }
      if (p.dir > 0 && p.s > end || p.dir < 0 && p.s < FROM) { p.s = p.dir > 0 ? end : FROM; p.state = 'stay'; p.t = 6 + env.roll() * 12; for (const m of p.list) m.go = 0; }
      return;
    }
    p.t -= dt;
    if (p.state === 'rest') { for (const m of p.list) { const d = far({ x: m.px, z: m.pz }, m.seat); if (d > .15) { m.yaw = Math.atan2(m.seat.x - m.px, m.seat.z - m.pz); go(m, m.seat, 1.6, dt); m.go = 1.4; m.act = ''; } else { m.go = 0; m.yaw = Math.atan2(m.seat.face.x - m.px, m.seat.face.z - m.pz); m.act = env.night && (p.i + m.n) % 3 ? 'sleep' : p.kind === 'bard' ? '' : 'sit'; m.say = !env.night && Math.floor(p.t / 2.2) % 3 === m.n % 3; } } if (p.t <= 0) { leave(p); p.state = 'walk'; } return; }
    if (p.state === 'meet') { const o = p.mate; for (const m of p.list) { m.go = 0; const to = o?.list[Math.min(m.n, o.list.length - 1)]; if (to) m.yaw = Math.atan2(to.px - m.px, to.pz - m.pz); const mine = (Math.floor(p.t / 1.7) % 2 === 0) === p.first; m.say = !m.n && p.t > 3.4 && mine; m.act = m.n ? '' : p.t < 1.5 ? 'cheer' : m.say ? 'talk' : 'listen'; } if (p.first && !p.swapped && p.t < 2.2) { p.swapped = true; const a = p.list[0], b = o?.list[0]; if (b) { [a.carry, b.carry] = [b.carry, a.carry]; if (p.cart && o.cart) [p.load, o.load] = [o.load, p.load]; else if (p.cart || o.cart) { const c = p.cart ? p : o, f = p.cart ? b : a; if (f.carry && c.load < 7 && env.roll() < .5) { f.carry = ''; c.load++; } else if (!f.carry && c.load > 1) { f.carry = WARES[Math.floor(env.roll() * 4)]; c.load--; } } p.deal = o.deal = 1; } } if (p.t <= 0) { leave(p); p.state = 'walk'; p.quiet = 30; } return; }
    // At the end of the road: a look round, then back. In the city it may leave by another gate, if nobody is watching.
    for (const m of p.list) { m.go = 0; m.act = m.n % 2 ? 'wave' : ''; } if (p.t <= 0) { const home = p.s <= FROM + 1; if (home && !env.seen?.(p)) { p.way = W.ways[Math.floor(env.roll() * W.ways.length)].to; if (p.cart) p.load = 2 + Math.floor(env.roll() * 6); p.dir = 1; place(p); } else p.dir *= -1; p.rested = false; p.state = 'walk'; for (const m of p.list) m.act = ''; if (!p.cart && PARTIES[p.kind].carry && !p.list[0].carry) p.list[0].carry = PARTIES[p.kind].carry; }
  }
  function go(m, to, v, dt) { const dx = to.x - m.px, dz = to.z - m.pz, d = Math.hypot(dx, dz); if (d < .02) return; if (d > 14) { m.px = to.x; m.pz = to.z; return; } const l = Math.min(d, Math.max(v, d * 1.2) * dt); m.px += dx / d * l; m.pz += dz / d * l; }
  // Two parties that come towards each other may stop. deal: 1 when they have just swapped something.
  function meet(list, env) { for (let i = 0; i < list.length; i++) { const a = list[i]; if (a.state !== 'walk' || a.quiet || env.rain) continue; for (let j = i + 1; j < list.length; j++) { const b = list[j]; if (b.state !== 'walk' || b.quiet || b.way !== a.way || a.dir === b.dir || Math.abs(a.s - b.s) > 2.3 || (a.s - b.s) * a.dir > 0) continue; a.quiet = b.quiet = 9; if (env.roll() < .6) { const t = 8 + env.roll() * 3; Object.assign(a, { state: 'meet', t, mate: b, first: true, swapped: false }); Object.assign(b, { state: 'meet', t, mate: a, first: false, swapped: false }); } break; } } }
  return Object.freeze({ PARTIES, ORDER, make, step, meet, stopOf, benches, spot, FROM });
})();
