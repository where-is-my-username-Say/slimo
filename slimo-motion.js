'use strict';
// Secondary motion, hit feedback and the Owner's animation set. Visual only.
// Loads after slimo-game.js and slimo-knockout.js.
globalThis.SlimoMotion = (() => {
  const lim = (v, a, b) => Math.max(a, Math.min(b, v)), ease = t => { t = lim(t, 0, 1); return t * t * (3 - 2 * t); };
  // ------------------------------------------------------------ springs
  // Damped springs driven by the acceleration of whatever they hang from.
  // [cycles per second, damping ratio, response to acceleration, limit]
  const PARTS = { body: [2.7, .20, 1.15, .24], hat: [3.6, .17, 1.9, .40], tip: [2.4, .13, 1.5, .48], arm: [3.2, .20, 2.3, .55] };
  const LIFT = [3.1, .22, .95, .42], TALL = [3.5, .21, .62, .20], SUB = 1 / 120;
  function spring(s, drive, [hz, damp, gain, limit], dt) {
    const w = hz * 6.28318;
    for (let left = Math.min(dt, .08); left > 1e-6; left -= SUB) {
      const h = Math.min(SUB, left); s.v += (-w * w * s.x - 2 * damp * w * s.v + drive * gain) * h; s.x += s.v * h;
      if (s.x > limit) { s.x = limit; s.v *= -.25; } else if (s.x < -limit) { s.x = -limit; s.v *= -.25; }
    }
    return s.x;
  }
  // A hat rests on the head: it can lift off and bounce, never sink in.
  function liftSpring(s, drive, dt) { spring(s, drive, LIFT, dt); if (s.x < 0) { s.x = 0; s.v = s.v < -.4 ? -s.v * .36 : 0; } return s.x; }
  const pair = () => ({ a: { x: 0, v: 0 }, b: { x: 0, v: 0 } });
  const freshJiggle = () => ({ body: pair(), hat: pair(), tip: pair(), arm: pair(), lift: { x: 0, v: 0 }, tall: { x: 0, v: 0 }, px: NaN, py: 0, pz: 0, vx: 0, vy: 0, vz: 0, ax: 0, ay: 0, az: 0 });
  // Turns movement since the last frame into a smoothed acceleration.
  function track(j, x, y, z, dt) {
    if (!(dt > 1e-4)) return false;
    if (!(Math.hypot(x - j.px, z - j.pz) < 2.5)) { Object.assign(j, freshJiggle(), { px: x, py: y, pz: z }); return false; } // Teleport or first frame.
    const vx = (x - j.px) / dt, vy = (y - j.py) / dt, vz = (z - j.pz) / dt, k = 1 - Math.exp(-dt * 38);
    j.ax += (lim((vx - j.vx) / dt, -260, 260) - j.ax) * k; j.ay += (lim((vy - j.vy) / dt, -260, 260) - j.ay) * k; j.az += (lim((vz - j.vz) / dt, -260, 260) - j.az) * k;
    Object.assign(j, { px: x, py: y, pz: z, vx, vy, vz }); return true;
  }
  // World acceleration to the slime's own left/right and front/back.
  const local = (x, z, yaw) => [x * Math.cos(yaw) - z * Math.sin(yaw), x * Math.sin(yaw) + z * Math.cos(yaw)];
  function step(j, yaw, dt) {
    const [lx, lz] = local(j.ax, j.az, yaw);
    for (const key of ['body', 'hat', 'tip', 'arm']) { spring(j[key].a, -lx, PARTS[key], dt); spring(j[key].b, -lz, PARTS[key], dt); }
    liftSpring(j.lift, -j.ay * .55, dt); spring(j.tall, j.ay * .4, TALL, dt);
  }
  function kickJiggle(j, nx, nz, power, yaw) {
    const [x, z] = local(nx, nz, yaw);
    for (const [key, f] of [['body', 1.5], ['hat', 3.1], ['tip', 3.6], ['arm', 3.4]]) { j[key].a.v += x * power * f; j[key].b.v += z * power * f; }
    j.lift.v += power * 1.5; j.tall.v -= power * 1.3;
  }

  // ------------------------------------------------------------ owner set
  const EMOTES = { bow: { label: 'Royal bow', duration: 1.65 }, meteor: { label: 'Meteor', duration: 1.9 } };
  function emotePose(kind, age, motion = 1) {
    const p = { y: 0, roll: 0, yaw: 0, width: 1, height: 1, arm: 0, wave: 0, lean: 0 };
    if (kind === 'bow') {
      const k = ease(age / .4) * (1 - ease((age - 1.15) / .45)), flourish = ease(age / .3) * (1 - ease((age - .55) / .3));
      Object.assign(p, { lean: .36 * k * motion, y: .16 * k, height: 1 - .14 * k, width: 1 + .1 * k, wave: flourish * 1.05, arm: -.1 * k, yaw: Math.sin(age * 9) * .07 * flourish * motion });
    } else if (kind === 'meteor') {
      const crouch = ease(age / .22) * (1 - ease((age - .22) / .1)), air = lim((age - .3) / .82, 0, 1), land = age > 1.12 ? Math.exp(-(age - 1.12) * 6) * Math.cos((age - 1.12) * 19) : 0;
      Object.assign(p, { y: Math.sin(air * Math.PI) * 2.3 * (motion < 1 ? .3 : 1), yaw: ease(air) * 6.28318 * 2 * (motion < 1 ? 0 : 1), height: 1 - crouch * .38 + Math.sin(air * Math.PI) * .2 - land * .42, width: 1 + crouch * .24 - Math.sin(air * Math.PI) * .1 + land * .3, arm: air > 0 && air < 1 ? .95 : 0 });
    }
    return p;
  }
  const pure = { PARTS, freshJiggle, track, step, spring, liftSpring, kickJiggle, local, emotePose, EMOTES, impactLevel, impactFrames };

  // ------------------------------------------------------------ impacts
  // 0 none, 1 crisp, 2 heavy, 3 finishing or critical.
  function impactLevel(q) {
    if (q.type === 'nova' || q.source === 'airSlam' || q.source === 'suplex' || q.source === 'nova' || q.chain === 3 || q.counter && q.heavy) return 3;
    return q.heavy || q.counter ? 2 : q.chain === 2 || q.returned ? 1 : 0;
  }
  // Each entry is one drawn frame, so an impact lasts 1 to 3 frames.
  function impactFrames(level) { return [[], ['ink'], ['negative', 'ink'], ['negative', 'ink', 'invert']][level]; }
  if (typeof T === 'undefined' || typeof scene === 'undefined') return pure; // Logic tests run without the page.

  // ------------------------------------------------------------ applying jiggle
  const shear = new T.Matrix4();
  function lean(node, x, z) { node.leant = [x, z]; node.matrixAutoUpdate = false; node.updateMatrix(); shear.set(1, x, 0, 0, 0, 1, 0, 0, 0, z, 1, 0, 0, 0, 0, 1); node.matrix.premultiply(shear); node.matrixWorldNeedsUpdate = true; }
  function parts(m) {
    const g = m.hatGroup; if (!g || g.userData.rest) return;
    g.userData.rest = g.children.map(c => ({ c, p: c.position.clone(), x: c.rotation.x, z: c.rotation.z, f: lim(c.position.y, 0, 1.3) }));
  }
  // Whoever changes the body after this file has frozen it says so here. Otherwise nobody sees the change.
  function again(m) { const n = m.jelly; if (!n.matrixAutoUpdate && n.leant) lean(n, ...n.leant); }
  function release(m) { if (!m.jelly.matrixAutoUpdate) m.jelly.matrixAutoUpdate = true; }
  // Runs last for each main fighter, on top of the normal pose.
  function fighter(m, p, i, dt, time) {
    const j = m.jiggle ||= freshJiggle(), s = p.size || 1, royal = isRoyal(i) ? 1 : 0;
    stance(m, p, i, dt, time, royal);
    if (settings.reduced || settings.jiggle === false) { release(m); return; }
    if (track(j, m.x, p.air, m.z, dt)) step(j, m.yaw, dt);
    const b = j.body, h = j.hat, t = j.tip, a = j.arm, tall = 1 + j.tall.x;
    m.jelly.scale.y *= tall; const thin = 1 / Math.sqrt(tall); m.jelly.scale.x *= thin; m.jelly.scale.z *= thin;
    const raise = j.lift.x + (Math.abs(h.a.x) + Math.abs(h.b.x)) * .26; // Tilting raises the low edge clear of the head.
    for (const [node, y, rx, set] of [[m.crown, 1.53, .09], [m.hatGroup, 1.52, .04]]) if (node?.visible) { node.position.y = y + raise; node.rotation.x = rx + h.b.x; node.rotation.z -= h.a.x; }
    if (m.slimoAccessories) { const { halo, horns } = m.slimoAccessories; halo.position.x = t.a.x * .9; halo.position.z = t.b.x * .9; halo.position.y += raise; horns.rotation.set(b.b.x * .6, 0, -b.a.x * .6); }
    if (m.crown.visible) { m.leaves ||= m.crown.children.filter(c => c.position.y > .02 && Math.abs(c.position.x) > .1).map(c => ({ c, z: c.rotation.z, x: c.rotation.x })); for (const [k, l] of m.leaves.entries()) { l.c.rotation.z = l.z - t.a.x * (.5 + k % 3 * .12); l.c.rotation.x = l.x + t.b.x * (.5 + k % 3 * .12); } }
    if (m.hatGroup?.visible) { parts(m); for (const { c, p: at, x, z, f } of m.hatGroup.userData.rest) { const bend = f * f; c.position.set(at.x + t.a.x * bend * .62, at.y - (Math.abs(t.a.x) + Math.abs(t.b.x)) * bend * .1, at.z + t.b.x * bend * .62); c.rotation.x = x + t.b.x * f * .85; c.rotation.z = z - t.a.x * f * .85; } }
    for (const arm of m.arms) {
      // Arms may swing out freely but stop before they enter the body.
      const out = lim(j.lift.x * 1.5 + a.a.x * arm.side * .7, -.1, .75);
      arm.shoulder.rotation.z += arm.side * out; arm.shoulder.rotation.y -= arm.side * a.b.x * .6; arm.palm.rotation.z += arm.side * out * .7;
    }
    m.face.position.set(b.a.x * .05, 0, 0); m.face.rotation.z = -b.a.x * .12;
    lean(m.jelly, b.a.x, b.b.x);
  }
  // Simple models in Open Meadow. Their body is not turned by a parent, so use world axes.
  function room(m, p, dt, time, royal) {
    if (m.rag) { release(m); return; }
    if (royal) stanceRoom(m, p, time);
    if (settings.reduced || settings.jiggle === false) { release(m); return; }
    const j = m.jiggle ||= freshJiggle(); if (track(j, m.x, p.air, m.z, dt)) step(j, 0, dt);
    const tall = 1 + j.tall.x, thin = 1 / Math.sqrt(tall); m.jelly.scale.y *= tall; m.jelly.scale.x *= thin; m.jelly.scale.z *= thin;
    for (const [k, arm] of m.arms.entries()) arm.position.y += lim(j.lift.x * .5, 0, .3) + (k ? 1 : -1) * j.arm.a.x * .12;
    lean(m.jelly, j.body.a.x, j.body.b.x);
  }
  function kick(m, nx, nz, power) { if (m?.full) m = m.full; if (m?.jelly) kickJiggle(m.jiggle ||= freshJiggle(), nx, nz, power, m.tilt ? m.yaw : 0); }

  // ------------------------------------------------------------ owner animations
  // The server decides who has them: the Owner, or an account that beat the Owner.
  const mine = () => slimoAccount?.atomic === true;
  function isRoyal(slot) {
    if (slot > 1) return publicRoom.roster.get(slot - 2)?.royal === true;
    if (mode === 'host') return slot === 0 ? mine() : slimoDuel?.guest?.atomic === true;
    if (mode === 'guest') return slot === 1 ? mine() : slimoDuel?.host?.atomic === true;
    return slot === 0 && mine();
  }
  function royalAttacker(q) {
    if (mode !== 'public') return isRoyal(1 - q.i);
    return q.j === publicRoom.id ? mine() : publicRoom.roster.get(q.j)?.royal === true;
  }
  const gold = [0xffd873, 0xffb84a, 0xfff0b8];
  function emote(slot, key) { const m = fighters[slot]; if (!m || !EMOTES[key]) return; m.royalEmote = { key, age: 0, beat: 0 }; playSound(key === 'bow' ? 'ui' : 'charged'); }
  function stance(m, p, i, dt, time, royal) {
    const w = m.royalWeight = (m.royalWeight || 0) + (royal - (m.royalWeight || 0)) * (1 - Math.exp(-dt * 6));
    const e = m.royalEmote;
    if (e) {
      e.age += dt; const busy = p.attack || p.stun > 0 || p.dashTime > 0;
      if (e.age > EMOTES[e.key].duration || busy || !royal) m.royalEmote = null;
      else { const q = emotePose(e.key, e.age, settings.reduced ? .3 : 1); applyEmote(m, q); emoteBeat(e, m, q); return; }
    }
    if (w < .01) return;
    const speed = lim(Math.hypot(p.vx, p.vz) / 7.35, 0, 1), calm = p.attack || p.dashTime > 0 || p.stun > .03 || p.air > .05 ? 0 : 1, still = settings.reduced ? .25 : 1;
    const idle = w * calm * (1 - ease(speed * 4)), walk = w * calm * ease(speed * 2.5);
    // Idle: hovers over a gold ring, arms crossed, chin up.
    m.jelly.position.y += idle * (.17 + Math.sin(time * 1.9) * .06 * still); m.jelly.rotation.x -= idle * .07; m.jelly.rotation.z += idle * Math.sin(time * 1.1) * .035 * still;
    for (const arm of m.arms) { arm.shoulder.rotation.y -= arm.side * idle * 1.0; arm.shoulder.position.z += idle * .34; arm.shoulder.position.y += idle * .1; arm.shoulder.rotation.x += idle * arm.side * .12; }
    // Walk: a slow, proud swagger instead of hops.
    const beat = m.hopPhase * .5;
    m.jelly.rotation.z += walk * Math.sin(beat) * .17 * still; m.jelly.rotation.y += walk * Math.sin(beat) * .2 * still; m.jelly.rotation.x -= walk * .12; m.jelly.position.y *= 1 - walk * .5;
    for (const arm of m.arms) { arm.shoulder.rotation.y += walk * Math.sin(beat) * .5; arm.shoulder.rotation.z += arm.side * walk * .1; }
    halo(m, p, idle, time); m.royalSpark = (m.royalSpark || 0) + dt;
    if (!settings.reduced && m.royalSpark > (walk > .5 ? .13 : .34)) { m.royalSpark = 0; const a = time * 7.3; particles(m.x + Math.sin(a) * (walk > .5 ? .5 : 1.15), .12 + p.air, m.z + Math.cos(a) * (walk > .5 ? .5 : 1.15), 1, gold[Math.floor(time * 5) % 3], .35, walk > .5 ? 1 : 2, .7, 'drop'); }
  }
  function applyEmote(m, q) {
    m.jelly.position.y += q.y * (mode === 'lobby' ? .42 : 1); m.jelly.scale.x *= q.width; m.jelly.scale.y *= q.height; m.jelly.scale.z *= q.width; m.jelly.rotation.x += q.lean; m.jelly.rotation.y += q.yaw; m.jelly.rotation.z += q.roll;
    for (const arm of m.arms) { const g = q.arm + (arm.side > 0 ? q.wave : 0); arm.shoulder.position.y += g * .32; arm.shoulder.rotation.z += arm.side * g * .9; }
  }
  function emoteBeat(e, m) {
    if (e.key === 'bow' && !e.beat && e.age > .4) { e.beat = 1; particles(m.x, 1.9, m.z, 16, gold[0], 3, 3, .9, 'drop'); }
    if (e.key === 'meteor') {
      if (!e.beat && e.age > .3) { e.beat = 1; particles(m.x, .3, m.z, 12, gold[1], 3, 2, .5, 'dust'); playSound('dash', m.x, m.z); }
      if (e.beat === 1 && e.age > 1.12) { e.beat = 2; shockRing(m.x, .06, m.z, .6, 6.2, gold[0], .55, .9); shockRing(m.x, .1, m.z, .4, 3.8, gold[2], .4, .8); particles(m.x, .3, m.z, 34, gold[0], 7.5, 5.4, .8, 'drop'); playSound('nova', m.x, m.z); kickCamera(.24, .01); SlimoFlash?.(m.x, 1.5, m.z, 0xffd27a, 6); }
    }
  }
  const ringMat = fxMaterial(0xffcf6b, .7), ringGeo = new T.RingGeometry(1.18, 1.28, 48);
  function halo(m, p, idle, time) {
    if (!m.royalRing) { m.royalRing = addMesh(ringGeo, ringMat.clone(), scene); m.royalRing.rotation.x = -Math.PI / 2; }
    const r = m.royalRing; r.visible = idle > .04 && m.root.visible; r.position.set(m.x, .06, m.z); r.scale.setScalar((p.size || 1) * (1 + Math.sin(time * 2.6) * .05)); r.material.opacity = idle * .75;
  }
  function stanceRoom(m, p, time) {
    const speed = lim(Math.hypot(p.vx, p.vz) / 7.35, 0, 1), free = p.attack || p.air > .05 || p.emote ? 0 : 1, idle = free * (1 - ease(speed * 4)), walk = free * ease(speed * 2.5);
    m.jelly.position.y += idle * (.17 + Math.sin(time * 1.9 + p.id) * .06); m.jelly.rotation.z += walk * Math.sin(time * 5.6 + p.id) * .17; m.jelly.rotation.y += walk * Math.sin(time * 5.6 + p.id) * .2;
    if (!settings.reduced && Math.floor(time * 4 + p.id) !== m.royalTick) { m.royalTick = Math.floor(time * 4 + p.id); particles(m.x + Math.sin(time * 7) * 1.1, .15 + p.air, m.z + Math.cos(time * 7) * 1.1, 1, gold[m.royalTick % 3], .3, 1.8, .7, 'drop'); }
  }

  // ------------------------------------------------------------ sparks, shake, hit-stop
  const SPARKS = 110, sparks = Array.from({ length: SPARKS }, () => ({ life: 0 })), sparkGeo = new T.OctahedronGeometry(1, 0), sparkMesh = new T.InstancedMesh(sparkGeo, new T.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }), SPARKS);
  sparkMesh.frustumCulled = false; sparkMesh.instanceMatrix.setUsage(T.DynamicDrawUsage); sparkMesh.setColorAt(0, new T.Color()); sparkMesh.count = 0; scene.add(sparkMesh);
  let cursor = 0; const heading = new T.Vector3(), forward = new T.Vector3(0, 0, 1), shove = { x: 0, z: 0, vx: 0, vz: 0 };
  function spray(x, y, z, nx, nz, level, color) {
    const count = Math.round([7, 12, 20, 30][level] * settings.parts), base = Math.atan2(nx, nz);
    for (let i = 0; i < count; i++) {
      const s = sparks[cursor++ % SPARKS], a = base + (rollFx() - .5) * (i % 4 ? 1.7 : 6.28), up = (rollFx() - .28) * 1.3, v = (11 + rollFx() * 15) * (.8 + level * .14), t = .13 + rollFx() * .15 + level * .02;
      Object.assign(s, { x, y, z, vx: Math.sin(a) * v * Math.cos(up), vy: Math.sin(up) * v, vz: Math.cos(a) * v * Math.cos(up), life: t, total: t, size: .035 + rollFx() * .03 + level * .008, color: i % 3 ? color : 0xffffff });
    }
  }
  function frame(dt, realDt) {
    let n = 0;
    for (const s of sparks) {
      if (s.life <= 0) continue; s.life -= dt; const drag = Math.exp(-dt * 7); s.vx *= drag; s.vz *= drag; s.vy = s.vy * drag - 9 * dt; s.x += s.vx * dt; s.y = Math.max(.04, s.y + s.vy * dt); s.z += s.vz * dt;
      const k = Math.max(0, s.life / s.total), speed = Math.hypot(s.vx, s.vy, s.vz) || 1; heading.set(s.vx / speed, s.vy / speed, s.vz / speed);
      tempObject.position.set(s.x, s.y, s.z); tempObject.quaternion.setFromUnitVectors(forward, heading); tempObject.scale.set(s.size * k, s.size * k, Math.max(s.size, speed * .034) * k); tempObject.updateMatrix(); sparkMesh.setMatrixAt(n, tempObject.matrix); sparkMesh.setColorAt(n++, tempColor.setHex(s.color));
    }
    sparkMesh.count = n; if (n) sparkMesh.instanceMatrix.needsUpdate = sparkMesh.instanceColor.needsUpdate = true;
    tempObject.rotation.set(0, 0, 0);
    api.gust *= Math.exp(-dt * 2.2);
    // The camera is knocked along the blow, then springs back.
    for (let left = Math.min(realDt, .06); left > 1e-6; left -= SUB) { const h = Math.min(SUB, left); for (const [a, v] of [['x', 'vx'], ['z', 'vz']]) { shove[v] += (-620 * shove[a] - 30 * shove[v]) * h; shove[a] += shove[v] * h; } }
    if (mode !== 'lobby') for (const m of fighters) if (m.royalRing && !m.root.visible) m.royalRing.visible = false;
  }
  let lastFrames = -9;
  function push(nx, nz, power) { if (settings.reduced || !settings.shake) return; shove.vx += nx * power * settings.shake; shove.vz += nz * power * settings.shake; }
  // affected: this player gave or took the hit. Others only see the sparks.
  function impact(q, affected, m) {
    const level = impactLevel(q), nx = q.nx || 0, nz = q.nz || 0, height = .95 + (q.height || 0);
    if (m) kick(m, nx, nz, 1 + level * .55);
    if (settings.reduced) return;
    const c = q.source === 'fire' ? 0xff9a4a : ['spit'].includes(q.source) ? palette[q.color]?.light || 0xffffff : 0xffd98a;
    if (q.quiet !== true) spray(q.x, height, q.z, nx, nz, level, c);
    api.gust = Math.max(api.gust, level * .5);
    if (!affected) return;
    if (mode !== 'public') hitFreeze = Math.max(hitFreeze, [.03, .055, .095, .13][level]);
    push(nx, nz, [1.5, 3, 5.4, 8][level]);
    if (level && clock - lastFrames > .9) { lastFrames = clock; slimoImpactFrame(level); } // Fast builds must not strobe the screen.
  }
  const api = { ...pure, gust: 0, fighter, room, release, again, kick, isRoyal, royalAttacker, emote, impact, push, spray, frame, shove, mine, get sparkCount() { return sparkMesh.count; } };
  return api;
})();
