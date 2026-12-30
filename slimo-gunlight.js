'use strict';
// Light for the weapons: beams, lightning, muzzle stars, fire, rings, marks and sparks. All of it is one mesh and one draw call: every piece is a
// flat card that the graphics chip turns to you, stretches between two points or lays on the ground. slimo-farhand-ui.js says what is there, every
// picture anew (line, spot) or once with a life of its own (trail, flash, sparks). Loads before slimo-farhand-ui.js.
globalThis.SlimoGunlight = (() => {
  if (typeof THREE === 'undefined' || typeof document === 'undefined') return null;
  const T = THREE, H = globalThis.SlimoHills, MOST = 900, SPARKS = 420, TAU = Math.PI * 2, S = Math.sin, C = Math.cos, R2 = k => (Math.random() - .5) * k, few = () => settings.quality === 0;
  // Along two points: 0 beam, 1 lightning, 2 streak with a bright head, 3 a hot scar on the ground. Turned to you: 10 glow, 11 star, 12 ring, 13 mark, 14 fire,
  // 15 soft ball. On the ground: 20 glow, 21 shock ring, 22 the drum of a revolver, 23 glowing cracks, 24 fine rings of a machine, 25 warning.
  const VERT = `attribute vec4 iA,iB,iC,iK;uniform float uTime;varying vec4 vC;varying vec4 vP;varying vec4 vQ;
    void main(){float k=iK.x;vC=iC;vQ=vec4(k,iK.y,iB.w,0.);vec3 p;float X=position.x,Y=position.y;
      if(k<9.5){vec3 a=(viewMatrix*vec4(iA.xyz,1.)).xyz,b=(viewMatrix*vec4(iB.xyz,1.)).xyz,d=b-a;float L=max(length(d),.001);d/=L;float w0=iA.w,w1=iA.w*iK.z,al=mix(-w0,L+w1,Y),w=mix(w0,w1,Y);vec3 m=a+d*al,s=k>2.5&&k<3.5?cross(d,(viewMatrix*vec4(0.,1.,0.,0.)).xyz):cross(d,-m);float q=length(s);s=q>.0001?s/q:vec3(1.,0.,0.);p=m+s*X*w;vP=vec4(X,al,L,max(w,.001));}
      else{float Z=Y*2.-1.,c=cos(iK.w),s=sin(iK.w);vec2 q=vec2(X*c-Z*s,X*s+Z*c)*iA.w;vP=vec4(X,Z,1.,iA.w);if(k<19.5){p=(viewMatrix*vec4(iA.xyz,1.)).xyz;p.xy+=q*vec2(1.,iK.z);}else p=(viewMatrix*vec4(iA.xyz+vec3(q.x,q.x*iB.x+q.y*iB.y,q.y),1.)).xyz;}
      gl_Position=projectionMatrix*vec4(p,1.);if(k>19.5||(k>2.5&&k<3.5))gl_Position.z-=.0006*gl_Position.w;}`;
  const FRAG = `precision highp float;varying vec4 vC;varying vec4 vP;varying vec4 vQ;uniform float uTime,uSee;const float TA=6.2831853;
    float h(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
    float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
    float ln(float d,float w){return smoothstep(w,w*.35,abs(d));}
    float ar(float g,float m){return abs(mod(g+m*.5,m)-m*.5);}
    void main(){float k=vQ.x,z=vQ.y,s=vQ.z,I=0.,W=0.,B=.75;vec3 c=vC.rgb;
      if(k<9.5){float u=vP.x,y=vP.y,L=vP.z,w=vP.w,o=max(max(-y,y-L)/w,0.),r=length(vec2(u,o));
        if(k<.5){float f=n(vec2(y*.55-uTime*30.,u*2.4+s*7.)),g=n(vec2(y*1.9-uTime*52.,u*5.+s*3.));float e=max(0.,1.-r);W=smoothstep(.36+.10*f,.10,r);I=e*e*(.55+.75*f)+W*1.5+smoothstep(.62,.40,r)*g*.5;}
        else if(k<1.5){float j=floor(uTime*22.+s*9.),E=min(1.,min(y,L-y)/(w*.8)),f=(n(vec2(y/w*.55+s*31.,j))-.5)*1.5+(n(vec2(y/w*2.1+s*17.,j+7.))-.5)*.55;float d=abs(u-f*max(0.,E));W=smoothstep(.075,.02,d);I=(W*1.4+.045/(d+.05)*max(0.,1.-abs(u)))*step(0.,y)*step(y,L)*(.6+.7*h(vec2(j,s)));}
        else if(k<2.5){float v=clamp(y/L,0.,1.),e=max(0.,1.-r);W=smoothstep(.55,.1,r)*v*v;I=(e*e*.9+W*1.3)*pow(v,1.4);}
        else{float f=n(vec2(y*1.7,s*9.)),g=n(vec2(y*5.,u*4.+s)),d=abs(u-(f-.5)*.35);float e=smoothstep(.9,.15,d+(g-.5)*.35);W=smoothstep(.30,.05,d)*z;I=(e*e*.75+W*1.3)*step(0.,y)*step(y,L);B=.95;}
      }else{vec2 p=vP.xy;float r=length(p),g=atan(p.x,p.y);
        if(k<10.5){float e=max(0.,1.-r);I=e*e*e*1.25;W=smoothstep(.42,.05,r)*.9;I+=W*.5;B=.6;}
        else if(k<11.5){float e=max(0.,1.-r),a=max(0.,1.-abs(p.x))*smoothstep(.075*(1.-abs(p.x)),0.,abs(p.y)),b=max(0.,1.-abs(p.y)*1.35)*smoothstep(.06,0.,abs(p.x));float q=pow(abs(cos(g*4.+s)),30.)*max(0.,1.-r*1.6);I=e*e*e*1.1+a*1.5+b*1.2+q*.8;W=clamp(a+b+smoothstep(.3,.05,r),0.,1.);}
        else if(k<12.5){float f=n(vec2(g*3.+s*5.,z*4.)),R=.86,t=mix(.16,.03,z);float d=abs(r-R+(f-.5)*.08);I=smoothstep(t,0.,d)*1.1+smoothstep(.45,0.,R-r)*step(r,R)*.35*(1.-z);W=smoothstep(t*.4,0.,d);}
        else if(k<13.5){float O=mix(1.7,1.,min(1.,z*3.)),q=r*O;float A=ln(q-.74,.045)*step(.30,ar(g+uTime*1.8,TA/4.));float D=ln(q-.52,.022);float X=smoothstep(.05,.02,min(abs(p.x),abs(p.y)))*step(.60,q)*step(q,.95);float d=smoothstep(.11,.06,q);I=(A+D*.8+X+d*1.4)*step(q,1.)+.16*step(q,.74);W=(A+X+d)*.35;B=1.;}
        else if(k<14.5){float t=uTime*1.3+s*13.;vec2 q=p*1.7+vec2(s*17.,-z*2.2);float f=n(q*1.3+vec2(0.,-t*.4))*.5+n(q*2.9+vec2(4.,-t*.7))*.3+n(q*6.3-vec2(0.,t))*.2;float D=1.-r-(1.-f)*.62,cut=z*z*.62;float v=smoothstep(cut,cut+.22,D+.12);float H=clamp((D-cut)*2.6+.15-z*.5,0.,1.);c=mix(vC.rgb*.55,vC.rgb*1.3,H);W=smoothstep(.55,1.,H)*(1.-z);I=v*(.55+H*1.2);B=1.05;}
        else if(k<15.5){float f=n(p*2.2+s*9.+uTime*.6)*.6+n(p*5.+s)*.4;I=smoothstep(1.,.1,r+(f-.5)*.8);B=1.;}
        else if(k<20.5){float e=max(0.,1.-r);I=e*e*(1.05+.25*n(p*4.+uTime));W=smoothstep(.35,0.,r)*z;B=.45;}
        else if(k<21.5){float f=n(vec2(g*4.+s*9.,1.))*.6+n(vec2(g*13.+s,3.))*.4,R=mix(.12,.94,1.-(1.-z)*(1.-z)*(1.-z)),t=.30*(1.-z)+.025,d=(R-r)/t;I=step(0.,d)*exp(-d*2.1)*(.35+f)*1.3*(1.-z*.6);W=step(0.,d)*exp(-d*9.);}
        else if(k<22.5){float a=uTime*.9+s,O=min(1.,z*4.),q=r/max(.01,O);vec2 v=p/max(.01,O);I=ln(q-.95,.018)+ln(q-.90,.009)*.8+ln(q-.22,.016)+ln(q-.16,.009);for(int i=0;i<6;i++){float b=a+float(i)*TA/6.;vec2 e=v-vec2(sin(b),cos(b))*.56;float d=length(e);I+=ln(d-.215,.018)+ln(d-.165,.010)*.7+smoothstep(.10,.02,d)*(.35+.65*step(float(i),z*9.-1.))*1.1;}I+=step(ar(g-a*2.,TA/36.)*q,.010)*step(.76,q)*step(q,.86)*.8+.10*step(q,.95);W=I*.25;I*=step(q,1.);B=.9;}
        else if(k<23.5){float a=g*7./TA+s*7.,i=floor(a),l=.55+.45*h(vec2(i,s)),j=(n(vec2(r*7.,i*3.+s))-.5)*.75,d=abs(fract(a)-.5+j)*r;float w=.045*max(0.,1.-r/l)+.004;I=smoothstep(w*2.4,0.,d)*step(r,l)*.8;W=smoothstep(w,0.,d)*step(r,l)*z;I=I*z*1.3+smoothstep(.55,0.,r)*z*.35;}
        else if(k<24.5){float a=g+uTime*.8,b=g-uTime*1.5;I=ln(r-.95,.014)*step(.12,ar(a,TA/3.))+ln(r-.80,.03)*step(.5,fract(b*18./TA))*.8+ln(r-.62,.010)+ln(r-.34,.012)*step(.25,ar(b,TA/4.))+smoothstep(.02,.008,min(abs(p.x),abs(p.y)))*step(.40,r)*step(r,.72)+.07*step(r,.95);float sw=fract((g+uTime*2.6)/TA);I+=step(r,.95)*sw*sw*.22;W=I*.2;B=.9;}
        else if(k<25.5){float b=.55+.45*sin(uTime*13.);I=ln(r-.94,.028)+step(.5,fract((g+uTime*.5)*24./TA))*step(.80,r)*step(r,.88)*.9+ln(r-mix(.9,.1,fract(z*3.)),.02);float a=ar(g+uTime*.25,TA/3.);I+=step(a,.42)*step(.24,r)*step(r,.58)*b+step(r,.13)*b+.10*step(r,.95);W=I*.10;B=1.;}
        else{float o=ar(g,TA/60.)*r,h=ar(g,TA/12.)*r,q=ar(g,TA/4.)*r;I=ln(r-.965,.022)+ln(r-.90,.010)+ln(r-.60,.010)+ln(r-.10,.012)+step(o,.006)*step(.905,r)*step(r,.955)+step(h,.016)*step(.72,r)*step(r,.875)*1.1+step(abs(h-.034),.007)*step(.74,r)*step(r,.86)*.8+step(q,.030)*step(.68,r)*step(r,.88)*1.2;float u=g-uTime*.12;I+=step(ar(u,TA/24.)*r,.028)*step(.60,r)*step(r,.645)*.8+ln(abs(sin(u*6.))*.12+.32-r,.010)*.7;vec2 A=vec2(sin(z),cos(z)),Q=vec2(sin(z*.083+1.),cos(z*.083+1.));float a1=dot(p,A),a2=abs(p.x*A.y-p.y*A.x),b1=dot(p,Q),b2=abs(p.x*Q.y-p.y*Q.x);float M=step(-.10,a1)*step(a1,.84)*smoothstep(.030*(1.-a1*.95)+.006,.004,a2)+step(-.08,b1)*step(b1,.55)*smoothstep(.048*(1.-b1*1.4)+.008,.006,b2);I+=M*1.8+smoothstep(.075,.05,r)*1.5+.12*step(r,.95);W=I*.18+M*.7;B=.95;}
        I*=smoothstep(1.,.97,r*step(9.5,k)*step(k,99.));
      }
      I*=vC.a;if(I<.004)discard;c=mix(c,vec3(1.,.985,.95),clamp(W,0.,1.));gl_FragColor=vec4(c*I*1.25,clamp(I*B,0.,1.))*uSee;}`;
  let mesh = null, n = 0, A, B, K, D; const time = { value: 0 }, sparks = [], live = [], cols = new Map(), rgb = hex => { let c = cols.get(hex); if (!c) cols.set(hex, c = [hex >> 16 & 255, hex >> 8 & 255, hex & 255].map(v => (v / 255) ** 2.0)); return c; };
  function build() {
    const g = new T.InstancedBufferGeometry(), q = (name, a) => { const b = new T.InstancedBufferAttribute(a, 4); b.setUsage(T.DynamicDrawUsage); g.setAttribute(name, b); return a; }; g.setAttribute('position', new T.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    A = q('iA', new Float32Array(MOST * 4)); B = q('iB', new Float32Array(MOST * 4)); D = q('iC', new Float32Array(MOST * 4)); K = q('iK', new Float32Array(MOST * 4));
    mesh = new T.Mesh(g, new T.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: { uTime: time, uSee: globalThis.SlimoSee?.u || { value: 1 } }, transparent: true, depthWrite: false, side: T.DoubleSide, toneMapped: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor /* the ink of the drawing lives in there */ })); mesh.material.userData.level = mesh.material.userData.see = mesh.userData.see = true; /* slimo-see.js: it knows uSee already */ mesh.frustumCulled = false; mesh.renderOrder = 61; mesh.name = 'gunlight'; g.instanceCount = 0; scene.add(mesh);
  }
  // y is the height above the ground under that point.
  function put(k, x, y, z, w, x2, y2, z2, s, c, a, p, taper, turn) { if (n >= MOST || a < .004) return; const i = n++ * 4, q = rgb(c); A[i] = x; A[i + 1] = y; A[i + 2] = z; A[i + 3] = w; B[i] = x2; B[i + 1] = y2; B[i + 2] = z2; B[i + 3] = s; D[i] = q[0]; D[i + 1] = q[1]; D[i + 2] = q[2]; D[i + 3] = a; K[i] = k; K[i + 1] = p; K[i + 2] = taper; K[i + 3] = turn; }
  const line = (k, x, y, z, x2, y2, z2, w, c, a = 1, p = 0, taper = 1, seed = .3) => put(k, x, y + H.lift(x, z), z, w, x2, y2 + H.lift(x2, z2), z2, seed, c, a, p, taper, 0);
  // A straight ray that never runs under the ground: a hill in between lifts its far end.
  function ray(k, x, y, z, x2, y2, z2, w, c, a = 1, p = 0, taper = 1, seed = .3) { const y0 = Math.max(y, .4 + w * .5) + H.lift(x, z); let e = y2 + H.lift(x2, z2); for (let i = 2; i < 16; i++) { const f = i / 16, g = H.lift(x + (x2 - x) * f, z + (z2 - z) * f) + .35 + w * .35; e = Math.max(e, y0 + (g - y0) / f); } put(k, x, y0, z, w, x2, e, z2, seed, c, a, p, taper, 0); }
  function spot(k, x, y, z, size, c, a = 1, p = 0, turn = 0, tall = 1, seed = .3) { if (k < 20) return put(k, x, y + H.lift(x, z), z, size, 0, 0, 0, seed, c, a, p, tall, turn); const e = Math.max(1, size * .6), g = H.lift(x, z), gx = (H.lift(x + e, z) - H.lift(x - e, z)) / (2 * e), gz = (H.lift(x, z + e) - H.lift(x, z - e)) / (2 * e), rise = Math.max(0, H.lift(x + e, z) - g - gx * e, H.lift(x, z + e) - g - gz * e, H.lift(x - e, z) - g + gx * e, H.lift(x, z - e) - g + gz * e); put(k, x, g + y + rise, z, size, gx, gz, 0, seed, c, a, p, 1, turn); }
  const keep = q => { live.push(q); if (live.length > 260) live.shift(); return q; };
  // Pieces that live by themselves.
  const flash = (k, x, y, z, o) => keep({ k, x, y, z, t: -(o.wait || 0), time: .3, from: 1, to: o.from ?? 1, c: 0xffffff, a: 1, turn: 0, spin: 0, vx: 0, vy: 0, vz: 0, tall: 1, seed: Math.random(), pow: 1, ...o }), trail = (k, x, y, z, x2, y2, z2, o) => keep({ k, x, y, z, x2, y2, z2, line: true, t: -(o.wait || 0), time: .3, w: .3, w2: o.w ?? .3, c: 0xffffff, a: 1, taper: 1, seed: Math.random(), pow: 1.5, ...o });
  function throwSparks(x, y, z, many, { c = 0xffd27a, out = 9, up = 5, life = .5, w = .045, a, spread = 3.2, g = 16, long = .05, ring = 0 } = {}) { many = Math.ceil(many * (few() ? .45 : 1)); const list = Array.isArray(c) ? c : [c]; for (let i = 0; i < many; i++) { if (sparks.length >= SPARKS) sparks.shift(); const b = a === undefined ? Math.random() * TAU : a + R2(spread), v = out * (.35 + Math.random() * .8); sparks.push({ x: x + S(b) * ring, y, z: z + C(b) * ring, vx: S(b) * v, vz: C(b) * v, vy: up * (.2 + Math.random()), t: 0, life: life * (.5 + Math.random() * .8), w: w * (.7 + Math.random() * .6), c: list[i % list.length], g, long }); } }
  function begin(dt) {
    if (!mesh) build(); n = 0; time.value = (time.value + dt) % 512;
    for (let i = live.length - 1; i >= 0; i--) { const q = live[i]; q.t += dt; if (q.t < 0) continue; const k = q.t / q.time; if (k >= 1) { live.splice(i, 1); continue; } const f = 1 - k, a = q.a * (q.hold ? Math.min(1, f / (1 - q.hold)) : f ** q.pow) * (q.rise ? Math.min(1, k / q.rise) : 1);
      if (q.line) (q.ray ? ray : line)(q.k, q.x, q.y, q.z, q.x2, q.y2, q.z2, q.w + (q.w2 - q.w) * k, q.c, a, q.p ?? f, q.taper, q.seed); else { const e = 1 - f ** 3, z = q.from + (q.to - q.from) * e; spot(q.k, q.x + q.vx * q.t, q.y + q.vy * q.t, q.z + q.vz * q.t, z, q.c, a, q.p ?? k, q.turn + q.spin * q.t, q.tall, q.seed); } }
    for (let i = sparks.length - 1; i >= 0; i--) { const q = sparks[i]; q.t += dt; if (q.t > q.life) { sparks.splice(i, 1); continue; } q.vy -= q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; if (q.y < .04 && q.vy < 0) { q.y = .04; q.vy *= -.4; q.vx *= .6; q.vz *= .6; } const l = q.long; line(2, q.x - q.vx * l, Math.max(.02, q.y - q.vy * l), q.z - q.vz * l, q.x, q.y, q.z, q.w, q.c, Math.min(1, (q.life - q.t) / q.life * 2)); }
  }
  function end() { if (!mesh) return; mesh.geometry.instanceCount = n; mesh.visible = n > 0; if (n) for (const k of ['iA', 'iB', 'iC', 'iK']) { const b = mesh.geometry.attributes[k]; b.updateRange.offset = 0; b.updateRange.count = n * 4; b.needsUpdate = true; } }
  const reset = () => { live.length = sparks.length = 0; n = 0; end(); };

  // ------------------------------------------------------------ things made of light: a body drawn as a bright edge, nothing behind it shines through
  function holo(color) {
    const u = { uTime: time, uC: { value: new T.Color(...rgb(color)) }, uK: { value: 1 }, uHot: { value: 0 } }, vert = `varying vec3 vN,vV,vW;attribute float iF;varying float vF;void main(){vec4 q=vec4(position,1.);vec3 m=normal;vF=1.;
      #ifdef USE_INSTANCING
      q=instanceMatrix*q;m=mat3(instanceMatrix)*m;vF=iF;
      #endif
      vec4 w=modelMatrix*q;vW=w.xyz;vec4 e=viewMatrix*w;vV=-e.xyz;vN=(viewMatrix*vec4(mat3(modelMatrix)*m,0.)).xyz;gl_Position=projectionMatrix*e;}`;
    const light = new T.ShaderMaterial({ uniforms: u, vertexShader: vert, fragmentShader: `precision highp float;varying vec3 vN,vV,vW;varying float vF;uniform vec3 uC;uniform float uK,uHot,uTime;float h(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      void main(){vec3 N=normalize(vN),V=normalize(vV);float f=pow(1.-abs(dot(N,V)),1.7),w=n(vec2(vW.x+vW.z,vW.y)*2.2-vec2(0.,uTime*1.6)),s=smoothstep(.93,1.,sin((vW.y+vW.x*.3+vW.z*.3)*1.6-uTime*5.));float D=max(0.,dot(N,normalize(vec3(-.45,.75,.5))));float I=(.05+.42*D*D+.14*pow(D,14.)*6.+.08*w+f*1.0+s*.30+uHot*.4);vec3 c=mix(uC,vec3(1.,.96,.82),clamp(f*f*.8+uHot*.4+s*.3,0.,1.));float a=uK*vF;if(a<.01)discard;gl_FragColor=vec4(c*I*1.2*a,clamp((.62+f*.4)*a,0.,1.));}`,
      transparent: true, depthWrite: false, depthFunc: T.LessEqualDepth, toneMapped: false, side: T.DoubleSide, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor });
    const first = new T.ShaderMaterial({ uniforms: u, vertexShader: vert, fragmentShader: 'varying float vF;uniform float uK;void main(){if(uK*vF<.25)discard;gl_FragColor=vec4(0.);}', colorWrite: false, side: T.DoubleSide, transparent: true }); light.userData.level = first.userData.level = true; return { u, light, first };
  }
  // Every mesh of a group in one geometry.
  function melt(group, skip = []) { const P = [], N = []; group.updateMatrixWorld(true); const inv = group.matrixWorld.clone().invert(), M = new T.Matrix4(), R = new T.Matrix3(), v = new T.Vector3(); group.traverse(o => { if (!o.isMesh || skip.some(g => { let q = o; while (q) { if (q === g) return true; q = q.parent; } return false; })) return; M.multiplyMatrices(inv, o.matrixWorld); R.getNormalMatrix(M); const p = o.geometry.attributes.position, m = o.geometry.attributes.normal; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(M); P.push(v.x, v.y, v.z); v.fromBufferAttribute(m, i).applyMatrix3(R).normalize(); N.push(v.x, v.y, v.z); } }); const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); return g; }
  return Object.freeze({ begin, end, line, ray, spot, flash, trail, sparks: throwSparks, reset, holo, melt, time, get busy() { return live.length > 0 || sparks.length > 0 || n > 0; } });
})();
