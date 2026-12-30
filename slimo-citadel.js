'use strict';
// Who guards the palace. A fence runs across the court; behind it nobody may be but the army. Twelve tanks stand there: they look at you, and when you do not go they shoot. One shell takes
// 10,000 health, whatever you wear: whoever has less is gone. Where it comes down is marked, and you have a moment to dash away. Rules only (citadel.test.mjs), where things stand
// is told by slimo-capital.js. The rockets, bombs and pianos of slimo-farhand.js can break a tank; after a while a new one stands there. Whoever hits one is shot at outside the fence too, the picture is slimo-citadel-view.js. Loads after slimo-farzone.js, before slimo-realm.js.
globalThis.SlimoCitadel = (() => {
  const K = globalThis.SlimoCapital, Z = globalThis.SlimoFarzone, hyp = Math.hypot, POWER = 10000, AIM = 2.6, EVERY = 1.5, LOAD = 5, FLY = .95, BLAST = 4.4, REACH = 190, HULL = 3, BACK = 150, ANGRY = 9;
  const TANKS = K.TANKS.map(([x, z, yaw], n) => ({ n, x: K.X + x, z: K.Z + z, yaw })), shut = (X, Zz) => hyp(X - K.X, Zz - K.Z) < K.TERRACE - 4 && Zz < K.Z + K.FENCE - 1.5;
  // Do the halls stand between a tank and you?
  const sees = (t, X, Zz) => { const d = hyp(X - t.x, Zz - t.z), n = Math.ceil(d / 3); for (let i = 1; i < n; i++) { const x = t.x + (X - t.x) * i / n - K.X, z = t.z + (Zz - t.z) * i / n - K.Z; if (K.HALLS.some(([a, b, w, , e]) => Math.abs(x - a) < w / 2 && Math.abs(z - b) < e / 2)) return false; } return true; };
  const extend = Base => class extends Base {
    tick(dt, now) {
      super.tick(dt, now); if (!Z.on) return; const T = this.tanks ||= { ready: TANKS.map(() => 0), shells: [], hull: TANKS.map(() => HULL), dead: TANKS.map(() => 0) }; T.dead.forEach((t, n) => { if (t && this.time >= t) { T.dead[n] = 0; T.hull[n] = HULL; } });
      for (const p of this.players.values()) { if (!Z.zone(p.x)) { p.tankT = 0; continue; } const [X, Zz] = Z.local(p.x, p.z), there = p.joined && this.alive(p) && !p.jet && !p.boat && p.ride === undefined && (shut(X, Zz) || this.time < (p.tankMad || 0)); p.tankT = there ? (p.tankT || 0) + dt : Math.max(0, (p.tankT || 0) - dt * 2); if (!there || p.tankT < AIM || this.time < (p.tankAt || 0)) continue;
        let best = null, b = REACH; for (const t of TANKS) { const d = hyp(t.x - X, t.z - Zz); if (d > 7 && d < b && !T.dead[t.n] && T.ready[t.n] <= this.time && sees(t, X, Zz)) { b = d; best = t; } } if (!best) continue;
        T.ready[best.n] = this.time + LOAD; p.tankAt = this.time + EVERY; T.shells.push({ x: p.x, z: p.z, at: this.time + FLY }); this.say('tank', p.x, p.z, { i: p.id, n: best.n, s: FLY }); }
      for (let i = T.shells.length - 1; i >= 0; i--) { const s = T.shells[i]; if (this.time < s.at) continue; T.shells.splice(i, 1); this.say('tankhit', s.x, s.z, { r: BLAST }); for (const p of this.players.values()) if (p.joined && !p.jet && !p.boat && p.ride === undefined && hyp(p.x - s.x, p.z - s.z) < BLAST) this.wound(p, POWER, { x: s.x + .01, z: s.z }, { pure: true, push: 11, launch: true }); }
    }
    tanksNear(x, z, r) { if (!Z.on || !Z.zone(x) || !this.tanks) return []; const [X, Zz] = Z.local(x, z); return TANKS.filter(t => !this.tanks.dead[t.n] && hyp(t.x - X, t.z - Zz) < r + 3).map(t => ({ ...Z.world(t.x, t.z), tank: true, n: t.n, id: 'tank' + t.n })); }
    hitTanks(p, x, z, r, much) { const T = this.tanks; for (const t of this.tanksNear(x, z, r)) { T.hull[t.n] -= much; p.tankMad = this.time + ANGRY; p.tankT = Math.max(p.tankT || 0, AIM - 1); if (T.hull[t.n] > .001) { this.say('tankhurt', t.x, t.z, { i: p.id, n: t.n, k: +(T.hull[t.n] / HULL).toFixed(2) }); continue; } T.dead[t.n] = this.time + BACK; this.say('tankdown', t.x, t.z, { i: p.id, n: t.n }); this.drop(p, t.x + (p.x > t.x ? 5 : -5), t.z, 2600, 'elite'); } }
    view(p) { const v = super.view(p); if (this.tanks && Z.on && Z.zone(p.x)) { let m = 0; this.tanks.dead.forEach((t, n) => { if (t) m |= 1 << n; }); if (m) v.td = m; } return v; }
  };
  return Object.freeze({ TANKS, HULL, BACK, POWER, AIM, FLY, BLAST, shut, sees, extend });
})();
