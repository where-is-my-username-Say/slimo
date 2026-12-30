'use strict';
// Weather: clear sky, clouds, rain, and a world that dries again. Everybody sees the same weather, because it comes from the clock.
// It draws the rain and its splashes. The puddles and wet stones are drawn by slimo-ground.js and slimo-meadow-map.js with the
// shared values below. Loads after slimo-world.js and needs nothing else until start().
globalThis.SlimoWeather = (() => {
  const CYCLE = 900, GATHER = 45, POUR = 195, EASE = 30, DRY = 170; // Seconds: clouds come, rain, rain ends, puddles are gone.
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
  const dice = n => { let s = Math.imul(n ^ 0x9e37, 0x45d9f3b) >>> 0; s = Math.imul(s ^ s >>> 15, 0x2c1b3c6d) >>> 0; return (s ^ s >>> 13) % 1000 / 1000; };
  // The weather at a moment. cloud, rain and wet go from 0 to 1. Every cycle starts and ends dry, so nothing ever jumps.
  function at(ms) {
    const s = ms / 1000, n = Math.floor(s / CYCLE), t = s - n * CYCLE, strong = .62 + dice(n) * .38, stop = GATHER + POUR + EASE;
    const cloud = ease(0, GATHER, t) * (1 - ease(stop - 10, stop + 60, t)), rain = ease(GATHER - 6, GATHER + 18, t) * (1 - ease(stop - EASE, stop, t)) * strong, wet = ease(GATHER, GATHER + 70, t) * (1 - ease(stop, stop + DRY, t));
    return { cloud, rain, wet, name: rain > .04 ? 'rain' : wet > .02 && t > stop ? 'clearing' : cloud > .3 ? 'overcast' : 'clear' };
  }
  const FIXED = { clear: { cloud: 0, rain: 0, wet: 0, name: 'clear' }, rain: { cloud: 1, rain: .9, wet: 1, name: 'rain' } };
  const now = { cloud: 0, rain: 0, wet: 0, name: 'clear', fall: 0, sky: 0 }; // sky: how hard it rains by itself, without a storm at sea.
  let first = true;
  // weather setting: 0 changes by itself, 1 always clear, 2 always rain. A change of setting moves there in a few seconds.
  function step(ms, dt, setting = 0, frozen = 0) {
    let want = setting === 1 ? FIXED.clear : setting === 2 ? FIXED.rain : at(ms), S = globalThis.SlimoSea, wild = S && S.state.sea ? Math.max(S.big.value, S.state.gloom || 0) : 0; now.sky = want.rain; if (wild > .02) want = { cloud: Math.max(want.cloud, Math.min(1, wild * 3)), rain: Math.max(want.rain, wild), wet: want.wet, name: wild > .4 ? 'rain' : want.name }; for (const k of ['cloud', 'rain', 'wet']) { const d = want[k] - now[k], most = dt * (k === 'wet' ? .12 : wild > .02 ? .55 : .3); now[k] = first || Math.abs(d) <= most ? want[k] : now[k] + Math.sign(d) * most; }
    first = false; now.name = want.name; now.fall = now.rain * (1 - frozen); shared.gfxWet.value[0] = now.wet; shared.gfxWet.value[1] = now.fall; return now;
  }
  // Snow land: there it stays dry, the flakes of slimo-nature.js fall instead.
  const frozenAt = (x, z) => { if (x < -9000) return 1; /* the Farlands: slimo-farzone-view.js */ const W = globalThis.SlimoWorld, q = W.zones.find(z => z.id === 'lake'); return W.landAt(x, z).id === 'lake' && !W.inTown(x, z) ? ease(q.r + 22, q.r - 6, Math.hypot(x - q.x, z - q.z)) : 0; };

  // ------------------------------------------------------------ shared values for the ground, the roofs and the stones
  // gfxWet: how wet, how hard it rains, how to reflect (0 sky colours, 1 last picture, 2 mirror), seconds
  const shared = { gfxWet: { value: [0, 0, 0, 0] }, gfxSkyLow: { value: [.72, .80, .84] }, gfxSkyHigh: { value: [.40, .58, .74] }, gfxEyeAt: { value: null }, gfxSeen: { value: null }, gfxSeenBy: { value: null }, gfxMirror: { value: null }, gfxMirrorMatrix: { value: null }, gfxSunAt: { value: null } };
  const HEAD = `uniform vec4 gfxWet;uniform vec3 gfxSkyLow,gfxSkyHigh,gfxEyeAt,gfxSunAt;uniform sampler2D gfxSeen,gfxMirror;uniform mat4 gfxSeenBy,gfxMirrorMatrix;float gfxPool=0.,gfxDamp=0.,gfxRim=0.;varying float vFlat,vHigh;
    float gfxH(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
    float gfxN2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(gfxH(i),gfxH(i+vec2(1.,0.)),f.x),mix(gfxH(i+vec2(0.,1.)),gfxH(i+1.),f.x),f.y);}
    // Rings of falling drops: in every cell one drop, each at its own time and place.
    vec2 gfxRings(vec2 p){vec2 sum=vec2(0.);for(int k=0;k<2;k++){vec2 q=p*(k==0?1.35:2.1)+float(k)*17.3,id=floor(q);float h=gfxH(id+floor(gfxWet.w*.9+gfxH(id)*9.)),t=fract(gfxWet.w*.9+gfxH(id)*9.);vec2 v=fract(q)-.5-(vec2(h,fract(h*57.))-.5)*.5;float d=length(v),w=d-t*.5;sum+=v/max(d,.02)*sin(w*62.)*exp(-w*w*420.)*(1.-t)*smoothstep(.5,.36,d);}return sum;}`;
  // flat01: 1 where water can stand. low01: how deep the spot lies between its stones.
  // Water only stands where the ground is level: vFlat. vHigh: height above you. The mirror is right for puddles at your own height, others show the sky.
  const POOL = `if(gfxWet.x>.004){float gn2=gfxN2(vAt*.23)*.70+gfxN2(vAt*.61+9.)*.30+(.5-low01)*.07,gth=mix(.90,.535,gfxWet.x)+(1.-vFlat)*.6;gfxPool=smoothstep(gth,gth+.025,gn2)*flat01;gfxRim=gfxPool*smoothstep(gth+.05,gth+.018,gn2);gfxDamp=gfxWet.x*flat01*vFlat*smoothstep(.95,.25,low01);diffuseColor.rgb*=1.-.35*smoothstep(gth-.07,gth,gn2)*(1.-gfxPool)*flat01*gfxWet.x;diffuseColor.rgb*=1.-gfxWet.x*mix(.10,.36,flat01);}`;
  const REFLECT = `
    if(gfxPool+gfxDamp>.01){vec3 gP=vec3(vAt.x,vHigh,vAt.y),gV=normalize(gP-gfxEyeAt);float gFar=length(gP-gfxEyeAt);vec2 gr=gfxWet.y>.01?gfxRings(vAt)*min(1.,gfxWet.y*1.6)*smoothstep(26.,9.,gFar):vec2(0.);gr+=(vec2(gfxN2(vAt*2.6+gfxWet.w*.7),gfxN2(vAt*2.6+40.-gfxWet.w*.6))-.5)*(.03+.08*gfxWet.y);
      vec3 gN=normalize(vec3(gr.x*.75,1.,gr.y*.75)),gR=reflect(gV,gN);gR.y=abs(gR.y);float gF=.34+.66*pow(1.-clamp(-gV.y,0.,1.),2.2);
      vec3 gSky=mix(gfxSkyLow,gfxSkyHigh,smoothstep(0.,.62,gR.y)),gC=gSky;
      if(gfxWet.z<.5){gF=.58+.42*gF;gC=mix(gC*1.18,gC*.80,smoothstep(.35,.65,gfxN2(vAt*.5+gfxEyeAt.xz*.06+gr)));}
      // The mirrored world, drawn out a little downwards the way wet ground does it.
      if(gfxWet.z>1.5){vec4 q=gfxMirrorMatrix*vec4(gP,1.);vec2 u=q.xy/q.w+gr*.075;float s1=.004+.010*gfxWet.y;vec3 m=texture2D(gfxMirror,u).rgb*.46+(texture2D(gfxMirror,u+vec2(0.,s1)).rgb+texture2D(gfxMirror,u-vec2(0.,s1)).rgb)*.27;gC=mix(gC,m,smoothstep(.5,.12,abs(vHigh)));}
      else if(gfxWet.z>.5){vec3 gR1=reflect(gV,normalize(vec3(gr.x*.12,1.,gr.y*.12)));gR1.y=abs(gR1.y);vec4 q=gfxSeenBy*vec4(gP+gR1*9.,1.);vec2 u=q.xy/q.w*.5+.5;float in01=q.w>0.?smoothstep(0.,.08,u.x)*smoothstep(1.,.92,u.x)*smoothstep(0.,.1,u.y)*smoothstep(1.,.90,u.y):0.;vec3 m=vec3(0.);for(int i=-3;i<=3;i++){float k=float(i);m+=texture2D(gfxSeen,clamp(u+vec2(mod(k,2.)*.004,k*.011),0.,1.)).rgb;}gC=mix(gC,m/7.,in01*.62);/* Soft: it is the last picture of the screen, and a sharp one would mirror its own mirror. */}
      float gSpark=pow(max(0.,dot(gR,gfxSunAt)),160.)*(1.-gfxWet.y*.7);
      vec3 gDeep=gl_FragColor.rgb*vec3(.50,.58,.62)+gSky*.05;gC=max(gC,gSky*.24);
      vec3 gWater=mix(gDeep,gC,gF*.94)+vec3(1.,.95,.82)*gSpark+max(0.,gr.x+gr.y)*.30*gSky+gfxRim*.16*gSky; // A light line where the water ends.
      gl_FragColor.rgb+=gSky*gfxDamp*(1.-gfxPool)*(.05+.42*pow(1.-clamp(-gV.y,0.,1.),3.)); // Wet ground shines between the puddles too.
      gl_FragColor.rgb=mix(gl_FragColor.rgb,gWater,gfxPool);}`;
  // Adds puddles to a ground shader that has vAt (metres). pool is code that sets flat01 and low01 before the colour is lit.
  function puddles(shader, flat) {
    Object.assign(shader.uniforms, shared);
    shader.fragmentShader = HEAD + '\n' + shader.fragmentShader.replace('/*pool*/', `{float flat01=${flat},low01=h;${POOL}}`).replace('#include <encodings_fragment>', '#include <encodings_fragment>\n' + REFLECT);
  }
  // Darker, smoother stone and roofs while they are wet.
  function wetStone(shader) {
    shader.uniforms.gfxWet = shared.gfxWet; shader.fragmentShader = 'uniform vec4 gfxWet;\n' + shader.fragmentShader.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.26,gfxWet.x*.85);diffuseColor.rgb*=1.-gfxWet.x*.30;');
  }

  // ------------------------------------------------------------ rain you can see
  let V = null;
  function start({ T, scene, root, sky, sunAt, wind, coarse = false }) {
    if (V) return V; const roll = (() => { let s = 7351; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; })(), time = { value: 0 }, eye = { value: new T.Vector3() }, fall = { value: 0 }, light = { value: 1 }, MOST = coarse ? 2600 : 7000, RINGS = coarse ? 90 : 190;
    shared.gfxEyeAt.value = eye.value; shared.gfxSeenBy.value = new T.Matrix4(); shared.gfxMirrorMatrix.value = new T.Matrix4(); shared.gfxSunAt.value = sunAt.clone().normalize(); const blank = new T.DataTexture(new Uint8Array([120, 140, 150, 255]), 1, 1, T.RGBAFormat); blank.needsUpdate = true; shared.gfxSeen.value = shared.gfxMirror.value = blank;
    // The alpha of the picture says where ink lines go, so rain must leave it alone.
    const blend = { transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.SrcAlphaFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor };
    function many(corners, index, n) { const g = new T.InstancedBufferGeometry(), seed = new Float32Array(n * 3); for (let i = 0; i < seed.length; i++) seed[i] = roll(); g.setAttribute('position', new T.Float32BufferAttribute(corners, 3)); g.setAttribute('seed', new T.InstancedBufferAttribute(seed, 3)); g.setIndex(index); g.instanceCount = n; return g; }
    // blow: which way and how fast the air carries the drops. shift: how far it has carried them so far, so a gust never makes them jump.
    const blow = { value: new T.Vector2() }, shift = { value: new T.Vector2() }, px = { value: .002 }, gray = { value: new T.Color(.7, .75, .78) }, thick = { value: .005 };
    const uniforms = { uTime: time, uEye: eye, uFall: fall, uLight: light, uWind: wind, uBlow: blow, uShift: shift, uPx: px, uGray: gray, uThick: thick };
    // One drop is a thin quad between where it was and where it is while the eye looks, turned to the eye. It is never thinner than a point
    // of the screen: what is thinner than that gets fainter instead, so it neither flickers nor glows. Three kinds: a few soft ones close
    // by, thousands of fine ones, and further out only curtains of mist.
    const drops = (n, box, near, wide, clear, long, soft) => { const g = many([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], [0, 1, 2, 0, 2, 3], n), more = new Float32Array(n * 2); for (let i = 0; i < more.length; i++) more[i] = roll(); g.setAttribute('more', new T.InstancedBufferAttribute(more, 2)); return new T.Mesh(g, new T.ShaderMaterial({ ...blend, uniforms, vertexShader: `attribute vec3 seed;attribute vec2 more;uniform float uTime,uFall,uPx,uThick;uniform vec3 uEye;uniform vec2 uBlow,uShift;varying vec2 vQ;varying float vA;
      void main(){vec3 box=vec3(${box.map(v => v.toFixed(1)).join()}),o=vec3(uEye.x,uEye.y+box.y*.12,uEye.z);float drop=12.+8.*more.x;vec3 v=vec3(uBlow.x,-drop,uBlow.y);v.xz*=.8+.4*more.y;
        vec3 p=seed*box+vec3(uShift.x*(.8+.4*more.y),-drop*uTime,uShift.y*(.8+.4*more.y));p=o+mod(p-o+box*.5,box)-box*.5;vec3 to=p-uEye;float far=length(to);vec3 d=normalize(v);float len=(${long[0].toFixed(2)}+${long[1].toFixed(2)}*more.y)*(drop/16.);
        vec3 side=normalize(cross(d,to+1e-4));float want=(${wide[0].toFixed(2)}+${wide[1].toFixed(2)}*seed.x)*.5,has=max(want,${soft ? '2.6' : '.75'});p-=d*position.y*len;p+=side*position.x*has*uPx*far;vQ=vec2(position.x,position.y);
        float edge=.5*min(box.x,box.z);vA=(${clear[0].toFixed(3)}+${clear[1].toFixed(3)}*seed.y*seed.y)*min(1.,want/has*${soft ? '1.9' : '1.6'})*smoothstep(${near.toFixed(1)},${(near * 1.9).toFixed(1)},far)*smoothstep(edge,edge*.55,far)*exp(-uThick*max(0.,far-6.))*smoothstep(0.,.2,uFall)*smoothstep(-.1,.8,p.y);
        gl_Position=more.x*.999>uFall*1.12?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(p,1.);}`,
      fragmentShader: 'varying vec2 vQ;varying float vA;uniform vec3 uGray;void main(){float e=1.-vQ.x*vQ.x,a=vA*e*e*smoothstep(0.,.30,vQ.y)*smoothstep(1.,.42,vQ.y);if(a<.004)discard;gl_FragColor=vec4(uGray,a);}' })); };
    const streaks = drops(MOST, [46, 24, 46], 3.2, [.6, .8], [.12, .24], [.6, .9], false), close1 = drops(coarse ? 70 : 150, [12, 9, 12], 1.5, [1.6, 2.2], [.05, .07], [.6, .7], true);
    const rings = new T.Mesh(many([-1, 0, -1, 1, 0, -1, 1, 0, 1, -1, 0, 1], [0, 2, 1, 0, 3, 2], RINGS), new T.ShaderMaterial({ ...blend, uniforms, vertexShader: `attribute vec3 seed;uniform float uTime,uFall;uniform vec3 uEye;varying vec2 vQ;varying float vT;
      float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      void main(){float k=uTime*(1.8+seed.z)+seed.x*9.,n=floor(k);vT=fract(k);vQ=position.xz;vec2 at=vec2(h(vec2(n,seed.x*91.)),h(vec2(n+3.,seed.y*77.)))*20.;at=uEye.xz+mod(at-uEye.xz+10.,20.)-10.;gl_Position=seed.y>uFall*1.2?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(at.x+position.x*.2,.035,at.y+position.z*.2,1.);}`,
      fragmentShader: 'varying vec2 vQ;varying float vT;uniform float uLight;void main(){float d=length(vQ),r=.15+vT*.8,a=smoothstep(.16,.0,abs(d-r))*(1.-vT)*.55+smoothstep(.2,.0,d)*smoothstep(.3,.0,vT)*.8;if(a<.01)discard;gl_FragColor=vec4(vec3(.86,.93,1.)*uLight,a);}' }));
    // Every drop that lands throws up three small ones. Same places and times as the rings.
    const crown = many([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], [0, 1, 2, 0, 2, 3], RINGS * 3); { const from = rings.geometry.attributes.seed.array, s = crown.attributes.seed.array, turn = new Float32Array(RINGS * 3); for (let i = 0; i < RINGS * 3; i++) { const k = Math.floor(i / 3) * 3; s[i * 3] = from[k]; s[i * 3 + 1] = from[k + 1]; s[i * 3 + 2] = from[k + 2]; turn[i] = i % 3 * 2.09 + roll() * 1.2; } crown.setAttribute('turn', new T.InstancedBufferAttribute(turn, 1)); }
    const splash = new T.Mesh(crown, new T.ShaderMaterial({ ...blend, uniforms, vertexShader: `attribute vec3 seed;attribute float turn;uniform float uTime,uFall;uniform vec3 uEye;varying vec2 vQ;varying float vT;
      float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      void main(){float k=uTime*(1.8+seed.z)+seed.x*9.,n=floor(k);vT=fract(k)*2.2;vQ=position.xy;vec2 at=vec2(h(vec2(n,seed.x*91.)),h(vec2(n+3.,seed.y*77.)))*20.;at=uEye.xz+mod(at-uEye.xz+10.,20.)-10.;float a=turn+n,up=(1.1+seed.z*.8)*vT-1.9*vT*vT;vec3 p=vec3(at.x+cos(a)*vT*.20,.04+max(0.,up)*.42,at.y+sin(a)*vT*.20);vec4 v=viewMatrix*vec4(p,1.);v.xy+=position.xy*(.022+seed.z*.012)*(1.-vT*.4);gl_Position=seed.y>uFall*1.2||vT>1.||up<0.?vec4(2.,2.,2.,1.):projectionMatrix*v;}`,
      fragmentShader: 'varying vec2 vQ;varying float vT;uniform float uLight;void main(){float d=length(vQ);if(d>1.)discard;gl_FragColor=vec4(mix(vec3(.70,.84,.95),vec3(1.),smoothstep(.9,.1,length(vQ-vec2(-.25,.3))))*uLight,.85*(1.-vT*.5));}' }));
    // Far rain: thin veils that hang all around you, so the rain has depth and does not stop at the last drop.
    const curtains = [[34, 26, 0], [62, 40, 5.3], [105, 60, 11.7]].map(([r, h, s]) => { const m = new T.Mesh(new T.CylinderGeometry(1, 1, 1, 48, 1, true), new T.ShaderMaterial({ ...blend, side: T.BackSide, uniforms: { ...uniforms, uAt: { value: new T.Vector4(r, h, s, 1) } }, vertexShader: 'uniform vec3 uEye;uniform vec4 uAt;varying vec3 vQ;void main(){vQ=vec3(position.x,uv.y,position.z);gl_Position=projectionMatrix*viewMatrix*vec4(uEye.x+position.x*uAt.x,uEye.y+position.y*uAt.y+uAt.y*.20,uEye.z+position.z*uAt.x,1.);}', fragmentShader: `varying vec3 vQ;uniform float uTime,uFall;uniform vec3 uGray;uniform vec4 uAt;
      float h(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+1.),f.x),f.y);}
      void main(){vec2 d=normalize(vQ.xz);float lean=vQ.y*.35;vec2 q=d*3.+uAt.z;float a=n(q*1.7+vec2(uTime*.05+lean,uTime*.22-lean))*.6+n(q*4.3+vec2(lean,uTime*.55))*.4;a=smoothstep(.34,.82,a);gl_FragColor=vec4(uGray,a*.16*uFall*uFall*smoothstep(1.,.62,vQ.y)*smoothstep(0.,.30,vQ.y));}` })); return m; });
    curtains.forEach((m, i) => { m.renderOrder = 57.3 - i * .1; }); streaks.renderOrder = 57.5; close1.renderOrder = 57.6; rings.renderOrder = splash.renderOrder = 57; for (const m of [streaks, close1, rings, splash, ...curtains]) { m.frustumCulled = false; m.visible = false; scene.add(m); } // After the sea and the far islands, which would paint over it: it falls in front of them.
    // The same painted sky, with a lid of storm clouds in front and a little colour of the land at the horizon.
    const u = sky.uniforms; u.storm = { value: 0 }; u.land = { value: new T.Color(0x9fb7aa) }; u.landOn = { value: 0 }; u.gale = { value: 0 }; u.flash = { value: 0 }; u.air = { value: new T.Color(.72, .86, .86) };
    sky.fragmentShader = sky.fragmentShader.replace('uniform float night,warm;', 'uniform float night,warm,storm,landOn,gale,flash;uniform vec3 land,air;').replace(' color=mix(color,color*vec3(1.08,.74,.66)', ` if(storm>.001){vec2 q=vec2((atan(v.z,v.x)/6.2831853+.5)*22.,h*7.+2.);float a=fb(q),b=fb(q+vec2(-.3,.5));vec3 lid=mix(vec3(.60,.67,.72),vec3(.40,.47,.56),smoothstep(0.,.6,h));lid*=mix(mix(.86,1.12,smoothstep(.40,.46,a))*mix(.94,1.06,smoothstep(.50,.54,b)),1.,vol);lid=mix(lid,lid*vec3(.40,.45,.52)*mix(.72,1.15,smoothstep(.36,.62,a*.6+b*.4)),gale);lid+=flash*vec3(.34,.40,.52)*smoothstep(.62,.30,b)*(1.-h*.6);color=mix(color,lid,storm*.94);}
 color=mix(color,land,landOn*.5*(1.-smoothstep(0.,.22,h)));\n color=mix(color,color*vec3(1.08,.74,.66)`); sky.fragmentShader = sky.fragmentShader.replace('color=mix(color,dark,night);', 'dark=mix(dark,mix(vec3(.10,.13,.22),vec3(.05,.07,.13),smoothstep(0.,.6,h))*(.8+l*.5),storm*.92);color=mix(color,dark,night);'); sky.fragmentShader = sky.fragmentShader.replace('float lidded(){return 0.;}', 'float lidded(){return min(1.,storm*.92+gale);}').replace(' gl_FragColor=vec4(color,1.);if', ' color=pow(mix(pow(max(color,0.),vec3(2.2)),pow(air+flash*vec3(.10,.12,.16),vec3(2.2)),1.-smoothstep(-.01,mix(.085,.40,max(gale,storm*.35)),v.y)),vec3(1./2.2));gl_FragColor=vec4(color,1.);if'); sky.needsUpdate = true; // At the horizon the sky is the air that everything far away fades into.
    return V = { T, streaks, close1, rings, splash, curtains, blow, shift, px, gray, thick, gust: 0, wind, time, eye, fall, light, sky, blank, MOST, RINGS };
  }
  // Every frame in the open world. show is false in the arenas and in the inventory.
  function frame({ camera, dt = .016, ms = Date.now(), setting = 0, quality = 2, reduced = false, show = true, night = 0 }) {
    if (!V) return now; const e = camera.position; step(ms, dt, setting, frozenAt(e.x, e.z)); V.eye.value.copy(e); V.time.value = performance.now() / 1000 % 1800; shared.gfxWet.value[3] = V.time.value; V.light.value = 1 - night * .5; V.sky.uniforms.storm.value = now.cloud; { const S = globalThis.SlimoSea, u = V.sky.uniforms; u.gale.value = S ? Math.min(.96, S.big.value * 1.5) : 0; u.flash.value = S && show ? S.flash.value * (reduced ? .3 : 1) : 0; }
    const dim = (1 - now.cloud * .34) * (1 - night * .72), c = now.cloud, low = [.74, .85, .87], high = [.34, .60, .80], gray = [.66, .72, .76]; for (let i = 0; i < 3; i++) { shared.gfxSkyLow.value[i] = (low[i] * (1 - c) + gray[i] * c) * dim; shared.gfxSkyHigh.value[i] = (high[i] * (1 - c) + gray[i] * .8 * c) * dim; }
    const on = show && now.fall > .01 && e.y < 190 && /* above the clouds it does not rain */ !(globalThis.SlimoSea?.state.under > .3); V.fall.value = now.fall; const sea = !!globalThis.SlimoSea?.state.sea, full = quality > 0; V.streaks.visible = on; V.close1.visible = on && full && !reduced; V.rings.visible = V.splash.visible = on && full && !reduced && !sea; /* On the sea the water itself shows the rings. */ for (const [i, m] of V.curtains.entries()) m.visible = on && (full || !i); V.streaks.geometry.instanceCount = Math.round(V.MOST * [.35, .7, 1][quality] * (reduced ? .5 : 1));
    // The wind of the storm is the one that drives the waves. It comes in gusts, long ones with short ones in them.
    const wild = globalThis.SlimoSea?.big.value || 0, t = V.time.value, gust = .72 + .38 * Math.sin(t * .37) * Math.sin(t * .23 + 1.7) + .20 * Math.sin(t * 1.13 + 2 * Math.sin(t * .31)), W = V.wind.value, bx = W.x * 2.6 * (1 - wild) - .62 * 7.5 * wild * gust, bz = W.y * 2.6 * (1 - wild) - .78 * 7.5 * wild * gust, k = 1 - Math.exp(-dt * 1.4); V.blow.value.x += (bx - V.blow.value.x) * k; V.blow.value.y += (bz - V.blow.value.y) * k; V.shift.value.x += V.blow.value.x * dt; V.shift.value.y += V.blow.value.y * dt;
    const size = globalThis.SlimoPane?.h || (typeof innerHeight === 'number' ? innerHeight : 720); V.px.value = 2 * Math.tan((camera.fov || 55) * Math.PI / 360) / size; V.thick.value = .012 + wild * .010; { const a = globalThis.SlimoSunlight?.now.low || [.66, .72, .74], y = a[0] * .3 + a[1] * .59 + a[2] * .11; V.gray.value.setRGB(...a.map(v => Math.min(.80, (y + (v - y) * .45) * 1.22 + .07))); }
    return now;
  }
  return { CYCLE, at, step, now, shared, puddles, wetStone, frozenAt, start, frame, FIXED, get view() { return V; } };
})();
