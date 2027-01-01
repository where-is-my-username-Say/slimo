'use strict';
// Look of the game: reflections, surface detail, jelly, grass, flames and the
// final image (contact shadows, light shafts, glow, colour grade, smoothing).
// Loads after slimo-game.js. Quality 0, or a browser without WebGL 2, skips the
// image passes and draws the scene directly.
const SlimoGraphics = (() => {
  const gl2 = renderer.capabilities.isWebGL2;
  const glsl = { time: { value: 0 } };
  const noiseCode = 'highp float ghm(highp float x){return x-floor((x+.5)*(1./289.))*289.;}highp float ghp(highp float x){return ghm((34.*x+10.)*x);}float gh(highp vec2 p){p=floor(p+.5);highp vec2 q=vec2(ghm(p.x),ghm(p.y));return ghp(ghp(q.x)+q.y)*(1./289.);}float gn(highp vec2 p){highp vec2 i=floor(p);vec2 f=vec2(p-i);f=f*f*(3.-2.*f);return mix(mix(gh(i),gh(i+vec2(1,0)),f.x),mix(gh(i+vec2(0,1)),gh(i+1.),f.x),f.y);}float gf(highp vec2 p){return gn(p)*.55+gn(p*2.1+3.7)*.28+gn(p*4.3+9.1)*.17;}\n';
  // ------------------------------------------------------------ cartoon light
  // Direct light falls in three flat tones with short, soft steps, and shadows have a drawn edge. This changes the light
  // code that every solid material shares, so it costs nothing extra and works at every quality level.
  {
    const chunk = T.ShaderChunk, change = (name, from, to) => { if (!chunk[name].includes(from)) return false; chunk[name] = chunk[name].replace(from, to); return true; };
    change('lights_physical_pars_fragment', 'void RE_Direct_Physical(', 'float celShade = 1.;\nfloat celStep( const in float l ) { return .34 * smoothstep( .02, .10, l ) + .31 * smoothstep( .36, .44, l ) + .35 * smoothstep( .76, .84, l ); }\nvoid RE_Direct_Physical(');
    change('lights_physical_pars_fragment', 'float dotNL = saturate( dot( geometry.normal, directLight.direction ) );', 'float dotNL = celStep( saturate( dot( geometry.normal, directLight.direction ) ) );');
    change('lights_fragment_begin', 'directLight.color *= all( bvec2( directLight.visible, receiveShadow ) ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;', 'directLight.color *= all( bvec2( directLight.visible, receiveShadow ) ) ? smoothstep( .25, .75, getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) ) : 1.0; celShade = directLight.color.g / max( directionalLight.color.g, 1e-4 ) * smoothstep( .0, .10, dot( geometry.normal, directLight.direction ) );');
    chunk.lights_fragment_end += '\n#if defined( RE_IndirectDiffuse ) && defined( USE_SHADOWMAP )\n\treflectedLight.indirectDiffuse *= mix( mix( vec3( .54, .59, .74 ), vec3( .42, .48, .66 ), smoothstep( .5, .95, dot( geometry.normal, viewMatrix[ 1 ].xyz ) ) ), vec3( 1. ), celShade );\n#endif';
    // Grounds and grass use the simpler light, which needs the same shade.
    const plain = T.ShaderLib.lambert; plain.fragmentShader = plain.fragmentShader.replace('reflectedLight.directDiffuse *= BRDF_Diffuse_Lambert( diffuseColor.rgb ) * getShadowMask();', 'float sunny = smoothstep( .25, .75, getShadowMask() );\n\treflectedLight.directDiffuse *= BRDF_Diffuse_Lambert( diffuseColor.rgb ) * sunny;\n\treflectedLight.indirectDiffuse *= mix( vec3( .66, .72, .92 ), vec3( 1. ), sunny );');
  }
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
        gfxN=normalize(gfxN+(gfxT*gfxD.x+gfxB*gfxD.y)*${(relief * .62).toFixed(3)});normal=normalize((viewMatrix*vec4(gfxN,0.)).xyz);
        diffuseColor.rgb*=mix(.62,1.12,gfxS.b)*mix(.80,1.08,gfxL.b)*mix(.90,1.10,smoothstep(.42,.58,gfxL.a)); // Grooves are dark, tops are light.
        roughnessFactor=clamp(roughnessFactor*mix(1.1,.82,gfxS.a),.04,1.);`);
    });
  }

  // ------------------------------------------------------------ reflections of the sky
  const pmrem = new T.PMREMGenerator(renderer), envScene = new T.Scene(), envCache = {};
  const envMat = new T.ShaderMaterial({ userData: { level: true }, side: T.BackSide, depthWrite: false, toneMapped: false,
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
  const cutPlane = new T.Plane(), cut4 = new T.Vector4(), mirrorTarget = { t: null }, mirrorCam = new T.PerspectiveCamera(), upAxis = new T.Vector3(0, 1, 0), look = new T.Vector3(), bias = new T.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1);
  const MIRROR_LAYER = 2;
  function drawMirror(full, share = 2, extra = []) {
    const w = Math.max(2, Math.round(size.x / share)), h = Math.max(2, Math.round(size.y / share));
    if (!mirrorTarget.t || mirrorTarget.t.width !== w || mirrorTarget.t.height !== h) { mirrorTarget.t?.dispose(); mirrorTarget.t = new T.WebGLRenderTarget(w, h, { minFilter: T.LinearFilter, magFilter: T.LinearFilter }); mirrorTarget.t.texture.encoding = T.sRGBEncoding; }
    camera.getWorldDirection(look); mirrorCam.position.copy(camera.position); mirrorCam.position.y *= -1;
    mirrorCam.up.copy(upAxis).applyQuaternion(camera.quaternion); mirrorCam.up.y *= -1;
    look.y *= -1; look.add(mirrorCam.position); mirrorCam.lookAt(look);
    mirrorCam.near = camera.near; mirrorCam.far = camera.far; mirrorCam.projectionMatrix.copy(camera.projectionMatrix); mirrorCam.projectionMatrixInverse.copy(camera.projectionMatrixInverse); mirrorCam.updateMatrixWorld();
    // What lies lower than the water is cut away, or a valley would hang upside down in it.
    cutPlane.setComponents(0, 1, 0, .04).applyMatrix4(mirrorCam.matrixWorldInverse); { const e = mirrorCam.projectionMatrix.elements, n = cutPlane.normal, q = cut4.set((Math.sign(n.x) + e[8]) / e[0], (Math.sign(n.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]), k = 2 / (n.x * q.x + n.y * q.y - n.z + cutPlane.constant * q.w); if (isFinite(k) && k > 0) { e[2] = n.x * k; e[6] = n.y * k; e[10] = n.z * k + 1; e[14] = cutPlane.constant * k; } }
    mirrorCam.layers.mask = full ? 1 | 1 << MIRROR_LAYER : 1 << MIRROR_LAYER;
    mirrorMatrix.value.copy(bias).multiply(mirrorCam.projectionMatrix).multiply(mirrorCam.matrixWorldInverse);
    const hidden = [sand, ground, ...fighters.map(m => m.shadow), ...extra].filter(o => o?.visible); for (const o of hidden) o.visible = false;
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
    const seen = new Set();
    groveRoot.traverse(o => { if (!o.isMesh || !o.material?.isMeshStandardMaterial || seen.has(o.material)) return; const m = o.material; seen.add(m);
      if (m.userData.wall) { rough(m, .62, .62, .3, soil); if (m.userData.all) patch(m, 'all', s => { s.fragmentShader = s.fragmentShader.replace('(gfxT*gfxD.x+gfxB*gfxD.y)*', '(gfxT*gfxD.x+gfxB*gfxD.y)*lookWall*').replace('diffuseColor.rgb*=mix(.62,1.12,gfxS.b)', 'if(lookWall>.5)diffuseColor.rgb*=mix(.62,1.12,gfxS.b)').replace('mix(1.1,.82,gfxS.a)', 'mix(1.,mix(1.1,.82,gfxS.a),lookWall)'); }); return; } // Painted walls and beams: trowel marks and grain instead of one flat colour.
      if (m.userData.plain) { m.envMapIntensity = .3; return; }
      if (m === grassMat) { m.envMapIntensity = .15; patch(m, 'no ink', shader => { shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.a = 0.;'); }); } // Small blades of grass get no ink line.
      else if (m.transparent || m.emissiveIntensity > .5 && m.emissive.getHex()) m.envMapIntensity = .9;
      else { if (m.flatShading) m.flatShading = false; rough(m, .4, .7, .16, detail); }
    });

    // The ground and the grass on it are made in slimo-ground.js.
    patch.field = SlimoGround.create({ T, renderer, world: WORLD, root: groveRoot, floor: meadowFloor, patch, seeded, wind: SlimoTrees.shared.uWind, time: glsl.time, coarse, sun, ring: { x: MEADOW_RING_X, z: MEADOW_RING_Z, radius: MEADOW_RING_RADIUS } });
    // The original flat tufts are only for Low quality, which has no blades.
    grassMat.emissiveIntensity = .3; grassMat.color.setHex(0x9fd05a);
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
  const SKY1 = globalThis.SlimoClouds?.SHADE ? globalThis.SlimoClouds : null;
  const shade = pass({ depth: { value: null }, inverse: { value: new T.Matrix4() }, px: { value: new T.Vector2() }, reach: { value: 1 }, taps: { value: 8 }, world: { value: new T.Matrix4() }, drift: { value: new T.Vector3() }, ...(SKY1 ? { ...SKY1.SHARED, uCloudOn: { value: 0 }, uToSun: { value: new T.Vector3(0, 1, 0) }, uFrom: { value: 0 } } : {}) }, noiseCode + (SKY1 ? 'uniform float uFrom;' + SKY1.BODY + SKY1.SHADE : '') + `
    // Phones read a texture at half precision unless told otherwise. That is far too coarse for depth.
    uniform highp sampler2D depth;uniform mat4 inverse,world;uniform vec3 drift;uniform vec2 px;uniform float reach;uniform int taps;
    vec3 at(vec2 u){float d=texture2D(depth,u).x;vec4 v=inverse*vec4(u*2.-1.,d*2.-1.,1.);return v.xyz/v.w;}
    // Shadows of the clouds: big soft shapes that drift over the land with the wind. drift.z is their strength.
    float clouds(vec3 p){if(drift.z<=0.)return 0.;${SKY1 ? 'if(uCloudOn>.5){vec3 w=(world*vec4(p,1.)).xyz;w.y+=uFrom;return p.z<-700.?0.:lid(w)*drift.z*smoothstep(-700.,-560.,p.z);}' : ''}if(p.z<-190.)return 0.;vec2 q=(world*vec4(p,1.)).xz*.0135+drift.xy;float n=gn(q)*.62+gn(q*2.3+7.)*.27+gn(q*5.1+3.)*.11;return smoothstep(.53,.60,n)*smoothstep(-190.,-130.,p.z)*drift.z;}
    void main(){vec3 p=at(vUv);float cloud=clouds(p);if(p.z<-70.){gl_FragColor=vec4(1.,1.,cloud,1.);return;}
      vec3 a=at(vUv+vec2(px.x,0.))-p,b=p-at(vUv-vec2(px.x,0.)),c=at(vUv+vec2(0.,px.y))-p,d=p-at(vUv-vec2(0.,px.y));
      vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d));
      float turn=fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))*6.2832,r=min(.16,reach/-p.z),sum=0.;
      for(int i=0;i<12;i++){if(i>=taps)break;float k=(float(i)+.5)/float(taps),ang=turn+float(i)*2.39996;vec2 o=vec2(cos(ang),sin(ang)*px.y/px.x)*r*sqrt(k);
        vec3 v=at(vUv+o)-p;float l=dot(v,v);sum+=max(0.,dot(v,n)-.02-.0022*-p.z)/(l+.12)*smoothstep(3.2,0.,l);}
      gl_FragColor=vec4(vec3(pow(clamp(1.-sum*1.15/float(taps),0.,1.),1.4)),1.);gl_FragColor.g=clamp(-p.z/70.,0.,1.);gl_FragColor.b=cloud;}`);
  const calm = pass({ src: { value: null }, px: { value: new T.Vector2() } }, `uniform sampler2D src;uniform vec2 px;void main(){vec3 c=texture2D(src,vUv).rgb;float s=c.r,w=1.;
    for(int x=-1;x<=2;x++)for(int y=-1;y<=2;y++){vec2 q=texture2D(src,vUv+(vec2(float(x),float(y))-.5)*px).rg;float k=exp(-abs(q.g-c.g)*240.);s+=q.r*k;w+=k;}gl_FragColor=vec4(s/w,c.g,c.b,1.);}`);
  const bright = pass({ src: { value: null }, px: { value: new T.Vector2() }, cut: { value: .86 } }, `uniform sampler2D src;uniform vec2 px;uniform float cut;
    vec3 s(vec2 o){vec3 c=pow(texture2D(src,vUv+o*px).rgb,vec3(2.2));float m=max(c.r,max(c.g,c.b));return c*smoothstep(cut*cut,1.,m)*(1.+2.6*m*m)/(1.+m*.5);}
    void main(){gl_FragColor=vec4((s(vec2(-1.))+s(vec2(1.,-1.))+s(vec2(-1.,1.))+s(vec2(1.)))*.25,1.);}`);
  const down = pass({ src: { value: null }, px: { value: new T.Vector2() } }, 'uniform sampler2D src;uniform vec2 px;void main(){vec3 c=texture2D(src,vUv).rgb*4.;c+=texture2D(src,vUv-px).rgb+texture2D(src,vUv+px).rgb+texture2D(src,vUv+vec2(px.x,-px.y)).rgb+texture2D(src,vUv+vec2(-px.x,px.y)).rgb;gl_FragColor=vec4(c/8.,1.);}');
  const up = new T.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneFactor, transparent: true, uniforms: { src: { value: null }, px: { value: new T.Vector2() }, gain: { value: .8 } }, vertexShader: vertex,
    fragmentShader: 'varying vec2 vUv;uniform sampler2D src;uniform vec2 px;uniform float gain;void main(){vec3 c=texture2D(src,vUv+vec2(-px.x*2.,0.)).rgb+texture2D(src,vUv+vec2(px.x*2.,0.)).rgb+texture2D(src,vUv+vec2(0.,px.y*2.)).rgb+texture2D(src,vUv-vec2(0.,px.y*2.)).rgb;c+=2.*(texture2D(src,vUv+px).rgb+texture2D(src,vUv-px).rgb+texture2D(src,vUv+vec2(px.x,-px.y)).rgb+texture2D(src,vUv+vec2(-px.x,px.y)).rgb);gl_FragColor=vec4(c/12.*gain,1.);}' });
  const finish = pass({ src: { value: null }, glow: { value: null }, ao: { value: null }, rays: { value: null }, depth: { value: null }, lens: { value: new T.Vector3(1, 1, 1) }, ink: { value: 1 }, air: { value: .004 }, raysPx: { value: new T.Vector2() }, use: { value: new T.Vector3(1, 1, 1) }, time: glsl.time, shadow: { value: new T.Color() }, light: { value: new T.Color() }, sat: { value: 1.1 }, contrast: { value: 1.08 }, lift: { value: 1 }, haze: { value: 0 }, split: { value: 0 }, frame: { value: 0 }, heat: { value: new T.Vector4() }, heatK: { value: new T.Vector2() }, look: { value: new T.Vector2(1, 1) }, px: { value: new T.Vector2() } }, noiseCode + `
    uniform sampler2D src,glow,ao,rays;uniform highp sampler2D depth;uniform vec3 use,shadow,light,lens;uniform vec2 raysPx;uniform float ink,air;uniform float time,sat,contrast,lift,haze,split,frame;uniform vec2 px;uniform vec4 heat;uniform vec2 heatK,look;
    // One over the distance. On any flat surface it changes evenly across the screen, so only real edges stand out.
    float near(vec2 u){return lens.x-texture2D(depth,u).x*lens.y;}
    float line(vec2 uv){
      vec4 here=texture2D(src,uv);float c=near(uv),z=1./max(c,1e-5);if(z>110.||here.a<.05)return 0.;
      vec2 t=px*lens.z*(z<9.?1.35:1.);
      float a=near(uv+vec2(t.x,0.))+near(uv-vec2(t.x,0.))-2.*c,b=near(uv+vec2(0.,t.y))+near(uv-vec2(0.,t.y))-2.*c,d=near(uv+t*.7)+near(uv-t*.7)-2.*c,e=near(uv+vec2(t.x,-t.y)*.7)+near(uv-vec2(t.x,-t.y)*.7)-2.*c;
      // Only the nearer side is drawn, so a line belongs to the thing in front. Leaves need a bigger gap behind them.
      float edge=-min(min(a,b),min(d,e))*z-lens.y*z*9e-7,leaf=step(here.a,.7);
      return smoothstep(mix(.035,.24,leaf),mix(.10,.52,leaf),edge)*(1.-smoothstep(32.,110.,z))*mix(1.,.42,leaf)*exp(-air*max(0.,z-14.)); /* Lines fade into the air like the things they belong to. */
    }
    void main(){vec2 uv=vUv,c=vUv-.5;
      if(haze>0.){float m=smoothstep(.2,.55,vUv.y)*smoothstep(.95,.6,vUv.y);uv+=(vec2(gn(vUv*vec2(26.,15.)-vec2(0.,time*2.3)),gn(vUv*vec2(22.,17.)+vec2(5.,-time*2.)))-.5)*haze*m;}
      if(heatK.y>0.){vec2 a=vec2(px.y/px.x,1.),p=(vUv-heat.xy)*a,b=(heat.zw-heat.xy)*a;float k=clamp(dot(p,b)/max(dot(b,b),1e-6),0.,1.),r=heatK.x*(1.+k*1.5),e=length(p-b*k)/r;if(e<1.){float m=(1.-e*e)*(1.-k*.75)*smoothstep(0.,.10,k+.02)*heatK.y;vec2 q=p/r*2.6-normalize(b+1e-5)*time*9.;uv+=(vec2(gn(q),gn(q+17.3))-.5)*r*.34*m/a;}}
      vec3 s=texture2D(src,uv).rgb;
      if(split>0.){s.r=texture2D(src,uv+c*split).r;s.b=texture2D(src,uv-c*split).b;}
      vec3 l=pow(max(s,0.),vec3(2.2));float y0=dot(l,vec3(.2126,.7152,.0722));
      if(use.x>0.){vec3 o=texture2D(ao,uv).rgb;l*=mix(1.,o.r,use.x*(1.-smoothstep(.55,1.,y0)))*mix(vec3(1.),vec3(.52,.60,.80),o.b);}
      if(use.y>0.){vec2 q=raysPx;vec3 r=(texture2D(rays,uv+vec2(-q.x,-q.y)).rgb+texture2D(rays,uv+vec2(q.x,-q.y)).rgb+texture2D(rays,uv+vec2(-q.x,q.y)).rgb+texture2D(rays,uv+q).rgb)*.25;
        // The sky is bright already. In front of things there is more light the more air lies between: what stands near keeps its colours.
        float z=1./max(near(uv),1e-5);l+=r*r*use.y*mix(mix(.22,.72,smoothstep(5.,80.,z)),.05,smoothstep(110.,420.,z));}
      l+=texture2D(glow,uv).rgb*use.z;
      l*=lift;float y=dot(l,vec3(.2126,.7152,.0722));
      l=mix(vec3(y),l,sat);l*=mix(shadow,light,smoothstep(.02,.5,y))*2.;
      vec3 d=pow(clamp(l,0.,4.),vec3(1./2.2));d=(d-.46)*contrast+.46;d=mix(d,1.-exp(-d*1.0-.35*d*d),smoothstep(.72,1.25,max(d.r,max(d.g,d.b)))*.65);
      if(ink>0.){float k=line(uv)*ink;d=mix(d,d*d*vec3(.30,.24,.34)+vec3(.035,.022,.05),k);}
      if(frame>.5){ // Impact frame: hard two-tone ink with drawn edges, its negative, or inverted colour.
        if(frame>2.5)d=1.-d;else{float g=dot(d,vec3(.3,.59,.11)),e=0.;
          for(int i=0;i<4;i++){vec2 o=i==0?vec2(px.x,0.):i==1?vec2(-px.x,0.):i==2?vec2(0.,px.y):vec2(0.,-px.y);e+=abs(dot(texture2D(src,uv+o*1.6).rgb-s,vec3(.3,.59,.11)));}
          float v=smoothstep(.40,.50,g)*(1.-smoothstep(.10,.26,e));d=vec3(frame>1.5?1.-v:v);}
      }
      d*=1.-dot(c,c)*.42*look.x;d+=(fract(sin(dot(gl_FragCoord.xy+fract(time)*61.,vec2(12.9898,78.233)))*43758.5453)-.5)*.013*look.y;
      gl_FragColor=vec4(clamp(d,0.,1.),1.);}`);
  const edges = pass({ src: { value: null }, px: { value: new T.Vector2() }, crisp: { value: .22 }, on: { value: 1 } }, `uniform float on;uniform sampler2D src;uniform vec2 px;uniform float crisp;float L(vec3 c){return dot(c,vec3(.299,.587,.114));}
    void main(){vec3 m=texture2D(src,vUv).rgb;float a=L(texture2D(src,vUv+vec2(-1.,-1.)*px).rgb),b=L(texture2D(src,vUv+vec2(1.,-1.)*px).rgb),c=L(texture2D(src,vUv+vec2(-1.,1.)*px).rgb),d=L(texture2D(src,vUv+px).rgb),e=L(m);
      float lo=min(e,min(min(a,b),min(c,d))),hi=max(e,max(max(a,b),max(c,d)));
      vec3 n=texture2D(src,vUv+vec2(0.,px.y)).rgb+texture2D(src,vUv-vec2(0.,px.y)).rgb+texture2D(src,vUv+vec2(px.x,0.)).rgb+texture2D(src,vUv-vec2(px.x,0.)).rgb;
      if(on<.5||hi-lo<max(.045,hi*.11)){gl_FragColor=vec4(clamp(m+(m-n*.25)*crisp,0.,1.),1.);return;}
      vec2 g=vec2(-((a+b)-(c+d)),(a+c)-(b+d));float k=1./(min(abs(g.x),abs(g.y))+max((a+b+c+d)*.03125,.0078));g=clamp(g*k,-8.,8.)*px;
      vec3 p=.5*(texture2D(src,vUv-g/6.).rgb+texture2D(src,vUv+g/6.).rgb),q=p*.5+.25*(texture2D(src,vUv-g*.5).rgb+texture2D(src,vUv+g*.5).rgb);float z=L(q);vec3 o=z<lo||z>hi?p:q;gl_FragColor=vec4(clamp(o+(o-n*.25)*max(0.,crisp-.22)*.6,0.,1.),1.);}`);
  // The lens of the films: sharp at one distance, softer in front of it and behind. Only used while a film plays.
  const lensPass = pass({ src: { value: null }, depth: { value: null }, lens: { value: new T.Vector2(1, 1) }, at: { value: new T.Vector2(6, 0) }, px: { value: new T.Vector2() } }, `uniform sampler2D src;uniform highp sampler2D depth;uniform vec2 lens,at,px;
    float soft(vec2 u){float n=lens.x-texture2D(depth,u).x*lens.y;return clamp((abs(n*at.x-1.)-.10)*1.25,0.,1.)*at.y*(n*at.x>1.?1.1:1.);}
    void main(){float c=soft(vUv);vec3 sum=texture2D(src,vUv).rgb;float w=1.,turn=fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))*6.2832;
      if(at.y>.5)for(int i=0;i<${coarse ? 20 : 32};i++){float k=sqrt((float(i)+.5)/${coarse ? '20' : '32'}.)*at.y,a=turn*.12+float(i)*2.39996;vec2 u=vUv+vec2(cos(a),sin(a))*k*px;float s=soft(u),m=smoothstep(k-1.5,k+.5,max(min(s,c),s*step(c+1.,s)));vec3 q=texture2D(src,u).rgb;m*=1.+2.*smoothstep(.75,1.,dot(q,vec3(.333)));sum+=q*m;w+=m;}
      gl_FragColor=vec4(sum/w,1.);}`);
  let filmTarget = null, share = 1;
  let targets = null;
  function resize() {
    renderer.getDrawingBufferSize(size); size.set(Math.max(1, Math.round(size.x * share)), Math.max(1, Math.round(size.y * share))); if (targets && size.equals(old)) return; old.copy(size);
    for (const t of targets ? [targets.scene, targets.ao, targets.ao2, targets.out, ...targets.mips] : []) t.dispose();
    const s = target(size.x, size.y, false, true); s.texture.encoding = T.sRGBEncoding; s.depthTexture = new T.DepthTexture(s.width, s.height, T.UnsignedIntType);
    const mips = []; for (let i = 1; i <= 6; i++) mips.push(target(size.x / 2 ** (i + (coarse ? .6 : 0)), size.y / 2 ** (i + (coarse ? .6 : 0)), true));
    glimpse.t?.dispose(); glimpse.t?.depthTexture.dispose(); glimpse.t = null;
    targets = { scene: s, ao: target(size.x / 2, size.y / 2), ao2: target(size.x / 2, size.y / 2), out: target(size.x, size.y), mips };
  }
  // Smoke at half the size: big soft clouds one behind the other cost a phone more than all the rest. It is drawn by itself, a quarter of the
  // points, asks the distances of the picture what stands in front of it, and is laid over the picture in one go.
  const fog = { t: null, m: null, lay: null };
  function smokeOver(mesh) {
    const d = targets.scene.depthTexture, w = Math.ceil(size.x / 2), h = Math.ceil(size.y / 2); if (!fog.t || fog.t.width !== w || fog.t.height !== h) { fog.t?.dispose(); fog.t = target(w, h); }
    if (!fog.m) { const o = mesh.material; fog.m = new T.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, blending: T.CustomBlending, blendSrc: T.SrcAlphaFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.OneFactor, blendDstAlpha: T.OneMinusSrcAlphaFactor, uniforms: { ...o.uniforms, uTall: { value: 1 }, far9: { value: null }, px9: { value: new T.Vector2() } }, vertexShader: o.vertexShader, fragmentShader: 'uniform highp sampler2D far9;uniform vec2 px9;' + o.fragmentShader.replace('void main(){', 'void main(){if(texture2D(far9,gl_FragCoord.xy*px9).r<gl_FragCoord.z)discard;') }); fog.m.userData.level = true; }
    if (!fog.lay) { fog.lay = pass({ src: { value: null } }, 'uniform sampler2D src;void main(){gl_FragColor=texture2D(src,vUv);}'); Object.assign(fog.lay, { transparent: true, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor }); }
    fog.m.uniforms.uTall.value = h / 2; fog.m.uniforms.far9.value = d; fog.m.uniforms.px9.value.set(1 / w, 1 / h); const was = mesh.material, tint = renderer.getClearColor(new T.Color()), a = renderer.getClearAlpha(), up = mesh.parent, sh = renderer.shadowMap.needsUpdate;
    mesh.material = fog.m; mesh.visible = true; renderer.setClearColor(0x000000, 0); renderer.shadowMap.needsUpdate = false; fogScene.children[0] = mesh; renderer.setRenderTarget(fog.t); renderer.render(fogScene, camera); fogScene.children.length = 0; mesh.parent = up; mesh.material = was; renderer.setClearColor(tint, a); renderer.shadowMap.needsUpdate = sh;
    renderer.autoClear = false; fog.lay.uniforms.src.value = fog.t.texture; run(fog.lay, targets.scene); renderer.autoClear = true;
  }
  const fogScene = new T.Scene(); fogScene.autoUpdate = false;
  // What is drawn so far, colours and distances, for the water that comes next: one copy on the graphics chip, no second drawing of the world.
  const glimpse = { t: null, lens: new T.Vector4() };
  function grab() {
    if (!gl2 || !settings.gsea || cutback > 0 || (globalThis.SlimoJetUI?.U?.mine?.y || 0) > 260 || settings.quality < (coarse ? 2 : 1) || renderer.getRenderTarget() !== targets?.scene || typeof renderer.getContext().blitFramebuffer !== 'function') return null; const s = targets.scene, w = s.width, h = s.height;
    if (!glimpse.t) { const t = glimpse.t = target(w, h, false, true); t.texture.encoding = T.LinearEncoding; t.depthTexture = new T.DepthTexture(w, h, T.UnsignedIntType); renderer.setRenderTarget(t); renderer.setRenderTarget(s); }
    const gl = renderer.getContext(), a = renderer.properties.get(s).__webglFramebuffer, b = renderer.properties.get(glimpse.t).__webglFramebuffer; if (!a || !b) return null;
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, a); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, b); gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT, gl.NEAREST); gl.bindFramebuffer(gl.FRAMEBUFFER, a);
    const n = camera.near, f = camera.far; glimpse.lens.set(1 / n, (f - n) / (n * f), 1 / w, 1 / h); return { texture: glimpse.t.texture, depthTexture: glimpse.t.depthTexture, lens: glimpse.lens };
  }
  function run(material, output) { quad.material = material; renderer.setRenderTarget(output); renderer.render(quadScene, quadCam); }
  // Shadows tint, highlights tint (0.5 is neutral), saturation, contrast, glow, shafts, lift.
  const grades = {
    stage: [[.5, .5, .5], [.5, .5, .5], 1.36, 1.12, .34, 0, 1],
    meadow: [[.44, .49, .56], [.54, .51, .44], 1.32, 1.2, .5, 1.5, 1], rome: [[.46, .46, .56], [.55, .5, .44], 1.14, 1.12, .6, 1.6, 1.02],
    candy: [[.53, .46, .55], [.52, .505, .49], 1.22, 1.1, .42, .5, .98], frost: [[.42, .49, .6], [.505, .51, .51], 1.16, 1.16, .5, .9, .93],
    volcano: [[.5, .43, .5], [.57, .5, .42], 1.16, 1.16, .95, 1.8, 1.08], midnight: [[.44, .44, .62], [.52, .5, .52], 1.2, 1.12, .95, 1.7, 1.1]
  };
  let name = 'meadow', cutback = 0; const clock = { at: 0 };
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
  const join = m => { m.root.traverse(o => o.layers.enable(MIRROR_LAYER)); SlimoHills.solidAll(m.root); }; for (const m of fighters) join(m);
  function flash(x, y, z, color, power) { if (settings.reduced || settings.quality === 0 || power < sparkPower) return; sparkPower = power; sparkLight.color.setHex(color); sparkLight.position.set(x, y, z); }
  // Your own slime stands on the hill only while the picture is drawn. Everything else keeps counting from flat ground.
  function render(options) { if (globalThis.SlimoSnowCast?.on && globalThis.SlimoSnowCast.paint()) return; if (globalThis.SlimoYardUI?.on && globalThis.SlimoYardUI.paint()) return; if (globalThis.SlimoHangarUI?.on && globalThis.SlimoHangarUI.paint()) return; if (options.meadow && globalThis.SlimoTreeUI?.on) return; /* The skill map covers all of it: the graphics chip rests. */ const down = options.meadow ? [...new Set([fighters[0], ...fighters, ...publicRoom.models.values(), ...(globalThis.SlimoFriends?.models() || []), ...(globalThis.SlimoCinema?.cast || [])])].filter(m => m?.root && !m.full && (m.root.visible || m.cloth?.visible)).map(m => SlimoHills.stand(m)) : []; try { draw(options); } finally { for (const d of down) d(); } }
  function draw(options) {
    const time = performance.now() / 1000 % 3600; glsl.time.value = settings.reduced ? 3 : time;
    sparkPower *= .86; sparkLight.intensity = sparkPower < .02 ? 0 : sparkPower;
    if (options.meadow) { patch.field.update(camera, settings.quality, cutback, mode === 'public'); globalThis.SlimoFlora?.frame(camera, settings.quality, fighters[0].root.position); const { push } = patch.field; for (const [v, m] of [[push.value[0], fighters[0]], [push.value[2], nearOther()]]) { if (m) v.set(m.x ?? m.root.position.x, m.z ?? m.root.position.z, 1.9, (m.root ? m.root.position.y : m.y || 0) < .8 ? 1 : 0); else v.w = 0; } }
    { const was = clock.at; clock.at = performance.now(); if (options.meadow) globalThis.SlimoWeather?.frame({ camera, dt: Math.min(.1, (clock.at - was) / 1000), setting: globalThis.SlimoCinema?.on ? 1 : settings.weather, quality: settings.quality, reduced: settings.reduced, show: !globalThis.SlimoBag?.open, night: globalThis.SlimoSunlight.now.night }); else if (globalThis.SlimoWeather?.view) for (const m of [globalThis.SlimoWeather.view.streaks, globalThis.SlimoWeather.view.close1, globalThis.SlimoWeather.view.rings, globalThis.SlimoWeather.view.splash, ...globalThis.SlimoWeather.view.curtains]) m.visible = false; }
    const gpu = gl2 && settings.quality > 0; if (document.body.classList.contains('gpu-impact') !== gpu) document.body.classList.toggle('gpu-impact', gpu);
    if (!gl2 || settings.quality === 0) { mirrorOn.value = 0; if (options.meadow) weather(false, false); if (options.sky?.vol) options.sky.vol.value = 0; globalThis.SlimoScope?.render(renderer, scene, camera, options); sunLighting.render({ ...options, quality: 0 }); return; }
    const high = settings.quality === 2 && cutback === 0, stage = !!globalThis.SlimoBag?.open, grade = stage ? grades.stage : grades[name] || grades.rome;
    sunLighting.follow(options); resize();
    const clear = renderer.autoClear; renderer.autoClear = true;
    if (!options.meadow && ['frost', 'midnight', 'candy'].includes(name) && cutback < 2) drawMirror(high); else { mirrorOn.value = 0; weather(options.meadow && !stage, high); }
    if (options.sky?.vol) options.sky.vol.value = options.meadow && !stage && floatOk && globalThis.SlimoClouds?.will?.(settings.quality, cutback) ? 1 : 0;
    globalThis.SlimoScope?.render(renderer, scene, camera, options); const puffs = globalThis.SlimoJetUI?.fog, smoky = puffs?.visible && options.meadow; if (smoky) puffs.visible = false; renderer.setRenderTarget(targets.scene); renderer.render(scene, camera); if (smoky) smokeOver(puffs);
    const depth = targets.scene.depthTexture, u = finish.uniforms, useAo = cutback < 2 && settings.gao, shafts = !stage && settings.grays && !settings.reduced && cutback < 2 && !!sun.shadow.map;
    if (useAo) {
      shade.uniforms.depth.value = depth; shade.uniforms.inverse.value.copy(camera.projectionMatrixInverse); shade.uniforms.px.value.set(1 / targets.ao.width, 1 / targets.ao.height); shade.uniforms.reach.value = .62 * camera.projectionMatrix.elements[0]; shade.uniforms.taps.value = high ? 11 : 7; if (SKY1) { shade.uniforms.uCloudOn.value = options.meadow && !stage && SKY1.on ? 1 : 0; shade.uniforms.uToSun.value.copy(options.sunOffset).normalize(); shade.uniforms.uFrom.value = SlimoHills.frame[0] ? SlimoHills.frame[2] : 0; } shade.uniforms.world.value.copy(camera.matrixWorld); { const night = globalThis.SlimoSunlight.now.night; shade.uniforms.drift.value.set(-.62 * glsl.time.value * .012, -.5 * glsl.time.value * .012, options.meadow && !stage ? .8 * (1 - night) * (1 - (globalThis.SlimoWeather?.now.cloud || 0)) : 0); }
      run(shade, targets.ao); calm.uniforms.src.value = targets.ao.texture; calm.uniforms.px.value.copy(shade.uniforms.px.value); run(calm, targets.ao2);
    }
    const rays = shafts ? sunLighting.trace(depth, high) : null; if (rays) { u.rays.value = rays; const t = sunLighting.targets[1]; u.raysPx.value.set(1 / t.width, 1 / t.height); } else if (stage || cutback > 1) sunLighting.release();
    { const n = camera.near, f = camera.far; u.depth.value = depth; u.lens.value.set(1 / n, (f - n) / (n * f), Math.max(1, size.y / 620)); u.ink.value = cutback < 2 ? .92 * settings.gink * (globalThis.SlimoCinema?.F.ink ?? 1) : 0; u.air.value = options.meadow && !stage ? scene.fog.density * 1.6 : 0; }
    let view1 = targets.scene.texture; if (options.meadow && !stage) { const w = globalThis.SlimoWeather?.now, s = globalThis.SlimoSunlight.now, sea = globalThis.SlimoSea, storm = Math.max(sea?.big.value || 0, sea?.storm.value || 0); const go = { scene: view1, depth, camera, run, size, quality: settings.quality, cutback, coarse, night: s.night, warm: s.warm || 0, cloud: w?.cloud || 0, rain: w?.rain || 0, storm, flash: settings.reduced ? 0 : sea?.flash?.value || 0, mist: !settings.gmist ? 0 : Math.min(1, (w?.wet || 0) * .8 * (1 - (w?.rain || 0) * .5) + s.night * .22 + (s.warm || 0) * .30), air: options.sky?.air?.value || scene.fog.color, ...(() => { const q = globalThis.SlimoSunlight.now, D = globalThis.SlimoDay, p = q.pal || D.at(12), h = q.h; return { pal: p, high: q.real ? D.blend(p, D.at(h > 12 ? Math.max(12, h - .7) : Math.min(12, h + .7)), h > 15 && h < 20.5 || h > 3.5 && h < 8 ? 1 : 0) : p, look: q.look, real: q.sun || q.look }; })(), base: SlimoHills.frame[0] ? SlimoHills.frame[2] : 0, floatOk, jet: !!globalThis.SlimoJetUI?.U.mine, still: settings.reduced }; view1 = globalThis.SlimoClouds?.pass(go) || view1; if (globalThis.SlimoTsar?.on) { go.scene = view1; view1 = SlimoTsar.pass(go) || view1; } }
    // The glow in fewer rounds when the game had to go back, none at the last step.
    const m = targets.mips.slice(0, settings.gglow <= 0 || cutback > 2 ? 0 : cutback ? 4 : 6); if (m.length) { bright.uniforms.src.value = view1; bright.uniforms.px.value.set(1 / size.x, 1 / size.y); run(bright, m[0]);
    for (let i = 1; i < m.length; i++) { down.uniforms.src.value = m[i - 1].texture; down.uniforms.px.value.set(1 / m[i - 1].width, 1 / m[i - 1].height); run(down, m[i]); }
    renderer.autoClear = false;
    for (let i = m.length - 1; i > 0; i--) { up.uniforms.src.value = m[i].texture; up.uniforms.px.value.set(.5 / m[i].width, .5 / m[i].height); run(up, m[i - 1]); } }
    renderer.autoClear = true;
    u.src.value = view1; u.glow.value = targets.mips[0].texture; u.ao.value = targets.ao2.texture;
    u.use.value.set(useAo ? .62 : 0, rays ? grade[5] * (1 - (options.meadow ? globalThis.SlimoWeather?.now.cloud || 0 : 0) * .72) : 0, m.length ? grade[4] * .42 * settings.gglow : 0); u.shadow.value.setRGB(...grade[0]); u.light.value.setRGB(...grade[1]); u.sat.value = grade[2] * settings.gsat; u.contrast.value = 1 + (grade[3] - 1) * settings.gcon * (settings.gcon > 1 ? settings.gcon : 1) + (settings.gcon - 1) * .6; u.lift.value = grade[6] * settings.gbright; u.look.value.set(settings.gvig, settings.ggrain);
    { const h = options.meadow && settings.gheat ? globalThis.SlimoJetAir?.heat : null; if (h) { u.heat.value.set(...h.h); u.heatK.value.set(h.hr, h.heatOn); } else u.heatK.value.y = 0; } u.haze.value = name === 'volcano' && !options.meadow && !settings.reduced ? .0042 : 0; u.split.value = settings.reduced ? 0 : clamp(view.shake * .03, 0, .012);
    u.frame.value = { ink: 1, negative: 2, invert: 3 }[document.body.dataset.impactFrame] || 0; u.px.value.set(1 / size.x, 1 / size.y);
    run(finish, targets.out); let picture = targets.out; const film = globalThis.SlimoCinema?.lens || globalThis.SlimoPhoto?.lens;
    if (film && film[1] > 0 && settings.gdof && cutback < 2 && !u.frame.value) { if (!filmTarget || filmTarget.width !== size.x || filmTarget.height !== size.y) { filmTarget?.dispose(); filmTarget = target(size.x, size.y); } const q = lensPass.uniforms; q.src.value = targets.out.texture; q.depth.value = depth; q.lens.value.set(u.lens.value.x, u.lens.value.y); q.at.value.set(film[0], film[1] * size.y * .0125); q.px.value.copy(u.px.value); run(lensPass, filmTarget); picture = filmTarget; } else if (!film && filmTarget) { filmTarget.dispose(); filmTarget = null; }
    edges.uniforms.src.value = picture.texture; edges.uniforms.px.value.set(1 / size.x, 1 / size.y); edges.uniforms.crisp.value = Math.max(0, .22 + (1 / share - 1) * .8) + settings.gsharp * .75; edges.uniforms.on.value = settings.ganti ? 1 : 0; run(edges, null);
    renderer.autoClear = clear;
  }
  // Puddles: a real mirror on High, the last picture on Medium, the colours of the sky on Low. The mirror is small, drawn every
  // second frame and only while there is water to see it in; its memory is given back when the ground is dry again.
  const puddle = { turn: 0, held: false, view: new T.Matrix4() };
  function weather(on, high) {
    const W = globalThis.SlimoWeather; if (!W?.view) return; const s = W.shared, wet = W.now.wet > .03 && on && camera.position.y < 45;
    if (!wet) { if (puddle.held) { puddle.held = false; mirrorTarget.t?.dispose(); mirrorTarget.t = null; mirrorMap.value = null; } s.gfxWet.value[2] = 0; s.gfxSeen.value = s.gfxMirror.value = W.view.blank; return; }
    if (high && settings.gmirror) {
      if (!puddle.held || ++puddle.turn % 2) { s.gfxMirror.value = W.view.blank; s.gfxWet.value[2] = 0; const auto = renderer.shadowMap.autoUpdate, far = camera.far; renderer.shadowMap.autoUpdate = false; camera.far = 95; camera.updateProjectionMatrix(); drawMirror(true, 2.6, [patch.field.group, meadowFloor, globalThis.SlimoFlora?.group, W.view.streaks, W.view.rings, W.view.splash, W.view.veil]); camera.far = far; camera.updateProjectionMatrix(); renderer.shadowMap.autoUpdate = auto; mirrorOn.value = 0; puddle.held = true; }
      s.gfxMirror.value = mirrorTarget.t.texture; s.gfxMirrorMatrix.value.copy(mirrorMatrix.value); s.gfxWet.value[2] = 2;
    } else { camera.updateMatrixWorld(); s.gfxSeenBy.value.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); s.gfxSeen.value = targets.out.texture; s.gfxWet.value[2] = 1; }
  }
  globalThis.SlimoWeather?.start({ T, scene, root: groveRoot, sky: groveSky.material, sunAt: meadowSun, wind: SlimoTrees.shared.uWind, coarse });
  // Whoever else is closest, so grass also parts for friends, rivals and monsters.
  function nearOther() { const p = fighters[0].root.position; let best = fighters[1].root.visible ? fighters[1] : null, least = 14; if (mode !== 'public') return best; best = null; for (const m of publicRoom.models.values()) { const d = Math.hypot(m.x - p.x, m.z - p.z); if (d < least) { least = d; best = m; } } for (const m of globalThis.SlimoLandView?.all() || []) { const d = Math.hypot(m.x - p.x, m.z - p.z); if (d < least) { least = d; best = m; } } return best; }
  // Called when the frame rate stays low after resolution has already dropped.
  function ease(what) { if (what === 'world' && SlimoLoad.more()) return true; if (cutback < 3) { cutback++; return true; } return SlimoLoad.more(); }
  return { render, grab, join, environment, flash, ease, reset(all = true) { cutback = 0; if (all) SlimoLoad.reset(); }, get sharpens() { return gl2; }, get scale() { return share; }, set scale(v) { share = v; }, rough, get cutback() { return cutback; }, detail, grass: patch.field.push.value, field: patch.field };
})();
globalThis.SlimoFlash = SlimoGraphics.flash;
