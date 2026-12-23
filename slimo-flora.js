'use strict';
// Flower fields: daisies, tulips, poppies and bellflowers in the meadows, the gardens of the town and along the roads, and
// blossoms that glow blue and violet at night in the swamp and the Arcane Wastes. All flowers of one kind are one draw call.
// They bend in the same wind as the grass and the trees. Loads after slimo-trees.js and before slimo-graphics.js.
globalThis.SlimoFlora = (() => {
  const W = WORLD, G = W.grid, CELL = 14, NX = Math.ceil(G.width / CELL), NZ = Math.ceil(G.height / CELL), pick = seeded(40961), group = new T.Group(); group.name = 'Flowers'; groveRoot.add(group);
  // ------------------------------------------------------------ five shapes, 1 high. Corner colour: r petal, g dark part or middle, b stem and leaf.
  const KINDS = {
    daisy(b) { b.stem(.94); for (let i = 0; i < 8; i++) b.petal(i / 8 * TAU, .94, .05, .30, .085, .05); b.heart(.975, .085); },
    tulip(b) { b.stem(.78); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, r = .13, w = .62; b.tri([Math.sin(a - w) * r * .9, .80, Math.cos(a - w) * r * .9], [Math.sin(a + w) * r * .9, .80, Math.cos(a + w) * r * .9], [Math.sin(a) * r * 1.15, 1.08 + (i % 2) * .03, Math.cos(a) * r * 1.15], i % 2 ? 0 : .22); } for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, c = (i + 1) / 6 * TAU, r = .125; b.tri([0, .74, 0], [Math.sin(c) * r, .82, Math.cos(c) * r], [Math.sin(a) * r, .82, Math.cos(a) * r], .3); } },
    poppy(b) { b.stem(.86); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; b.petal(a, .86, .03, .27, .17, .13); } b.heart(.90, .07, 1); },
    bell(b) { b.stem(1); for (let i = 0; i < 7; i++) { const a = i * 2.4, y = .96 - i * .085, r = .10 + i * .012; for (let k = 0; k < 3; k++) { const c = k / 3 * TAU, w = .075, x = Math.sin(a) * r, z = Math.cos(a) * r; b.tri([x, y, z], [x + Math.sin(c) * w, y - .12, z + Math.cos(c) * w], [x + Math.sin(c + 2.1) * w, y - .12, z + Math.cos(c + 2.1) * w], k ? 0 : .25); } } },
    glow(b) { b.stem(.8); for (let i = 0; i < 6; i++) { b.petal(i / 6 * TAU, .8, .02, .27, .10, .20); b.petal(i / 6 * TAU + .52, .82, .02, .15, .07, .22); } b.heart(.9, .06); }
  };
  function build(kind) {
    const pos = [], col = []; const v = (p, c) => { pos.push(...p); col.push(...c); };
    KINDS[kind]({
      tri(a, b, c, dark) { for (const p of [a, b, c]) v(p, [1 - dark, 0, 0]); },
      petal(a, y, near, far, w, up) { const s = Math.sin(a), c = Math.cos(a), at = (r, q, h) => [s * r + c * q, h, c * r - s * q], mid = near + (far - near) * .62; v(at(near, 0, y), [.72, 0, 0]); v(at(mid, w, y + up * .7), [1, 0, 0]); v(at(mid, -w, y + up * .7), [.92, 0, 0]); v(at(mid, w, y + up * .7), [1, 0, 0]); v(at(far, 0, y + up), [1, 0, 0]); v(at(mid, -w, y + up * .7), [.92, 0, 0]); },
      heart(y, r, black = 0) { for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, c = (i + 1) / 6 * TAU; v([0, y + r * .5, 0], [black, 1, 0]); v([Math.sin(a) * r, y, Math.cos(a) * r], [black, .8, 0]); v([Math.sin(c) * r, y, Math.cos(c) * r], [black, .8, 0]); } },
      stem(h) { for (const [x, z] of [[.016, 0], [0, .016]]) { v([-x, 0, -z], [0, 0, .6]); v([x, 0, z], [0, 0, .6]); v([0, h, 0], [0, 0, 1]); } for (const a of [.6, 3.5]) { const s = Math.sin(a), c = Math.cos(a); v([0, .04, 0], [0, 0, .6]); v([s * .12 + c * .035, .26, c * .12 - s * .035], [0, 0, .9]); v([s * .22, .42, c * .22], [0, 0, 1]); } }
    });
    const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(pos.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setAttribute('part', new T.Float32BufferAttribute(col, 3)); return g;
  }

  // ------------------------------------------------------------ where they grow. Only on free ground of the world's own grid.
  const COLORS = { daisy: [0xffffff, 0xfff6d8, 0xffe07a], tulip: [0xff5a6a, 0xffc83c, 0xff8ac0, 0xb06cff, 0xff8a3c], poppy: [0xff4a34, 0xff6a3a, 0xff8a5a], bell: [0x6f8cff, 0x9a7cff, 0x5ab4ff], glow: [0x5ad8ff, 0x7a8cff, 0xc070ff] };
  const GROWS = { meadow: [['daisy', 3], ['tulip', 3], ['poppy', 2], ['bell', 2]], hollow: [['glow', 3], ['bell', 1]], lake: [['bell', 1], ['daisy', 1]], ruins: [['poppy', 3], ['daisy', 1]], crystals: [['glow', 4], ['bell', 1]], obsidian: [['poppy', 1]] };
  const FIELDS = { meadow: 120, hollow: 56, lake: 16, ruins: 26, crystals: 54, obsidian: 9 }, names = Object.keys(KINDS), cells = new Map(); let total = 0; const tally = Object.fromEntries(names.map(n => [n, 0]));
  const choose = list => { let n = pick() * list.reduce((s, q) => s + q[1], 0); for (const [id, w] of list) if ((n -= w) <= 0) return id; return list[0][0]; };
  // Never on the beach and never on the water: they stop well before the shore.
  const dry = (x, z) => W.inTown(x, z) || W.sea.ring(x, z) < .965 && Math.hypot(x / W.x, z / W.z) < .965 && SlimoHills.rise(x, z) > 2.1;
  const open = (x, z) => dry(x, z) && G.at(x, z) === G.kinds.FREE && G.at(x + .4, z) === G.kinds.FREE && G.at(x - .4, z) === G.kinds.FREE;
  function seed(kind, x, z, size, hue) { if (!open(x, z)) return false; const k = Math.floor((z + G.height / 2) / CELL) * NX + Math.floor((x + G.width / 2) / CELL); let cell = cells.get(k); if (!cell) cells.set(k, cell = { x: (k % NX + .5) * CELL - G.width / 2, z: (Math.floor(k / NX) + .5) * CELL - G.height / 2, kinds: {} }); (cell.kinds[kind] ||= []).push(x, z, size, pick() * TAU, hue); total++; tally[kind]++; return true; }
  // A field is one kind in one or two neighbouring colours, thick in the middle and loose at the rim.
  function field(kind, cx, cz, r, thick = 1.5) { const list = COLORS[kind], c = Math.floor(pick() * list.length), n = Math.round(r * r * 3.14 * thick), turn = pick() * TAU, flat = .55 + pick() * .45; for (let i = 0; i < n; i++) { const a = pick() * TAU, d = r * Math.pow(pick(), .62), u = Math.sin(a) * d, v = Math.cos(a) * d * flat, x = cx + u * Math.cos(turn) + v * Math.sin(turn), z = cz + v * Math.cos(turn) - u * Math.sin(turn); seed(kind, x, z, .42 + pick() * .30, list[pick() < .74 ? c : (c + 1) % list.length]); } }
  for (const q of W.zones) { const list = GROWS[q.id]; for (let i = 0; i < FIELDS[q.id]; i++) { const a = pick() * TAU, d = 12 + pick() * (q.r + 10), x = q.x + Math.sin(a) * d, z = q.z + Math.cos(a) * d; if (open(x, z) && W.landAt(x, z).id === q.id) field(choose(list), x, z, 2.2 + pick() * 4.4, q.id === 'lake' || q.id === 'obsidian' ? .7 : 2.1); } }
  for (const road of W.roads) for (let i = 6; i < road.points.length; i += 5) { const p = road.points[i]; if (W.inTown(p.x, p.z)) continue; const id = W.landAt(p.x, p.z).id, a = pick() * TAU, d = 4 + pick() * 2.6; if (id !== 'obsidian' && pick() < .7) field(choose(GROWS[id]), p.x + Math.sin(a) * d, p.z + Math.cos(a) * d, 1.1 + pick() * 1.5, 2); }
  for (const b of W.blocks) { const area = (b.x1 - b.x0) * (b.z1 - b.z0); for (let i = 0; i < Math.ceil(area / 20); i++) field(choose([['tulip', 4], ['daisy', 3], ['bell', 2]]), b.x0 + pick() * (b.x1 - b.x0), b.z0 + pick() * (b.z1 - b.z0), .9 + pick() * 1.1, 3); }
  for (const p of W.props) if (p.kind === 'flowers' || p.kind === 'fountain') field(choose([['tulip', 2], ['daisy', 1]]), p.x, p.z, p.r + 1.2, 1.6);
  const plots = [...cells.values()]; for (const p of plots) for (const k of names) if (p.kinds[k]) p.kinds[k] = new Float32Array(p.kinds[k]);

  // ------------------------------------------------------------ drawing
  const MOST = coarse ? 1500 : 3400, night = { value: 0 }, reach = { value: 40 }, sets = {};
  for (const kind of names) {
    const g = build(kind), at = new T.InstancedBufferAttribute(new Float32Array(MOST * 4), 4), tint = new T.InstancedBufferAttribute(new Float32Array(MOST * 3), 3); at.setUsage(T.DynamicDrawUsage); tint.setUsage(T.DynamicDrawUsage); g.setAttribute('at', at); g.setAttribute('hue', tint); g.instanceCount = 0;
    const lit = kind === 'glow', m = new T.MeshLambertMaterial({ color: 0xffffff, side: T.DoubleSide });
    m.onBeforeCompile = shader => {
      Object.assign(shader.uniforms, { uTime: SlimoTrees.shared.uTime, uWind: SlimoTrees.shared.uWind, uHero: SlimoTrees.shared.uHero, uNight: night, uReach: reach });
      shader.vertexShader = 'attribute vec4 at;attribute vec3 part,hue;uniform float uTime,uReach;uniform vec2 uWind;uniform vec3 uHero;varying vec3 vPart,vHue;\n' + shader.vertexShader.replace('#include <begin_vertex>', `
        float c=cos(at.w),s=sin(at.w),tall=max(0.,position.y);vec2 q=vec2(position.x*c+position.z*s,position.z*c-position.x*s);
        float far=distance(at.xy,uHero.xz),grow=at.z*smoothstep(uReach,uReach*.8,far);vec3 transformed=vec3(at.x+q.x*grow,position.y*grow,at.y+q.y*grow);
        vec2 sway=uWind*(.55+.6*sin(uTime*1.9-dot(at.xy,uWind)*.32))+vec2(sin(uTime*2.6+at.x*3.),cos(uTime*2.2+at.y*3.))*.12;vec2 flee=at.xy-uHero.xz;float d=length(flee);
        transformed.xz+=(sway*.13+flee/max(d,.1)*smoothstep(1.5,.5,d)*(1.-step(1.2,uHero.y))*.42)*tall*tall*grow*1.6;vPart=part;vHue=hue;`);
      shader.fragmentShader = 'uniform float uNight;varying vec3 vPart,vHue;\n' + shader.fragmentShader.replace('#include <color_fragment>', `vec3 bloom=mix(vHue,vec3(1.,.62,.10)*(1.-vPart.r*.92),step(.5,vPart.g));diffuseColor.rgb=mix(bloom*(vPart.g>.5?vPart.g:mix(.62,1.,vPart.r)),vec3(.20,.40,.13)*vPart.b,step(.3,vPart.b));diffuseColor.a=0.;`)
        .replace('#include <emissivemap_fragment>', `float petal=1.-step(.3,vPart.b);totalEmissiveRadiance+=diffuseColor.rgb*petal*${lit ? '(.10+1.05*uNight)' : '.10'};`);
    };
    m.customProgramCacheKey = () => 'flower' + lit; const mesh = new T.Mesh(g, m); mesh.frustumCulled = false; mesh.receiveShadow = true; mesh.visible = false; group.add(mesh); sets[kind] = { mesh, g, at, tint };
  }
  const M4 = new T.Matrix4(), frustum = new T.Frustum(), ball = new T.Sphere(new T.Vector3(), CELL * .75 + 1), C = new T.Color(), tone = new Map(), linear = hex => { if (!tone.has(hex)) { C.setHex(hex).convertSRGBToLinear(); tone.set(hex, [C.r, C.g, C.b]); } return tone.get(hex); }, last = { x: 1e9, z: 0, yaw: 0, q: -1 }, stats = { total, tally, shown: 0 };
  function frame(camera, quality, hero) {
    night.value = globalThis.SlimoSunlight?.now.night || 0; const e = camera.position, yaw = Math.atan2(camera.matrixWorld.elements[8], camera.matrixWorld.elements[10]); if (Math.hypot(e.x - last.x, e.z - last.z) < .8 && Math.abs(Math.atan2(Math.sin(yaw - last.yaw), Math.cos(yaw - last.yaw))) < .1 && last.q === quality) return; Object.assign(last, { x: e.x, z: e.z, yaw, q: quality });
    reach.value = [20, coarse ? 34 : 42, coarse ? 44 : 60][quality]; const room = [300, coarse ? 900 : 1600, MOST][quality], R = reach.value + CELL; ball.radius = CELL * .75 + 4; frustum.setFromProjectionMatrix(M4.multiplyMatrices(camera.projectionMatrix, M4.copy(camera.matrixWorld).invert()));
    const near = []; for (const p of plots) { const d = Math.hypot(p.x - hero.x, p.z - hero.z); if (d > R) continue; ball.center.set(p.x, .4, p.z); if (frustum.intersectsSphere(ball)) near.push([d, p]); } near.sort((a, b) => a[0] - b[0]);
    stats.shown = 0; for (const kind of names) { const s = sets[kind], a = s.at.array, h = s.tint.array; let n = 0; for (const [, p] of near) { const list = p.kinds[kind]; if (!list) continue; for (let i = 0; i < list.length && n < room; i += 5) { a[n * 4] = list[i]; a[n * 4 + 1] = list[i + 1]; a[n * 4 + 2] = list[i + 2]; a[n * 4 + 3] = list[i + 3]; const c = linear(list[i + 4]); h[n * 3] = c[0]; h[n * 3 + 1] = c[1]; h[n * 3 + 2] = c[2]; n++; } if (n >= room) break; }
      s.g.instanceCount = n; s.mesh.visible = n > 0; s.at.updateRange.count = n * 4; s.tint.updateRange.count = n * 3; s.at.needsUpdate = s.tint.needsUpdate = n > 0; stats.shown += n; }
  }
  return { frame, group, stats, plots, names };
})();
