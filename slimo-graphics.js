'use strict';
// Look of the game: reflections, surface detail, jelly, grass, flames and the
// final image (contact shadows, light shafts, glow, colour grade, smoothing).
// Loads after slimo-game.js. Quality 0, or a browser without WebGL 2, skips the
// image passes and draws the scene directly.
const SlimoGraphics = (() => {
  const gl2 = renderer.capabilities.isWebGL2;
  const glsl = { time: { value: 0 } };
  const noiseCode = 'float gh(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float gn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(gh(i),gh(i+vec2(1,0)),f.x),mix(gh(i+vec2(0,1)),gh(i+1.),f.x),f.y);}float gf(vec2 p){return gn(p)*.55+gn(p*2.1+3.7)*.28+gn(p*4.3+9.1)*.17;}\n';
  function patch(mat, key, change) {
    const before = mat.onBeforeCompile, old = before.toString();
    mat.onBeforeCompile = (shader, r) => { before.call(mat, shader, r); change(shader); };
    const label = key + old + (mat.gfxKey || ''); mat.gfxKey = label;
    mat.customProgramCacheKey = () => label;
    mat.needsUpdate = true;
    return mat;
  }
  const worldVertex = shader => {
    if (shader.vertexShader.includes('vGfxWorld')) return;
    shader.vertexShader = 'varying vec3 vGfxWorld;\n' + shader.vertexShader.replace('#include <fog_vertex>', `#include <fog_vertex>
      vec4 gfxWorld=vec4(transformed,1.);
      #ifdef USE_INSTANCING
        gfxWorld=instanceMatrix*gfxWorld;
      #endif
      vGfxWorld=(modelMatrix*gfxWorld).xyz;`);
    shader.fragmentShader = 'varying vec3 vGfxWorld;\n' + shader.fragmentShader;
  };

  // ------------------------------------------------------------ surface detail
  // One tiling texture holds fine relief (rg), cavities (b) and mottling (a).
  const makeDetail = cracked => {
    const N = 256, height = new Float32Array(N * N), tone = new Float32Array(N * N), r = seeded(51877);
    const grid = cells => { const g = Float32Array.from({ length: cells * cells }, () => r()); return (x, y) => { const u = x / N * cells, v = y / N * cells, i = Math.floor(u), j = Math.floor(v), f = u - i, h = v - j, a = f * f * (3 - 2 * f), b = h * h * (3 - 2 * h), at = (p, q) => g[(q % cells) * cells + p % cells]; return lerp(lerp(at(i, j), at(i + 1, j), a), lerp(at(i, j + 1), at(i + 1, j + 1), a), b); }; };
    const octaves = [[8, .5], [16, .3], [32, .22], [64, .16], [128, .1]].map(([c, w]) => [grid(c), w]), wide = grid(5), vein = grid(9);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      let h = 0; for (const [f, w] of octaves) h += f(x, y) * w;
      const crack = cracked ? Math.abs(vein(x, y) - .5) : 1; h -= smooth(.035, 0, crack) * .34; // Reversed edges give thin grooves.
      if (crack < .03) h -= (.03 - crack) * 9;
      height[y * N + x] = h; tone[y * N + x] = wide(x, y) * .65 + octaves[2][0](x, y) * .35;
    }
    const out = new Uint8Array(N * N * 4), at = (x, y) => height[((y + N) % N) * N + (x + N) % N];
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const k = (y * N + x) * 4, mean = (at(x - 3, y) + at(x + 3, y) + at(x, y - 3) + at(x, y + 3)) / 4;
      out[k] = clamp(128 + (at(x - 1, y) - at(x + 1, y)) * 420, 0, 255); out[k + 1] = clamp(128 + (at(x, y - 1) - at(x, y + 1)) * 420, 0, 255);
      out[k + 2] = clamp(205 + (at(x, y) - mean) * 560, 0, 255); out[k + 3] = tone[y * N + x] * 255;
    }
    const t = new T.DataTexture(out, N, N, T.RGBAFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); t.needsUpdate = true; return t;
  };
  const detail = makeDetail(true), soil = makeDetail(false);
  function rough(mat, scale = .32, relief = .55, env = .2, tex = detail) {
    if (!mat?.isMeshStandardMaterial || mat.gfxRough) return mat;
    mat.gfxRough = true; mat.envMapIntensity = env;
    return patch(mat, 'rough' + scale + '|' + relief, shader => {
      worldVertex(shader); shader.uniforms.gfxDetail = { value: tex };
      shader.fragmentShader = 'uniform sampler2D gfxDetail;\n' + shader.fragmentShader.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        vec3 gfxN=inverseTransformDirection(normal,viewMatrix),gfxA=abs(gfxN);
        vec2 gfxUv;vec3 gfxT,gfxB;
        if(gfxA.y>max(gfxA.x,gfxA.z)){gfxUv=vGfxWorld.xz;gfxT=vec3(1,0,0);gfxB=vec3(0,0,1);}
        else if(gfxA.x>gfxA.z){gfxUv=vGfxWorld.zy;gfxT=vec3(0,0,1);gfxB=vec3(0,1,0);}
        else{gfxUv=vGfxWorld.xy;gfxT=vec3(1,0,0);gfxB=vec3(0,1,0);}
        vec4 gfxS=texture2D(gfxDetail,gfxUv*${scale.toFixed(3)}),gfxL=texture2D(gfxDetail,gfxUv*${(scale * .21).toFixed(3)}+.37);
        vec2 gfxD=(gfxS.rg-.5)*1.3+(gfxL.rg-.5)*.9;
        gfxN=normalize(gfxN+(gfxT*gfxD.x+gfxB*gfxD.y)*${relief.toFixed(3)});normal=normalize((viewMatrix*vec4(gfxN,0.)).xyz);
        diffuseColor.rgb*=mix(.62,1.12,gfxS.b)*mix(.80,1.20,gfxL.a);
        roughnessFactor=clamp(roughnessFactor*mix(1.1,.82,gfxS.a),.04,1.);`);
    });
  }

  // ------------------------------------------------------------ reflections of the sky
  const pmrem = new T.PMREMGenerator(renderer), envScene = new T.Scene(), envCache = {};
  const envMat = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, toneMapped: false,
    uniforms: { low: { value: new T.Color() }, high: { value: new T.Color() }, floor: { value: new T.Color() }, glow: { value: new T.Color() }, sunAt: { value: new T.Vector3() }, power: { value: 9 } },
    vertexShader: 'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 vD;uniform vec3 low,high,floor,glow,sunAt;uniform float power;void main(){vec3 d=normalize(vD);
      vec3 c=d.y>0.?mix(low,high,smoothstep(0.,.65,d.y)):mix(low,floor*1.15,smoothstep(0.,-.85,d.y));
      float s=max(0.,dot(d,sunAt));c+=glow*(pow(s,380.)*power*4.+pow(s,22.)*.8);
      // One broad, soft sky light. Hard-edged panels left dark bands on the jelly.
      float az=atan(d.z,d.x);c+=mix(low,vec3(1.),.6)*exp(-pow((d.y-.62)/.34,2.))*(.35+.25*cos(az*2.+.8));
      gl_FragColor=vec4(c,1.);
      #include <encodings_fragment>
      }` });
  envScene.add(new T.Mesh(new T.SphereGeometry(10, 32, 20), envMat));
  const skies = { meadow: [0xd5ead0, 0x3f93c9, 0x50703c, 0xfff0c8], rome: [0xe08a5c, 0x3a3263, 0x80503c, 0xffb066] };
  function environmentFor(name) {
    const theme = SlimoArenas.themes[name], c = theme ? [theme.sky[0], theme.sky[1], theme.stone[1], theme.sun[0]] : skies[name] || skies.rome;
    if (!envCache[name]) {
      ['low', 'high', 'floor', 'glow'].forEach((id, i) => envMat.uniforms[id].value.setHex(c[i]).convertSRGBToLinear());
      envMat.uniforms.sunAt.value.copy(name === 'meadow' ? meadowSun : romanSun).normalize();
      envMat.uniforms.power.value = name === 'midnight' ? 5 : 9;
      envCache[name] = pmrem.fromScene(envScene, .012, .1, 40).texture;
    }
    return envCache[name];
  }

  // ------------------------------------------------------------ floors
  const mirrorMatrix = { value: new T.Matrix4() }, mirrorMap = { value: null }, mirrorOn = { value: 0 };
  function floor(mat, name) {
    if (mat.gfxFloor) return; mat.gfxFloor = true;
    const shine = { frost: [.62, .05], midnight: [.5, .035], candy: [.26, .02] }[name];
    rough(mat, name === 'frost' ? .16 : .42, name === 'frost' ? .07 : name === 'candy' ? .1 : name === 'midnight' ? .12 : .75, shine ? .5 : .16, name === 'volcano' ? detail : soil);
    if (name === 'frost') { mat.roughness = .16; } if (name === 'midnight') mat.roughness = .3; if (name === 'candy') mat.roughness = .34;
    if (name === 'volcano') patch(mat, 'lava', shader => {
      shader.uniforms.gfxTime = glsl.time;
      shader.fragmentShader = 'uniform float gfxTime;\n' + noiseCode + shader.fragmentShader.replace('#include <emissivemap_fragment>', `
        vec2 lp=vGfxWorld.xz*.42;float flow=gf(lp+vec2(gfxTime*.10,-gfxTime*.07)+gf(lp*1.7-gfxTime*.06)*1.3);
        vec4 hot=texture2D(emissiveMap,vUv+(vec2(flow)-.5)*.0016);float heat=max(hot.r,hot.g*1.4);
        float pulse=mix(.35,1.75,smoothstep(.28,.72,flow));
        totalEmissiveRadiance*=mix(vec3(1.,.13,.02),vec3(1.,.5,.12),clamp(heat*pulse-.45,0.,1.))*heat*heat*pulse*1.35;
        // Glow spilling on to the rock beside each crack.
        totalEmissiveRadiance+=vec3(1.,.16,.03)*texture2D(emissiveMap,vUv,4.).r*.3*pulse;`);
    });
    if (name === 'midnight') patch(mat, 'stars', shader => {
      shader.uniforms.gfxTime = glsl.time;
      shader.fragmentShader = 'uniform float gfxTime;\n' + noiseCode + shader.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance*=.75+1.5*pow(gn(vGfxWorld.xz*1.3+gfxTime*.35),2.);`);
    });
    if (shine) patch(mat, 'mirror' + name, shader => {
      Object.assign(shader.uniforms, { gfxMirror: mirrorMap, gfxMirrorMatrix: mirrorMatrix, gfxMirrorOn: mirrorOn });
      shader.fragmentShader = 'uniform sampler2D gfxMirror;uniform mat4 gfxMirrorMatrix;uniform float gfxMirrorOn;\n' + shader.fragmentShader.replace('#include <encodings_fragment>', `#include <encodings_fragment>
        if(gfxMirrorOn>0.){vec4 mp=gfxMirrorMatrix*vec4(vGfxWorld,1.);vec2 mu=mp.xy/mp.w+(gfxD)*${shine[1].toFixed(3)};
          float far=clamp(length(vViewPosition)*.035,0.,1.);vec2 st=vec2(.0016,.0042)*(1.+far*2.);
          vec3 mc=texture2D(gfxMirror,mu).rgb*.36+(texture2D(gfxMirror,mu+st).rgb+texture2D(gfxMirror,mu-st).rgb+texture2D(gfxMirror,mu+vec2(st.x,-st.y)).rgb+texture2D(gfxMirror,mu+vec2(-st.x,st.y)).rgb)*.16;
          float fr=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),2.2);
          gl_FragColor.rgb=mix(gl_FragColor.rgb,mc,gfxMirrorOn*${shine[0].toFixed(2)}*(.34+.66*fr)*(1.-far*.35));}`);
    });
  }
  const mirrorTarget = { t: null }, mirrorCam = new T.PerspectiveCamera(), upAxis = new T.Vector3(0, 1, 0), look = new T.Vector3(), bias = new T.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1);
  const MIRROR_LAYER = 2;
  function drawMirror(full) {
    const w = Math.max(2, size.x >> 1), h = Math.max(2, size.y >> 1);
    if (!mirrorTarget.t || mirrorTarget.t.width !== w || mirrorTarget.t.height !== h) { mirrorTarget.t?.dispose(); mirrorTarget.t = new T.WebGLRenderTarget(w, h, { minFilter: T.LinearFilter, magFilter: T.LinearFilter }); mirrorTarget.t.texture.encoding = T.sRGBEncoding; }
    camera.getWorldDirection(look); mirrorCam.position.copy(camera.position); mirrorCam.position.y *= -1;
    mirrorCam.up.copy(upAxis).applyQuaternion(camera.quaternion); mirrorCam.up.y *= -1;
    look.y *= -1; look.add(mirrorCam.position); mirrorCam.lookAt(look);
    mirrorCam.near = camera.near; mirrorCam.far = camera.far; mirrorCam.projectionMatrix.copy(camera.projectionMatrix); mirrorCam.projectionMatrixInverse.copy(camera.projectionMatrixInverse); mirrorCam.updateMatrixWorld();
    mirrorCam.layers.mask = full ? 1 | 1 << MIRROR_LAYER : 1 << MIRROR_LAYER;
    mirrorMatrix.value.copy(bias).multiply(mirrorCam.projectionMatrix).multiply(mirrorCam.matrixWorldInverse);
    const hidden = [sand, ground, ...fighters.map(m => m.shadow)].filter(o => o.visible); for (const o of hidden) o.visible = false;
    mirrorMap.value = null; mirrorOn.value = 0;
    renderer.setRenderTarget(mirrorTarget.t); renderer.autoClear = true; renderer.render(scene, mirrorCam);
    for (const o of hidden) o.visible = true;
    mirrorMap.value = mirrorTarget.t.texture; mirrorOn.value = 1;
  }

  // ------------------------------------------------------------ flames
  const flameMat = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false, side: T.DoubleSide,
    uniforms: { time: glsl.time, deep: { value: new T.Color(0xf75b32) }, mid: { value: new T.Color(0xff984d) }, core: { value: new T.Color(0xffe9b0) } },
    vertexShader: `varying vec2 vU;varying float vP;void main(){vU=uv;vec4 o=instanceMatrix*vec4(0.,0.,0.,1.);vP=o.x*3.1+o.z*1.7;vec4 v=viewMatrix*modelMatrix*o;vec3 up=(viewMatrix*vec4(0.,1.,0.,0.)).xyz;
      v.xyz+=vec3(1.,0.,0.)*position.x*1.75+normalize(up)*(position.y+.5)*2.7;gl_Position=projectionMatrix*v;}`,
    fragmentShader: noiseCode + `varying vec2 vU;varying float vP;uniform float time;uniform vec3 deep,mid,core;void main(){vec2 p=vec2((vU.x-.5)*2.,vU.y);
      float t=time*1.6+vP;p.x+=(gf(vec2(p.x*1.5+vP,p.y*2.2-t*1.5))-.5)*p.y*1.5;
      float body=1.-abs(p.x)*(1.35+p.y*2.1);body*=smoothstep(0.,.1,p.y);body-=p.y*.72;body+=(gf(vec2(p.x*3.+vP,p.y*3.6-t*2.5))-.46)*(.35+p.y*1.4);
      float a=smoothstep(.02,.42,body);vec3 c=mix(deep,mid,smoothstep(.1,.45,body));c=mix(c,core,smoothstep(.4,.8,body));
      gl_FragColor=vec4(c*a*.82,a);}` });
  const flames = new T.InstancedMesh(new T.PlaneGeometry(1, 1), flameMat, torches.length);
  torches.forEach(({ leaves, glow }, i) => {
    tempObject.position.set(glow.position.x, 3.12, glow.position.z); tempObject.rotation.set(0, 0, 0); tempObject.scale.setScalar(1); tempObject.updateMatrix(); flames.setMatrixAt(i, tempObject.matrix);
    for (const leaf of leaves) leaf.visible = false;
  });
  flames.frustumCulled = false; scene.add(flames);
  const sparkLight = new T.PointLight(0xffc27a, 0, 17, 1.6); sparkLight.position.set(0, 2, 0); scene.add(sparkLight);
  let sparkPower = 0;

  // ------------------------------------------------------------ crowd of little slimes
  {
    const body = new T.LatheGeometry([[0, -.5], [.5, -.47], [.63, -.3], [.6, -.02], [.47, .28], [.26, .5], [0, .58]].map(([x, y]) => new T.Vector2(x, y)), 12);
    const crowdBody = romanSet.find(o => o.isInstancedMesh && o.material === crowdMat && o.count === spectators.length && o.geometry.type === 'CylinderGeometry');
    const crowdEyes = romanSet.find(o => o.isInstancedMesh && o.material === crowdMat && o !== crowdBody);
    crowdBody.geometry = body; crowdMat.roughness = .34; crowdMat.envMapIntensity = .3;
    const one = new T.SphereGeometry(1, 7, 5), pos = [], norm = [], index = [];
    for (const [k, s] of [-1, 1].entries()) { const p = one.attributes.position, n = one.attributes.normal; for (let i = 0; i < p.count; i++) { pos.push(p.getX(i) * .42 + s * .85, p.getY(i) * .62 - 1.25, p.getZ(i) * .3 - 1.5); norm.push(n.getX(i), n.getY(i), n.getZ(i)); } for (const v of one.index.array) index.push(v + k * p.count); }
    const eyes = new T.BufferGeometry(); eyes.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); eyes.setAttribute('normal', new T.Float32BufferAttribute(norm, 3)); eyes.setIndex(index);
    const eyeMat = standard(0x120c18, { roughness: .2 }); eyeMat.onBeforeCompile = crowdMat.onBeforeCompile; eyeMat.customProgramCacheKey = () => 'crowd-eyes'; eyeMat.envMapIntensity = .6;
    crowdEyes.geometry = eyes; crowdEyes.material = eyeMat;
  }

  // ------------------------------------------------------------ meadow: leaves and grass
  {
    const leafTex = texture(256, 256, c => {
      c.fillStyle = '#000'; c.fillRect(0, 0, 256, 256); const r = seeded(3391);
      for (let i = 0; i < 420; i++) { const x = r() * 256, y = r() * 256, a = r() * TAU, v = Math.floor(90 + r() * 165), s = .75 + r() * .7; c.fillStyle = `rgb(${v},${v},${v})`; for (const ox of [-256, 0, 256]) for (const oy of [-256, 0, 256]) { if (Math.abs(x + ox - 128) > 150 || Math.abs(y + oy - 128) > 150) continue; c.save(); c.translate(x + ox, y + oy); c.rotate(a); c.scale(s, s); c.beginPath(); c.moveTo(-11, 0); c.quadraticCurveTo(0, -8, 12, 0); c.quadraticCurveTo(0, 8, -11, 0); c.fill(); c.restore(); } }
    }, false); leafTex.wrapS = leafTex.wrapT = T.RepeatWrapping;
    const leafy = mat => { mat.flatShading = false; mat.side = T.DoubleSide; mat.envMapIntensity = .25; mat.roughness = .7; patch(mat, 'leafy', shader => {
      worldVertex(shader); shader.uniforms.gfxLeaf = { value: leafTex };
      shader.fragmentShader = 'uniform sampler2D gfxLeaf;\n' + shader.fragmentShader.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        vec3 lw=abs(inverseTransformDirection(normal,viewMatrix));vec2 lu=lw.y>max(lw.x,lw.z)?vGfxWorld.xz:lw.x>lw.z?vGfxWorld.zy:vGfxWorld.xy;
        float leaf=texture2D(gfxLeaf,lu*.42).r,leaf2=texture2D(gfxLeaf,lu*.93+.31).r;
        float facing=abs(dot(normal,normalize(vViewPosition)));
        // Ragged, see-through edges turn a smooth blob into a leafy crown.
        if(max(leaf,leaf2*.8)<mix(.62,.0,smoothstep(.12,.62,facing)))discard;
        normal=normalize(normal+vec3(dFdx(leaf),dFdy(leaf),0.)*-1.2);
        float up=clamp(inverseTransformDirection(normal,viewMatrix).y*.5+.5,0.,1.);
        diffuseColor.rgb*=mix(.42,1.5,leaf*.6+leaf2*.4)*mix(vec3(.5,.72,.78),vec3(1.25,1.3,.62),up);
        totalEmissiveRadiance+=diffuseColor.rgb*vec3(.5,.6,.16)*pow(max(0.,dot(-normalize(vViewPosition),directionalLights[0].direction)),2.)*.75;`);
    }); };
    const seen = new Set();
    groveRoot.traverse(o => { if (!o.isMesh || !o.material?.isMeshStandardMaterial || seen.has(o.material)) return; const m = o.material; seen.add(m);
      const g = o.geometry;
      if (m === leavesMaterial || o.isInstancedMesh && g.type === 'IcosahedronGeometry' && !g.parameters?.detail && m.color.getHex() === 0x527e5e) leafy(m);
      else if (m === grassMat) { m.envMapIntensity = .15; }
      else if (m.transparent || m.emissiveIntensity > .5 && m.emissive.getHex()) m.envMapIntensity = .9;
      else { if (m.flatShading) m.flatShading = false; rough(m, m === meadowFloor.material ? .55 : .4, m === meadowFloor.material ? .9 : .7, .16, m === meadowFloor.material ? soil : detail); }
    });

    groveRoot.traverse(o => {
      if (!o.isInstancedMesh) return;
      if (o.count === boughs.length && o.material === bark) o.visible = false; // Cut-off stubs under the fuller crowns.
      if (o.material.color?.getHex() === 0x527e5e) { o.geometry = leafMesh.clone().scale(2.1, 1.65, 2.1); o.material.color.setHex(0xb9d9a4); }
    });
    // A field of blades that stays around the camera. Positions wrap in the vertex shader.
    const COUNT = coarse ? 20000 : 46000, SPAN = coarse ? 15 : 20, blade = new T.InstancedBufferGeometry(), r = seeded(77123);
    blade.setAttribute('position', new T.Float32BufferAttribute([-.5, 0, 0, .5, 0, 0, -.36, .4, 0, .36, .4, 0, -.2, .75, 0, .2, .75, 0, 0, 1, 0], 3));
    blade.setAttribute('normal', new T.Float32BufferAttribute(Array(7).fill([0, 1, 0]).flat(), 3));
    blade.setIndex([0, 1, 2, 2, 1, 3, 2, 3, 4, 4, 3, 5, 4, 5, 6]);
    const seeds = new Float32Array(COUNT * 4); for (let i = 0; i < COUNT * 4; i++) seeds[i] = r();
    blade.setAttribute('seed', new T.InstancedBufferAttribute(seeds, 4)); blade.instanceCount = COUNT;
    const bare = [...WORLD.landmarks.filter(p => p.id !== 'ring').map(p => [p.x, p.z, 16.5, 16.5]), [-50, -31, 13, 9], [47, 39, 15, 11], [52, -39, 10, 8]];
    const ringOn = { value: 0 }, eye = { value: new T.Vector3() }, push = { value: [new T.Vector3(0, 0, 99), new T.Vector3(0, 0, 99)] };
    const mat = new T.MeshLambertMaterial({ color: 0xffffff, side: T.DoubleSide });
    patch(mat, 'blades', shader => {
      Object.assign(shader.uniforms, { gfxTime: glsl.time, gfxEye: eye, gfxPush: push, gfxGround: { value: meadowFloorTex }, gfxRing: ringOn });
      shader.vertexShader = `attribute vec4 seed;uniform float gfxTime;uniform vec3 gfxEye,gfxPush[2];uniform float gfxRing;varying float vTip;varying vec2 vGround;varying float vTone;\n` + noiseCode + shader.vertexShader.replace('#include <begin_vertex>', `
        vec2 cell=(seed.xy-.5)*${SPAN.toFixed(1)}*2.;vec2 at=gfxEye.xz+mod(cell-gfxEye.xz+${SPAN.toFixed(1)},${(SPAN * 2).toFixed(1)})-${SPAN.toFixed(1)};
        float away=length(at-gfxEye.xz)/${SPAN.toFixed(1)};float clump=gn(at*.33+7.);
        float tall=(.2+clump*.62+seed.z*.2)*(1.-smoothstep(.72,1.,away));
        tall*=mix(.46,1.,smoothstep(.75,1.15,length(at/vec2(11.5,9.3))));
        tall*=mix(1.,smoothstep(${MEADOW_RING_RADIUS.toFixed(1)}-.2,${MEADOW_RING_RADIUS.toFixed(1)}+1.2,length(at-vec2(${MEADOW_RING_X.toFixed(1)},${MEADOW_RING_Z.toFixed(1)}))),gfxRing);
        ${bare.map(([x, z, a, b]) => `tall*=smoothstep(.96,1.06,length((at-vec2(${x.toFixed(1)},${z.toFixed(1)}))/vec2(${a.toFixed(1)},${b.toFixed(1)})));`).join('')}
        float turn=seed.w*6.2832,w=(.030+seed.z*.024)*(1.+away*1.9);
        vec2 gust=vec2(sin(gfxTime*1.3+at.x*.16+at.y*.11),cos(gfxTime*1.05+at.x*.09-at.y*.14))*.16+(vec2(gn(at*.2-gfxTime*.55),gn(at*.2+31.-gfxTime*.5))-.5)*.75;
        vec2 bend=(vec2(cos(turn*3.),sin(turn*3.))*.32+gust)*tall;
        for(int i=0;i<2;i++){vec2 q=at-gfxPush[i].xy;float d=length(q);bend+=q/max(d,.1)*smoothstep(1.9,.5,d)*.6*step(gfxPush[i].z,.8);tall*=mix(1.,.45,smoothstep(1.4,.5,d)*step(gfxPush[i].z,.8));}
        float k=position.y*position.y;vTip=position.y;vTone=clump*.5+seed.z*.5;
        vec3 transformed=vec3(at.x+cos(turn)*position.x*w+bend.x*k,position.y*tall-.015,at.y+sin(turn)*position.x*w+bend.y*k);
        vGround=vec2(at.x/${(MEADOW_X * 2 + 110).toFixed(1)}+.5,.5-at.y/${(MEADOW_Z * 2 + 110).toFixed(1)});`);
      shader.fragmentShader = 'varying float vTip;varying vec2 vGround;varying float vTone;uniform sampler2D gfxGround;\n' + shader.fragmentShader.replace('#include <color_fragment>', `
        vec3 gr=pow(texture2D(gfxGround,vGround).rgb,vec3(2.2));diffuseColor.rgb=mix(gr*vec3(.36,.5,.26),gr*mix(vec3(.62,1.1,.42),vec3(1.35,1.6,.62),vTone),smoothstep(0.,.95,vTip));`);
      // Both faces of a blade catch the same light.
      shader.vertexShader = shader.vertexShader.replace('#include <lights_lambert_vertex>', '#include <lights_lambert_vertex>\n#ifdef DOUBLE_SIDED\nvLightBack=vLightFront;vIndirectBack=vIndirectFront;\n#endif');
    });
    const field = new T.Mesh(blade, mat); field.frustumCulled = false; field.receiveShadow = true; groveRoot.add(field);
    patch.field = { field, eye, push, ringOn };
    // The original flat tufts sit behind the new blades as taller accents.
    grassMat.emissiveIntensity = .3; grassMat.color.setHex(0x9fd05a); meadowFloor.material.color.setHex(0xa5bd84);
  }

  // ------------------------------------------------------------ roman set and props
  const softened = new Set();
  function soften(root) { root.traverse(o => { const list = Array.isArray(o.material) ? o.material : [o.material]; for (const m of list) if (m?.isMeshStandardMaterial && !softened.has(m) && m !== crowdMat && !m.gfxFloor) { softened.add(m); if (m.emissiveIntensity >= .2 && m.emissive.getHex() || m.roughness < .55) m.envMapIntensity = 1; else rough(m, .38, m === flagMat ? .12 : .6, .17); } }); }
  for (const o of romanSet) if (o !== sand && o.material !== crowdMat) soften(o);
  for (const o of romanSet) if (o.isInstancedMesh && [columns.length, arches.length].includes(o.count) && o.material === rock) o.castShadow = true;
  for (const m of [goldMat, paleGold]) { m.roughness = .22; m.metalness = .75; m.envMapIntensity = 1.2; m.emissiveIntensity = .28; }
  bronze.metalness = .65; bronze.roughness = .4; bronze.envMapIntensity = .9;
  white.roughness = .1; white.emissiveIntensity = .16; eyeDark.roughness = .08; white.envMapIntensity = .55; eyeDark.envMapIntensity = .8;

  // ------------------------------------------------------------ final image
  const size = new T.Vector2(), old = new T.Vector2(-1, -1), quadScene = new T.Scene(), quadCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2)); quad.frustumCulled = false; quadScene.add(quad);
  const vertex = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
  const pass = (uniforms, fragmentShader) => new T.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, uniforms, vertexShader: vertex, fragmentShader: 'varying vec2 vUv;\n' + fragmentShader });
  const floatOk = gl2 && !!renderer.extensions.get('EXT_color_buffer_float');
  const target = (w, h, float = false, depth = false) => { const t = new T.WebGLRenderTarget(Math.max(1, Math.round(w)), Math.max(1, Math.round(h)), { minFilter: T.LinearFilter, magFilter: T.LinearFilter, type: float && floatOk ? T.HalfFloatType : T.UnsignedByteType, depthBuffer: depth, stencilBuffer: false }); t.texture.generateMipmaps = false; return t; };
  const shade = pass({ depth: { value: null }, inverse: { value: new T.Matrix4() }, px: { value: new T.Vector2() }, reach: { value: 1 }, taps: { value: 8 } }, `
    uniform sampler2D depth;uniform mat4 inverse;uniform vec2 px;uniform float reach;uniform int taps;
    vec3 at(vec2 u){float d=texture2D(depth,u).x;vec4 v=inverse*vec4(u*2.-1.,d*2.-1.,1.);return v.xyz/v.w;}
    void main(){vec3 p=at(vUv);if(p.z<-70.){gl_FragColor=vec4(1.);return;}
      vec3 a=at(vUv+vec2(px.x,0.))-p,b=p-at(vUv-vec2(px.x,0.)),c=at(vUv+vec2(0.,px.y))-p,d=p-at(vUv-vec2(0.,px.y));
      vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d));
      float turn=fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))*6.2832,r=min(.16,reach/-p.z),sum=0.;
      for(int i=0;i<12;i++){if(i>=taps)break;float k=(float(i)+.5)/float(taps),ang=turn+float(i)*2.39996;vec2 o=vec2(cos(ang),sin(ang)*px.y/px.x)*r*sqrt(k);
        vec3 v=at(vUv+o)-p;float l=dot(v,v);sum+=max(0.,dot(v,n)-.02-.0022*-p.z)/(l+.12)*smoothstep(3.2,0.,l);}
      gl_FragColor=vec4(vec3(pow(clamp(1.-sum*1.15/float(taps),0.,1.),1.4)),1.);gl_FragColor.g=clamp(-p.z/70.,0.,1.);}`);
  const calm = pass({ src: { value: null }, px: { value: new T.Vector2() } }, `uniform sampler2D src;uniform vec2 px;void main(){vec2 c=texture2D(src,vUv).rg;float s=c.r,w=1.;
    for(int x=-1;x<=2;x++)for(int y=-1;y<=2;y++){vec2 q=texture2D(src,vUv+(vec2(float(x),float(y))-.5)*px).rg;float k=exp(-abs(q.g-c.g)*240.);s+=q.r*k;w+=k;}gl_FragColor=vec4(s/w,c.g,0.,1.);}`);
  const bright = pass({ src: { value: null }, px: { value: new T.Vector2() }, cut: { value: .86 } }, `uniform sampler2D src;uniform vec2 px;uniform float cut;
    vec3 s(vec2 o){vec3 c=pow(texture2D(src,vUv+o*px).rgb,vec3(2.2));float m=max(c.r,max(c.g,c.b));return c*smoothstep(cut*cut,1.,m)*(1.+2.6*m*m)/(1.+m*.5);}
    void main(){gl_FragColor=vec4((s(vec2(-1.))+s(vec2(1.,-1.))+s(vec2(-1.,1.))+s(vec2(1.)))*.25,1.);}`);
  const down = pass({ src: { value: null }, px: { value: new T.Vector2() } }, 'uniform sampler2D src;uniform vec2 px;void main(){vec3 c=texture2D(src,vUv).rgb*4.;c+=texture2D(src,vUv-px).rgb+texture2D(src,vUv+px).rgb+texture2D(src,vUv+vec2(px.x,-px.y)).rgb+texture2D(src,vUv+vec2(-px.x,px.y)).rgb;gl_FragColor=vec4(c/8.,1.);}');
  const up = new T.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneFactor, transparent: true, uniforms: { src: { value: null }, px: { value: new T.Vector2() }, gain: { value: .8 } }, vertexShader: vertex,
    fragmentShader: 'varying vec2 vUv;uniform sampler2D src;uniform vec2 px;uniform float gain;void main(){vec3 c=texture2D(src,vUv+vec2(-px.x*2.,0.)).rgb+texture2D(src,vUv+vec2(px.x*2.,0.)).rgb+texture2D(src,vUv+vec2(0.,px.y*2.)).rgb+texture2D(src,vUv-vec2(0.,px.y*2.)).rgb;c+=2.*(texture2D(src,vUv+px).rgb+texture2D(src,vUv-px).rgb+texture2D(src,vUv+vec2(px.x,-px.y)).rgb+texture2D(src,vUv+vec2(-px.x,px.y)).rgb);gl_FragColor=vec4(c/12.*gain,1.);}' });
  const finish = pass({ src: { value: null }, glow: { value: null }, ao: { value: null }, rays: { value: null }, use: { value: new T.Vector3(1, 1, 1) }, time: glsl.time, shadow: { value: new T.Color() }, light: { value: new T.Color() }, sat: { value: 1.1 }, contrast: { value: 1.08 }, lift: { value: 1 }, haze: { value: 0 }, split: { value: 0 }, frame: { value: 0 }, px: { value: new T.Vector2() } }, noiseCode + `
    uniform sampler2D src,glow,ao,rays;uniform vec3 use,shadow,light;uniform float time,sat,contrast,lift,haze,split,frame;uniform vec2 px;
    void main(){vec2 uv=vUv,c=vUv-.5;
      if(haze>0.){float m=smoothstep(.2,.55,vUv.y)*smoothstep(.95,.6,vUv.y);uv+=(vec2(gn(vUv*vec2(26.,15.)-vec2(0.,time*2.3)),gn(vUv*vec2(22.,17.)+vec2(5.,-time*2.)))-.5)*haze*m;}
      vec3 s=texture2D(src,uv).rgb;
      if(split>0.){s.r=texture2D(src,uv+c*split).r;s.b=texture2D(src,uv-c*split).b;}
      vec3 l=pow(max(s,0.),vec3(2.2));float y0=dot(l,vec3(.2126,.7152,.0722));
      if(use.x>0.)l*=mix(1.,texture2D(ao,uv).r,use.x*(1.-smoothstep(.55,1.,y0)));
      if(use.y>0.){vec3 r=texture2D(rays,uv).rgb;l+=r*r*use.y;}
      l+=texture2D(glow,uv).rgb*use.z;
      l*=lift;float y=dot(l,vec3(.2126,.7152,.0722));
      l=mix(vec3(y),l,sat);l*=mix(shadow,light,smoothstep(.02,.5,y))*2.;
      vec3 d=pow(clamp(l,0.,4.),vec3(1./2.2));d=(d-.46)*contrast+.46;d=mix(d,1.-exp(-d*1.0-.35*d*d),smoothstep(.72,1.25,max(d.r,max(d.g,d.b)))*.65);
      if(frame>.5){ // Impact frame: hard two-tone ink with drawn edges, its negative, or inverted colour.
        if(frame>2.5)d=1.-d;else{float g=dot(d,vec3(.3,.59,.11)),e=0.;
          for(int i=0;i<4;i++){vec2 o=i==0?vec2(px.x,0.):i==1?vec2(-px.x,0.):i==2?vec2(0.,px.y):vec2(0.,-px.y);e+=abs(dot(texture2D(src,uv+o*1.6).rgb-s,vec3(.3,.59,.11)));}
          float v=smoothstep(.40,.50,g)*(1.-smoothstep(.10,.26,e));d=vec3(frame>1.5?1.-v:v);}
      }
      d*=1.-dot(c,c)*.42;d+=(fract(sin(dot(gl_FragCoord.xy+fract(time)*61.,vec2(12.9898,78.233)))*43758.5453)-.5)*.013;
      gl_FragColor=vec4(clamp(d,0.,1.),1.);}`);
  const edges = pass({ src: { value: null }, px: { value: new T.Vector2() } }, `uniform sampler2D src;uniform vec2 px;float L(vec3 c){return dot(c,vec3(.299,.587,.114));}
    void main(){vec3 m=texture2D(src,vUv).rgb;float a=L(texture2D(src,vUv+vec2(-1.,-1.)*px).rgb),b=L(texture2D(src,vUv+vec2(1.,-1.)*px).rgb),c=L(texture2D(src,vUv+vec2(-1.,1.)*px).rgb),d=L(texture2D(src,vUv+px).rgb),e=L(m);
      float lo=min(e,min(min(a,b),min(c,d))),hi=max(e,max(max(a,b),max(c,d)));
      vec3 n=texture2D(src,vUv+vec2(0.,px.y)).rgb+texture2D(src,vUv-vec2(0.,px.y)).rgb+texture2D(src,vUv+vec2(px.x,0.)).rgb+texture2D(src,vUv-vec2(px.x,0.)).rgb;
      if(hi-lo<max(.045,hi*.11)){gl_FragColor=vec4(clamp(m+(m-n*.25)*.22,0.,1.),1.);return;}
      vec2 g=vec2(-((a+b)-(c+d)),(a+c)-(b+d));float k=1./(min(abs(g.x),abs(g.y))+max((a+b+c+d)*.03125,.0078));g=clamp(g*k,-8.,8.)*px;
      vec3 p=.5*(texture2D(src,vUv-g/6.).rgb+texture2D(src,vUv+g/6.).rgb),q=p*.5+.25*(texture2D(src,vUv-g*.5).rgb+texture2D(src,vUv+g*.5).rgb);float z=L(q);gl_FragColor=vec4(z<lo||z>hi?p:q,1.);}`);
  let targets = null;
  function resize() {
    renderer.getDrawingBufferSize(size); if (targets && size.equals(old)) return; old.copy(size);
    for (const t of targets ? [targets.scene, targets.ao, targets.ao2, targets.out, ...targets.mips] : []) t.dispose();
    const s = target(size.x, size.y, false, true); s.texture.encoding = T.sRGBEncoding; s.depthTexture = new T.DepthTexture(s.width, s.height, T.UnsignedIntType);
    const mips = []; for (let i = 1; i <= 6; i++) mips.push(target(size.x / 2 ** (i + (coarse ? .6 : 0)), size.y / 2 ** (i + (coarse ? .6 : 0)), true));
    targets = { scene: s, ao: target(size.x / 2, size.y / 2), ao2: target(size.x / 2, size.y / 2), out: target(size.x, size.y), mips };
  }
  function run(material, output) { quad.material = material; renderer.setRenderTarget(output); renderer.render(quadScene, quadCam); }
  // Shadows tint, highlights tint (0.5 is neutral), saturation, contrast, glow, shafts, lift.
  const grades = {
    meadow: [[.43, .50, .54], [.55, .51, .43], 1.34, 1.2, .5, .62, 1.02], rome: [[.46, .46, .56], [.55, .5, .44], 1.14, 1.12, .6, 1.6, 1.02],
    candy: [[.53, .46, .55], [.52, .505, .49], 1.22, 1.1, .42, .5, .98], frost: [[.42, .49, .6], [.505, .51, .51], 1.16, 1.16, .5, .9, .93],
    volcano: [[.5, .43, .5], [.57, .5, .42], 1.16, 1.16, .95, 1.8, 1.08], midnight: [[.44, .44, .62], [.52, .5, .52], 1.2, 1.12, .95, 1.7, 1.1]
  };
  let name = 'meadow', cutback = 0;
  function environment(id) {
    name = id; const theme = SlimoArenas.themes[id];
    scene.environment = environmentFor(id);
    hemisphere.intensity *= id === 'meadow' ? .82 : id === 'candy' ? .48 : .56; sun.intensity *= id === 'meadow' ? 1.12 : 1.15; rim.intensity *= .55;
    renderer.toneMappingExposure = { meadow: .73, rome: .76, candy: .55, frost: .55, volcano: .86, midnight: .88 }[id];
    if (id !== 'meadow') { floor(sand.material, id); Object.assign(sun.shadow.camera, { left: -46, right: 46, top: 34, bottom: -34, far: 105 }); sun.shadow.camera.updateProjectionMatrix(); }
    flames.visible = id !== 'meadow';
    const f = theme?.flame || [0xff984d, 0xffd183, 0xf75b32];
    flameMat.uniforms.mid.value.setHex(f[0]); flameMat.uniforms.core.value.setHex(f[1]); flameMat.uniforms.deep.value.setHex(f[2]);
    scene.traverse(o => { if (o.isMesh && o.visible && SlimoArenas.themes[id]) { const root = o.parent?.parent === scene || o.parent?.parent === null; if (root && !romanSet.includes(o)) soften(o); } });
    for (const t of torches) { t.glow.layers.enable(MIRROR_LAYER); t.glow.scale.setScalar(3.4); t.glow.material.color.multiplyScalar(.34); }
  }
  // Only the important moving things are mirrored on phones.
  for (const o of [hemisphere, sun, rim, sparkLight, sky, flames, bitMesh]) o.layers.enable(MIRROR_LAYER);
  for (const m of fighters) m.root.traverse(o => o.layers.enable(MIRROR_LAYER));
  function flash(x, y, z, color, power) { if (settings.reduced || settings.quality === 0 || power < sparkPower) return; sparkPower = power; sparkLight.color.setHex(color); sparkLight.position.set(x, y, z); }
  function render(options) {
    const time = performance.now() / 1000 % 3600; glsl.time.value = settings.reduced ? 3 : time;
    sparkPower *= .86; sparkLight.intensity = sparkPower < .02 ? 0 : sparkPower;
    const { field, eye, push, ringOn } = patch.field; ringOn.value = mode === 'public' ? 1 : 0; field.visible = settings.quality > 0; field.geometry.instanceCount = Math.round(field.geometry.attributes.seed.count * [0, .62, 1][settings.quality] * (cutback > 1 ? .55 : 1));
    if (options.meadow) { look.set(0, 0, -1).applyQuaternion(camera.quaternion); eye.value.set(camera.position.x + look.x * (coarse ? 11 : 14), 0, camera.position.z + look.z * (coarse ? 11 : 14)); push.value.forEach((v, i) => { const m = fighters[i]; if (m.root.visible) v.set(m.root.position.x, m.root.position.z, m.root.position.y); else v.z = 99; }); }
    const gpu = gl2 && settings.quality > 0; if (document.body.classList.contains('gpu-impact') !== gpu) document.body.classList.toggle('gpu-impact', gpu);
    if (!gl2 || settings.quality === 0) { mirrorOn.value = 0; sunLighting.render({ ...options, quality: 0 }); return; }
    const high = settings.quality === 2 && cutback === 0, grade = grades[name] || grades.rome;
    sunLighting.follow(options); resize();
    const clear = renderer.autoClear; renderer.autoClear = true;
    if (!options.meadow && ['frost', 'midnight', 'candy'].includes(name) && cutback < 2) drawMirror(high); else mirrorOn.value = 0;
    renderer.setRenderTarget(targets.scene); renderer.render(scene, camera);
    const depth = targets.scene.depthTexture, u = finish.uniforms, useAo = cutback < 2, shafts = !settings.reduced && cutback < 2 && !!sun.shadow.map;
    if (useAo) {
      shade.uniforms.depth.value = depth; shade.uniforms.inverse.value.copy(camera.projectionMatrixInverse); shade.uniforms.px.value.set(1 / targets.ao.width, 1 / targets.ao.height); shade.uniforms.reach.value = .62 * camera.projectionMatrix.elements[0]; shade.uniforms.taps.value = high ? 11 : 7;
      run(shade, targets.ao); calm.uniforms.src.value = targets.ao.texture; calm.uniforms.px.value.copy(shade.uniforms.px.value); run(calm, targets.ao2);
    }
    if (shafts) u.rays.value = sunLighting.trace(depth, high ? 20 : 12);
    const m = targets.mips; bright.uniforms.src.value = targets.scene.texture; bright.uniforms.px.value.set(1 / size.x, 1 / size.y); run(bright, m[0]);
    for (let i = 1; i < m.length; i++) { down.uniforms.src.value = m[i - 1].texture; down.uniforms.px.value.set(1 / m[i - 1].width, 1 / m[i - 1].height); run(down, m[i]); }
    renderer.autoClear = false;
    for (let i = m.length - 1; i > 0; i--) { up.uniforms.src.value = m[i].texture; up.uniforms.px.value.set(.5 / m[i].width, .5 / m[i].height); run(up, m[i - 1]); }
    renderer.autoClear = true;
    u.src.value = targets.scene.texture; u.glow.value = m[0].texture; u.ao.value = targets.ao2.texture;
    u.use.value.set(useAo ? .5 : 0, shafts ? grade[5] : 0, grade[4] * .42); u.shadow.value.setRGB(...grade[0]); u.light.value.setRGB(...grade[1]); u.sat.value = grade[2]; u.contrast.value = grade[3]; u.lift.value = grade[6];
    u.haze.value = name === 'volcano' && !options.meadow && !settings.reduced ? .0042 : 0; u.split.value = settings.reduced ? 0 : clamp(view.shake * .03, 0, .012);
    u.frame.value = { ink: 1, negative: 2, invert: 3 }[document.body.dataset.impactFrame] || 0; u.px.value.set(1 / size.x, 1 / size.y);
    run(finish, targets.out); edges.uniforms.src.value = targets.out.texture; edges.uniforms.px.value.set(1 / size.x, 1 / size.y); run(edges, null);
    renderer.autoClear = clear;
  }
  // Called when the frame rate stays low after resolution has already dropped.
  function ease() { if (cutback < 2) { cutback++; return true; } return false; }
  return { render, environment, flash, ease, reset() { cutback = 0; }, rough, get cutback() { return cutback; }, detail };
})();
globalThis.SlimoFlash = SlimoGraphics.flash;
