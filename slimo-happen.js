'use strict';
// Things that happen in the world without a story: one manager, eight kinds. Every kind says where it can happen, how it starts, what it does every
// step and when it is won. The world of the host runs it, so friends see the same and can help. Nothing here stops a quest, nothing takes something away
// from you when it goes wrong. Pictures: slimo-happen-ui.js. Bodies: sculpt/make-happen.mjs. Loads after slimo-plays.js, before slimo-realm.js.
globalThis.SlimoHappen = (() => {
  const W = globalThis.SlimoWorld, S = Math.sin, C = Math.cos, TAU = Math.PI * 2, hyp = Math.hypot, cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, far = (a, b) => hyp(a.x - b.x, a.z - b.z), free = (x, z, r = .6) => W.isPositionWalkable(x, z, r), f2 = n => Math.round(n * 100) / 100;
  // where: town or wild. time: seconds. n: how many. eggs: what the yard gets. coins: how often the coins of a strong monster of that land.
  const KINDS = {
    hens: { where: 'town', time: 100, n: 6, eggs: 2, coins: 10, news: 'The chickens got out!', sub: 'Catch them in the market', win: 'All chickens caught!', lose: 'The last ones found their way home alone.' },
    raid: { where: 'town', time: 110, n: 8, most: 3, eggs: 3, coins: 14, news: 'Thieves in the market!', sub: 'Slap them before they get away', win: 'The market is safe!', lose: 'They got away with too much.' },
    cart: { where: 'wild', time: 45, n: 1, eggs: 2, coins: 12, news: 'A cart has got loose!', sub: 'Get in front of it or slap it to a stop', win: 'You stopped the cart!', lose: 'The cart ended up in a ditch.' },
    dig: { where: 'wild', time: 260, n: 3, eggs: 3, coins: 22, news: 'Somebody buried something here', sub: 'Dig with slaps, then follow the red rags', win: 'A treasure!', lose: 'The wind took the rags away.' },
    trader: { where: 'gate', time: 300, n: 0, eggs: 0, coins: 0, news: 'A travelling merchant is here', sub: 'Outside the gate, for five minutes', win: '', lose: 'The merchant has moved on.' },
    storm: { where: 'wild', time: 130, n: 7, eggs: 2, coins: 14, news: 'The wind took the supplies!', sub: 'Bring the crates back to the cloth', win: 'Everything is back!', lose: 'The rest is gone with the wind.' },
    egg: { where: 'wild', time: 170, n: 1, eggs: 4, coins: 20, news: 'A giant egg!', sub: 'Roll it to the nest. Friends make it easier', win: 'The egg is home!', lose: 'The mother came and took it home.' },
    escort: { where: 'wild', time: 210, n: 8, most: 4, eggs: 4, coins: 24, news: 'A merchant needs you', sub: 'Walk with his cart. Thieves are waiting for it', win: 'He got there safely!', lose: 'Too much was stolen. He turned round.' } }, ids = Object.keys(KINDS), WAIT = { first: 75, least: 170, most: 270 };
  // The roads out of the city, point by point, for the cart.
  const roads = W.roads?.map(r => r.points.map(p => ({ x: p.x ?? p[0], z: p.z ?? p[1] }))) || [];
  const near = (x, z, r = .8) => W.nearestWalkable(x, z, r), clear = (a, b, r = 1) => { const d = far(a, b), n = Math.ceil(d / 1.2); for (let i = 1; i <= n; i++) if (!free(a.x + (b.x - a.x) * i / n, a.z + (b.z - a.z) * i / n, r)) return false; return true; };
  const quiet = (x, z, r = 9) => [...W.structures, ...(globalThis.SlimoPlays?.camps || [])].every(o => hyp(o.x - x, o.z - z) > (o.r || 0) + r);
  // A free place around somebody, seen from there, outside of the town.
  function spot(rnd, p, from, to, r = 1.4, see = true) { for (let i = 0; i < 40; i++) { const a = rnd() * TAU, d = from + rnd() * (to - from), q = { x: f2(p.x + S(a) * d), z: f2(p.z + C(a) * d) }; if (free(q.x, q.z, r) && !W.inTown(q.x, q.z, 6) && !W.yard?.near?.(q.x, q.z, 3) && W.wildAt(q.x, q.z, .99) && (!see || clear(p, q, .7))) return q; } return null; }

  // A stretch of road past somebody, that starts a little behind him and stays out of the town.
  function away(p, most = 125) { let best = null, least = 34; for (const r of roads) r.forEach((q, i) => { const d = far(q, p); if (d < least && i > 3) { least = d; best = [r, i]; } }); if (!best) return null; const [r, i] = best, down = (() => { let out = 0; while (r[out] && W.inTown(r[out].x, r[out].z, 9)) out++; return i - out > r.length - i; })(), /* the longer way */ path = []; let long = 0, j = i; const step = down ? -1 : 1; let back = 0; while (r[j - step] && back < 20) { back += far(r[j], r[j - step]); j -= step; } while (r[j] && long < most) { if (path.length) long += far(path.at(-1), r[j]); path.push(r[j]); j += step; if (r[j] && W.inTown(r[j].x, r[j].z, 9)) break; } if (long < 62) return null; return { x: path[0].x, z: path[0].z, path, long, d: 0, got: 0, v: 5.4, list: [{ i: 0, x: path[0].x, z: path[0].z, yaw: Math.atan2(path[1].x - path[0].x, path[1].z - path[0].z), s: 0 }] }; }
  // Where something on that road is after d metres.
  function onWay(h, q, dt) { let d = h.d, i = 1; for (; i < h.path.length - 1; i++) { const l = far(h.path[i - 1], h.path[i]); if (d < l) break; d -= l; } const a = h.path[i - 1], b = h.path[i], l = far(a, b) || 1; q.x = a.x + (b.x - a.x) * Math.min(1, d / l); q.z = a.z + (b.z - a.z) * Math.min(1, d / l); const y = Math.atan2(b.x - a.x, b.z - a.z), df = Math.atan2(S(y - q.yaw), C(y - q.yaw)); q.yaw += df * Math.min(1, dt * 5); h.x = q.x; h.z = q.z; }
  // ------------------------------------------------------------ how each one starts. Gives null when there is no room for it here.
  const START = {
    hens(R, p) { const list = []; for (let i = 0; i < KINDS.hens.n; i++) { const a = i / 6 * TAU + R.random(), q = near(S(a) * (12 + R.random() * 12), C(a) * (12 + R.random() * 12)); list.push({ i, x: q.x, z: q.z, yaw: a, s: 0, wind: 1, to: a, turn: 0 }); } return { x: 0, z: 0, list }; },
    raid(R) { const list = [], from0 = Math.floor(R.random() * 4); /* two come through the same gate, then two through the next */ for (let i = 0; i < KINDS.raid.n; i++) { const g = W.gates[((i >> 1) + from0) % 4], h = hyp(g.x, g.z), dx = g.x / h, dz = g.z / h, e = i % 2 ? 1 : -1, d = 10 + R.random() * 5, goal = near(dx * d + dz * e * 3.6, dz * d + dx * e * 3.6), from = { x: g.x - dx * 3.5, z: g.z - dz * 3.5 }; list.push({ i, x: from.x, z: from.z, yaw: Math.atan2(-dx, -dz), s: 0, at: 2 + (i >> 1) * 10.5 + (i % 2) * 2.5, goal, from }); } return { x: 0, z: 0, list, got: 0 }; },
    cart(R, p) { return away(p); },
    escort(R, p) {
      const q = away(p, 105); if (!q) return null; const h = { ...q, v: 0 }, n = KINDS.escort.n; for (let i = 0; i < n; i++) h.list.push({ i: i + 1, x: q.x, z: q.z, yaw: 0, s: 0, at: q.long * (.14 + (i >> 1) * .22), side: i % 2 ? 1 : -1 }); return h;
    },
    dig(R, p) { const a = spot(R.random, p, 9, 16), b = a && spot(R.random, a, 19, 28), c = b && spot(R.random, b, 19, 28); return c && far(a, c) > 12 ? { x: a.x, z: a.z, list: [a, b, c].map((q, i) => ({ i, x: q.x, z: q.z, yaw: 0, s: i ? 0 : 1, hit: 0 })) } : null; },
    trader(R) { const g = W.gates[Math.floor(R.random() * 4)], h = hyp(g.x, g.z), dx = g.x / h, dz = g.z / h, e = R.random() < .5 ? 1 : -1; for (let d = 13; d < 34; d += 2) for (const w of [7, 9, 11]) for (const s of [e, -e]) { const q = { x: f2(g.x + dx * d + dz * s * w), z: f2(g.z + dz * d + dx * s * w) }; if (free(q.x, q.z, 2.6) && quiet(q.x, q.z, 4) && !W.yard?.near?.(q.x, q.z, 4) && W.roadDistance(q.x, q.z) > 3.4) { const y = Math.atan2(-dz * s, -dx * s); return { x: q.x, z: q.z, list: [{ i: 0, x: q.x, z: q.z, yaw: y, s: 0 }] }; } } return null; },
    storm(R, p) { const at = spot(R.random, p, 7, 15, 2.2); if (!at) return null; const list = []; for (let i = 0; i < KINDS.storm.n; i++) { const q = spot(R.random, at, 9, 25, .8, false); if (!q) return null; list.push({ i, x: q.x, z: q.z, yaw: R.random() * TAU, s: 0, by: 0 }); } return { x: at.x, z: at.z, list }; },
    egg(R, p) { const a = spot(R.random, p, 8, 15, 2); if (!a) return null; for (let i = 0; i < 60; i++) { const b = spot(R.random, a, 30, 42, 2.6, false); if (b && clear(a, b, 2.4)) return { x: b.x, z: b.z, from: a, list: [{ i: 0, x: a.x, z: a.z, yaw: 0, s: 0, vx: 0, vz: 0, roll: 0 }] }; } return null; }
  };
  // ------------------------------------------------------------ what each one does. Gives 1 when it is won, -1 when it is lost.
  const walk = (q, a, v, dt, r = .5) => { const go = b => { const x = q.x + S(b) * v * dt, z = q.z + C(b) * v * dt; if (!free(x, z, r)) return false; q.x = x; q.z = z; q.yaw = b; return true; }; return go(a) || go(a + .8) || go(a - .8) || go(a + 1.6) || go(a - 1.6); };
  const STEP = {
    hens(R, h, dt, ps) { for (const q of h.list) { if (q.s) continue; let best = null, d = 99; for (const p of ps) { const g = far(p, q); if (g < d) { d = g; best = p; } } if (d < 1.55 && (best.air || 0) < 1.8) { q.s = 1; h.n++; h.by.add(best.id); R.say('hapgood', q.x, q.z, { k: 'hens', i: best.id, n: h.n }); continue; } const scared = d < 6.5; q.turn -= dt; if (scared) { if (q.turn < 0) { q.turn = .55; q.bend = (R.random() - .5) * 1.5; } q.to = Math.atan2(q.x - best.x, q.z - best.z) + q.bend; } else if (q.turn < 0) { q.turn = 1.5 + R.random() * 2.5; q.to = R.random() * TAU; q.stay = R.random() < .4; } if (hyp(q.x, q.z) > 33) q.to = Math.atan2(-q.x, -q.z) + (q.bend || 0) * .5; q.wind = cl(q.wind + dt * (scared ? -.20 : .12)); const v = scared ? 4.2 + 3.4 * q.wind : q.stay ? 0 : 1.1; if (v && !walk(q, q.to, v, dt, .4)) q.turn = 0; } return h.n >= h.of ? 1 : 0; },
    raid(R, h, dt) { const t = R.time - h.t0; for (const q of h.list) { if (q.s === 0) { if (t < q.at) continue; q.s = 1; } if (q.s === 1 || q.s === 3) { const to = q.s === 1 ? q.goal : q.from, d = far(q, to); q.long = (q.long || 0) + dt; if (d < .8 || q.long > 13) { q.long = 0; if (q.s === 1) { q.s = 2; q.wait = 1.8; R.say('hapgrab', q.x, q.z, {}); } else { q.s = 5; h.got++; R.say('hapgone', q.x, q.z, { n: h.got }); } } else walk(q, Math.atan2(to.x - q.x, to.z - q.z), q.s === 1 ? 5.4 : 4.7, dt, .35); } else if (q.s === 2) { if ((q.wait -= dt) < 0) { q.s = 3; q.long = 0; } } } return h.got > KINDS.raid.most ? -1 : h.list.every(q => q.s > 3) ? 1 : 0; },
    cart(R, h, dt, ps) { const q = h.list[0]; let pull = 0; for (const p of ps) { const dx = p.x - q.x, dz = p.z - q.z, d = hyp(dx, dz); if (d < 2.5 && (p.air || 0) < 1) { h.by.add(p.id); const front = (dx * S(q.yaw) + dz * C(q.yaw)) / (d || 1); pull += front > .1 ? 4.6 : 1.4; if (front > .1) { p.kx += S(q.yaw) * h.v * dt * 7; p.kz += C(q.yaw) * h.v * dt * 7; } } } h.v += ((h.d > h.long * .55 ? .5 : .35) - pull) * dt; h.v = Math.min(8.4, h.v); if (h.v < .5) return 1; h.d += h.v * dt; onWay(h, q, dt); q.v = h.v; return h.d >= h.long ? -1 : 0; },
    // It only rolls while somebody walks with it. Two at a time jump out of the grass, take a box and run back with it: slap it out of their hands.
    escort(R, h, dt, ps) {
      const q = h.list[0], by = ps.filter(p => far(p, q) < 11); for (const p of by) h.by.add(p.id); const robbed = h.list.some(t => t.i && t.s === 2), to = !by.length ? 0 : robbed ? .6 : by.length > 1 ? 3.5 : 3; h.v += (to - h.v) * Math.min(1, dt * 2.2); h.d = Math.min(h.long, h.d + h.v * dt); onWay(h, q, dt);
      for (const t of h.list) {
        if (!t.i || t.s > 3) continue;
        if (t.s === 0) {
          if (h.d < t.at) { t.x = q.x; t.z = q.z; continue; } let from = null; for (const e of [t.side, -t.side]) for (const d of [13, 10, 7]) if (!from) { const o = { x: q.x + C(q.yaw) * e * d + S(q.yaw) * 5, z: q.z - S(q.yaw) * e * d + C(q.yaw) * 5 }; if (free(o.x, o.z, .5) && clear(o, q, .3)) from = o; }
          t.from = from || { x: q.x - S(q.yaw) * 9, z: q.z - C(q.yaw) * 9 }; t.x = t.from.x; t.z = t.from.z; t.s = 1; t.long = 0; R.say('hapcome', t.x, t.z, {});
        } else if (t.s === 2) { if ((t.wait -= dt) < 0) { t.s = 3; t.long = 0; } }
        else { const goal = t.s === 1 ? q : t.from, d = far(t, goal); t.long += dt; if (d < (t.s === 1 ? 1.7 : .8) || t.long > 14) { t.long = 0; if (t.s === 1) { t.s = 2; t.wait = 1.9; R.say('hapgrab', t.x, t.z, {}); } else { t.s = 5; h.got++; R.say('hapgone', t.x, t.z, { n: h.got }); } } else walk(t, Math.atan2(goal.x - t.x, goal.z - t.z), t.s === 1 ? 5.2 : 4.4, dt, .35); }
      }
      return h.got > KINDS.escort.most ? -1 : h.d >= h.long && !h.list.some(t => t.i && t.s > 0 && t.s < 4) ? 1 : 0;
    },
    dig(R, h) { return h.list[2].s > 1 ? 1 : 0; },
    trader() { return 0; },
    storm(R, h, dt, ps) { for (const q of h.list) { if (q.s === 2) continue; if (q.by) { const p = R.players.get(q.by); if (!p?.joined || !R.alive(p) || R.time - (p.lastHit ?? -9) < .2) { q.by = 0; q.s = 0; q.x = f2(q.x); q.z = f2(q.z); q.rest = R.time + 1; continue; } q.x = p.x; q.z = p.z; q.yaw = p.r; if (far(q, h) < 3.2) { q.s = 2; q.by = 0; h.n++; h.by.add(p.id); const a = h.n * 2.4; q.x = f2(h.x + S(a) * (h.n > 1 ? 1 : 0)); q.z = f2(h.z + C(a) * (h.n > 1 ? 1 : 0)); q.yaw = a; R.say('hapgood', q.x, q.z, { k: 'storm', i: p.id, n: h.n }); } } else if (!(q.rest > R.time)) { const p = ps.find(p => far(p, q) < 1.6 && (p.air || 0) < 1.4 && !h.list.some(o => o.by === p.id)); if (p) { q.by = p.id; q.s = 1; R.say('hapup', q.x, q.z, { i: p.id }); } } } return h.n >= h.of ? 1 : 0; },
    egg(R, h, dt, ps) { const q = h.list[0], RAD = 1.25; let hands = 0; for (const p of ps) { const dx = q.x - p.x, dz = q.z - p.z, d = hyp(dx, dz) || .01, gap = RAD + .85 - d; if (gap <= 0 || (p.air || 0) > 1.6) continue; hands++; h.by.add(p.id); const k = Math.min(.5, gap) * 26 * dt * 4; q.vx += dx / d * k; q.vz += dz / d * k; if (gap > .25) { p.x -= dx / d * (gap - .25) * .5; p.z -= dz / d * (gap - .25) * .5; } } const v = hyp(q.vx, q.vz), top = 3.6 + Math.min(3, hands) * .9; if (v > top && v < 9 && hands) { q.vx *= top / v; q.vz *= top / v; } const slow = Math.exp(-dt * 1.15); q.vx *= slow; q.vz *= slow; const nx = q.x + q.vx * dt, nz = q.z + q.vz * dt; if (free(nx, nz, RAD * .8)) { q.x = nx; q.z = nz; } else { /* it rolls around what stands in its way, when it is not too fast */ const s = hyp(q.vx, q.vz), a = Math.atan2(q.vx, q.vz); if (s > 4) { R.say('hapbump', q.x, q.z, {}); q.vx *= -.4; q.vz *= -.4; } else { const b = [.7, -.7, 1.2, -1.2, 1.7, -1.7].find(b => free(q.x + S(a + b) * .35, q.z + C(a + b) * .35, RAD * .8)); if (b === undefined) { q.vx *= -.3; q.vz *= -.3; } else { q.vx = S(a + b) * s * .92; q.vz = C(a + b) * s * .92; if (free(q.x + q.vx * dt, q.z + q.vz * dt, RAD * .8)) { q.x += q.vx * dt; q.z += q.vz * dt; } } } } if (hyp(q.vx, q.vz) > .15) q.yaw = Math.atan2(q.vx, q.vz); q.roll += hyp(q.vx, q.vz) * dt / RAD; if (far(q, h.from) > 95) { q.x = h.from.x; q.z = h.from.z; q.vx = q.vz = 0; } /* The nest catches it. */ const g = far(q, h); if (g < 3.4) { q.vx += (h.x - q.x) * dt * 6; q.vz += (h.z - q.z) * dt * 6; } return g < .9 ? 1 : 0; }
  };
  // A slap of somebody: at, where the hand lands.
  const SLAP = {
    raid(R, h, p, at) { let n = 0; for (const q of h.list) if ((h.k !== 'escort' || q.i) && q.s > 0 && q.s < 4 && far(q, at) < 2.2) { const had = q.s === 3; q.s = 4; q.yaw = p.attackAim; h.n++; h.by.add(p.id); n++; R.say('hapout', q.x, q.z, { i: p.id, a: f2(p.attackAim), n: h.n, g: had ? 1 : 0 }); } return n; },
    escort(R, h, p, at) { return SLAP.raid(R, h, p, at); },
    cart(R, h, p, at) { const q = h.list[0]; if (far(q, at) > 2.8) return 0; h.v -= 1.9; h.by.add(p.id); R.say('haphit', q.x, q.z, { k: 'cart' }); return 1; },
    dig(R, h, p, at) { const q = h.list.find(q => q.s === 1); if (!q || far(q, at) > 2.4) return 0; q.hit++; h.by.add(p.id); if (q.hit < 3) { R.say('haphit', q.x, q.z, { k: 'dig' }); return 1; } q.s = 2; h.n++; if (h.list[q.i + 1]) h.list[q.i + 1].s = 1; R.say('hapdug', q.x, q.z, { n: q.i }); return 1; },
    egg(R, h, p, at) { const q = h.list[0]; if (far(q, at) > 2.5) return 0; q.vx += S(p.attackAim) * 5.2; q.vz += C(p.attackAim) * 5.2; h.by.add(p.id); R.say('haphit', q.x, q.z, { k: 'egg' }); return 1; }
  };

  // ------------------------------------------------------------ the manager
  function extend(Realm, { tiers }) {
    return class extends Realm {
      constructor(players, random) { super(players, random); this.hap = null; this.hapAt = WAIT.first; this.hapWas = ['', '']; }
      hapPeople() { return [...this.players.values()].filter(p => p.joined && this.alive(p) && !p.boat && !p.jet); }
      hapMay(p) { return !W.isles.some(q => far(q, p) < q.r) && Math.abs(p.x) < W.x && Math.abs(p.z) < W.z && !this.monsters.some(m => m.rank === 'boss' && m.hp > 0 && m.state === 'chase' && far(m, p) < 60); }
      hapBegin(k, p) {
        const o = START[k]?.(this, p); if (!o) return false; const d = KINDS[k]; this.hap = { k, id: ++this.uid, t0: this.time, until: this.time + d.time, n: 0, of: d.n, by: new Set(), ...o };
        for (const q of this.players.values()) if (q.joined && far(q, o) < (d.where === 'wild' ? 90 : 190)) this.tell(q, { t: 'hap', s: 'new', k, x: f2(o.x), z: f2(o.z) }); return true;
      }
      hapEnd(won) {
        const h = this.hap, d = KINDS[h.k]; this.hap = null; this.hapAt = this.time + WAIT.least + this.random() * (WAIT.most - WAIT.least); const c = h.list[0] && h.k !== 'hens' && h.k !== 'raid' ? h.list.at(h.k === 'dig' ? -1 : 0) : h;
        for (const p of this.players.values()) { if (!p.joined || !this.alive(p)) continue; const near = far(p, c) < 40 || h.by.has(p.id) && far(p, c) < 90, helped = h.by.has(p.id); if (!near) continue; if (won && helped) { const t = tiers[Math.max(0, Math.min(tiers.length - 1, d.where === 'wild' ? W.zoneAt(p.x, p.z)?.tier ?? 0 : Math.floor((p.hero.level || 1) / 12)))] || tiers[1]; this.drop(p, h.k === 'raid' || h.k === 'hens' ? p.x + 1.5 : c.x, h.k === 'raid' || h.k === 'hens' ? p.z + 1.5 : c.z, Math.round(t.coins[1] * d.coins), 'boss'); } this.tell(p, { t: 'hap', s: won ? 'won' : 'lost', k: h.k, x: f2(c.x), z: f2(c.z), eggs: won && helped ? d.eggs : 0 }); }
      }
      hapTick(dt) {
        const h = this.hap, ps = this.hapPeople(); if (h) { const got = STEP[h.k](this, h, dt, ps); if (got) this.hapEnd(got > 0); else if (this.time > h.until) this.hapEnd(false); else if (KINDS[h.k].where === 'wild' && !ps.some(p => far(p, h.list[0]) < 130)) { this.hap = null; this.hapAt = this.time + 60; } return; }
        if (this.time < this.hapAt || !ps.length) return; this.hapAt = this.time + 9; const p = ps[Math.floor(this.random() * ps.length)]; if (!this.hapMay(p) || this.swarm || this.call || this.runs?.size || this.time - (p.lastHit ?? -99) < 6) return;
        const town = W.home ? W.home(p.x, p.z) : W.inTown(p.x, p.z), wild = !town && !!W.wildAt(p.x, p.z, .97), list = ids.filter(k => !this.hapWas.includes(k) && (KINDS[k].where === 'gate' ? Math.max(Math.abs(p.x), Math.abs(p.z)) < 150 : KINDS[k].where === 'town' ? town : wild)); if (!list.length) return;
        const k = list[Math.floor(this.random() * list.length)]; if (this.hapBegin(k, p)) this.hapWas = [this.hapWas[1], k]; else this.hapAt = this.time + 3;
      }
      tick(dt, now) { super.tick(dt, now); this.hapTick(dt); }
      resolve(p) { const due = p.attack && p.attack !== 'spit' && !p.struck && p.duration - p.attackTime + 1e-6 >= p.contactTime; super.resolve(p); const h = this.hap; if (due && h && SLAP[h.k] && this.alive(p)) SLAP[h.k](this, h, p, { x: p.x + S(p.attackAim) * 1.5, z: p.z + C(p.attackAim) * 1.5 }); }
      view(p) { const v = super.view(p), h = this.hap; if (h) { const c = KINDS[h.k].where === 'wild' ? h.list[0] : h, d = far(c, p); if (d < 220) v.hw = [ids.indexOf(h.k), h.id, Math.ceil(h.until - this.time), h.n, h.of, f2(h.x), f2(h.z), d < 90 ? h.list.map(q => [q.i, f2(q.x), f2(q.z), f2(q.yaw || 0), q.s, h.k === 'egg' ? f2(q.roll) : h.k === 'dig' ? q.hit : h.k === 'storm' ? q.by : h.k === 'cart' || h.k === 'escort' && !q.i ? f2(h.v) : 0]) : [], h.got || 0]; } return v; }
    };
  }
  // ------------------------------------------------------------ what Pip can wear. Bought from the merchant with eggs; two are hidden somewhere and never sold.
  const HATS = { straw: { name: 'Straw hat', eggs: 4 }, bow: { name: 'Red bow', eggs: 4 }, wreath: { name: 'Flower wreath', eggs: 5 }, goggles: { name: 'Flying goggles', eggs: 9 }, top: { name: 'Top hat', eggs: 10 }, wizard: { name: 'Star hat', eggs: 15 }, crown: { name: 'Small crown', eggs: 30 }, acorn: { name: 'Acorn cap', found: true }, pirate: { name: 'Captain hat', found: true }, cap: { name: 'Egg Ball cap', found: true } }, hatIds = Object.keys(HATS), sold = hatIds.filter(k => HATS[k].eggs);
  // Three of them each time he comes, the same for everybody who stands there.
  const offer = id => { const l = [...sold], out = []; let s = (id * 48271 + 11) % 2147483647; while (out.length < 3) { s = s * 48271 % 2147483647; out.push(l.splice(s % l.length, 1)[0]); } return out; };
  const cleanHats = raw => ({ hats: hatIds.filter(k => Array.isArray(raw?.hats) && raw.hats.includes(k)), hat: Array.isArray(raw?.hats) && raw.hats.includes(raw.hat) && HATS[raw.hat] ? raw.hat : '' });
  return Object.freeze({ KINDS, ids, WAIT, START, HATS, hatIds, sold, offer, cleanHats, extend });
})();
if (typeof module === 'object') module.exports = globalThis.SlimoHappen;
