'use strict';
// What the people of Slimo City do all day. Everyone has a house, a favourite job and a way to get there: they shop and
// carry it home, dig in the gardens, sweep their doorstep, visit friends, sit down, stop for a chat, and sleep at night.
// Rules only: slimo-city.js moves and draws them. Loads after slimo-world.js and before slimo-city.js. townlife.test.mjs tests it.
globalThis.SlimoTownLife = (() => {
  const W = globalThis.SlimoWorld, H = W.town.half, N = H * 2 + 1, far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), cell = v => Math.max(0, Math.min(N - 1, Math.round(v + H))), RING = 11.5;
  const spot = (x, z, r = .7) => { const p = W.nearestWalkable(x, z, r); return { x: p.x, z: p.z }; };

  // ------------------------------------------------------------ where there is something to do. Every place has room for a few, so nobody crowds.
  const places = []; function place(kind, x, z, face, slots, more = {}) { const list = slots.map(([a, b]) => spot(x + a, z + b)).filter((q, i, all) => far(q, { x, z }) < 5 && Math.hypot(q.x, q.z) > RING - 1 && all.findIndex(o => far(o, q) < .8) === i); if (!list.length) return null; const p = { id: places.length, kind, x: list[0].x, z: list[0].z, face, slots: list.map(q => ({ ...q, who: null })), market: Math.hypot(x, z) < 27, ...more }; places.push(p); return p; }
  for (const h of W.houses) { const f = h.yaw, sx = Math.cos(f), sz = -Math.sin(f), ox = Math.sin(f), oz = Math.cos(f), b = h.world(h.doorX, h.d / 2); place('home', h.door.x, h.door.z, { x: b.x, z: b.z }, [[0, 0], [sx * 1.3, sz * 1.3], [-sx * 1.3, -sz * 1.3]], { house: h.n, step: { x: b.x + ox * .25, z: b.z + oz * .25 } }); place('sweep', h.door.x + sx * 1.8, h.door.z + sz * 1.8, null, [[0, 0]], { house: h.n }); }
  for (const b of W.buildings) if (b.door) { const dx = b.door.x - b.x, dz = b.door.z - b.z, d = Math.hypot(dx, dz) || 1, fx = dx / d, fz = dz / d; place('shop', b.door.x, b.door.z, { x: b.x, z: b.z }, [[0, 0], [fz * 1.9 + fx * .6, -fx * 1.9 + fz * .6], [-fz * 1.9 + fx * .6, fx * 1.9 + fz * .6]], { shop: b.id }); }
  // The shops on the ground floors: two or three at the counter and one who waits behind them.
  for (const s of W.shops || []) { const at = (a, b) => { const p = s.world(a, b); return [p.x - s.go.x, p.z - s.go.z]; }, e = s.w / 2 - .7; place('shop', s.go.x, s.go.z, s, [at(-e * .75, 1.75), at(e * .75, 1.75), at(0, 1.9), at(.4, 3.5)], { shop: s.type, counter: s }); }
  for (const s of W.stands || []) place('shop', s.x + Math.sin(s.yaw || 0) * 2.4, s.z + Math.cos(s.yaw || 0) * 2.4, { x: s.x, z: s.z }, [[0, 0], [1.5, .4]], { shop: s.id });
  for (const q of W.blocks) for (const g of q.gardens) place('garden', g.x, g.z, null, [[-g.w * .28, -g.d * .22], [g.w * .28, g.d * .2], [0, g.d * .05]]);
  for (const p of W.props) if (p.kind === 'bench') place('bench', p.x + Math.sin(p.yaw) * 1.3, p.z + Math.cos(p.yaw) * 1.3, { x: p.x + Math.sin(p.yaw) * 6, z: p.z + Math.cos(p.yaw) * 6 }, [[0, 0]], { seat: p });
  for (const g of W.gates) { const d = Math.hypot(g.x, g.z), x = g.x * (1 - 7 / d), z = g.z * (1 - 7 / d); place('look', x, z, { x: g.x, z: g.z }, [[-2, 0], [2, 0], [0, 2]]); }
  for (const [x, z] of [[-48, 48], [48, 48], [-48, -48], [48, -48], [-29, 0], [29, 0], [0, 48], [0, -48], [-66, 0], [66, 0]]) place('look', x, z, null, [[-1.6, -1], [1.6, 1], [0, 2]]);
  const homes = places.filter(p => p.kind === 'home'), sweeps = places.filter(p => p.kind === 'sweep'), homeOf = i => homes[(i * 7 + (i >> 4)) % homes.length];

  // ------------------------------------------------------------ the way there. Each place has a map of how far every square of the city is; walking means going downhill on it.
  let cost = null; const maps = new Map();
  function ground() { if (cost) return cost; cost = new Uint8Array(N * N); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = i - H, z = j - H, d = Math.hypot(x, z); cost[j * N + i] = !W.isPositionWalkable(x, z, .5) ? 0 : d < RING ? 9 : W.isPositionWalkable(x, z, 1.3) ? 2 : 4; }
    const list = [cell(18) * N + cell(0)], reach = new Uint8Array(N * N); reach[list[0]] = 1; while (list.length) { const k = list.pop(); for (const q of [k - 1, k + 1, k - N, k + N]) if (cost[q] && !reach[q]) { reach[q] = 1; list.push(q); } } for (let k = 0; k < cost.length; k++) if (!reach[k]) cost[k] = 0; return cost; } // Closed-in corners do not count. // Round the fight ring, not through it, and not along the walls.
  function mapTo(p) {
    let m = maps.get(p.id); if (m) return m; const c = ground(); m = new Uint16Array(N * N).fill(65535); const buckets = [], put = (d, k) => (buckets[d] ||= []).push(k); let near, from = cell(p.z) * N + cell(p.x);
    if (!c[from]) { let best = 1e9; for (let j = -6; j <= 6; j++) for (let i = -6; i <= 6; i++) { const k = from + j * N + i, d = i * i + j * j; if (c[k] && d < best) { best = d; near = k; } } if (near !== undefined) from = near; }
    m[from] = 0; put(0, from); for (let d = 0; d < buckets.length; d++) for (const k of buckets[d] || []) { if (m[k] !== d) continue; const x = k % N, y = (k - x) / N; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { if (!i && !j) continue; const a = x + i, b = y + j; if (a < 0 || b < 0 || a >= N || b >= N) continue; const q = b * N + a, w = c[q]; if (!w || i && j && (!c[y * N + a] || !c[b * N + x])) continue; const next = d + w * (i && j ? 7 : 5); if (next < m[q]) { m[q] = next; put(next, q); } } }
    maps.set(p.id, m); return m;
  }
  // The next point to walk to: a few squares downhill, so the way is round and not in steps.
  function ahead(m, x, z, steps = 3) { let i = cell(x), j = cell(z), here = m[j * N + i]; for (let n = 0; n < steps; n++) { let bi = i, bj = j, best = here; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const p = i + a, q = j + b; if (p < 0 || q < 0 || p >= N || q >= N) continue; if (m[q * N + p] < best && !(a && b && (m[j * N + p] === 65535 || m[q * N + i] === 65535))) { best = m[q * N + p]; bi = p; bj = q; } } if (bi === i && bj === j) break; i = bi; j = bj; here = best; } return { x: i - H, z: j - H, left: here }; }

  // ------------------------------------------------------------ what next?
  const JOBS = ['garden', 'shop', 'sweep', 'visit', 'look'], WARES = { bakery: 'bun', forge: 'box', tailor: 'bag', alchemist: 'jar', arena: '', cheese: 'box', books: 'box', toys: 'box', clocks: 'box', music: 'box', hats: 'box', shoes: 'box', candles: 'jar', pots: 'jar', tea: 'jar', honey: 'jar', lamps: 'jar', pies: 'bun' };
  const LAST = { home: [14, 34], visit: [10, 22], shop: [9, 17], counter: [24, 52], garden: [28, 60], sweep: [18, 36], bench: [25, 55], look: [8, 18] };
  // env: night and rain are true or false, roll gives a number from 0 to 1.
  function choose(s, env) {
    const roll = env.roll; if (s.carry && !(s.goal?.counter && !env.night && roll() < .45)) return { kind: 'home', place: s.home }; if (s.carry) { const next = places.filter(p => p.counter && p !== s.goal && p.slots.some(q => !q.who) && far(p, { x: s.px, z: s.pz }) < 45); if (next.length) return { kind: 'shop', place: next[Math.floor(roll() * next.length)] }; return { kind: 'home', place: s.home }; } // One more shop on the way?
    const w = env.night ? s.i % 6 ? { home: 30, look: 1, bench: .6 } : { home: 2, look: 9, bench: 3, visit: 2 } : env.rain ? { home: 7, visit: 3, shop: 3.5, look: .5 } : { home: 1.4, visit: 1.1, shop: s.i % 5 < 3 ? 11 : 4, garden: 1.8, sweep: 1.1, bench: 1.6, look: 1.4 }; if (!env.night && !env.rain) w[JOBS[s.i % 5]] = (w[JOBS[s.i % 5]] || 0) + 3; if (s.did) w[s.did] = (w[s.did] || 0) * .25;
    for (let tries = 0; tries < 9; tries++) { let t = roll() * Object.values(w).reduce((a, b) => a + b, 0), kind = 'home'; for (const [k, v] of Object.entries(w)) { t -= v; if (t <= 0) { kind = k; break; } }
      if (kind === 'home') return { kind, place: s.home }; const list = kind === 'visit' ? homes.filter(h => h !== s.home) : kind === 'sweep' ? sweeps.filter(p => p.house === s.home.house) : places.filter(p => p.kind === kind && p !== s.last), at = { x: s.px, z: s.pz }, p = (kind === 'shop' ? [0, 0, 0, 0, 0, 0, 0, 0, 0] : [0, 0, 0, 0, 0]).map(() => list[Math.floor(roll() * list.length)]).filter(Boolean).sort((a, b) => far(a, at) - far(b, at))[0]; if (!p || p.slots.every(q => q.who) || p.market && s.busy?.() > 9) continue; return { kind, place: p }; }
    return { kind: 'home', place: s.home };
  }
  function free(s) { if (s.slot?.who === s) s.slot.who = null; s.slot = null; }
  function start(s, env) { free(s); const c = choose(s, env); s.did = s.doing; s.doing = c.kind; s.last = s.goal; s.goal = c.place; s.slot = c.place.slots.find(q => !q.who) || c.place.slots[0]; if (!s.slot.who && c.kind !== 'home' && c.kind !== 'visit') s.slot.who = s; s.state = 'walk'; s.stuck = 0; }
  // Gives someone a house and a place to begin: spread over the whole city, some at home, some already at work.
  function settle(s, roll) { s.home = homeOf(s.i); s.carry = ''; s.state = 'wait'; s.t = roll() * 3; s.inside = 0; s.show = 1; const all = places.filter(p => !p.market && p.kind !== 'sweep'), p = all[(s.i * 11 + 3) % all.length], q = p.slots[0]; s.px = q.x; s.pz = q.z; s.face = p.face; s.doing = 'look'; s.goal = p; return s; }

  // One step. Returns how fast it goes. s.px, s.pz: where it is. s.want: where it looks. s.show: 0 while indoors.
  function step(s, dt, env, hold) {
    s.want ??= 0; if (hold) return 0; const go = (to, speed) => { const dx = to.x - s.px, dz = to.z - s.pz, d = Math.hypot(dx, dz); if (d < .04) return 0; const l = Math.min(d, speed * dt); s.px += dx / d * l; s.pz += dz / d * l; s.want = Math.atan2(dx, dz); return speed; };
    if (s.state === 'walk') {
      const end = s.doing === 'home' || s.doing === 'visit' ? s.goal : s.slot, gap = far({ x: s.px, z: s.pz }, end), pace = s.speed * 1.5 * (env.rain ? 1.4 : 1) * (s.carry ? .9 : 1); if (gap < .18) { arrive(s, env); return 0; } if (gap < 1.3) { s.stuck += dt; if (s.stuck > 5) arrive(s, env); return go(end, pace); }
      const m = mapTo(s.goal), a = ahead(m, s.px, s.pz); if (a.left === 65535 || (s.stuck += dt) > 150) { const q = spot(s.px, s.pz, .6); s.px = q.x; s.pz = q.z; start(s, env); return 0; } // Pushed somewhere odd: think again.
      const was = { x: s.px, z: s.pz }, lane = Math.max(-.5, Math.min(.5, s.side)), t = Math.atan2(a.x - s.px, a.z - s.pz); let to = { x: a.x + Math.cos(t) * lane, z: a.z - Math.sin(t) * lane }; if (!W.isPositionWalkable(to.x, to.z, .5)) to = a; const v = go(to, pace); if (!W.isPositionWalkable(s.px, s.pz, .35)) { s.px = was.x; s.pz = was.z; go(a, pace); } return v;
    }
    if (s.state === 'enter') { s.show = Math.max(0, s.show - dt * 1.7); go(s.goal.step, 1.6); if (!s.show) { s.state = 'inside'; const [a, b] = LAST[s.doing]; s.t = (a + env.roll() * (b - a)) * (env.night && s.i % 6 ? 4 : 1); s.carry = ''; } return 1; }
    if (s.state === 'inside') { s.t -= dt; if (env.night && s.t < 1 && s.doing === 'home' && s.i % 6 && env.roll() < .8) s.t = 20; if (s.t <= 0) { s.state = 'leave'; s.px = s.goal.step.x; s.pz = s.goal.step.z; s.opened = true; } return 0; }
    if (s.state === 'leave') { s.show = Math.min(1, s.show + dt * 1.7); go(s.goal, 1.6); if (s.show >= 1 && far({ x: s.px, z: s.pz }, s.goal) < .2) start(s, env); return 1; }
    s.t -= dt; if (s.face) s.want = Math.atan2(s.face.x - s.px, s.face.z - s.pz); if (s.t <= 0) { if (s.doing === 'shop' && s.state === 'busy') { s.carry = WARES[s.goal.shop] ?? 'bag'; if (s.goal.counter) { s.goal.sold = (s.goal.sold || 0) + 1; s.goal.last = s; } } start(s, env); } return 0;
  }
  function arrive(s, env) { s.stuck = 0; if (s.doing === 'home' || s.doing === 'visit') { s.state = 'enter'; s.opened = true; return; } const [a, b] = LAST[s.goal.counter ? 'counter' : s.doing]; s.state = 'busy'; s.t = a + env.roll() * (b - a); s.face = s.goal.face; if (!s.face && s.doing === 'look') s.want = env.roll() * 6.28; }
  // Two who meet on the way stop and talk.
  function meet(list, env, dt) { for (let i = 0; i < list.length; i++) { const a = list[i]; if (a.talk) { a.talk.t -= dt; if (a.talk.t <= 0 || a.talk.with.talk?.with !== a) { a.talk = null; a.quiet = 25; } continue; } a.quiet = Math.max(0, (a.quiet || 0) - dt); if (a.quiet || a.state !== 'walk' || env.rain) continue; for (let j = i + 1; j < list.length; j++) { const b = list[j]; if (b.talk || b.quiet || b.state !== 'walk' || Math.abs(a.px - b.px) > 1.7 || Math.abs(a.pz - b.pz) > 1.7) continue; a.quiet = b.quiet = 8; if (env.roll() < .45) { const t = 5 + env.roll() * 6; a.talk = { with: b, t, first: true }; b.talk = { with: a, t, first: false }; } break; } } }
  return Object.freeze({ places, homes, homeOf, mapTo, ahead, choose, settle, step, meet, RING, get maps() { return maps.size; } });
})();
