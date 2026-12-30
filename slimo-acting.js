'use strict';
// How slimes move. Pure functions of time: no drawing and no rules, so a pose can never change a fight.
// slimo-game.js uses them for the big slimes and the crowd, slimo-films.js for the films.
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
  // Hops a second, for the films. Faster slimes hop further more than they hop quicker.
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
  const ACTS = { look: 2.6, wiggle: 1.3, hop: 1.0, yawn: 2.4, stretch: 1.9, giggle: 1.1, spin: .95, confused: 2.2, cheer: 1.9, angry: 1.7, shiver: 1.8, shake: 1.1, hot: 2.4, gasp: 1.1, hello: 1.8, proud: 2.0, sneeze: 1.5 }, IDLE = ['look', 'wiggle', 'look', 'yawn', 'hop', 'look', 'stretch'], EVERY = 5.5;
  const rest = () => ({ y: 0, stretch: 1, pitch: 0, roll: 0, yaw: 0, arms: 0, look: 0, lids: 0, mouth: 0, spread: 0, wave: 0, brow: 0, wide: 0 }); // brow: 1 angry, -1 worried. wide: how far the eyes are open more than usual.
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
    // What it feels: slimo-soul.js says when.
    else if (name === 'confused') { const side = ease(u, .05, .2) * (1 - ease(u, .42, .55)) - ease(u, .42, .55) * (1 - ease(u, .84, .97)); p.roll = side * .24; p.look = -side * .7; p.brow = -.55 * soft; p.wide = .3 * soft; p.stretch = 1 + .05 * soft; p.lids = bell(u, .44, .54) * .9; }
    else if (name === 'cheer') { const j = u * 3 % 1, up = u < .97 ? Math.sin(j * Math.PI) : 0; p.y = up * .62 * soft; p.stretch = 1 + (.20 * up - .16 * (1 - up)) * soft; p.arms = (.7 + .5 * up) * soft; p.wave = Math.sin(t * 22) * .25 * soft; p.mouth = .85 * soft; p.lids = .35 * up * soft; p.spread = (.24 * (1 - up) - .14 * up) * soft; p.roll = Math.sin(u * 9.4) * .07 * soft; }
    else if (name === 'angry') { const stamp = Math.max(0, Math.sin(t * 13)); p.brow = soft; p.pitch = .13 * soft; p.y = stamp * .10 * soft; p.stretch = 1 - (.10 - .07 * stamp) * soft; p.spread = (.20 - .12 * stamp) * soft; p.arms = -.2 * soft; p.lids = .22 * soft; p.roll = Math.sin(t * 6.5) * .06 * soft; }
    else if (name === 'shiver') { const s = Math.sin(t * 58) * soft; p.roll = s * .035; p.yaw = Math.sin(t * 47) * .03 * soft; p.stretch = 1 - .12 * soft; p.arms = -.28 * soft; p.spread = -.10 * soft; p.brow = -.7 * soft; p.lids = .3 * soft; p.mouth = (.18 + .10 * Math.sin(t * 40)) * soft; }
    else if (name === 'shake') { const s = Math.sin(t * 34) * soft; p.yaw = s * .55; p.roll = Math.sin(t * 34 + .8) * .12 * soft; p.lids = soft; p.stretch = 1 - .06 * soft; p.arms = .5 * soft; p.spread = .16 * soft; }
    else if (name === 'hot') { const pant = Math.sin(t * 15) * soft; p.mouth = (.62 + .22 * pant) * soft; p.stretch = 1 - (.13 + .025 * pant) * soft; p.spread = .24 * soft; p.lids = .45 * soft; p.brow = -.6 * soft; p.wave = Math.sin(t * 11) * .35 * soft; p.arms = .25 * soft; }
    else if (name === 'gasp') { const k = ease(u, 0, .12) * (1 - ease(u, .7, 1)); p.stretch = 1 + .22 * k - .10 * bell(u, 0, .16); p.wide = k; p.brow = -.8 * k; p.mouth = .8 * k; p.arms = .45 * k; p.y = .22 * bell(u, .04, .34); p.pitch = -.12 * k; }
    else if (name === 'hello') { p.wave = (.75 + Math.sin(t * 17) * .3) * soft; p.arms = .15 * soft; p.roll = -.12 * soft; p.y = Math.abs(Math.sin(t * 8.5)) * .10 * soft; p.mouth = .4 * bell(u, .05, .7); p.stretch = 1 + .05 * soft; }
    else if (name === 'proud') { p.stretch = 1 + .13 * soft; p.pitch = -.16 * soft; p.lids = .75 * soft; p.arms = -.12 * soft; p.spread = .06 * soft; p.roll = Math.sin(t * 3.4) * .05 * soft; }
    else if (name === 'sneeze') { const draw = ease(u, 0, .58) * (1 - ease(u, .58, .64)), out = bell(u, .58, .92); p.stretch = 1 + .16 * draw - .24 * out; p.pitch = -.20 * draw + .34 * out; p.lids = Math.max(draw, out); p.mouth = .35 * draw + out; p.spread = .3 * out; p.arms = .4 * draw; }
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
    const a = m.acting ||= { phase: 0, bob: 0, still: 0, flip: false, was: 0, name: '', at: 0, spin: 0, land: -9, hard: 0, took: -9, dashed: false, ball: 0 }, flat = Math.hypot(p.vx || 0, p.vz || 0), dash = p.dashTime > 0, busy = !!p.attack || p.stun > .03 || dash || p.air > .02 || !!p.emote, speed = clamp(flat / 7.5, 0, 1.25), out = { ...rest(), rollAngle: 0, ball: 0, swing: 0 }, classic = globalThis.SlimoOldWalk === true;
    if (posed) { Object.assign(out, hold(posed, time)); if (calm) out.y = Math.min(out.y, .4); return out; }
    // In a boat it sits. However you steer, it keeps its seat: it breathes, looks into the bend, leans against it and holds on when it goes fast.
    if (m.perch?.seat) { const near = 1 - Math.exp(-dt * 6), s = m.perch, bend = clamp((s.spin || 0) / 2.4, -1, 1); a.sway = (a.sway || 0) + (bend - (a.sway || 0)) * near; a.fast = (a.fast || 0) + ((s.go || 0) - (a.fast || 0)) * near; a.bob = a.go = a.still = 0; a.flip = false; a.spin = 0; a.ball = 0; a.was = 0; const swell = Math.sin(time * 1.7 + seed); return Object.assign(out, { stretch: .95 + (calm ? 0 : swell * .016) - .03 * a.fast, spread: .03 + .05 * a.fast, roll: (calm ? .5 : 1) * a.sway * .13, pitch: .07 * a.fast, look: a.sway * .9, arms: .22 + .16 * a.fast, lids: calm ? 0 : bell((time * .23 + seed) % 1, .93, 1) }); }
    a.still = busy || speed > .06 ? 0 : a.still + dt;
    // Walking: the small quick bounce slimes have always had. It leans back a touch and gets a little taller at the top of each bounce.
    const grounded = !(p.air > .02) && !dash, near = (rate) => 1 - Math.exp(-dt * rate); a.phase += dt * (5 + speed * 9); a.bob += ((grounded ? Math.abs(Math.sin(a.phase)) * .155 * speed : 0) - a.bob) * near(15); out.y = a.bob;
    if (classic || calm) { out.stretch = 1 + a.bob * .63; out.pitch = grounded ? speed * -.04 : 0; }
    else { // The same small quick bounce, but with weight in it: it gives a little when it lands, leans the way it goes, puts down one side and then the other, swings its arms, and leans into bends, starts and stops.
      const go = a.go = (a.go || 0) + ((grounded ? Math.min(1, speed * 1.15) : 0) - (a.go || 0)) * near(12), up = Math.abs(Math.sin(a.phase)), down = (1 - up) ** 2.2, side = Math.sin(a.phase), yaw = m.yaw || 0, spin = dt > 0 ? clamp(Math.atan2(Math.sin(yaw - (a.yaw ?? yaw)), Math.cos(yaw - (a.yaw ?? yaw))) / dt, -9, 9) : 0; a.yaw = yaw; a.spun = (a.spun || 0) + (spin - (a.spun || 0)) * near(9);
      const pace = flat / 7.5, push = dt > 0 ? clamp((pace - (a.pace ?? pace)) / dt, -9, 9) : 0; a.pace = pace; a.push = (a.push || 0) + (push - (a.push || 0)) * near(10);
      out.stretch = 1 + go * (.105 * up - .085 * down); out.spread += go * (.15 * down - .09 * up); out.pitch = go * (.10 + .05 * Math.cos(a.phase * 2)) + (grounded ? a.push * .034 : 0); out.roll = go * side * .06 - (grounded ? a.spun * .024 * Math.min(1, speed + .1) : 0); out.yaw = go * side * -.07; out.swing = go * side; out.arms += go * .1 * up;
      if (speed < .08 && a.quick > .5 && grounded) { a.stop = time; a.quick = 0; } a.quick = grounded && speed > .5 ? speed : speed < .08 ? 0 : a.quick || 0; const since = time - (a.stop ?? -9); if (since >= 0 && since < 1.2) { out.stretch *= 1 + ring(-.09, since, 2.7, 5.5); out.spread += ring(.13, since, 2.7, 5.5); } // It stops, and the jelly comes after.
    }
    // Jumps.
    if (p.air > .02 && a.was <= .02) a.flip = speed > .55 && (p.vy || 0) > JUMP * .6 && !dash; if (!(p.air > .02) || p.airMove || p.suplexTime > 0 || p.attack || p.stun > 0) a.flip = false;
    if (p.air > .02 && a.was <= .02) a.took = time; if (!(p.air > .02) && a.was > .02) { a.land = time; a.hard = clamp(-(a.fall || 0) / JUMP, .35, 1.75); } /* from high up it splashes flat */ if (p.air > .02) a.fall = p.vy || 0; a.was = p.air || 0;
    if (a.dashed && !dash) { a.land = time; a.hard = .55; } a.dashed = dash;
    if (!calm) { out.spread += ring(.46 * a.hard, time - a.land) - .24 * Math.exp(-Math.max(0, time - a.took) * 4.5) * (p.air > .02 ? 1 : 0); out.stretch *= 1 + .16 * Math.exp(-Math.max(0, time - a.took) * 6) * (p.air > .02 ? 1 : 0); }
    if (p.air > .02 && !p.airMove && !(p.suplexTime > 0) && !calm) { const f = air(p.vy); out.stretch *= f.stretch; out.arms += f.arms * (a.flip ? .3 : 1); if (a.flip) a.spin = somersault(p.vy); else out.pitch += f.pitch; }
    // In the air and in a roll the flat foot pulls in until the whole slime is one round drop.
    { const round = calm ? 0 : dash ? 1 : a.flip ? .95 : p.air > .02 && !p.airMove ? .34 + .56 * bell(flight(p.vy), .1, .95) : 0; a.ball += (round - a.ball) * (1 - Math.exp(-dt * (round > a.ball ? 26 : 17))); out.ball = a.ball < .004 ? 0 : a.ball; }
    if (!a.flip && a.spin) { const end = a.spin > Math.PI ? TAU : 0; a.spin += (end - a.spin) * (1 - Math.exp(-dt * 22)); if (Math.abs(end - a.spin) < .03 || calm) a.spin = 0; } // Broken off: turns on to the nearest upright.
    out.rollAngle = a.spin % TAU;
    // The dodge rolls the way it goes: head first, over the back, or over a side.
    if (dash && !calm) { const s = Math.sin(m.yaw || 0), c = Math.cos(m.yaw || 0), forward = p.vx * s + p.vz * c, side = p.vx * c - p.vz * s, r = roll(p.dashTime); out.stretch *= r.stretch; out.y += r.lift; out.rollAngle = 0; if (Math.abs(forward) >= Math.abs(side)) out.rollAngle = r.angle * (forward < 0 ? -1 : 1); else out.sideAngle = r.angle * (side > 0 ? -1 : 1); out.arms -= .3; }
    // Standing about, or something it was asked to do.
    if (a.name && (busy || speed > .06 || time - a.at > ACTS[a.name] || time < a.at)) a.name = '';
    // Long after nobody touched it, it falls asleep, and wakes with a start. What it looks at, and its mood: slimo-soul.js.
    const s = m.soul, tired = !calm && s && a.still > (s.awake || 45) ? clamp((a.still - (s.awake || 45)) / 2.5, 0, 1) : 0; if ((a.nap || 0) > .8 && !a.still && !calm && !busy && speed < .3) { a.name = 'gasp'; a.at = time; } a.nap = tired; if (tired) { out.stretch *= 1 - tired * (.17 - .035 * Math.sin(time * 1.6)); out.spread += tired * .20; out.lids = Math.max(out.lids, tired); out.roll += tired * .07; out.arms -= tired * .2; out.mouth += tired * Math.max(0, Math.sin(time * 1.6)) * .22; }
    if (!calm && time - a.land < .5 && a.hard > 1.2) { const k = (a.hard - 1.2) / .55 * (1 - (time - a.land) / .5); out.lids = Math.max(out.lids, k * .9); out.mouth = Math.max(out.mouth, k * .7); out.stretch *= 1 - .22 * k * Math.exp(-(time - a.land) * 5); }
    if (s && !tired) { const k = 1 - Math.exp(-dt * 7); a.gaze = (a.gaze || 0) + ((busy ? 0 : s.gaze || 0) - (a.gaze || 0)) * k; a.brow = (a.brow || 0) + ((s.brow || 0) - (a.brow || 0)) * k; out.look += a.gaze * (1 - Math.abs(out.look)); out.brow += a.brow; if (speed < .06 && !calm) out.yaw += a.gaze * .16; }
    const q = calm || tired ? null : a.name ? act(a.name, time - a.at) : idle(time, seed, a.still);
    if (q) { out.y += q.y; out.stretch *= q.stretch; for (const key of ['pitch', 'roll', 'yaw', 'arms', 'look', 'lids', 'mouth', 'spread', 'wave', 'brow', 'wide']) out[key] += q[key]; }
    return out;
  }
  function play(m, name, time) { if (!ACTS[name]) return false; const a = m.acting; if (!a) return false; a.name = name; a.at = time; return true; }
  return Object.freeze({ gait, cadence, flight, air, somersault, roll, pivot, act, idle, breath, ring, hold, body, play, rest, ACTS, POSES, JUMP, DASH, ease });
})();
