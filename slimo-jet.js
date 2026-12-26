'use strict';
// The jet: whoever has beaten the last boss (slimo-maestro.js) owns one. It stands up from the ground, flies wherever you like, and comes down
// on any firm ground. Your own game flies it, so that it answers at once; the world only looks whether that can be, moves you with it and
// shows it to the others. Up there nothing bites you, and you bite nobody. Pure rules, the browser and the Worker both run this file.
// Loads after slimo-seafoes.js, before slimo-realm.js. What it looks like and how it is steered: slimo-jet-ui.js.
globalThis.SlimoJet = (() => {
  const W = globalThis.SlimoWorld, S = Math.sin, C = Math.cos, KMH = 7.2, FAST = 1930 / KMH, CRUISE = 72, TOP = 2100, EDGE = (globalThis.SlimoIsles?.EDGE || 2700) - 20, clamp = (v, a, b) => v < a ? a : v > b ? b : v, wrap = a => Math.atan2(S(a), C(a)), mix = (a, b, f) => a + (b - a) * f, near = (r, dt) => 1 - Math.exp(-r * dt);
  const owns = h => !!(h?.jet || h?.bosses?.maestro > 0 || Array.isArray(h?.seen) && h.seen.includes('jetgift'));
  // The game's metre is a seventh of a real one, so 1930 km/h (Mach 1.6, the top speed of such an aircraft) is FAST, and TOP is 15 kilometres.
  // Hold slow and it comes to a stop: it stands on its fire until you push the engine again (j.hover); stick.rise lifts it there or lets it sink.
  // One step of flying. j: { x, y, z, a (where to), p (nose up), r (leans), v, phase: up, fly, down, t }. stick: x to the right, y up, fast.
  // ground(x, z): how high the land or the sea lies there. Tells 'down' when the wheels touch.
  function step(j, stick, dt, ground) {
    dt = clamp(dt, 0, .05); j.t = (j.t || 0) + dt; const g = ground(j.x, j.z);
    if (j.phase === 'up') { j.lift = (j.lift || 0) + (clamp(j.t * 6, 0, 9) - (j.lift || 0)) * near(3, dt); j.y += j.lift * dt; j.r += (0 - j.r) * near(3, dt); j.p += (.06 - j.p) * near(3, dt); if (j.y > g + 16) { j.phase = 'fly'; j.t = 0; } return ''; }
    if (j.phase === 'down') { j.v += (0 - j.v) * near(1.8, dt); j.x += S(j.a) * j.v * dt; j.z += C(j.a) * j.v * dt; j.r += (0 - j.r) * near(3.5, dt); j.p += (.03 - j.p) * near(3, dt); const h = j.y - g; j.y -= clamp(h * .75, 2.2, 26) * dt * (j.v > 14 ? .25 : 1); if (j.y <= g) { j.y = g; j.v = 0; j.p = 0; return 'down'; } return ''; }
    // It has weight. You say where the nose should go (stick.aim: a, p; or x and y from where it looks now), and it gets there like a real
    // one: first it leans, then it pulls round, and everything it does begins and ends softly. A dive makes it faster, a climb slower.
    if (stick.fast) j.hover = false; else if (stick.slow && j.v < 9) j.hover = true; const room = EDGE - 160 - Math.max(Math.abs(j.x), Math.abs(j.z)), out = j.x * S(j.a) + j.z * C(j.a) > 0, want = Math.min(j.hover ? 0 : (stick.fast ? FAST : stick.slow ? 0 : CRUISE) - (stick.slow ? 0 : S(j.p) * (stick.fast ? 34 : 18)), out ? 70 + Math.max(0, room) * .25 : FAST); j.v += clamp((want - j.v) * (want > j.v ? .8 : .75), -75, stick.fast ? 44 : 26) * dt; if (stick.slow || j.hover) j.v = Math.max(0, j.v - 2.5 * dt); j.v = clamp(j.v, 0, FAST); const wing = clamp(j.v / 45, 0, 1);
    const quick = clamp((j.v - CRUISE) / (FAST - CRUISE), 0, 1), far0 = Math.max(Math.abs(j.x), Math.abs(j.z)) > EDGE - 160, to = far0 ? Math.atan2(-j.x, -j.z) : stick.aim ? stick.aim.a : j.a - stick.x * .95, over = Math.max(g, ground(j.x + S(j.a) * j.v * .9, j.z + C(j.a) * j.v * .9), ground(j.x + S(j.a) * j.v * .4, j.z + C(j.a) * j.v * .4), ground(j.x + S(j.a) * j.v * 1.4, j.z + C(j.a) * j.v * 1.4), ground(j.x + S(j.a) * j.v * 1.9, j.z + C(j.a) * j.v * 1.9)) + 13, up = Math.min(j.y > TOP - 150 ? (TOP - j.y) * .008 : 9, Math.max(stick.aim ? stick.aim.p : stick.y * .75, clamp((over - j.y) * .055, -1.2, .8)));
    const ea = wrap(to - j.a), ep = clamp(up, mix(-.45, -1.15, wing), mix(.30, 1.15, wing)) - j.p, lean = clamp(-ea * 2.3, -1.32, 1.32) * mix(.16, 1, wing), ready = .3 + .7 * clamp(Math.abs(lean) < .05 ? 1 : j.r / lean, 0, 1), most = 1.30 - .42 * quick; j.wr = (j.wr || 0) + (clamp((lean - j.r) * 5, -3.6, 3.6) - (j.wr || 0)) * near(9, dt); j.r = clamp(j.r + j.wr * dt, -1.45, 1.45);
    j.wa = (j.wa || 0) + (clamp(ea * 2.1, -most, most) * ready - (j.wa || 0)) * near(7, dt); j.a = wrap(j.a + j.wa * dt); j.wp = (j.wp || 0) + (clamp(ep * 2.3, -1.05, 1.05) - (j.wp || 0)) * near(7, dt); j.p = clamp(j.p + j.wp * dt, -1.2, 1.2); j.pull = Math.hypot(j.wa * C(j.p), j.wp) * j.v / 9.8;
    j.x += S(j.a) * C(j.p) * j.v * dt; j.z += C(j.a) * C(j.p) * j.v * dt; j.y += S(j.p) * j.v * dt; j.up1 = (j.up1 || 0) + ((1 - wing) * clamp((stick.rise || 0) * 16, j.y - g > 14 ? -16 : -(j.y - g - 5), 16) - (j.up1 || 0)) * near(2, dt); j.y += j.up1 * dt + (1 - wing) * S(j.t * 1.3) * .12 * dt;
    // It does not fly into anything: a slope in front has already brought the nose up. This is only the last resort.
    { const low = ground(j.x, j.z), next = ground(j.x + S(j.a) * j.v * .5, j.z + C(j.a) * j.v * .5), least = Math.max(low, next) + 5; if (j.y < least) j.y += (least - j.y) * near(5, dt); if (j.y < low + 3) j.y = low + 3; } if (j.y > TOP) j.y = TOP;
    j.x = clamp(j.x, -EDGE, EDGE); j.z = clamp(j.z, -EDGE, EDGE); return '';
  }
  // May it come down here? On firm ground with a little room, not in town and not on water.
  const landing = (x, z) => { if (W.inTown(x, z, 4) || W.sea.atSea(x, z)) return null; const q = W.nearestWalkable(x, z, 1.6); return q && Math.hypot(q.x - x, q.z - z) < 9 && !W.sea.atSea(q.x, q.z) && !W.inTown(q.x, q.z, 2) ? q : null; };
  // What it carries. Heat seekers: four, a new one every RELOAD seconds. They run after what was locked and burst there. The cannon hits what stands
  // before the nose. A missile takes 50 million from everything it reaches, whoever that is: two of them end a concert.
  const ARMS = { missiles: 4, reload: 2.4, range: 300, cone: .62, speed: 400, r: 6, damage: 50000000, gun: { every: .11, range: 170, wide: 5, power: 24 } };
  const ahead = (j, m) => { const dx = m.x - j.x, dz = m.z - j.z, on = dx * S(j.a) + dz * C(j.a), off = Math.abs(dx * C(j.a) - dz * S(j.a)); return { on, off, d: Math.hypot(dx, dz), a: Math.atan2(off, on) }; };
  const extend = Base => class extends Base {
    // Hits from up there count as if you stood beside it, or nobody would get anything for it.
    jetHit(p, m, power, times, o = {}) { const { x, z } = p; p.x = m.x; p.z = m.z; this.jetGo = true; try { for (let i = 0; i < times && m.hp > 0; i++) this.strike(p, m, power, { x: m.x, z: m.z, push: 0, heavy: true, el: 'Fire', ...o }); } finally { this.jetGo = false; p.x = x; p.z = z; } m.jetAt = this.time; }
    jetBurst(p, m) {
      const n = Math.min(ARMS.damage, m.hp), { x, z } = p; m.hp -= n; m.flash = .15; m.jetAt = p.lastHit = this.time; m.hitBy.set(p.id, (m.hitBy.get(p.id) || 0) + n); if (m.rank !== 'boss') { m.stun = Math.max(m.stun, .6); m.vy = Math.max(m.vy || 0, 5); } this.say('mhit', m.x, m.z, { i: p.id, m: m.id, n: m.hp <= 0 ? n : ARMS.damage, crit: true, heavy: true, el: 'Fire', y: +(m.air + m.size * 1.5).toFixed(2) });
      if (m.hp <= 0) { p.x = m.x; p.z = m.z; try { this.slay(m, p); } finally { p.x = x; p.z = z; } } // For the prize it counts as if you stood there.
    }
    jetAims(p) { const j = p.jet; return this.monsters.filter(m => m.hp > 0 && m.state !== 'return' && !W.inTown(m.x, m.z)).map(m => ({ m, ...ahead(j, m) })).filter(q => q.on > 24 && q.d < ARMS.range && q.a < ARMS.cone); }
    jetFire(p, q) {
      const j = p.jet; if (!j || j.ph !== 'fly') return; if (q.k === 'g') { if (this.time < (j.gunAt || 0)) return; j.gunAt = this.time + ARMS.gun.every - .02; const at = this.jetAims(p).filter(o => o.d < ARMS.gun.range && o.off < ARMS.gun.wide + o.d * .05).sort((a, b) => a.d - b.d)[0]; this.say('jetgun', j.x, j.z, { i: p.id, ...(at ? { x2: +at.m.x.toFixed(1), z2: +at.m.z.toFixed(1) } : {}) }); if (at) this.after(.12, () => { if (at.m.hp > 0 && p.joined) this.jetHit(p, at.m, ARMS.gun.power, 1, { heavy: false, stun: .1 }); }); return; }
      if (q.k === 'f') { if (this.time < (j.flareAt || 0)) return; j.flareAt = this.time + 2.5; this.say('jetflare', j.x, j.z, { i: p.id }); return; }
      if (q.k !== 'm') return; j.shots = (j.shots || []).filter(t => t > this.time); if (j.shots.length >= ARMS.missiles || this.time < (j.misAt || 0)) return; const at = this.jetAims(p).find(o => o.m.id === q.m); if (!at) return; const m = at.m; j.misAt = this.time + .3; j.shots.push((j.shots.at(-1) || this.time) + ARMS.reload); const t = .45 + Math.hypot(at.d, j.y) / ARMS.speed; m.jetAt = this.time; this.say('jetmis', j.x, j.z, { i: p.id, m: m.id, x2: +m.x.toFixed(1), z2: +m.z.toFixed(1), t: +t.toFixed(2) });
      this.after(t, () => { if (!p.joined) return; this.say('jethit', m.x, m.z, { i: p.id, r: ARMS.r }); const all = this.monsters.filter(o => o.hp > 0 && Math.hypot(o.x - m.x, o.z - m.z) < ARMS.r + o.size * .8); for (const o of all) this.jetBurst(p, o); });
    }
    prepare(p) { super.prepare(p); p.jet = null; return p; }
    setHero(p, raw) { super.setHero(p, raw); if (owns(raw)) p.hero.jet = true; }
    jetOff(p, at) { if (!p.jet) return; p.jet = null; p.air = p.vy = 0; p.inv = 1.2; if (at) { p.x = at.x; p.z = at.z; } this.say('jetdown', p.x, p.z, { i: p.id }); this.tell(p, { t: 'jet', on: false }); }
    receive(p, q) {
      if (q.t === 'jet') { if (q.on) { const no = why => { this.tell(p, { t: 'nope', why }); return true; };
          if (p.jet || !this.alive(p)) return true; if (!p.hero.jet) return no('Beat Beethoven first.'); if (this.time - (p.lastHit ?? -10) < 4) return no('Not while you are fighting.'); if (p.boat || p.aboard || p.hold || p.lent) return no('Go on land first.'); if (p.job || p.trial || p.leap || p.beam) return no('Finish this first.'); if (W.inTown(p.x, p.z, 4)) return no('Not in the city. Go outside the walls.'); if (W.castle.inside(p.x, p.z) || W.sea.atSea(p.x, p.z) || p.air > .3) return no('Not here.');
          p.jet = { x: p.x, z: p.z, y: 0, a: p.r || 0, p: 0, r: 0, v: 0, at: this.time, from: this.time }; Object.assign(p, { attack: '', attackTime: 0, vx: 0, vz: 0, kx: 0, kz: 0 }); this.say('jetup', p.x, p.z, { i: p.id }); this.tell(p, { t: 'jet', on: true, x: p.x, z: p.z, a: p.jet.a }); }
        else if (p.jet) { const at = landing(p.jet.x, p.jet.z); if (at) this.jetOff(p, at); else this.tell(p, { t: 'nope', why: 'You cannot land here.' }); } return true; }
      if (q.t === 'jetfire') { this.jetFire(p, q); return true; }
      if (q.t === 'jetat') { const j = p.jet; if (!j) return true; const n = ['x', 'y', 'z', 'a', 'p', 'r', 'v'].map(k => +q[k]); if (!n.every(Number.isFinite)) return true; const [x, y, z, a, pi, r, v] = n, gap = Math.max(0, this.time - j.at); if (Math.hypot(x - j.x, z - j.z) > (FAST + 12) * gap + 30) return true; Object.assign(j, { x: clamp(x, -EDGE, EDGE), y: clamp(y, -5, TOP + 5), z: clamp(z, -EDGE, EDGE), a: wrap(a), p: clamp(pi, -1.3, 1.3), r: clamp(r, -1.6, 1.6), v: clamp(v, 0, FAST), ph: ['up', 'fly', 'down'].includes(q.ph) ? q.ph : 'fly', f: q.f ? 1 : 0, at: this.time }); return true; }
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
    tick(dt, now) { super.tick(dt, now); for (const p of this.players.values()) if (p.jet) { p.x = p.jet.x; p.z = p.jet.z; p.air = 0; p.vy = p.vx = p.vz = p.kx = p.kz = 0; p.r = p.jet.a; p.inv = 1; p.stun = 0; } }
    view(p) { const v = super.view(p), all = []; for (const q of this.players.values()) if (q.jet && q.joined && Math.hypot(q.x - p.x, q.z - p.z) < 900) { const j = q.jet, f = (n, k) => +n.toFixed(k); all.push([q.id, f(j.x, 1), f(j.y, 1), f(j.z, 1), f(j.a, 3), f(j.p, 2), f(j.r, 2), f(j.v, 0), j.ph || 'up', j.f || 0]); } if (all.length) v.jt = all; if (p.jet) { const f = n => +n.toFixed(1); v.jm = this.jetAims(p).sort((a, b) => a.a * 60 + a.d * .2 - b.a * 60 - b.d * .2).slice(0, 12).map(({ m }) => [m.id, f(m.x), f(m.z), f(m.size), Math.max(1, Math.round(m.hp / m.maxHp * 100))]); const s = (p.jet.shots || []).filter(t => t > this.time); v.ja = ARMS.missiles - s.length; } return v; }
  };
  return Object.freeze({ ARMS, ahead, owns, step, landing, extend, KMH, FAST, CRUISE, TOP, EDGE });
})();
