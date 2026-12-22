'use strict';
// Four fixes to how fighting feels: a Nova that always answers, a long leap while nobody is after you, bosses that cannot
// be kited, and telling the page whether you are in a fight. Rules only: the browser and the Worker both run this file.
// Loads after slimo-story.js and before slimo-realm.js.
globalThis.SlimoFights = (() => {
  const W = globalThis.SlimoWorld, far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
  const PEACE = 5, FULL = 99.5, NOVA_WAIT = 1.2, GLIDE = .62, LEAP = 1.5;
  function extend(Realm, { kinds }) {
    return class extends Realm {
      prepare(p) { super.prepare(p); p.glide = 0; p.kept = null; return p; }
      // Dealt or took damage, or something is after you, in the last five seconds.
      inCombat(p) { if (this.time - (p.lastHit ?? -99) < PEACE) return true; return this.monsters.some(m => m.hp > 0 && m.state === 'chase' && m.target === p.id && far(m, p) < 26 && kinds[m.kind].move !== 'flee'); }
      // ---- Nova. A full bar is a full bar: it ends whatever you are doing and goes off, also in the air.
      ready(p) { return p.en >= FULL && this.novaAllowed(p) && this.alive(p) && !p.respawnAt && !p.suplex && !p.leap; }
      press(p, name) {
        const kept = p.queued?.name === 'nova' && p.queued.until > this.time ? p.queued : null, done = super.press(p, name);
        if (name === 'nova') { if (!done && p.queued?.name === 'nova' && p.en >= FULL) p.queued.until = this.time + NOVA_WAIT; } else if (kept && !done) p.queued = kept; // Holding Slap never throws away a Nova you asked for.
        return done;
      }
      startMove(p, name) {
        if (name === 'nova') { if (!this.ready(p) || !this.active(p)) return false; Object.assign(p, { en: 100, attack: '', attackTime: 0, stun: 0, dashTime: 0, airMove: 0, airCharge: 0, airLand: 0, air: 0, vy: 0, beam: null, waiting: null, queued: null }); return super.startMove(p, name); }
        const up = p.air > .1 || p.vy > 0, free = name === 'dash' && up && !this.inCombat(p), ok = super.startMove(p, name);
        if (ok && free) { p.kx *= LEAP; p.kz *= LEAP; p.vy = Math.max(p.vy, 4.4); p.glide = this.time + GLIDE; this.say('windrush', p.x, p.z, { i: p.id, a: +Math.atan2(p.kx, p.kz).toFixed(2) }); } return ok;
      }
      // Where somebody will be: along the bend they are running, not just straight on.
      lead(t, s) { const v = Math.hypot(t.vx || 0, t.vz || 0), w = t.veer || 0; if (v < 1 || Math.abs(w) < .12) return super.lead(t, s); const a = Math.atan2(t.vx, t.vz), b = a + w * s; return { x: t.x + v / w * (Math.cos(a) - Math.cos(b)), z: t.z + v / w * (Math.sin(b) - Math.sin(a)) }; }
      tickHero(p, dt) { super.tickHero(p, dt); if (Math.hypot(p.vx, p.vz) > 1.5) { const a = Math.atan2(p.vx, p.vz), w = p.heading === undefined ? 0 : Math.max(-2, Math.min(2, wrap(a - p.heading) / dt)); p.veer = (p.veer || 0) + (w - (p.veer || 0)) * Math.min(1, dt * 4); p.heading = a; } else { p.heading = undefined; p.veer = 0; } if (p.glide > this.time) { if (this.inCombat(p)) p.glide = 0; else { const k = Math.exp(dt * 2.2); p.kx *= k; p.kz *= k; p.vy = Math.max(p.vy, -1.2); } } }
      // ---- bosses
      ring(m) { if (m.rank !== 'boss' || m.raid || m.kind === 'raid') return null; if (m.node.king) return { x: m.node.x, z: m.node.z, r: 15 }; const a = [...W.zones, ...W.isles].find(z => z.id === m.node.zone)?.arena; return a ? { x: a.x, z: a.z, r: a.r } : null; }
      settle(m) { super.settle(m); if (m.state !== 'chase') return; const a = this.ring(m); if (!a) return; const d = far(m, a), most = a.r - 1; if (d > most && d < most + 5) { m.x = a.x + (m.x - a.x) / d * most; m.z = a.z + (m.z - a.z) / d * most; } }
      boss(m, t, dt) {
        const a = this.ring(m); if (a && t.joined) this.hold(m, a, dt); const d = far(t, m);
        // Nobody fights a boss from outside its arena: it goes home and heals.
        m.strayed = a && far(t, a) > a.r + 11 ? (m.strayed || 0) + dt : 0; if (m.strayed > 2.5) { m.strayed = 0; m.state = 'return'; m.target = 0; m.wind = 0; this.say('news', m.x, m.z, { text: 'The boss went home' }); return; }
        m.away = d > 8.5 ? (m.away || 0) + dt : Math.max(0, (m.away || 0) - dt * 2);
        // Which way the target runs round the boss. Always the same way, and the next blow lands where it is going.
        const dx = t.x - m.x, dz = t.z - m.z, turn = ((t.vx || 0) * dz - (t.vz || 0) * dx) / Math.max(1, d); m.spin = Math.abs(turn) > 3 && Math.sign(turn) === Math.sign(m.way || turn) ? (m.spin || 0) + dt : Math.max(0, (m.spin || 0) - dt * 1.5); if (Math.abs(turn) > 3) m.way = turn;
        m.trick = (m.trick ?? 2) - dt; if (m.trick <= 0 && t.joined && this.alive(t)) { if (m.away > .9) { m.trick = 3.4 - m.phase * .6; m.away = 0; this.lunge(m, t); return; } if (m.spin > 1.5) { m.trick = 4.6 - m.phase * .7; m.spin = 0; this.cutoff(m, t); return; } }
        super.boss(m, t, dt);
      }
      // A marked lane, then a leap to where you are heading. Step to the side and it misses.
      lunge(m, t) {
        const to = this.lead(t, .35), dx = to.x - m.x, dz = to.z - m.z, l = Math.min(20, Math.hypot(dx, dz) + 1.5), a = Math.atan2(dx, dz), wait = .72 - m.phase * .06, w = m.size * 1.15 + .5; m.r = a; m.cool = Math.max(m.cool, wait + .9); m.special = Math.max(m.special, wait + .6); this.say('lane', m.x, m.z, { a: +a.toFixed(2), o: 0, l: +l.toFixed(1), w: +w.toFixed(2), t: wait, m: m.id });
        this.after(wait, () => { if (m.hp <= 0) return; m.kx = Math.sin(a) * l * 7; m.kz = Math.cos(a) * l * 7; m.swept = new Set(); this.say('windrush', m.x, m.z, { m: m.id, a: +a.toFixed(2) }); for (const s of [.05, .12, .2, .3]) this.after(s, () => this.sweep(m)); this.after(.42, () => { if (m.hp > 0) { this.say('quake', m.x, m.z, { r: 3, m: m.id }); for (const p of this.players.values()) if (this.alive(p) && p.air < .9 && far(p, m) < 3.2 + m.size * .4 && !m.swept.has(p.id)) this.wound(p, m.atk * .9, m, { push: 8, launch: 3.5 }); } }); });
      }
      // Three marks on the path in front of you and one behind. Stop, turn round or jump through.
      cutoff(m, t) { for (const [s, w] of [[.55, .85], [1, 1.02], [1.45, 1.2]]) { const q = this.lead(t, s); this.burst(m, q.x, q.z, 2.5, w, .95); } const back = this.lead(t, -.5); this.burst(m, back.x, back.z, 2, 1.35, .8); }
      // The arena pulls you back while you fight its boss. Run through it and the boss goes home, healed.
      hold(m, a, dt) { for (const p of this.players.values()) { if (!this.alive(p) || p.id !== m.target && !m.hitBy.has(p.id)) continue; const d = far(p, a), over = d - a.r - 1; if (over <= 0 || over > 9) continue; const k = Math.min(1, over / 2) * 46 * dt; p.kx -= (p.x - a.x) / d * k; p.kz -= (p.z - a.z) / d * k; if ((p.boundAt || 0) < this.time) { p.boundAt = this.time + 1.4; this.say('bound', p.x, p.z, { i: p.id }); } } }
      view(p) { const v = super.view(p); if (this.inCombat(p)) v.ic = 1; const m = this.monsters.find(m => m.rank === 'boss' && m.hp > 0 && m.state === 'chase' && far(m, p) < 50), a = m && this.ring(m); if (a) v.br = [a.x, a.z, a.r]; return v; }
    };
  }
  return Object.freeze({ PEACE, FULL, extend });
})();
