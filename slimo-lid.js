'use strict';
// The strange clouds on the mountains of the west: one heavy lid over the whole range that turns slowly, tears nowhere, and stands like a wall on both sides of it.
// The peaks look out of it, the way goes under it. How high it lies and how it pulls you down: lid(), press() in slimo-farroad.js. Loads after slimo-farroad-ui.js.
globalThis.SlimoLid = (() => {
  const T = globalThis.THREE, R = globalThis.SlimoFarroad, U = globalThis.SlimoFarroadUI, H = globalThis.SlimoHills; if (!T || !R || !U?.F || !H) return null; let m = null; const u = { uT: { value: 0 }, uDim: { value: 0 }, uAir: { value: new T.Color(.6, .68, .74) }, uEnd: { value: 3000 }, uSun: { value: new T.Vector4(1, 1, 1, 0) }, uFrom: { value: 0 }, uHit: { value: new T.Vector4(0, 0, 0, 0) } };
  const NOISE = 'float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y);}float w4(vec2 p){float a=n(p)*.5+n(p*2.1+3.)*.27+n(p*4.3+7.)*.15+n(p*8.7+1.)*.08;return a;}';
  // Where the air turns: big slow wheels, so that it never looks like weather.
  const TURN = 'vec2 turn(vec2 p){for(int i=0;i<3;i++){float k=float(i);vec2 c=vec2(-3500.-k*2150.,mix(-900.,1100.,fract(k*.62+.2)));vec2 d=p-c;float r=length(d),a=exp(-r*r/9e5)*(2.4+k*.4)*(mod(k,2.)*2.-1.)+0.;a*=1.+.25*sin(uT*.05+k);p=c+mat2(cos(a),-sin(a),sin(a),cos(a))*d;}return p;}';
  function make() {
    const X0 = -9120, X1 = -2180, NX = 86, Z1 = 5400, NZ = 90, g = new T.BufferGeometry(), pos = [], idx = [], out = []; for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) { const f = i / NX, x = X0 + (X1 - X0) * f, z = -Z1 + 2 * Z1 * j / NZ, o = Math.max(0, x - R.EAST, R.WEST - x), y = R.ceiling(x, z) + 40 + o * R.WALL * 1.02; pos.push(x, y, z); out.push(o); } for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const a = j * (NX + 1) + i, b = a + NX + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('aO', new T.Float32BufferAttribute(out, 1)); g.setIndex(idx);
    const mat = new T.ShaderMaterial({ side: T.DoubleSide, uniforms: u, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.ZeroFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor,
      vertexShader: 'attribute float aO;uniform float uT;varying vec3 vP;varying float vD,vO;' + NOISE + TURN + 'void main(){vec3 p=position;vec2 q=turn(p.xz);float a=w4(q*.0042+uT*.006),b=n(q*.0013-uT*.004);p.y+=(a-.5)*46.+(b-.5)*24.;p.x+=(a-.5)*min(aO,60.)*1.4;vP=p;vO=aO;vec4 e=modelViewMatrix*vec4(p,1.);vD=length(e.xyz);gl_Position=projectionMatrix*e;}',
      fragmentShader: 'uniform float uT,uDim,uEnd,uFrom;uniform vec3 uAir;uniform vec4 uSun,uHit;varying vec3 vP;varying float vD,vO;' + NOISE + TURN + `void main(){
        bool below=!gl_FrontFacing;float side=smoothstep(8.,90.,vO);vec2 q=mix(turn(vP.xz),vec2(vP.z,vP.y*.8),side);
        float run=uT*3.,a=w4(q*.0040+vec2(run*.0016,0.)),b=w4(q*.0040+vec2(run*.0016+.055,.075)),fine=w4(q*.019-vec2(run*.004,0.)),lit=clamp(.46+(a-b)*4.6+(a-.5)*1.1+(fine-.5)*.32,0.,1.);
        // Outside it towers: big round heads one over the other, light from above, dark in the folds.
        if(side>.01||!below){vec2 s=mix(vP.xz*.0031,vec2(vP.z*.0023,vP.y*.0030),side);float t2=0.,edge=0.;for(int i=0;i<3;i++){float k=float(i);vec2 p=s*(1.+k*1.25)+vec2(uT*.0022*(1.+k)+k*3.7,k*5.1);p+=(vec2(n(p*1.7),n(p*1.7+9.))-.5)*.55;vec2 c=floor(p);float best=1.;vec2 to=vec2(0.);for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=c+vec2(float(x),float(y)),o=g+.5+(vec2(h(g),h(g+7.3))-.5)*.8,d=p-o;float l=dot(d,d);if(l<best){best=l;to=d;}}float head=1.-sqrt(best);t2+=(head*.55+to.y*.62+.22)*(.56-.17*k);edge+=smoothstep(.30,.05,head)*(.34-.08*k);}lit=mix(lit,clamp(t2*1.05-edge*.55+(fine-.5)*.16,0.,1.),max(side,below?0.:.85));}
        lit=mix(lit,floor(lit*6.+.5)/6.,.28); // Painted, not smoke: a few clear tones.
        vec3 under=mix(vec3(.040,.050,.078),vec3(.205,.235,.300),lit),over=mix(vec3(.27,.31,.40),vec3(.78,.81,.86),lit),wall=mix(vec3(.105,.125,.170),vec3(.50,.54,.61),lit*smoothstep(-200.,1700.,vP.y)+lit*.35);
        vec3 c=below?under:over;c=mix(c,wall,side);
        // What makes it strange: a cold light that wanders inside, where the wheels turn.
        float vein=1.-abs(w4(q*.0031+vec2(-uT*.009,uT*.007))*2.-1.);vein=smoothstep(.90,.995,vein)*smoothstep(.25,.7,n(q*.0011+uT*.02));c+=vec3(.16,.44,.52)*vein*(below?.50:.22)*(1.-side*.5);
        float d=length(vP-uHit.xyz);c+=vec3(.55,.75,.85)*uHit.w*exp(-d*.018)*(.35+lit);
        c*=mix(1.,.34,uDim);c*=mix(vec3(1.),uSun.rgb*vec3(1.25,1.05,1.),uSun.w*(below?.15:.45));
        c=mix(c,uAir,max(smoothstep(700.,4600.,vD)*(below?.42:.34),smoothstep(.70,.99,vD/uEnd)));gl_FragColor=vec4(c,1.);gl_FragColor=LinearTosRGB(gl_FragColor);}` }); mat.userData.level = true; mat.extensions = { derivatives: false };
    m = new T.Mesh(g, mat); m.frustumCulled = false; m.name = 'cloud lid'; m.renderOrder = 2; U.F.root.add(m); }
  function frame(t, dt) { const on = !!U.F.root?.visible; if (!on) return; if (!m) make(); m.visible = !globalThis.SlimoThunderhead?.on; const s = globalThis.SlimoSunlight?.now, j = globalThis.SlimoJetUI?.U?.mine; u.uT.value = t % 3600; u.uDim.value = s?.night || 0; u.uEnd.value = camera.far; if (typeof meadowFog !== 'undefined' && meadowFog?.color) u.uAir.value.copy(meadowFog.color); if (s?.pal?.light) u.uSun.value.set(...s.pal.light, s.warm || 0); const near = j ? Math.max(0, 1 - Math.max(0, R.lid(j.x, j.z) - j.y) / 60) : 0; u.uHit.value.w += (near * .8 - u.uHit.value.w) * Math.min(1, dt * 4); if (j) u.uHit.value.set(j.x, j.y + 20, j.z, u.uHit.value.w); }
  return { frame, get mesh() { return m; } };
})();
