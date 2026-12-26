'use strict';
// The jet: whoever has beaten the last boss (slimo-maestro.js) owns one. It stands up from the ground, flies wherever you like, and comes down
// on any firm ground. Your own game flies it, so that it answers at once; the world only looks whether that can be, moves you with it and
// shows it to the others. Up there nothing bites you, and you bite nobody. Pure rules, the browser and the Worker both run this file.
// Loads after slimo-seafoes.js, before slimo-realm.js. What it looks like and how it is steered: slimo-jet-ui.js.
globalThis.SlimoJet = (() => {
  const W = globalThis.SlimoWorld, S = Math.sin, C = Math.cos, FAST = 120, CRUISE = 48, SLOW = 26, TOP = 330, EDGE = (globalThis.SlimoIsles?.EDGE || 2700) - 20, clamp = (v, a, b) => v < a ? a : v > b ? b : v, wrap = a => Math.atan2(S(a), C(a)), near = (r, dt) => 1 - Math.exp(-r * dt);
  const owns = h => !!(h?.jet || h?.bosses?.maestro > 0);
  // One step of flying. j: { x, y, z, a (where to), p (nose up), r (leans), v, phase: up, fly, down, t }. stick: x to the right, y up, fast.
  // ground(x, z): how high the land or the sea lies there. Tells 'down' when the wheels touch.
  function step(j, stick, dt, ground) {
    dt = clamp(dt, 0, .05); j.t = (j.t || 0) + dt; const g = ground(j.x, j.z);
    if (j.phase === 'up') { j.lift = (j.lift || 0) + (clamp(j.t * 6, 0, 9) - (j.lift || 0)) * near(3, dt); j.y += j.lift * dt; j.r += (0 - j.r) * near(3, dt); j.p += (.06 - j.p) * near(3, dt); if (j.y > g + 16) { j.phase = 'fly'; j.t = 0; } return ''; }
    if (j.phase === 'down') { j.v += (0 - j.v) * near(1.8, dt); j.x += S(j.a) * j.v * dt; j.z += C(j.a) * j.v * dt; j.r += (0 - j.r) * near(3.5, dt); j.p += (.03 - j.p) * near(3, dt); const h = j.y - g; j.y -= clamp(h * .75, 2.2, 26) * dt * (j.v > 14 ? .25 : 1); if (j.y <= g) { j.y = g; j.v = 0; j.p = 0; return 'down'; } return ''; }
    const want = stick.fast ? FAST : stick.slow ? SLOW : CRUISE; j.v += (want - j.v) * near(want > j.v ? .9 : .7, dt);
    j.r += (stick.x * 1.12 - j.r) * near(3.4, dt); j.p += (stick.y * .62 - j.p) * near(2.6, dt); j.a = wrap(j.a - S(j.r) * (1.05 - .30 * clamp((j.v - CRUISE) / (FAST - CRUISE), 0, 1)) * dt);
    j.x += S(j.a) * C(j.p) * j.v * dt; j.z += C(j.a) * C(j.p) * j.v * dt; j.y += S(j.p) * j.v * dt;
    // It does not fly into anything: near the ground, or a slope in front, the nose comes up by itself. There is a ceiling, and an end of the map.
    const ahead = Math.max(g, ground(j.x + S(j.a) * j.v * .7, j.z + C(j.a) * j.v * .7), ground(j.x + S(j.a) * j.v * 1.3, j.z + C(j.a) * j.v * 1.3)) + 9; if (j.y < ahead) { j.y += (ahead - j.y) * near(2.4, dt); j.p += (.30 - j.p) * near(4, dt); } { const under = ground(j.x, j.z) + 4; if (j.y < under) j.y = under; } if (j.y > TOP) { j.y = TOP; j.p = Math.min(j.p, 0); }
    const far = Math.max(Math.abs(j.x), Math.abs(j.z)); if (far > EDGE - 160) { const home = Math.atan2(-j.x, -j.z); j.a = wrap(j.a + clamp(wrap(home - j.a), -1.3, 1.3) * dt * 1.6); } j.x = clamp(j.x, -EDGE, EDGE); j.z = clamp(j.z, -EDGE, EDGE); return '';
  }
  // May it come down here? On firm ground with a little room, not in town and not on water.
  const landing = (x, z) => { if (W.inTown(x, z, 4) || W.sea.atSea(x, z)) return null; const q = W.nearestWalkable(x, z, 1.6); return q && Math.hypot(q.x - x, q.z - z) < 9 && !W.sea.atSea(q.x, q.z) && !W.inTown(q.x, q.z, 2) ? q : null; };
  const extend = Base => class extends Base {
    prepare(p) { super.prepare(p); p.jet = null; return p; }
    setHero(p, raw) { super.setHero(p, raw); if (owns(raw)) p.hero.jet = true; }
    jetOff(p, at) { if (!p.jet) return; p.jet = null; p.air = p.vy = 0; p.inv = 1.2; if (at) { p.x = at.x; p.z = at.z; } this.say('jetdown', p.x, p.z, { i: p.id }); this.tell(p, { t: 'jet', on: false }); }
    receive(p, q) {
      if (q.t === 'jet') { if (q.on) { const no = why => { this.tell(p, { t: 'nope', why }); return true; };
          if (p.jet || !this.alive(p)) return true; if (!p.hero.jet) return no('Beat Beethoven first.'); if (this.time - (p.lastHit ?? -10) < 4) return no('Not while you are fighting.'); if (p.boat || p.aboard || p.hold || p.lent) return no('Go on land first.'); if (p.job || p.trial || p.leap || p.beam) return no('Finish this first.'); if (W.inTown(p.x, p.z, 4)) return no('Not in the city. Go outside the walls.'); if (W.castle.inside(p.x, p.z) || W.sea.atSea(p.x, p.z) || p.air > .3) return no('Not here.');
          p.jet = { x: p.x, z: p.z, y: 0, a: p.r || 0, p: 0, r: 0, v: 0, at: this.time, from: this.time }; Object.assign(p, { attack: '', attackTime: 0, vx: 0, vz: 0, kx: 0, kz: 0 }); this.say('jetup', p.x, p.z, { i: p.id }); this.tell(p, { t: 'jet', on: true, x: p.x, z: p.z, a: p.jet.a }); }
        else if (p.jet) { const at = landing(p.jet.x, p.jet.z); if (at) this.jetOff(p, at); else this.tell(p, { t: 'nope', why: 'You cannot land here.' }); } return true; }
      if (q.t === 'jetat') { const j = p.jet; if (!j) return true; const n = ['x', 'y', 'z', 'a', 'p', 'r', 'v'].map(k => +q[k]); if (!n.every(Number.isFinite)) return true; const [x, y, z, a, pi, r, v] = n, gap = Math.max(0, this.time - j.at); if (Math.hypot(x - j.x, z - j.z) > (FAST + 12) * gap + 30) return true; Object.assign(j, { x: clamp(x, -EDGE, EDGE), y: clamp(y, -5, TOP + 5), z: clamp(z, -EDGE, EDGE), a: wrap(a), p: clamp(pi, -1.3, 1.3), r: clamp(r, -1.6, 1.6), v: clamp(v, 0, FAST), ph: ['up', 'fly', 'down'].includes(q.ph) ? q.ph : 'fly', f: q.f ? 1 : 0, at: this.time }); return true; }
      return super.receive(p, q);
    }
    // Up there you are out of all this.
    safe(p) { return !!p.jet || super.safe(p); }
    press(p, name) { return p.jet ? false : super.press(p, name); }
    castSkill(p, key, to) { return p.jet ? { ok: false } : super.castSkill(p, key, to); }
    wound(p, ...a) { return p.jet ? false : super.wound(p, ...a); }
    strike(p, ...a) { return p.jet ? 0 : super.strike(p, ...a); }
    mqHere(p, more) { return !p.jet && super.mqHere(p, more); }
    travel(p, to) { if (p.jet) return this.tell(p, { t: 'nope', why: 'Land first.' }); super.travel(p, to); }
    tickHero(p, dt) { if (!p.jet) return super.tickHero(p, dt); if (!this.alive(p)) p.jet = null; else if (this.time - p.jet.at > 25) this.jetOff(p, landing(p.jet.x, p.jet.z) || W.spawn); }
    tickChests(people) { super.tickChests(people.filter(p => !p.jet)); }
    tickMonsters(dt) { const up = []; for (const p of this.players.values()) if (p.jet && p.joined) { up.push(p); p.joined = false; } super.tickMonsters(dt); for (const p of up) p.joined = true; } // They do not look up.
    tick(dt, now) { super.tick(dt, now); for (const p of this.players.values()) if (p.jet) { p.x = p.jet.x; p.z = p.jet.z; p.air = 0; p.vy = p.vx = p.vz = p.kx = p.kz = 0; p.r = p.jet.a; p.inv = 1; p.stun = 0; } }
    view(p) { const v = super.view(p), all = []; for (const q of this.players.values()) if (q.jet && q.joined && Math.hypot(q.x - p.x, q.z - p.z) < 900) { const j = q.jet, f = (n, k) => +n.toFixed(k); all.push([q.id, f(j.x, 1), f(j.y, 1), f(j.z, 1), f(j.a, 3), f(j.p, 2), f(j.r, 2), f(j.v, 0), j.ph || 'up', j.f || 0]); } if (all.length) v.jt = all; return v; }
  };
  return Object.freeze({ owns, step, landing, extend, FAST, CRUISE, SLOW, TOP, EDGE });
})();
