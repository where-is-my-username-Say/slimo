'use strict';
// Teleport to a friend, and where you begin. Who has been to the Farlands begins there, at the last place he knew (off in Options, Game); a friend who may go
// there begins beside the one who is out there. Places on the map had this already: travel() in slimo-realm.js, slimo-seas.js, slimo-farzone.js. Rules only.
// The list you tap: slimo-teleport-ui.js. Loads after slimo-bigslap.js and before slimo-realm.js.
globalThis.SlimoTeleport = (() => {
  const Z = () => globalThis.SlimoFarzone, far = x => !!Z()?.zone(x), begins = f => !!f && !f.in && !f.home && f.seen > 0;
  function extend(Realm) {
    return class extends Realm {
      // Beside somebody: on ground that can be walked, never into a fight ring, and only out to the Farlands if he knows the way himself.
      beside(p, q) { const F = Z(); for (let i = 0; i < 16; i++) { const a = i * 2.4, d = 2.2 + i * .3, x = q.x + Math.sin(a) * d, z = q.z + Math.cos(a) * d; if (globalThis.SlimoWorld.isPositionWalkable(x, z, .8)) return { x, z }; } return far(q.x) ? F.nearest(q.x, q.z, .8) : globalThis.SlimoWorld.nearestWalkable(q.x, q.z, .8); }
      toFriend(p, id) {
        const q = this.players.get(id), no = why => this.tell(p, { t: 'nope', why }); if (!q || q === p || !q.joined) return no('Your friend is not here any more.'); if (!this.alive(p)) return; if (p.jet) return no('Land first.'); if (p.boat || p.aboard || p.lent || p.out) return no('Step onto land first.'); if (p.job) return no('Not while you carry an order.');
        if (p.trial || p.farGo || p.farTrip || p.ride !== undefined || this.time - (p.lastHit ?? -10) < 4) return no('Not while you are fighting.'); if (!this.alive(q)) return no(q.name + ' has just been beaten.'); if (q.jet || q.boat || q.aboard || q.ride !== undefined || q.x < -20000) return no(q.name + ' is on the way somewhere. Wait until your friend stands on land.'); if (q.trial) return no(q.name + ' is in a boss fight.');
        if (far(q.x) && !Z().may(p.hero)) return no('You do not know the way to the Farlands yet.'); const at = this.beside(p, q), was = far(p.x); this.say('poof', p.x, p.z, {}); Object.assign(p, { x: at.x, z: at.z, vx: 0, vz: 0, kx: 0, kz: 0, air: 0, vy: 0, inv: 1.5 }); p.r = p.aim = Math.atan2(q.x - at.x, q.z - at.z); this.clones = this.clones.filter(c => c.owner !== p.id);
        if (far(p.x) && p.hero.fl) { const f = p.hero.fl; if (!f.in) { f.in = 1; f.op++; f.v = ''; } this.farTell(p, was ? 'keep' : 'in'); } else if (was) this.farOut(p); this.say('arrive', p.x, p.z, { i: p.id }); this.tell(p, { t: 'moved', aim: p.r, name: q.name });
      }
      travel(p, to) { const m = /^p(\d+)$/.exec(String(to)); return m ? this.toFriend(p, Number(m[1])) : super.travel(p, to); }
      comeIn(p) {
        const f = p.hero?.fl, F = Z(); if (!f || !F?.may(p.hero)) return super.comeIn(p); const host = p.id > 1 ? this.players.get(1) : null;
        if (host && host.joined) { if (far(host.x) && !host.jet && !host.boat && !host.aboard && F.on) { const at = this.beside(p, host); if (!f.in) { f.in = 1; f.op++; f.v = ''; } p.farWait = 0; Object.assign(p, { x: at.x, z: at.z, vx: 0, vz: 0, kx: 0, kz: 0, air: 0, vy: 0, boat: false, inv: 2 }); this.tell(p, { t: 'moved', aim: p.r || 0, name: host.name }); this.farTell(p); return true; } return super.comeIn(p); }
        if (begins(f)) { f.in = 1; f.op++; f.v = ''; delete f.x; delete f.z; } return super.comeIn(p);
      }
    };
  }
  return Object.freeze({ extend, begins });
})();
