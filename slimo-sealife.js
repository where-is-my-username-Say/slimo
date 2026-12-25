'use strict';
// What goes on at sea when nobody asks: trade ships on their round, fishing boats off the beaches, and where the animals are.
// Rules only; slimo-sealife-ui.js draws it. The crates that drift in the water are in slimo-seas.js, because they pay.
// Loads after slimo-world.js. sealife.test.mjs tests it.
globalThis.SlimoSeaLife = (() => {
  const W = globalThis.SlimoWorld, I = globalThis.SlimoIsles, TAU = Math.PI * 2, wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
  // Metres of open water round a place: to the coast of the old land or of any island, whichever is nearer.
  const room = (x, z) => { let d = -W.sea.coast(x, z); if (I.all !== I.list && z < globalThis.SlimoGiant.TOP) d = Math.min(d, -globalThis.SlimoGiant.coast(x, z)); for (const q of I.list) { const e = Math.hypot(x - q.x, z - q.z) - q.r * 1.12; if (e < d) d = e; } return Math.min(d, I.EDGE - 30 - Math.max(Math.abs(x), Math.abs(z))); };
  const FLEET = [
    { id: 'trader', speed: 5.2, turn: .30, want: 84, way: 1, load: 12, from: .6, name: 'The Fat Dolphin' }, { id: 'fisher', speed: 2.4, turn: .5, home: [0, 1.36] , from: 0 }, { id: 'galleon', speed: 4.6, turn: .16, want: 140, way: -1, load: 30, from: 2.4, name: 'The Golden Belly' }, { id: 'fisher', speed: 2.2, turn: .5, home: [1.72, 1.30], from: 1 },
    { id: 'sloop', speed: 6.4, turn: .42, want: 66, way: -1, load: 4, from: 4.3, name: 'The Quick Drop' }, { id: 'fisher', speed: 2.3, turn: .5, home: [-1.0, 1.42], from: 2 }, { id: 'brig', speed: 5.4, turn: .22, want: 116, way: 1, load: 20, from: 3.7, name: 'The Sour Lemon' }, { id: 'trader', speed: 5.0, turn: .28, want: 100, way: -1, load: 16, from: 5.4, name: 'The Slow Uncle' }
  ];
  function make(n) { const q = FLEET[n % FLEET.length], s = { n, ...q, v: 0, yaw: 0, t: 0, state: q.home ? 'fish' : 'sail' }; if (q.home) { const [x, z] = W.sea.at(...q.home); s.hx = x; s.hz = z; s.x = x; s.z = z; s.yaw = n; } else { let a = q.from, e = 1.3; for (let i = 0; i < 40; i++, a += .15) { for (e = 1.25; e < 1.9; e += .02) if (room(Math.sin(a) * W.x * e, Math.cos(a) * W.z * e) > q.want * .7) break; if (e < 1.9) break; } s.x = Math.sin(a) * W.x * e; s.z = Math.cos(a) * W.z * e; s.yaw = a + q.way * Math.PI / 2; } return s; }
  // Steering: along the coast at the distance it likes, away from anything that comes near, never in a jerk. avoid: other ships and you, [{ x, z, r }].
  function step(s, dt, avoid = []) {
    let want = s.yaw, speed = s.speed; s.t -= dt;
    if (s.home) { const d = Math.hypot(s.x - s.hx, s.z - s.hz); if (s.state === 'fish') { speed = .25; want = s.yaw + .05; if (s.t <= 0) { s.state = 'move'; s.t = 9 + s.n * 2 % 7; s.to = ((s.to ?? s.n) + 2.4) % TAU; } } else { want = Math.atan2(s.hx + Math.sin(s.to) * 22 - s.x, s.hz + Math.cos(s.to) * 22 - s.z); if (s.t <= 0) { s.state = 'fish'; s.t = 16 + s.n * 5 % 12; } } void d; }
    else { const E = 9, d = room(s.x, s.z), gx = room(s.x + E, s.z) - room(s.x - E, s.z), gz = room(s.x, s.z + E) - room(s.x, s.z - E), l = Math.hypot(gx, gz) || 1, ox = gx / l, oz = gz / l, k = Math.max(-1, Math.min(1, (s.want - d) / 34)); /* out from land: ox, oz. Along it: a quarter turn. */ const tx = oz * s.way, tz = -ox * s.way; want = Math.atan2(tx * (1 - Math.abs(k) * .6) + ox * k, tz * (1 - Math.abs(k) * .6) + oz * k); }
    const near = room(s.x + Math.sin(s.yaw) * 14, s.z + Math.cos(s.yaw) * 14); if (near < 16) { const E = 6, gx = room(s.x + E, s.z) - room(s.x - E, s.z), gz = room(s.x, s.z + E) - room(s.x, s.z - E); want = Math.atan2(gx, gz); speed *= .7; }
    for (const o of avoid) { const dx = s.x - o.x, dz = s.z - o.z, d = Math.hypot(dx, dz), r = (o.r || 6) + 13; if (d < r && d > .01) { const side = wrap(Math.atan2(-dx, -dz) - s.yaw); if (Math.abs(side) < 1.9) want = s.yaw + (side >= 0 ? -1 : 1) * (1.2 - d / r); if (d < r * .6 && Math.abs(side) < 1.1) speed *= .35; } }
    const turn = Math.max(-s.turn, Math.min(s.turn, wrap(want - s.yaw) * .8)); s.w = (s.w || 0) + (turn - (s.w || 0)) * Math.min(1, dt * 1.2); s.yaw = wrap(s.yaw + s.w * dt); s.v += (speed - s.v) * Math.min(1, dt * .5); s.x += Math.sin(s.yaw) * s.v * dt; s.z += Math.cos(s.yaw) * s.v * dt; return s;
  }
  return Object.freeze({ FLEET, room, make, step });
})();
