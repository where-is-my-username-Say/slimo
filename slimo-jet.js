'use strict';
// The jet: whoever has beaten the last boss (slimo-maestro.js) owns one. It stands up from the ground, flies wherever you like, and comes down
// on any firm ground. Your own game flies it, so that it answers at once; the world only looks whether that can be, moves you with it and
// shows it to the others. Up there nothing bites you, and you bite nobody. Pure rules, the browser and the Worker both run this file.
// Loads after slimo-seafoes.js, before slimo-realm.js. What it looks like and how it is steered: slimo-jet-ui.js.
globalThis.SlimoJet = (() => {
  const W = globalThis.SlimoWorld, S = Math.sin, C = Math.cos, KMH = 7.2, FAST = 1930 / KMH, CRUISE = 72, TOP = 14600, AIR = 8500 / KMH, EDGE = (globalThis.SlimoIsles?.EDGE || 2700) - 20, clamp = (v, a, b) => v < a ? a : v > b ? b : v, ROAD = { from: -2380, end: -8900, wide: 900 } /* the road to the Farlands, slimo-farroad.js: a strip of sea in the west that belongs to the map only for whoever flies */, wrap = a => Math.atan2(S(a), C(a)), mix = (a, b, f) => a + (b - a) * f, near = (r, dt) => 1 - Math.exp(-r * dt);
  const owns = h => !!(h?.jet || h?.bosses?.maestro > 0 || Array.isArray(h?.seen) && h.seen.includes('jetgift'));
  // The game's metre is a seventh of a real one, so 1930 km/h (Mach 1.6, the top speed of such an aircraft) is FAST, and TOP is 105 kilometres: space. The air gets thinner with height
  // (AIR), the wings hold less and the nose no longer says where it goes, but nothing brakes either, so up there it gets faster than Mach 1.6.
  // Hold slow and it comes to a stop: it stands on its fire until you push the engine again (j.hover); stick.rise lifts it there or lets it sink.
  // One step of flying. j: { x, y, z, a (where to), p (nose up), r (leans), v, phase: up, fly, down, t }. stick: x to the right, y up, fast.
  // ground(x, z): how high the land or the sea lies there. Tells 'down' when the wheels touch.
  function step(j, stick, dt, ground) {
    dt = clamp(dt, 0, .05); j.t = (j.t || 0) + dt; const g = ground(j.x, j.z), dens = Math.exp(-Math.max(0, j.y) / AIR), free = clamp((j.y - 2000) / 7000, 0, 1), most1 = FAST * (1 + free * .95);
    if (j.phase === 'up') { j.lift = (j.lift || 0) + (clamp(j.t * 6, 0, 9) - (j.lift || 0)) * near(3, dt); j.y += j.lift * dt; j.r += (0 - j.r) * near(3, dt); j.p += (.06 - j.p) * near(3, dt); if (j.y > g + 16) { j.phase = 'fly'; j.t = 0; } return ''; }
    if (j.phase === 'down') { j.v += (0 - j.v) * near(1.8, dt); j.x += S(j.a) * j.v * dt; j.z += C(j.a) * j.v * dt; j.r += (0 - j.r) * near(3.5, dt); j.p += (.03 - j.p) * near(3, dt); const h = j.y - g; j.y -= clamp(h * .75, 2.2, 26) * dt * (j.v > 14 ? .25 : 1); if (j.y <= g) { j.y = g; j.v = 0; j.p = 0; return 'down'; } return ''; }
    // It has weight. You say where the nose should go (stick.aim: a, p; or x and y from where it looks now), and it gets there like a real
    // one: first it leans, then it pulls round, and everything it does begins and ends softly. A dive makes it faster, a climb slower.
    if (stick.fast) j.hover = false; else if (stick.slow && j.v < 9) j.hover = true; const road = !stick.shut && j.x < ROAD.from && Math.abs(j.z) < ROAD.wide + 60, room = road ? Math.min(j.x - ROAD.end, (ROAD.wide - Math.abs(j.z)) * 3 + 200) - 160 : EDGE - 160 - Math.max(Math.abs(j.x), Math.abs(j.z)), out = j.x * S(j.a) + j.z * C(j.a) > 0, want = Math.min(j.hover ? 0 : (stick.fast ? most1 : stick.slow ? 0 : CRUISE * (1 + free * 1.6)) - (stick.slow ? 0 : S(j.p) * (stick.fast ? 34 : 18)), out ? 70 + Math.max(0, room) * .25 : most1); j.v += clamp((want - j.v) * (want > j.v ? .8 : .75), -75, (stick.fast ? 44 : 26) * (stick.engine || 1)) * dt; if (stick.slow || j.hover) j.v = Math.max(0, j.v - 2.5 * dt); j.v = clamp(j.v, 0, FAST * 1.95); const wing = clamp(j.v / 45, 0, 1);
    if (stick.top && j.y > stick.top - 60) stick = { ...stick, low: (stick.top - j.y) * .008 }; const quick = clamp((j.v - CRUISE) / (FAST - CRUISE), 0, 1), far0 = road ? j.x < ROAD.end + 60 || Math.abs(j.z) > ROAD.wide - 40 : Math.max(Math.abs(j.x), Math.abs(j.z)) > EDGE - 160 && !(!stick.shut && j.x < 0 && Math.abs(j.z) < ROAD.wide - 60), to = far0 ? road ? Math.atan2(j.x < ROAD.end + 60 ? 1 : -.4, -j.z * .01) : Math.atan2(-j.x, -j.z) : stick.aim ? stick.aim.a : j.a - stick.x * .95, over = Math.max(g, ground(j.x + S(j.a) * j.v * .9, j.z + C(j.a) * j.v * .9), ground(j.x + S(j.a) * j.v * .4, j.z + C(j.a) * j.v * .4), ground(j.x + S(j.a) * j.v * 1.4, j.z + C(j.a) * j.v * 1.4), ground(j.x + S(j.a) * j.v * 1.9, j.z + C(j.a) * j.v * 1.9)) + 13, up = Math.min(j.y > TOP - 1200 ? (TOP - j.y) * .0011 : stick.low ?? 9, Math.max(stick.aim ? stick.aim.p : stick.y * .75, clamp((over - j.y) * .055, -1.2, .8)));
    const ea = wrap(to - j.a), ep = clamp(up, mix(-.45, -1.15, wing), mix(.30, 1.15, wing)) - j.p, lean = clamp(-ea * 2.3, -1.32, 1.32) * mix(.16, 1, wing), ready = .3 + .7 * clamp(Math.abs(lean) < .05 ? 1 : j.r / lean, 0, 1), most = (1.30 - .42 * quick) * (1 + ((stick.engine || 1) - 1) * .45) * mix(.45, 1, Math.min(1, dens * 3)); j.wr = (j.wr || 0) + (clamp((lean - j.r) * 5, -3.6, 3.6) - (j.wr || 0)) * near(9, dt); j.r = clamp(j.r + j.wr * dt, -1.45, 1.45);
    j.wa = (j.wa || 0) + (clamp(ea * 2.1, -most, most) * ready - (j.wa || 0)) * near(7, dt); j.a = wrap(j.a + j.wa * dt); j.wp = (j.wp || 0) + (clamp(ep * 2.3, -1.05, 1.05) - (j.wp || 0)) * near(7, dt); j.p = clamp(j.p + j.wp * dt, -1.2, 1.2); j.pull = Math.hypot(j.wa * C(j.p), j.wp) * j.v / 9.8;
    // Where it goes is where the nose looks, as long as there is air to hold on to. Higher up it keeps going the old way for a while.
    if (dens > .3) { j.ga = j.a; j.gp = j.p; } else { const k = near(.5 + dens * 14, dt); j.ga = wrap((j.ga ?? j.a) + wrap(j.a - (j.ga ?? j.a)) * k); j.gp = (j.gp ?? j.p) + (j.p - (j.gp ?? j.p)) * k; }
    j.x += S(j.ga) * C(j.gp) * j.v * dt; j.z += C(j.ga) * C(j.gp) * j.v * dt; j.y += S(j.gp) * j.v * dt; j.up1 = (j.up1 || 0) + ((1 - wing) * clamp((stick.rise || 0) * 16, j.y - g > 14 ? -16 : -(j.y - g - 5), 16) - (j.up1 || 0)) * near(2, dt); j.y += j.up1 * dt + (1 - wing) * S(j.t * 1.3) * .12 * dt;
    // It does not fly into anything: a slope in front has already brought the nose up. This is only the last resort.
    { const low = ground(j.x, j.z), next = ground(j.x + S(j.a) * j.v * .5, j.z + C(j.a) * j.v * .5), least = Math.max(low, next) + 5; j.scrape = j.v > 40 && (j.y < low + 3.2 && S(j.p) * j.v < -9 || next > j.y + 3) ? j.v : 0; if (j.y < least) j.y += (least - j.y) * near(5, dt); if (j.y < low + 3) j.y = low + 3; } if (j.y > TOP) j.y = TOP;
    j.x = clamp(j.x, Math.abs(j.z) < ROAD.wide + 60 ? ROAD.end : -EDGE, EDGE); j.z = j.x < -EDGE ? clamp(j.z, -ROAD.wide - 50, ROAD.wide + 50) : clamp(j.z, -EDGE, EDGE); return '';
  }
  // May it come down here? On firm ground with a little room, not in town and not on water.
  const landing = (x, z) => { if (W.inTown(x, z, 4) || W.sea.atSea(x, z)) return null; const q = W.nearestWalkable(x, z, 1.6); return q && Math.hypot(q.x - x, q.z - z) < 9 && !W.sea.atSea(q.x, q.z) && !W.inTown(q.x, q.z, 2) ? q : null; };
  // What it carries. Heat seekers: four, a new one every RELOAD seconds. They run after what was locked and burst there. The cannon hits what stands
  // before the nose. A missile takes 50 million from everything it reaches, whoever that is: two of them end a concert.
  const ARMS = { missiles: 4, reload: 2.4, range: 300, cone: .62, speed: 400, r: 6, damage: 50000000, gun: { every: .11, range: 170, wide: 5, power: 24 } };
  // What can be made better, five times each, and what else it can carry. n: how often it was done.
  const MAX = 5, PARTS = {
    hull: { name: 'Body', text: 'How much it takes before it breaks', cost: 45000, of: n => Math.round(1000 * 1.3 ** n / 10) * 10 },
    engine: { name: 'Engine', text: 'How fast it gets fast, and how tight it turns', cost: 40000, of: n => 1 + n * .16 },
    racks: { name: 'Missile racks', text: 'How many missiles, and how soon a new one is there', cost: 50000, of: n => ({ n: 4 + n, reload: +(2.4 * .88 ** n).toFixed(2) }) },
    blast: { name: 'Warheads', text: 'What every explosion takes', cost: 70000, of: n => 1 + n * .3 },
    gun: { name: 'Gun', text: 'What the cannon takes', cost: 35000, of: n => 1 + n * .5 },
    flares: { name: 'Flares', text: 'How many are ready, and how soon a new one is there', cost: 30000, of: n => ({ n: 2 + Math.ceil(n / 2), reload: +(7 * .87 ** n).toFixed(2) }) } };
  const partIds = Object.keys(PARTS), GROW = [1, 2.6, 6, 13, 28], cost = (id, have) => have >= MAX ? 0 : Math.round(PARTS[id].cost * GROW[have] / 1000) * 1000;
  // heat: from the racks. The others are ready again after rest seconds.
  const WEAPONS = {
    heat: { name: 'Heat missile', text: 'Runs after what you have locked.', price: 0, damage: 1, r: 6 },
    swarm: { name: 'Swarm', text: 'Six small rockets at once, each looks for another target.', price: 380000, damage: .4, r: 4, n: 6, rest: 7 },
    rail: { name: 'Rail gun', text: 'One shot straight ahead, through everything that stands in the line.', price: 900000, damage: 1.7, range: 520, wide: 5, rest: 8 },
    bomb: { name: 'Big bomb', text: 'Falls slowly. In a very wide circle nothing stays.', price: 1700000, damage: 3, r: 22, rest: 14 } }, weaponIds = Object.keys(WEAPONS);
  function cleanKit(raw) { const k = { p: {}, w: ['heat'], at: 'heat' }; for (const id of partIds) { const n = Math.floor(clamp(+raw?.p?.[id] || 0, 0, MAX)); if (n) k.p[id] = n; } for (const id of weaponIds) if (id !== 'heat' && Array.isArray(raw?.w) && raw.w.includes(id)) k.w.push(id); if (k.w.includes(raw?.at)) k.at = raw.at; const road = Math.floor(clamp(+raw?.road || 0, 0, 9)); if (road) k.road = road; return k; }
  const kitOf = raw => { const k = cleanKit(raw), v = id => PARTS[id].of(k.p[id] || 0); return { hull: v('hull'), engine: v('engine'), ...v('racks'), damage: Math.round(ARMS.damage * v('blast')), gun: v('gun'), flares: v('flares'), w: k.w, at: k.at }; };
  const ahead = (j, m) => { const dx = m.x - j.x, dz = m.z - j.z, on = dx * S(j.a) + dz * C(j.a), off = Math.abs(dx * C(j.a) - dz * S(j.a)); return { on, off, d: Math.hypot(dx, dz), a: Math.atan2(off, on) }; };
  const extend = Base => class extends Base {
    // Hits from up there count as if you stood beside it, or nobody would get anything for it.
    jetHit(p, m, power, times, o = {}) { const { x, z } = p; p.x = m.x; p.z = m.z; this.jetGo = true; try { for (let i = 0; i < times && m.hp > 0; i++) this.strike(p, m, power, { x: m.x, z: m.z, push: 0, heavy: true, el: 'Fire', ...o }); } finally { this.jetGo = false; p.x = x; p.z = z; } m.jetAt = this.time; }
    jetBurst(p, m, power = p.jet?.kit?.damage || ARMS.damage) {
      power = Math.round(power); const n = Math.min(power, m.hp), { x, z } = p; m.hp -= n; m.flash = .15; m.jetAt = p.lastHit = this.time; m.hitBy.set(p.id, (m.hitBy.get(p.id) || 0) + n); if (m.rank !== 'boss') { m.stun = Math.max(m.stun, .6); m.vy = Math.max(m.vy || 0, 5); } this.say('mhit', m.x, m.z, { i: p.id, m: m.id, n: m.hp <= 0 ? n : power, crit: true, heavy: true, el: 'Fire', y: +(m.air + m.size * 1.5).toFixed(2) });
      if (m.hp <= 0) { p.x = m.x; p.z = m.z; try { this.slay(m, p); } finally { p.x = x; p.z = z; } } // For the prize it counts as if you stood there.
    }
    jetAims(p) { const j = p.jet; return this.monsters.filter(m => m.hp > 0 && m.state !== 'return' && !W.inTown(m.x, m.z)).map(m => ({ m, ...ahead(j, m) })).filter(q => q.on > 24 && q.d < ARMS.range && q.a < ARMS.cone); }
    jetFire(p, q) {
      const j = p.jet; if (!j || j.ph !== 'fly') return; const kit = j.kit ||= kitOf(p.hero.jk); if (q.k === 'g') { if (this.time < (j.gunAt || 0)) return; j.gunAt = this.time + ARMS.gun.every - .02; const at = this.jetAims(p).filter(o => o.d < ARMS.gun.range && o.off < ARMS.gun.wide + o.d * .05).sort((a, b) => a.d - b.d)[0]; this.say('jetgun', j.x, j.z, { i: p.id, ...(at ? { x2: +at.m.x.toFixed(1), z2: +at.m.z.toFixed(1) } : {}) }); if (at) this.after(.12, () => { if (at.m.hp > 0 && p.joined) this.jetHit(p, at.m, ARMS.gun.power * kit.gun, 1, { heavy: false, stun: .1 }); }); return; }
      if (q.k === 'f') { if (this.time < (j.flareAt || 0)) return; j.flareAt = this.time + .6; this.say('jetflare', j.x, j.z, { i: p.id }); return; }
      if (['swarm', 'rail', 'bomb'].includes(q.k)) return this.jetBig(p, q, kit); if (q.k !== 'm') return; j.shots = (j.shots || []).filter(t => t > this.time); if (j.shots.length >= kit.n || this.time < (j.misAt || 0)) return; const at = this.jetAims(p).find(o => o.m.id === q.m); if (!at) return; const m = at.m; j.misAt = this.time + .3; j.shots.push((j.shots.at(-1) || this.time) + kit.reload); const t = .45 + Math.hypot(at.d, j.y) / ARMS.speed; m.jetAt = this.time; this.say('jetmis', j.x, j.z, { i: p.id, m: m.id, x2: +m.x.toFixed(1), z2: +m.z.toFixed(1), t: +t.toFixed(2) });
      this.after(t, () => { if (!p.joined) return; this.say('jethit', m.x, m.z, { i: p.id, r: ARMS.r }); const all = this.monsters.filter(o => o.hp > 0 && Math.hypot(o.x - m.x, o.z - m.z) < ARMS.r + o.size * .8); for (const o of all) this.jetBurst(p, o); });
    }
    // Everything within r of a place, by one hit each.
    jetArea(p, x, z, r, power) { this.say('jethit', x, z, { i: p.id, r }); for (const o of this.monsters.filter(o => o.hp > 0 && Math.hypot(o.x - x, o.z - z) < r + o.size * .8)) this.jetBurst(p, o, power); }
    jetBig(p, q, kit) {
      const j = p.jet, w = WEAPONS[q.k]; if (!kit.w.includes(q.k)) return; const rest = j.rest ||= {}; if (this.time < (rest[q.k] || 0)) return; const all = this.jetAims(p).sort((a, b) => a.a * 60 + a.d * .2 - b.a * 60 - b.d * .2), power = kit.damage * w.damage, lock = all.find(o => o.m.id === q.m);
      if (q.k === 'swarm') { if (!all.length) return; rest.swarm = this.time + w.rest; for (let i = 0; i < w.n; i++) { const m = all[i % Math.min(all.length, w.n)].m; m.jetAt = this.time; this.after(i * .13, () => { if (!p.jet || !p.joined) return; const t = .5 + Math.hypot(p.jet.x - m.x, p.jet.z - m.z, p.jet.y) / ARMS.speed; this.say('jetmis', p.jet.x, p.jet.z, { i: p.id, m: m.id, k: 's', x2: +m.x.toFixed(1), z2: +m.z.toFixed(1), t: +t.toFixed(2) }); this.after(t, () => { if (p.joined) this.jetArea(p, m.x, m.z, w.r, power); }); }); } return; }
      rest[q.k] = this.time + w.rest; if (q.k === 'rail') { const hit = this.monsters.filter(m => m.hp > 0 && !W.inTown(m.x, m.z)).map(m => ({ m, ...ahead(j, m) })).filter(o => o.on > 0 && o.on < w.range && o.off < w.wide + o.m.size); const to = lock && lock.off < lock.d * .5 ? lock : hit[0], a = to ? Math.atan2(to.m.x - j.x, to.m.z - j.z) : j.a, line = { x: j.x, z: j.z, a }, list = this.monsters.filter(m => m.hp > 0 && !W.inTown(m.x, m.z)).filter(m => { const o = ahead(line, m); return o.on > 0 && o.on < w.range && o.off < w.wide + m.size; }); this.say('jetrail', j.x, j.z, { i: p.id, a: +a.toFixed(3), d: to ? +Math.hypot(to.m.x - j.x, to.m.z - j.z).toFixed(1) : 0 }); for (const m of list) this.jetBurst(p, m, power); return; }
      const x = lock ? lock.m.x : j.x + S(j.a) * (20 + j.v * 1.2), z = lock ? lock.m.z : j.z + C(j.a) * (20 + j.v * 1.2), t = 1.2 + Math.sqrt(Math.max(4, j.y) / 9); this.say('jetmis', j.x, j.z, { i: p.id, m: lock ? lock.m.id : 0, k: 'b', x2: +x.toFixed(1), z2: +z.toFixed(1), t: +t.toFixed(2) }); this.after(t, () => { if (p.joined) this.jetArea(p, x, z, w.r, power); });
    }
    prepare(p) { super.prepare(p); p.jet = null; return p; }
    setHero(p, raw) { super.setHero(p, raw); if (owns(raw)) { p.hero.jet = true; p.hero.jk = cleanKit(raw?.jk); if (p.jet) p.jet.kit = null; } }
    jetOff(p, at) { if (!p.jet) return; p.jet = null; p.air = p.vy = 0; p.inv = 1.2; if (at) { p.x = at.x; p.z = at.z; } this.say('jetdown', p.x, p.z, { i: p.id }); this.tell(p, { t: 'jet', on: false }); }
    receive(p, q) {
      if (q.t === 'jet') { if (q.on) { const no = why => { this.tell(p, { t: 'nope', why }); return true; };
          if (p.jet || !this.alive(p)) return true; if (!p.hero.jet) return no('Beat Beethoven first.'); if (this.time - (p.lastHit ?? -10) < 4) return no('Not while you are fighting.'); if (p.boat || p.aboard || p.hold || p.lent) return no('Go on land first.'); if (p.job || p.trial || p.leap || p.beam) return no('Finish this first.'); if (W.inTown(p.x, p.z, 4)) return no('Not in the city. Go outside the walls.'); if (W.castle.inside(p.x, p.z) || W.sea.atSea(p.x, p.z) || p.air > .3) return no('Not here.');
          p.jet = { x: p.x, z: p.z, y: 0, a: p.r || 0, p: 0, r: 0, v: 0, at: this.time, from: this.time }; Object.assign(p, { attack: '', attackTime: 0, vx: 0, vz: 0, kx: 0, kz: 0 }); this.say('jetup', p.x, p.z, { i: p.id }); this.tell(p, { t: 'jet', on: true, x: p.x, z: p.z, a: p.jet.a }); }
        else if (p.jet && q.broke) { const at = landing(p.jet.x, p.jet.z) || W.nearestWalkable(p.jet.x, p.jet.z, 1.2); this.say('jetbroke', p.jet.x, p.jet.z, { i: p.id, y: +p.jet.y.toFixed(1) }); this.jetOff(p, at && !W.sea.atSea(at.x, at.z) && Math.hypot(at.x - p.jet.x, at.z - p.jet.z) < 60 ? at : W.spawn); }
        else if (p.jet) { const at = landing(p.jet.x, p.jet.z); if (at) this.jetOff(p, at); else this.tell(p, { t: 'nope', why: 'You cannot land here.' }); } return true; }
      if (q.t === 'jetfire') { this.jetFire(p, q); return true; }
      if (q.t === 'jetat') { const j = p.jet; if (!j) return true; const n = ['x', 'y', 'z', 'a', 'p', 'r', 'v'].map(k => +q[k]); if (!n.every(Number.isFinite)) return true; const [x, y, z, a, pi, r, v] = n, gap = Math.max(0, this.time - j.at); if (Math.hypot(x - j.x, z - j.z) > (FAST * 1.95 + 12) * gap + 30) return true; Object.assign(j, { x: clamp(x, ROAD.end, EDGE), y: clamp(y, -5, TOP + 5), z: clamp(z, -EDGE, EDGE), a: wrap(a), p: clamp(pi, -1.3, 1.3), r: clamp(r, -1.6, 1.6), v: clamp(v, 0, FAST * 1.95), ph: ['up', 'fly', 'down'].includes(q.ph) ? q.ph : 'fly', f: q.f ? 1 : 0, at: this.time }); return true; }
      return super.receive(p, q);
    }
    // Up there you are out of all this.
    safe(p) { return !!p.jet || super.safe(p); }
    press(p, name) { return p.jet ? false : super.press(p, name); }
    castSkill(p, key, to) { return p.jet ? { ok: false } : super.castSkill(p, key, to); }
    wound(p, ...a) { return p.jet ? false : super.wound(p, ...a); }
    strike(p, ...a) { return p.jet && !this.jetGo ? 0 : super.strike(p, ...a); }
    mqHere(p, more) { return !p.jet && super.mqHere(p, more); }
    travel(p, to) { if (p.jet) return this.tell(p, { t: 'nope', why: 'Land first.' }); super.travel(p, to); }
    tickHero(p, dt) { if (!p.jet) return super.tickHero(p, dt); if (!this.alive(p)) p.jet = null; else if (this.time - p.jet.at > 25) this.jetOff(p, landing(p.jet.x, p.jet.z) || W.spawn); }
    tickChests(people) { super.tickChests(people.filter(p => !p.jet)); }
    // They do not look up. What was hit from up there does not fall asleep and heal at once, though nobody stands near it.
    tickMonsters(dt) { const up = [...this.players.values()].filter(p => p.jet && p.joined); if (!up.length) return super.tickMonsters(dt); for (const p of up) p.joined = false; const walk = [...this.players.values()].filter(p => p.joined), kept = this.monsters.filter(m => m.hp > 0 && this.time - (m.jetAt ?? -99) < 12 && !walk.some(p => Math.hypot(p.x - m.x, p.z - m.z) < 62)); if (kept.length) { const s = new Set(kept); this.monsters = this.monsters.filter(m => !s.has(m)); } try { super.tickMonsters(dt); } finally { for (const p of up) p.joined = true; if (kept.length) this.monsters.push(...kept); } }
    tick(dt, now) { super.tick(dt, now); for (const p of this.players.values()) if (p.jet) { p.x = clamp(p.jet.x, -EDGE, EDGE); p.z = clamp(p.jet.z, -EDGE, EDGE); p.air = 0; p.vy = p.vx = p.vz = p.kx = p.kz = 0; p.r = p.jet.a; p.inv = 1; p.stun = 0; } }
    view(p) { const v = super.view(p), all = []; for (const q of this.players.values()) if (q.jet && q.joined && Math.hypot(q.x - p.x, q.z - p.z) < 2600) { const j = q.jet, f = (n, k) => +n.toFixed(k); all.push([q.id, f(j.x, 1), f(j.y, 1), f(j.z, 1), f(j.a, 3), f(j.p, 2), f(j.r, 2), f(j.v, 0), j.ph || 'up', j.f || 0]); } if (all.length) v.jt = all; if (p.jet) { const f = n => +n.toFixed(1); v.jm = this.jetAims(p).sort((a, b) => a.a * 60 + a.d * .2 - b.a * 60 - b.d * .2).slice(0, 12).map(({ m }) => [m.id, f(m.x), f(m.z), f(m.size), Math.max(1, Math.round(m.hp / m.maxHp * 100))]); const s = (p.jet.shots || []).filter(t => t > this.time); v.ja = (p.jet.kit ||= kitOf(p.hero.jk)).n - s.length; const r = p.jet.rest; if (r) { const o = {}; for (const [k, t] of Object.entries(r)) if (t > this.time) o[k] = +(t - this.time).toFixed(1); v.jr = o; } } return v; }
  };
  return Object.freeze({ ARMS, PARTS, partIds, MAX, cost, WEAPONS, weaponIds, cleanKit, kitOf, ahead, owns, step, landing, extend, KMH, FAST, CRUISE, TOP, AIR, EDGE, ROAD });
})();
