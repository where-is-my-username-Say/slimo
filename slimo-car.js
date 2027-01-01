'use strict';
// How the little boat drives on its tires. Rules only, the same for the page and for the world: both call step() for the same stick and get the same car.
// Two axles, each with grip of its own. The front wheels are turned, the tires pull the car round, and a tire can only pull as hard as the ground lets it:
// too fast into a bend on snow and it slides, wide first and then with the back. Braking puts weight on the front wheels, the engine on the back ones.
// On a player: ch where the bow points, cw how fast it turns (to the right), cs how far the wheels are turned, cf weight moving, cl how much it slides.
globalThis.SlimoCar = (() => {
  const S = Math.sin, C = Math.cos, hyp = Math.hypot, cl = (v, a, b) => v < a ? a : v > b ? b : v, wrap = a => Math.atan2(S(a), C(a)), mix = (a, b, k) => a + (b - a) * k;
  const A = 1.75, B = 1.95, L = A + B, SEAT = .72 /* you sit behind its middle */, TALL = .5, SPIN = 3.1, G = 14, H = 1 / 120;
  // Grip and drag of the ground. Winter chains help where it is white.
  const GROUND = { road: [1, .6], city: [1, .6], rail: [.9, 1.2], rock: [.85, 1], snow: [.64, 1.3], shelf: [.34, .5], lake: [.3, .4], pond: [.3, .4], marsh: [.5, 3.2], grass: [.8, 1.1], sand: [.62, 2.2] }, WHITE = new Set(['snow', 'shelf', 'lake', 'pond', 'marsh']);
  function under(x, z, tires) {
    const Z = globalThis.SlimoFarzone; let kind = 'grass', gx = 0, gz = 0;
    if (x < -9000 && x > -20000 && Z?.on) { const [X, Y] = Z.local(x, z), b = Z.deckAt?.(X, Y); kind = b || globalThis.SlimoCapital?.inside(X, Y, 0) ? 'city' : Z.F.ground(X, Y) || 'snow'; if (typeof kind !== 'string') kind = 'snow'; if (!b) { gx = (Z.height(x + 1.5, z) - Z.height(x - 1.5, z)) / 3; gz = (Z.height(x, z + 1.5) - Z.height(x, z - 1.5)) / 3; } }
    const [mu, drag] = GROUND[kind] || GROUND.snow, chain = WHITE.has(kind) ? 1 + ((tires?.grip ?? .34) - .34) * 1.05 : 1; return { kind, mu: Math.min(1, mu * chain), drag, gx: cl(gx, -.5, .5), gz: cl(gz, -.5, .5) };
  }
  const drives = p => !!(p.boat && p.tires && !p.keel && !p.swept && !p.moored);
  // What the thumb wants: forward and to the side, seen from the car. Pulled back: brakes, and then backwards.
  function wish(p, x, z) { const s = S(p.ch), c = C(p.ch); let y = x * s + z * c, r = -x * c + z * s; const n = hyp(x, z); if (n < .08) return [0, 0, 0]; if (n > 1) { y /= n; r /= n; } const turn = Math.sign(r) * Math.min(1, Math.abs(r) ** 1.25 * 1.12); return y > -.42 ? [Math.min(1, Math.max(0, y) + Math.abs(r) * .5), 0, turn] : [0, Math.min(1, -y * 1.25), turn]; }
  // How far the wheels may turn: all the way when slow, a little when fast, so the car stays near what its tires can hold.
  const lock = (v, mu) => cl(.045 + 1.45 * L * mu * G / (v * v + 62), .05, .62), sat = a => S(1.5 * Math.atan(6.5 * a));
  function step(p, x, z, dt, at = under(p.x, p.z, p.tires)) {
    if (p.ch === undefined || p.ch === null || !p.car) { p.ch = hyp(p.vx || 0, p.vz || 0) > 1 ? Math.atan2(p.vx, p.vz) : p.aim || p.r || 0; p.cw = p.cs = p.cf = p.cl = 0; p.car = true; }
    const [gas, brake, turn] = wish(p, x, z), top = (p.tires.pace || 1.45) * 7.35 * (at.kind === 'marsh' ? .7 : 1) * (p.chill > 0 ? 1 - p.chillAmount : 1), n = Math.max(1, Math.ceil(dt / H)), h = dt / n, grab = at.mu * G;
    let s = S(p.ch), c = C(p.ch), u = p.vx * s + p.vz * c, w = -p.vx * c + p.vz * s + SEAT * p.cw, q = p.cw, d = p.cs, f = p.cf, slide = 0;
    for (let i = 0; i < n; i++) {
      const v = Math.abs(u), want = turn * lock(v, at.mu), rate = (Math.abs(want) < Math.abs(d) ? 4.6 : 2.9) * h; d += cl(want - d, -rate, rate);
      // Along: engine, brakes, what rolls and blows against it, the hill.
      let a = gas * (3.4 + 3.6 * at.mu) * Math.max(0, 1 - Math.max(0, u / top) ** 2.4); if (gas && u < -.3) a = 12 * gas; if (brake) a = u > .6 ? -13 * brake : -5 * brake * Math.max(0, 1 + u / 6); a = cl(a, -grab * .95, grab * .9);
      if (!gas && !brake) a -= Math.sign(u) * Math.min(v / h * .5, 1.5 + at.drag * .9); a -= Math.sign(u) * (at.drag * .22 * Math.min(1, v) + .0035 * u * u); const hill = at.gx * s + at.gz * c; if (Math.abs(hill) > .05 && (v > .4 || gas || brake)) a -= 5.5 * hill;
      f = mix(f, cl(a, -12, 12), 1 - Math.exp(-h * 9)); const nf = cl(B / L - TALL * f / (L * G), .2, .8), used = cl(Math.abs(a) / (grab || 1), 0, 1), side = grab * Math.sqrt(1 - used * used * .55);
      // Across: each axle pulls against the way it slips.
      const sd = S(d), cd = C(d), wf = w + A * q, wr = w - B * q, sf = Math.atan2(-u * sd + wf * cd, Math.abs(u * cd + wf * sd) + .9), sr = Math.atan2(wr, v + .9), ff = -side * nf * sat(sf), fr = -side * (1 - nf) * 1.06 * sat(sr);
      let u2 = u + (a - ff * sd + 0) * h, w2 = w + (ff * cd + fr) * h, q2 = q + (A * ff * cd - B * fr) / SPIN * h; q2 *= Math.exp(-h * 1.1); slide = Math.max(slide, Math.min(1, Math.max(Math.abs(sr), Math.abs(sf) - .1) / .5 * Math.min(1, v / 5)));
      // Creeping, tires simply roll where they point.
      const k = cl((v - .8) / 3.2, 0, 1), qk = u * Math.tan(d) / L; q2 = mix(qk, q2, k); w2 = mix(B * qk, w2, k);
      const turned = q2 * h; /* the car turns under its own speed */ const ct = C(turned), st = S(turned); u = u2 * ct + w2 * st; w = w2 * ct - u2 * st; q = q2; p.ch -= turned; s = S(p.ch); c = C(p.ch);
      if (!gas && !brake && Math.abs(u) < .12) { u = 0; w *= .8; q *= .8; }
    }
    p.ch = wrap(p.ch); p.cw = q; p.cs = d; p.cf = f; p.cl = mix(p.cl || 0, slide, 1 - Math.exp(-dt * 10)); const wp = w - SEAT * q; p.vx = u * s - wp * c; p.vz = u * c + wp * s; p.on9 = at.kind; return at;
  }
  // In the water the rudder has it (slimo-isles.js). The bow is kept, so that it comes out of the water the way it was going.
  function swim(p, dt) { const v = hyp(p.vx || 0, p.vz || 0); if (p.ch === undefined || p.ch === null || !p.car) { p.ch = v > 1 ? Math.atan2(p.vx, p.vz) : p.aim || p.r || 0; p.car = true; } const was = p.ch; if (v > 1.2) p.ch = wrap(p.ch + wrap(Math.atan2(p.vx, p.vz) - p.ch) * (1 - Math.exp(-dt * 7))); p.cw = -wrap(p.ch - was) / Math.max(dt, .001); p.cs = (p.cs || 0) * Math.exp(-dt * 5); p.cf = p.cl = 0; }
  // Where something solid pushed it back, the speed into that thing is gone. Along a wall it scrapes on. x, z: where it wanted to be.
  function knock(p, x, z, dt = .016) { const dx = p.x - x, dz = p.z - z, d = hyp(dx, dz); if (d < .002 || d > 3) return 0; const nx = dx / d, nz = dz / d, v = p.vx * nx + p.vz * nz; if (v >= 0) return 0; const k = v * 1.12; p.vx -= nx * k; p.vz -= nz * k; p.vx *= .985; p.vz *= .985; const r = -(nx * -C(p.ch) + nz * S(p.ch)); p.cw = cl((p.cw || 0) * .6 - r * v * .03 * Math.sign(p.vx * S(p.ch) + p.vz * C(p.ch) || 1), -2, 2); { /* Nose against it and the engine still pushing: it turns off it, to the side you steer, or the shorter way. */ const s = S(p.ch), c = C(p.ch), into = -(s * nx + c * nz); if (into > .3 && hyp(p.vx, p.vz) < 4) { const side = Math.abs(p.cs) > .06 ? Math.sign(p.cs) : Math.sign(-nx * c + nz * s) || 1; p.ch = wrap(p.ch - side * into * 1.5 * dt); } } return -v; }
  const KEYS = ['ch', 'cw', 'cs', 'cf', 'cl', 'car', 'on9'], copy = (to, from) => { for (const k of KEYS) to[k] = from?.[k]; return to; };
  return { step, swim, knock, drives, under, wish, lock, copy, KEYS, A, B, L, SEAT };
})();
