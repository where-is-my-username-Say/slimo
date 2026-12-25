'use strict';
// Four themed versions of the Colosseum, plus the shared warning circles.
// Loads after slimo-game.js and reuses its geometry, so a theme costs only
// one floor texture, a recolour and a few instanced props.
const SlimoArenas = (() => {
  const themes = {
    candy: {
      stone: [0x8c3f74, 0xf28fb8, 0xfff0dc], crowd: 0xffa9d2, city: 0xd985bd, bronze: 0xfff3e0, ground: 0xc46aa2,
      fog: 0xf3a0c6, density: .006, sky: [0xffb3cf, 0x7fb8f0, 0xfff0c2, 0xffffff, 0xffd3e6], stars: 0,
      hemi: [0xfff0fa, 0xb0709c, .8], sun: [0xfff0d0, 1.22], rim: [0xbfe0ff, .5], exposure: .9,
      flame: [0x7fe3ff, 0xd5fbff, 0xff8fd0], glow: 0x8fdcff, flag: ['#ff6fa6', '#fff4dc'],
      weather: { colors: [0xff7fb0, 0xffe27a, 0x8fe7c8, 0x9fc8ff, 0xffffff], size: .17, fall: .7, sway: .8, add: false, opacity: .9 }
    },
    frost: {
      stone: [0x2f5579, 0x7fb4d6, 0xeafaff], crowd: 0xa8d4ef, city: 0x6f9cc2, bronze: 0x8fc4e4, ground: 0x7fa9c6,
      fog: 0xb5d8ec, density: .0115, sky: [0xcdeaf7, 0x4d86c0, 0xe9fbff, 0xffffff, 0xb5d7ee], stars: .15,
      hemi: [0xe6f6ff, 0x7aa3c4, .92], sun: [0xe9f4ff, 1.2], rim: [0xa7d3ff, .8], exposure: .98,
      flame: [0x6fd0ff, 0xe3fbff, 0x4f8dff], glow: 0x6fc4ff, flag: ['#2f6fae', '#e8faff'],
      weather: { colors: [0xffffff, 0xe6f7ff], size: .19, fall: 1.9, sway: 1.3, add: false, opacity: .92 }
    },
    volcano: {
      stone: [0x241a20, 0x5b3d40, 0xb98570], crowd: 0x9c4f3d, city: 0x2a1519, bronze: 0x40302e, ground: 0x1d1014,
      fog: 0x431c1c, density: .0115, sky: [0xd2481f, 0x1d0d18, 0xffa347, 0xff7a35, 0x3a1b20], stars: .1,
      hemi: [0xff9a70, 0x7c2a1c, .66], sun: [0xffa564, 1.3], rim: [0xff5a2e, .95], exposure: 1.12,
      flame: [0xff7a2e, 0xffd27a, 0xff3d1f], glow: 0xff6a24, flag: ['#2b1a1f', '#ff8a3c'],
      weather: { colors: [0xff8a3c, 0xffd07a, 0xff4d22], size: .13, fall: -1.7, sway: 1.1, add: true, opacity: .85 }
    },
    midnight: {
      stone: [0x1c1c46, 0x4b4a8c, 0xb6b4ec], crowd: 0x6b67b8, city: 0x15143a, bronze: 0x7f74c9, ground: 0x12122f,
      fog: 0x1d1c4a, density: .0095, sky: [0x3d3787, 0x080a24, 0xc7c4ff, 0x6a61bd, 0x23215a], stars: 1,
      hemi: [0xa9a6ff, 0x3b3478, .82], sun: [0xc9d0ff, 1.15], rim: [0xd98bff, .85], exposure: 1.16,
      flame: [0xb48bff, 0xf1e6ff, 0x7f5cff], glow: 0x9b7dff, flag: ['#272463', '#ffe7a0'],
      weather: { colors: [0xfff0b0, 0xcbb8ff, 0x9fe0ff], size: .15, fall: -.18, sway: 2.1, add: true, opacity: .8 }
    }
  };
  const order = Object.keys(themes);
  const W = 1280, H = 850;
  const c1 = new T.Color(), c2 = new T.Color();

  // ------------------------------------------------------------ floors
  function speckle(c, r, colors, count, size) {
    for (let i = 0; i < count; i++) { c.fillStyle = colors[Math.floor(r() * colors.length)]; c.fillRect(r() * W, r() * H, 1 + r() * size, 1 + r() * size); }
  }
  // Circles on the canvas stay circles on the stretched oval floor.
  function centred(c, draw) { c.save(); c.translate(W / 2, H / 2); c.scale(1, 1.74 * H / W); draw(); c.restore(); }
  function circle(c, radius, width, color) { c.beginPath(); c.arc(0, 0, radius, 0, TAU); c.lineWidth = width; c.strokeStyle = color; c.stroke(); }
  function crackPath(c, r, x, y, steps, length) {
    let a = r() * TAU; c.beginPath(); c.moveTo(x, y);
    for (let i = 0; i < steps; i++) { a += (r() - .5) * 1.5; x += Math.cos(a) * length * (.5 + r()); y += Math.sin(a) * length * (.5 + r()); c.lineTo(x, y); }
  }
  const floors = {
    candy(c, r) {
      c.fillStyle = '#ee7fb0'; c.fillRect(0, 0, W, H);
      for (let i = 0; i < 60; i++) { c.fillStyle = r() > .5 ? '#ffb3d255' : '#d9609a44'; c.beginPath(); c.ellipse(r() * W, r() * H, 40 + r() * 110, 24 + r() * 60, r() * 3, 0, TAU); c.fill(); }
      const bright = ['#ff5c93', '#ffe27a', '#7be0bb', '#8dbdff', '#ffffff'];
      for (let i = 0; i < 620; i++) { c.save(); c.translate(r() * W, r() * H); c.rotate(r() * TAU); c.fillStyle = bright[i % 5]; c.beginPath(); c.roundRect(-7, -2.2, 14, 4.4, 2.2); c.fill(); c.restore(); }
      centred(c, () => {
        for (let i = 0; i < 12; i++) {
          c.beginPath(); c.moveTo(0, 0);
          for (let t = 0; t <= 1.001; t += .05) { const a = i / 12 * TAU + t * 1.7; c.lineTo(Math.cos(a) * t * 190, Math.sin(a) * t * 190); }
          for (let t = 1; t >= -.001; t -= .05) { const a = (i + 1) / 12 * TAU + t * 1.7; c.lineTo(Math.cos(a) * t * 190, Math.sin(a) * t * 190); }
          c.fillStyle = i % 2 ? '#fff3e2' : '#f0578f'; c.fill();
        }
        circle(c, 194, 13, '#fff7ea'); circle(c, 212, 5, '#e34c86');
      });
    },
    frost(c, r) {
      const g = c.createRadialGradient(W / 2, H / 2, 40, W / 2, H / 2, W * .6); g.addColorStop(0, '#d8f3fd'); g.addColorStop(1, '#86bddc');
      c.fillStyle = g; c.fillRect(0, 0, W, H); speckle(c, r, ['#ffffff50', '#5f9cc233'], 6000, 3);
      for (let i = 0; i < 46; i++) { crackPath(c, r, r() * W, r() * H, 9, 26); c.lineWidth = 4; c.strokeStyle = '#4f93bd3d'; c.stroke(); c.lineWidth = 1.6; c.strokeStyle = '#ffffffd0'; c.stroke(); }
      for (let i = 0; i < 24; i++) { c.beginPath(); c.ellipse(r() * W, r() * H, 90 + r() * 120, 60 + r() * 90, r() * 3, r() * 3, 3 + r() * 3); c.lineWidth = 1.5; c.strokeStyle = '#ffffff77'; c.stroke(); }
      centred(c, () => {
        circle(c, 196, 10, '#3f7fb3'); circle(c, 178, 3, '#ffffff'); c.lineCap = 'round';
        for (let i = 0; i < 6; i++) { c.save(); c.rotate(i / 6 * TAU); c.strokeStyle = '#3f7fb3'; c.lineWidth = 11; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -148); for (const y of [-58, -100]) { c.moveTo(0, y); c.lineTo(34, y - 34); c.moveTo(0, y); c.lineTo(-34, y - 34); } c.stroke(); c.restore(); }
      });
    },
    volcano(c, r, glow) {
      c.fillStyle = glow ? '#000' : '#33262a'; c.fillRect(0, 0, W, H);
      if (!glow) { speckle(c, r, ['#54403f66', '#1a1114aa', '#6d4a3f3d'], 15000, 5); } else for (let i = 0; i < 45000; i++) r();
      for (let i = 0; i < 58; i++) {
        crackPath(c, r, r() * W, r() * H, 12, 25); c.lineJoin = 'round';
        if (glow) { c.lineWidth = 11; c.strokeStyle = '#ff3a0a22'; c.stroke(); c.lineWidth = 4; c.strokeStyle = '#ff5a1480'; c.stroke(); c.lineWidth = 1.6; c.strokeStyle = '#ffd27a'; c.stroke(); }
        else { c.lineWidth = 9; c.strokeStyle = '#140b0d'; c.stroke(); c.lineWidth = 2.5; c.strokeStyle = '#b83a18'; c.stroke(); }
      }
      centred(c, () => {
        const main = glow ? '#ff7a24' : '#8c3a22'; circle(c, 196, 9, main); circle(c, 176, 3, main);
        c.beginPath(); for (let i = 0; i < 3; i++) { const a = i / 3 * TAU - Math.PI / 2; c.lineTo(Math.cos(a) * 170, Math.sin(a) * 170); } c.closePath(); c.lineWidth = 7; c.strokeStyle = main; c.stroke(); circle(c, 56, 8, main);
      });
    },
    midnight(c, r, glow) {
      c.fillStyle = glow ? '#000' : '#2b2b63'; c.fillRect(0, 0, W, H);
      if (!glow) for (let y = 0; y < H; y += 53) for (let x = 0; x < W; x += 80) { c.fillStyle = ['#30306e', '#282859', '#363679'][Math.floor(r() * 3)]; c.fillRect(x + 2, y + 2, 76, 49); } else for (let i = 0; i < 256; i++) r();
      const dots = []; for (let i = 0; i < 130; i++) dots.push([r() * W, r() * H, 1 + r() * 3.2]);
      c.fillStyle = glow ? '#bfb5ff' : '#e6e1ff'; for (const [x, y, s] of dots) { c.beginPath(); c.arc(x, y, s, 0, TAU); c.fill(); }
      c.strokeStyle = glow ? '#4b43a0' : '#8f87dc88'; c.lineWidth = 1.6;
      for (let i = 0; i + 4 < dots.length; i += 5) { const near = dots.slice(i + 1).filter(d => Math.hypot(d[0] - dots[i][0], d[1] - dots[i][1]) < 150).slice(0, 2); for (const d of near) { c.beginPath(); c.moveTo(dots[i][0], dots[i][1]); c.lineTo(d[0], d[1]); c.stroke(); } }
      centred(c, () => {
        const gold = glow ? '#c99a45' : '#f0cf83'; circle(c, 196, 8, gold); circle(c, 180, 2.5, gold);
        for (let i = 0; i < 16; i++) { c.save(); c.rotate(i / 16 * TAU); c.fillStyle = gold; c.beginPath(); c.moveTo(0, -172); c.lineTo(i % 2 ? 6 : 13, -108); c.lineTo(i % 2 ? -6 : -13, -108); c.fill(); c.restore(); }
        c.fillStyle = gold; c.beginPath(); c.arc(0, 0, 88, 0, TAU); c.fill(); c.fillStyle = glow ? '#000' : '#2b2b63'; c.beginPath(); c.arc(32, -18, 74, 0, TAU); c.fill();
      });
    }
  };
  const floorCache = { rome: sand.material };
  function floorFor(name) {
    if (floorCache[name]) return floorCache[name];
    const paint = glow => texture(W, H, c => floors[name](c, seeded(4100 + order.indexOf(name)), glow));
    const params = { map: paint(false), roughness: name === 'frost' ? .26 : name === 'candy' ? .6 : .9, metalness: name === 'frost' ? .08 : 0 };
    if (name === 'volcano' || name === 'midnight') Object.assign(params, { emissive: 0xffffff, emissiveMap: paint(true), emissiveIntensity: name === 'volcano' ? .95 : .4 });
    return floorCache[name] = standard(0xffffff, params);
  }
  const flagCache = { rome: flagMat.map };
  function flagFor(name) {
    const [base, mark] = themes[name].flag;
    return flagCache[name] ||= texture(128, 256, c => {
      c.fillStyle = base; c.fillRect(0, 0, 128, 256); c.strokeStyle = mark; c.lineWidth = 5; c.strokeRect(10, 6, 108, 244);
      c.fillStyle = mark; c.beginPath(); c.arc(64, 118, 32, 0, TAU); c.fill(); c.fillStyle = base;
      c.beginPath(); c.arc(52, 114, 5, 0, TAU); c.arc(76, 114, 5, 0, TAU); c.fill(); c.fillRect(52, 128, 24, 5);
      for (let i = 0; i < 3; i++) { c.fillStyle = mark; c.fillRect(34, 172 + i * 17, 60, 7); }
    });
  }

  // ------------------------------------------------------------ recolouring
  const originals = [];
  {
    const seen = new Set(), skip = new Set([sky.material, sand.material, flagMat, crowdMat, floorGlow]);
    const add = mat => { if (mat?.isMaterial && mat.color && !seen.has(mat) && !skip.has(mat) && !mat.isPointsMaterial && !mat.isSpriteMaterial) { seen.add(mat); originals.push({ mat, color: mat.color.clone() }); } };
    const flames = new Set(torches.flatMap(t => t.leaves.map(l => l.material)));
    for (const f of flames) skip.add(f);
    for (const root of romanSet) root.traverse(o => { if (o.isInstancedMesh && o.instanceColor) originals.push({ mesh: o, colors: o.instanceColor.array.slice(), crowd: o.material === crowdMat }); if (o.isMesh) add(o.material); });
  }
  const striped = romanSet.find(o => o.isInstancedMesh && o.geometry === cylinder && o.count === flutes.length);
  const cityMesh = romanSet.find(o => o.isInstancedMesh && o.count === city.length);
  const luminance = (r, g, b) => r * .3 + g * .59 + b * .11;
  function ramp(stone, light, target) {
    const t = clamp((light - .18) / .6, 0, 1);
    return t < .55 ? target.setHex(stone[0]).lerp(c2.setHex(stone[1]), t / .55) : target.setHex(stone[1]).lerp(c2.setHex(stone[2]), (t - .55) / .45);
  }
  function recolour(theme) {
    for (const entry of originals) {
      if (entry.mat) {
        if (!theme) entry.mat.color.copy(entry.color);
        else if (entry.mat === ground.material) entry.mat.color.setHex(theme.ground);
        else if (entry.mat === bronze) entry.mat.color.setHex(theme.bronze);
        else if (entry.mat !== rock && entry.color.r + entry.color.g + entry.color.b < 2.95) ramp(theme.stone, luminance(entry.color.r, entry.color.g, entry.color.b), entry.mat.color);
        continue;
      }
      const { mesh, colors, crowd } = entry, out = mesh.instanceColor.array;
      if (!theme) out.set(colors);
      else for (let i = 0; i < colors.length; i += 3) {
        if (crowd) c1.setRGB(colors[i], colors[i + 1], colors[i + 2]).lerp(c2.setHex(theme.crowd), .58);
        else if (mesh === cityMesh) c1.setHex(theme.city).multiplyScalar(.86 + (i % 9) * .03);
        else if (mesh === striped && theme === themes.candy) c1.setHex(i / 3 % 2 ? 0xf04f88 : 0xffffff);
        else ramp(theme.stone, luminance(colors[i], colors[i + 1], colors[i + 2]), c1);
        out[i] = c1.r; out[i + 1] = c1.g; out[i + 2] = c1.b;
      }
      mesh.instanceColor.needsUpdate = true;
    }
  }

  // ------------------------------------------------------------ props
  const sets = {};
  function batch(group, geometry, material, rows, shadow = false) { const mesh = instances(geometry, material, rows, shadow); scene.remove(mesh); group.add(mesh); return mesh; }
  const round = new T.SphereGeometry(1, 16, 12), cone = new T.ConeGeometry(1, 1, 6), smoothCone = new T.ConeGeometry(1, 1, 20), disc = new T.CylinderGeometry(1, 1, 1, 28);
  const builders = {
    candy(group, r) {
      const sticks = [], pops = [], inner = [], drops = [], colors = [0xff5f9a, 0x7fdcc0, 0xffd66b, 0x9cc0ff, 0xff9a6b];
      for (let i = 0; i < 14; i++) {
        const a = (i + .3 + r() * .3) / 14 * TAU, [x, z, yaw] = arcPoint(a, 30 + r() * 7), h = 16 + r() * 8, s = 3.1 + r() * 1.6;
        sticks.push([x, h / 2, z, 0, .36, h, .36, 0xfff6ea]); pops.push([x, h + s * .7, z, yaw, s, s, .7, colors[i % 5]]); inner.push([x * .99, h + s * .7, z * .99, yaw, s * .58, s * .58, .78, 0xfff6ea]);
      }
      for (let i = 0; i < 46; i++) { const [x, z] = arcPoint(r() * TAU, 17.05 + r() * .75), s = .24 + r() * .42; drops.push([x, s * .42, z, 0, s, s * .95, s, colors[i % 5]]); }
      batch(group, cylinder, standard(0xffffff, { roughness: .5 }), sticks); const candy = standard(0xffffff, { roughness: .3 });
      batch(group, round, candy, pops); batch(group, round, candy, inner); batch(group, round, candy, drops, true);
    },
    frost(group, r) {
      const spires = [], shards = []; const ice = standard(0xffffff, { roughness: .16, metalness: .12, emissive: 0x2f6f9c, emissiveIntensity: .22 });
      for (let i = 0; i < 34; i++) { const [x, z] = arcPoint(r() * TAU, 30 + r() * 13), h = 13 + r() * 18; spires.push([x, h / 2 - 1, z, r() * 3, 1.9 + r() * 2.4, h, 1.9 + r() * 2, [0xa9dcf5, 0xd9f5ff, 0x7fbfe3][i % 3], (r() - .5) * .22]); }
      for (let i = 0; i < 60; i++) { const [x, z] = arcPoint(r() * TAU, 17.0 + r() * .85), h = .5 + r() * 1.5; shards.push([x, h * .42, z, r() * 3, .18 + r() * .25, h, .18 + r() * .22, [0xc7f0ff, 0x8fd0f0, 0xffffff][i % 3], (r() - .5) * .7]); }
      batch(group, cone, ice, spires); batch(group, cone, ice, shards, true);
    },
    volcano(group, r) {
      const peaks = [], rims = [], rocks = [], coals = [];
      for (const [x, z, s] of [[-30, -88, 1], [58, -66, .62], [-78, 34, .7], [36, 84, .8]]) { peaks.push([x, 21 * s, z, 0, 46 * s, 62 * s, 46 * s, 0x2b1519]); rims.push([x, 47 * s, z, 0, 7.2 * s, 11 * s, 7.2 * s, 0xff7a2a]); }
      for (let i = 0; i < 52; i++) { const [x, z] = arcPoint(r() * TAU, 17.0 + r() * .85), s = .2 + r() * .55; rocks.push([x, s * .4, z, r() * 3, s, s * .8, s, 0x2f2226, r() * .4]); if (i % 3 === 0) coals.push([x * .985, .12, z * .985, r() * 3, s * .5, s * .4, s * .5, 0xff6a24]); }
      const hot = new T.MeshBasicMaterial({ color: 0xffffff, toneMapped: false, fog: false });
      batch(group, smoothCone, new T.MeshBasicMaterial({ color: 0xffffff, fog: false }), peaks); batch(group, smoothCone, hot, rims);
      batch(group, new T.DodecahedronGeometry(1, 0), standard(0xffffff), rocks, true); batch(group, new T.DodecahedronGeometry(1, 0), hot, coals);
    },
    midnight(group, r) {
      const moon = addMesh(new T.SphereGeometry(13, 32, 24), new T.MeshBasicMaterial({ color: 0xfff3cf, toneMapped: false, fog: false }), group, -38, 46, -104);
      const halo = new T.Sprite(new T.SpriteMaterial({ map: radial, color: 0xbfb0ff, opacity: .5, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false }));
      halo.position.copy(moon.position); halo.scale.set(78, 78, 1); group.add(halo);
      const craters = []; for (let i = 0; i < 9; i++) craters.push([-38 + (r() - .3) * 15, 46 + (r() - .5) * 15, -92.5 + r(), 0, 1 + r() * 1.7, 1 + r() * 1.7, .3, 0xe6d3a4]);
      batch(group, round, new T.MeshBasicMaterial({ color: 0xffffff, toneMapped: false, fog: false }), craters);
      const lamps = [], caps = [], crystals = [];
      for (let i = 0; i < 26; i++) { const a = i / 26 * TAU, [x, z] = arcPoint(a, 19.5 + (i % 3) * 1.6), y = 9.2 + Math.sin(i * 2.1) * 1.8 + (i % 3) * 1.5; lamps.push([x, y, z, 0, .42, .56, .42, [0xffd98a, 0xff9fd6, 0x9fd6ff][i % 3]]); caps.push([x, y + .58, z, 0, .24, .13, .24, 0x3a3674]); }
      for (let i = 0; i < 40; i++) { const [x, z] = arcPoint(r() * TAU, 17.0 + r() * .85), h = .5 + r() * 1.1; crystals.push([x, h * .42, z, r() * 3, .17 + r() * .2, h, .17 + r() * .2, [0x8f7dff, 0xc9a6ff, 0x6f8dff][i % 3], (r() - .5) * .6]); }
      const glow = new T.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }); group.userData.lamps = [batch(group, round, glow, lamps), batch(group, cylinder, standard(0xffffff), caps)];
      batch(group, cone, standard(0xffffff, { emissive: 0x5a3fd0, emissiveIntensity: .7, roughness: .3 }), crystals, true);
    }
  };
  function propsFor(name) {
    if (sets[name]) return sets[name];
    const group = new T.Group(); builders[name](group, seeded(900 + order.indexOf(name) * 37)); scene.add(group);
    return sets[name] = group;
  }

  // ------------------------------------------------------------ weather
  const FLAKES = coarse ? 130 : 260, flakes = [], flakeRand = seeded(7171);
  for (let i = 0; i < FLAKES; i++) flakes.push([flakeRand() * 60 - 30, flakeRand() * 13, flakeRand() * 36 - 18, flakeRand() * TAU, .6 + flakeRand() * .8]);
  const flakeGeometry = new T.BufferGeometry();
  flakeGeometry.setAttribute('position', new T.BufferAttribute(new Float32Array(FLAKES * 3), 3));
  flakeGeometry.setAttribute('color', new T.BufferAttribute(new Float32Array(FLAKES * 3), 3));
  const weather = new T.Points(flakeGeometry, new T.PointsMaterial({ size: .17, map: radial, transparent: true, depthWrite: false, vertexColors: true, toneMapped: false }));
  weather.frustumCulled = false; weather.visible = false; scene.add(weather);

  let current = 'rome';
  function apply(name) {
    const key = themes[name] ? name : 'rome', theme = themes[key];
    const roman = !inMeadow();
    for (const [id, group] of Object.entries(sets)) group.visible = roman && id === key;

    weather.visible = roman && !!theme;
    if (!roman) return;
    sand.material = key === 'rome' ? floorCache.rome : floorFor(key);
    flagMat.map = key === 'rome' ? flagCache.rome : flagFor(key);
    if (current !== key) recolour(theme);
    const uniforms = sky.material.uniforms, colors = theme?.sky || [0x8a3e38, 0x1d163c, 0xa64514, 0xe06636, 0x401f38];
    ['uLow', 'uHigh', 'uSun', 'uCloudLit', 'uCloudDark'].forEach((id, i) => uniforms[id].value.setHex(colors[i]));
    uniforms.uStars.value = theme?.stars || 0;
    uniforms.uPlain.value = theme ? 1 : 0;
    const flame = theme?.flame || [0xff984d, 0xffd183, 0xf75b32], glow = theme?.glow || 0xff812e;
    for (const t of torches) { t.leaves.forEach((leaf, i) => leaf.material.color.setHex(flame[i])); t.glow.material.color.setHex(glow); }
    floorGlow.color.setHex(theme?.glow || 0xff8b43);
    current = key;
    if (!theme) return;
    propsFor(key).visible = true;
    scene.fog = fogs[key] ||= new T.FogExp2(theme.fog, theme.density + globalThis.SlimoAir.ARENA);
    scene.background.setHex(theme.fog);
    hemisphere.color.setHex(theme.hemi[0]); hemisphere.groundColor.setHex(theme.hemi[1]); hemisphere.intensity = theme.hemi[2];
    sun.color.setHex(theme.sun[0]); sun.intensity = theme.sun[1]; rim.color.setHex(theme.rim[0]); rim.intensity = theme.rim[1];
    renderer.toneMappingExposure = theme.exposure;
    const w = theme.weather, color = flakeGeometry.attributes.color;
    weather.material.size = w.size; weather.material.opacity = w.opacity; weather.material.blending = w.add ? T.AdditiveBlending : T.NormalBlending; weather.material.needsUpdate = true;
    for (let i = 0; i < FLAKES; i++) { c1.setHex(w.colors[i % w.colors.length]); color.setXYZ(i, c1.r, c1.g, c1.b); }
    color.needsUpdate = true;
  }
  const fogs = {}, rimColour = rim.color.clone();
  function reset() { rim.color.copy(rimColour); }
  function animate(time) {
    const theme = themes[current];
    if (!theme || inMeadow()) return;
    dust.visible = false;
    weather.visible = settings.quality > 0 && !settings.reduced;
    if (weather.visible) {
      const w = theme.weather, position = flakeGeometry.attributes.position;
      for (let i = 0; i < FLAKES; i++) {
        const [x, y, z, p, v] = flakes[i];
        let h = (y - time * w.fall * v) % 13; if (h < 0) h += 13;
        position.setXYZ(i, x + Math.sin(time * .5 + p) * w.sway, h, z + Math.cos(time * .43 + p) * w.sway);
      }
      position.needsUpdate = true;
    }
    if (current === 'volcano') sand.material.emissiveIntensity = settings.reduced ? .9 : .86 + Math.sin(time * 1.7) * .2;
    const lamps = sets.midnight?.userData.lamps;
    if (lamps && !settings.reduced) for (const mesh of lamps) mesh.position.y = Math.sin(time * .9) * .22;
  }

  // ------------------------------------------------------------ warnings and pickups
  const pool = [], full = new T.CircleGeometry(1, 48), hoop = new T.RingGeometry(.87, 1, 64), dim = new T.RingGeometry(.84, 1.06, 64), band = new T.CylinderGeometry(1, 1.02, 1, 72, 1, true), thin = new T.RingGeometry(.955, 1, 80);
  function marker() {
    const g = new T.Group();
    const dark = addMesh(dim, fxMaterial(0x140812, .78), g, 0, 0, .004), fill = addMesh(full, fxMaterial(0xff5533, .2), g), edge = addMesh(hoop, fxMaterial(0xff5533, .9), g, 0, 0, .012), wave = addMesh(thin, fxMaterial(0xffa040, .95), g, 0, 0, .02);
    const flame = addMesh(band, fxMaterial(0xffa040, .62), g, 0, 0, .36); flame.rotation.x = Math.PI / 2;
    g.rotation.x = -Math.PI / 2; g.renderOrder = 2; scene.add(g);
    return { g, dark, fill, edge, wave, flame };
  }
  const dropMesh = new T.Group();
  { const gum = addMesh(round, standard(0xff5f9a, { roughness: .25, emissive: 0xb02a66, emissiveIntensity: .35 }), dropMesh, 0, .5, 0); gum.scale.set(.52, .62, .52); gum.castShadow = true; const base = addMesh(full, fxMaterial(0xfff0a8, .4), dropMesh, 0, .07, 0); base.rotation.x = -Math.PI / 2; base.scale.setScalar(1.15); scene.add(dropMesh); dropMesh.visible = false; }
  const well = new T.Group();
  {
    const beam = addMesh(new T.CylinderGeometry(1, 1, 1, 40, 1, true), new T.MeshBasicMaterial({ color: 0x8f9cff, transparent: true, opacity: .045, side: T.DoubleSide, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false }), well, 0, 5, 0);
    beam.scale.set(3, 10, 3); const pad = addMesh(full, fxMaterial(0xdfe3ff, .26), well, 0, .052, 0); pad.rotation.x = -Math.PI / 2; pad.scale.setScalar(3);
    const edge = addMesh(thin, fxMaterial(0xfff0b8, .9), well, 0, .06, 0); edge.rotation.x = -Math.PI / 2; edge.scale.setScalar(3); scene.add(well); well.visible = false;
  }
  function drawRules(session, time) {
    const list = session?.hazards || [];
    while (pool.length < list.length) pool.push(marker());
    pool.forEach((m, i) => {
      const h = list[i]; m.g.visible = !!h && !h.hidden; if (!h) return;
      m.g.position.set(h.x, .058 + i * .0015, h.z);
      const color = h.color || 0xff5533;
      if (h.kind === 'ring') {
        m.fill.visible = m.edge.visible = false; m.dark.visible = m.wave.visible = m.flame.visible = true;
        const growing = h.age >= h.delay, size = growing ? h.r : 1.6 + Math.sin(time * 24) * .12;
        m.wave.scale.setScalar(Math.max(.2, size) * 1.02); m.wave.material.color.setHex(color); m.wave.material.opacity = growing ? .98 : .6;
        // A low wall of light, so it reads as something to jump over.
        m.flame.scale.set(m.wave.scale.x, growing ? .8 : .3, m.wave.scale.x); m.flame.position.z = growing ? .4 : .15; m.flame.material.color.setHex(color); m.dark.scale.setScalar(m.wave.scale.x * .985);
      } else {
        const t = clamp(h.age / h.delay, 0, 1); m.flame.visible = false; m.dark.visible = m.fill.visible = m.edge.visible = m.wave.visible = true; m.dark.scale.setScalar(h.radius);
        for (const part of [m.fill, m.edge, m.wave]) part.material.color.setHex(color);
        m.fill.scale.setScalar(h.radius * t); m.edge.scale.setScalar(h.radius); m.wave.scale.setScalar(h.radius * t);
        m.fill.material.opacity = .34 + t * .34; m.edge.material.opacity = t > .72 && Math.sin(time * 40) > 0 ? 1 : .9;
      }
    });
    const drop = session?.gumdrop; dropMesh.visible = !!drop;
    if (drop) { dropMesh.position.set(drop.x, .12 + Math.sin(time * 3.4) * .13, drop.z); dropMesh.rotation.y = time * 1.6; }
    const moonwell = session?.well; well.visible = !!moonwell;
    if (moonwell) { well.position.set(moonwell.x, 0, moonwell.z); well.rotation.y = time * .3; }
  }
  return { themes, apply, reset, animate, drawRules, get current() { return current; } };
})();
