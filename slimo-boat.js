'use strict';
// The boat: a planked hull that sits in the water, a sail that fills, a rudder that follows, and the waves it leaves behind.
// Every boat draws its own waves into one small picture of the sea around you (see: wake). The water of slimo-sea.js reads that picture,
// so the waves are part of the water: they have light and shade, they break into foam, and the foam falls apart into lace.
// Loads after slimo-isles.js and before slimo-sea.js, which gives it the tools it needs.
globalThis.SlimoBoat = (() => {
  const TAU = Math.PI * 2, clamp = (v, a, b) => v < a ? a : v > b ? b : v, mix = (a, b, k) => a + (b - a) * k, ease = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
  const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
  const L = 3.15, BEAM = 1.62, SEAT = -.72, DECK = .82, DRAFT = .31, LONG = 4.6; // Half length, half width, where you sit, the floor, how deep it lies, how long a wave behind it lives.
  // The lines of the hull. t runs from the stern (-1) to the bow (1), u from the keel (0) to the rim (1).
  const wide = t => t > -.12 ? BEAM * Math.max(0, 1 - ((t + .12) / 1.12) ** 2.5) ** .82 : BEAM * (1 - .30 * ((-.12 - t) / .88) ** 2);
  const keel = t => .02 + .62 * Math.max(0, t) ** 4 + .16 * Math.max(0, -t) ** 2.4, rim = t => 1.08 + .62 * Math.max(0, t) ** 2.2 + .26 * Math.max(0, -t) ** 2;
  const skin = (t, u) => [wide(t) * Math.sin(Math.min(1, .10 + u * .90) * 1.42) ** .8 * (.90 + .12 * u), mix(keel(t), rim(t), u ** 1.18), t * L + .30 * Math.max(0, t) ** 3 * u];

  function start(tools) {
    const { T, H, I, W, root, maker, solidMesh, paint, lin, keep, time, dim, NOISE, texture, big } = tools;
    // ---------------------------------------------------------- shape
    const wood = [0x9a6438, 0xa86f40, 0x935d33, 0xb07a49, 0x9f683b], CREAM = 0xf3e6cb, RED = 0xd9573f, DARK = 0x5d3d26;
    // Pieces with bends: a net of points, smooth inside, joined to the plain parts afterwards.
    const nets = []; const net = (n, m, at, tint) => { const pos = [], col = [], idx = [], c = new T.Color(); for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { pos.push(...at(i / n, j / m)); const [hex, k] = tint(i / n, j / m, i, j); c.copy(lin(hex)); col.push(c.r * k, c.g * k, c.b * k); } for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j, b = a + m + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); nets.push(g.toNonIndexed()); };
    const join = list => { const g = new T.BufferGeometry(); for (const n of ['position', 'normal', 'color']) { const all = new Float32Array(list.reduce((s, q) => s + q.attributes[n].array.length, 0)); let k = 0; for (const q of list) { all.set(q.attributes[n].array, k); k += q.attributes[n].array.length; } g.setAttribute(n, new T.BufferAttribute(all, 3)); } g.computeBoundingSphere(); return g; };
    const grain = (i, j) => .93 + .10 * Math.sin(i * 2.3 + j * 5.1) * Math.sin(i * .9 + j * 1.7), rope = (k, a, b, r, hex) => { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d); k.part('tube', hex, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, r, l, r, Math.atan2(d[0], d[2]), Math.acos(clamp(d[1] / l, -1, 1)), 0, .04); };
    const hullGeo = (() => {
      nets.length = 0; const S = 26, ROWS = 6;
      for (const e of [-1, 1]) {
        // Planks that overlap like tiles: each one stands out a little at its lower edge.
        for (let r = 0; r < ROWS; r++) { const u0 = r / ROWS, u1 = (r + 1) / ROWS, top = r === ROWS - 1, second = r === ROWS - 2; net(S, 3, (a, b) => { const t = mix(-1, .985, a), lip = .055 * (1 - b) * (1 - Math.max(0, t) ** 6), q = skin(t, mix(u0, u1 + .02, Math.max(0, (b - .1) / .9))); return [e * (q[0] + lip * (b > 0 ? 1 : 0)), q[1] - (b === 0 ? .004 : 0), q[2]]; }, (a, b, i, j) => [top ? CREAM : second ? RED : wood[(r * 2 + (i / 7 | 0)) % 5], (b === 0 ? .55 : .86 + .14 * b) * grain(i, r) * (r === 0 ? .8 : 1)]); }
        // The inside.
        net(S, 4, (a, b) => { const t = mix(-1.004, .955, a), q = skin(t, mix(.16, .985, b)); return [e * Math.max(0, q[0] - .10), q[1], q[2] - .10 * Math.max(0, t) ** 3]; }, (a, b, i, j) => [wood[(j + 1) % 5], (.52 + .34 * b) * grain(i, j)]);
        // The rim: a thick, round strip on top.
        net(S, 6, (a, b) => { const t = mix(-1.01, 1, a), q = skin(Math.min(1, t), 1), w = b * TAU; return [e * (q[0] - .045 + Math.cos(w) * .125), q[1] + .02 + Math.sin(w) * .075, q[2]]; }, (a, b, i) => [DARK, .95 + .35 * Math.max(0, Math.sin(b * TAU)) + .05 * Math.sin(i * 3)]);
      }
      // The flat stern with its frame.
      net(10, 5, (a, b) => { const e = a * 2 - 1, q = skin(-1, b); return [Math.sign(e) * Math.abs(e) * q[0], q[1] + .10 * b * (1 - e * e), -L - .02]; }, (a, b, i, j) => [j > 3 ? CREAM : wood[j % 5], (.8 + .1 * b) * grain(i, j)]);
      net(10, 3, (a, b) => { const e = a * 2 - 1, q = skin(-1, 1), y = q[1] + .10 * (1 - e * e); return [e * (q[0] + .04), y + (b === 0 || b === 1 ? -.05 : .06), -L - .10 + b * .22]; }, () => [DARK, 1.15]);
      const k = maker();
      // Floor boards, from side to side.
      for (let i = 0; i < 17; i++) { const z = mix(-L + .13, L * .80, i / 16), t = z / L, at = i => skin(t, i / 40), u = Math.max(8, Array.from({ length: 41 }, (_, i) => i).findIndex(i => at(i)[1] > .53)), w = Math.max(.12, at(u)[0] - .035); k.part('box', wood[i % 5], 0, .51 + Math.max(0, t - .55) * .5, z, w * 2, .07, .285, 0, 0, 0, .05); }
      // Ribs and two benches. Yours is at the back.
      for (const t of [-.72, -.36, .04, .42, .70]) for (const e of [-1, 1]) for (const [u, s] of [[.52, .34], [.74, .32], [.92, .24]]) { const q = skin(t, u), p = skin(t, u + .1); k.part('box', DARK, e * (q[0] - .13), q[1], q[2], .09, s, .12, 0, 0, -e * Math.atan2(p[0] - q[0], p[1] - q[1]) * .9, .06); }
      { const t = .62; k.part('box', 0xb98552, 0, .98, t * L, skin(t, .7)[0] * 2 - .2, .08, .42, 0, 0, 0, .04); }
      // Keel, stem post and the little slime at the bow.
      for (let i = 0; i < 9; i++) { const t = mix(-1, .8, i / 8); k.part('box', DARK, 0, keel(t) - .05, t * L, .14, .16, .82, 0, -(Math.max(0, t) ** 3) * 1.1); }
      for (let i = 0; i < 7; i++) { const a = i / 6; k.part('box', DARK, 0, mix(.50, 2.02, a), L + .02 + .34 * Math.sin(a * 1.5) - .06 * a, .17 - a * .03, .36, .26 - a * .05, 0, .36 - a * .62, 0, .05); }
      const fx = 0, fy = 2.30, fz = L + .30; k.part('ball', 0x7ddf6a, fx, fy, fz, .36, .32, .36, 0, 0, 0, .02); k.part('ball', 0x7ddf6a, fx, fy - .16, fz, .42, .22, .42, 0, 0, 0, .02); k.part('ball', 0xbdf4a6, fx - .13, fy + .17, fz + .12, .09, .06, .08, 0, 0, 0, 0); for (const e of [-1, 1]) { k.part('ball', 0x20242a, e * .14, fy + .02, fz + .33, .055, .085, .05, 0, 0, 0, 0); k.part('ball', 0xffffff, e * .14 + .02, fy + .05, fz + .37, .02, .025, .02, 0, 0, 0, 0); k.part('ball', 0xf29a9a, e * .24, fy - .07, fz + .28, .06, .04, .04, 0, 0, 0, 0); } k.part('hoop', 0xffd05a, 0, fy + .30, fz, .16, .16, .16, 0, Math.PI / 2, 0, 0);
      // Mast, yard, boom and the ropes that hold them.
      const mz = 1.02, top = 5.35; k.part('tube', DARK, 0, .72, mz, .19, .34, .19); k.part('taper', 0x7a5232, 0, (top + .5) / 2, mz, .115, top - .5, .115, 0, 0, 0, .03); for (const y of [1.5, 2.6, 3.7, 4.85]) k.part('tube', 0xd9b779, 0, y, mz, .125, .10, .125); k.part('ball', 0xffc84a, 0, top + .06, mz, .13, .13, .13, 0, 0, 0, 0);
      k.part('tube', 0x7a5232, 0, 4.72, mz + .06, .07, 3.3, .07, 0, 0, Math.PI / 2, .03); k.part('tube', 0x7a5232, 0, 1.86, mz + .06, .062, 3.0, .062, 0, 0, Math.PI / 2, .03); for (const e of [-1, 1]) { k.part('ball', 0xffc84a, e * 1.67, 4.72, mz + .06, .09, .09, .09, 0, 0, 0, 0); k.part('ball', DARK, e * 1.52, 1.86, mz + .06, .085, .085, .085, 0, 0, 0, 0); }
      rope(k, [0, top - .1, mz], [0, 1.95, L + .22], .022, 0xd9b779); for (const e of [-1, 1]) { rope(k, [0, top - .2, mz], [e * (wide(-.02) - .02), rim(-.02), -.05], .022, 0xd9b779); rope(k, [0, top - .2, mz], [e * (wide(.30) - .02), rim(.30), .95], .018, 0xc4a266); }
      // A lantern on a bent post at the stern, a barrel, a crate, a coil of rope, and two fenders over the side.
      rope(k, [-1.02, rim(-1) - .1, -L], [-1.10, 2.25, -L - .12], .045, DARK); rope(k, [-1.10, 2.22, -L - .12], [-1.10, 2.30, -L - .52], .035, DARK); k.part('box', 0xffe2a0, -1.10, 1.98, -L - .48, .20, .28, .20, 0, 0, 0, 0); for (const y of [1.81, 2.15]) k.part('box', DARK, -1.10, y, -L - .48, .27, .05, .27); k.part('cone', DARK, -1.10, 2.24, -L - .48, .17, .14, .17);
      k.part('tube', 0xa06c3e, .72, .89, 1.62, .27, .66, .27, 0, 0, 0, .04); for (const y of [.16, .50]) k.part('tube', 0x4b4e54, .72, .56 + y, 1.62, .285, .06, .285); k.part('box', 0xb98552, -.62, .80, 1.68, .52, .46, .50, .3, 0, 0, .04); for (const e of [-1, 1]) k.part('box', DARK, -.62 + e * .2, .80, 1.68 - e * .06, .07, .49, .53, .3); for (let i = 0; i < 3; i++) k.part('hoop', 0xe0c285, .98, .62 + i * .07, .62, .22 - i * .02, .22 - i * .02, .30, 0, Math.PI / 2, 0, .05);
      for (const e of [-1, 1]) for (const t of [-.5, .12]) { const q = skin(t, .72); rope(k, [e * wide(t) * 1.03, rim(t), q[2]], [e * (q[0] + .13), q[1] + .14, q[2]], .02, 0xd9b779); k.part('ball', 0xe8dcc0, e * (q[0] + .15), q[1], q[2], .13, .21, .13, 0, 0, 0, .03); }
      return join([k.done(), ...nets]);
    })();
    const helmGeo = (() => { const k = maker(); k.part('box', 0x7a5232, 0, .62, -.16, .09, 1.18, .40, 0, 0, 0, .04); k.part('box', 0x7a5232, 0, .16, -.26, .09, .42, .52, 0, 0, 0, .04); for (const y of [.42, .98]) k.part('box', 0x4b4e54, 0, y, -.06, .13, .07, .36); k.part('tube', DARK, 0, 1.40, .42, .045, 1.25, .045, 0, Math.PI / 2 - .12, 0, .03); k.part('ball', 0xd9b779, 0, 1.47, 1.02, .075, .075, .085, 0, 0, 0, 0); return k.done(); })();
    const sailMat = new T.MeshLambertMaterial({ side: T.DoubleSide, map: texture(512, 512, (c, w) => {
      c.fillStyle = '#fbf1da'; c.fillRect(0, 0, w, w); c.fillStyle = '#dd5b43'; for (const x of [0, 2, 4]) c.fillRect(x * w / 5, 0, w / 5, w); for (let i = 0; i < 900; i++) { c.fillStyle = i & 1 ? '#ffffff0b' : '#5a2a1409'; c.fillRect(Math.random() * w, Math.random() * w, 1 + Math.random() * 2, 16 + Math.random() * 46); }
      c.strokeStyle = '#6a3a2438'; c.lineWidth = 2; for (let i = 1; i < 5; i++) { c.beginPath(); c.moveTo(i * w / 5, 0); c.lineTo(i * w / 5, w); c.stroke(); } c.setLineDash([7, 6]); for (const y of [.30, .72]) { c.beginPath(); c.moveTo(0, y * w); c.lineTo(w, y * w); c.stroke(); } c.setLineDash([]); c.lineWidth = 14; c.strokeStyle = '#d9c69c'; c.strokeRect(7, 7, w - 14, w - 14);
      c.fillStyle = '#fbf1da'; c.beginPath(); c.arc(w / 2, w * .5, w * .235, 0, 7); c.fill(); c.lineWidth = 5; c.strokeStyle = '#c9a86a'; c.stroke(); c.fillStyle = '#58b854'; c.beginPath(); c.moveTo(w * .33, w * .61); c.quadraticCurveTo(w * .33, w * .34, w * .5, w * .34); c.quadraticCurveTo(w * .67, w * .34, w * .67, w * .61); c.quadraticCurveTo(w * .5, w * .655, w * .33, w * .61); c.fill(); c.fillStyle = '#8fe07f'; c.beginPath(); c.ellipse(w * .43, w * .41, w * .045, w * .022, -.5, 0, 7); c.fill(); c.fillStyle = '#1f2a22'; for (const x of [.44, .56]) { c.beginPath(); c.ellipse(w * x, w * .5, w * .02, w * .034, 0, 0, 7); c.fill(); }
      c.fillStyle = '#c4a26a'; c.save(); c.translate(w * .13, w * .86); c.rotate(.2); c.fillRect(-26, -20, 52, 40); c.restore(); }) }); H.solid(sailMat);
    const flagMat = paint({ color: 0xffffff }), FLAG = 7;

    // ---------------------------------------------------------- the white water that the bow throws up on both sides
    const sprayGeo = (() => { const N = 16, M = 6, pos = [], at = [], idx = []; for (const e of [-1, 1]) for (let i = 0; i <= N; i++) for (let j = 0; j <= M; j++) { const a = i / N, t = mix(1, .02, a), q = skin(Math.min(.995, t), .40); pos.push(e * (q[0] + .02), DRAFT, q[2] + .06); at.push(a, j / M, e); } for (let s = 0; s < 2; s++) for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const k = s * (N + 1) * (M + 1) + i * (M + 1) + j; idx.push(k, k + M + 1, k + 1, k + M + 1, k + M + 2, k + 1); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('aAt', new T.Float32BufferAttribute(at, 3)); g.setIndex(idx); return g; })();
    const sprayMat = () => { const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, ...keep, uniforms: { uTime: time, uNight: dim, uGo: { value: 0 }, uTurn: { value: 0 } },
      vertexShader: 'attribute vec3 aAt;uniform float uGo,uTurn,uTime;varying vec3 vA;varying float vK;void main(){vA=aAt;float a=aAt.x,b=aAt.y,k=uGo*(1.+aAt.z*uTurn*.55);vK=k;float body=smoothstep(0.,.10,a)*pow(1.-a,.65),pulse=.86+.14*sin(uTime*9.+a*7.+aAt.z);vec3 p=position;p.x+=aAt.z*(b*(.18+1.05*a+.45*body))*k;p.y+=sin(min(1.,b*1.12)*2.55)*.92*body*k*pulse-.10;p.z-=b*b*.8*k;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}',
      fragmentShader: `varying vec3 vA;varying float vK;uniform float uTime,uNight;${NOISE}void main(){float a=vA.x,b=vA.y;vec2 p=vec2(a*7.+uTime*3.4+vA.z*9.,b*2.6-uTime*2.3);float n=vn(p)*.62+vn(p*2.7+3.)*.38,thin=b*.62+a*.34;float f=smoothstep(thin,thin+.26,n+.05)*smoothstep(.30,.56,vn(p*1.9+7.)*.6+vn(p*4.7)*.4+.16*(1.-b))*smoothstep(.0,.03,a)*smoothstep(1.,.80,a)*smoothstep(1.02,.86,b)*min(1.,vK*1.6);if(f<.02)discard;vec3 c=mix(vec3(.42,.72,.80),vec3(.80,.85,.86),smoothstep(.30,.85,n+(1.-b)*.18));gl_FragColor=vec4(c*(1.-uNight*.55),f*.94);}` }); m.userData.level = true; return m; };

    // ---------------------------------------------------------- the waves behind it
    // One picture of the sea round you, seen from straight above: red = foam, green and blue = how the water leans, alpha = inside a hull.
    const WIDE = 104, coarse = matchMedia('(pointer: coarse)').matches, ROWS = 58, COLS = 6, uniforms = { uWake: { value: null }, uWakeAt: { value: new T.Vector4(0, 0, WIDE, 0) } };
    const stage = new T.Scene(), lens = new T.Camera(); let picture = null; stage.autoUpdate = false;
    const spot = { value: uniforms.uWakeAt.value }, FLAT = 'uniform vec4 uAt;vec4 place(vec2 p){return vec4((p-uAt.xy)/uAt.z*2.,0.,1.);}', put = { depthTest: false, depthWrite: false, transparent: true, side: T.DoubleSide, blending: T.CustomBlending, blendEquation: T.AddEquation };
    const ribbon = new T.ShaderMaterial({ ...put, blendSrc: T.SrcAlphaFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor, uniforms: { uAt: spot, uTime: time },
      vertexShader: `${FLAT}attribute vec4 aAt;attribute vec2 aWay;varying vec4 vA;varying vec2 vW;void main(){vA=aAt;vW=aWay;gl_Position=place(position.xz);}`,
      // vA: metres to the side, metres behind the bow, seconds old, how fast it went. vW: the way it was going.
      fragmentShader: `precision highp float;varying vec4 vA;varying vec2 vW;
        float arm(float t,float k){return .22+(1.05+3.1*k)*t;}
        float high(float s,float l,float t,float k){float w=arm(t,k),g=.55+.34*t,x=(abs(s)-w)/g,fade=exp(-t*.52)*smoothstep(${LONG.toFixed(1)},${(LONG - 1.6).toFixed(1)},t);
          float comb=.62+.38*sin(l*1.15-abs(s)*1.25);                                     // The arms are made of many short waves, one behind the other.
          float h=exp(-x*x*1.1)*cos(x*1.9)*comb*.62;h+=exp(-(x+2.5)*(x+2.5)*.8)*.34*comb;       // A crest, and a smaller one inside it.
          h+=cos(l*1.02)*.20*smoothstep(w*1.02,w*.45,abs(s))*smoothstep(3.,9.,l)*(1.-.25*sin(l*.31)); // Rolling waves between the arms that travel with the boat.
          return h*fade*k*1.25;}
        void main(){float s=vA.x,l=vA.y,t=vA.z,k=vA.w,e=.10;float h=high(s,l,t,k);vec2 d=vec2(high(s+e,l,t,k)-h,high(s,l+e,t,k)-h)/e;vec2 lean=d.x*vec2(vW.y,-vW.x)-d.y*vW;
          float w=arm(t,k),young=exp(-t*.85),x=(abs(s)-w)/(.40+.30*t);
          float churn=smoothstep(1.,.35,abs(s)/(1.05+.62*t))*smoothstep(4.6,6.6,l)*mix(.86,.26,smoothstep(.2,3.2,t))*(.80+.20*sin(l*2.3+s*1.7)*sin(s*4.1-l*1.1))*smoothstep(${LONG.toFixed(1)},2.4,t);  // Boiling water right behind the stern.
          float edge=exp(-pow((abs(s)-(1.0+.62*t))/(.20+.10*t),2.))*.62*smoothstep(4.6,6.2,l)*exp(-t*.55);
          float crest=exp(-x*x*2.2)*smoothstep(.15,.75,.62+.38*sin(l*1.15-abs(s)*1.25))*young*1.1;
          float foam=clamp(max(max(churn,edge),crest)*smoothstep(.10,.55,k),0.,1.);
          float cover=smoothstep(w+3.4+t*.9,w+1.2+t*.5,abs(s))*smoothstep(0.,.05,k);gl_FragColor=vec4(foam,.5+lean.x*.42,.5+lean.y*.42,cover);}` });
    // Round the hull: a line of foam where wood meets water, small rings while it lies still, and no water inside the boat.
    const collar = new T.ShaderMaterial({ ...put, blendSrc: T.SrcAlphaFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor, uniforms: { uAt: spot, uTime: time, uB: { value: new T.Vector4() }, uGo: { value: 0 } },
      vertexShader: `${FLAT}uniform vec4 uB;varying vec2 vL;void main(){vL=position.xz;gl_Position=place(uB.xy+vec2(uB.w,-uB.z)*position.x+vec2(uB.z,uB.w)*position.z);}`,
      fragmentShader: `precision highp float;varying vec2 vL;uniform float uTime,uGo;uniform vec4 uB;float hullw(float y){float t=y/${L.toFixed(2)};return .86*(t>-.12?${BEAM.toFixed(2)}*pow(max(0.,1.-pow((t+.12)/1.12,2.5)),.82):${BEAM.toFixed(2)}*(1.-.30*pow((-.12-t)/.88,2.)));}float hull(vec2 p){float w=hullw(p.y);vec2 q=vec2(abs(p.x)-w,abs(p.y)-${L.toFixed(2)});return max(q.x*.86,q.y);}
        void main(){float d=hull(vL),ring=smoothstep(.62,.08,d)*(.40+.32*uGo),calm=(1.-uGo)*smoothstep(4.6,1.,d)*smoothstep(0.,.5,d),wave=cos(d*4.6-uTime*3.1)*calm*.16;vec2 out1=normalize(vec2(vL.x,vL.y*.5)+1e-4);vec2 lean=(vec2(uB.w,-uB.z)*out1.x+vec2(uB.z,uB.w)*out1.y)*wave;gl_FragColor=vec4(ring,.5+lean.x*.8,.5+lean.y*.8,max(ring,calm*.8));}` });
    const hole = new T.ShaderMaterial({ ...put, blendSrc: T.ZeroFactor, blendDst: T.OneFactor, blendSrcAlpha: T.OneFactor, blendDstAlpha: T.OneFactor, uniforms: collar.uniforms, vertexShader: collar.vertexShader, fragmentShader: collar.fragmentShader.replace(/void main\(\)[\s\S]*$/, 'void main(){gl_FragColor=vec4(0.,0.,0.,smoothstep(-.02,.12,min(min(-.30-(abs(vL.x)-hullw(vL.y)),1.1-vL.y),vL.y+3.02)));}') });
    const square = (() => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-7, 0, -8.5, 7, 0, -8.5, -7, 0, 8.5, 7, 0, 8.5], 3)); g.setIndex([0, 1, 2, 2, 1, 3]); return g; })();
    { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); const calm = new T.Mesh(g, new T.ShaderMaterial({ depthTest: false, depthWrite: false, blending: T.NoBlending, vertexShader: 'void main(){gl_Position=vec4(position,1.);}', fragmentShader: 'void main(){gl_FragColor=vec4(0.,.5,.5,0.);}' })); calm.frustumCulled = false; calm.renderOrder = -1; stage.add(calm); } // A flat sea to start from.
    function wakeOf() {
      const V = (ROWS + 1) * (COLS + 1), g = new T.BufferGeometry(), p = new Float32Array(V * 3), a = new Float32Array(V * 4), w = new Float32Array(V * 2), idx = []; for (let i = 0; i < ROWS; i++) for (let j = 0; j < COLS; j++) { const k = i * (COLS + 1) + j; idx.push(k, k + COLS + 1, k + 1, k + COLS + 1, k + COLS + 2, k + 1); } for (const [n, q, s] of [['position', p, 3], ['aAt', a, 4], ['aWay', w, 2]]) g.setAttribute(n, new T.BufferAttribute(q, s).setUsage(T.DynamicDrawUsage)); g.setIndex(idx);
      const own = m => { const q = m.clone(); q.uniforms = { uAt: spot, uTime: time, uB: { value: new T.Vector4() }, uGo: { value: 0 } }; return q; }, ring = own(collar), cut = own(hole); cut.uniforms = ring.uniforms; const m = [new T.Mesh(g, ribbon), new T.Mesh(square, ring), new T.Mesh(square, cut)]; m.forEach((q, i) => { q.frustumCulled = false; q.renderOrder = i; stage.add(q); }); return { m, g, p, a, w, ring, list: [], far: 0, on: false };
    }
    // The way it came, as points on the water. Each remembers when it was made, so the waves go on spreading after the boat has gone.
    function follow(w, x, z, yaw, k, sea, dt) {
      const P = w.list, s = Math.sin(yaw), c = Math.cos(yaw), bx = x + s * (L + .1), bz = z + c * (L + .1); for (const q of P) q.t += dt;
      if (P.length && Math.hypot(P[0].x - bx, P[0].z - bz) > 30) P.length = 0; // It was put somewhere else.
      if (sea && k > .04) { const step = P.length ? Math.hypot(P[0].x - bx, P[0].z - bz) : 9; if (step > 1.15) { P.unshift({ x: bx, z: bz, s, c, k, t: 0 }); } } while (P.length > ROWS || P.length && P.at(-1).t > LONG) P.pop();
      const live = P.length > 1; w.m[0].visible = live; if (live) { let far = 0; const head = sea ? { x: bx, z: bz, s, c, k, t: 0 } : P[0]; let was = head; for (let i = 0; i <= ROWS; i++) { const q = i === 0 ? head : P[Math.min(i - 1, P.length - 1)]; far += Math.hypot(q.x - was.x, q.z - was.z); was = q; const reach = 4.2 + (1.2 + 3.2) * q.t + q.t * 1.0; for (let j = 0; j <= COLS; j++) { const o = i * (COLS + 1) + j, side = (j / COLS * 2 - 1) * reach; w.p[o * 3] = q.x + q.c * side; w.p[o * 3 + 1] = 0; w.p[o * 3 + 2] = q.z - q.s * side; w.a[o * 4] = side; w.a[o * 4 + 1] = far; w.a[o * 4 + 2] = i > P.length ? LONG : q.t; w.a[o * 4 + 3] = q.k; w.w[o * 2] = q.s; w.w[o * 2 + 1] = q.c; } } for (const n of ['position', 'aAt', 'aWay']) w.g.attributes[n].needsUpdate = true; }
      w.m[1].visible = w.m[2].visible = sea; w.ring.uniforms.uB.value.set(x, z, s, c); w.ring.uniforms.uGo.value = Math.min(1, k); w.on = live || sea; return w.on;
    }
    // ---------------------------------------------------------- what a real ship leaves behind: a road of white water from the stern, and from the
    // bow two long arms that run out to the sides. All measured by its own length and width. slimo-fleet-ui.js and slimo-sealife-ui.js tell it where the ships are.
    const ROW2 = 64, COL2 = 10, LIFE = 15, furrow = new T.ShaderMaterial({ ...put, blendSrc: T.SrcAlphaFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor, uniforms: { uAt: spot, uTime: time, uS: { value: new T.Vector2(20, 7) } }, vertexShader: ribbon.vertexShader,
      fragmentShader: `precision highp float;varying vec4 vA;varying vec2 vW;uniform vec2 uS;uniform float uTime;
        float hullw(float l){float t=1.-l/uS.x;return uS.y*(t>-.12?pow(max(0.,1.-pow(max(0.,(t+.12)/1.12),2.6)),.8):1.-.22*((-.12-t)/.88));}
        float arm(float l){return max(l<uS.x*2.?hullw(l):0.,uS.y*.35+l*.30);}
        float high(float s,float l,float t,float k){float a=arm(l),g=uS.y*(.16+.05*t),x=(abs(s)-a)/g,fade=exp(-t*.20)*smoothstep(${LIFE.toFixed(1)},${(LIFE - 4).toFixed(1)},t),m=6.2832/(uS.y*1.5);float h=exp(-x*x)*cos(x*1.6)*(.66+.34*sin(l*m*1.3-abs(s)*m*1.8));h+=cos(l*m)*.34*smoothstep(a,a*.4,abs(s))*smoothstep(uS.x*1.9,uS.x*2.4,l);return h*fade*k*uS.y*.42;}
        void main(){float s=vA.x,l=vA.y,t=vA.z,k=vA.w,e=.5;float h=high(s,l,t,k);vec2 d=vec2(high(s+e,l,t,k)-h,high(s,l+e,t,k)-h)/e;vec2 lean=d.x*vec2(vW.y,-vW.x)-d.y*vW;float past=l-uS.x*1.9,a=arm(l),young=smoothstep(${LIFE.toFixed(1)},1.,t);
          float road=uS.y*.72+t*.75,churn=smoothstep(1.05,.55,abs(s)/road)*smoothstep(0.,uS.y*.5,past)*mix(.98,.30,smoothstep(1.,8.,t))*young;
          float edge=exp(-pow((abs(s)-road)/(.5+.12*t),2.))*smoothstep(0.,uS.y,past)*exp(-t*.22)*.85;
          float bow1=exp(-pow((abs(s)-a)/(uS.y*(.10+.030*t)),2.))*exp(-t*.30)*(.72+.28*sin(l*.9))*1.1;
          float side=smoothstep(1.6,.1,abs(s)-hullw(l))*step(l,uS.x*2.)*.55;
          float foam=clamp(max(max(churn,edge),max(bow1,side))*smoothstep(.08,.6,k)*smoothstep(uS.y*.15,uS.y*1.1,l),0.,1.);float cover=max(smoothstep(a+uS.y*.9,a+uS.y*.3,abs(s)),foam)*smoothstep(0.,.08,k)*smoothstep(${LIFE.toFixed(1)},${(LIFE - 3).toFixed(1)},t);gl_FragColor=vec4(foam,.5+lean.x*.42,.5+lean.y*.42,cover);}` });
    const trails = new Set(); function trail(L2, B2) {
      const V = (ROW2 + 1) * (COL2 + 1), g = new T.BufferGeometry(), p = new Float32Array(V * 3), a = new Float32Array(V * 4), w = new Float32Array(V * 2), idx = []; for (let i = 0; i < ROW2; i++) for (let j = 0; j < COL2; j++) { const k = i * (COL2 + 1) + j; idx.push(k, k + COL2 + 1, k + 1, k + COL2 + 1, k + COL2 + 2, k + 1); } for (const [n, q, c] of [['position', p, 3], ['aAt', a, 4], ['aWay', w, 2]]) g.setAttribute(n, new T.BufferAttribute(q, c).setUsage(T.DynamicDrawUsage)); g.setIndex(idx);
      const mat = furrow.clone(); mat.uniforms = { uAt: spot, uTime: time, uS: { value: new T.Vector2(L2, B2) } }; const m = new T.Mesh(g, mat), P = []; m.frustumCulled = false; m.renderOrder = -.5; stage.add(m);
      const it = { x: 0, z: 0, L: L2, on: false, drop() { stage.remove(m); g.dispose(); mat.dispose(); trails.delete(it); },
        go(x, z, yaw, k, dt) { const s = Math.sin(yaw), c = Math.cos(yaw), bx = x + s * L2, bz = z + c * L2, step = L2 * .16; it.x = x; it.z = z; for (const q of P) q.t += dt; if (P.length && Math.hypot(P[0].x - bx, P[0].z - bz) > L2 * 3) P.length = 0; if (k > .03 && (!P.length || Math.hypot(P[0].x - bx, P[0].z - bz) > step)) P.unshift({ x: bx, z: bz, s, c, k, t: 0 }); while (P.length > ROW2 || P.length && P.at(-1).t > LIFE) P.pop(); it.on = m.visible = P.length > 1; if (!it.on) return;
          let far = 0, was = null; for (let i = 0; i <= ROW2; i++) { const q = i ? P[Math.min(i - 1, P.length - 1)] : { x: bx, z: bz, s, c, k, t: 0 }; if (was) far += Math.hypot(q.x - was.x, q.z - was.z); was = q; const reach = B2 * 1.9 + far * .36; for (let j = 0; j <= COL2; j++) { const o = i * (COL2 + 1) + j, side = (j / COL2 * 2 - 1) * reach; p[o * 3] = q.x + q.c * side; p[o * 3 + 2] = q.z - q.s * side; a[o * 4] = side; a[o * 4 + 1] = far; a[o * 4 + 2] = i > P.length ? LIFE : q.t; a[o * 4 + 3] = q.k; w[o * 2] = q.s; w[o * 2 + 1] = q.c; } } for (const n of ['position', 'aAt', 'aWay']) g.attributes[n].needsUpdate = true; } };
      trails.add(it); return it;
    }
    function paintSea(x, z) {
      let reach = 0; for (const q of trails) if (q.on && Math.hypot(q.x - x, q.z - z) < 230) reach = Math.max(reach, q.L); const wide = uniforms.uWakeAt.value.z = reach ? Math.min(440, Math.max(220, reach * 8.5)) : WIDE;
      const on = reach > 0 || fleet.some(b => b.wake.on); uniforms.uWakeAt.value.w = on ? 1 : 0; if (!on) return; if (!picture) { const n = coarse ? 512 : 1024; picture = new T.WebGLRenderTarget(n, n, { depthBuffer: false, stencilBuffer: false, minFilter: T.LinearFilter, magFilter: T.LinearFilter }); uniforms.uWake.value = picture.texture; }
      const px = wide / picture.width; uniforms.uWakeAt.value.x = Math.round(x / px) * px; uniforms.uWakeAt.value.y = Math.round(z / px) * px; const r = tools.renderer(), was = r.getRenderTarget(), auto = r.autoClear, sh = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false; r.autoClear = false; r.setRenderTarget(picture); r.render(stage, lens); r.setRenderTarget(was); r.autoClear = auto; r.shadowMap.autoUpdate = sh;
    }

    // ---------------------------------------------------------- one boat for you and one for every friend
    const fleet = [];
    function make() {
      const g = new T.Group(), hull = solidMesh(hullGeo), helm = solidMesh(helmGeo); helm.position.set(0, .10, -L - .06); const sg = new T.PlaneGeometry(2.95, 2.78, 10, 10), sail = new T.Mesh(sg, sailMat); sail.position.set(0, 3.28, 1.14); sail.castShadow = true; sail.customDepthMaterial = H.shade; sail.frustumCulled = false;
      const fg = new T.PlaneGeometry(1.05, .46, FLAG, 1), fc = []; for (let i = 0; i < fg.attributes.position.count; i++) { const c = lin(i % (FLAG + 1) > 4 ? CREAM : RED); fc.push(c.r, c.g, c.b); } fg.setAttribute('color', new T.Float32BufferAttribute(fc, 3)); const flag = new T.Mesh(fg, flagMat); flag.position.set(0, 5.18, 1.02); flag.frustumCulled = false; flag.customDepthMaterial = H.shade; const spray = new T.Mesh(sprayGeo, sprayMat()); spray.frustumCulled = false; spray.renderOrder = 52; g.add(hull, helm, sail, flag, spray); g.userData.moves = true; g.visible = false; root.add(g);
      const b = { g, helm, sail, flag, spray, wake: wakeOf(), flat: sg.attributes.position.array.slice(), yaw: 0, spin: 0, puff: 0, roll: 0, pitch: 0, bob: 0, fall: 0, born: 0, x: 0, z: 0, y: 0 }; fleet.push(b); return b;
    }
    // f: where it is and how fast it goes (x, z, vx, vz), way: where the bow should point, if somebody knows better than the speed does.
    function sail(b, f, dt, way) {
      const sea = W.sea.atSea(f.x, f.z), v = Math.hypot(f.vx || 0, f.vz || 0), want = way ?? (v > 2.2 ? Math.atan2(f.vx, f.vz) : b.yaw), n = time.value; if (!b.born) { b.yaw = f.aim || f.r || 0; b.spin = 0; b.born = .001; b.wake.list.length = 0; b.high = undefined; } b.born = Math.min(1, b.born + dt * 2.4);
      // The bow comes round softly: it starts to turn, turns, and stops turning. It never jerks.
      const turn = wrap(want - b.yaw), most = sea ? 3.1 : 5, aim = clamp(turn * (sea ? 5.2 : 8), -most, most); b.spin += (aim - b.spin) * (1 - Math.exp(-dt * 9)); b.yaw = wrap(b.yaw + b.spin * dt);
      const s = Math.sin(b.yaw), c = Math.cos(b.yaw), cx = f.x - s * SEAT, cz = f.z - c * SEAT, y = (d, e) => { const x = cx + s * d + c * e, z = cz + c * d - s * e; return H.at(x, z) + (sea ? H.swell(x, z) : 0); }, bow = y(2.4, 0), aft = y(-2.4, 0), l = y(0, -1.2), r = y(0, 1.2), go = Math.min(1, v / 15), wild = big.value;
      // It rides on the water: up with a wave a little late, bow high at speed, and it leans into a bend.
      const mid = sea ? (bow + aft + l + r) / 4 : Math.max((bow + aft) / 2, y(0, 0)), pitch = Math.atan2(aft - bow, 4.8) - (sea ? .065 * go : 0) + (sea ? Math.sin(n * 2.1 + b.x) * .012 * (1 + go) : 0), roll = Math.atan2(r - l, 2.4) * (sea ? .8 : 1) - clamp(b.spin * (.05 + .10 * go), -.24, .24) + (sea ? Math.sin(n * 1.5) * .016 : 0), k = 1 - Math.exp(-dt * (sea ? 7 : 11)); b.pitch += (pitch - b.pitch) * k; b.roll += (roll - b.roll) * k; b.puff += (go - b.puff) * (1 - Math.exp(-dt * 2.6));
      if (b.high === undefined) b.high = mid; b.fall += ((mid - b.high) * 90 - b.fall * 15) * Math.min(.04, dt); b.high = sea ? b.high + b.fall * Math.min(.04, dt) : mid; if (Math.abs(b.high - mid) > 1.2) { b.high = mid; b.fall = 0; } if (!sea) b.fall = 0;
      const pop = b.born < 1 ? 1 + Math.sin(b.born * Math.PI) * .2 - (1 - b.born) ** 3 : 1; b.y = b.high - (sea ? DRAFT - .06 * go : -.04); b.x = cx; b.z = cz; b.sea = sea; b.v = v; b.go = go; b.g.visible = true; b.g.position.set(cx, b.y - H.frame[2] + (f.air || 0) * .8, cz); b.g.rotation.set(b.pitch, b.yaw, b.roll, 'YXZ'); b.g.scale.setScalar(pop);
      // Rudder, sail, flag.
      b.helm.rotation.y = clamp(b.spin * .24, -.6, .6); b.sail.rotation.y = clamp(-b.spin * .10, -.26, .26); { const p = b.sail.geometry.attributes.position, a = p.array, slack = 1 - b.puff; for (let i = 0; i < p.count; i++) { const x = b.flat[i * 3], q = b.flat[i * 3 + 1], u = x / 1.475, w = q / 1.39, belly = (1 - u * u) * (1 - (w + .15) ** 2 * .72); a[i * 3 + 2] = belly * (.12 + b.puff * .78) + Math.sin(n * (4 + b.puff * 5) + u * 3 - w * 4) * .045 * (slack + .25) * (1 - w * .5); a[i * 3] = x * (1 - b.puff * .05 * (1 - w * w)); a[i * 3 + 1] = q + (1 - u * u) * .10 * (w < -.9 ? 1 : 0); } p.needsUpdate = true; b.tick = ((b.tick || 0) + 1) % 4; if (!b.tick) b.sail.geometry.computeVertexNormals(); }
      { const p = b.flag.geometry.attributes.position, a = p.array, blow = .3 + b.puff * .7, face = Math.PI / 2 + b.spin * .25; b.flag.rotation.y = face; for (let i = 0; i < p.count; i++) { const j = i % (FLAG + 1), u = j / FLAG, up = i > FLAG ? -1 : 1; a[i * 3] = u * 1.05 * (.75 + .25 * blow); a[i * 3 + 1] = up * .22 * (1 - u * .72) - u * u * (1 - blow) * .5 + Math.sin(n * 8 - u * 5) * .05 * u; a[i * 3 + 2] = Math.sin(n * 10 - u * 6) * .13 * u * (.5 + blow * .5); } p.needsUpdate = true; if (!b.tick) b.flag.geometry.computeVertexNormals(); }
      const throwUp = sea ? ease(.22, 1, go) * (.80 + clamp(-b.fall * .20, -.2, .5) + wild * .2) : 0, was = b.spray.material.uniforms.uGo.value; b.spray.material.uniforms.uGo.value = was + (throwUp - was) * (1 - Math.exp(-dt * 6)); b.spray.material.uniforms.uTurn.value = clamp(-b.spin * .5, -1, 1); b.spray.visible = b.spray.material.uniforms.uGo.value > .03; follow(b.wake, cx, cz, b.yaw, sea ? clamp(v / 14, 0, 1.15) : 0, sea, dt); return b;
    }
    // Where whoever sits in it is. Steering turns the boat; the one who steers stays on the seat and only leans.
    const seat = (b, f) => ({ y: b.y + DECK * Math.cos(b.pitch) - SEAT * Math.sin(b.pitch) + .02 - H.at(f.x, f.z), pitch: b.pitch, roll: b.roll, yaw: b.yaw, seat: true, spin: b.spin, go: b.go || 0 });
    function rest(b, dt) { b.g.visible = false; b.born = 0; b.wake.m[1].visible = b.wake.m[2].visible = false; if (b.wake.list.length) follow(b.wake, 0, 0, 0, 0, false, dt); else b.wake.on = b.wake.m[0].visible = false; }
    // Drops that fly off the bow. 
    function drops(b, dt, particles) { if (!b.sea || b.go < .35) return; b.shed = (b.shed || 0) + dt * (3 + 15 * b.go + 60 * Math.max(0, -b.fall - .4)); while (b.shed > 1) { b.shed--; const e = Math.random() < .5 + clamp(b.spin * .2, -.3, .3) ? 1 : -1, s = Math.sin(b.yaw), c = Math.cos(b.yaw), d = L * (.35 + Math.random() * .6), w = wide(d / L) + .2; particles(b.x + s * d + c * e * w, b.y - H.at(b.x, b.z) + .6 + Math.random() * .3, b.z + c * d - s * e * w, 1, Math.random() < .5 ? 0x7d9ca4 : 0x6a919c, 2.4 + 2 * b.go, 2.6 + 2.2 * b.go, .5 + Math.random() * .25, 'dust'); } }
    return { fleet, make, sail, seat, rest, drops, paintSea, trail, uniforms, hullGeo, get picture() { return picture; } };
  }
  return { start, L, BEAM, SEAT, DECK, wide, skin };
})();
