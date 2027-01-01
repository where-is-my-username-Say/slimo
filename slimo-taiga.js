'use strict';
// The woods of the Farlands. Every tree has one place for ever (SlimoFarzone.tree) and stays in the picture as long as you can see that far. Near you it is
// a painted tree of the same family as those of the old islands (slimo-trees.js), further away a light body in the same colours. How large, how dense and
// which of the two follows in the shaders from the distance alone, so nothing jumps while you fly over it, however late a list is refilled.
// There are three lists: a sixteenth of all trees, three more, and the rest. Each is cut into fields of its own, large ones for the first, which you see
// as far as you see anything, small ones for the last, which only stands near you.
globalThis.SlimoTaiga = (() => {
  const Z = globalThis.SlimoFarzone, TREES = typeof SlimoTrees === 'object' && SlimoTrees, S = Math.sin, C = Math.cos, TAU = Math.PI * 2; if (!Z || !TREES?.foreign) return null;
  const hyp = Math.hypot, SIDE = [128, 64, 32], WIDE = SIDE.map(n => n * Z.GAP), LONG = [3000, 2150, 780], EDGE = [70, 95, 125], sunny = { value: TREES.shared.uSun.value }, night = { value: 0 }, time = { value: 0 }, wind = { value: new T.Vector2(1, .3) }, edge = { value: 150 }, born = { value: 1 }, morph = { value: new T.Vector2(1e8, 2e8) }, STEP = [330, 760] /* from here on a field has the simpler body */, see = { value: 2600 }, eye3 = { value: new T.Vector3() };
  // The kinds: green spruce with snow on it, white spruce, golden larch, birch full of frost. Colours: in the shade, middle, in the light, the brightest.
  const LOOK = [{ shape: 'pine', map: 'needle', deep: 0x23555f, mid: 0x3d8474, light: 0xa9d3cb, high: 0xffffff, bark: 0x6d4b3a, birch: 0 }, { shape: 'pine', map: 'needle', deep: 0x4f8298, mid: 0x9cc4d4, light: 0xe2f3fa, high: 0xffffff, bark: 0x6d5a50, birch: 0 }, { shape: 'pine', map: 'needle', deep: 0xa8622c, mid: 0xe0a03a, light: 0xffd070, high: 0xfff4c4, bark: 0x6a4a38, birch: 0 }, { shape: 'birch', map: 'leaf', deep: 0x7d9fb6, mid: 0xb9d3e2, light: 0xedf7fc, high: 0xffffff, bark: 0xdcd8cc, birch: 1 }], TALL = [1.28, 1.24, 1.3, 1.3];
  const kindOf = (t, i, j) => t.birch ? 3 : Z.rnd(i >> 3, j >> 3, 131) * .55 + Z.rnd(i, j, 132) * .45 < .60 ? 0 : Z.rnd(i, j, 133) < .10 && Z.rnd(i >> 4, j >> 4, 134) < .5 ? 2 : 1;
  let root = null, near = null, far = null, quality = -1, plan = [], job = null; const fields = new Map(), M = new T.Matrix4(), ball = new T.Sphere(), cone = new T.Frustum();

  // ------------------------------------------------------------ the light body: rings of hanging boughs, drawn as stacked cones, and a round one for the birch
// One ring of it: how high it begins and ends, and how wide it is.
  const ringOf = (t, tiers) => { const f = t / tiers, y0 = 1.25 + f * 6.6; return { y0, r: tiers === 1 ? 2.25 : 2.42 - f * 2.0, y1: tiers === 1 || t === tiers - 1 ? 8.6 : y0 + 6.6 / tiers * 1.75 }; };
  // next: how many rings the simpler body has that comes after this one. aTo says where each corner has to be by then, so the change is not seen:
  // the lowest and the highest ring become its rings, one that is left over shrinks into the middle.
  function body(tiers, sides, next = tiers) { const p = [], n = [], h = [], to = [], ix = []; for (let t = 0; t < tiers; t++) { const { y0, r, y1 } = ringOf(t, tiers), at = p.length / 3, N = next === tiers ? ringOf(t, tiers) : t === 0 ? ringOf(0, next) : t === tiers - 1 && next > 1 ? ringOf(next - 1, next) : { y0, r: .02, y1: y0 + .1 }; for (let i = 0; i < sides; i++) { const a = (i + t * .5) / sides * TAU; p.push(S(a) * r, y0, C(a) * r); n.push(S(a) * .8, .42, C(a) * .8); h.push((y0 - 1.6) / 7); to.push(S(a) * N.r, N.y0, C(a) * N.r, (N.y0 - 1.6) / 7); } p.push(0, y1, 0); n.push(0, 1, 0); h.push((y1 - 1.6) / 7); to.push(0, N.y1, 0, (N.y1 - 1.6) / 7); for (let i = 0; i < sides; i++) ix.push(at + i, at + (i + 1) % sides, at + sides); } const g = new T.BufferGeometry(); g.setAttribute('aTo', new T.Float32BufferAttribute(to, 4)); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setAttribute('aHigh', new T.Float32BufferAttribute(h, 1)); g.setIndex(ix); g.boundingBox = new T.Box3(new T.Vector3(-3, 0, -3), new T.Vector3(3, 9, 3)); g.boundingSphere = g.boundingBox.getBoundingSphere(new T.Sphere()); return g; }
  const lin = v => new T.Color(v).convertSRGBToLinear(), row = k => LOOK.map(o => lin(o[k]));
  // How many of the trees stay at a distance (keep), and how much wider those are. The same line in the test: taiga.test.mjs.
  const KEEP = 'float keep=clamp(pow(300./max(d,1.),1.5),.045,1.);';
  function makeFar() { const m = new T.ShaderMaterial({ side: T.DoubleSide, fog: true, uniforms: { ...T.UniformsUtils.clone(T.UniformsLib.fog), uSun: sunny, uNight: night, uEdge: edge, uSee: see, uBorn: born, uMorph: morph, uTime: time, uDeep: { value: row('deep') }, uMid: { value: row('mid') }, uLight: { value: row('light') }, uHigh: { value: row('high') } },
    vertexShader: `attribute float aHigh;attribute vec4 aTo;uniform vec2 uMorph;uniform float uEdge,uSee,uBorn;varying vec3 vN,vW;varying float vH,vK,vR,vD;
      #include <fog_pars_vertex>
      void main(){vec4 a0=instanceMatrix[0],a1=instanceMatrix[1],a2=instanceMatrix[2],a3=instanceMatrix[3];float rank=a0.w,big=a1.y;vK=a1.w;vR=fract(rank*97.3+a3.x*.37);
        vec3 foot=(modelMatrix*vec4(a3.xyz,1.)).xyz;float d=distance(foot,cameraPosition);${KEEP}
        float grow=smoothstep(keep,keep*.72,rank)*(1.-smoothstep(uSee*.90,uSee*.99,d))*uBorn,wide=min(2.3,inversesqrt(keep));float m9=smoothstep(uMorph.x,uMorph.y,d);vec3 q=mix(position,aTo.xyz,m9);if(vK>2.5){q.y=q.y*.78+2.1;q.xz*=.86;}
        float in9=smoothstep(uEdge*.66,uEdge*.83,d);q.xz*=wide*grow*in9;q.y*=grow*mix(1.,wide,.30)*mix(.7,1.,in9);vec3 w=vec3(q.x*a0.x+q.z*a2.x,q.y*big,q.x*a0.z+q.z*a2.z)+foot;vD=d;vN=normalize(vec3(normal.x*a0.x+normal.z*a2.x,normal.y*big,normal.x*a0.z+normal.z*a2.z));vH=mix(aHigh,aTo.w,m9);vW=w;
        vec4 mvPosition=viewMatrix*vec4(w,1.);gl_Position=projectionMatrix*mvPosition;if(grow<.02||in9<.004)gl_Position=vec4(2.,2.,2.,1.);
        #include <fog_vertex>
      }`,
    fragmentShader: `uniform vec3 uSun,uDeep[4],uMid[4],uLight[4],uHigh[4];uniform float uNight;varying vec3 vN,vW;varying float vH,vK,vR,vD;
      #include <common>
      #include <fog_pars_fragment>
      float h9(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}float n9(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h9(i),h9(i+vec2(1,0)),f.x),mix(h9(i+vec2(0,1)),h9(i+vec2(1,1)),f.x),f.y);}
      void main(){vec3 n=normalize(vN);if(!gl_FrontFacing)n=vec3(n.x,-abs(n.y),n.z);float leaf=mix(n9(vW.xz*1.9+vW.y*2.3)-.5,0.,smoothstep(220.,620.,vD)),l=(dot(n,uSun)*.5+.5)*.8+vH*.30-.05+leaf*.42+(vR-.5)*.14;
        vec3 deep=uDeep[0],mid=uMid[0],light=uLight[0],high=uHigh[0];if(vK>.5&&vK<1.5){deep=uDeep[1];mid=uMid[1];light=uLight[1];high=uHigh[1];}if(vK>1.5&&vK<2.5){deep=uDeep[2];mid=uMid[2];light=uLight[2];high=uHigh[2];}if(vK>2.5){deep=uDeep[3];mid=uMid[3];light=uLight[3];high=uHigh[3];}
        vec3 color=mix(deep,mid*(1.+(vR-.5)*vec3(.34,.16,-.1)),smoothstep(.38,.52,l));color=mix(color,light,smoothstep(.66,.80,l));color=mix(color,high,smoothstep(.98,1.08,l));
        gl_FragColor=vec4(color,.4*(1.-smoothstep(120.,420.,vD)));
        #include <tonemapping_fragment>
        #include <encodings_fragment>
        #include <fog_fragment>
      }` }); m.userData.level = true; return m; }

  // ------------------------------------------------------------ a field: its trees, in three lists
  const FEW = (i, j) => !(i & 3) && !(j & 3) ? 0 : !(i & 1) && !(j & 1) ? 1 : 2, FROM = [0, 1 / 16, 1 / 4], TO = [1 / 16, 1 / 4, 1];
  function* fill(f, k) {
    const a = [], box = new T.Box3(), i0 = f.i * SIDE[k], j0 = f.j * SIDE[k], step = k === 0 ? 4 : k === 1 ? 2 : 1; let n = 0;
    for (let j = j0; j < j0 + SIDE[k]; j += step) for (let i = i0; i < i0 + SIDE[k]; i += step) { if (FEW(i, j) !== k) continue; const t = Z.tree(i, j); if (++n % 60 === 0) yield; if (!t) continue; const kind = kindOf(t, i, j), s = t.s * TALL[kind], c = C(t.yaw) * s * .80, q = S(t.yaw) * s * .80; a.push(c, 0, -q, FROM[k] + (TO[k] - FROM[k]) * Z.rnd(i, j, 135), 0, s * (.94 + .16 * Z.rnd(i, j, 136)), 0, kind, q, 0, c, 0, t.x, t.y - .12, t.z, 1); box.expandByPoint(ball.center.set(t.x, t.y, t.z)); }
    const part = { k, n: a.length / 16, a: Float32Array.from(a), m: null, t: 0 }; if (part.n) { const m = new T.InstancedMesh(far.geo[2], far.mat, 1); m.instanceMatrix = new T.InstancedBufferAttribute(part.a, 16); m.count = part.n; m.name = 'taiga'; m.userData.still = m.frustumCulled = true; box.min.x -= 9; box.min.z -= 9; box.max.x += 9; box.max.z += 9; box.max.y += 24; box.min.y -= 1; m.userData.box = box; m.matrixAutoUpdate = false; m.updateMatrix(); m.receiveShadow = false; m.onBeforeRender = () => { born.value = part.t; const s = STEP[far.geo.indexOf(m.geometry)]; morph.value.set(s ? s * .55 : 1e8, s ? s * .97 : 2e8); far.mat.uniformsNeedUpdate = true; }; root.add(m); part.m = m; part.box = box; } f.part = part; f.busy = false;
  }
  const drop = f => { const p = f.part; if (p?.m) { root.remove(p.m); p.m.dispose?.(); } }, key = (k, i, j) => (k * 4096 + i + 64) * 4096 + j + 64, away = (f, x, z) => { const h = WIDE[f.k] / 2; return hyp(Math.max(0, Math.abs(f.x - x) - h), Math.max(0, Math.abs(f.z - z) - h)); };
  // What is missing, the most important first: what is close, and of what is far the first trees before the rest.
  function wish(x, z) { const out = []; for (const k of [0, 1, 2]) { const W = WIDE[k], reach = Math.min(LONG[k], see.value), ci = Math.floor(x / W), cj = Math.floor(z / W), n = Math.ceil(reach / W); for (let j = cj - n; j <= cj + n; j++) for (let i = ci - n; i <= ci + n; i++) { const f0 = { k, i, j, x: (i + .5) * W, z: (j + .5) * W, part: null, busy: false }; if (f0.x < -W || f0.z < -W || f0.x > Z.F.W + W || f0.z > Z.F.D + W || away(f0, x, z) > reach) continue; const id = key(k, i, j); let f = fields.get(id); if (!f) fields.set(id, f = f0); const d = f.d = away(f, x, z); if (!f.part && !f.busy) out.push([d + [0, 500, 420][k] - (d < 160 ? 900 : 0), f]); } } out.sort((a, b) => b[0] - a[0]); plan = out; for (const [id, f] of fields) if (!f.busy && away(f, x, z) > Math.min(LONG[f.k], see.value) + 400) { drop(f); fields.delete(id); } }

  // ------------------------------------------------------------ the painted trees near you
  const MOST = [420, 900, 1500];
  // Where one version hands over to the next: [the next one begins to grow, the old one is gone], metres. Wide, so that it takes many steps.
  const bands = q => { const a = [[8, 17], [11, 22], [15, 29]][q], b = [[22, 38], [27, 47], [36, 62]][q], e = EDGE[q], c = [e * .66, e]; return [[-2, -1, ...a], [...a, ...b], [...b, ...c]]; };
  function makeNear() { const q = settings.quality; const B = bands(q); near = LOOK.map((look, k) => [0, 1, 2].map(d => { const mats = TREES.foreign(look, edge, { band: new T.Vector4(...B[d]), cam: eye3 }), g = TREES.shapeOf(look.shape, d), m = new T.InstancedMesh(g, mats.seen, d === 0 ? 110 : d === 1 ? 380 : MOST[q]); m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.count = 0; m.frustumCulled = false; m.name = 'taiga near'; m.customDepthMaterial = mats.shadow; m.castShadow = d < 2; m.matrixAutoUpdate = false; m.updateMatrix(); root.add(m); return m; })); far = { mat: makeFar(), geo: [body(3, 7, 2), body(2, 6, 1), body(1, 5)] }; quality = q; }
  const at = { x: 1e9, y: 0, z: 0, q: new T.Quaternion(), n: -1 }; let made = 0;
  function sort(x, y, z) {
    const R = edge.value + 6; if (at.n === made && Math.abs(at.x - x) + Math.abs(at.y - y) + Math.abs(at.z - z) < .8 && Math.abs(at.q.dot(camera.quaternion)) > .99990) return; Object.assign(at, { x, y, z, n: made }); at.q.copy(camera.quaternion); cone.setFromProjectionMatrix(M.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); const B = bands(settings.quality), up = root.position; for (const set of near) for (const m of set) m.count = 0;
    const list = []; for (const f of fields.values()) { const p = f.part; if (!p?.n || away(f, x, z) > R) continue; for (let o = 0; o < p.a.length; o += 16) { const a = p.a, dx = a[o + 12] - x, dz = a[o + 14] - z, dy = a[o + 13] - y, d = Math.sqrt(dx * dx + dz * dz + dy * dy); if (d > R) continue; ball.center.set(a[o + 12] + up.x, a[o + 13] + up.y + 4.6 * a[o + 5], a[o + 14] + up.z); ball.radius = 5.6 * a[o + 5]; const seen = T.Frustum.prototype.intersectsSphere.plain.call(cone, ball); if (!seen && d > 34) continue; list.push([seen ? d : d + 60, d, a, o]); } }
    list.sort((p, q9) => p[0] - q9[0]); for (const [, d, a, o] of list) { const set = near[a[o + 7]]; /* while it changes it stands in two lists; 1.5: you walk on a little before the lists are made again */ for (let v = 0; v < 3; v++) { const m = set[v]; if (d < B[v][0] - 1.5 || d > B[v][3] + 1.5 || m.count >= m.instanceMatrix.count) continue; const b = m.instanceMatrix.array, w = m.count++ * 16; for (let e = 0; e < 16; e++) b[w + e] = a[o + e]; b[w + 3] = b[w + 7] = b[w + 11] = 0; } }
    for (const set of near) for (const m of set) { m.visible = m.count > 0; if (m.count) { m.instanceMatrix.updateRange.count = m.count * 16; m.instanceMatrix.needsUpdate = true; } }
  }
  // ------------------------------------------------------------ every picture. ms: how long it may work on what is missing.
  let wished = [1e9, 0, 0];
  function frame(dt, t, x, y, z, reach, house) {
    root = house; if (quality !== settings.quality) { for (const f of fields.values()) drop(f); fields.clear(); if (near) for (const set of near) for (const m of set) { root.remove(m); m.dispose?.(); } makeNear(); job = null; plan = []; wished = [1e9, 0, 0]; made++; }
    eye3.value.copy(camera.position); const S1 = TREES.shared, h = fighters[0]; S1.uTime.value = settings.reduced ? 2 : t; if (globalThis.SlimoJetUI?.U?.mine || globalThis.SlimoCinema?.on) S1.uHero.value.set(camera.position.x, -999, camera.position.z); else S1.uHero.value.set(h.x, .9 + (state.p[0]?.air || 0), h.z); TREES.again(); night.value = globalThis.SlimoSunlight?.now?.night || 0; time.value = t; see.value = reach; edge.value = EDGE[quality];
    if (hyp(wished[0] - x, wished[1] - z) > 40 || !plan.length && !job && wished[2] !== made) { wish(x, z); wished = [x, z, made]; }
    for (const f of fields.values()) if (f.part?.m) { const p = f.part, m = p.m, d = away(f, x, z); if (p.t < 1) p.t = Math.min(1, p.t + (d < 260 ? 1 : dt * .9)); m.visible = d < (p.k === 2 ? 760 : p.k === 1 ? 2100 : reach); const g = far.geo[d < STEP[0] ? 0 : d < STEP[1] ? 1 : 2]; if (m.geometry !== g) m.geometry = g; }
    sort(x, y, z);
  }
  // One small step of the work. false: nothing to do.
  function work() { if (!job) { const q = plan.pop(); if (!q) return false; const f = q[1]; if (f.part || fields.get(key(f.k, f.i, f.j)) !== f) return true; f.busy = true; job = fill(f, f.k); } if (job.next().done) { job = null; made++; if (!plan.length) wished[0] = 1e9; } return true; }
  // Is all there that you see at first?
  const ready = () => near && !plan.some(q => q[0] < 0) && fields.size > 0 && ![...fields.values()].some(f => f.d < 150 && !f.part);
  return { frame, work, ready, fields, KEEP, LOOK, EDGE, bands, eye: eye3, body, get plan() { return plan.length; }, get near() { return near; }, get far() { return far; } };
})();
