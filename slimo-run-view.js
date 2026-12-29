'use strict';
// Draws everything SlimoRun simulates: small slimes, shots, lightning, ground
// effects and shields. Each kind is one instanced mesh, so a full screen of
// enemies costs about a dozen draw calls.
globalThis.SlimoRunView = (() => {
  const RUN = globalThis.SlimoRun, POW = globalThis.SlimoPowers, root = new T.Group(); root.name = 'run'; scene.add(root);
  // Instance colours also glow a little, so small things read against bright ground.
  function glowing(glow, params) { const m = standard(0xffffff, params); m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n#ifdef USE_COLOR\ntotalEmissiveRadiance += vColor * ' + glow.toFixed(2) + ';\n#endif\n'); }; m.customProgramCacheKey = () => 'slimo-glow-' + glow; return m; }
  const sets = [], ground = new T.PlaneGeometry(2, 2, 6, 6).rotateX(-Math.PI / 2), flat = ground; // Cut into squares, so it can follow a hill.
  // A creature is many pieces: they share the height under its middle, and lean a little with the slope.
  let pin = null; const lift = p => pin ? pin.y + (p.x - pin.x) * pin.gx + (p.z - pin.z) * pin.gz : SlimoHills.lift(p.x, p.z), hold = (x, z) => { if (x === undefined || !SlimoHills.frame[0]) { pin = null; return; } const g = SlimoHills.slope(x, z); pin = { x, z, y: SlimoHills.lift(x, z) - Math.min(.16, Math.hypot(...g) * .3), gx: g[0] * .5, gz: g[1] * .5 }; };
  const ROCKY = { meadow: 0xb09a7c, hollow: 0x8f9a72, lake: 0xb4d4f0, ruins: 0xe09060, crystals: 0xa88ae0, obsidian: 0x8a7c80, desert: 0xe0a468, candy: 0xf0a8b8, sky: 0xc8d0e4, dark: 0x8876b8, carnival: 0x9a84c0, canyon: 0xe08858, bamboo: 0xa8b098, temple: 0x98a484, salt: 0xf4f0ee, honey: 0xf0b848 };
  function bank(geometry, material, cap, order = 0, shadow = false) {
    const mesh = new T.InstancedMesh(geometry, material, cap); mesh.frustumCulled = false; mesh.castShadow = shadow; mesh.renderOrder = order; mesh.instanceMatrix.setUsage(T.DynamicDrawUsage); mesh.setColorAt(0, new T.Color()); mesh.instanceColor.setUsage(T.DynamicDrawUsage); mesh.count = 0; root.add(mesh);
    const flat = geometry === ground; if (!flat) { SlimoHills.solid(material); mesh.customDepthMaterial = SlimoHills.shade; }
    geometry.computeBoundingSphere(); const set = { mesh, n: 0, cap, cull: !shadow, reach: geometry.boundingSphere.radius + geometry.boundingSphere.center.length() + .02, low: null, put(color) { if (set.n >= cap) return; const up = flat || !SlimoHills.frame[0] ? 0 : lift(tempObject.position); tempObject.position.y += up; tempObject.updateMatrix(); tempObject.position.y -= up; mesh.setMatrixAt(set.n, tempObject.matrix); mesh.setColorAt(set.n++, tempColor.setHex(color)); } }; sets.push(set); return set;
  }
  // Before the picture: parts outside the view are left out (except those that cast a shadow, or show in a puddle), and a round
  // part so small or far that a simpler ball could not differ by half a pixel is drawn with the simpler ball.
  function twin(set, geometry, err) { const m = set.mesh, t = new T.InstancedMesh(geometry, m.material, set.cap); Object.assign(t, { frustumCulled: false, castShadow: m.castShadow, renderOrder: m.renderOrder, customDepthMaterial: m.customDepthMaterial }); t.instanceMatrix.setUsage(T.DynamicDrawUsage); t.setColorAt(0, new T.Color()); t.instanceColor.setUsage(T.DynamicDrawUsage); t.count = 0; t.visible = false; root.add(t); set.low = { mesh: t, err }; }
  const view = new T.Frustum(), PV = new T.Matrix4(), S = new T.Sphere();
  function fit(camera, height) {
    camera.updateMatrixWorld(); PV.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); view.setFromProjectionMatrix(PV); const px = height * .5 * camera.projectionMatrix.elements[5], eye = camera.position, wet = (globalThis.SlimoWeather?.now.wet || 0) > .03;
    for (const s of sets) { const L = s.low; if (L) { L.mesh.count = 0; L.mesh.visible = false; } if (!s.n || !(s.cull && !wet) && !L) continue; const a = s.mesh.instanceMatrix.array, c = s.mesh.instanceColor.array; let keep = 0, lo = 0;
      for (let i = 0; i < s.n; i++) { const o = i * 16, x = a[o + 12], y = a[o + 13], z = a[o + 14], r = Math.sqrt(Math.max(a[o] * a[o] + a[o + 1] * a[o + 1] + a[o + 2] * a[o + 2], a[o + 4] * a[o + 4] + a[o + 5] * a[o + 5] + a[o + 6] * a[o + 6], a[o + 8] * a[o + 8] + a[o + 9] * a[o + 9] + a[o + 10] * a[o + 10])) * s.reach;
        if (s.cull && !wet) { S.center.set(x, y, z); S.radius = r + 2.5; if (!view.intersectsSphere(S)) continue; }
        if (L && L.err * r * px <= .5 * Math.max(.01, Math.hypot(x - eye.x, y - eye.y, z - eye.z) - r - 2.5)) { L.mesh.instanceMatrix.array.set(a.subarray(o, o + 16), lo * 16); L.mesh.instanceColor.array.set(c.subarray(i * 3, i * 3 + 3), lo * 3); lo++; continue; }
        if (keep !== i) { a.copyWithin(keep * 16, o, o + 16); c.copyWithin(keep * 3, i * 3, i * 3 + 3); } keep++; }
      s.mesh.count = keep; s.mesh.visible = keep > 0; if (L && lo) { L.mesh.count = lo; L.mesh.visible = true; L.mesh.instanceMatrix.needsUpdate = L.mesh.instanceColor.needsUpdate = true; } }
  }
  const at = (x, y, z, sx, sy = sx, sz = sx, ry = 0, rx = 0, rz = 0) => { tempObject.position.set(x, y, z); tempObject.rotation.set(rx, ry, rz, 'YXZ'); tempObject.scale.set(Math.max(sx, .0001), Math.max(sy, .0001), Math.max(sz, .0001)); };
  const round = new T.SphereGeometry(1, 20, 14), low = new T.SphereGeometry(1, 10, 8);
  // A gumdrop: wide at the bottom, so it sits on the ground like the big slimes do.
  const drop = new T.SphereGeometry(1, 22, 16); { const p = drop.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), f = 1 + .16 * Math.max(0, -y); p.setXYZ(i, p.getX(i) * f, y < -.62 ? -.62 - (y + .62) * .1 : y, p.getZ(i) * f); } drop.translate(0, .64, 0); drop.computeVertexNormals(); } globalThis.SlimoRunShapes = { body: drop };
  function soft(draw) { const c = document.createElement('canvas'); c.width = c.height = 128; draw(c.getContext('2d')); const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; return t; }
  const pool = soft(c => { const g = c.createRadialGradient(64, 64, 8, 64, 64, 62); g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(.55, 'rgba(255,255,255,.72)'); g.addColorStop(.84, 'rgba(255,255,255,.5)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 128, 128); });
  const halo = soft(c => { c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineWidth = 7; c.beginPath(); c.arc(64, 64, 55, 0, 7); c.stroke(); const g = c.createRadialGradient(64, 64, 30, 64, 64, 60); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(255,255,255,.34)'); c.fillStyle = g; c.beginPath(); c.arc(64, 64, 56, 0, 7); c.fill(); });

  const paint = (map, opacity) => new T.MeshBasicMaterial({ map, transparent: true, opacity, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2 });
  const plain = new T.MeshBasicMaterial({ toneMapped: false });
  const body = bank(drop, glowing(.1, { roughness: .3, envMapIntensity: .5 }), 90, 0, true), white = bank(low, standard(0xffffff, { roughness: .2 }), 280), dark = bank(low, standard(0x20182a, { roughness: .15 }), 260), ball = bank(round, glowing(.12, { roughness: .4, envMapIntensity: .25 }), 1200);
  twin(body, (() => { const g = new T.SphereGeometry(1, 11, 8), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), f = 1 + .16 * Math.max(0, -y); p.setXYZ(i, p.getX(i) * f, y < -.62 ? -.62 - (y + .62) * .1 : y, p.getZ(i) * f); } g.translate(0, .64, 0); g.computeVertexNormals(); return g; })(), 1 - Math.cos(Math.PI / 11)); twin(ball, low, 1 - Math.cos(Math.PI / 10));
  const floor = bank(flat, paint(pool, .62), 150, 1), rings = bank(flat, paint(halo, .9), 110, 2), rod = bank(new T.BoxGeometry(1, 1, 1), plain, 420, 4), aura = bank(new T.BoxGeometry(1, 1, 1), new T.MeshBasicMaterial({ transparent: true, opacity: .3, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false }), 420, 3);
  // A round light that is soft at its edge.
  const softly = new T.MeshBasicMaterial({ transparent: true, opacity: .62, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false }); softly.onBeforeCompile = s => { s.vertexShader = 'varying float vFace;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvec3 vn0=normal;\n#ifdef USE_INSTANCING\nvn0=mat3(instanceMatrix)*normal;\n#endif\nvFace=abs(normalize(normalMatrix*vn0).z);'); s.fragmentShader = 'varying float vFace;\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.a*=pow(vFace,2.2);'); }; softly.customProgramCacheKey = () => 'soft-glow';
  const glow = bank(new T.SphereGeometry(1, 16, 10), softly, 160, 3);
  const hot = bank(low, plain, 640), cube = bank(new T.BoxGeometry(1, 1, 1), glowing(.08, { roughness: .6, envMapIntensity: .3 }), 460, 0, true), gem = bank(new T.OctahedronGeometry(1, 0), glowing(.35, { roughness: .15, flatShading: true, envMapIntensity: .8 }), 200);
  // Rock that breaks out of the ground: one tall blade, two at its side, lumps of earth at the foot.
  const shard = bank((() => { const K = SlimoRocks.heap(), P = (...a) => K.pillar(...a), dark = [.34, .27, .22], mid = [.66, .57, .48], tip = [1, .93, .82]; P(0, -.85, 0, .33, 1.72, 5, .3, [.04, .06], mid, tip, .62); P(.22, -.85, .10, .20, 1.05, 5, 1.1, [.26, .10], dark, tip, .60); P(-.19, -.85, -.12, .21, .86, 5, 2, [-.28, -.12], dark, mid, .58); P(.02, -.85, -.24, .14, .62, 4, .7, [.02, -.34], mid, tip, .55); for (let i = 0; i < 6; i++) { const a = i * 1.047 + .4, r = .36 + (i % 3) * .07; P(Math.sin(a) * r, -.92, Math.cos(a) * r, .10 + (i % 2) * .05, .20 + (i % 3) * .05, 5, i, [Math.sin(a) * .6, Math.cos(a) * .6], dark, mid); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(K.pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(K.nor, 3)); g.setAttribute('color', new T.Float32BufferAttribute(K.col, 3)); return g; })(), standard(0xffffff, { roughness: .9, vertexColors: true }), 60, 0, true);
  const spike = bank(new T.ConeGeometry(.5, 1.7, 5), standard(0xffffff, { roughness: .9, flatShading: true }), 760, 0, true), ice = bank(new T.IcosahedronGeometry(1, 0), standard(0xffffff, { roughness: .08, transparent: true, opacity: .5, flatShading: true, depthWrite: false, envMapIntensity: 1.4 }), 40, 3);
  const bubble = new T.MeshStandardMaterial({ color: 0xffffff, roughness: .05, transparent: true, opacity: .3, depthWrite: false, envMapIntensity: 1.6 });
  const guard = addMesh(new T.SphereGeometry(1, 28, 20), bubble, root), shell = addMesh(new T.IcosahedronGeometry(1, 1), new T.MeshStandardMaterial({ color: 0xffdcb0, roughness: .3, metalness: .3, transparent: true, opacity: .42, flatShading: true, depthWrite: false }), root); guard.visible = shell.visible = false; guard.renderOrder = shell.renderOrder = 3;

  let bolts = [], rocks = [], cuts = [], time = 0, shoutAt = -1, tickAt = 0; const heard = {};
  const sounds = { splat: 'splat', slap: 'smack', bolt: 'zap', pop: 'pop', ping: 'ping', boom: 'boom', meteor: 'boom', spike: 'spike', freeze: 'freeze', hole: 'hole', slow: 'slow', slice: 'slice', spit: 'spit', bite: 'splat', nova: 'nova' };
  function sound(kind, o) { const now = performance.now(); if (now - (heard[kind] || 0) < (kind === 'boom' || kind === 'meteor' ? 130 : 85)) return; heard[kind] = now; playSound(sounds[kind] || kind, o?.x, o?.z); }
  const near = (x, z) => Math.hypot(x - state.p[0].x, z - state.p[0].z) < 9;
  Object.assign(RUN.view, {
    bolt(a, b, color, fat) { if (bolts.length > 44) bolts.shift(); const ya = a.y ?? (a.air || 0) + .8 * (a.size || 1), yb = (b.air || 0) + .75 * (b.size || 1); bolts.push({ x: a.x, y: ya, z: a.z, x2: b.x, y2: yb, z2: b.z, color, life: .17, fat, seed: rollFx() * 99 }); particles(b.x, yb, b.z, 4, color, 5, 3, .25, 'line', rollFx() * TAU); if (fat) SlimoFlash?.(b.x, 1.6, b.z, color, 3); },
    boom(x, z, r, color, small) { shockRing(x, .08, z, .3, r * 1.1, color, .34, .85); particles(x, .35, z, small ? 7 : 16, color, 3 + r * 1.2, small ? 3.4 : 5, .5, 'drop'); if (small) return; particles(x, .35, z, 7, 0xffffff, 5 + r, 3.6, .34, 'line', rollFx() * TAU); starburst(x, .9, z, color, r > 2.8); SlimoFlash?.(x, 1.3, z, color, 2 + r * .7); if (near(x, z)) kickCamera(Math.min(.2, .05 + r * .03), .006); },
    ring(x, z, r, color, y) { shockRing(x, y ?? .08, z, .25, r, color, .3, .8); },
    warn(x, z, r, time) { shockRing(x, .07, z, r, r * .92, 0xff4a2a, time, .95); },
    spark(s) { particles(s.x, s.y, s.z, s.type === 'glob' ? 5 : 2, s.color, 2.6, 2.4, .35, 'drop'); },
    spike(s) { if (rocks.length > 46) rocks.shift(); rocks.push({ x: s.x, z: s.z, age: 0, yaw: rollFx() * TAU, lean: (rollFx() - .5) * .4, size: .8 + rollFx() * .5 }); },
    slash(t, nx, nz) { cuts.push({ x: t.x, z: t.z, y: .85 * (t.size || 1), a: Math.atan2(nx, nz), life: .2 }); particles(t.x, .9, t.z, 9, 0xffffff, 8, 2.6, .28, 'line', Math.atan2(nx, nz)); },
    arrive(m) { shockRing(m.x, .07, m.z, 1.4, .3, 0xffffff, .45, .6); particles(m.x, .1, m.z, 6, 0xd8c3ff, 2, 2.6, .5, 'dust'); },
    puff(a) { particles(a.x, .5, a.z, 12, 0xc9f5a0, 3, 3, .45, 'drop'); },
    pop(m) { const c = palette[m.color] || palette[0]; particles(m.x, .5 + m.y, m.z, 14, c.body, 4.6, 5, .6, 'drop'); particles(m.x, .5, m.z, 5, c.light, 5, 3, .4, 'drop'); goo(m.x, m.z, c.body, .42 + m.size * .35); shockRing(m.x, .07, m.z, .3, 1.7 + m.size, c.light, .26, .7); },
    number(t, n, color) { if (settings.dmg && n >= 1) word({ x: t.x, z: t.z, height: (t.air || 0) + (t.size || 1) * .8 - .8, id: 0 }, '−' + Math.round(n), color ? '#' + color.toString(16).padStart(6, '0') : null, true); },
    shout(t, text, color) { if (time - shoutAt < .28) return; shoutAt = time; word({ x: t.x, z: t.z, height: (t.air || 0) + (t.size || 1) - 1, id: Math.floor(rollFx() * 9) }, text, '#' + color.toString(16).padStart(6, '0')); },
    reset() { bolts = []; rocks = []; cuts = []; guard.visible = shell.visible = false; for (const s of sets) s.mesh.count = 0; document.body.classList.remove('slow-time'); }
  });

  function slime(o, color, mood, look = 0) {
    const s = o.size, air = o.y > .03 ? .12 : Math.max(0, Math.sin(time * 9 + o.x * 2) * .05), wind = mood === 'wind' ? Math.sin(time * 42) * .05 : 0, high = s * (1 + air + wind) * (mood === 'wind' ? .82 : 1), wide = s * (1 - air * .5) * (mood === 'wind' ? 1.1 : 1), f = o.flash > .05;
    at(o.x, o.y, o.z, wide, high, wide, o.yaw); body.put(f ? 0xffffff : color);
    const fx = Math.sin(o.yaw), fz = Math.cos(o.yaw), y = o.y + high * .86;
    for (const k of [-1, 1]) { const ex = o.x + fx * wide * .84 + fz * wide * .33 * k, ez = o.z + fz * wide * .84 - fx * wide * .33 * k; at(ex, y, ez, wide * .24, high * .29, wide * .14, o.yaw); white.put(mood === 'sick' ? 0xd8ff9a : 0xffffff); at(ex + fx * wide * .09 + fz * look * .05, y + high * .01, ez + fz * wide * .09 - fx * look * .05, wide * .12, high * .17, wide * .08, o.yaw); dark.put(0xffffff); }
    return { fx, fz, high, wide };
  }
  const spot = new T.Vector3(), right = new T.Vector3(), front = new T.Vector3(); // The same three for every bar.
  function bar(x, y, z, k, w = .82, ghost = 0) { tempObject.position.set(x, y, z); tempObject.quaternion.copy(camera.quaternion); tempObject.scale.set(w + .07, .15, .01); rod.put(0x1b1422); spot.copy(tempObject.position); right.set(1, 0, 0).applyQuaternion(camera.quaternion); front.set(0, 0, 1).applyQuaternion(camera.quaternion); tempObject.position.addScaledVector(right, -(1 - k) * w / 2).addScaledVector(front, .03); tempObject.scale.set(Math.max(.02, w * k), .085, .01); rod.put(k > .5 ? 0xb8f06a : k > .25 ? 0xffc44d : 0xff5b4a); if (ghost > k + .01) { tempObject.position.copy(spot).addScaledVector(right, (k + ghost - 1) * w / 2).addScaledVector(front, .025); tempObject.scale.set(w * (ghost - k), .085, .01); rod.put(0xfff3d0); } }
  const A = new T.Vector3(), B = new T.Vector3(), C = new T.Vector3(), Z = new T.Vector3(0, 0, 1);
  function stick(a, b, w, color) { C.subVectors(b, a); const len = C.length(); if (len < .001) return; tempObject.position.addVectors(a, b).multiplyScalar(.5); tempObject.quaternion.setFromUnitVectors(Z, C.divideScalar(len)); tempObject.scale.set(w, w, len * 1.04); rod.put(0xf4fbff); tempObject.scale.set(w * 4.2, w * 4.2, len * 1.04); aura.put(color); }

  // Turns what was just placed round a point: a whole body that leans, not each of its parts.
  const tilt = (x, y, z, q) => { tempObject.position.x -= x; tempObject.position.y -= y; tempObject.position.z -= z; tempObject.position.applyQuaternion(q); tempObject.position.x += x; tempObject.position.y += y; tempObject.position.z += z; tempObject.quaternion.premultiply(q); };
  const tools = { hold, at, tilt, house: root, lift: (x, z) => SlimoHills.frame[0] ? lift({ x, z }) : 0, film: bank(low, new T.MeshStandardMaterial({ roughness: .04, transparent: true, opacity: .34, envMapIntensity: 1.8, depthWrite: false }), 150, 3), body, white, dark, ball, floor, rings, rod, aura, glow, spike, ice, hot, cube, gem, stick, bar, slime };
  function frame(dt) {
    const R = RUN.world; time += dt; globalThis.SlimoSkillFx?.step(dt); for (const s of sets) s.n = 0; globalThis.SlimoModels?.begin();
    if (R && mode === 'bot' && state.phase !== 'draft') {
      const p = state.p[0], b = state.p[1], m0 = fighters[0], px = m0.x ?? p.x, pz = m0.z ?? p.z, beat = time - tickAt > .12; if (beat) tickAt = time;
      for (const m of R.mobs) {
        if (m.age < 0) { at(m.x, .05, m.z, .7 + m.age, .001, .7 + m.age); rings.put(0xd8c3ff); continue; }
        const c = palette[m.color] || palette[0], s = m.st, cold = s?.frozen > 0, mood = m.wind > 0 ? 'wind' : s?.tox > 0 ? 'sick' : '', tint = m.kind === 'bomber' && m.wind > 0 && Math.sin(time * 30) > 0 ? 0xffffff : s?.burnT > 0 && Math.sin(time * 22) > .2 ? 0xff9a4a : s?.chillT > 0 ? 0x8fdcf5 : c.body, g = slime(m, tint, mood, m.side);
        at(m.x, .035, m.z, m.size * 1.2, 1, m.size * 1.2); floor.put(0x1d2a20);
        const top = m.y + g.high * 1.62;
        if (m.kind === 'bomber') { at(m.x, top + .1, m.z, .07, .2, .07); dark.put(0xffffff); at(m.x, top + .32, m.z, m.wind > 0 ? .2 : .12); ball.put(m.wind > 0 ? 0xffee70 : 0xff8a2c); }
        else if (m.kind === 'spitter') { at(m.x + g.fx * g.wide * 1.02, m.y + g.high * .5, m.z + g.fz * g.wide * 1.02, g.wide * (m.wind > 0 ? .36 : .25), g.high * (m.wind > 0 ? .36 : .25), g.wide * .34, m.yaw); ball.put(c.light); }
        else if (m.kind === 'brute') for (const k of [-1, 1]) { at(m.x + g.fz * g.wide * .55 * k, top - .12, m.z - g.fx * g.wide * .55 * k, .34 * m.size, .42 * m.size, .34 * m.size, 0, 0, -k * .5); spike.put(0xfff0d0); }
        else if (m.kind === 'healer') { at(m.x, top + .2, m.z, .1, .34, .1, m.yaw); rod.put(0xff5b78); at(m.x, top + .2, m.z, .34, .1, .1, m.yaw); rod.put(0xff5b78); if (m.beam > 0) { m.beam -= dt; A.set(m.x, m.y + .6, m.z); B.set(b.x, b.air + .9, b.z); stick(A, B, .035, 0xff9ab0); } }
        if (cold) { at(m.x, m.size * .8, m.z, m.size * 1.35, m.size * 1.35, m.size * 1.35, m.side); ice.put(0xd6f6ff); }
        if (m.hp < m.maxHp) bar(m.x, top + (m.kind === 'bomber' || m.kind === 'healer' ? .62 : .32), m.z, clamp(m.hp / m.maxHp, 0, 1));
        if (beat && s) { if (s.burnT > 0) particles(m.x, m.size, m.z, 1, 0xff9a3c, .8, 2.6, .5, 'drop'); if (s.tox > 0) particles(m.x, m.size, m.z, 1, 0xa8e03c, .7, 2.2, .6, 'drop'); }
      }
      const mine = palette[p.color] || palette[0];
      for (const a of R.allies) {
        if (a.kind === 'turret') { slime(a, 0x57c9a4, ''); const r = .55 - (a.flash > 0 ? .1 : 0); at(a.x + Math.sin(a.yaw) * r, .62, a.z + Math.cos(a.yaw) * r, .2, .2, .4, a.yaw); ball.put(0x8ff0cf); at(a.x, .05, a.z, .95, 1, .95); rings.put(0x8ff0cf); a.flash = Math.max(0, a.flash - dt * 5); continue; }
        slime(a, a.kind === 'pop' ? Math.sin(time * 26 + a.x) > .3 ? 0xffffa0 : 0xc4e03c : mine.body, ''); at(a.x, .035, a.z, a.size * 1.3, 1, a.size * 1.3); floor.put(a.kind === 'pop' ? 0xc4e03c : mine.light);
        if (a.kind === 'pal') { at(a.x, a.y + a.size * 1.7, a.z, a.size * .34, a.size * .2, a.size * .34); ball.put(0xffd45c); }
      }
      if (R.decoy) { const d = R.decoy, k = d.t / d.full; slime({ x: d.x, y: 0, z: d.z, size: d.size * (1 + (1 - k) * .25), yaw: d.yaw, flash: k < .5 && Math.sin(time * (14 + (1 - k) * 40)) > 0 ? 1 : 0 }, mine.body, 'wind'); at(d.x, .06, d.z, 3.4 * (1 - k), 1, 3.4 * (1 - k)); rings.put(0x8bf4be); }
      for (const s of R.shots) {
        const h = Math.atan2(s.vx, s.vz), k = Math.min(1, s.age * 9 + .3) * Math.min(1, s.life * 6);
        if (s.kind === 'blade') { at(s.x, s.y, s.z, .62 * k, .07, .2, h + time * 24); rod.put(0xe9fff8); aura.put(0x91f6df); }
        else if (s.kind === 'quill') { at(s.x, s.y, s.z, .07, .07, .42 * k, h); ball.put(s.color); }
        else if (s.type === 'fist') fist(s.x, s.y, s.z, h, .3 * k + .06);
else if (s.kind === 'magma') { at(s.x - s.vx * .012, s.y, s.z - s.vz * .012, s.size * .72 * k, s.size * .72 * k, s.size * 2.3 * k, h); hot.put(0xff4a0a); at(s.x, s.y + .03, s.z, s.size * .52 * k, s.size * .56 * k, s.size * 1.1 * k, h); hot.put(0xffdf6a); }
        else { at(s.x, s.y, s.z, s.size * k, s.size * k, s.size * (s.type === 'glob' ? 1.5 : 1.9) * k, h); ball.put(s.color); }
      }
      for (const q of R.darts) { at(q.x, q.y, q.z, .19, .19, .3, Math.atan2(q.vx, q.vz)); ball.put(0xff5a5a); at(q.x, .06, q.z, .3, 1, .3); floor.put(0xff5a5a); }
      for (const z of R.zones) {
        const k = Math.min(1, z.age * 6) * Math.min(1, z.life * 2.5), r = z.r * k, pulse = 1 + Math.sin(time * 5 + z.x) * .05;
        if (z.kind === 'hole') { at(z.x, .08, z.z, r * 1.02, 1, r * 1.02, -time * 3); floor.put(0x2a0f4a); for (let i = 0; i < 3; i++) { const q = (1 - (time * 1.3 + i / 3) % 1); at(z.x, .1 + i * .01, z.z, r * q, 1, r * q); rings.put(i % 2 ? 0xd9b3ff : 0x9a5cff); } at(z.x, .9, z.z, .62 * k, .62 * k, .62 * k); dark.put(0x000000); at(z.x, .9, z.z, 1.05 * k, .12, 1.05 * k, 0, .35); rings.put(0xe3c8ff); if (beat) { const a = rollFx() * TAU; particles(z.x + Math.sin(a) * r * .8, .3, z.z + Math.cos(a) * r * .8, 2, 0xc79bff, .6, 2, .5, 'drop'); } }
        else { at(z.x, .045 + (z.x * 7 % 1) * .004, z.z, r * 1.25 * pulse, 1, r * 1.25 * pulse, z.x); floor.put(z.color); if (z.kind === 'lava') { at(z.x, .055, z.z, r * .7 * pulse, 1, r * .7 * pulse, z.z); floor.put(0xffc23c); } if (beat && rollFx() < .35) particles(z.x + (rollFx() - .5) * z.r, .1, z.z + (rollFx() - .5) * z.r, 1, z.kind === 'lava' ? 0xffb03c : 0xb8e03c, .5, 2.4, .6, 'drop'); }
      }
      for (const s of R.strikes) {
        if (s.kind === 'spike') continue; const k = clamp(s.t / s.full, 0, 1);
        if (s.t < .95) { at(s.x, .06, s.z, s.r, 1, s.r); rings.put(s.side ? 0xff5040 : s.color); at(s.x, .05, s.z, s.r * (1 - k), 1, s.r * (1 - k)); floor.put(s.side ? 0xff7a50 : s.color); }
        if (s.kind === 'meteor' && s.t < .5) { const y = s.t * 30; at(s.x + y * .25, y + .4, s.z - y * .18, .5, .5, .5, time * 7, time * 5); hot.put(0xff5a14); at(s.x + y * .25 + .28, y + 1.5, s.z - y * .18 - .2, .3, 1.1, .3); hot.put(0xffd24a); }
        if (s.kind === 'bolt' && s.t < .06) RUN.view.bolt({ x: s.x, z: s.z, y: 9 }, { x: s.x, z: s.z, size: .1 }, 0x9fe0ff, true);
      }
      for (const q of R.bombs) { const k = q.t / 1.5; at(q.x, .42, q.z, .42 + Math.sin(time * (12 + (1 - k) * 30)) * .04); (Math.sin(time * (10 + (1 - k) * 34)) > .2 ? ball : dark).put(0xff6a3c); at(q.x, .06, q.z, q.r, 1, q.r); rings.put(0xff5040); at(q.x, .05, q.z, q.r * (1 - k), 1, q.r * (1 - k)); floor.put(0xff7a50); }
      if (p.hp > 0 && R.moons) { const rad = 1.5 + p.size * .85; for (let i = 0; i < R.moons; i++) { const a = R.spin * 2.6 + i / R.moons * TAU; at(px + Math.sin(a) * rad, p.air + .8 + Math.sin(time * 4 + i) * .12, pz + Math.cos(a) * rad, .27); ball.put(0x6cc4f5); } at(px, .07, pz, rad, 1, rad); rings.put(0xa8deff); }
      const ph = p.ranks.phantom; if (p.hp > 0 && ph) { const n = POW.all.phantom.levels[ph - 1].hands; for (let i = 0; i < n; i++) { const a = R.spin * 1.4 + i / n * TAU; fist(px + Math.sin(a) * 1.5 * p.size, p.air + 1.25 + Math.sin(time * 3 + i * 2) * .14, pz + Math.cos(a) * 1.5 * p.size, p.r, .24); } }
      if (p.hp > 0 && p.ranks.storm) { const y = p.air + 3.1 * p.size; for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + time * .3; at(px + Math.sin(a) * .62, y + (i % 2) * .14 + Math.sin(time * 2 + i) * .05, pz + Math.cos(a) * .42, .52, .36, .46); ball.put(R.cloudT < .16 ? 0xe9f1ff : 0x5c6690); } }
      if (R.slow > 0 && b.hp > 0) { at(b.x, .07, b.z, 1.9, 1, 1.9, -time); rings.put(0xff9cbc); }
      const s = b.st; if (s && b.hp > 0) { if (s.frozen > 0) { at(b.x, b.air + .85 * b.size, b.z, b.size * 1.5, b.size * 1.5, b.size * 1.5, .6); ice.put(0xd6f6ff); } if (beat) { if (s.burnT > 0) particles(b.x, b.size, b.z, 2, 0xff9a3c, 1.4, 3, .5, 'drop'); if (s.tox > 0) particles(b.x, b.size, b.z, 2, 0xa8e03c, 1.2, 2.6, .6, 'drop'); if (s.chillT > 0) particles(b.x, b.size * .6, b.z, 1, 0xc8f4ff, 1.2, 1, .6, 'dust'); } }
      if (b.hp > 0) R.elites.forEach((id, i) => { const r = b.size * (1.25 + i * .22) + Math.sin(time * 3 + i) * .04; at(b.x, .05 + i * .006, b.z, r, 1, r, time * (i % 2 ? 1 : -1)); rings.put(POW.elites[id].color); });
      shell.visible = R.shell > 0 && b.hp > 0 && !b.vanish; if (shell.visible) { shell.position.set(b.x, b.air + .9 * b.size, b.z); shell.scale.setScalar(b.size * 1.5); shell.rotation.y = time * .6; shell.material.opacity = .2 + .32 * R.shell / R.shellFull; }
      guard.visible = R.shield > 1 && p.hp > 0; if (guard.visible) { guard.position.set(px, p.air + .85 * p.size, pz); guard.scale.setScalar(p.size * 1.38 + Math.sin(time * 5) * .02); bubble.color.setHex(0xff8aa5); bubble.opacity = .1 + Math.min(.26, R.shield / 160); }
      if (p.ranks.overdrive && R.drive > .1 && beat) particles(px, .2, pz, Math.ceil(R.drive * 3), 0xff9cd0, 1.6, 3.6, .4, 'drop');
      document.body.classList.toggle('slow-time', R.slow > 0 && !R.over);
    }
    globalThis.SlimoLandView?.draw(dt, tools, time);
    for (let i = bolts.length - 1; i >= 0; i--) {
      const q = bolts[i]; q.life -= dt; if (q.life <= 0) { bolts.splice(i, 1); continue; }
      const n = 7, wide = q.fat ? .085 : .05, jag = q.fat ? .5 : .34, beat = Math.floor(q.life * 28); A.set(q.x, q.y, q.z);
      for (let k = 1; k <= n; k++) { const f = k / n, w = k === n ? 0 : jag, h = s => Math.sin((q.seed + k * 12.98 + beat * 7.7 + s) * 43.75) * w; B.set(q.x + (q.x2 - q.x) * f + h(1), q.y + (q.y2 - q.y) * f + h(5), q.z + (q.z2 - q.z) * f + h(9)); stick(A, B, wide * (q.life / .17 * .6 + .4), q.color); A.copy(B); }
    }
    for (let i = rocks.length - 1; i >= 0; i--) { const q = rocks[i]; q.age += dt; if (q.age > .85) { rocks.splice(i, 1); continue; } const k = Math.min(1, q.age * 14) * Math.min(1, (.85 - q.age) * 5); at(q.x, .85 * q.size * k - .1, q.z, q.size, q.size * k, q.size, q.yaw, q.lean); shard.put(q.color ??= ROCKY[inMeadow() ? WORLD.landAt(q.x, q.z)?.id : ''] || 0xc4a280); }
    for (let i = cuts.length - 1; i >= 0; i--) { const q = cuts[i]; q.life -= dt; if (q.life <= 0) { cuts.splice(i, 1); continue; } const k = q.life / .2; at(q.x, q.y, q.z, .05 * k, .09 * k, 4.4, q.a); rod.put(0xffffff); tempObject.scale.set(.2 * k, .3 * k, 4.6); aura.put(0xc9c6ff); }
    for (const s of sets) { s.mesh.count = s.n; s.mesh.visible = s.n > 0; if (s.n) s.mesh.instanceMatrix.needsUpdate = s.mesh.instanceColor.needsUpdate = true; }
    tempObject.rotation.set(0, 0, 0, 'XYZ');
  }
  function fist(x, y, z, yaw, s) {
    const fx = Math.sin(yaw), fz = Math.cos(yaw); at(x, y, z, s, s * .92, s * .9, yaw); ball.put(0xa866f0);
    for (let i = -1; i <= 1; i++) { at(x + fx * s * .72 + fz * i * s * .52, y + s * .18, z + fz * s * .72 - fx * i * s * .52, s * .36, s * .42, s * .36, yaw); ball.put(0xc08af8); }
    at(x + fz * s * .85 + fx * s * .2, y - s * .1, z - fx * s * .85 + fz * s * .2, s * .34); ball.put(0xc08af8);
  }
  return { frame, sound, fit };
})();
