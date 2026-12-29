'use strict';
// Who guards the palace. A fence runs across the court; behind it nobody may be but the army. Twelve tanks stand there: they look at you, and when you do not go they shoot. One shell takes
// 10,000 health, whatever you wear: whoever has less is gone. Where it comes down is marked, and you have a moment to dash away. Rules only (citadel.test.mjs), where things stand
// is told by slimo-capital.js, the picture is slimo-citadel-view.js. Loads after slimo-farzone.js, before slimo-realm.js.
globalThis.SlimoCitadel = (() => {
  const K = globalThis.SlimoCapital, Z = globalThis.SlimoFarzone, hyp = Math.hypot, POWER = 10000, AIM = 2.6, EVERY = 1.5, LOAD = 5, FLY = .95, BLAST = 4.4, REACH = 190;
  const TANKS = K.TANKS.map(([x, z, yaw], n) => ({ n, x: K.X + x, z: K.Z + z, yaw })), shut = (X, Zz) => hyp(X - K.X, Zz - K.Z) < K.TERRACE - 4 && Zz < K.Z + K.FENCE - 1.5;
  // Do the halls stand between a tank and you?
  const sees = (t, X, Zz) => { const d = hyp(X - t.x, Zz - t.z), n = Math.ceil(d / 3); for (let i = 1; i < n; i++) { const x = t.x + (X - t.x) * i / n - K.X, z = t.z + (Zz - t.z) * i / n - K.Z; if (K.HALLS.some(([a, b, w, , e]) => Math.abs(x - a) < w / 2 && Math.abs(z - b) < e / 2)) return false; } return true; };
  const extend = Base => class extends Base {
    tick(dt, now) {
      super.tick(dt, now); if (!Z.on) return; const T = this.tanks ||= { ready: TANKS.map(() => 0), shells: [] };
      for (const p of this.players.values()) { if (!Z.zone(p.x)) { p.tankT = 0; continue; } const [X, Zz] = Z.local(p.x, p.z), there = p.joined && this.alive(p) && !p.jet && !p.boat && p.ride === undefined && shut(X, Zz); p.tankT = there ? (p.tankT || 0) + dt : Math.max(0, (p.tankT || 0) - dt * 2); if (!there || p.tankT < AIM || this.time < (p.tankAt || 0)) continue;
        let best = null, b = REACH; for (const t of TANKS) { const d = hyp(t.x - X, t.z - Zz); if (d > 7 && d < b && T.ready[t.n] <= this.time && sees(t, X, Zz)) { b = d; best = t; } } if (!best) continue;
        T.ready[best.n] = this.time + LOAD; p.tankAt = this.time + EVERY; T.shells.push({ x: p.x, z: p.z, at: this.time + FLY }); this.say('tank', p.x, p.z, { i: p.id, n: best.n, s: FLY }); }
      for (let i = T.shells.length - 1; i >= 0; i--) { const s = T.shells[i]; if (this.time < s.at) continue; T.shells.splice(i, 1); this.say('tankhit', s.x, s.z, { r: BLAST }); for (const p of this.players.values()) if (p.joined && !p.jet && !p.boat && p.ride === undefined && hyp(p.x - s.x, p.z - s.z) < BLAST) this.wound(p, POWER, { x: s.x + .01, z: s.z }, { pure: true, push: 11, launch: true }); }
    } };
  return Object.freeze({ TANKS, POWER, AIM, FLY, BLAST, shut, sees, extend });
})();
