'use strict';
// The monsters of the giant island: what their attacks are built from. Things that fly in an arc, roll, circle or come back, puddles that
// stay, breath, sweeps, walls of water. Every land of the island (slimo-spice-wreck.js and the files after it) puts its own monsters
// together from these. Pure rules: the browser and the Worker both run this file. Loads after slimo-dark.js, before the lands and
// slimo-seas.js, which puts all of it on top of the other islands. Where they live and their chiefs: slimo-giant.js. Pictures: slimo-wilds-view.js.
globalThis.SlimoWilds = (() => {
  const W = globalThis.SlimoWorld, TAU = Math.PI * 2, S = Math.sin, C = Math.cos, far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), r2 = v => +v.toFixed(2), r3 = v => +v.toFixed(3), wrap = a => Math.atan2(S(a), C(a));
  const K = (name, size, hp, atk, speed, move, range, every, color, extra = {}) => ({ name, size, hp, atk, speed, move, range, every, color, ...extra });
  const lands = [], GO = {}, TELL = {}, BOSS = {}, FX = {}, ARMOUR = {}; // GO: attacks. TELL: what is seen before. BOSS: what bosses do. FX: what the sets do. ARMOUR: how many slaps a shell takes.
  // Where something that moves is after t seconds, and which way it goes. q: x, z where it began, a its direction, T how long it lives.
  // line: v metres a second. snake: and A metres to the side. boom: L metres out and back, A to the side. orbit: round the middle at L, w
  // turns (radians a second), v outward.
  const PATHS = {
    line: (q, t) => [q.v * t, 0], snake: (q, t) => [q.v * t, S(t * (q.w || 5)) * (q.A || 1.5) * (q.s || 1)], boom: (q, t) => { const u = t / q.T; return [q.L * S(u * Math.PI), (q.A || 0) * S(u * TAU) * (q.s || 1)]; },
    fall: (q, t) => { const u = t / q.T; return [q.L * (1 - (1 - u) ** 2), 0]; }
  };
  const place = (q, t) => { if (q.p === 'orbit') { const a = q.a + (q.w || 2) * t, l = q.L + (q.v || 0) * t; return { x: q.x + S(a) * l, z: q.z + C(a) * l, a: a + Math.PI / 2 * Math.sign(q.w || 1) }; } const f = PATHS[q.p || 'line'], [d, o] = f(q, t), s = S(q.a), c = C(q.a); return { x: q.x + s * d + c * o, z: q.z + c * d - s * o, a: q.a }; };

  function extend(Base) {
    class Wild extends Base {
      constructor(...a) { super(...a); this.movers = []; this.pools = []; }
      born(m) { super.born(m); m.breath = null; m.ball = 0; m.armour = m.rank === 'boss' ? 0 : Math.round((ARMOUR[m.kind] || 0) * (m.rank === 'normal' ? 1 : 1.8)); m.lost = 0; return m; }
      flags(m) { return super.flags(m) | (m.armour > 0 ? 65536 : 0) | (m.breath || m.ball > this.time ? 131072 : 0) | (m.lost > this.time ? 524288 : 0); }
      near(x, z, r) { return super.near(x, z, r).filter(m => !(m.lost > this.time)); }
      // ------------------------------------------------------------ the pieces
      again(m, t, wait, run) { this.after(Math.max(.01, wait), () => { if (m.hp > 0 && (m.state === 'chase' || m.rank === 'boss') && m.stun <= 0 && m.frozen <= 0 && !m.trial) { const p = this.players.get(m.target); run(p && this.alive(p) ? p : t); } }); }
      face(m, t) { return m.r = Math.atan2(t.x - m.x, t.z - m.z); }
      // Thrown in an arc: a warning where it lands, then it lands. pool: what it leaves. then: what happens there.
      lob(m, at, o) { const x = r2(at.x), z = r2(at.z), t = o.t || .9, from = o.from || m; this.say('wfly', from.x, from.z, { m: o.from ? 0 : m.id, x2: x, z2: z, t: r2(t), h: o.h || 4, k: o.k, s: o.s || 1, y: o.y || 1.4 }); this.burstSoft(m, x, z, o.r || 2, t, o.hurt ?? .85); if (o.pool || o.then) this.after(t + .02, () => { if (m.hp <= 0) return; if (o.pool) this.pool(m, x, z, o.pool); o.then?.(x, z); }); }
      // A warned circle that goes off without breaking the ground: what lands there has its own splash.
      burstSoft(m, x, z, r, wait, hurt = 1) { this.say('warn', x, z, { r, t: r2(wait) }); this.after(wait, () => { if (m.hp <= 0) return; this.each(p => { if (p.air < 1 && Math.hypot(p.x - x, p.z - z) < r + .4) this.wound(p, m.atk * hurt, { x, z }, { push: 7, launch: 3.5 }); }); }); }
      // A puddle that stays: it hurts whoever stands in it, or slows, or both. Jumping over it is fine.
      pool(m, x, z, o) { if (this.pools.length > 60) this.pools.shift(); const q = { m, x, z, r: o.r || 2, until: this.time + (o.time || 4), from: this.time + (o.wait || 0), hurt: o.hurt ?? .3, slow: o.slow || 0 }; this.pools.push(q); this.say('wpool', x, z, { r: q.r, t: r2((o.time || 4)), k: o.k, w: o.wait || 0 }); return q; }
      // Something that moves over the ground. r: how thick, w: how wide to each side (a wall), h: jump this high to get over it.
      mover(m, o) { if (this.movers.length > 70) return null; const q = { p: 'line', v: 9, T: 1.6, r: 1, w: 0, h: 1.2, hurt: .8, push: 8, launch: 3, t: 0, s: 1, hit: new Map(), ...o, m, x: r3(o.x ?? m.x), z: r3(o.z ?? m.z), a: r3(o.a ?? m.r) }; this.movers.push(q); this.say('wmove', q.x, q.z, { k: q.k, p: q.p, a: q.a, v: r2(q.v), T: r2(q.T), r: q.r, w: q.w, L: r2(q.L || 0), A: r2(q.A || 0), n: q.s, wv: q.wv ?? r2(q.turn || 0) }); return q; }
      tickMovers(dt) {
        for (let i = this.movers.length - 1; i >= 0; i--) { const q = this.movers[i]; q.t += dt; if (q.t > q.T || q.m.hp <= 0) { this.movers.splice(i, 1); if (q.m.hp > 0) q.end?.(place(this.road(q), q.T)); continue; } const at = place(this.road(q), q.t), s = S(at.a), c = C(at.a); if (q.trail && q.t > (q.next || 0)) { q.next = q.t + q.trail.every; this.pool(q.m, at.x, at.z, q.trail); }
          this.each(p => { if (p.air >= q.h || (q.hit.get(p.id) || 0) > this.time) return; const dx = p.x - at.x, dz = p.z - at.z, on = dx * s + dz * c, off = dx * c - dz * s; if (q.w ? Math.abs(on) > q.r + .45 || Math.abs(off) > q.w + .3 : Math.hypot(dx, dz) > q.r + .5) return; q.hit.set(p.id, this.time + (q.every || 1.1)); if (this.wound(p, q.m.atk * q.hurt, { x: at.x - s * 2, z: at.z - c * 2 }, { push: q.push, launch: q.launch, stun: q.stun || .1 })) q.on?.(p, at); }); }
      }
      road(q) { return q.path ||= { p: q.p, x: q.x, z: q.z, a: q.a, v: q.v, T: q.T, L: q.L, A: q.A, s: q.s, w: q.p === 'orbit' || q.p === 'snake' ? q.turn : 0 }; }
      // Breath: it follows you slowly with its head for a while.
      breathe(m, o) { m.breath = { a: m.r, l: 7, w: .42, turn: .9, hurt: .55, push: 3, ...o, until: this.time + (o.t || 1.2), hit: new Map() }; m.cool = Math.max(m.cool, (o.t || 1.2) + 1); this.say('wcone', m.x, m.z, { m: m.id, l: m.breath.l, w: m.breath.w, t: o.t || 1.2, k: o.k }); }
      tickBreath(m, dt) { const b = m.breath; if (this.time > b.until || m.stun > 0 || m.frozen > 0 || m.hp <= 0) { m.breath = null; if (m.stun > 0) this.say('wstop', m.x, m.z, { m: m.id }); return false; } const p = this.players.get(m.target); if (p && this.alive(p)) { const d = wrap(Math.atan2(p.x - m.x, p.z - m.z) - b.a); b.a += Math.sign(d) * Math.min(Math.abs(d), b.turn * dt); } m.r = b.a; this.each(q => { const d = far(q, m); if (q.air < 1.3 && d < b.l + .4 && (d < 1.2 || Math.abs(wrap(Math.atan2(q.x - m.x, q.z - m.z) - b.a)) < b.w + .4 / d) && (b.hit.get(q.id) || 0) < this.time) { b.hit.set(q.id, this.time + .42); this.wound(q, m.atk * b.hurt, m, { push: b.push }); b.on?.(q); } }); return true; }
      // A sweep in front: warned as a slice of the ground, then all of it at once.
      sector(m, a, l, w, wait, hurt, o = {}) { const x = o.x ?? m.x, z = o.z ?? m.z; this.say('wsweep', x, z, { m: m.id, a: r3(a), l, w: r2(w), t: r2(wait), k: o.k, s: o.s || 1 }); this.say('bcone', x, z, { k: m.kind, m: m.id, a: r3(a), h: r2(Math.min(w, 3.14)), r: l, t: r2(wait) }); this.after(wait, () => { if (m.hp <= 0 || m.trial) return; this.each(p => { const d = Math.hypot(p.x - x, p.z - z); if (p.air < (o.h || 1.2) && d < l + .4 && (d < 1 || Math.abs(wrap(Math.atan2(p.x - x, p.z - z) - a)) < w + .35 / d)) this.wound(p, m.atk * hurt, { x, z }, { push: o.push ?? 11, launch: o.launch ?? 4, stun: o.stun ?? .15 }); }); }); }
      // A straight blow along the ground: warned, then it is there.
      line(m, a, l, w, wait, hurt, o = {}) { this.say('wline', o.x ?? m.x, o.z ?? m.z, { m: m.id, a: r3(a), l, w, t: r2(wait), k: o.k }); this.strip(m, o.x ?? m.x, o.z ?? m.z, a, l, w, wait, hurt); }
      // Something comes out of the ground.
      rise(m, x, z, r, wait, hurt, o = {}) { this.say('wup', x, z, { r, t: r2(wait), k: o.k, h: o.h || 2.6 }); this.burstSoft(m, x, z, r, wait, hurt); }
      rush(m, a, n, v, o = {}) { m.swept = new Set(); m.r = a; this.say('wrush', m.x, m.z, { m: m.id, a: r3(a), k: o.k, t: r2(n * .07) }); for (let i = 0; i < n; i++) this.after(i * .07 + .01, () => { if (m.hp <= 0 || m.stun > 0) return; m.kx += S(a) * v; m.kz += C(a) * v; this.sweep(m); if (o.trail && i % 2) this.pool(m, m.x, m.z, o.trail); }); }
      leap(m, at, o = {}) { const d = Math.min(o.max || 10, far(m, at)), a = Math.atan2(at.x - m.x, at.z - m.z), t = .5, r = o.r || 2.4, x = m.x + S(a) * d, z = m.z + C(a) * d; m.r = a; m.vy = 4.6; m.air = .05; m.kx = S(a) * d * 7.1; m.kz = C(a) * d * 7.1; this.say('warn', x, z, { r, t }); this.say('wrush', m.x, m.z, { m: m.id, a: r3(a), k: 'jump', t }); this.after(t, () => { if (m.hp <= 0) return; this.say('wland', m.x, m.z, { m: m.id, r, k: o.k }); this.hurt(m, m.x, m.z, r, o.hurt ?? 1, { launch: 4, push: 8, stun: .1 }); o.then?.(); }); }
      drag(m, r, pull, o = {}) { this.each(p => { const d = far(p, m); if (d < r && d > 1.5 && p.air < 2) { p.kx += (m.x - p.x) / d * pull; p.kz += (m.z - p.z) / d * pull; o.on?.(p); } }); }
      tie(p, long, k = .8) { p.chill = Math.max(p.chill || 0, long); p.chillAmount = Math.max(k, p.chill > 0 ? p.chillAmount || 0 : 0); }
      cheer(m, r, share, k) { for (const o of this.monsters) if (o.hp > 0 && o !== m && o.rank !== 'boss' && far(o, m) < r && o.hp < o.maxHp) { o.hp = Math.min(o.maxHp, o.hp + Math.round(o.maxHp * share)); this.say('wmend', o.x, o.z, { m: o.id, k }); } }
      hide(m, t) { m.lost = this.time + t; this.say('wgone', m.x, m.z, { m: m.id, t: r2(t) }); }
      wall(m, o) { // A row of pieces side by side with one gap that you can run through. The rest you can jump over, if you are quick.
        const n = o.n || 6, w = o.w || 2.1, gap = o.gap ?? Math.floor(this.random() * n), s = S(o.a), c = C(o.a); for (let i = 0; i < n; i++) if (i !== gap && !(o.two && i === gap + 1)) { const e = (i - (n - 1) / 2) * w * 2; this.mover(m, { k: o.k, a: o.a, x: o.x + c * e, z: o.z - s * e, v: o.v || 8, T: o.T || 3, r: .8, w: w - .1, h: o.h || 1.1, hurt: o.hurt ?? .9, push: 14, launch: 4, stun: .15 }); }
      }
      // ------------------------------------------------------------ the monsters
      strike(p, m, power, o = {}) { if (m.lost > this.time) return 0; if (m.armour > 0) { m.armour -= o.heavy ? 2 : 1; const open = m.armour <= 0; this.say(open ? 'wcrack' : 'wclang', m.x, m.z, { m: m.id, i: p.id }); if (open) { m.armour = 0; m.stun = Math.max(m.stun, 1.1); } else { power *= .35; o = { ...o, push: 0, stun: 0, lift: 0 }; } } return super.strike(p, m, power, o); }
      act(m, dt, people) { if (m.breath) { if (this.tickBreath(m, dt)) return; } if (m.lost > this.time) return; return super.act(m, dt, people); }
      boss(m, t, dt) { if (m.breath) { this.tickBreath(m, dt); m.beat -= dt; return; } super.boss(m, t, dt); }
      telegraph(m, face) { const f = TELL[m.plan]; if (!f) return super.telegraph(m, face); this.say('wcry', m.x, m.z, { m: m.id, t: r2(m.wind) }); f(this, m, this.players.get(m.target) || m, face); }
      attack(m, t) { const f = GO[m.plan]; if (!f) return super.attack(m, t); m.cool = this.kindOf(m).every * (.8 + this.random() * .5); f(this, m, t, m.rank !== 'normal'); }
      kindOf(m) { for (const q of lands) if (q.kinds[m.kind]) return q.kinds[m.kind]; return { every: 3 }; }
      setPower(p) { super.setPower(p); const f = p.gear.fxs; if (!f.some(k => FX[k])) return; const a = p.attackAim, list = this.near(p.x, p.z, 10).sort((q, r) => far(q, p) - far(r, p)), foe = list[0], at = foe ? { x: foe.x, z: foe.z } : { x: p.x + S(a) * 2.6, z: p.z + C(a) * 2.6 }; for (const k of f) FX[k]?.(this, p, at, a, list); }
      tickHero(p, dt) { super.tickHero(p, dt); if (!this.pools.length || !this.alive(p) || p.air > .25) return; for (const q of this.pools) if (q.from <= this.time && Math.hypot(p.x - q.x, p.z - q.z) < q.r) { if (q.slow) p.pace = (p.pace || 1) * (1 - q.slow); if (q.hurt && (p.scald || 0) < this.time && q.m.hp > 0) { p.scald = this.time + .55; this.wound(p, q.m.atk * q.hurt, q, { push: 0, stun: 0 }); } break; } }
      tick(dt, now) { super.tick(dt, now); if (dt > 0) { if (this.movers.length) this.tickMovers(dt); if (this.pools.length) this.pools = this.pools.filter(q => q.until > this.time && q.m.hp > 0); } }
    }
    for (const [name, run] of Object.entries(BOSS)) Wild.prototype[name] = function (m, t, face) { return run(this, m, t, face); }; return Wild;
  }
  // A land joins: its monsters and everything about them.
  function add(q) { Object.assign(GO, q.GO); Object.assign(TELL, q.TELL); Object.assign(BOSS, q.BOSS); Object.assign(FX, q.FX); Object.assign(ARMOUR, q.ARMOUR); lands.push(q); }
  return { K, lands, add, extend, place, S, C, TAU, far, r2, r3, wrap };
})();
