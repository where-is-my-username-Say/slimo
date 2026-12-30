'use strict';
// The big slap: hold the button while nobody is near, your slime winds up, and what comes next lands much harder. It starts by itself:
// let go, or walk up to an enemy with the button still held. And the slap together: two friends who land a heavy one on the same big
// enemy within a second. Rules only. Pictures and feel: slimo-bigslap-ui.js. Loads after slimo-deeds.js and before slimo-realm.js.
globalThis.SlimoBigslap = (() => {
  // Winding up takes a second in which three ordinary slaps would have landed (44), so a full one (20 x 2.4 = 48) wins a little, not a lot.
  const FROM = .30, FULL = 1.05, KEEP = .35, LEAST = .3, MORE = 1.4, PUSH = 1.1, PAIR = 1, PAUSE = 4, clamp = v => Math.min(1, Math.max(0, v));
  const strength = held => clamp((held - FROM) / (FULL - FROM)); // How far it is wound up after so long.
  const big = r => r === 'boss' || r === 'elite' || r === 'raid';
  function extend(Realm) {
    return class extends Realm {
      tickHero(p, dt) {
        super.tickHero(p, dt);
        const free = this.alive(p) && !p.attack && !(p.air > .05) && !(p.stun > 0) && !(p.dashTime > 0) && !p.leap && !p.beam && !p.boat && !p.airMove;
        if (!free) { p.wound1 = 0; return; } if (p.slapHeld) { p.wound1 = Math.min(FULL, (p.wound1 || 0) + dt); p.woundAt = this.time; } else if (this.time - (p.woundAt ?? -9) > KEEP) p.wound1 = 0;
      }
      startMove(p, name) {
        const k = name === 'slap' ? strength(p.wound1 || 0) : 0, ok = super.startMove(p, name); if (ok) p.bigSlap = 0;
        if (ok && k >= LEAST && p.attack === 'slap') { p.wound1 = 0; p.bigSlap = k; p.combo = 2; Object.assign(p, { duration: .52, attackTime: .52, contactTime: .15 }); }
        return ok;
      }
      resolve(p) {
        const k = p.attack === 'slap' && p.bigSlap || 0, due = k && !p.struck && p.duration - p.attackTime + 1e-6 >= p.contactTime; if (due) this.say('bigslap', p.x, p.z, { i: p.id, a: +(p.attackAim || 0).toFixed(2), k: +k.toFixed(2) });
        super.resolve(p); if (due) p.bigSlap = 0;
      }
      strike(p, m, power, o = {}) {
        if (o.slap && p.bigSlap) { power *= 1 + MORE * p.bigSlap; o = { ...o, push: (o.push || 0) * (1 + PUSH * p.bigSlap), stun: (o.stun || 0) * (1 + .6 * p.bigSlap) }; }
        const n = super.strike(p, m, power, o); if (!n || !o.slap || !o.heavy || m.hp <= 0 || !big(m.rank)) return n;
        const w = m.pairHit; if (w && w.i !== p.id && this.time - w.t <= PAIR && !(m.pairAt > this.time)) {
          m.pairAt = this.time + PAUSE; m.pairHit = null; const q = this.players.get(w.i); this.say('teamslap', m.x, m.z, { i: p.id, j: w.i, m: m.id, y: +(Math.min(4.2, m.size) * .9).toFixed(1) });
          this.after(.06, () => { for (const one of [p, q]) if (one && this.alive(one) && m.hp > 0) super.strike(one, m, 26, { push: 9, stun: .8, heavy: true, basic: true }); });
        } else m.pairHit = { i: p.id, t: this.time };
        return n;
      }
    };
  }
  return Object.freeze({ extend, strength, FROM, FULL, LEAST, PAIR, PAUSE });
})();
