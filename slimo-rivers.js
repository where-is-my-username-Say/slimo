'use strict';
// The two rivers of the big island: clear water in the woods and the lava of the Forge Wastes. Each has a bed you can look into, a width that
// changes, banks of earth or basalt that rise out of the ground, stones in the current and foam or sparks where it breaks. Where they run is
// decided in slimo-world.js; nothing here changes where you can walk. Loads before slimo-places.js, which calls it.
const SlimoRivers = (() => {
  // Half as wide as it is at a point i of the line. Never narrower than what the rules keep free (1.9 m).
  const wave = (s, a, b) => Math.sin(s * .083 + a) * .55 + Math.sin(s * .031 + b) * .45 + Math.sin(s * .21 + a * 2) * .22;
  function trace(points, base, swing, seed, hold = () => 0, closed = false) {
    // The line again, one point every metre, with its direction and its width.
    const fine = []; let run = 0; for (let i = 0; i < points.length - 1; i++) { const p = points[i], q = points[i + 1], d = Math.hypot(q.x - p.x, q.z - p.z), n = Math.max(1, Math.round(d / 1.1)); for (let k = 0; k < n; k++) fine.push({ x: p.x + (q.x - p.x) * k / n, z: p.z + (q.z - p.z) * k / n }); } fine.push({ ...points.at(-1) });
    for (let t = 0; t < 3; t++) for (let i = 1; i < fine.length - 1; i++) { fine[i].x = (fine[i - 1].x + fine[i].x * 2 + fine[i + 1].x) / 4; fine[i].z = (fine[i - 1].z + fine[i].z * 2 + fine[i + 1].z) / 4; }
    fine.forEach((p, i) => { const a = fine[Math.max(0, i - 2)], b = fine[Math.min(fine.length - 1, i + 2)], d = Math.hypot(b.x - a.x, b.z - a.z) || 1; p.fx = (b.x - a.x) / d; p.fz = (b.z - a.z) / d; if (i) run += Math.hypot(p.x - fine[i - 1].x, p.z - fine[i - 1].z); p.s = run; });
    for (const p of fine) { const calm = hold(p), end = closed ? 1 : Math.min(1, p.s / 7, (run - p.s) / 7); p.end = end; p.l = base + swing * wave(p.s, seed, seed * 2.3) * (1 - calm); p.r = base + swing * wave(p.s + 40, seed * 1.7, seed * 3.1) * (1 - calm); p.calm = calm; } return fine;
  }
  function create({ T, root, world, M, shapes, K, rnd, time, eye, NOISE, hex }) {
    const { pebble, lump, cone, tube, bead } = shapes, mix = (a, b, k) => a + (b - a) * k, smooth = (a, b, v) => { v = Math.max(0, Math.min(1, (v - a) / (b - a))); return v * v * (3 - 2 * v); };
    const roads = [...world.roads, ...world.spurs].flatMap(o => o.points), nearRoad = p => { let d = 1e9; for (const q of roads) { const e = Math.abs(q.x - p.x) + Math.abs(q.z - p.z); if (e < d) d = e; } return 1 - smooth(4, 9, d); };
    const VERT = 'attribute vec4 aRun;varying vec4 vR;varying vec2 vUv;varying vec3 vW;void main(){vUv=uv;vR=aRun;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}';
    const HEAD = 'varying vec4 vR;varying vec2 vUv;varying vec3 vW;uniform float uTime;uniform vec2 uEye;' + NOISE + `
      // Round stones: how near the closest one is, how near the one after it, and a number of its own.
      vec3 cells(highp vec2 p){highp vec2 i=floor(p);vec2 f=vec2(p-i);float a=9.,b=9.,id=0.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(float(x),float(y));float k=h(i+g),m=h(i+g+vec2(37.,17.));vec2 r=g+.5+.38*vec2(sin(k*6.28),cos(m*6.28))-f;float d=dot(r,r);if(d<a){b=a;a=d;id=k;}else if(d<b)b=d;}return vec3(sqrt(a),sqrt(b),id);}`;
    const stuff = (frag, extra = {}) => new T.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, side: T.DoubleSide, uniforms: { uTime: time, uEye: eye }, vertexShader: VERT, fragmentShader: HEAD + frag, ...extra });
    // vUv.x: metres from the middle. vR: metres along, half the width on this side, which way it flows is along vR.x, how calm.
    const water = stuff(`void main(){
      vec3 V=cameraPosition-vW;float far=length(V);V/=far;float steep=max(V.y,.20),e=abs(vUv.x)/vR.y,s=vR.x;vec2 q=vec2(vUv.x,s);
      // Two layers of ripples run down the river, and lean the light.
      vec2 a1=q*vec2(1.25,.42)-vec2(0.,uTime*.62),a2=q*vec2(2.9,1.25)+vec2(uTime*.12,-uTime*1.35);float r1=n(a1),r2=n(a2),rip=r1*.62+r2*.38;vec2 N=vec2(n(a1+vec2(.22,0.))-r1+(n(a2+vec2(.25,0.))-r2)*.7,n(a1+vec2(0.,.22))-r1+(n(a2+vec2(0.,.25))-r2)*.7);
      float pool=n(vec2(s*.11,3.)),deep=max(.03,(1.-e*e)*(.75+pool*.9));
      // The bed, seen through the water: it slides under the surface as you move.
      vec2 b=vW.xz-V.xz/max(steep,.34)*deep*.72+N*.55*deep;vec3 st=cells(b*1.55);vec3 st2=cells(b*3.7+9.);float round1=smoothstep(.02,.15,st.y-st.x),lit=.66+.62*(1.-st.x);vec3 sand=mix(vec3(.72,.62,.40),vec3(.60,.54,.36),n(b*.7));
      vec3 stone=mix(mix(vec3(.52,.54,.48),vec3(.74,.68,.55),fract(st.z*7.)),vec3(.38,.47,.43),step(.66,st.z));vec3 grit=mix(sand,sand*1.22,smoothstep(.1,.4,st2.y-st2.x));vec3 bed=mix(grit,stone*lit,round1*step(.30,st.z)*smoothstep(1.02,.8,e));bed*=mix(.55,1.,round1*.6+.4);bed=mix(bed,vec3(.20,.34,.12),smoothstep(.62,.80,n(b*.55+20.))*.55);
      float net=1.-abs(n(b*1.5+vec2(uTime*.35,uTime*.2))-n(b*1.7-vec2(uTime*.28,-uTime*.3)))*3.2;bed+=vec3(.95,1.,.80)*pow(clamp(net,0.,1.),6.)*.30*smoothstep(.02,.35,deep);
      float path=deep*(1.+.55/max(steep,.34));vec3 through=exp(-path*vec3(1.15,.26,.30)),body=mix(vec3(.09,.45,.46),vec3(.03,.29,.42),smoothstep(.3,1.5,deep));vec3 c=bed*through+body*(1.-through);
      float lean=clamp(V.y+dot(N,V.xz)*1.6,0.,1.),fres=pow(1.-lean,4.)*.62;c=mix(c,mix(vec3(.66,.86,.93),vec3(.34,.66,.88),lean),fres);
      // Long soft lights on the ripples, lines of current, foam at the banks.
      float line=smoothstep(.055,.0,abs(n(q*vec2(1.5,.24)-vec2(0.,uTime*.50))-.52+(r2-.5)*.10))*smoothstep(.35,.62,n(q*vec2(.9,.5)-vec2(3.,uTime*.62)))*smoothstep(1.,.6,e);c+=vec3(.80,.97,1.)*line*.22;float spark=n(q*vec2(7.5,3.6)-vec2(uTime*.3,uTime*2.1))*.6+n(q*vec2(4.1,2.2)+vec2(uTime*.4,-uTime*1.5))*.4;c+=vec3(1.,.99,.92)*smoothstep(.77,.83,spark)*.42*smoothstep(48.,12.,far);
      float ragged=e+(n(q*vec2(1.9,1.35)-vec2(0.,uTime*.34))-.5)*.30,foam=smoothstep(.86,.97,ragged)*(.55+.45*smoothstep(.35,.6,n(q*vec2(6.,4.6)-vec2(0.,uTime*.55))));float lace=smoothstep(.045,.0,abs(ragged-.80+sin(uTime*.7+s*.5)*.02))*.35;c=mix(c,vec3(.92,.98,.95),clamp(foam*.72+lace,0.,.85));
      c*=1.-smoothstep(.93,1.04,e)*.25;gl_FragColor=vec4(c,smoothstep(1.10,1.0,e)*smoothstep(.02,.95,vR.w)*smoothstep(330.,170.,distance(vW.xz,uEye)));}`);
    const lava = stuff(`
      float melt(vec2 q){float w=n(q*vec2(.55,.32)-vec2(0.,uTime*.16));return n(q*vec2(1.1,.62)+w*2.6-vec2(uTime*.05,uTime*.42));}
      void main(){vec3 V=cameraPosition-vW;float far=length(V);V/=far;float steep=max(V.y,.24),e=abs(vUv.x)/vR.y,s=vR.x;vec2 q=vec2(vUv.x,s);
      // Plates of cooled rock ride on it, small and torn in the middle, thick and close together at the banks.
      float drift=uTime*.26;vec2 bend=vec2(n(q*.55+3.)-.5,n(q*.55+11.)-.5);vec2 p=vec2(q.x,q.y-drift)+bend*.9;vec3 pl=cells(p*vec2(.86,.62));float crack=pl.y-pl.x,torn=(n(p*2.6)-.5)*.20;
      float open=mix(.40,.055,smoothstep(.10,.92,e))+(n(vec2(q.x*.35,(s-drift)*.16))-.5)*.34;float plate=smoothstep(open-.035,open+.045,crack+torn);
      // Under the plates it burns: deep red in the cracks at the side, yellow where it runs free.
      float m=melt(q),flow=n(q*vec2(2.6,.5)-vec2(0.,uTime*.95));float heat=clamp(.50+(m-.45)*1.15+(1.-e)*.34+(flow-.5)*.42-smoothstep(open-.30,open,crack+torn)*.30,0.,1.);
      vec3 hot=mix(vec3(.62,.045,.01),vec3(1.,.26,.02),smoothstep(.12,.45,heat));hot=mix(hot,vec3(1.,.62,.10),smoothstep(.45,.72,heat));hot=mix(hot,vec3(1.,.93,.55),smoothstep(.74,.96,heat));
      // The plates stand a hand above the fire. Their rims glow, their tops are rough.
      vec2 pp=p+V.xz/steep*-.05;float rough=n(pp*3.1)*.6+n(pp*7.3)*.4,crest=smoothstep(.50,.62,rough);vec3 rock=mix(vec3(.075,.055,.065),vec3(.17,.13,.14),crest*.8+pl.z*.25);float rim=smoothstep(.26,.0,crack+torn-open);rock+=vec3(1.,.24,.03)*rim*rim*.85;rock+=vec3(.9,.16,.02)*smoothstep(.60,.72,n(pp*1.7+30.)*.6+n(pp*5.)*.4)*.55*(1.-e*.7);
      vec3 c=mix(hot*1.18,rock,plate*.985);c+=vec3(1.,.45,.10)*(1.-plate)*smoothstep(.62,.95,flow)*.22;
      float edge=e+(n(vW.xz*1.6)-.5)*.16;c=mix(c,vec3(.09,.065,.075),smoothstep(.93,1.02,edge));c=mix(c,rock,smoothstep(.55,.0,vR.w));c=mix(c,vec3(.20,.022,.004)*(.6+.8*plate),smoothstep(90.,420.,far)); /* seen from the sky it is a red line, not a lamp */
      gl_FragColor=vec4(c,smoothstep(1.12,1.04,edge)*smoothstep(330.,170.,distance(vW.xz,uEye)));}`);
    // The light it throws on the ground beside it.
    const glow = stuff('void main(){if(distance(cameraPosition,vW)>240.)discard;float d=abs(vUv.x)-vR.y;float k=smoothstep(3.4,.0,d)*smoothstep(-1.2,.1,d);k*=k*(.62+.38*n(vec2(vR.x*.35-uTime*.5,uTime*.4)));gl_FragColor=vec4(vec3(1.,.30,.05)*k*.62*vR.w*smoothstep(200.,90.,distance(vW.xz,uEye)),1.);}', { blending: T.AdditiveBlending });
    function sheet(line, mat, y, out, order) { // Seven points across, or from bank to bank for the glow.
      const pos = [], uv = [], run = [], idx = [], AT = out ? [-1, -.5, 0, .5, 1] : [-1.12, -.8, -.4, 0, .4, .8, 1.12], n = AT.length; line.forEach((p, i) => { for (const u of AT) { const hw = u < 0 ? p.l : p.r, o = out ? Math.sign(u) * (Math.abs(u) === 1 ? hw + out : Math.abs(u) * hw * 1.6) : u * hw; pos.push(p.x + p.fz * o, 0, p.z - p.fx * o); uv.push(o, 0); run.push(p.s, hw, p.calm, p.end); } if (i) for (let k = 0; k < n - 1; k++) { const a = (i - 1) * n + k; idx.push(a, a + 1, a + n, a + 1, a + n + 1, a + n); } });
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setAttribute('aRun', new T.Float32BufferAttribute(run, 4)); g.setIndex(idx); const m = new T.Mesh(SlimoHills.drape(g), mat); m.position.y = y; m.renderOrder = order; root.add(m); return m;
    }
    // Banks: out of the water, over a rounded lip, down into the ground. shape gives [metres from the water, height] and paint the colour of each row.
    function banks(line, rows, paint, flat) {
      const pos = [], col = [], idx = [], n = rows.length, c = new T.Color(); for (const e of [-1, 1]) { const first = pos.length / 3; line.forEach((p, i) => { rows.forEach(([o, y], k) => { const hw = e < 0 ? p.l : p.r, w1 = Math.max(0, Math.min(1, wave(p.s * 6.1, k * .7 + e, 3 + e) * .55 + .5)), off = (hw + o + (k > 1 && k < n - 1 ? (w1 - .5) * .62 : 0)) * e, x = p.x + p.fz * off, z = p.z - p.fx * off, up = y > 0 ? y * (.25 + w1 * 1.15) * (1 - p.calm * .9) * p.end : y; pos.push(x, up, z); paint(c, k, w1, x, z, p); col.push(c.r, c.g, c.b); }); if (i) for (let k = 0; k < n - 1; k++) { const a = first + (i - 1) * n + k; e > 0 ? idx.push(a, a + n, a + 1, a + 1, a + n, a + n + 1) : idx.push(a, a + 1, a + n, a + 1, a + n + 1, a + n); } }); }
      let g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setIndex(idx); g = SlimoHills.drape(g); if (flat) g = g.toNonIndexed(); g.computeVertexNormals(); const m = new T.Mesh(g, new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0, side: T.DoubleSide })); m.receiveShadow = true; root.add(m); return m;
    }
    const tone = (c, a, b, k) => { c.setHex(a).convertSRGBToLinear(); const d = new T.Color(b).convertSRGBToLinear(); return c.lerp(d, Math.max(0, Math.min(1, k))); }, side = (p, e, o) => { const hw = (e < 0 ? p.l : p.r) + o; return [p.x + p.fz * hw * e, p.z - p.fx * hw * e]; };

    // ------------------------------------------------------------ the river in the woods
    { // It runs on over the beach until it is in the sea, gets wide and shallow there, and is gone.
      const on = (a, b) => { const d = Math.hypot(b.x - a.x, b.z - a.z), fx = (b.x - a.x) / d, fz = (b.z - a.z) / d, out = []; for (let k = 1.5; k < 40; k += 1.5) { const p = { x: b.x + fx * k, z: b.z + fz * k }; out.push(p); if (world.sea.coast(p.x, p.z) < -5) break; } return out; }, st = world.stream;
      const line = trace([...on(st[6], st[0]).reverse(), ...st, ...on(st.at(-7), st.at(-1))], 2.80, .66, 1.3, nearRoad), sandy = (x, z) => 1 - smooth(22, 46, world.sea.coast(x, z)); for (const p of line) { const o = world.sea.coast(p.x, p.z), m = 1 - smooth(0, 24, o); p.l += m * m * 3.4; p.r += m * m * 3.8; p.end = smooth(-4.5, 5, o); p.shore = m; p.calm = Math.max(p.calm, m * .8); }
      sheet(line, water, .05, 0, 1); banks(line, [[-.62, -.10], [-.10, .03], [.08, .16], [.30, .21], [.70, .10], [1.25, -.12]], (c, k, w, x, z) => { const s = sandy(x, z), wet = k < 2; tone(c, wet ? 0x3d3222 : k === 2 ? 0x57462b : 0x4c8a26, wet ? 0x574a32 : k === 2 ? 0x6b9a34 : 0x7dbb3a, (Math.sin(x * 2.7) * Math.cos(z * 2.3) + 1) / 2 * .6 + w * .4); const d = new T.Color(wet ? 0x9c8560 : 0xd9c69c).convertSRGBToLinear(); c.lerp(d, s); });
      const GREY = [0x5f665c, 0x4b524a, 0x726c5c, 0x434b48, 0x665d50], MOSS = [0x5f8a38, 0x78a044], BLADE = [0x4f8a2a, 0x68a236, 0x86b848, 0x3f7a26]; let next = 2;
      const stone = (k, x, y, z, b, moss) => { k(rnd() < .6 ? lump : pebble, M.paint, x, y + b * .18, z, b * (1 + rnd() * .35), b * .74, b, rnd() * 6, rnd() * .25, 0, GREY[Math.floor(rnd() * 5)]); if (moss) k(lump, M.paint, x + b * .05, y + b * .72, z, b * .66, b * .20, b * .62, rnd() * 6, 0, 0, MOSS[Math.floor(rnd() * 2)]); };
      line.forEach((p, i) => {
        const k = K('meadow', p.x, p.z), s = sandy(p.x, p.z), at = (j, e, o) => side(line[Math.max(0, Math.min(line.length - 1, i + j))], e, o);
        // Grass hangs over the edge nearly everywhere, small stones lie in it.
        if (p.calm < .8) for (const e of [-1, 1]) { if (s < .45) for (let j = 0; j < 4; j++) { const [x, z] = at(rnd() < .5 ? 0 : 1, e, .02 + rnd() * .62), t = .28 + rnd() * .42; k(cone, M.paint, x, .10 + t * .45, z, .055 + rnd() * .03, t, .03, rnd() * 3, (rnd() - .5) * .8, (rnd() - .5) * .8, BLADE[Math.floor(rnd() * 4)]); } if (rnd() < .42) { const [x, z] = at(0, e, -.22 + rnd() * .5); stone(k, x, .05, z, .10 + rnd() * .15); } }
        if (p.s < next || p.calm > .55) return; next = p.s + 2.4 + rnd() * 4.5; const e = rnd() < .5 ? -1 : 1, what = rnd();
        if (what < .50) { const n = 2 + Math.floor(rnd() * 4); for (let j = 0; j < n; j++) { const big = j === 0 ? .46 + rnd() * .50 : .18 + rnd() * .24, [x, z] = at(j, e, -.30 + rnd() * .45); stone(k, x, .06, z, big, j === 0 && s < .4 && rnd() < .7); } }
        else if (what < .68) { const [x, z] = side(p, e, -1.1 - rnd() * 1.3), b = .30 + rnd() * .34; stone(k, x, -.02, z, b, rnd() < .3); stone(k, x + p.fx * b * 1.5, -.05, z + p.fz * b * 1.5, b * .5); }
        else if (s < .5) { const n = 6 + Math.floor(rnd() * 6); for (let j = 0; j < n; j++) { const [x, z] = at(j % 3, e, -.36 + rnd() * .5), t = .9 + rnd() * .9, a = (rnd() - .5) * .35, b = (rnd() - .5) * .35; k(cone, M.paint, x, t * .5, z, .05, t, .032, rnd() * 3, a, b, BLADE[j % 4]); if (j % 3 === 0) k(tube, M.paint, x + Math.sin(-b) * t * .42, t * .93, z + Math.sin(a) * t * .42, .06, .26, .06, 0, a, b, 0x6b4426); } }
      }); }

    // ------------------------------------------------------------ the lava
    { const line = trace(world.lava, 2.62, .46, 2.2, nearRoad); sheet(line, lava, .06, 0, 1); sheet(line, glow, .10, 3.4, 2);
      banks(line, [[-.50, -.12], [-.08, .06], [.10, .30], [.50, .40], [1.05, .20], [1.8, -.14]], (c, k, w) => tone(c, k < 2 ? 0x2a0f0a : k === 2 ? 0x2a1a18 : 0x1f1a20, k < 2 ? 0x5a1c0e : 0x3a3339, w), true);
      const DARK = [0x120f13, 0x1a161b, 0x0d0b0f, 0x201b21]; let next = 1; line.forEach((p, i) => {
        if (p.s < next || p.calm > .5) return; const last = Math.min(p.s, line.at(-1).s - p.s) < 6; next = p.s + (last ? .8 : 1.7 + rnd() * 3.4); const e = rnd() < .5 ? -1 : 1, k = K('obsidian', p.x, p.z), n = 3 + Math.floor(rnd() * 4), [cx, cz] = side(p, e, last ? -rnd() * 2.4 : .05 + rnd() * .25), top = .45 + rnd() * 1.05;
        for (let j = 0; j < n; j++) { const a = j * 2.4 + i, d = j ? .34 + (j % 3) * .16 : 0, r = .24 + rnd() * .17; k(hex, M.paint, cx + Math.sin(a) * d, -.25, cz + Math.cos(a) * d, r, .25 + top * (j ? .35 + rnd() * .5 : 1), r, rnd() * .4, (rnd() - .5) * .16, (rnd() - .5) * .16, DARK[(i + j) % 4]); }
        if (rnd() < .4) { const [x, z] = side(p, -e, -.9 - rnd() * .8), b = .3 + rnd() * .3; k(pebble, M.paint, x, 0, z, b * 1.3, b * .6, b, rnd() * 6, rnd(), 0, DARK[i % 4]); }
      });
      for (const q of world.banks) if (q.kind === 'moat') { const TAU = Math.PI * 2, ring = Array.from({ length: 91 }, (_, i) => { const a = q.yaw + q.open + i / 90 * (TAU - q.open * 2); return { x: q.x + Math.sin(a) * q.r, z: q.z + Math.cos(a) * q.r }; }), l = trace(ring, q.w + .45, .16, 3.4); sheet(l, lava, .06, 0, 1); sheet(l, glow, .10, 2.2, 2); banks(l, [[-.40, -.12], [-.06, .05], [.10, .16], [.40, .18], [.80, -.12]], (c, k, w) => tone(c, k < 2 ? 0x2a0f0a : 0x1f1a20, k < 2 ? 0x5a1c0e : 0x3a3339, w), true); } }
  }
  return { create, trace };
})();
