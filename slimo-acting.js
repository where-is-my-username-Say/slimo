'use strict';
// How slimes move. Pure functions of time: no drawing and no rules, so a pose can never change a fight.
// slimo-game.js uses them for the big slimes and the crowd, slimo-land-view.js for monsters, slimo-city.js for citizens.
// Loads before slimo-game.js. acting.test.mjs tests it.
globalThis.SlimoActing = (() => {
  const TAU = Math.PI * 2, clamp = (v, a, b) => v < a ? a : v > b ? b : v, part = (v, a, b) => clamp((v - a) / (b - a), 0, 1), ease = (v, a = 0, b = 1) => { v = part(v, a, b); return v * v * (3 - 2 * v); }, bell = (v, a, b) => { v = part(v, a, b); return Math.sin(v * Math.PI) ** 2; };

  // ------------------------------------------------------------ hopping
  // One hop is one cycle: it lands and spreads, gathers itself, pushes off long and thin, flies a true arc and reaches down again.
  // Every curve runs through its points without ever stopping on one, so nothing looks like a row of poses. [part of the cycle, value]
  const loop = points => { const n = points.length; return u => { let i = 0; while (i < n - 1 && points[i + 1][0] <= u) i++; const at = k => { const p = points[(k % n + n) % n], turn = Math.floor(k / n); return [p[0] + turn, p[1]]; }, [t0, a] = at(i - 1), [t1, b] = at(i), [t2, c] = at(i + 1), [t3, d] = at(i + 2), w = t2 - t1, f = (u - t1) / w, m = (c - a) / (t2 - t0) * w, q = (d - b) / (t3 - t1) * w, g = f * f, h = g * f; return (2 * h - 3 * g + 1) * b + (h - 2 * g + f) * m + (3 * g - 2 * h) * c + (h - g) * q; }; };
  const TOUCH = .30, STRETCH = loop([[0, .05], [.09, -.25], [.20, -.11], [.31, .19], [.44, .12], [.63, -.07], [.82, .04], [.94, .13]]), PITCH = loop([[0, -.04], [.10, -.03], [.20, .10], [.31, .17], [.47, .07], [.66, 0], [.86, -.08]]);
  // The foot of the body, separately: wide when it lands, drawn in behind it in the air.
  const SPREAD = loop([[0, .02], [.09, .36], [.20, .20], [.32, -.14], [.48, -.22], [.66, -.05], [.86, -.14]]);
  function gait(phase, speed) {
    const u = phase - Math.floor(phase), k = clamp(speed, 0, 1.15), f = part(u, TOUCH, 1);
    return { y: u < TOUCH ? 0 : 1.88 * f * (1 - f) * k, stretch: 1 + (k && STRETCH(u) * k), pitch: k && PITCH(u) * k, spread: k && SPREAD(u) * k, along: k && .13 * Math.sin(TAU * (u - .58)) * k, ground: u < TOUCH };
  }
  // Hops a second. Faster slimes hop further more than they hop quicker.
  const cadence = speed => 1.35 + clamp(speed, 0, 1.25) * 1.75;

  // ------------------------------------------------------------ in the air
  const JUMP = 6.4 * Math.sqrt(3);
  // How far through an ordinary jump, 0 to 1, from the upward speed alone.
  const flight = vy => clamp((JUMP - (vy || 0)) / (2 * JUMP), 0, 1);
  // Long going up, round at the top with the arms thrown out, long again coming down.
  function air(vy) { const u = flight(vy), top = bell(u, .22, .78); return { stretch: 1 + .10 * (1 - top) - .10 * top, pitch: -.20 * (1 - ease(u, .1, .5)) + .16 * ease(u, .55, .95), arms: .25 + .75 * top }; }
  // A somersault for jumps taken at a run. Starts and ends upright.
  const somersault = vy => TAU * ease(flight(vy), .14, .80);

  // ------------------------------------------------------------ dodge: pulls itself round like a ball and rolls once
  const DASH = .268;
  function roll(dashTime) { const u = clamp(1 - dashTime / DASH, 0, 1), tuck = bell(u, -.25, 1.25); return { angle: TAU * ease(u), stretch: 1 + .17 * tuck, lift: .22 * bell(u, 0, 1) }; }
  // Turning round the middle of the body instead of the feet: how far the feet have to move.
  const pivot = (angle, middle) => [middle * (1 - Math.cos(angle)), -middle * Math.sin(angle)];

  // ------------------------------------------------------------ standing about
  // Every few seconds something small. Which one depends only on the time and the slime, so it looks the same everywhere.
  const ACTS = { look: 2.6, wiggle: 1.3, hop: 1.0, yawn: 2.4, stretch: 1.9, giggle: 1.1, spin: .95 }, IDLE = ['look', 'wiggle', 'look', 'yawn', 'hop', 'look', 'stretch'], EVERY = 5.5;
  const rest = () => ({ y: 0, stretch: 1, pitch: 0, roll: 0, yaw: 0, arms: 0, look: 0, lids: 0, mouth: 0, spread: 0 });
  // A body that was pushed swings back and comes to rest: size, seconds since the push, swings a second, how fast it calms.
  const ring = (size, age, hz = 2.6, calm = 6.5) => age < 0 || age > 2 ? 0 : size * Math.exp(-age * calm) * Math.cos(age * hz * TAU);
  function act(name, t) {
    const p = rest(), long = ACTS[name]; if (!long || !(t >= 0) || t >= long) return p; const u = t / long, soft = ease(u, 0, .14) * (1 - ease(u, .86, 1));
    if (name === 'look') { const side = ease(u, .08, .2) * (1 - ease(u, .40, .54)) - ease(u, .40, .54) * (1 - ease(u, .82, .96)); p.look = side; p.yaw = side * .34; p.roll = side * -.05; p.stretch = 1 + .05 * soft; p.lids = Math.max(bell(u, .36, .5), bell(u, .8, .92)) * .9; }
    else if (name === 'wiggle') { const s = Math.sin(t * 19) * soft; p.roll = s * .13; p.yaw = s * .1; p.stretch = 1 - .07 * soft; p.arms = .3 * soft; p.spread = .16 * soft; }
    else if (name === 'hop') { const sink = bell(u, 0, .34), up = part(u, .26, .72), land = bell(u, .72, 1); p.y = Math.sin(up * Math.PI) * .55; p.stretch = 1 - .24 * sink + .16 * bell(u, .22, .5) - .22 * land; p.arms = Math.sin(up * Math.PI) * .9; p.spread = .3 * sink - .25 * bell(u, .24, .7) + .36 * land; }
    else if (name === 'yawn') { const open = bell(u, .12, .86); p.stretch = 1 + .15 * open - .12 * bell(u, .84, 1); p.pitch = -.15 * open; p.arms = .85 * open; p.lids = .85 * open; p.mouth = open; p.spread = -.12 * open; }
    else if (name === 'stretch') { const lean = Math.sin(u * TAU) * soft; p.roll = lean * .2; p.stretch = 1 + .12 * bell(u, .05, .95); p.arms = .65 * soft; p.lids = .5 * soft; }
    else if (name === 'giggle') { const shake = Math.sin(t * 26) * soft; p.y = Math.abs(shake) * .1; p.stretch = 1 + shake * .09; p.roll = Math.sin(t * 13) * .08 * soft; p.lids = soft; p.mouth = .55 * soft; p.arms = .35 * soft; }
    else if (name === 'spin') { p.yaw = TAU * ease(u, .12, .84); p.y = Math.sin(part(u, .12, .84) * Math.PI) * .6; p.stretch = 1 - .2 * bell(u, 0, .2) + .1 * bell(u, .15, .7) - .2 * bell(u, .82, 1); p.arms = bell(u, .1, .9); p.spread = .3 * bell(u, 0, .2) - .22 * bell(u, .15, .8) + .34 * bell(u, .82, 1); }
    return p;
  }
  // still: seconds since it last did anything.
  function idle(time, seed, still) {
    const wait = clamp((still - 1.6) / .5, 0, 1); if (!wait) return rest(); const at = time + seed * 2.37, n = Math.floor(at / EVERY), name = IDLE[(Math.imul(n + seed * 5, 7919) >>> 3) % IDLE.length], start = n * EVERY - seed * 2.37;
    return start < time - still + 1.6 ? rest() : act(name, time - start); // Never begins in the middle of one.
  }
  // Breathing, always there: in a little quicker than out.
  const breath = (time, seed = 0) => { const s = Math.sin(time * 2.5 + seed * 2); return (s + .28 * Math.sin(time * 5 + seed * 4 + .6)) * .024; };

  // ------------------------------------------------------------ poses held for a photo
  const POSES = {
    smile: () => ({}), wave: t => ({ arms: .15, wave: .9 + Math.sin(t * 9) * .28, roll: Math.sin(t * 4.5) * .05 }), cheer: t => ({ arms: 1.1, stretch: 1.12, mouth: .7, y: Math.abs(Math.sin(t * 5)) * .16 }), leap: () => ({ y: 1.15, stretch: 1.16, pitch: -.12, arms: 1.15, mouth: .8 }),
    sit: () => ({ stretch: .68, arms: -.22, lids: .3 }), cool: () => ({ roll: .13, yaw: .22, stretch: 1.04, lids: .42, arms: .1 }), sleepy: t => ({ stretch: .84 + Math.sin(t * 1.7) * .03, lids: 1, roll: .1, arms: -.15 }), silly: t => ({ roll: Math.sin(t * 14) * .13, stretch: 1 + Math.sin(t * 17) * .08, mouth: 1, arms: .7 })
  };
  const hold = (name, t) => ({ ...rest(), wave: 0, ...(Object.hasOwn(POSES, name) ? POSES[name](t) : {}) });

  // ------------------------------------------------------------ all of it together, for one slime
  // m keeps the memory between frames, p is where it is and what it does. calm: reduced motion.
  function body(m, p, dt, time, seed, calm, posed) {
    const a = m.acting ||= { phase: 0, amount: 0, still: 0, vx: 0, vz: 0, push: 0, lean: 0, bank: 0, flip: false, was: 0, name: '', at: 0, spin: 0, land: -9, hard: 0, took: -9, dashed: false, ball: 0, foot: [0, 0, 0, 0] }, flat = Math.hypot(p.vx || 0, p.vz || 0), dash = p.dashTime > 0, busy = !!p.attack || p.stun > .03 || dash || p.air > .02 || !!p.emote, speed = clamp(flat / 7.5, 0, 1.25), out = { ...rest(), wave: 0, rollAngle: 0, landed: false, ball: 0, dragX: 0, dragZ: 0, along: 0 };
    if (posed) { Object.assign(out, hold(posed, time)); if (calm) out.y = Math.min(out.y, .4); return out; }
    a.still = busy || speed > .06 ? 0 : a.still + dt;
    // Hopping. The phase waits on the ground while standing, so every walk starts with a push.
    const grounded = !(p.air > .02) && !dash; a.amount += ((grounded ? speed : 0) - a.amount) * (1 - Math.exp(-dt * (speed > a.amount ? 16 : 11)));
    const before = a.phase; if (speed > .06 && grounded) a.phase += dt * cadence(speed); else if (a.amount < .04) a.phase = .1; else a.phase = Math.min(Math.floor(a.phase) + 1.1, a.phase + dt * cadence(.8));
    out.landed = grounded && a.amount > .5 && Math.floor(before) !== Math.floor(a.phase);
    const g = gait(a.phase, a.amount * (p.attack ? .35 : 1)), k = calm ? .3 : 1; out.y = g.y * k; out.stretch = 1 + (g.stretch - 1) * k; out.pitch = g.pitch * k; out.spread = g.spread * k; out.along = calm ? 0 : g.along;
    // Leaning: forward when it speeds up, back when it brakes, into the bend when it turns.
    if (dt > 1e-4) {
      const s = Math.sin(m.yaw || 0), c = Math.cos(m.yaw || 0), ax = clamp((p.vx - a.vx) / dt, -60, 60), az = clamp((p.vz - a.vz) / dt, -60, 60), soft = 1 - Math.exp(-dt * 11); a.vx = p.vx; a.vz = p.vz;
      const forward = p.vx * s + p.vz * c, side = p.vx * c - p.vz * s; a.push += ((grounded ? clamp((ax * s + az * c) * .010, -.26, .20) : 0) - a.push) * soft; a.lean += ((grounded ? clamp(forward / 7.5, -1, 1) * .09 : 0) - a.lean) * soft; a.bank += ((grounded ? clamp(side / 7.5, -1, 1) * -.13 - clamp((ax * c - az * s) * .006, -.16, .16) : 0) - a.bank) * soft;
    }
    if (!calm) { out.pitch += a.push + a.lean; out.roll += a.bank; }
    // The foot hangs on a soft spring: it trails when the slime runs, swings wide in a bend and slides on for a moment when it stops.
    { const s = Math.sin(m.yaw || 0), c = Math.cos(m.yaw || 0), wantX = -(p.vx * c - p.vz * s) * .034, wantZ = -(p.vx * s + p.vz * c) * .034, f = a.foot, W = 15.5; for (let left = Math.min(dt, .1); left > 1e-6; left -= 1 / 120) { const h = Math.min(1 / 120, left); f[2] += ((wantX - f[0]) * W * W - f[2] * W * .62) * h; f[3] += ((wantZ - f[1]) * W * W - f[3] * W * .62) * h; f[0] = clamp(f[0] + f[2] * h, -.42, .42); f[1] = clamp(f[1] + f[3] * h, -.42, .42); } if (!calm) { out.dragX = f[0]; out.dragZ = f[1]; } }
    // Jumps.
    if (p.air > .02 && a.was <= .02) a.flip = speed > .55 && (p.vy || 0) > JUMP * .6 && !dash; if (!(p.air > .02) || p.airMove || p.suplexTime > 0 || p.attack || p.stun > 0) a.flip = false;
    if (p.air > .02 && a.was <= .02) a.took = time; if (!(p.air > .02) && a.was > .02) { a.land = time; a.hard = clamp(-(a.fall || 0) / JUMP, .35, 1.1); } if (p.air > .02) a.fall = p.vy || 0; a.was = p.air || 0;
    if (a.dashed && !dash) { a.land = time; a.hard = .55; } a.dashed = dash;
    if (!calm) { out.spread += ring(.46 * a.hard, time - a.land) - .24 * Math.exp(-Math.max(0, time - a.took) * 4.5) * (p.air > .02 ? 1 : 0); out.stretch *= 1 + .16 * Math.exp(-Math.max(0, time - a.took) * 6) * (p.air > .02 ? 1 : 0); }
    if (p.air > .02 && !p.airMove && !(p.suplexTime > 0) && !calm) { const f = air(p.vy); out.stretch *= f.stretch; out.arms += f.arms * (a.flip ? .3 : 1); if (a.flip) a.spin = somersault(p.vy); else out.pitch += f.pitch; }
    // In the air and in a roll the flat foot pulls in until the whole slime is one round drop.
    { const round = calm ? 0 : dash ? 1 : a.flip ? .95 : p.air > .02 && !p.airMove ? .34 + .56 * bell(flight(p.vy), .1, .95) : 0; a.ball += (round - a.ball) * (1 - Math.exp(-dt * (round > a.ball ? 26 : 17))); out.ball = a.ball < .004 ? 0 : a.ball; out.dragX *= 1 - a.ball; out.dragZ *= 1 - a.ball; }
    if (!a.flip && a.spin) { const end = a.spin > Math.PI ? TAU : 0; a.spin += (end - a.spin) * (1 - Math.exp(-dt * 22)); if (Math.abs(end - a.spin) < .03 || calm) a.spin = 0; } // Broken off: turns on to the nearest upright.
    out.rollAngle = a.spin % TAU;
    // The dodge rolls the way it goes: head first, over the back, or over a side.
    if (dash && !calm) { const s = Math.sin(m.yaw || 0), c = Math.cos(m.yaw || 0), forward = p.vx * s + p.vz * c, side = p.vx * c - p.vz * s, r = roll(p.dashTime); out.stretch *= r.stretch; out.y += r.lift; out.rollAngle = 0; if (Math.abs(forward) >= Math.abs(side)) out.rollAngle = r.angle * (forward < 0 ? -1 : 1); else out.sideAngle = r.angle * (side > 0 ? -1 : 1); out.arms -= .3; }
    // Standing about, or something it was asked to do.
    if (a.name && (busy || speed > .06 || time - a.at > ACTS[a.name] || time < a.at)) a.name = '';
    const q = calm ? null : a.name ? act(a.name, time - a.at) : idle(time, seed, a.still);
    if (q) { out.y += q.y; out.stretch *= q.stretch; for (const key of ['pitch', 'roll', 'yaw', 'arms', 'look', 'lids', 'mouth', 'spread']) out[key] += q[key]; }
    return out;
  }
  function play(m, name, time) { if (!ACTS[name]) return false; const a = m.acting; if (!a) return false; a.name = name; a.at = time; return true; }
  return Object.freeze({ gait, cadence, flight, air, somersault, roll, pivot, act, idle, breath, ring, hold, body, play, rest, ACTS, POSES, JUMP, DASH, ease });
})();
