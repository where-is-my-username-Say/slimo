'use strict';
// Knockout animations. Purely visual: rules, timing and snapshots never read it.
// launch: fly, bounce, melt. pop: swell, burst into mini slimes.
// pancake: squash flat, spring back, wobble, flop. Each ends with a little ghost.
globalThis.SlimoKnockout = (() => {
  const POP = ['nova', 'after', 'echo', 'fire', 'burn', 'hazard', 'wave', 'spell', 'ring'], FLAT = ['airSlam', 'suplex'];
  const kindFor = (source, reduced = false) => reduced ? 'melt' : POP.includes(source) ? 'pop' : FLAT.includes(source) ? 'pancake' : 'launch';
  // Jelly spring: overshoots, then settles on 1.
  const spring = (t, speed = 15, decay = 5) => 1 - Math.exp(-t * decay) * Math.cos(t * speed);
  const MELT_HIGH = .40, MELT_WIDE = 1.40, POP_AT = .62;
  const ease = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
  // Height, width and roll of the jelly at time t after the kind's last landing.
  function meltShape(t) { const k = spring(t, 13, 4.6); return { high: 1 + (MELT_HIGH - 1) * k, wide: 1 + (MELT_WIDE - 1) * k }; }
  function pancakeShape(t) {
    if (t < .42) { const k = 1 - Math.exp(-t * 34); return { high: 1 - .86 * k + Math.sin(t * 46) * .02 * Math.exp(-t * 6), wide: 1 + .82 * k, roll: 0, hop: 0 }; }
    const u = t - .42;
    if (u < .46) { const k = ease(u / .16), s = Math.sin(Math.min(1, u / .46) * Math.PI); return { high: .14 + k * (.98 + s * .30), wide: 1.82 - k * (.86 + s * .12), roll: 0, hop: s * .75 }; }
    const w = u - .46;
    if (w < .72) return { high: 1 - Math.abs(Math.sin(w * 13)) * .10, wide: 1 + Math.abs(Math.sin(w * 13)) * .06, roll: Math.sin(w * 13) * .26 * (1 - w * .5), hop: 0 };
    return { ...meltShape(w - .72), roll: 0, hop: 0, melting: w - .72 };
  }
  const popShape = t => { const k = ease(t / POP_AT); return { high: 1 + k * .42 + Math.sin(t * 62) * .035 * k, wide: 1 + k * .62 + Math.cos(t * 57) * .04 * k }; };
  const CROWN_AT = .5;
  const pure = { CROWN_AT, kindFor, meltShape, pancakeShape, popShape, POP_AT, MELT_HIGH, MELT_WIDE };
  if (typeof T === 'undefined' || typeof scene === 'undefined') return pure; // Logic tests run without the page.

  // ------------------------------------------------------------ parts
  const ghostSkin = new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .5, depthWrite: false, toneMapped: false });
  const ghostLine = new T.MeshBasicMaterial({ color: 0x5a4a78, transparent: true, depthWrite: false, toneMapped: false });
  const ghostGold = new T.MeshBasicMaterial({ color: 0xffd873, transparent: true, depthWrite: false, toneMapped: false });
  const bar = new T.CylinderGeometry(.036, .036, .30, 8);
  function makeGhost() {
    const g = new T.Group(), skin = ghostSkin.clone(), line = ghostLine.clone(), gold = ghostGold.clone();
    const body = addMesh(skinGeometry, skin, g); body.renderOrder = 4; body.castShadow = false;
    for (const s of [-1, 1]) {
      const eye = curveTube([[s * .34 - .11, 1.10, 1.0], [s * .34, 1.03, 1.05], [s * .34 + .11, 1.10, 1.0]], .03, line, g); eye.renderOrder = 5;
      const wing = ellipsoid(g, skin, s * 1.12, .95, -.1, .42, .2, .09, smallSphere); wing.rotation.z = s * .5; wing.userData.side = s; wing.renderOrder = 4;
    }
    curveTube([[-.13, .83, 1.06], [0, .76, 1.11], [.13, .83, 1.06]], .028, line, g).renderOrder = 5;
    const halo = addMesh(new T.TorusGeometry(.46, .05, 8, 30), gold, g, 0, 2.15, 0); halo.rotation.x = Math.PI / 2; halo.renderOrder = 5;
    g.visible = false; scene.add(g);
    return { g, skin, line, gold, wings: g.children.filter(c => c.userData.side) };
  }
  function makeCross(m) {
    return m.eyes.map(({ side }) => { const g = new T.Group(); g.position.set(side * .338, 1.12, 1.03); g.rotation.y = side * .26; m.face.add(g); for (const r of [-1, 1]) { const b = addMesh(bar, eyeDark, g); b.rotation.z = r * .785; b.scale.set(1.25, 1.2, 1.25); } g.visible = false; return g; });
  }
  const miniBody = new T.SphereGeometry(1, 16, 12), miniEye = new T.SphereGeometry(1, 8, 6);
  function makeMinis(m) {
    return Array.from({ length: 7 }, () => { const g = new T.Group(); const b = addMesh(miniBody, m.fill, g, 0, .78, 0); b.scale.set(1, .84, 1); b.castShadow = true; for (const s of [-1, 1]) { ellipsoid(g, white, s * .34, .98, .82, .24, .28, .13, miniEye); ellipsoid(g, eyeDark, s * .33, .97, .93, .12, .16, .06, miniEye); } g.visible = false; scene.add(g); return { g }; });
  }
  function parts(m) { return m.ko ||= { cross: makeCross(m), ghost: makeGhost(), minis: makeMinis(m), hat: null, on: false }; }

  function throwHat(m, rag, nx, nz) {
    const ko = parts(m); if (ko.hat) scene.remove(ko.hat.g);
    const from = m.hatGroup?.visible ? m.hatGroup : m.crown.visible ? m.crown : null; ko.hat = null; if (!from) return;
    const g = new T.Group(), copy = from.clone(true); copy.position.set(0, 0, 0); copy.visible = true; g.add(copy); g.scale.setScalar(m.jelly.scale.x); scene.add(g);
    // Away from the camera, so it never lands across the view.
    const ax = rag.x - camera.position.x, az = rag.z - camera.position.z, al = Math.hypot(ax, az) || 1;
    g.rotation.y = m.yaw; ko.hat = { g, x: rag.x, y: rag.y + 1.5 * m.jelly.scale.y, z: rag.z, vx: nx * 2.4 + ax / al * 2.2, vy: 7.6, vz: nz * 2.4 + az / al * 2.2, spin: 0, rest: false };
  }
  function keepIn(o, margin = .9) { if (inMeadow()) return; /* the open world has its own coast */ const b = arenaSize(), e = Math.hypot(o.x / (b.x - margin), o.z / (b.z - margin)); if (e > 1) { o.x /= e; o.z /= e; o.vx *= -.35; o.vz *= -.35; } }
  const tint = q => palette[q.color] || palette[0];

  // Returns the moving record the rest of the game reads as m.rag.
  let bigCrown = null;
  function royalCrown() {
    if (bigCrown) return bigCrown;
    const g = new T.Group(), shine = standard(0xffcf52, { metalness: .8, roughness: .2, emissive: 0xb87412, emissiveIntensity: .45, envMapIntensity: 1.2 }), gem = standard(0xff5b7a, { roughness: .12, emissive: 0xb02048, emissiveIntensity: .5 });
    const wall = addMesh(new T.CylinderGeometry(1.02, .92, .5, 36, 1, true), shine, g, 0, .25, 0); wall.material.side = T.DoubleSide;
    for (let k = 0; k < 8; k++) { const a = k / 8 * TAU, p = addMesh(new T.ConeGeometry(.28, .72, 4), shine, g, Math.sin(a) * .96, .78, Math.cos(a) * .96); p.rotation.y = a; addMesh(new T.SphereGeometry(.1, 12, 9), gem, g, Math.sin(a) * .98, 1.16, Math.cos(a) * .98); }
    g.traverse(o => { if (o.isMesh) o.castShadow = true; }); g.visible = false; scene.add(g); return bigCrown = g;
  }
  function begin(q, m, simple, royal = false) {
    const nx = q.nx || 0, nz = q.nz || 0, d = Math.hypot(nx, nz) || 1, reduced = settings.reduced;
    const kind = simple ? 'launch' : royal && !reduced ? 'royal' : kindFor(q.source, reduced), soft = q.source === 'spit';
    const rag = { x: q.x, y: q.height || 0, z: q.z, vx: 0, vy: 0, vz: 0, rx: 0, rz: 0, spinX: 0, spinZ: 0, squash: 0, age: 0, bounces: 0, rest: false, script: true,
      kind, color: q.color, nx: nx / d, nz: nz / d, flip: 0, turnTime: .9, landed: -1, high: 1, wide: 1, trail: 0, popped: false, ghostAt: -1, simple };
    if (kind === 'launch') { rag.vx = rag.nx * (soft ? 5.4 : 6.8); rag.vz = rag.nz * (soft ? 5.4 : 6.8); rag.vy = soft ? 7.2 : 8.4; rag.turnTime = (rag.vy + Math.sqrt(rag.vy ** 2 + 38 * rag.y)) / 19; }
    if (kind === 'pancake' || kind === 'royal') rag.y = 0;
    if (kind === 'royal') { royalCrown(); callout('Crowned', 'Royal finisher', 1.5); }
    if (!simple) { const ko = parts(m); ko.on = true; ko.ghost.g.visible = false; for (const { g } of ko.minis) g.visible = false; throwHat(m, rag, rag.nx, rag.nz); }
    return rag;
  }
  function splash(rag, power) {
    const c = tint(rag);
    goo(rag.x, rag.z, c.body, .72 + power * .55); particles(rag.x, .3, rag.z, Math.round(14 + power * 16), c.body, 3.6 + power * 2.6, 4.2 + power * 2.2, .75, 'drop'); particles(rag.x, .25, rag.z, 6, c.light, 4.4, 2.4, .6, 'drop');
    shockRing(rag.x, .05, rag.z, .5, 2 + power * 1.8, c.light, .4, .5);
  }
  function move(m, dt, audible) {
    const r = m.rag; r.age += dt;
    const t = r.age;
    if (r.kind === 'launch' && r.landed < 0) {
      r.vy -= 19 * dt; r.x += r.vx * dt; r.y += r.vy * dt; r.z += r.vz * dt; keepIn(r);
      for (const o of runCover()) { const dx = r.x - o.x, dz = r.z - o.z, d = Math.hypot(dx, dz), size = o.r + .95; if (d < size && r.y < o.height && d > .001) { r.x = o.x + dx / d * size; r.z = o.z + dz / d * size; const v = r.vx * dx / d + r.vz * dz / d; if (v < 0) { r.vx -= 1.5 * v * dx / d; r.vz -= 1.5 * v * dz / d; } } }
      const speed = Math.hypot(r.vx, r.vy, r.vz);
      if (r.bounces === 0) { r.flip = -TAU * Math.min(1, t / r.turnTime); const s = Math.min(.3, speed * .028) * ease(t / .12); const hit = Math.exp(-t * 15); r.high = 1 + s - hit * .42; r.wide = 1 - s * .45 + hit * .28; r.trail += speed * dt; if (audible && r.trail > .62) { r.trail = 0; particles(r.x, r.y + .7, r.z, 3, tint(r).body, 1, 1.4, .6, 'drop'); } }
      else { r.flip = 0; const k = spring(t - r.hitAt, 19, 7); r.high = .42 + .62 * k; r.wide = 1.5 - .5 * k; }
      if (r.y <= 0 && r.vy < 0) {
        r.y = 0; r.hitAt = t; r.flip = 0;
        if (r.bounces++ === 0) { r.vy = 3.9; r.vx *= .42; r.vz *= .42; if (audible) { splash(r, .5); playSound('bounce', r.x, r.z); if (!r.simple) kickCamera(.16, .008); } }
        else { r.landed = t; r.vx = r.vz = 0; if (audible) { splash(r, 1); playSound('splat', r.x, r.z); } }
      }
    } else if (r.kind === 'royal' && t < CROWN_AT) {
      const k = t / CROWN_AT; r.high = 1 - k * .14 + Math.sin(t * 60) * .03 * k; r.wide = 1 + k * .06; r.roll = 0; // Looks up, shaking.
    } else if (r.kind === 'pancake' || r.kind === 'royal') {
      const s = pancakeShape(r.kind === 'royal' ? t - CROWN_AT : t); r.high = s.high; r.wide = s.wide; r.roll = s.roll; r.y = s.hop;
      if (audible && !r.beat && r.kind === 'royal') { shockRing(r.x, .06, r.z, .6, 7.5, 0xffd873, .6, .95); particles(r.x, .5, r.z, 40, 0xffcf52, 9, 7, .9, 'drop'); globalThis.SlimoFlash?.(r.x, 2, r.z, 0xffd27a, 9); slimoImpactFrame(3); playSound('nova', r.x, r.z); }
      if (audible && !r.beat) { r.beat = 1; splash(r, .8); playSound('bounce', r.x, r.z); kickCamera(.3, .012); }
      if (r.beat === 1 && t > .42 + (r.kind === 'royal' ? CROWN_AT : 0)) { r.beat = 2; if (audible) playSound('return', r.x, r.z); }
      if (s.melting !== undefined && r.landed < 0) { r.landed = t - s.melting; if (audible) { splash(r, .8); playSound('splat', r.x, r.z); } }
    } else if (r.kind === 'pop') {
      const s = popShape(t); r.high = s.high; r.wide = s.wide; r.y = Math.max(0, r.y - dt * 5);
      if (t >= POP_AT && !r.popped) burst(m, r, audible);
    } else if (r.kind === 'melt' && r.landed < 0) { r.y = Math.max(0, r.y - dt * 7); if (r.y <= 0) { r.landed = t; if (audible) { splash(r, .6); playSound('splat', r.x, r.z); } } }
    if (r.landed >= 0) { const s = meltShape(t - r.landed); r.high = s.high; r.wide = s.wide; r.rest = t - r.landed > .25; if (r.ghostAt < 0 && t - r.landed > .42) r.ghostAt = t; }
  }
  function burst(m, r, audible) {
    r.popped = true; r.rest = true; r.ghostAt = r.age + .18; const c = tint(r), y = r.y + 1;
    playSound('splat', r.x, r.z); kickCamera(.42, .018); globalThis.SlimoFlash?.(r.x, 1.8, r.z, c.light, 6);
    particles(r.x, y, r.z, 60, c.body, 8, 7.5, .95, 'drop'); particles(r.x, y, r.z, 16, c.light, 6, 6.2, .8, 'drop');
    shockRing(r.x, .05, r.z, .6, 5.2, c.light, .5, .6); goo(r.x, r.z, c.body, 1.5);
    for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + .4, d = 1.9 + i % 2; goo(r.x + Math.cos(a) * d, r.z + Math.sin(a) * d, c.body, .42); }
    parts(m).minis.forEach((b, i) => { const a = i / 7 * TAU + .3, v = 2.3 + i % 3 * .9; Object.assign(b, { x: r.x + Math.cos(a) * .4, y, z: r.z + Math.sin(a) * .4, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: 5.2 + i % 2 * 1.6, size: (.32 + i % 3 * .07) * m.ragSize, hit: -9, hops: 0 }); b.g.visible = true; b.g.scale.setScalar(b.size); });
  }

  // Runs after the normal pose each frame.
  function pose(m, p, i, dt, time) {
    const r = m.rag; if (!r?.script || !m.ko) return;
    const ko = m.ko, size = m.ragSize = p.size, hidden = r.kind === 'pop' && r.popped;
    m.root.visible = !hidden; m.dizzy.visible = false;
    m.root.rotation.set(0, 0, 0); m.root.position.set(r.x, r.y, r.z);
    // After landing, the face turns to the camera so the expression is visible.
    const facing = Math.atan2(camera.position.x - r.x, camera.position.z - r.z), turn = r.landed >= 0 || r.kind !== 'launch' || r.bounces ? 1 - Math.exp(-dt * 11) : 0;
    r.yaw ??= m.yaw; r.yaw += angleDiff(r.yaw, facing) * turn;
    // Flip around the middle of the body, backwards along the hit.
    const mid = .82 * size * r.high, lean = r.flip || 0;
    m.tilt.position.set(0, mid, 0); m.tilt.rotation.set(0, 0, 0);
    ragAxis.set(r.nz, 0, -r.nx); m.tilt.quaternion.setFromAxisAngle(ragAxis, -lean); ragTurn.setFromAxisAngle(ragUp, r.yaw); m.tilt.quaternion.multiply(ragTurn);
    m.jelly.position.set(0, -mid, 0); m.jelly.rotation.set(0, 0, r.roll || 0); m.jelly.scale.set(size * r.wide, size * r.high, size * r.wide);
    const melted = r.landed >= 0, crossed = r.kind === 'launch' ? r.bounces > 0 : r.kind === 'pancake' || r.kind === 'royal' && r.age >= CROWN_AT || melted, fix = clamp(r.wide / r.high * .62, .8, 2.1);
    for (const [k, e] of m.eyes.entries()) {
      e.eye.visible = !crossed; ko.cross[k].visible = crossed; ko.cross[k].scale.set(1, fix, 1); ko.cross[k].rotation.z = melted && !settings.reduced ? Math.sin(time * 2.4 + k) * .12 : 0;
      const wide = r.kind === 'pop' ? 1 + r.age * .35 : 1.12; e.eye.scale.set(wide, wide, 1); e.pupil.scale.setScalar(.6);
      e.brow.visible = !crossed;
    }
    m.smile.visible = m.pout.visible = m.teeth.visible = false; m.mouth.visible = true; m.mouth.scale.set(crossed ? .85 : 1.1, crossed ? fix * .62 : 1.15, 1);
    m.tongue.visible = true; m.tongue.position.set(crossed ? .06 : 0, crossed ? -.13 : -.061, .064); m.tongue.scale.y = crossed ? .1 : .039;
    // A flat top faces the sky, so dim it to keep the slime's own colour.
    const flat = clamp((r.high - .15) / .85, 0, 1); m.fill.color.setHex(tint(p).body).multiplyScalar(.6 + flat * .4); m.fill.clearcoat = .25 + flat * .75; m.fill.envMapIntensity = .14 + flat * .28;
    const limp = Math.exp(-r.age * 1.1);
    for (const arm of m.arms) { arm.shoulder.scale.setScalar(.78); arm.shoulder.position.y = .57; arm.shoulder.position.z = .035; arm.shoulder.rotation.set(0, 0, arm.side * (melted ? -.12 : .9 + Math.sin(r.age * 22 + arm.side) * .5 * limp)); arm.palm.scale.setScalar(1); arm.palm.rotation.set(0, 0, 0); arm.palm.position.x = arm.side * .56; }
    m.crown.visible = false; if (m.hatGroup) m.hatGroup.visible = false; if (m.slimoAccessories) m.slimoAccessories.aura.visible = m.slimoAccessories.halo.visible = m.slimoAccessories.horns.visible = false;
    m.shadow.visible = !hidden; m.shadow.position.x = r.x; m.shadow.position.z = r.z; m.shadow.scale.setScalar(size * (.8 + r.wide * .3));
    if (r.kind === 'royal') {
      const g = royalCrown(), u = r.age / CROWN_AT, top = 1.62 * size * r.high + r.y; g.visible = true; ko.crowned = true;
      g.position.set(r.x, u < 1 ? top + (1 - u * u) * 9 : top, r.z); g.rotation.set(0, r.age * 1.2, r.roll ? r.roll * .8 : 0); g.scale.setScalar(size * .8);
      if (!melted && u >= 1) m.tongue.visible = true;
    }
    stepHat(ko.hat, dt); stepMinis(ko, r, dt, time); stepGhost(m, ko, r, dt, time);
  }
  const ragAxis = new T.Vector3(), ragUp = new T.Vector3(0, 1, 0), ragTurn = new T.Quaternion();
  function stepHat(h, dt) {
    if (!h) return;
    if (!h.rest) { h.vy -= 17 * dt; h.x += h.vx * dt; h.y += h.vy * dt; h.z += h.vz * dt; h.spin += dt * 7.4; keepIn(h, .5); if (h.y < .1 && h.vy < 0) { h.y = .1; if (h.vy < -3) { h.vy *= -.34; h.vx *= .5; h.vz *= .5; } else { h.rest = true; h.spin = Math.round(h.spin / TAU) * TAU + .16; } } }
    h.g.position.set(h.x, h.y, h.z); h.g.rotation.x += (h.spin - h.g.rotation.x) * (h.rest ? Math.min(1, dt * 10) : 1);
  }
  function stepMinis(ko, r, dt, time) {
    if (!r.popped) return;
    ko.minis.forEach((b, i) => {
      b.vy -= 17 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; keepIn(b, .5);
      if (b.y <= 0 && b.vy < 0) { b.y = 0; b.hit = r.age; const last = b.hops++ > 1; b.vy = last ? 2.1 : -b.vy * .5; b.vx *= last ? 0 : .6; b.vz *= last ? 0 : .6; if (b.hops > 5) b.vy = b.hops % 3 ? 0 : 2.6; }
      const k = Math.exp(-(r.age - b.hit) * 8) * Math.cos((r.age - b.hit) * 24) * .34;
      b.g.position.set(b.x, b.y, b.z); b.g.scale.set(b.size * (1 + k * .6), b.size * (1 - k), b.size * (1 + k * .6)); b.g.rotation.y = Math.atan2(camera.position.x - b.x, camera.position.z - b.z) + Math.sin(time * 1.7 + i) * .3;
    });
  }
  function stepGhost(m, ko, r, dt, time) {
    const { g, skin, line, gold, wings } = ko.ghost, t = r.ghostAt < 0 ? -1 : r.age - r.ghostAt; g.visible = t >= 0 && t < 2.6; if (!g.visible) return;
    const s = .46 * m.ragSize * spring(Math.min(t, 1.2), 12, 6), fade = ease(t / .25) * (1 - ease((t - 1.7) / .9)), sway = settings.reduced ? 0 : Math.sin(t * 3.1);
    g.position.set(r.x + sway * .2, (r.popped ? .5 : .75) + t * 1.12, r.z); g.rotation.set(0, Math.atan2(camera.position.x - g.position.x, camera.position.z - g.position.z) + sway * .2, sway * .13); g.scale.setScalar(Math.max(.01, s));
    skin.color.copy(ghostTint.setHex(tint(r).light)).lerp(ghostWhite, .45).multiplyScalar(.86); skin.opacity = .82 * fade; line.opacity = fade; gold.opacity = fade;
    for (const w of wings) w.rotation.z = w.userData.side * (.45 + (settings.reduced ? 0 : Math.sin(time * 13) * .42));
    r.spark = (r.spark || 0) + dt; if (r.spark > .3 && fade > .4 && !settings.reduced) { r.spark = 0; particles(g.position.x, g.position.y - .1, g.position.z, 1, 0xe8c66a, .5, .3, .5, 'drop'); }
  }
  const ghostTint = new T.Color(), ghostWhite = new T.Color(0xffffff);
  // Puts everything back as soon as the fighter is no longer knocked out.
  function tidy(m) {
    if (!m.ko?.on || m.rag?.script) return;
    const ko = m.ko; ko.on = false; ko.ghost.g.visible = false; for (const g of ko.cross) g.visible = false; for (const { g } of ko.minis) g.visible = false;
    if (ko.hat) { scene.remove(ko.hat.g); ko.hat = null; }
    if (ko.crowned) { ko.crowned = false; bigCrown.visible = false; }
    for (const e of m.eyes) e.eye.visible = e.brow.visible = true;
    m.inkColor = -1; m.fill.clearcoat = 1; m.fill.envMapIntensity = .42;
    m.tilt.position.set(0, 0, 0); m.tilt.rotation.set(0, m.yaw, 0);
  }
  function prepare() { for (const m of fighters) { m.ragSize = 1; parts(m); } }
  prepare();
  return { ...pure, begin, move, pose, tidy };
})();
