'use strict';
// How the open sea looks: a tile of small waves and a tile of foam, made once, and the shader of the water. The tile is a real
// picture with smaller copies of itself, so the water is sharp near the ship and calm far away, and it costs less than sums for
// every point. slimo-sea.js puts it on its sheet; the heights are the same sums as in slimo-isles.js. Loads before slimo-sea.js.
// Big waves: Gerstner waves (points move towards the crests, so tops are sharp and valleys round). Small ones: a real spectrum of
// thousands of waves, added up by an FFT many times a second (live). Pictures of ships and rocks in the water, and the bent sea floor:
// the shader looks them up in a copy of what is already drawn (slimo-graphics.js, grab).
globalThis.SlimoOcean = (() => {
  const TAU = Math.PI * 2;
  // r, g: which way the water leans. b: how high. a: a net of foam. It repeats without a seam.
  function tile(N) {
    let seed = 7711; const r = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; }, h = new Float32Array(N * N), gx = new Float32Array(N * N), gy = new Float32Array(N * N), sx = new Float32Array(N), cx = new Float32Array(N), used = new Set();
    for (let w = 0; w < 34; w++) { // Round waves with sharp crests, whole numbers of them in the tile, most of them running with the wind.
      const k = 2 + Math.pow(w / 33, 1.5) * 25, a = .55 + (r() - .5) * 2.5, kx = Math.round(Math.cos(a) * k), ky = Math.round(Math.sin(a) * k), id = kx + ',' + ky; if (used.has(id) || !kx && !ky) continue; used.add(id); const l = Math.hypot(kx, ky), amp = 1 / Math.pow(l, 1.25), ph = r() * TAU; for (let i = 0; i < N; i++) { sx[i] = Math.sin(i / N * TAU * kx + ph); cx[i] = Math.cos(i / N * TAU * kx + ph); }
      for (let j = 0; j < N; j++) { const sy = Math.sin(j / N * TAU * ky), cy = Math.cos(j / N * TAU * ky); for (let i = 0; i < N; i++) { const s = sx[i] * cy + cx[i] * sy, c = cx[i] * cy - sx[i] * sy, q = (s + 1) * .5, o = j * N + i; h[o] += amp * q * q * q; const d = amp * 1.5 * q * q * c; gx[o] += d * kx; gy[o] += d * ky; } }
    }
    let lo = 1e9, hi = -1e9, big = 0; for (let i = 0; i < h.length; i++) { lo = Math.min(lo, h[i]); hi = Math.max(hi, h[i]); big = Math.max(big, Math.abs(gx[i]), Math.abs(gy[i])); } big *= .62;
    const C = 13, px = [], py = []; for (let i = 0; i < C * C; i++) { px.push(r()); py.push(r()); } const out = new Uint8Array(N * N * 4), byte = v => Math.max(0, Math.min(255, Math.round(v)));
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const o = j * N + i, u = i / N * C + gx[o] / big * .30, v = j / N * C + gy[o] / big * .30, a = Math.floor(u), b = Math.floor(v); let d1 = 9, d2 = 9; for (let y = -1; y < 2; y++) for (let x = -1; x < 2; x++) { const m = ((a + x) % C + C) % C, n = ((b + y) % C + C) % C, e = n * C + m, dx = a + x + px[e] - u, dy = b + y + py[e] - v, d = dx * dx + dy * dy; if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; } const net = 1 - Math.min(1, (Math.sqrt(d2) - Math.sqrt(d1)) * 1.9); out[o * 4] = byte(127.5 + gx[o] / big * 127.5); out[o * 4 + 1] = byte(127.5 + gy[o] / big * 127.5); out[o * 4 + 2] = byte((h[o] - lo) / (hi - lo) * 255); out[o * 4 + 3] = byte(net * 255); }
    return out;
  }
  function texture(T, renderer, N) { const t = new T.DataTexture(tile(N), N, N, T.RGBAFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = Math.min(8, renderer?.capabilities?.getMaxAnisotropy?.() || 1); t.needsUpdate = true; return t; }
  // ------------------------------------------------------------ the sea of small waves, moving. One transform gives two fields at once.
  function live(T, N, like) {
    const M = N * N, SIZE = 73, bits = Math.log2(N), cosT = new Float32Array(N / 2), sinT = new Float32Array(N / 2), rev = new Uint16Array(N); for (let i = 0; i < N / 2; i++) { cosT[i] = Math.cos(TAU * i / N); sinT[i] = Math.sin(TAU * i / N); } for (let i = 0; i < N; i++) { let r = 0; for (let b = 0; b < bits; b++) if (i >> b & 1) r |= 1 << bits - 1 - b; rev[i] = r; }
    let seed = 90210; const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return (seed + .5) / 4294967296; }, bell = () => Math.sqrt(-2 * Math.log(rnd())) * Math.cos(TAU * rnd());
    const list = [], f = new Float32Array(M * 2), g = new Float32Array(M * 2), tmp = new Float32Array(N * 2), foam = new Float32Array(M), out = new Uint8Array(M * 4), cut = N * .36, h0 = new Map();
    for (let j = -N / 2 + 1; j < N / 2; j++) for (let i = -N / 2 + 1; i < N / 2; i++) { const l = Math.hypot(i, j); if (l < 1.3 || l > cut) continue; const c = (i * Math.cos(.55) + j * Math.sin(.55)) / l, a = Math.pow(l, -2.15) * (c > 0 ? .16 + c * c : .10 * (1 - c * c) + .02) * Math.exp(-((l / cut) ** 4)); h0.set(i + ',' + j, [bell() * a, bell() * a]); } // With the wind much, against it little.
    for (const [id, [a, b]] of h0) { const [i, j] = id.split(',').map(Number), q = h0.get(-i + ',' + -j), k = Math.hypot(i, j) * TAU / SIZE, turn = Math.round(Math.sqrt(19.6 * k) * 3600 / TAU) * TAU / 3600; list.push([((j + N) % N) * N + (i + N) % N, a, b, q[0], -q[1], i, j, Math.hypot(i, j), turn]); }
    const L = list.length, at = new Uint32Array(L), V = new Float32Array(L * 8); list.forEach((q, n) => { at[n] = q[0]; for (let i = 0; i < 8; i++) V[n * 8 + i] = q[i + 1]; });
    function line(a, o, step) { // One line of N numbers with two parts each, there and back in place.
      for (let i = 0; i < N; i++) { const r = rev[i] * 2, q = o + i * step; tmp[r] = a[q]; tmp[r + 1] = a[q + 1]; }
      for (let n = 2; n <= N; n <<= 1) { const m = n >> 1, w = N / n; for (let s = 0; s < N; s += n) for (let i = 0, k = 0; i < m; i++, k += w) { const u = (s + i) * 2, v = u + n, c = cosT[k], z = sinT[k], x = tmp[v] * c - tmp[v + 1] * z, y = tmp[v] * z + tmp[v + 1] * c; tmp[v] = tmp[u] - x; tmp[v + 1] = tmp[u + 1] - y; tmp[u] += x; tmp[u + 1] += y; } }
      for (let i = 0; i < N; i++) { const q = o + i * step; a[q] = tmp[i * 2]; a[q + 1] = tmp[i * 2 + 1]; }
    }
    const both = a => { for (let j = 0; j < N; j++) line(a, j * N * 2, 2); for (let i = 0; i < N; i++) line(a, i * 2, N * 2); };
    function sum(t) { f.fill(0); g.fill(0); for (let n = 0; n < L; n++) { const v = n * 8, w = V[v + 7] * t, c = Math.cos(w), s = Math.sin(w), a = V[v], b = V[v + 1], d = V[v + 2], e = V[v + 3], re = a * c - b * s + d * c + e * s, im = a * s + b * c + e * c - d * s, i = V[v + 4], j = V[v + 5], l = V[v + 6], o = at[n] * 2; f[o] = -j * re - i * im; f[o + 1] = i * re - j * im; g[o] = re - l * im; g[o + 1] = im + l * re; } both(f); both(g); }
    // As strong as the tile that stands still, so both can take each other's place.
    const spread = (get, n) => { let a = 0, b = 0; for (let i = 0; i < n; i++) { const v = get(i); a += v; b += v * v; } a /= n; return [a, Math.sqrt(b / n - a * a)]; }; sum(0); const n = like.length / 4, lean = spread(i => like[i * 4], n)[1] / spread(i => f[i * 2], M)[1], [mid, tall] = spread(i => like[i * 4 + 2], n), high = tall / spread(i => g[i * 2], M)[1], crest = 1 / spread(i => g[i * 2 + 1], M)[1];
    const t = new T.DataTexture(out, N, N, T.RGBAFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4;
    const byte = v => v < 0 ? 0 : v > 255 ? 255 : v; let was = 0;
    function step(time, wild = 0) { sum(time); const dt = Math.min(.2, Math.max(0, time - was)), fade = Math.exp(-dt * .55), more = 2.05 - wild * .55; was = time; for (let i = 0, o = 0, p = 0; i < M; i++, o += 4, p += 2) { const c = g[p + 1] * crest, k = lean * (c > 0 ? 1 + Math.min(1.1, c * .34) : 1), top = (c - more) * .9; let q = foam[i] * fade; if (top > q) q = top > 1 ? 1 : top; foam[i] = q; out[o] = byte(127.5 + f[p] * k); out[o + 1] = byte(127.5 + f[p + 1] * k); out[o + 2] = byte(mid + g[p] * high); out[o + 3] = q * 255; } t.needsUpdate = true; }
    for (let i = 0; i < 12; i++) step(i * .2); return { texture: t, step, out, N };
  }
  // The sums for one point: how high (h), which way it leans (g), how far it moves sideways (o) and how much the water is pushed together (j).
  const waves = (list, p, k0) => list.map(([a, b, k, m, v]) => `{highp float q=(${p}.x*${a.toFixed(3)}+${p}.y*${b.toFixed(3)})*${(k * Math.PI).toFixed(5)}+uTime*${v.toFixed(4)};float s=sin(q)*${k0},c=cos(q)*${k0};h+=${m.toFixed(3)}*s;g+=vec2(${a.toFixed(3)},${b.toFixed(3)})*${(m * k * Math.PI).toFixed(5)}*c;o+=vec2(${a.toFixed(3)},${b.toFixed(3)})*${m.toFixed(3)}*c;j+=vec3(${(a * a).toFixed(3)},${(b * b).toFixed(3)},${(a * b).toFixed(3)})*${(m * k * Math.PI).toFixed(5)}*s;}`).join('');
  // WIDE: how large the picture of the depths is. The rest are numbers and lists from slimo-isles.js.
  function shaders({ WIDE, SEA, WAVES, GALE, ROUGH, SHARP, NOISE }) {
    const top = WAVES.reduce((s, w) => s + w[3], 0), storm = GALE.reduce((s, w) => s + w[3], 0), swell = p => `float h=0.;vec2 g=vec2(0.),o=vec2(0.);vec3 j=vec3(0.);float k0=1.+${ROUGH.toFixed(2)}*uBig,k1=uBig,sharp=${SHARP[0].toFixed(2)}/(1.+${SHARP[1].toFixed(2)}*uBig);${waves(WAVES, p, 'k0')}crest=h/k0/${top.toFixed(3)};if(uBig>.001){float h0=h;${waves(GALE, p, 'k1')}crest=mix(crest,(h-h0+h0/k0*.6)/${(storm * .86).toFixed(3)}/max(k1,.05),uBig);}o*=sharp;j*=sharp;`,
      steep = 'float ja=1.-j.x*vCalm,jb=1.-j.y*vCalm,jc=-j.z*vCalm,jd=max(.22,ja*jb-jc*jc);lean=vec2(jb*g.x-jc*g.y,ja*g.y-jc*g.x)/jd*vCalm;tight=jd;';
    return {
      vertexShader: `uniform highp float uTime,uFrom;uniform float uBig;uniform sampler2D uDeep;uniform highp vec4 uDeepAt;varying highp vec3 vP;varying highp vec2 vQ;varying vec2 vG;varying float vD,vC,vCalm;uniform sampler2D uSwash;uniform vec4 uSwashAt;void main(){highp vec2 p=position.xz+cameraPosition.xz;float away=length(position.xz);float d=texture2D(uDeep,(p-uDeepAt.xy)*uDeepAt.zw+.5).r*12.-8.;float crest=0.;${swell('p')}
        float calm=(.10+.90*smoothstep(-.6,-5.5,d))*smoothstep(620.,190.,away);h*=calm;vG=g*calm;vC=crest;vD=d;vCalm=calm;vQ=p;p+=o*calm;if(uSwashAt.w>.5){vec2 q=(p-uSwashAt.xy)/uSwashAt.z+.5,b=smoothstep(vec2(0.),vec2(.10),q)*smoothstep(vec2(1.),vec2(.90),q);float s=texture2D(uSwash,q).r;h+=s/(1.+abs(s)*.20)*b.x*b.y*smoothstep(.0,-2.6,d);}vP=vec3(p.x,h,p.y);gl_Position=projectionMatrix*viewMatrix*vec4(p.x,${SEA.toFixed(2)}+h-uFrom,p.y,1.);gl_Position.z=min(gl_Position.z,gl_Position.w*.99998);/* The last rings lie behind everything you can see, and are never cut off. */}`,
      fragmentShader: `uniform highp float uEdge9;uniform vec3 uGlint;precision highp float;uniform float uTime,uFrom,uNight,uThick,uStorm,uBig,uFlash,uUnder,uClear,uFine,uDrift,uRich,uRain,uCloud;uniform vec3 uTop,uLit,uShade;uniform float uWarm;uniform sampler2D uSwash;uniform vec4 uSwashAt;uniform highp vec4 uDeepAt;uniform float uCold;uniform sampler2D uDeep,uWake,uTile,uLive,uSeen;uniform highp sampler2D uSeenZ;uniform vec4 uLens;uniform highp mat4 projectionMatrix;uniform vec4 uWakeAt;uniform vec3 uSun,uFog,uSky;varying highp vec3 vP;varying highp vec2 vQ;varying vec2 vG;varying float vD,vC,vCalm;${NOISE}${globalThis.SlimoAir.CODE}
      float zAt(vec2 u){return 1./(uLens.x-texture2D(uSeenZ,u).r*uLens.y);}
      vec4 tl(highp vec2 p){return texture2D(uTile,p);}
      void main(){float d=texture2D(uDeep,(vP.xz-uDeepAt.xy)*uDeepAt.zw+.5).r*12.-8.;vec3 at=vec3(vP.x,${SEA.toFixed(2)}+vP.y-uFrom,vP.z),v=cameraPosition-at;float away=length(v);if(away>uEdge9)discard; /* seen from the jet the planet's sea goes on from there */v/=away;
        // From below: a bright window straight up, a silver ceiling further out, then only blue.
        if(uUnder>.5){vec2 p=vP.xz*.30;float a1=vn(p+vec2(uTime*.34,uTime*.21)),b1=vn(p*1.35-vec2(uTime*.26,-uTime*.3)+5.),net=pow(max(0.,1.-abs(a1-b1)*1.9),7.),up=abs(v.y);vec3 c=mix(uFog*1.12,vec3(.58,.93,.98),smoothstep(.10,.80,up));c+=vec3(.9,1.,.96)*net*(.18+.5*up);c*=1.-uNight*.55;gl_FragColor=vec4(mix(uFog,c,exp(-uThick*uThick*away*away)),1.);return;}
        // The big waves again, for every point of the screen: a sheet of triangles alone would show its edges.
        float crest=vC,tight=1.;vec2 lean=vG;if(uFine>.5&&away<420.){${swell('vQ')}${steep}}
        // The waves of ships are part of the same water: they lean it, and where they get too steep they break.
        float torn0=0.;vec2 q9=(vP.xz-uSwashAt.xy)/uSwashAt.z+.5;if(uSwashAt.w>.5&&max(abs(q9.x-.5),abs(q9.y-.5))<.5){vec2 q=q9,b=smoothstep(vec2(0.),vec2(.10),q)*smoothstep(vec2(1.),vec2(.90),q);vec3 s=texture2D(uSwash,q).rgb*b.x*b.y*smoothstep(.0,-2.6,d);float k=1./(1.+abs(s.x)*.20);s.yz*=k*k;lean+=s.yz*1.35;torn0=smoothstep(.24,.66,length(s.yz))*smoothstep(-.3,.6,s.x*k);}
        // Four layers of the same tile, from ripples you could step over to the chop of the open sea.
        highp vec2 w=vP.xz;vec4 t0=texture2D(uLive,w*.0137+vec2(uTime*.0052,uTime*.0031)*uDrift),t1=texture2D(uLive,vec2(w.x*.8-w.y*.6,w.x*.6+w.y*.8)*.049+vec2(-uTime*.0128,uTime*.0096)*(.35+.65*uDrift)),t2=tl(vec2(w.x*.28+w.y*.96,w.y*.28-w.x*.96)*.158+vec2(uTime*.034,uTime*.021)),t3=vec4(.5);if(uFine>.5)t3=tl(vec2(w.x*.7+w.y*.71,w.y*.7-w.x*.71)*.47+vec2(-uTime*.07,uTime*.09));
        vec2 s0=t0.rg-.5,s1=t1.rg-.5,s2=t2.rg-.5,s3=t3.rg-.5;s1=vec2(s1.x*.8+s1.y*.6,s1.y*.8-s1.x*.6);s2=vec2(s2.x*.28-s2.y*.96,s2.x*.96+s2.y*.28);s3=vec2(s3.x*.7-s3.y*.71,s3.x*.71+s3.y*.7);float open=smoothstep(-.4,-4.5,d);
        vec2 r=(s0*.46*open+s1*.52+s2*.40+s3*.22*smoothstep(40.,8.,away))*(.72+.55*uBig);
        // Rain draws rings: in every cell one drop, at its own time.
        if(uRain>.02&&away<46.){vec2 sum=vec2(0.);for(int k=0;k<2;k++){highp vec2 q=w*(k==0?.9:1.6)+float(k)*17.3;highp vec2 id=floor(q);float h0=h1(id),ph=uTime*.95+h0*9.;float h2=h1(id+mod(floor(ph),50.)*3.);float t=fract(ph);vec2 v0=fract(q)-.5-(vec2(h2,fract(h2*57.))-.5)*.5;float d0=length(v0),w0=d0-t*.46;sum+=step(h1(id+7.),uRain*1.1)*v0/max(d0,.02)*sin(w0*54.)*exp(-w0*w0*380.)*(1.-t);}r+=sum*.30*smoothstep(46.,10.,away);}
        // What the boats do to it (slimo-boat.js): how the water leans, where it foams, and no water inside a hull.
        vec4 wake=vec4(0.);if(uWakeAt.w>.5){vec2 q=(vP.xz-uWakeAt.xy)/uWakeAt.z+.5,b=smoothstep(vec2(0.),vec2(.06),q)*smoothstep(vec2(1.),vec2(.94),q);wake=texture2D(uWake,q);if(wake.a>.5&&b.x*b.y>0.&&(uRich<.5||zAt(gl_FragCoord.xy*uLens.zw)-dot(at-cameraPosition,-vec3(viewMatrix[0].z,viewMatrix[1].z,viewMatrix[2].z))<3.4))discard;wake.yz=(wake.yz-.502)/.42;wake.xyz*=b.x*b.y;}
        vec3 n=normalize(vec3(-lean.x*1.35-r.x-wake.y*1.25,1.,-lean.y*1.35-r.y-wake.z*1.25)),sun=normalize(uSun);float up=max(.0,dot(n,v)),mirror=.02+.98*pow(1.-up,5.);mirror=min(mirror,.72);
        float sink=max(0.,-d+vP.y*.6),tall=t0.b*.45+t1.b*.35+t2.b*.20;vec3 shoal=mix(vec3(.46,.90,.83),vec3(.14,.76,.73),smoothstep(.1,1.3,sink)),mid=vec3(.035,.47,.61),deepc=mix(vec3(.012,.185,.335),vec3(.024,.300,.445),smoothstep(.25,.75,t0.b)),body=mix(mix(shoal,mid,smoothstep(.7,3.4,sink)),deepc,smoothstep(2.6,6.7,sink));
        // Cold water: steel and bottle green instead of turquoise.
        body=mix(body,mix(vec3(.115,.200,.215),vec3(.020,.066,.100),smoothstep(.2,4.2,sink))*(.85+.3*t0.b),uCold*.92);
        // Reefs and weed lie as dark patches on the shelf, and the sun draws a bright net on the sand.
        float shelf=smoothstep(6.2,3.,sink)*(1.-uCold*.8);if(shelf>0.){float reef=smoothstep(.57,.68,vn(w*.052+9.)+(t1.b-.5)*.34)*smoothstep(.8,1.6,sink)*smoothstep(5.6,3.2,sink);body=mix(body,vec3(.045,.27,.30)*(.7+.7*t2.b),reef*.62);float c1=tl(w*.085+r*.05+vec2(uTime*.011,uTime*.007)).a,c2=tl(w*.111-vec2(uTime*.009,-uTime*.012)+.4).a;body+=vec3(.55,.66,.54)*pow(min(c1,c2),3.)*1.5*smoothstep(3.6,.5,sink)*smoothstep(.05,.35,sink)*smoothstep(90.,14.,away)*(1.-uNight*.8)*(1.-uStorm*.7);}
        // Light shines through the crests; the side of a wave that looks at you is darker, its back carries the light.
        float back=.35+.65*max(0.,-dot(normalize(sun.xz+1e-4),v.xz)),lift=smoothstep(.30,1.05,crest*.62+tall*.62);body+=mix(vec3(.015,.215,.185),vec3(.02,.075,.085),uCold)*lift*back*(.55+.8*uBig)*open;body*=.70+.46*clamp(dot(n,sun),0.,1.)+.10*(tall-.4);
        body*=mix(1.,.64,uBig*(1.-uNight))*mix(vec3(1.),vec3(.23,.31,.52),uNight);vec3 R=reflect(-v,n);float hi=clamp(R.y*1.25,0.,1.);vec3 sky=mix(uFog,uTop,sqrt(hi));
        // The clouds lie on the water in the colours they have at this hour: white at noon, burning in the evening, blue under the moon. Strongest towards the sun.
        float toSun=pow(.5+.5*dot(normalize(R.xz+1e-4),normalize(uSun.xz+1e-4)),2.);{vec2 cp=(vP.xz+R.xz/max(R.y,.10)*210.)*.0034+uTime*.004;float bank=smoothstep(.40,.68,vn(cp)*.65+vn(cp*2.3+7.)*.35)*smoothstep(.02,.20,hi)*(1.-uBig)*(1.-uStorm);vec3 cl=mix(uShade,uLit,.35+.65*toSun);sky=mix(sky,cl,bank*mix(.34,.86,max(uWarm,uNight*.6)));sky=mix(sky,uLit*mix(.80,1.12,toSun),uWarm*(.22+.50*toSun)*(1.-uBig*.8)*smoothstep(1.,.05,hi));}
        body*=mix(vec3(1.),uLit*vec3(1.05,.92,.98),uWarm*.42*(1.-uBig*.7)); // The very sky that stands over it, with its clouds, its evening and its night.
        // What stands in or near the water is mirrored in it: follow the look upwards over the picture until it meets something.
        float met=0.;vec3 seen=vec3(0.);if(uRich>.5&&away<150.){vec3 nr=normalize(vec3(-lean.x*.9-r.x*.17-wake.y*.4,1.,-lean.y*.9-r.y*.17-wake.z*.4)),vp=(viewMatrix*vec4(at,1.)).xyz,vr=normalize((viewMatrix*vec4(reflect(-v,nr),0.)).xyz);float t=.35+away*.012,last=0.;vec2 u;
          for(int i=0;i<18;i++){vec3 q=vp+vr*t;if(q.z>-.3)break;vec4 e=projectionMatrix*vec4(q,1.);u=e.xy/e.w*.5+.5;if(u.x<0.||u.x>1.||u.y<0.||u.y>1.)break;float z=zAt(u),gap=-q.z-z;if(gap>.02&&gap<.8+(t-last)*1.6){float a=last,b=t;for(int k=0;k<4;k++){float m=(a+b)*.5;vec3 q1=vp+vr*m;vec4 e1=projectionMatrix*vec4(q1,1.);vec2 u1=e1.xy/e1.w*.5+.5;if(-q1.z>zAt(u1)){b=m;u=u1;}else a=m;}met=smoothstep(0.,.07,u.x)*smoothstep(1.,.93,u.x)*smoothstep(1.,.88,u.y)*smoothstep(0.,.05,u.y)*smoothstep(70.,30.,t);seen=texture2D(uSeen,u).rgb;break;}last=t;t*=1.27;}
          met*=smoothstep(150.,100.,away)*(1.-uBig*.55);}
        vec3 c=mix(body,sky,mirror);c=mix(c,mix(seen,body*1.1,.18),met*clamp(mirror*1.4+.30,0.,.85));
        if(uWakeAt.w>.5){float lit=dot(wake.yz,-normalize(uSun.xz+1e-4));c=mix(c,vec3(.20,.58,.66),wake.x*.38);c+=vec3(.10,.30,.32)*max(0.,lit)*.4-vec3(.02,.09,.11)*max(0.,-lit)*.5;}
        // Sparkles: only where a ripple throws the sun right at you. Small and hard near by, a broad path of light far away.
        float hs=max(0.,dot(n,normalize(v+sun))),far1=smoothstep(30.,260.,away),day=(1.-uNight*.7)*(1.-uStorm)*(1.-uBig);c+=uGlint*(smoothstep(.9945,.9985,hs)*(1.-far1)*.80+pow(hs,mix(260.,60.,far1))*mix(.17,.40,far1)+pow(hs,18.)*.045)*day;
        // Foam: a lace line at the shore that comes and goes, streaks behind it, and white caps far out.
        float net1=tl(w*.071+r*.05+vec2(uTime*.004,0.)).a,net2=tl(w*.19-vec2(0.,uTime*.010)).a,lace=net1*.58+net2*.42,froth0=lace,reach=.42+.34*sin(uTime*.85+vP.x*.07+vP.z*.09),edge=smoothstep(-.42-reach*.42,-.02,d);float froth=0.,foam=smoothstep(.50,.62,lace*.72+edge*.27)*smoothstep(-.95,-.22,d)*.94;if(uFine>.5&&away<300.){froth0=tl(vec2(w.x*.6-w.y*.8,w.x*.8+w.y*.6)*.27+r*.10+vec2(0.,uTime*.006)).a*.34+t2.b*.26+t1.b*.22;froth0+=(uFine>.5&&away<90.)?tl(w*.71+r*.16-vec2(uTime*.011,0.)).a*.26:net2*.26;}
        if(wake.x>.01){float k=wake.x;foam=max(foam,smoothstep(1.04-k*.92,1.20-k*.86,lace*.86+.16*t2.b)*min(.95,.34+k));froth=clamp(k*2.,0.,1.)*(1.-smoothstep(.30,.66,lace));}
        float roll=fract(-d*.62-uTime*.16+lace*.10);foam=max(foam,smoothstep(.90,.985,roll)*smoothstep(-2.1,-.7,d)*smoothstep(.40,.62,lace)*.85);
        float cap=smoothstep(.77,1.02,crest*.42+t0.b*.52+t1.b*.30);foam=max(foam,cap*smoothstep(.40,.62,froth0+cap*.14)*.88*open*smoothstep(260.,60.,away)*(1.-uBig));
        // Where the water is pushed together it breaks, and what is broken stays white for a while.
        if(uDrift<.5)foam=max(foam,smoothstep(.34,.98,t0.a+(.62-min(tight,.62))*.9)*smoothstep(.42,.66,froth0+t0.a*.20)*.86*open*smoothstep(300.,60.,away)*(1.-uBig*.85));
        foam=max(foam,smoothstep(.52,.78,froth0*.80+torn0*.42)*torn0*.92);froth=max(froth,torn0*(1.-smoothstep(.36,.66,froth0)));
        // In a storm the crests break and the wind draws long white lines over the water.
        if(uBig>.01){float far01=smoothstep(380.,70.,away),along=dot(w,vec2(.62,.78)),over=dot(w,vec2(.78,-.62)),bend=(t0.b-.5)*9.+(t1.b-.5)*3.;
          // Broken water where the crests are steep: dense at the top, torn into ever smaller pieces down the back.
          float brk=smoothstep(.56,1.06,crest+(t1.b-.5)*.70+(t0.b-.5)*.45+(1.-tight)*.35),f1=smoothstep(.62-brk*.34,.86-brk*.30,froth0)*brk*.92;
          // Thin veils of foam that the wind draws out. They wind and break off; none is straight, none is like the next.
          float veil=vn(vec2(along*.055-uTime*.10,(over+bend)*.30))*.6+vn(vec2(along*.14+7.,(over+bend*1.4)*.85))*.4,f2=smoothstep(.60,.86,veil+(froth0-.5)*.55)*smoothstep(.38,.62,froth0)*.42*smoothstep(260.,60.,away);
          foam=max(foam,max(f1,f2)*uBig*far01);froth=max(froth,max(brk*(1.-smoothstep(.40,.72,froth0))*uBig,f2*uBig));}
        c=mix(c,mix(vec3(.93,.97,.97),mix(vec3(.60,.84,.90),vec3(.56,.66,.71),uBig),froth*.75)*(1.-uNight*.62)*(1.-uBig*.27*(1.-uNight)),clamp(foam,0.,1.));c=mix(c,vec3(dot(c,vec3(.33)))*vec3(.86,1.01,1.07),uBig*.70);c+=uFlash*vec3(.16,.20,.26)*(.4+mirror);
        float alpha=mix(.40,.985,smoothstep(.0,3.2,sink));alpha=max(alpha,mirror*.9);alpha=max(alpha,foam*.96);alpha*=1.-uClear*.72;alpha*=smoothstep(1.3,.7,d);/* The beach itself cuts the water off, exactly where they meet. */
        /* The same air as for the land. In clear weather a breath of blue stays at the very end, so the sea has a horizon; in a storm nothing stays. */float left=max(airT(away,uThick),.17*(1.-uBig)*(1.-uStorm)*smoothstep(1.,.2,uCloud)),mist=1.-left;float eve=uWarm*(1.-uBig*.7)*(1.-uStorm)*(1.-smoothstep(1100.,2600.,away));vec3 air1=mix(uFog,uLit*mix(.55,.95,.5+.5*dot(normalize(-v.xz+1e-4),normalize(uSun.xz+1e-4))),eve*.34);c=airMix(c,air1,left);alpha=mix(alpha,1.,mist);
        // The floor, seen through moving water: it bends with every ripple, and red goes first the deeper the look goes.
        if(uRich>.5&&away<160.){vec2 px=gl_FragCoord.xy*uLens.zw;float own=dot(at-cameraPosition,-vec3(viewMatrix[0].z,viewMatrix[1].z,viewMatrix[2].z)),z0=zAt(px),k=min(1.,(z0-own)*.30)*smoothstep(1.,.6,d);vec2 bend=(viewMatrix*vec4(n.x,0.,n.z,0.)).xy*k*min(.085,1.1/(own+4.)),u=clamp(px+bend,vec2(.002),vec2(.998));float z1=zAt(u);if(z1<own){u=px;z1=z0;}float thick=max(0.,z1-own);vec3 floor1=texture2D(uSeen,u).rgb*mix(vec3(1.),exp(-thick*vec3(.16,.035,.028)),smoothstep(1.2,.4,d));
          float veil=1.-exp(-thick*.42),a1=max(min(alpha,mix(.16,1.,veil)),max(foam*.96,mist));a1=mix(a1,alpha,smoothstep(110.,160.,away));a1*=smoothstep(1.3,.7,d);gl_FragColor=vec4(mix(floor1,c,a1),1.);return;}
        if(alpha<.01)discard;gl_FragColor=vec4(c,alpha);}`
    };
  }
  return { tile, texture, live, shaders };
})();
