'use strict';
// Pip, the lost chick: how old she is, what is saved of her, how she thinks and how she moves. Your chicken was stolen, and this is her child: you find her
// where the thief got away. She walks with you, hides on your head, finds small things in the ground and grows up by what the two of you do together.
// She never fights and nothing can hurt her. Pictures, sounds and where she is: slimo-chick-ui.js. Bodies: sculpt/make-chick.mjs. Needs nothing else.
globalThis.SlimoChick = (() => {
  const S = Math.sin, C = Math.cos, hyp = Math.hypot, clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, whole = (v, top) => Number.isFinite(v) ? Math.floor(clamp(v, 0, top)) : 0, turn = (a, b) => { const d = (b - a) % (Math.PI * 2); return d > Math.PI ? d - Math.PI * 2 : d < -Math.PI ? d + Math.PI * 2 : d; };
  const NAME = 'Pip', STAGES = [{ at: 0, kind: 'chick-a', s: .88, name: 'Chick' }, { at: 60, kind: 'chick-b', s: .95, name: 'Young hen' }, { at: 220, kind: 'chick-c', s: 1.02, name: 'Hen' }, { at: 600, kind: 'chick-d', s: 1.12, name: 'Golden hen' }], TOP = 99999;
  // What makes her older: things you do together, never waiting.
  const XP = { find: 6, land: 10, boss: 4, newboss: 14, walk: 1 }, WALK = 120, SPOT = { x: 64.6, z: 2.6, yaw: -1.9 }, FIND = { first: 45, least: 200, most: 360, near: 9, far: 17 };
  const stage = xp => { let n = 0; for (let i = 0; i < STAGES.length; i++) if (xp >= STAGES[i].at) n = i; return n; };
  const clean = raw => raw && typeof raw === 'object' && whole(raw.on, 1) ? { on: 1, xp: whole(raw.xp, TOP), finds: whole(raw.finds, TOP), walk: whole(raw.walk, 1e9), seen: Array.isArray(raw.seen) ? [...new Set(raw.seen.filter(q => typeof q === 'string' && /^[a-z][a-z0-9-]{1,23}$/.test(q)))].slice(0, 160) : [], ...(globalThis.SlimoHappen?.cleanHats(raw) || {}) } : null;
  const mark = raw => raw?.on ? stage(raw.xp || 0) + 1 + 10 * ((globalThis.SlimoHappen?.hatIds.indexOf(raw.hat) ?? -1) + 1) : 0; // 0 none, 1 to 4 how old, the tens are her hat: what others get to know.
  const pay = level => 20 + Math.min(250, level) * 3;

  // ------------------------------------------------------------ how she thinks. w: what is around her, see look() in slimo-chick-ui.js.
  // follow, idle, explore, rest, ride (on your head, frightened or tired or because you are fast), seek (runs to something in the ground), show (stands there and calls)
  class Mind {
    constructor(x, z, rnd = Math.random) { Object.assign(this, { x, z, y: 0, yaw: 0, state: 'follow', t: 0, still: 0, fast: 0, calm: 0, v: 0, p: 0, g: 0, hop: 0, from: null, goal: null, nod: 0, peck: 0, sleep: 0, fear: 0, joy: 0, cry: 0, wait: 0, look: 0, side: 1, rnd }); }
    go(state) { if (this.state === state) return; this.last = this.state; this.state = state; this.t = 0; this.goal = null; }
    get up() { return this.state === 'ride'; }
    // Reasons to sit on your head, the strongest first.
    why(w) { return w.afloat ? 'sea' : w.boss ? 'boss' : w.danger < 7 ? 'danger' : w.rain > .3 ? 'rain' : this.fast > 1.1 ? 'fast' : ''; }
    leap(x, y, z, len = .42) { this.from = { x: this.x, y: this.y, z: this.z }; this.hop = len; this.len = len; }
    step(dt, w) {
      const q = this, dx = w.x - q.x, dz = w.z - q.z, far = hyp(dx, dz); q.t += dt; q.still = w.speed < .6 ? q.still + dt : 0; q.fast = w.speed > 9.5 ? q.fast + dt : Math.max(0, q.fast - dt * 2); q.joy = Math.max(0, q.joy - dt); q.cry = Math.max(0, q.cry - dt); if (w.joy) q.joy = Math.max(q.joy, 1.6); if (w.dance) q.joy = Math.max(q.joy, .3);
      const why = q.why(w); q.reason = why; q.fear += ((why === 'boss' || why === 'danger' ? 1 : 0) - q.fear) * Math.min(1, dt * 4); q.calm = why ? 0 : q.calm + dt;
      if (q.state !== 'ride' && (far > 26 || w.jump)) { q.x = w.x - S(w.yaw) * 1.6; q.z = w.z - C(w.yaw) * 1.6; q.y = 0; q.hop = 0; q.go('follow'); return; } // You travelled: she is there too.
      if (q.state === 'ride') { this.ride(dt, w, why); return; }
      if (why && q.state !== 'ride') { q.go('ride'); q.leap(); return; }
      if (w.find && q.state !== 'seek' && q.state !== 'show') { q.go('seek'); q.cry = .8; }
      if (!w.find && (q.state === 'seek' || q.state === 'show')) q.go('follow');
      let tx = q.x, tz = q.z, want = 0, face = null;
      if (q.state === 'seek') { const f = w.find, d = hyp(f.x - q.x, f.z - q.z); if (d < .55) q.go('show'); else if (far > 15) { face = Math.atan2(dx, dz); if (q.cry <= 0) q.cry = 1.3; } else { tx = f.x; tz = f.z; want = 7.2; } }
      else if (q.state === 'show') { face = Math.atan2(dx, dz); q.peck = q.t % 2.2 < 1 ? 1 : 0; if (q.peck) face = null; else if (q.cry <= 0) q.cry = .7; }
      else if (far > (q.state === 'follow' ? 3.2 : 5.5) || q.state === 'follow') { // Beside you and a little in front, where you can see her.
        if (q.state !== 'follow') q.go('follow'); if (q.still > .5 && far < 2.4) { q.go('idle'); q.side = q.rnd() < .5 ? -1 : 1; } else { const a = w.yaw + 1.35 * q.side, k = 2.0, ahead = Math.min(.9, w.speed * .1); tx = w.x + S(a) * k + S(w.yaw) * ahead; tz = w.z + C(a) * k + C(w.yaw) * ahead; const d = hyp(tx - q.x, tz - q.z); want = d > .12 ? Math.min(14, w.speed * .92 + d * 3.2) : w.speed; } }
      else if (q.state === 'idle') { face = Math.atan2(dx, dz); q.look = S(q.t * .8) * .7; if (w.speed > .6) q.go('follow'); else if (q.t > 3.5 + (q.wait || 0)) { if (q.still > 24 || w.night && q.still > 9) q.go('rest'); else { q.go('explore'); this.pick(w); } } }
      else if (q.state === 'explore') { if (w.speed > .6 && far > 3.2) q.go('follow'); else if (!q.goal || q.t > 7) { q.go('idle'); q.wait = q.rnd() * 2; } else { const d = hyp(q.goal.x - q.x, q.goal.z - q.z); if (d > .3) { tx = q.goal.x; tz = q.goal.z; want = 2.1; } else { q.goal.at = (q.goal.at || 0) + dt; q.peck = q.goal.at % 1 < .62 ? 1 : 0; if (q.goal.at > 2.1) { q.peck = 0; q.go('idle'); q.wait = q.rnd() * 2; } } } }
      else if (q.state === 'rest') { if (w.speed > .6) q.go('follow'); else if (far > 1.75) { tx = w.x; tz = w.z; want = 1.7; } else face = w.yaw; }
      if (q.state !== 'explore' && q.state !== 'show') q.peck = 0; q.sleep += ((q.state === 'rest' && !want ? 1 : 0) - q.sleep) * Math.min(1, dt * 1.6);
      const ax = tx - q.x, az = tz - q.z, l = hyp(ax, az); if (want && l > .04) { face = Math.atan2(ax, az); const v = q.v += (want - q.v) * Math.min(1, dt * 9), d = Math.min(l, v * dt), nx = q.x + ax / l * d, nz = q.z + az / l * d; const ox = q.x, oz = q.z; if (!w.free || w.free(nx, nz)) { q.x = nx; q.z = nz; } else if (w.free(nx, q.z)) q.x = nx; else if (w.free(q.x, nz)) q.z = nz; if (hyp(q.x - ox, q.z - oz) > d * .35) q.shut = 0; else if ((q.shut = (q.shut || 0) + dt) > 1.2) { q.shut = 0; if (q.state === 'explore') q.go('idle'); else { if (q.state === 'seek') q.gaveup = true; q.x = w.x - S(w.yaw) * 1.6; q.z = w.z - C(w.yaw) * 1.6; } } } else q.v += (0 - q.v) * Math.min(1, dt * 12);
      { const ox = q.x - w.x, oz = q.z - w.z, o = hyp(ox, oz); if (o < 1.45 && !(q.hop > 0)) { const k = Math.min(1, dt * 10) * (1.45 - o) / (o || 1); q.x += (ox || .1) * k; q.z += (oz || .1) * k; } } // Never inside you.
      if (face !== null) q.yaw += turn(q.yaw, face) * Math.min(1, dt * (want ? 13 : 5)); this.legs(dt);
      if (q.hop > 0) { q.hop -= dt; const u = clamp(1 - q.hop / q.len); q.y = Math.max(0, q.from.y * (1 - u) + S(u * Math.PI) * .5); } else q.y = q.joy > 0 ? Math.abs(S(q.joy * 9)) * .32 : 0; q.air = q.y > .02 ? 1 : 0;
    }
    // On your head: she jumps up in a bow, sits down, and comes down again when it has been quiet for a while.
    ride(dt, w, why) {
      const q = this; this.legs(dt); q.v = 0; q.peck = 0; q.sleep += ((w.night && q.still > 8 || q.still > 30 ? 1 : 0) - q.sleep) * Math.min(1, dt); if (q.hop > 0) { q.hop -= dt; const u = clamp(1 - q.hop / q.len); q.x = q.from.x + (w.x - q.from.x) * u; q.z = q.from.z + (w.z - q.from.z) * u; q.y = q.from.y + (w.top - q.from.y) * u + S(u * Math.PI) * .7; q.air = 1; q.yaw += turn(q.yaw, w.yaw) * Math.min(1, dt * 10); return; }
      q.air = 0; q.x = w.x; q.z = w.z; q.y = w.top; q.yaw += turn(q.yaw, w.yaw + S(q.t * .5) * .35 * (1 - q.fear)) * Math.min(1, dt * 12);
      if (!why && q.calm > 1.6 && w.speed < 8.5) { const a = w.yaw + 2.4 * q.side; q.go('follow'); q.leap(); if (!w.free || w.free(w.x + S(a) * 1.6, w.z + C(a) * 1.6)) { q.x = w.x + S(a) * 1.6; q.z = w.z + C(a) * 1.6; } }
    }
    pick(w) { const q = this; for (let i = 0; i < 6; i++) { const a = q.rnd() * 6.28, r = 1.4 + q.rnd() * 2.8, x = w.x + S(a) * r, z = w.z + C(a) * r; if (!w.free || w.free(x, z)) { q.goal = { x, z }; return; } } q.goal = null; }
    legs(dt) { const q = this; q.p += q.v * dt * 6.2; q.g += (clamp(q.v / 2.4) - q.g) * Math.min(1, dt * 12); q.nod += (q.peck - q.nod) * Math.min(1, dt * 14); }
  }
  // Where something lies in the ground: near you, on open ground, never the same place twice in a row.
  function hide(x, z, free, rnd = Math.random) { for (let i = 0; i < 14; i++) { const a = rnd() * 6.28, r = FIND.near + rnd() * (FIND.far - FIND.near), q = { x: x + S(a) * r, z: z + C(a) * r }; if (free(q.x, q.z, r)) return q; } return null; }
  return Object.freeze({ NAME, STAGES, XP, WALK, SPOT, FIND, stage, clean, mark, pay, Mind, hide });
})();
if (typeof module === 'object') module.exports = globalThis.SlimoChick;
