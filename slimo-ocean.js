'use strict';
// How the open sea looks: a tile of small waves and a tile of foam, made once, and the shader of the water. The tile is a real
// picture with smaller copies of itself, so the water is sharp near the ship and calm far away, and it costs less than sums for
// every point. slimo-sea.js puts it on its sheet; the heights are the same sums as in slimo-isles.js. Loads before slimo-sea.js.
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
  const waves = (list, p) => list.map(([a, b, k, m, v]) => `{highp float q=(${p}.x*${a.toFixed(3)}+${p}.y*${b.toFixed(3)})*${(k * Math.PI).toFixed(5)}+uTime*${v.toFixed(4)};h+=${m.toFixed(3)}*sin(q);g+=vec2(${a.toFixed(3)},${b.toFixed(3)})*${(m * k * Math.PI).toFixed(5)}*cos(q);}`).join('');
  // WIDE: how large the picture of the depths is. The rest are numbers and lists from slimo-isles.js.
  function shaders({ WIDE, SEA, WAVES, GALE, ROUGH, NOISE }) {
    const top = WAVES.reduce((s, w) => s + w[3], 0), storm = GALE.reduce((s, w) => s + w[3], 0), swell = p => `float h=0.;vec2 g=vec2(0.);${waves(WAVES, p)}crest=h/${top.toFixed(3)};h*=1.+${ROUGH.toFixed(2)}*uBig;g*=1.+${ROUGH.toFixed(2)}*uBig;if(uBig>.001){float h0=h;vec2 g0=g;h=0.;g=vec2(0.);${waves(GALE, p)}crest=mix(crest,(h+h0*.6)/${(storm * .86).toFixed(3)},uBig);h=h0+h*uBig;g=g0+g*uBig;}`;
    return {
      vertexShader: `uniform highp float uTime,uFrom;uniform float uBig;uniform sampler2D uDeep;varying highp vec3 vP;varying vec2 vG;varying float vD,vC,vCalm;void main(){highp vec2 p=position.xz+cameraPosition.xz;float away=length(position.xz);float d=texture2D(uDeep,p/${WIDE.toFixed(1)}+.5).r*12.-8.;float crest=0.;${swell('p')}
        float calm=(.10+.90*smoothstep(-.6,-5.5,d))*smoothstep(620.,190.,away);h*=calm;vG=g*calm;vC=crest;vD=d;vCalm=calm;vP=vec3(p.x,h,p.y);gl_Position=projectionMatrix*viewMatrix*vec4(p.x,${SEA.toFixed(2)}+h-uFrom,p.y,1.);}`,
      fragmentShader: `precision highp float;uniform float uTime,uFrom,uNight,uThick,uStorm,uBig,uFlash,uUnder,uClear,uFine;uniform sampler2D uDeep,uWake,uTile;uniform vec4 uWakeAt;uniform vec3 uSun,uFog,uSky;varying highp vec3 vP;varying vec2 vG;varying float vD,vC,vCalm;${NOISE}
      vec4 tl(highp vec2 p){return texture2D(uTile,p);}
      void main(){float d=texture2D(uDeep,vP.xz/${WIDE.toFixed(1)}+.5).r*12.-8.;vec3 at=vec3(vP.x,${SEA.toFixed(2)}+vP.y-uFrom,vP.z),v=cameraPosition-at;float away=length(v);v/=away;
        // From below: a bright window straight up, a silver ceiling further out, then only blue.
        if(uUnder>.5){vec2 p=vP.xz*.30;float a1=vn(p+vec2(uTime*.34,uTime*.21)),b1=vn(p*1.35-vec2(uTime*.26,-uTime*.3)+5.),net=pow(max(0.,1.-abs(a1-b1)*1.9),7.),up=abs(v.y);vec3 c=mix(uFog*1.12,vec3(.58,.93,.98),smoothstep(.10,.80,up));c+=vec3(.9,1.,.96)*net*(.18+.5*up);c*=1.-uNight*.55;gl_FragColor=vec4(mix(uFog,c,exp(-uThick*uThick*away*away)),1.);return;}
        // The big waves again, for every point of the screen: a sheet of triangles alone would show its edges.
        float crest=vC;vec2 lean=vG;if(uFine>.5&&away<420.){${swell('vP.xz')}lean=g*vCalm;}
        // Four layers of the same tile, from ripples you could step over to the chop of the open sea.
        highp vec2 w=vP.xz;vec4 t0=tl(w*.0137+vec2(uTime*.0052,uTime*.0031)),t1=tl(vec2(w.x*.8-w.y*.6,w.x*.6+w.y*.8)*.049+vec2(-uTime*.0128,uTime*.0096)),t2=tl(vec2(w.x*.28+w.y*.96,w.y*.28-w.x*.96)*.158+vec2(uTime*.034,uTime*.021)),t3=vec4(.5);if(uFine>.5)t3=tl(vec2(w.x*.7+w.y*.71,w.y*.7-w.x*.71)*.47+vec2(-uTime*.07,uTime*.09));
        vec2 s0=t0.rg-.5,s1=t1.rg-.5,s2=t2.rg-.5,s3=t3.rg-.5;s1=vec2(s1.x*.8+s1.y*.6,s1.y*.8-s1.x*.6);s2=vec2(s2.x*.28-s2.y*.96,s2.x*.96+s2.y*.28);s3=vec2(s3.x*.7-s3.y*.71,s3.x*.71+s3.y*.7);float open=smoothstep(-.4,-4.5,d);
        vec2 r=(s0*.46*open+s1*.52+s2*.40+s3*.22*smoothstep(40.,8.,away))*(.72+.55*uBig);
        // What the boats do to it (slimo-boat.js): how the water leans, where it foams, and no water inside a hull.
        vec4 wake=vec4(0.);if(uWakeAt.w>.5){vec2 q=(vP.xz-uWakeAt.xy)/uWakeAt.z+.5,b=smoothstep(vec2(0.),vec2(.06),q)*smoothstep(vec2(1.),vec2(.94),q);wake=texture2D(uWake,q);if(wake.a>.5&&b.x*b.y>0.)discard;wake.yz=(wake.yz-.502)/.42;wake.xyz*=b.x*b.y;}
        vec3 n=normalize(vec3(-lean.x*1.35-r.x-wake.y*1.25,1.,-lean.y*1.35-r.y-wake.z*1.25)),sun=normalize(uSun);float up=max(.0,dot(n,v)),mirror=.02+.98*pow(1.-up,5.);mirror=min(mirror,.72);
        float sink=max(0.,-d+vP.y*.6),tall=t0.b*.45+t1.b*.35+t2.b*.20;vec3 shoal=mix(vec3(.46,.90,.83),vec3(.14,.76,.73),smoothstep(.1,1.3,sink)),mid=vec3(.035,.47,.61),deepc=mix(vec3(.012,.185,.335),vec3(.024,.300,.445),smoothstep(.25,.75,t0.b)),body=mix(mix(shoal,mid,smoothstep(.7,3.4,sink)),deepc,smoothstep(2.6,6.7,sink));
        // Reefs and weed lie as dark patches on the shelf, and the sun draws a bright net on the sand.
        float shelf=smoothstep(6.2,3.,sink);if(shelf>0.){float reef=smoothstep(.57,.68,vn(w*.052+9.)+(t1.b-.5)*.34)*smoothstep(.8,1.6,sink)*smoothstep(5.6,3.2,sink);body=mix(body,vec3(.045,.27,.30)*(.7+.7*t2.b),reef*.62);float c1=tl(w*.085+r*.05+vec2(uTime*.011,uTime*.007)).a,c2=tl(w*.111-vec2(uTime*.009,-uTime*.012)+.4).a;body+=vec3(.55,.66,.54)*pow(min(c1,c2),3.)*1.5*smoothstep(3.6,.5,sink)*smoothstep(.05,.35,sink)*smoothstep(90.,14.,away)*(1.-uNight*.8)*(1.-uStorm*.7);}
        // Light shines through the crests; the side of a wave that looks at you is darker, its back carries the light.
        float back=.35+.65*max(0.,-dot(normalize(sun.xz+1e-4),v.xz)),lift=smoothstep(.30,1.05,crest*.62+tall*.62);body+=vec3(.015,.215,.185)*lift*back*(.55+.8*uBig)*open;body*=.70+.46*clamp(dot(n,sun),0.,1.)+.10*(tall-.4);
        vec3 R=reflect(-v,n);float hi=clamp(R.y*1.5,0.,1.);vec3 sky=mix(mix(uSky,uFog,.35),vec3(.20,.50,.82),hi);vec3 c=mix(body,sky,mirror);
        if(uWakeAt.w>.5){float lit=dot(wake.yz,-normalize(uSun.xz+1e-4));c=mix(c,vec3(.24,.70,.76),wake.x*.55);c+=vec3(.10,.30,.32)*max(0.,lit)*.75-vec3(.02,.09,.11)*max(0.,-lit)*.9;}
        // Sparkles: only where a ripple throws the sun right at you. Small and hard near by, a broad path of light far away.
        float hs=max(0.,dot(n,normalize(v+sun))),far1=smoothstep(30.,260.,away),day=(1.-uNight*.7)*(1.-uStorm)*(1.-uBig);c+=vec3(1.,.94,.78)*(smoothstep(.9905,.9965,hs)*(1.-far1)*.95+pow(hs,mix(260.,60.,far1))*mix(.30,.42,far1)+pow(hs,18.)*.045)*day;
        // Foam: a lace line at the shore that comes and goes, streaks behind it, and white caps far out.
        float net1=tl(w*.071+r*.05+vec2(uTime*.004,0.)).a,net2=tl(w*.19-vec2(0.,uTime*.010)).a,lace=net1*.58+net2*.42,reach=.42+.34*sin(uTime*.85+vP.x*.07+vP.z*.09),edge=smoothstep(-.42-reach*.42,-.02,d);float froth=0.,foam=smoothstep(.50,.62,lace*.66+edge*.42)*smoothstep(-.95,-.22,d)*.94;
        if(wake.x>.01){float k=wake.x;foam=max(foam,smoothstep(1.04-k*.92,1.20-k*.86,lace*.86+.16*t2.b)*min(.95,.34+k));froth=clamp(k*2.,0.,1.)*(1.-smoothstep(.30,.66,lace));}
        float roll=fract(-d*.62-uTime*.16+lace*.10);foam=max(foam,smoothstep(.90,.985,roll)*smoothstep(-2.1,-.7,d)*smoothstep(.40,.62,lace)*.85);
        float cap=smoothstep(.70,.96,crest*.42+t0.b*.52+t1.b*.30);foam=max(foam,cap*smoothstep(.44,.60,lace+cap*.16)*.92*open*smoothstep(260.,60.,away)*(1.-uBig));
        // In a storm the crests break and the wind draws long white lines over the water.
        if(uBig>.01){vec2 wind=vec2(dot(w,vec2(.78,-.62))*.012,dot(w,vec2(.62,.78))*.085);float streak=tl(wind+vec2(0.,-uTime*.03)).a,far01=smoothstep(380.,70.,away),brk=smoothstep(.52,.98,crest+(t1.b-.5)*.62+(t0.b-.5)*.4),torn=tl(vec2(dot(w,vec2(.62,.78))*.052,dot(w,vec2(.78,-.62))*.118)+vec2(-uTime*.012,0.)).a;foam=max(foam,(brk*smoothstep(.40,.66,torn*.50+net2*.38+t2.b*.30)*.94+smoothstep(.74,.95,streak)*smoothstep(.25,.6,lace)*.36)*uBig*far01);froth=max(froth,brk*(1.-smoothstep(.40,.72,lace))*uBig);}
        c=mix(c,mix(vec3(.95,.99,.99),vec3(.60,.84,.90),froth*.75)*(1.-uNight*.35),clamp(foam,0.,1.));c=mix(c,vec3(dot(c,vec3(.33)))*vec3(.74,1.05,1.14),uBig*.46);c*=mix(1.,.66,uBig*(1.-uNight));c+=uFlash*vec3(.16,.20,.26)*(.4+mirror);c*=mix(vec3(1.),vec3(.23,.31,.52),uNight);
        float alpha=mix(.40,.985,smoothstep(.0,3.2,sink));alpha=max(alpha,mirror*.9);alpha=max(alpha,foam*.96);alpha*=1.-uClear*.72;alpha*=smoothstep(1.3,.7,d);/* The beach itself cuts the water off, exactly where they meet. */
        float mist=1.-exp(-uThick*uThick*away*away);c=mix(c,uFog,mist);alpha=mix(alpha,1.,mist);if(alpha<.01)discard;gl_FragColor=vec4(c,alpha);}`
    };
  }
  return { tile, texture, shaders };
})();
