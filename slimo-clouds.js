'use strict';
// A real sky. The clouds have volume: a ray goes from the eye through every small square of the picture and gathers what it meets. Low mist after
// the rain, stratus and cumulus that you can fly through, thunderheads in a storm, altocumulus and cirrus high above. The game's metre is about a
// seventh of a real one, so the heights are too. Shapes: Perlin-Worley noise, edges: Worley noise, swirl: curl noise, where: a weather map, all from
// clouds.bin (sculpt/make-clouds.c). Light: a second short ray to the sun (light marching), Beer and Lambert's law for what gets through, Henyey and
// Greenstein's for the glow round the sun. Drawn small, put together over some pictures, and laid over the big one. Loads before slimo-graphics.js.
globalThis.SlimoClouds = (() => {
  const T = globalThis.THREE, U = { ready: false, on: false, failed: false, n: 0, a: null, b: null, full: null, w: 0, h: 0, at: 0, wind: 0, asked: false, was: new Float32Array(16) }, LOW = 120, HIGH = 350, TOWER = 640, REACH = 2700;
  if (!T?.DataTexture3D) return { pass: () => null, get on() { return false; }, U };
  let N3 = null, D3 = null, MAP = null, CURL = null, march = null, blend = null, lay = null;
  function load() {
    if (U.asked) return; U.asked = true; const file = 'clouds.bin'; fetch(globalThis.SlimoPack?.urls?.[file] || './' + file).then(r => { if (!r.ok) throw Error(r.status); return r.arrayBuffer(); }).then(b => {
      const all = new Uint8Array(b); let o = 0; const cut = n => all.subarray(o, o += n), box = (n, repeat) => { const t = new T.DataTexture3D(cut(n * n * n), n, n, n); t.format = T.RedFormat; t.type = T.UnsignedByteType; t.minFilter = t.magFilter = T.LinearFilter; t.wrapS = t.wrapT = t.wrapR = repeat; t.unpackAlignment = 1; t.needsUpdate = true; return t; }, flat = (n, k) => { const s = cut(n * n * k), d = new Uint8Array(n * n * 4); for (let i = 0; i < n * n; i++) { for (let q = 0; q < k; q++) d[i * 4 + q] = s[i * k + q]; d[i * 4 + 3] = 255; } const t = new T.DataTexture(d, n, n, T.RGBAFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.minFilter = t.magFilter = T.LinearFilter; t.needsUpdate = true; return t; };
      N3 = box(80, T.RepeatWrapping); D3 = box(32, T.RepeatWrapping); CURL = flat(128, 2); MAP = flat(256, 3); if (o !== all.length) throw Error('clouds.bin'); U.ready = true; }).catch(() => { U.failed = true; });
  }
  // What both the clouds and their shadows need to know: how much cloud there is at a place.
  const BODY = `uniform highp sampler3D uN3,uD3;uniform sampler2D uMap,uCurl;uniform vec4 uSky;uniform vec3 uWind; // uSky: how much, how stormy, top of the layer, time
    float remap(float v,float a,float b){return clamp((v-a)/max(b-a,1e-4),0.,1.);}
    float body(vec3 p,out float hh){vec3 w=texture2D(uMap,(p.xz+uWind.xz)/3300.).rgb;float tower=uSky.y*smoothstep(.45,.9,w.b),kind=clamp(w.g*1.15-uSky.x*.35,0.,1.),top=mix(mix(58.,205.,kind),500.,tower),base=mix(26.,0.,kind)*(1.-tower);hh=(p.y-${LOW}.-base)/top;if(hh<=0.||hh>=1.)return 0.;
      float much=smoothstep(1.-uSky.x,1.-uSky.x+.34,w.r+tower*.35);if(much<=.01)return 0.;float foot=smoothstep(0.,.10,hh),head=1.-smoothstep(mix(mix(.55,.30,kind),.86,tower),1.,hh);much*=mix(1.,mix(.72,1.25,smoothstep(.62,.95,hh)),tower);
      float n=texture(uN3,(p+vec3(uWind.x,0.,uWind.z)*1.25)*vec3(1./330.,1./270.,1./330.)).r;return remap(n*foot*mix(head,1.,.12*(1.-hh)),1.-min(1.,much*mix(.78,.92,uSky.x)*mix(1.,head,.75)),1.);}`;
  // For the picture of the shadows in slimo-graphics.js: how much cloud lies between a place on the ground (its height counted from the sea) and the sun.
  const SHADE = `uniform float uCloudOn;uniform vec3 uToSun;float lid(vec3 p){float s=0.,h;for(int i=0;i<3;i++){float y=${LOW}.+22.+float(i)*48.;s+=body(p+uToSun*((y-p.y)/uToSun.y),h);}return smoothstep(.04,.85,s);}`;
  const VERT = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}', pass = (uniforms, fragmentShader) => { const m = new T.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, uniforms, vertexShader: VERT, fragmentShader }); m.userData.level = true; return m; };
  const SHARED = { uN3: { value: null }, uD3: { value: null }, uMap: { value: null }, uCurl: { value: null }, uSky: { value: new T.Vector4(.45, 0, HIGH, 0) }, uWind: { value: new T.Vector3() } };
  const VIEW = { depth: { value: null }, uInv: { value: new T.Matrix4() }, uCam: { value: new T.Vector3() }, uSun: { value: new T.Vector3() }, uSunC: { value: new T.Vector3() }, uTop: { value: new T.Vector3() }, uLow: { value: new T.Vector3() }, uAir: { value: new T.Vector3() }, uPx: { value: new T.Vector2() } };
  const RAY = 'uniform highp sampler2D depth;uniform mat4 uInv;uniform vec3 uCam,uSun,uSunC,uTop,uLow,uAir;uniform vec2 uPx;varying vec2 vUv;vec3 ray(vec2 u){vec4 v=uInv*vec4(u*2.-1.,1.,1.);return normalize(v.xyz/v.w);}float far(vec2 u,out float sky){float d=texture2D(depth,u).x;sky=step(.99999,d);vec4 v=uInv*vec4(u*2.-1.,d*2.-1.,1.);return sky>.5?1e5:length(v.xyz/v.w);}';
  function build() {
    Object.assign(SHARED.uN3, { value: N3 }); SHARED.uD3.value = D3; SHARED.uMap.value = MAP; SHARED.uCurl.value = CURL;
    march = pass({ ...SHARED, ...VIEW, uGo: { value: new T.Vector4(48, 5, 0, 1) } }, `precision highp sampler3D;${BODY}${RAY}uniform vec4 uGo;
      float thick(vec3 p,float fine){float hh,d=body(p,hh);if(d<=0.||fine<.5)return d;vec2 c=texture2D(uCurl,p.xz/210.+uWind.xz/900.).rg-.5;vec3 q=p+vec3(c.x,0.,c.y)*26.*(1.-hh*.6);float n=texture(uD3,(q+vec3(uWind.x,uSky.w*1.4,uWind.z)*1.6)/54.).r*.62+texture(uD3,(q+vec3(uWind.x,0.,uWind.z)*2.)/19.).r*.38;if(fine>1.5)n=mix(n,texture(uD3,q/6.7).r,.22);n=mix(n,1.-n,clamp(hh*5.,0.,1.));return remap(d,n*.62*(1.-d*.35),1.);}
      float hg(float c,float g){float k=1.+g*g-2.*g*c;return (1.-g*g)/(k*sqrt(k));}
      void main(){float s0,s1,s2,s3;vec2 q=uPx*.5;float t9=max(max(far(vUv+q*vec2(-1.,-1.),s0),far(vUv+q*vec2(1.,-1.),s1)),max(far(vUv+q*vec2(-1.,1.),s2),far(vUv+q,s3)));float sky=max(max(s0,s1),max(s2,s3));vec3 d=ray(vUv),o=uCam;
        float c=dot(d,uSun),glow=mix(hg(c,-.18)*.75+.25,hg(c,.72),.42);vec3 sum=vec3(0.);float left=1.,first=0.;
        float y0=${LOW}.,y1=uSky.z,a=(y0-o.y)/d.y,b=(y1-o.y)/d.y,t0=max(0.,min(a,b)),t1=min(max(a,b),min(t9,${REACH}.));if(abs(d.y)<1e-4){t0=o.y>y0&&o.y<y1?0.:1.;t1=t0>0.?0.:min(t9,${REACH}.);}
        if(t1>t0){float jit=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))+uGo.z*.61803399),steps=uGo.x,t=t0,calm=0.;float big=clamp((t1-t0)/steps,3.5,60.);t+=big*jit*1.0;
          for(int i=0;i<96;i++){if(float(i)>=steps*1.6||t>t1||left<.02)break;float unit=max(big*.42,2.4+t*.007);vec3 p=o+d*t;float r=thick(p,t<170.?2.:t<1000.?1.:0.);
            if(r>.004){if(first==0.)first=t;float hh=clamp((p.y-y0)/(y1-y0),0.,1.),tau=0.,g=5.,x=0.;for(int k=0;k<6;k++){if(float(k)>=uGo.y)break;x+=g;float w;tau+=body(p+uSun*x,w)*g*1.35;g*=1.75;}
              float sig=r*.16,un=tau*.15;vec3 light=uSunC*glow*(exp(-un)*1.15+.30*exp(-un*.25)+.07*exp(-un*.06))*(1.-.45*exp(-r*12.-un*3.));light+=mix(uLow,uTop,smoothstep(0.,.8,hh))*(.40+.60*exp(-r*3.));
              float gone=exp(-sig*unit);float hazy=1.-exp(-max(0.,t-450.)*.00072);light=mix(light,uAir,hazy*.92);sum+=left*(1.-gone)*light;left*=gone;t+=unit;}
            else t+=unit*1.9;}
          float edge=smoothstep(${REACH}.*.62,${REACH}.,t0);sum*=1.-edge;left=mix(left,1.,edge);}
        // High above, too far for volume to show: small heaps in rows, and thin ice drawn out by the wind.
        if(sky>.5&&d.y>.015&&uSky.y<.8){float up=smoothstep(.015,.16,d.y);vec2 z=(o+d*((760.-o.y)/d.y)).xz;if(o.y<740.){vec2 w=texture2D(uCurl,z/2600.).rg-.5;float m=smoothstep(.52,.86,texture2D(uMap,z/5200.+.31).g),n=texture(uN3,vec3(z/430.+w*.16+uSky.w*.0006,.37)).r,e=texture(uD3,vec3(z/190.+uSky.w*.0011,.2)).r,f=smoothstep(.60,.95,n*.75+e*.35)*m*up*.62,l=texture(uN3,vec3((z+uSun.xz*34.)/430.+w*.16+uSky.w*.0006,.37)).r;vec3 k=uSunC*(.62+.9*(n-l))*(.55+.45*glow)+uTop*.55;sum+=left*f*mix(k,uAir,1.-up);left*=1.-f;}
          vec2 h=(o+d*((1500.-o.y)/d.y)).xz;vec2 w=texture2D(uCurl,h/5200.).rg-.5;h+=w*330.;float s=texture(uN3,vec3(h.x/620.+h.y/2400.+uSky.w*.0004,.71,h.y/5600.)).r*.6+texture(uN3,vec3(h.x/210.+h.y/1500.,.13,h.y/2900.)).r*.4,m=smoothstep(.35,.8,texture2D(uMap,h/11000.+.6).r),f=smoothstep(.52,.98,s)*m*up*.40;sum+=left*f*mix(uSunC*(.75+.35*glow)+uTop*.45,uAir,1.-up);left*=1.-f;}
        gl_FragColor=vec4(sum,left);}`);
    // Every picture looks through other gaps between the steps; here the last ones are kept, from where they would be now.
    blend = pass({ uNew: { value: null }, uOld: { value: null }, uPx: VIEW.uPx, uInv: VIEW.uInv, uWas: { value: new T.Matrix4() }, uCam: VIEW.uCam, uMove: { value: new T.Vector3() }, uKeep: { value: .9 } }, `uniform sampler2D uNew,uOld;uniform vec2 uPx;uniform mat4 uInv,uWas;uniform vec3 uCam,uMove;uniform float uKeep;varying vec2 vUv;void main(){vec4 n=texture2D(uNew,vUv),lo=n,hi=n,m=n;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){if(i==0&&j==0)continue;vec4 q=texture2D(uNew,vUv+vec2(float(i),float(j))*uPx);lo=min(lo,q);hi=max(hi,q);m+=q;}m/=9.;
      vec4 v=uInv*vec4(vUv*2.-1.,1.,1.);vec3 d=normalize(v.xyz/v.w);float a=(${LOW}.-uCam.y)/d.y,b=(${HIGH}.-uCam.y)/d.y,t=max(min(a,b),0.);if(max(a,b)<0.)t=900.;t=clamp(t+70.,70.,1800.);vec4 w=uWas*vec4(d*t+uMove,1.);vec2 u=w.xy/w.w*.5+.5;float ok=w.w>0.&&u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.?uKeep:0.;vec4 o=clamp(texture2D(uOld,u),mix(lo,m,-.12),mix(hi,m,-.12));gl_FragColor=mix(mix(n,m,.35*(1.-ok)),o,ok);}`);
    // Over the big picture. What stands before the clouds stays sharp: there nothing is laid over it. Last the mist, that lies in the low places.
    lay = pass({ uSrc: { value: null }, uC: { value: null }, ...VIEW, uLowPx: { value: new T.Vector2() }, uMist: { value: 0 }, uMap: SHARED.uMap, uWind: SHARED.uWind, uSky: SHARED.uSky, uDense: { value: 0 } }, `uniform sampler2D uSrc,uC,uMap;uniform vec2 uLowPx;uniform float uMist,uDense;uniform vec3 uWind;uniform vec4 uSky;${RAY}
      void main(){vec4 s=texture2D(uSrc,vUv);float sky,t=far(vUv,sky);vec3 d=ray(vUv);float a=(${LOW}.-uCam.y)/d.y,b=(uSky.z-uCam.y)/d.y,t0=max(0.,min(a,b)),t1=max(a,b);
        if(t1>0.&&t>t0||sky>.5){vec4 c=texture2D(uC,vUv)*.4;c+=(texture2D(uC,vUv+uLowPx*vec2(.8,.3))+texture2D(uC,vUv+uLowPx*vec2(-.3,.8))+texture2D(uC,vUv-uLowPx*vec2(.8,.3))+texture2D(uC,vUv-uLowPx*vec2(-.3,.8)))*.15;if(sky<.5){float in1=clamp((t-t0)/40.,0.,1.);c=mix(vec4(0.,0.,0.,1.),c,in1);}vec3 l=c.rgb/max(1.-c.a,.001);l=1.-exp(-l*1.28);l=pow(l,vec3(1./2.2));s.rgb=s.rgb*c.a+l*(1.-c.a);s.a*=c.a;}
        if(uMist>.01){float e=min(t,420.),h0=uCam.y,h=9.,k=abs(d.y)<1e-3?e*exp(-max(h0,0.)/h):h*(exp(-max(h0,0.)/h)-exp(-max(h0+d.y*e,0.)/h))/d.y;vec2 g=(uCam+d*min(e,90.)).xz;float n=texture2D(uMap,(g+uWind.xz*3.)/420.).r*.6+texture2D(uMap,(g-uWind.xz*2.)/170.).g*.4,m=1.-exp(-max(0.,k)*.0105*uMist*smoothstep(.12,.85,n));vec3 f=pow(1.-exp(-uAir*1.28),vec3(1./2.2));s.rgb=mix(s.rgb,f,m*.85);}
        gl_FragColor=s;}`);
  }
  const half = (w, h) => { const t = new T.WebGLRenderTarget(w, h, { minFilter: T.LinearFilter, magFilter: T.LinearFilter, type: T.HalfFloatType, depthBuffer: false, stencilBuffer: false }); t.texture.generateMipmaps = false; return t; };
  const M = new T.Matrix4(), was = { view: new T.Matrix4(), cam: new T.Vector3(), ok: false }, mix = (a, b, f) => a + (b - a) * f, col = (v, a, b, f) => v.set(mix(a[0], b[0], f), mix(a[1], b[1], f), mix(a[2], b[2], f));
  // Called by slimo-graphics.js when the world is drawn and before the light is worked out. Gives the picture with the sky in it, or null.
  // go: { scene, depth, camera, run, size, quality, cutback, coarse, night, warm, cloud, rain, storm, air, sun, base, floatOk, still }
  function pass1(go) {
    U.on = false; if (U.failed || !go.floatOk || go.cutback > 2) { was.ok = false; return null; } if (!U.ready) { load(); return null; } if (!march) build(); U.on = true;
    const part = go.coarse ? 4.2 : go.quality === 2 ? 2.4 : 3, k = part + go.cutback * .7, w = Math.max(64, Math.round(go.size.x / k)), h = Math.max(36, Math.round(go.size.y / k)); if (U.w !== w || U.h !== h) { for (const t of [U.a, U.b, U.c]) t?.dispose(); U.a = half(w, h); U.b = half(w, h); U.c = half(w, h); U.w = w; U.h = h; was.ok = false; }
    if (!U.full || U.full.width !== go.size.x || U.full.height !== go.size.y) { U.full?.dispose(); U.full = new T.WebGLRenderTarget(go.size.x, go.size.y, { minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false, stencilBuffer: false }); U.full.texture.generateMipmaps = false; U.full.texture.encoding = T.sRGBEncoding; }
    const now = performance.now() / 1000, dt = Math.min(.1, Math.max(0, now - U.at)); U.at = now; if (!go.still) U.wind += dt * (2.6 + go.storm * 7); const much = Math.min(1, .40 + go.cloud * .38 + go.rain * .16 + go.storm * .16); U.much = U.much === undefined ? much : mix(U.much, much, 1 - Math.exp(-dt * .5)); U.wild = mix(U.wild || 0, Math.min(1, go.storm * 1.2 + go.rain * .35), 1 - Math.exp(-dt * .4));
    SHARED.uSky.value.set(U.much, U.wild, mix(HIGH, TOWER, Math.min(1, U.wild * 3)), now % 3600); SHARED.uWind.value.set(U.wind, 0, U.wind * .38);
    const c = go.camera; M.copy(c.matrixWorld).setPosition(0, 0, 0).multiply(c.projectionMatrixInverse); VIEW.uInv.value.copy(M); VIEW.uCam.value.copy(c.position); VIEW.uCam.value.y += go.base; VIEW.uSun.value.copy(go.sun).normalize(); VIEW.depth.value = go.depth;
    const n = go.night, e = go.warm * (1 - n), dark = 1 - Math.min(.62, go.cloud * .22 + go.storm * .5); col(VIEW.uSunC.value, [1.98, 1.90, 1.74], [2.3, 1.12, .58], e); VIEW.uSunC.value.multiplyScalar(dark).lerp(TMP.set(.115, .145, .235).multiplyScalar(dark), n); col(VIEW.uTop.value, [.29, .39, .55], [.36, .29, .42], e); VIEW.uTop.value.multiplyScalar(dark).lerp(TMP.set(.020, .030, .062), n); col(VIEW.uLow.value, [.15, .21, .30], [.19, .13, .20], e); VIEW.uLow.value.multiplyScalar(dark).lerp(TMP.set(.011, .016, .034), n);
    // The far air as the sky shows it at the horizon, taken back out of the picture's own curve.
    const back = v => -Math.log(Math.max(.02, 1 - Math.min(.97, Math.max(.01, v) ** 2.2))) / 1.28; VIEW.uAir.value.set(back(go.air.r), back(go.air.g), back(go.air.b));
    U.n = (U.n + 1) % 64; march.uniforms.uGo.value.set(go.coarse ? 24 : go.quality === 2 ? 46 : 34, go.coarse ? 3 : 5, go.still ? 0 : U.n, 1); VIEW.uPx.value.set(1 / w, 1 / h); go.run(march, U.c);
    blend.uniforms.uNew.value = U.c.texture; blend.uniforms.uOld.value = U.b.texture; blend.uniforms.uWas.value.copy(was.view); blend.uniforms.uMove.value.copy(VIEW.uCam.value).sub(was.cam); blend.uniforms.uKeep.value = was.ok ? .90 : 0; go.run(blend, U.a); { const t = U.a; U.a = U.b; U.b = t; }
    was.view.copy(c.matrixWorld).setPosition(0, 0, 0).invert().premultiply(c.projectionMatrix); was.cam.copy(VIEW.uCam.value); was.ok = true;
    lay.uniforms.uSrc.value = go.scene; lay.uniforms.uC.value = U.b.texture; lay.uniforms.uLowPx.value.set(1 / w, 1 / h); lay.uniforms.uMist.value = go.mist; go.run(lay, U.full); return U.full.texture; }
  const TMP = new T.Vector3(); addEventListener('visibilitychange', () => { was.ok = false; });
  return { pass: pass1, U, load, SHARED, BODY, SHADE, LOW, HIGH, get on() { return U.on; } };
})();
