'use strict';
// What a slime leaves behind when it walks with a trail: a neat line of small pixel pictures, just above the grass. Each one pops
// up where you stepped, stays in its place and shrinks away. Nothing drifts, nothing smokes. Loads after slimo-wardrobe.js.
globalThis.SlimoTrails = (() => {
  const MOST = 260, GAP = .62, STAY = 1.7, P = { '.': null, w: 0xffffff, c: 0xc8f6ff, C: 0x6fc9f2, p: 0xff9ccb, P: 0xe0558f, y: 0xffe27a, Y: 0xf0a52a, o: 0xff7a2c, r: 0xff4a3c, v: 0xc9b2ff, V: 0x8f6be0, g: 0x7ee787, b: 0x6bb8ff, n: 0x9a6238, k: 0x2a1f38 };
  // Seven by seven, drawn by hand.
  const ART = {
    bubbles: '..ccc..|.cwwcc.|cwwcccc|cwccccC|cccccCC|.cccCC.|..CCC..', petals: '..pp...|.pppp..|.ppppP.|..pppPP|...pPP.|....P..|.......', sparks: '...y...|...y...|..yyy..|yyywyyy|..yyy..|...Y...|...Y...',
    embers: '...o...|..oo...|..oyo..|.oyyoo.|.oywyo.|.royyor|..rrrr.', stars: '...v...|...v...|vvvwvvv|.vvwvv.|..vvv..|.vv.vv.|.v...v.', rainbow: '.......|.wwwww.|.wwwww.|.wwwww.|.wwwww.|.wwwww.|.......', firesteps: '..ooo..|.oyyyo.|.oywyo.|.oyyyo.|..ooo..|.o.o.o.|.......', starlight: '...w...|...w...|...c...|wwcwcww|...c...|...w...|...w...',
    hearts: '.......|.pp.pp.|pwpPppP|ppppppP|.ppppP.|..ppP..|...P...', leaves: '....oo.|..oooo.|.ooyoY.|.oyooY.|.yooY..|YY.....|Y......', paws: '.n...n.|.n.n.n.|...n...|..nnn..|.nnnnn.|.nnnnn.|..n.n..', notes: '..vvvvv|..v...v|..v...v|..v...v|.vv..vv|vvv.vvv|.v...v.', snow: '...c...|.c.w.c.|..cwc..|cwwwwwc|..cwc..|.c.w.c.|...c...',
    skulls: '.wwwww.|wwwwwww|wkkwkkw|wkkwkkw|wwwkwww|.wwwww.|.w.w.w.', coins: '..yyy..|.ywwyY.|ywYYyyY|yyYYyyY|yyYYyyY|.yyyyY.|..YYY..', bolts: '...yyy.|..yyy..|.yywy..|..yywyy|...yyy.|..yyY..|..Y....', gems: '.......|.ccwcc.|ccwcccC|cwcccCC|.cccCC.|..cCC..|...C...', crowns: '.......|y..y..y|yy.y.yy|yywywyy|yyyyyyY|yrybyrY|YYYYYYY'
  }, KINDS = Object.keys(ART), BOW = [0xff6b6b, 0xffb04a, 0xffe066, 0x7ee787, 0x6bb8ff, 0xc08bff];
  const size = 8, sheet = new Uint8Array(size * KINDS.length * size * 4); KINDS.forEach((k, n) => ART[k].split('|').forEach((line, y) => [...line].forEach((q, x) => { const hex = P[q]; if (hex === null || hex === undefined) return; const o = ((size - 1 - y) * size * KINDS.length + n * size + x) * 4; sheet[o] = hex >> 16; sheet[o + 1] = hex >> 8 & 255; sheet[o + 2] = hex & 255; sheet[o + 3] = 255; })));
  const map = new T.DataTexture(sheet, size * KINDS.length, size, T.RGBAFormat); map.magFilter = map.minFilter = T.NearestFilter; map.needsUpdate = true;
  const g = new T.InstancedBufferGeometry(), spot = new T.InstancedBufferAttribute(new Float32Array(MOST * 4), 4), look = new T.InstancedBufferAttribute(new Float32Array(MOST * 4), 4), time = { value: 0 }; for (const a of [spot, look]) a.setUsage(T.DynamicDrawUsage);
  g.setAttribute('position', new T.Float32BufferAttribute([-.5, -.5, 0, .5, -.5, 0, .5, .5, 0, -.5, .5, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('spot', spot); g.setAttribute('look', look); g.instanceCount = MOST; spot.array.fill(-9999);
  const mesh = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6, blending: T.CustomBlending, blendSrc: T.SrcAlphaFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor, uniforms: { map: { value: map }, uTime: time },
    vertexShader: `attribute vec4 spot,look;uniform float uTime;varying vec2 vU;varying vec3 vTint;
      void main(){float age=uTime-spot.w,pop=min(1.,age*7.),s=pop*(1.+.35*sin(pop*3.1416))*(1.-smoothstep(${(STAY * .55).toFixed(2)},${STAY.toFixed(2)},age));float big=.40*s;vec3 at=vec3(spot.x,.40+.16*sin(pop*3.1416)+.03*sin(age*6.+spot.z),spot.y);
      vU=vec2((look.x+position.x+.5)/${KINDS.length.toFixed(1)},.5+position.y);vTint=look.yzw;gl_Position=age<0.||age>${STAY.toFixed(2)}||spot.x<-9000.?vec4(2.,2.,2.,1.):projectionMatrix*(viewMatrix*vec4(at,1.)+vec4(position.xy*big,0.,0.));}`,
    fragmentShader: `uniform sampler2D map;varying vec2 vU;varying vec3 vTint;void main(){vec4 q=texture2D(map,vU);if(q.a<.5)discard;gl_FragColor=vec4(pow(q.rgb,vec3(2.2))*vTint*.82,1.);
      #include <encodings_fragment>
      }` })); mesh.frustumCulled = false; mesh.renderOrder = 3; scene.add(mesh);
  let next = 0; const tint = new T.Color(), colors = new Map(); const linear = hex => { if (!colors.has(hex)) { tint.setHex(hex).convertSRGBToLinear(); colors.set(hex, [tint.r, tint.g, tint.b]); } return colors.get(hex); };
  function put(kind, x, z, yaw, now, color) { const i = next++ % MOST, n = KINDS.indexOf(kind), c = color === undefined ? [1, 1, 1] : linear(color); spot.array.set([x, z, yaw, now], i * 4); look.array.set([n, ...c], i * 4); spot.needsUpdate = look.needsUpdate = true; }
  function walk(m, p, now) {
    time.value = now; const kind = p.trail; if (!ART[kind] || settings.reduced || !p.active) { m.trailX = undefined; return; } if (m.trailX === undefined) { m.trailX = m.x; m.trailZ = m.z; return; }
    const dx = m.x - m.trailX, dz = m.z - m.trailZ, far = Math.hypot(dx, dz); if (far > 5) { m.trailX = m.x; m.trailZ = m.z; return; } if (far < GAP) return; const yaw = Math.atan2(dx, dz), n = Math.min(6, Math.floor(far / GAP)); // Even steps, however fast you run.
    for (let i = 1; i <= n; i++) { const x = m.trailX + dx / far * GAP * i, z = m.trailZ + dz / far * GAP * i, k = m.trailStep = (m.trailStep || 0) + 1, side = k % 2 ? 1 : -1, cx = Math.cos(yaw), sz = Math.sin(yaw); if ((p.air || 0) > .3) continue;
      if (kind === 'rainbow') for (let c = 0; c < 6; c += 1) { if (c % 2 === k % 2) put(kind, x + cx * (c - 2.5) * .2, z - sz * (c - 2.5) * .2, yaw, now, BOW[c]); } else { const off = kind === 'firesteps' ? .3 : .17; put(kind, x + cx * off * side, z - sz * off * side, kind === 'petals' ? k * 2.4 : kind === 'firesteps' ? yaw : 0, now); } }
    m.trailX += dx / far * GAP * n; m.trailZ += dz / far * GAP * n;
  }
  return { walk, put, KINDS, mesh };
})();
