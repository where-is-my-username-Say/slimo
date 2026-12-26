'use strict';
// The ground you walk on and the grass that grows from it.
// Ground: one picture holds four tiling surfaces (turf, soil with pebbles, cracked earth, snow), made once by the graphics
// chip. A small map says which land uses which, and the higher surface wins where two meet, so borders look natural.
// Grass: the field is cut into square tiles. Only tiles you can see are drawn, near ones with many fine blades and far
// ones with few. Blades thin out smoothly with distance, so nothing pops. Loads before slimo-graphics.js.
const SlimoGround = (() => {
  const TILE = 4, FAR = .36, LAST = .16;
  const small = `
    float h1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
    float vn(vec2 u,float n){u*=n;vec2 i=floor(u),f=fract(u);f=f*f*(3.-2.*f);return mix(mix(h1(mod(i,n)),h1(mod(i+vec2(1,0),n)),f.x),mix(h1(mod(i+vec2(0,1),n)),h1(mod(i+1.,n)),f.x),f.y);}
    float fb(vec2 u){return vn(u,6.)*.42+vn(u,13.)*.26+vn(u,29.)*.18+vn(u,61.)*.14;}`;
  // Every surface repeats without a seam. The value is its height: hollows are dark, tops are light.
  const SURFACES = `varying vec2 vUv;precision highp float;` + small + `
    float turf(vec2 u){float top=.10+.16*vn(u,40.);for(int l=0;l<5;l++){float n=24.+float(l)*5.;vec2 p=u*n,i=floor(p),f=fract(p);
      for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 o=vec2(x,y),c=mod(i+o,n)+float(l)*71.;float a=h1(c+3.)*6.2832,r=h1(c+9.);vec2 d=f-o-vec2(h1(c),h1(c+5.));d=vec2(cos(a)*d.x+sin(a)*d.y,cos(a)*d.y-sin(a)*d.x);
        float t=d.x/.95+.5;if(t<0.||t>1.)continue;d.y+=(t-.5)*(t-.5)*(r-.5)*.9;float w=.115*(1.-t*t);top=max(top,smoothstep(w,w*.35,abs(d.y))*(.26+.13*float(l)*.8+.22*r)*(.62+.48*t));}}return clamp(top,0.,1.);}
    float stones(vec2 u,float n,float share){vec2 p=u*n,i=floor(p),f=fract(p);float v=0.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 o=vec2(x,y),c=mod(i+o,n)+n;if(h1(c+2.)>share)continue;vec2 d=f-o-.2-.6*vec2(h1(c),h1(c+5.));float a=h1(c+8.)*3.;d=vec2(cos(a)*d.x+sin(a)*d.y,(cos(a)*d.y-sin(a)*d.x)*1.45);float r=.13+.26*h1(c+4.);v=max(v,sqrt(max(0.,1.-dot(d,d)/(r*r)))*(.7+.3*h1(c+6.)));}return v;}
    float soil(vec2 u){float v=.16+.56*fb(u)+.10*(h1(floor(u*256.))-.5);return max(v,max(stones(u,9.,.30)*.92,stones(u,27.,.34)*.72));}
    float cracked(vec2 u){vec2 q=u+vec2(vn(u,9.),vn(u+.37,9.))*.05;float n=6.;vec2 p=q*n,i=floor(p),f=fract(p);float a=9.,b=9.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 o=vec2(x,y),c=mod(i+o,n)+40.;vec2 d=f-o-.1-.8*vec2(h1(c),h1(c+5.));float l=length(d);if(l<a){b=a;a=l;}else b=min(b,l);}
      float v=(.36+.46*fb(u))*mix(.34,1.,smoothstep(.0,.075,b-a));return max(v,stones(u,17.,.16)*.85);}
    float snow(vec2 u){float r=sin((u.y*5.+vn(u,4.)*1.3)*6.2832)*.5+.5;return .42+.18*fb(u)+.13*r+.22*step(.988,h1(floor(u*200.)));}
    void main(){gl_FragColor=vec4(turf(vUv),soil(vUv),cracked(vUv),snow(vUv));}`;
  // Cut stone for the city, on a picture of its own so every joint is sharp. One tile is six metres.
  // Red: height of the small street setts. Green: which sett, for its colour. Blue and alpha: the same for the big flagstones of the market.
  const PAVE = 6, PAVING = `varying vec2 vUv;precision highp float;` + small + `
    // A worn stone with round corners: distance to its edge, a soft crown, and a chipped, slightly tilted face.
    float block(vec2 d,vec2 s,float r,float id){vec2 q=abs(d)-s+r;float e=length(max(q,0.))+min(max(q.x,q.y),0.)-r;float face=smoothstep(.012,-.050,e);return face*(.70+.22*smoothstep(0.,-.16,e)+dot(d/s,vec2(h1(vec2(id,3.))-.5,h1(vec2(id,8.))-.5))*.16);}
    vec2 setts(vec2 u){float rows=16.;float y=u.y*rows,j=floor(y),n=11.;float best=0.,tone=0.;
      for(int k=-1;k<=1;k++){float jj=mod(j+float(k)+rows,rows),x=u.x*n+h1(vec2(jj,5.))*.9+.5*mod(jj,2.),i=floor(x);
        for(int o=-1;o<=1;o++){float a=mod(i+float(o)+n,n),id=a+jj*31.,l=(h1(vec2(a,jj+40.))-.5)*.26,r=(h1(vec2(mod(a+1.,n),jj+40.))-.5)*.26;
          vec2 c=vec2(i+float(o)+.5+(l+r)*.5,j+float(k)+.5+(h1(vec2(id,2.))-.5)*.06),size=vec2(.5+(r-l)*.5,.5)*vec2(${(PAVE / 11).toFixed(4)},${(PAVE / 16).toFixed(4)})-.014-.010*h1(vec2(id,6.));
          vec2 d=(vec2(x,y)-c)*vec2(${(PAVE / 11).toFixed(4)},${(PAVE / 16).toFixed(4)});d+=(vec2(vn(u,31.),vn(u+.4,31.))-.5)*.020;float h=block(d,size,.055,id);if(h>best){best=h;tone=h1(vec2(id,17.));}}}
      return vec2(best,tone);}
    // Flagstones of three sizes: a square of two by two is one big stone, two halves, or four small ones.
    vec2 flags(vec2 u){float n=4.;vec2 p=u*n,c=floor(p),f=fract(p);float kind=h1(c+60.),id=c.x+c.y*n;vec2 cut=vec2(1.),at=f;
      if(kind<.36){float s=.42+.16*h1(c+7.);if(f.x<s){at.x=f.x/s;cut.x=s;id+=100.;}else{at.x=(f.x-s)/(1.-s);cut.x=1.-s;id+=200.;}if(h1(c+9.)<.45){float t=.5;if(f.y<t){at.y=f.y/t;id+=400.;}else{at.y=(f.y-t)/(1.-t);id+=800.;}cut.y=t;}}
      else if(kind<.72){float s=.40+.2*h1(c+8.);if(f.y<s){at.y=f.y/s;cut.y=s;id+=100.;}else{at.y=(f.y-s)/(1.-s);cut.y=1.-s;id+=200.;}}
      vec2 size=cut*${(PAVE / 8).toFixed(4)};vec2 d=(at-.5)*2.*size;d+=(vec2(vn(u,23.),vn(u+.4,23.))-.5)*.022;return vec2(block(d,size-.018,.05,id),h1(vec2(id,21.)));}
    void main(){vec2 a=setts(vUv),b=flags(vUv);float rough=(fb(vUv)-.5)*.26+(vn(vUv,120.)-.5)*.10,pit=smoothstep(.80,.95,vn(vUv,64.))*.12;
      gl_FragColor=vec4(clamp(a.x+(rough-pit)*step(.2,a.x),0.,1.),a.y,clamp(b.x+(rough*.8-pit)*step(.2,b.x),0.,1.),b.y);}`;
  // How much turf, soil, cracked earth and snow each land has.
  const MIX = { meadow: [1, .28, 0, 0], hollow: [.8, .52, 0, 0], lake: [0, .05, .1, 1], ruins: [0, .62, .58, 0], crystals: [0, .5, .42, .42], obsidian: [0, .34, .86, 0] };
  const SPARSE = { lake: .34, ruins: .5, crystals: .46, obsidian: .42 }; // Thin, dry tufts in the lands that have no meadow.

  function create({ T, renderer, world, root, floor, patch, seeded, shared, wind, time, coarse, sun, ring }) {
    const W = world.wide, D = world.deep, G = world.grid;
    const sunTo = { value: new T.Vector2(.5, .5) }, sunDir = { value: new T.Vector3(0, 1, 0) };
    // ------------------------------------------------------------ the four surfaces
    const sheet = new T.WebGLRenderTarget(coarse ? 512 : 1024, coarse ? 512 : 1024, { wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, depthBuffer: false, stencilBuffer: false, generateMipmaps: true });
    sheet.texture.anisotropy = Math.min(coarse ? 4 : 8, renderer.capabilities.getMaxAnisotropy());
    const paving = new T.WebGLRenderTarget(1024, 1024, { wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, depthBuffer: false, stencilBuffer: false, generateMipmaps: true });
    paving.texture.anisotropy = Math.min(coarse ? 6 : 12, renderer.capabilities.getMaxAnisotropy());
    function bake() { draw(sheet, SURFACES); draw(paving, PAVING); }
    function draw(sheet, SURFACES) {
      const m = new T.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: SURFACES }), q = new T.Mesh(new T.PlaneGeometry(2, 2), m), s = new T.Scene(), old = renderer.getRenderTarget(), shadows = renderer.shadowMap.autoUpdate;
      q.frustumCulled = false; s.add(q); renderer.shadowMap.autoUpdate = false; renderer.setRenderTarget(sheet); renderer.render(s, new T.Camera()); renderer.setRenderTarget(old); renderer.shadowMap.autoUpdate = shadows; m.dispose(); q.geometry.dispose();
    }
    bake(); renderer.domElement.addEventListener?.('webglcontextrestored', () => setTimeout(bake, 0));

    // ------------------------------------------------------------ maps of the world
    const r = seeded(77123), texture = (data, w, h) => { const t = new T.DataTexture(data, w, h, T.RGBAFormat); t.minFilter = t.magFilter = T.LinearFilter; t.needsUpdate = true; return t; };
    const field = n => { const g = new Float32Array(n * n); for (let i = 0; i < n * n; i++) g[i] = r(); const far = n * 100; return (x, y) => { x += far; y += far; const i = x | 0, j = y | 0, f = x - i, h = y - j, a = f * f * (3 - 2 * f), b = h * h * (3 - 2 * h), p = i % n, q = (i + 1) % n, k = j % n * n, l = (j + 1) % n * n, u = g[k + p], v = g[l + p]; return (u + (g[k + q] - u) * a) * (1 - b) + (v + (g[l + q] - v) * a) * b; }; };
    const one = field(61), two = field(53), step = (a, b, v) => { v = Math.min(1, Math.max(0, (v - a) / (b - a))); return v * v * (3 - 2 * v); };
    const N = 192, zones = world.zones, splat = new Uint8Array(N * N * 4), near = new Float64Array(6), v = new Float64Array(4), mix = zones.map(q => MIX[q.id]), yards = zones.map(q => [q.arena, q.base, Math.cos(q.base.yaw), Math.sin(q.base.yaw)]);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const x = ((i + .5) / N - .5) * W, z = ((j + .5) / N - .5) * D, k = (j * N + i) * 4; let least = 1e9, sum = 0; v[0] = v[1] = v[2] = v[3] = 0;
      for (let n = 0; n < 6; n++) { const a = zones[n].x - x, b = zones[n].z - z; least = Math.min(least, near[n] = Math.sqrt(a * a + b * b)); }
      if (world.inTown(x, z)) { v[0] = 1; v[1] = .2; sum = 1; }
      else for (let n = 0; n < 6; n++) { if (near[n] > least + 27) continue; const f = Math.exp((least - near[n]) / 5), m = mix[n]; sum += f; for (let e = 0; e < 4; e++) v[e] += f * m[e]; }
      // Worn patches: soil shows through the turf, and bare ground changes between loose and cracked.
      const worn = one(x * .085, z * .085) * .65 + two(x * .21, z * .21) * .35; v[1] *= .35 + 2.1 * step(.42, .78, worn); v[2] *= .5 + 1.1 * step(.3, .7, 1 - worn);
      for (const [a, base, c, s] of yards) { const dx = x - base.x, dz = z - base.z; if ((x - a.x) ** 2 + (z - a.z) ** 2 < (a.r + 1) ** 2 || Math.abs(dx * c - dz * s) < base.w / 2 && Math.abs(dx * s + dz * c) < base.d / 2) { v[0] = 0; v[1] = sum * .9; v[2] = sum * .3; v[3] = 0; } }
      for (let e = 0; e < 4; e++) splat[k + e] = Math.min(255, v[e] / sum * 200);
    }
    // For the grass: how high it may grow, how thick the clumps are, how dry it is.
    const open = new Uint8Array(G.width * G.height * 4), TW = Math.ceil(G.width / TILE), TH = Math.ceil(G.height / TILE), grows = new Uint8Array(TW * TH);
    // It gets short towards the beach and ends before the sand, so not one blade stands on the water.
    const hills = globalThis.SlimoHills, shore = (x, z) => { const s = world.sea.coast(x, z); return s > 62 ? 1 : step(lerp(33, 14, world.sea.rocky(x, z)), lerp(48, 26, world.sea.rocky(x, z)), s + (two(x * .15, z * .15) - .5) * 14) * (Math.hypot(x - world.sea.peak.x, z - world.sea.peak.z) < world.sea.peak.r + 3 ? 0 : 1); }, lerp = (a, b, k) => a + (b - a) * k;
    // Land and noise change slowly, so one answer serves a square of two by two metres.
    for (let z = 0; z < G.height; z += 2) for (let x = 0; x < G.width; x += 2) {
      const wx = x + 1 - G.width / 2, wz = z + 1 - G.height / 2; let v = -1, thick = 0, dry = 0;
      for (let c = 0; c < 4; c++) {
        const px = x + (c & 1), pz = z + (c >> 1); if (G.at(px + .5 - G.width / 2, pz + .5 - G.height / 2) !== G.kinds.FREE || world.sea.coast(px + .5 - G.width / 2, pz + .5 - G.height / 2) < 8 || world.castle.near(px + .5 - G.width / 2, pz + .5 - G.height / 2)) continue;
        if (v < 0) {
          thick = one(wx * .31, wz * .31) * .6 + two(wx * .12, wz * .12) * .4; dry = step(.52, .86, two(wx * .16 + 9, wz * .16)) * 255; v = 1;
          if (world.inTown(wx, wz)) v = .55; else { const q = world.landAt(wx, wz), lean = SPARSE[q.id]; if (lean) v = (wx - q.arena.x) ** 2 + (wz - q.arena.z) ** 2 < (q.arena.r + 2) ** 2 || (wx - q.base.x) ** 2 + (wz - q.base.z) ** 2 < 400 ? 0 : lean * step(.5, .66, thick); }
          thick = step(.22, .78, thick) * 255; if (!world.inTown(wx, wz)) v *= shore(wx, wz);
        }
        const k = (pz * G.width + px) * 4; open[k] = v * 255; open[k + 1] = thick; open[k + 2] = dry; open[k + 3] = 255; if (v > .03) grows[(pz / TILE | 0) * TW + (px / TILE | 0)] = 1;
      }
    }
    const splatMap = texture(splat, N, N), mask = texture(open, G.width, G.height);

    // ------------------------------------------------------------ ground
    // One light code for all: the surface's height darkens the hollows, and a second look toward the sun gives it relief.
    const look = { gfxSheet: { value: sheet.texture }, gfxSplat: { value: splatMap }, gfxSunTo: sunTo, gfxPaving: { value: paving.texture } };
    // Outside the old edge the land goes down to the sea: bare rock on the steep, sand on the beach, dark and wet where waves reach.
    const COAST = `{float sandy=smoothstep(mix(47.,20.,vCoast.y),mix(37.,9.,vCoast.y),vCoast.x+(wide-.5)*16.)*smoothstep(7.5,4.2,vShore),rim=smoothstep(64.,40.,vCoast.x),flat01=1.-vSteep;
          // Sand: soft dunes, ripples from the wind, grains, dark and smooth where the waves reach.
          float away2=length(gfxEyeAt-vec3(vAt.x,vHigh,vAt.y)),close01=smoothstep(46.,10.,away2),dry=smoothstep(.10,.75,vShore),bend=texture2D(gfxSheet,vAt*.011).g*9.+wide*2.,rip=sin(dot(vAt,vec2(.62,.78))*4.6+bend*3.)*close01*dry;
          vec3 sand=vSand*mix(.94,1.07,wide)*(1.+rip*.055)*mix(.97,1.035,h);sand*=mix(vec3(.66,.60,.55),vec3(1.),smoothstep(-.05,.62,vShore+(wide-.5)*.3));sand=mix(sand,sand*vec3(.74,1.02,1.0),smoothstep(-.1,-1.4,vShore));sand=mix(sand,vec3(.10,.34,.38)*mix(.8,1.2,wide),smoothstep(-1.6,-5.,vShore));
          // Granite: grey, with rust in the cracks and green on every ledge. High on the mountain it is nearly all green.
          vec3 rock=mix(vec3(.43,.40,.37),vec3(.50,.40,.31),wide)*mix(.55,1.35,h)*(1.+lit)*mix(1.10,.84,fract(vShore*.21+wide*.9));float up2=smoothstep(6.,16.,vShore),leafy=up2*smoothstep(.52,.70,wide+h*.22+(1.-vSteep)*.35);vec3 wood=mix(vec3(.05,.13,.03),vec3(.17,.31,.07),h*.7+wide*.4)*mix(.8,1.2,wide);rock=mix(rock,wood,leafy*.92);
          diffuseColor.rgb=mix(diffuseColor.rgb,rock,max(rim*vSteep*smoothstep(-6.,.5,vShore),up2*rim*vCoast.y*smoothstep(14.,22.,vShore)));diffuseColor.rgb=mix(diffuseColor.rgb,sand,sandy*max(flat01,smoothstep(.2,-.8,vShore)));}`;
    function surface(mat, kind) {
      return patch(mat, 'ground ' + kind, shader => {
        Object.assign(shader.uniforms, look);
        shader.vertexShader = (kind === 'land' ? 'attribute vec2 coast;attribute vec3 sand;varying vec2 vCoast;varying vec3 vSand;' : '') + 'varying vec2 vAt;varying float vSteep,vFlat,vHigh,vShore;\n' + shader.vertexShader.replace('#include <fog_vertex>', '#include <fog_vertex>\nvAt=(modelMatrix*vec4(transformed,1.)).xz;')
          .replace('#include <defaultnormal_vertex>', `#include <defaultnormal_vertex>
            vSteep=0.;vFlat=1.;vHigh=0.;vShore=9.;${kind === 'land' ? 'vCoast=coast;vSand=sand;' : ''}
            #ifdef HILLS
              vec3 hillUp=hillNormal((modelMatrix*vec4(position,1.)).xz);vSteep=smoothstep(.90,.74,hillUp.y);vFlat=smoothstep(.978,.9975,hillUp.y);vHigh=hillLift((modelMatrix*vec4(position,1.)).xz);${kind === 'land' ? 'vShore=hillRaw((modelMatrix*vec4(position,1.)).xz)+position.z+1.3;' : ''}transformedNormal=normalize((viewMatrix*vec4(normalize(vec3(hillUp.x*1.7,hillUp.y,hillUp.z*1.7)),0.)).xyz); // A little steeper for the light than it is, so the shape reads.
            #endif`);
        const blend = kind === 'land' ? `vec4 w=texture2D(gfxSplat,vAt/vec2(${W.toFixed(1)},${D.toFixed(1)})+.5)*1.275;w=mix(w,vec4(0.,.5,1.1,w.w*.35),vSteep*.85);vec4 k=w+(mix(a,b,.3)-.45)*.75*smoothstep(.0,.12,w);float top=max(max(k.x,k.y),max(k.z,k.w));k=max(k-(top-.16),0.);k/=dot(k,vec4(1.));` : kind === 'road' ? `vec4 k=vec4(0.,1.,0.,0.),wet4=texture2D(gfxSplat,vAt/vec2(${W.toFixed(1)},${D.toFixed(1)})+.5)*1.275;` : 'vec4 k=vec4(0.,.55,.45,0.);';
        shader.fragmentShader = (kind === 'land' ? 'varying vec2 vCoast;varying vec3 vSand;' : '') + 'varying vec2 vAt;varying float vSteep,vShore;uniform sampler2D gfxSheet,gfxSplat,gfxPaving;uniform vec2 gfxSunTo;\n' + shader.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
          {vec2 q=vAt*${kind === 'town' ? '.46' : '.30'};
          // Real depth: looks along your eye into the hollows, so stones stand out and hide what is behind them.
          vec3 toEye=gfxEyeAt-vec3(vAt.x,vHigh,vAt.y);float away=length(toEye),near01=smoothstep(30.,10.,away);
          ${kind === 'town' && renderer.capabilities.isWebGL2 ? `// Where there is nothing but stone, the earth under it is not looked up at all.
          float stone=smoothstep(.55,.70,texelColor.b/max(texelColor.r,.02));vec4 b=texture2D(gfxSheet,mat2(.80,.60,-.60,.80)*vAt*.077+.31),k=vec4(0.,.55,.45,0.);float h=0.,wide=dot(b,k),lit=0.;vec2 gx=dFdx(q),gy=dFdy(q);
          if(stone<1.){if(near01>.01){vec2 slide=toEye.xz/max(toEye.y,away*.30)*.030*near01,q0=q;float deep=.5;for(int i=0;i<${coarse ? 2 : 4};i++){deep=mix(deep,1.-dot(texture2DGradEXT(gfxSheet,q0-slide*deep,gx,gy),k),.65);}q=q0-slide*deep;}
            vec4 far4=texture2DGradEXT(gfxSheet,q+gfxSunTo*.018,gx,gy),a=texture2DGradEXT(gfxSheet,q,gx,gy),c=texture2DGradEXT(gfxSheet,q+gfxSunTo*.0065,gx,gy);h=dot(a,k);lit=clamp(dot(a-c,k),-.50,.62)-clamp((dot(far4,k)-h-.06)*1.5,0.,.42);}` : `
          if(near01>.01){vec4 guess=${kind === 'land' ? `texture2D(gfxSplat,vAt/vec2(${W.toFixed(1)},${D.toFixed(1)})+.5)` : kind === 'road' ? 'vec4(0.,1.,0.,0.)' : 'vec4(0.,.55,.45,0.)'};guess/=max(.01,dot(guess,vec4(1.)));vec2 slide=toEye.xz/max(toEye.y,away*.30)*${kind === 'town' ? '.030' : '.042'}*near01,q0=q;float deep=.5;for(int i=0;i<${coarse ? 2 : 4};i++){deep=mix(deep,1.-dot(texture2D(gfxSheet,q0-slide*deep),guess),.65);}q=q0-slide*deep;}
          vec4 far4=texture2D(gfxSheet,q+gfxSunTo*.018),a=texture2D(gfxSheet,q),b=texture2D(gfxSheet,mat2(.80,.60,-.60,.80)*vAt*.077+.31),c=texture2D(gfxSheet,q+gfxSunTo*.0065);
          ${blend}
          float h=dot(a,k),wide=dot(b,k),lit=clamp(dot(a-c,k)*${kind === 'town' ? '1.0' : '1.75'},-.50,.62)-clamp((dot(far4,k)-h-.06)*1.5,0.,.42);`}
          ${kind === 'land' ? `diffuseColor.rgb=texelColor.rgb;float green=clamp((texelColor.g-max(texelColor.r,texelColor.b))*9.,0.,1.),tone=dot(texelColor.rgb,vec3(.3,.6,.1));
          diffuseColor.rgb=mix(diffuseColor.rgb*mix(vec3(1.),mix(vec3(.80,1.10,.58),vec3(1.30,1.42,.74),h),green*k.x),tone*vec3(1.50,1.02,.60),k.y*green*.85);
          diffuseColor.rgb*=mix(mix(.50,1.62,h),mix(.86,1.16,h),k.w)*mix(.82,1.20,wide)*(1.+lit*(1.-k.w*.5))*(1.+.28*k.x);diffuseColor.rgb=mix(diffuseColor.rgb,min(diffuseColor.rgb*.74,vec3(.60,.66,.74)),clamp(k.w*1.2,0.,1.));/* Snow keeps its shapes in the sun. */${COAST}/*pool*/` : kind === 'road' ? `diffuseColor.rgb*=mix(.50,1.55,h)*mix(.80,1.22,wide)*(1.+lit*1.2);diffuseColor.a=smoothstep(.22,.78,diffuseColor.a+(h-.45)*.60+(wide-.5)*.55);/*pool*/` : `
          // The painted map only says where stone lies and how it is tinted. Stone is grey there, earth is brown.
          ${renderer.capabilities.isWebGL2 ? 'float market=' : 'float stone=smoothstep(.55,.70,texelColor.b/max(texelColor.r,.02)),market='}smoothstep(.25,-.25,max(abs(vAt.x)-25.6,abs(vAt.y)-25.2))*smoothstep(12.1,12.4,length(vAt));
          vec2 u1=vAt*${(1 / PAVE).toFixed(5)},toward=gfxSunTo*.0042;u1-=toEye.xz/max(toEye.y,away*.35)*.0016*near01;
          vec4 s0=texture2D(gfxPaving,u1),s1=texture2D(gfxPaving,u1+toward),s2=texture2D(gfxPaving,u1+toward*3.);
          float hs=mix(s0.r,s0.b,market),id=mix(s0.g,s0.a,market),relief=clamp((hs-mix(s1.r,s1.b,market))*1.1,-.34,.40),shade01=clamp((mix(s2.r,s2.b,market)-hs-.05)*.7,0.,.30);
          float joint=smoothstep(.16,.52,hs),moss=smoothstep(.50,.74,texture2D(gfxSheet,vAt*.031+.2).g)*(1.-market*.7);
          vec3 rock=texelColor.rgb*mix(vec3(.74,.76,.82),vec3(1.10,1.05,.95),id)*mix(.88,1.10,hs)*mix(.90,1.10,wide)*(1.+relief-shade01);
          vec3 gap=mix(texelColor.rgb*vec3(.50,.45,.38),vec3(.11,.16,.055),moss*.7);
          vec3 earth=diffuseColor.rgb*mix(.74,1.24,h)*mix(.86,1.14,wide)*(1.+lit);
          diffuseColor.rgb=mix(earth,mix(gap,rock,joint),stone);h=mix(h,hs,stone);/*pool*/`}}`);
        // Burnt land round the city in the tale of slimo-tale.js: grey, and glassy in the middle.
        if (globalThis.SlimoRuins) { shader.uniforms.uDead = SlimoRuins.dead; shader.fragmentShader = 'uniform float uDead;\n' + shader.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nif(uDead>0.){float a9=atan(vAt.y,vAt.x),l9=length(vAt)+sin(a9*9.)*7.+sin(a9*23.)*4.,d9=uDead*smoothstep(190.,86.,l9);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.3,.5,.2)))*vec3(.58,.49,.42),d9);}'); }
        globalThis.SlimoWeather?.puddles(shader, { land: 'clamp(1.-k.x*1.3-k.w*2.-vSteep*4.,0.,1.)', road: `mix(smoothstep(.55,.95,diffuseColor.a),1.,clamp(1.-wet4.x*1.3,0.,1.))*smoothstep(.85,.5,wet4.w)`, town: '1.' }[kind]);
      });
    }
    const parts = {}; root.traverse(o => { const k = o.material?.userData?.ground; if (k) { parts[k] = o; if (!o.material.gfxGround) { o.material.gfxGround = true; if (k !== 'land') surface(o.material, k); } } });
    // The painted lands lay on a second ground that they hid. Now there is one ground, solid, drawn after all that covers it.
    let painted = floor.material.map;
    if (parts.land) { painted = parts.land.material.map; parts.land.visible = false; const m = new T.MeshLambertMaterial({ color: 0xffffff, map: painted }); surface(m, 'land'); floor.material = m; if (globalThis.SlimoHills?.can && floor.geometry.parameters?.widthSegments > 1) SlimoHills.tile(floor); }

    // ------------------------------------------------------------ blades
    const COUNT = coarse ? 840 : 1150, blades = [], R1 = { value: coarse ? 12 : 16 }, R2 = { value: coarse ? 34 : 50 }, dens = { value: 1 };
    // Blades stand in tufts and lean away from the middle of their tuft.
    for (let i = 0; i < COUNT;) { const cx = r(), cz = r(), n = 3 + Math.floor(r() * 7), size = .05 + r() * .13, tall = .72 + r() * .5; for (let j = 0; j < n && i < COUNT; j++, i++) { const a = r() * 6.2832, d = Math.sqrt(r()) * size / TILE * 1.6; blades.push([(cx + Math.cos(a) * d + 1) % 1, (cz + Math.sin(a) * d + 1) % 1, r(), a + (r() - .5) * 1.6, tall * (.72 + r() * .5), r()]); } }
    for (let i = COUNT - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [blades[i], blades[j]] = [blades[j], blades[i]]; }
    function tuft(count, rows) { // rows: heights along a blade; the last one is the tip.
      const g = new T.InstancedBufferGeometry(), per = rows.length * 2 - 1, pos = new Float32Array(count * per * 3), seed = new Float32Array(count * per * 4), more = new Float32Array(count * per * 2), index = [];
      for (let b = 0; b < count; b++) { const [x, z, q, turn, tall, hue] = blades[b]; for (let v = 0; v < per; v++) { const o = b * per + v, tip = v === per - 1, t = rows[v >> 1]; pos.set([tip ? 0 : v % 2 ? 1 : -1, t, (b + .5) / COUNT], o * 3); seed.set([x, z, q, turn], o * 4); more.set([tall, hue], o * 2); } for (let k = 0; k < rows.length - 1; k++) { const o = b * per + k * 2; if (k === rows.length - 2) index.push(o, o + 1, o + 2); else index.push(o, o + 1, o + 2, o + 2, o + 1, o + 3); } }
      g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(count * per * 3).map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setAttribute('seed', new T.BufferAttribute(seed, 4)); g.setAttribute('more', new T.BufferAttribute(more, 2)); g.setIndex(index);
      const tiles = new T.InstancedBufferAttribute(new Float32Array(600 * 3), 3); tiles.setUsage(T.DynamicDrawUsage); g.setAttribute('tile', tiles); g.instanceCount = 0; g.userData = { each: index.length / count, count, tiles }; return g;
    }
    const groundMap = { value: painted }, maskMap = { value: mask }, area = { value: new T.Vector4(0, 0, G.width, G.height) }, paintArea = { value: new T.Vector4(0, 0, W, D) }, MAIN = { x: 0, z: 0, w: G.width, h: G.height, tw: TW, th: TH, grows }, isles = globalThis.SlimoIsleGrass?.create(T, world); let field1 = MAIN;
    const ringOn = { value: 0 }, trim = { value: new T.Vector4(0, 0, 1, 0) }, eye = { value: new T.Vector3() }, push = { value: [0, 1, 2, 3].map(() => new T.Vector4(0, 0, 1, 0)) };
    const mat = patch(new T.MeshLambertMaterial({ color: 0xffffff, side: T.DoubleSide }), 'blades', shader => {
      Object.assign(shader.uniforms, { gfxTime: time, gfxPush: push, gfxGround: groundMap, gfxMask: maskMap, gfxRing: ringOn, gfxTrim: trim, windVector: wind, gfxNear: R1, gfxFar: R2, gfxDens: dens, gfxSunDir: sunDir, gfxEye: eye, gfxArea: area, gfxPaint: paintArea, uDead: globalThis.SlimoRuins?.dead || { value: 0 } }); // The engine gives this material no camera position.
      shader.vertexShader = `attribute vec4 seed;attribute vec2 more;attribute vec3 tile;uniform float uDead,gfxTime,gfxRing,gfxNear,gfxFar,gfxDens;uniform vec4 gfxPush[4],gfxTrim;uniform vec2 windVector;uniform vec3 gfxSunDir,gfxEye;uniform vec4 gfxArea,gfxPaint;uniform sampler2D gfxMask,gfxGround;varying vec3 vCol;varying vec3 vBlade;\n` + shader.vertexShader.replace('#include <begin_vertex>', `
        // The same tile is turned four ways, so it never looks repeated.
        vec2 at=seed.xy-.5;float spin=seed.w+tile.z*1.5708;if(tile.z>2.5)at=vec2(at.y,-at.x);else if(tile.z>1.5)at=-at;else if(tile.z>.5)at=vec2(-at.y,at.x);at=tile.xy+at*${TILE.toFixed(1)};
        float far=distance(at,gfxEye.xz),rank=position.z;
        float keep=far<gfxNear?mix(1.,${FAR},smoothstep(gfxNear*.4,gfxNear,far)):mix(${FAR},.09,clamp((far-gfxNear)/(gfxFar-gfxNear),0.,1.));
        vec4 land=texture2D(gfxMask,(at-gfxArea.xy)/gfxArea.zw+.5);
        float tall=(.30+land.g*.46)*more.x/max(.3,land.a)*smoothstep(keep,keep*.72,rank)*(1.-smoothstep(gfxFar*.74,gfxFar,far))*smoothstep(.04,.75,land.r)*step(seed.z*.5,land.r);
        tall*=mix(1.,smoothstep(${ring.radius.toFixed(1)}-.2,${ring.radius.toFixed(1)}+1.2,length(at-vec2(${ring.x.toFixed(1)},${ring.z.toFixed(1)}))),gfxRing);
        tall*=mix(1.,mix(.20,1.,smoothstep(gfxTrim.z*.55,gfxTrim.z,distance(at,gfxTrim.xy))),gfxTrim.w); // Short grass where a film is played.
        // Two long waves run with the wind, one slow and wide, one quick and narrow. Each blade adds its own small shiver.
        float run=dot(at,windVector),cross=dot(at,vec2(-windVector.y,windVector.x));float swell=sin(run*.30-gfxTime*1.7+sin(cross*.17+gfxTime*.2)*1.1),ripple=sin(run*.85-gfxTime*3.1+cross*.22);
        vec2 lean=vec2(cos(spin),sin(spin)),side=vec2(-lean.y,lean.x);
        vec2 bend=(lean*(.28+.5*seed.z)+windVector*(.16+.26*swell+.10*ripple)+vec2(sin(gfxTime*4.+seed.x*40.),cos(gfxTime*3.4+seed.y*40.))*.04)*tall;
        for(int i=0;i<4;i++){vec2 q=at-gfxPush[i].xy;float d=length(q),near=smoothstep(gfxPush[i].z,gfxPush[i].z*.25,d)*gfxPush[i].w;bend+=q/max(d,.1)*near*.6;tall*=mix(1.,.5,min(1.,near)*smoothstep(gfxPush[i].z*.7,0.,d));}
        float t=position.y,w=(.015+.013*seed.z)*(1.-t*t*.5)*(.78/sqrt(keep*gfxDens)+far*.034)*step(.02,tall);
        float over=min(1.,dot(bend,bend)/max(tall*tall,.001));
        vec3 transformed=vec3(at.x+side.x*position.x*w+bend.x*pow(t,1.7),tall*t*(1.-.30*over*t)-.012,at.y+side.y*position.x*w+bend.y*pow(t,1.7));
        // Colour: the ground it grows from, dark and cool at the root, fresh in the middle, paler at the tip. Some blades are dry.
        vec3 gr=pow(texture2D(gfxGround,vec2((at.x-gfxPaint.x)/gfxPaint.z+.5,.5-(at.y-gfxPaint.y)/gfxPaint.w)).rgb,vec3(2.2));float green=clamp((gr.g-max(gr.r,gr.b))*9.,0.,1.),tone=dot(gr,vec3(.3,.6,.1));
        vec3 fresh=gr*mix(vec3(.86,1.34,.52),vec3(1.46,1.66,.60),more.y),dry=mix(mix(gr*2.2,vec3(tone)*2.4,.30)*mix(vec3(1.,.96,1.04),vec3(1.22,1.02,1.12),more.y),tone*mix(vec3(1.70,1.36,.50),vec3(2.05,1.76,.78),more.y),max(green,clamp((gr.r-gr.b)*9.,0.,1.))); /* Dry tufts take the colour of their land: straw on clay, violet on violet, frost on snow. */
        float straw=mix(.35,max(step(.94,more.y)*.6,land.b*step(.6,more.y)*.6),green);fresh=mix(fresh,dry,straw*smoothstep(.1,.8,t+.2));
        vCol=mix(fresh*mix(vec3(.30,.36,.34),vec3(.62),1.-green),fresh*mix(1.1,1.75,t),smoothstep(0.,.62,t))*(.90+.20*smoothstep(.3,1.,swell)*t);if(uDead>0.){float d9=uDead*smoothstep(180.,92.,length(at));vCol=mix(vCol,vec3(dot(vCol,vec3(.3,.5,.2)))*mix(vec3(.62,.50,.38),vec3(.95,.78,.55),t),d9);}
        // How the flat of the blade meets the sun, and how much sun comes through it toward you.
        vec3 flatOn=normalize(vec3(lean.x,.55+over*.6,lean.y)),eyeTo=normalize(gfxEye-transformed);float face=abs(dot(flatOn,gfxSunDir));
        vBlade=vec3(position.x,.80+.34*face,pow(max(0.,dot(-eyeTo,gfxSunDir)),3.)*.9*t+pow(max(0.,dot(reflect(-gfxSunDir,flatOn),eyeTo)),14.)*.55*t);`);
      shader.fragmentShader = 'varying vec3 vCol;varying vec3 vBlade;\n' + shader.fragmentShader.replace('#include <color_fragment>', 'diffuseColor.rgb=vCol*vBlade.y*(1.+vBlade.x*.16)*(1.-.16*smoothstep(.35,0.,abs(vBlade.x)));diffuseColor.a=0.;')
        .replace('#include <envmap_fragment>', 'outgoingLight+=reflectedLight.directDiffuse*vBlade.z*vec3(1.15,1.1,.55);\n#include <envmap_fragment>');
      // Both faces of a blade catch the same light.
      shader.vertexShader = shader.vertexShader.replace('#include <lights_lambert_vertex>', '#include <lights_lambert_vertex>\n#ifdef DOUBLE_SIDED\nvLightBack=vLightFront;vIndirectBack=vIndirectFront;\n#endif');
    });
    const group = new T.Group(); group.name = 'grass'; root.add(group);
    const rings = [tuft(COUNT, [0, .34, .68, 1]), tuft(Math.ceil(COUNT * FAR), [0, .5, 1]), tuft(Math.ceil(COUNT * LAST), [0, 1])].map(g => { const m = new T.Mesh(g, mat); m.frustumCulled = false; m.receiveShadow = true; group.add(m); return m; });
    const tufts = []; root.traverse(o => { if (o.userData.tuft) tufts.push(o); });

    // ------------------------------------------------------------ every frame: which tiles are in sight
    const cone = new T.Frustum(), view = new T.Matrix4(), ball = new T.Sphere(new T.Vector3(), TILE * .78), found = [[], [], []], stats = { tiles: 0, blades: 0 };
    function update(camera, quality, ease, duel) {
      const on = quality > 0; group.visible = on; for (const o of tufts) o.visible = !on; if (!on) return;
      ringOn.value = duel ? 1 : 0; eye.value.copy(camera.position); sunDir.value.copy(sun.position).sub(sun.target.position).normalize(); sunTo.value.set(sunDir.value.x, sunDir.value.z).normalize();
      const more = globalThis.SlimoGfx?.get('ggrass', 1) ?? 1, share = Math.min(1, [0, .66, 1][quality] * (ease > 1 ? .55 : ease ? .8 : 1) * more); dens.value = share; const reach = R2.value = (coarse ? 34 : 50) * (.5 + .5 * more) * (quality > 1 ? 1 : .85) * (ease > 1 ? .75 : 1), near = R1.value, x = camera.position.x, z = camera.position.z, mid = near + (reach - near) * (FAR - LAST) / (FAR - .09);
      camera.updateMatrixWorld(); cone.setFromProjectionMatrix(view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); for (const f of found) f.length = 0;
      // On an island the same blades stand in a window of its own ground (slimo-isle-grass.js).
      const own = isles?.at(x, z), F = own || MAIN; if (own ? field1 !== own : field1 !== MAIN) { field1 = F; maskMap.value = own ? own.maskMap : mask; groundMap.value = own ? own.paintMap : painted; if (own) { area.value.set(own.x, own.z, isles.SIZE, isles.SIZE); paintArea.value.copy(area.value); } else { area.value.set(0, 0, G.width, G.height); paintArea.value.set(0, 0, W, D); } }
      const FW = own ? isles.SIZE : G.width, FH = own ? isles.SIZE : G.height, X0 = F.x - FW / 2, Z0 = F.z - FH / 2, i0 = Math.max(0, Math.floor((x - reach - X0) / TILE)), i1 = Math.min(F.tw - 1, Math.floor((x + reach - X0) / TILE)), j0 = Math.max(0, Math.floor((z - reach - Z0) / TILE)), j1 = Math.min(F.th - 1, Math.floor((z + reach - Z0) / TILE)), ti = Math.round(X0 / TILE), tj = Math.round(Z0 / TILE);
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        if (!F.grows[j * F.tw + i]) continue; const cx = X0 + (i + .5) * TILE, cz = Z0 + (j + .5) * TILE, gap = Math.hypot(cx - x, cz - z) - TILE * .71; if (gap > reach) continue; const a = own ? i + ti + 4000 : i, b = own ? j + tj + 4000 : j;
        ball.center.set(cx, .3, cz); if (!cone.intersectsSphere(ball)) continue; found[gap < near ? 0 : gap < mid ? 1 : 2].push([gap, cx, cz, (a * 7 + b * 13 + (a * b) % 5) % 4]);
      }
      stats.tiles = stats.blades = 0;
      rings.forEach((m, k) => { const list = found[k].sort((a, b) => a[0] - b[0]), g = m.geometry, { tiles, each, count } = g.userData, n = Math.min(list.length, 600); for (let i = 0; i < n; i++) tiles.array.set([list[i][1], list[i][2], list[i][3]], i * 3); tiles.updateRange.count = n * 3; tiles.needsUpdate = n > 0; g.instanceCount = n; m.visible = n > 0; const shown = Math.round(count * share); g.setDrawRange(0, shown * each); stats.tiles += n; stats.blades += n * shown; });
    }
    return { update, push, trim, stats, rings, group };
  }
  return { create, MIX, SURFACES };
})();
