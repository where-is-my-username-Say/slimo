'use strict';
// Living darkness for the films and the last fight: the Dark Lord's shadow, smoke, tentacles, and slimes whose face and skin can
// be taken over. Everything is asked for again each frame (Shade.lord, puff, arm, soul); end() hides what nobody asked for.
// Nothing is built before the first use. Loads before slimo-cinema.js.
globalThis.SlimoShade = (() => {
  const T = globalThis.THREE, TAU = Math.PI * 2, lift = (x, z) => globalThis.SlimoHills?.lift(x, z) || 0, time = { value: 0 }, lin = hex => new T.Color(hex).convertSRGBToLinear();
  const mix = (a, b, f) => a + (b - a) * f, clamp1 = v => Math.max(0, Math.min(1, v));

  // ------------------------------------------------------------ shapes from distances: smooth, joined bodies instead of stacked balls
  const ball = (p, x, y, z, rx, ry = rx, rz = rx) => { const a = (p[0] - x) / rx, b = (p[1] - y) / ry, c = (p[2] - z) / rz, k = Math.hypot(a, b, c); return (k - 1) * Math.min(rx, ry, rz); };
  const bone = (p, a, b, ra, rb) => { const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], h = clamp1(((p[0] - a[0]) * dx + (p[1] - a[1]) * dy + (p[2] - a[2]) * dz) / (dx * dx + dy * dy + dz * dz)); return Math.hypot(p[0] - a[0] - dx * h, p[1] - a[1] - dy * h, p[2] - a[2] - dz * h) - mix(ra, rb, h); };
  const join = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; };
  // Surface nets: one point per cell that the surface crosses, joined into quads.
  function carve(dist, lo, hi, step) {
    const n = [0, 1, 2].map(i => Math.ceil((hi[i] - lo[i]) / step) + 1), [nx, ny, nz] = n, grid = new Float32Array(nx * ny * nz), id = (i, j, k) => i + nx * (j + ny * k), p = [0, 0, 0];
    for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { p[0] = lo[0] + i * step; p[1] = lo[1] + j * step; p[2] = lo[2] + k * step; grid[id(i, j, k)] = dist(p); }
    const at = new Int32Array(nx * ny * nz).fill(-1), pos = [], nor = [], faces = [], edges = []; for (let a = 0; a < 8; a++) for (const b of [1, 2, 4]) if (!(a & b)) edges.push([a, a | b]);
    for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
      const v = []; let inside = 0; for (let c = 0; c < 8; c++) { const d = grid[id(i + (c & 1), j + (c >> 1 & 1), k + (c >> 2))]; v.push(d); if (d < 0) inside++; } if (!inside || inside === 8) continue;
      let x = 0, y = 0, z = 0, m = 0; for (const [a, b] of edges) if ((v[a] < 0) !== (v[b] < 0)) { const f = v[a] / (v[a] - v[b]); x += mix(a & 1, b & 1, f); y += mix(a >> 1 & 1, b >> 1 & 1, f); z += mix(a >> 2, b >> 2, f); m++; }
      p[0] = lo[0] + (i + x / m) * step; p[1] = lo[1] + (j + y / m) * step; p[2] = lo[2] + (k + z / m) * step; at[id(i, j, k)] = pos.length / 3; pos.push(...p); const e = step * .5, g = [0, 1, 2].map(q => { const s = p[q]; p[q] = s + e; const a = dist(p); p[q] = s - e; const b = dist(p); p[q] = s; return a - b; }), l = Math.hypot(...g) || 1; nor.push(g[0] / l, g[1] / l, g[2] / l);
    }
    const quad = (a, b, c, d, flip) => { if (Math.min(a, b, c, d) < 0) return; if (flip) faces.push(a, c, b, a, d, c); else faces.push(a, b, c, a, c, d); };
    for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const o = grid[id(i, j, k)] < 0; if (o !== grid[id(i + 1, j, k)] < 0) quad(at[id(i, j - 1, k - 1)], at[id(i, j, k - 1)], at[id(i, j, k)], at[id(i, j - 1, k)], !o); if (o !== grid[id(i, j + 1, k)] < 0) quad(at[id(i - 1, j, k - 1)], at[id(i - 1, j, k)], at[id(i, j, k)], at[id(i, j, k - 1)], !o); if (o !== grid[id(i, j, k + 1)] < 0) quad(at[id(i - 1, j - 1, k)], at[id(i, j - 1, k)], at[id(i, j, k)], at[id(i - 1, j, k)], !o); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setIndex(faces); g.computeBoundingSphere(); return g;
  }
  // Hunched, hooded, a long snout, and ears so torn that they pass for horns.
  const torso = q => {
    const p = [Math.abs(q[0]), q[1], q[2]]; let d = bone(p, [0, .1, -.15], [0, 1.9, -.2], 1.22, .86); d = join(d, ball(p, 0, 2.3, -.32, 1.12, .6, .68), .4); d = join(d, ball(p, 1, 2.22, -.1, .48, .5, .5), .35);
    let h = join(ball(p, 0, 3.02, .4, .56, .52, .6), bone(p, [0, 2.96, .7], [0, 2.7, 1.5], .36, .1), .3); h = join(h, bone(p, [0, 2.62, .5], [0, 2.38, 1.12], .26, .08), .12); h = join(h, ball(p, 0, 3.1, .02, .72, .7, .58), .22);
    h = join(h, bone(p, [.4, 3.4, .1], [.86, 4.1, -.05], .27, .25), .2); h = join(h, bone(p, [.86, 4.1, -.05], [1.3, 4.9, -.3], .24, .12), .18); h = join(h, bone(p, [1.3, 4.9, -.3], [1.22, 5.55, -.75], .12, .01), .12); return join(d, h, .42);
  };
  const limb = p => {
    let d = join(bone(p, [0, 0, 0], [.75, -.75, .2], .4, .25), bone(p, [.75, -.75, .2], [.7, -1.2, 1.15], .25, .17), .2); d = join(d, ball(p, .7, -1.24, 1.3, .28, .18, .28), .15);
    for (const [x, y, z, a, b, c] of [[-.22, .02, .18, -.4, -.12, .62], [-.06, .05, .24, -.1, -.1, .85], [.12, .04, .22, .2, -.12, .78], [.24, -.02, .08, .5, -.2, .45]]) { const k = [.7 + x, -1.24 + y, 1.3 + z], t = [.7 + a, -1.24 + b, 1.3 + c], m = [mix(k[0], t[0], .5), mix(k[1], t[1], .5) + .1, mix(k[2], t[2], .5)]; d = join(d, bone(p, k, m, .11, .08), .06); d = join(d, bone(p, m, t, .08, .004), .04); } return d;
  };

  // ------------------------------------------------------------ what it is made of
  const NOISE = `float h3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
    float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
    float fb(vec3 p){return n3(p)*.55+n3(p*2.1+7.)*.3+n3(p*4.3+3.)*.15;}`;
  // Blends without touching the picture's alpha, which the outlines are read from.
  const soft = { transparent: true, blending: T?.CustomBlending, blendSrc: T?.SrcAlphaFactor, blendDst: T?.OneMinusSrcAlphaFactor, blendSrcAlpha: T?.ZeroFactor, blendDstAlpha: T?.OneFactor, toneMapped: false };
  const level = m => { m.userData.level = true; return m; };
  const inkCode = `uniform float time,gone,power;uniform vec3 rimTone;varying vec3 vN,vE,vP;`;
  function inkMaterial(shell) {
    return level(new T.ShaderMaterial({ ...soft, transparent: shell > 0, blending: shell > 0 ? soft.blending : T.NoBlending, side: T.DoubleSide, depthWrite: shell === 0, uniforms: { time, gone: { value: 0 }, power: { value: 1 }, rimTone: { value: lin(0xa44bff) }, shell: { value: shell } },
      vertexShader: `uniform float time,shell;varying vec3 vN,vE,vP;void main(){vec3 p=position;vP=p;float w=sin(p.x*2.1+time*1.3)*sin(p.y*1.7-time*1.9)*sin(p.z*2.3+time);p+=normal*(w*.07+shell*(.34+.16*sin(p.y*3.+time*2.)));p.y+=shell*.28;p.x+=sin(time*.9+p.y*.8)*.05*p.y;vec4 e=modelViewMatrix*vec4(p,1.);vE=-e.xyz;vN=normalMatrix*normal;gl_Position=projectionMatrix*e;}`,
      fragmentShader: NOISE + inkCode + `uniform float shell;void main(){vec3 n=normalize(vN),v=normalize(vE);float rim=pow(1.-abs(dot(n,v)),2.4),flow=fb(vP*vec3(1.5,1.1,1.5)+vec3(0.,-time*.95,time*.2));
        float foot=smoothstep(1.15,-.1,vP.y)*.78*step(-.6,vP.y)*power;if(flow<max(foot,gone*1.15))discard;
        if(shell>0.){float edge=flow-(.36+shell*.34);if(edge<0.)discard;vec3 c=mix(vec3(.010,.004,.022),rimTone*.55,smoothstep(.10,0.,edge)*(.22+.5*shell));gl_FragColor=vec4(c,smoothstep(0.,.07,edge)*(.92-shell*.45));}
        else{float vein=smoothstep(.035,0.,abs(flow-.52))*.5;vec3 c=vec3(.008,.003,.018)+rimTone*(rim*(.14+1.0*flow*flow)+vein*.028)+rimTone*smoothstep(.12,0.,flow-max(foot,gone*1.15))*.9*step(.02,max(foot,gone));gl_FragColor=vec4(c,1.);}
        #include <encodings_fragment>
      }` }));
  }
  const glowMaterial = () => level(new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.SrcAlphaFactor, blendDst: T.OneFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor, toneMapped: false, uniforms: { tone: { value: new T.Color() }, a: { value: 1 } }, vertexShader: 'varying vec2 u;void main(){u=uv*2.-1.;vec4 c=modelViewMatrix*vec4(0.,0.,0.,1.);c.xy+=position.xy*vec2(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz));c.z+=.25;gl_Position=projectionMatrix*c;}', fragmentShader: 'varying vec2 u;uniform vec3 tone;uniform float a;void main(){float d=length(u),k=max(0.,1.-d);gl_FragColor=vec4(tone,k*k*k*a);\n#include <encodings_fragment>\n}' }));
  let shapes = null; const parts = () => shapes ||= { torso: carve(torso, [-1.9, -1.45, -1.75], [1.9, 5.8, 1.85], .1), limb: carve(limb, [-.6, -1.75, -.6], [1.5, .6, 2.4], .065), card: new T.PlaneGeometry(2, 2) };

  // ------------------------------------------------------------ the Dark Lord
  const lords = new Map(), violet = T && lin(0xa44bff);
  function makeLord() {
    const g = parts(), root = new T.Group(), skins = [0, .3, .62, 1].map(inkMaterial), all = [], layer = (geo, to) => skins.forEach((m, i) => { const q = new T.Mesh(geo, m); q.renderOrder = 20 + i; q.frustumCulled = false; to.add(q); all.push(q); }); layer(g.torso, root);
    const arms = [-1, 1].map(e => { const a = new T.Group(); a.position.set(e * .98, 2.2, 0); a.scale.x = e; layer(g.limb, a); root.add(a); return a; }), eyes = [-1, 1].map(e => { const q = new T.Group(), hot = new T.Mesh(g.card, level(new T.ShaderMaterial({ ...soft, depthWrite: false, side: T.DoubleSide, uniforms: { open: { value: 1 }, tone: { value: lin(0xffc21e) } }, vertexShader: 'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u;uniform float open;uniform vec3 tone;void main(){float x=u.x,lid=(1.-x*x)*.62*open,top=lid*(.55-.5*x),low=-lid*.8,a=smoothstep(top+.05,top-.05,u.y)*smoothstep(low-.05,low+.05,u.y);if(a<.02)discard;float c=smoothstep(.5,0.,length(u*vec2(1.2,1.6)));gl_FragColor=vec4(mix(tone*1.3,vec3(3.,2.7,1.8),c),a);\n#include <encodings_fragment>\n}' }))), halo = new T.Mesh(g.card, glowMaterial()); hot.renderOrder = 30; halo.renderOrder = 31; halo.material.uniforms.tone.value.copy(lin(0xffa51e)); hot.scale.set(-e * .23, .2, 1); halo.scale.setScalar(.62); q.position.set(e * .4, 3.3, .98); q.rotation.set(-.12, e * .42, 0); q.add(hot, halo); root.add(q); return { q, hot, halo }; });
    root.traverse(o => { o.castShadow = o.receiveShadow = false; }); scene.add(root); return { root, skins, arms, eyes };
  }
  // k is its size; about five k high. o: raise and reach 0..1, gone 0..1 (falls apart), blind, calm feet (no smoke at the floor)
  function lord(id, x, y, z, yaw, k, o = {}) {
    let q = lords.get(id); if (!q) lords.set(id, q = makeLord()); q.used = true; const s = time.value, up = lift(x, z), raise = o.raise || 0, reach = o.reach || 0; q.root.visible = true; q.root.position.set(x, y + up, z); q.root.rotation.set(Math.sin(s * .7) * .03 + (o.lean || 0), yaw, Math.sin(s * .9) * .03); q.root.scale.setScalar(k);
    q.arms.forEach((a, i) => { const w = Math.sin(s * 1.1 + i * 2) * .08, e = i ? 1 : -1; a.rotation.set(-raise * 1.5 - reach * .5 + w, e * (-.15 + reach * -.35), e * (raise * .75 + w * .6)); }); for (const m of q.skins) { m.uniforms.gone.value = o.gone || 0; m.uniforms.power.value = o.feet ?? 1; m.uniforms.rimTone.value.copy(violet).multiplyScalar(o.rim ?? 1); } q.skins[0].depthWrite = !o.sky; q.skins[0].transparent = !!o.sky; // Against the sky it must not catch the light shafts.
    for (const e of q.eyes) { const blink = Math.sin(s * .8) > .985 ? .1 : 1; e.q.visible = !o.blind && (o.gone || 0) < .5; e.hot.material.uniforms.open.value = blink * (o.open ?? 1); e.halo.material.uniforms.a.value = .5 + Math.sin(s * 6) * .08; }
    if (o.smoke !== 0) for (let i = 0; i < 22; i++) { const f = (s * .22 + i * .618) % 1, a = i * 2.4 + s * .3, d = (1.25 + f * .5) * k, h = i % 3 ? f * 1.4 : 1.5 + f * 3; puff(x + Math.sin(a) * d * (i % 3 ? 1 : .6), y + h * k, z + Math.cos(a) * d * (i % 3 ? 1 : .55), (.55 + f * .7) * k, .55 * Math.sin(f * Math.PI) * (1 - (o.gone || 0)), a + f, i); }
  }

  // ------------------------------------------------------------ smoke: soft cards with a rolling edge, lit from above
  const MANY = 900; let fog = null, count = 0, skipped = 0; // weaker phones get fewer, slightly bigger ones
  function makeFog() {
    const n = 128, d = new Uint8Array(n * n * 4), wave = (x, y, f, s) => { const i = Math.floor(x * f), j = Math.floor(y * f), u = x * f - i, v = y * f - j, r = (a, b) => { const q = Math.sin((a % f + f) % f * 127.1 + (b % f + f) % f * 311.7 + s * 74.7) * 43758.5453; return q - Math.floor(q); }, e = t => t * t * (3 - 2 * t); return mix(mix(r(i, j), r(i + 1, j), e(u)), mix(r(i, j + 1), r(i + 1, j + 1), e(u)), e(v)); };
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = x / n, v = y / n, k = (y * n + x) * 4, f = s => wave(u, v, 4, s) * .5 + wave(u, v, 8, s + 1) * .27 + wave(u, v, 16, s + 2) * .15 + wave(u, v, 32, s + 3) * .08; d[k] = f(1) * 255; d[k + 1] = f(9) * 255; d[k + 2] = 0; d[k + 3] = 255; }
    const tex = new T.DataTexture(d, n, n, T.RGBAFormat); tex.wrapS = tex.wrapT = T.RepeatWrapping; tex.magFilter = T.LinearFilter; tex.minFilter = T.LinearMipmapLinearFilter; tex.generateMipmaps = true; tex.needsUpdate = true;
    const g = new T.InstancedBufferGeometry(), card = new T.PlaneGeometry(2, 2); g.index = card.index; g.setAttribute('position', card.attributes.position); const at = new T.InstancedBufferAttribute(new Float32Array(MANY * 4), 4), more = new T.InstancedBufferAttribute(new Float32Array(MANY * 4), 4); at.setUsage(T.DynamicDrawUsage); more.setUsage(T.DynamicDrawUsage); g.setAttribute('at', at); g.setAttribute('more', more); g.instanceCount = 0;
    const m = level(new T.ShaderMaterial({ ...soft, depthWrite: false, uniforms: { time, tex: { value: tex }, ink: { value: lin(0x120720) }, glow: { value: lin(0x7a35c8) } }, vertexShader: 'attribute vec4 at,more;varying vec2 u;varying vec4 m;varying float far;void main(){u=position.xy;m=more;float c=cos(more.y),s=sin(more.y);vec4 e=viewMatrix*vec4(at.xyz,1.);e.xy+=mat2(c,s,-s,c)*position.xy*at.w;far=-e.z;gl_Position=projectionMatrix*e;}',
      fragmentShader: 'uniform sampler2D tex;uniform float time;uniform vec3 ink,glow;varying vec2 u;varying vec4 m;varying float far;void main(){float r=length(u);if(r>1.)discard;vec2 q=u*.34+vec2(m.z*.37,m.z*.61);float a=texture2D(tex,q+vec2(time*.02,-time*.05)).r,b=texture2D(tex,q*1.7-vec2(time*.03,time*.04)).g,d=a*.62+b*.38;float body=smoothstep(.30,.62,d*1.15+(.42-r)*.95);if(body<.01)discard;float c=cos(m.y),s=sin(m.y),h=u.x*s+u.y*c;float lit=clamp((d-.45)*2.2+h*.35,0.,1.);vec3 col=mix(ink,glow,lit*lit*(.35+m.w));gl_FragColor=vec4(col,body*m.x*smoothstep(.4,2.4,far));\n#include <encodings_fragment>\n}' }));
    const mesh = new T.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 26; scene.add(mesh); return { mesh, g, at, more };
  }
  // seed chooses the shape, glow 0..1 how much violet there is in it
  function puff(x, y, z, size, alpha, turn = 0, seed = 0, glow = .25) { if (alpha <= .01 || count >= MANY) return; const thin = (coarse ? [.35, .5, .7] : [.5, .8, 1])[settings.quality] ?? 1; if (thin < 1) { if (((seed * 7 + count) * .618) % 1 > thin) { if (++skipped % 4) return; } size *= 1.12; } fog ||= makeFog(); fog.at.setXYZW(count, x, y + (y < 60 ? lift(x, z) : 0), z, size); fog.more.setXYZW(count, alpha, turn, seed, glow); count++; }

  // ------------------------------------------------------------ tentacles along a curve of four points
  const arms = []; let used = 0;
  function makeArm() {
    const U = 30, V = 8, pos = [], idx = []; for (let i = 0; i <= U; i++) for (let j = 0; j < V; j++) pos.push(i / U, j / V * TAU, 0); for (let i = 0; i < U; i++) for (let j = 0; j < V; j++) { const a = i * V + j, b = i * V + (j + 1) % V; idx.push(a, b, a + V, b, b + V, a + V); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
    const m = level(new T.ShaderMaterial({ side: T.DoubleSide, toneMapped: false, uniforms: { time, p: { value: [0, 1, 2, 3].map(() => new T.Vector3()) }, size: { value: new T.Vector2(.3, .02) }, grown: { value: 1 }, seed: { value: 0 }, coil: { value: 0 }, rimTone: { value: lin(0xa44bff) } },
      vertexShader: `uniform vec3 p[4];uniform vec2 size;uniform float time,grown,seed,coil;varying vec3 vN,vE,vP;vec3 at(float u){if(coil>.5){float th=p[2].x+u*p[1].z*6.2832+sin(time*2.+u*5.)*.08,k=p[1].x*(1.06+.05*sin(u*20.-time*6.))*sqrt(max(.05,1.-pow(u*p[2].y,2.2)));return p[0]+vec3(cos(th)*k,u*p[1].y,sin(th)*k);}float v=1.-u;vec3 q=p[0]*v*v*v+p[1]*3.*v*v*u+p[2]*3.*v*u*u+p[3]*u*u*u;float w=sin(u*3.1416)*size.x;return q+vec3(sin(u*9.-time*5.+seed),cos(u*7.-time*4.+seed*2.),sin(u*8.-time*4.5+seed*3.))*w*.8;}
        void main(){float u=position.x*grown,a=position.y;vec3 c=at(u),d=normalize(at(min(1.,u+.02))-at(max(0.,u-.02))),s=normalize(cross(d,abs(d.y)>.9?vec3(1.,0.,0.):vec3(0.,1.,0.))),t=cross(s,d),n=s*cos(a)+t*sin(a);float r=mix(size.x,size.y,pow(position.x,.8))*(1.+.22*sin(u*26.-time*7.+seed)+.12*sin(a*3.+u*30.));vP=vec3(u*8.,a,seed);vec4 e=viewMatrix*vec4(c+n*r,1.);vE=-e.xyz;vN=mat3(viewMatrix)*n;gl_Position=projectionMatrix*e;}`,
      fragmentShader: NOISE + `uniform float time;uniform vec3 rimTone;varying vec3 vN,vE,vP;void main(){float rim=pow(1.-abs(dot(normalize(vN),normalize(vE))),2.),f=fb(vec3(vP.x*1.2-time*1.6,sin(vP.y)*1.5,cos(vP.y)*1.5+vP.z));gl_FragColor=vec4(vec3(.008,.003,.018)+rimTone*(rim*(.15+1.2*f*f)+smoothstep(.05,0.,abs(f-.5))*.04),1.);\n#include <encodings_fragment>\n}` }));
    const mesh = new T.Mesh(g, m); mesh.frustumCulled = false; scene.add(mesh); return { mesh, m };
  }
  // pts: four [x, y, z]. grown 0..1 lets it shoot out of the first one.
  function arm(pts, r0, r1, grown = 1, seed = 0) { if (grown <= .01) return; const a = arms[used] ||= makeArm(); used++; a.mesh.visible = true; pts.forEach((p, i) => a.m.uniforms.p.value[i].set(p[0], p[1] + (p[1] < 60 ? lift(p[0], p[2]) : 0), p[2])); a.m.uniforms.size.value.set(r0, r1); a.m.uniforms.grown.value = Math.min(1, grown); a.m.uniforms.seed.value = seed; a.m.uniforms.coil.value = 0; }
  // One that winds itself around something from below: radius, height and how many times.
  function coil(x, y, z, radius, height, turns, from, thick, grown, seed = 0, dome = .85) { if (grown <= .01) return; arm([[x, y, z], [0, 0, 0], [0, 0, 0], [0, 0, 0]], thick, thick * .25, grown, seed); const u = arms[used - 1].m.uniforms; u.p.value[1].set(radius, height, turns); u.p.value[2].set(from, dome, 0); u.coil.value = 1; }

  // ------------------------------------------------------------ a slime with a soul: its face is drawn on its skin, and ink can climb it
  const souls = []; let live = 0, dome = null;
  function makeSoul() {
    if (!dome) { const line = []; for (let i = 0; i <= 30; i++) { const f = i / 30, a = f * Math.PI / 2; line.push(new T.Vector2(Math.max(.0001, Math.cos(a) ** .78 * (1 + .05 * Math.sin(f * Math.PI))), Math.sin(a) ** .92 * 1.56)); } line.unshift(new T.Vector2(.9, -.02), new T.Vector2(.0001, -.02)); line.sort((a, b) => 0); const ordered = [line[1], line[0], ...line.slice(2)]; dome = new T.LatheGeometry(ordered, 48); dome.rotateY(Math.PI); }
    const m = level(new T.ShaderMaterial({ side: T.DoubleSide, toneMapped: false, uniforms: { time, tone: { value: new T.Color() }, ink: { value: 0 }, rage: { value: 0 }, wild: { value: 0 }, shut: { value: 0 }, fear: { value: 0 }, gaze: { value: new T.Vector2() }, dim: { value: 0 }, seed: { value: 0 }, sun: { value: new T.Vector3(-.56, .64, .5).normalize() }, eye: { value: lin(0xff1838) }, fit: { value: 1 } },
      vertexShader: NOISE + `uniform float time,rage,seed;varying vec3 vN,vE,vP,vW;void main(){vec3 p=position,n=normalize(normal);if(p.y<0.)n=vec3(0.,-1.,0.);float k=n3(p*2.6+vec3(seed,-time*5.,time*3.))-.35,s=pow(max(0.,n3(p*4.+vec3(time*4.,seed,-time*6.))-.45),1.5)*4.;p+=n*rage*(k*.35+s*.7)*smoothstep(-.1,.4,p.y);vP=position;vec4 e=modelViewMatrix*vec4(p,1.);vE=-e.xyz;vN=normalMatrix*n;vW=mat3(modelMatrix)*n;gl_Position=projectionMatrix*e;}`,
      fragmentShader: NOISE + `uniform float time,ink,rage,wild,shut,fear,dim,seed,fit;uniform vec2 gaze;uniform vec3 tone,sun,eye;varying vec3 vN,vE,vP,vW;
        float oval(vec2 p,vec2 r){return (length(p/r)-1.)*min(r.x,r.y);}float fill(float d){return smoothstep(.012,-.012,d);}
        void main(){vec3 n=normalize(vN),v=normalize(vE),w=normalize(vW);if(!gl_FrontFacing){n=-n;w=-w;}float l=dot(w,normalize(sun)),r=1.-max(0.,dot(n,v)),h=vP.y/1.56;
          vec3 c=tone*mix(.50,1.04,smoothstep(-.22,.12,l));c=mix(c,c*c*1.2,smoothstep(.35,0.,h)*.35);c+=tone*pow(r,3.)*.55+vec3(1.,.98,.92)*pow(r,5.)*.18;
          vec3 half0=normalize(normalize((viewMatrix*vec4(sun,0.)).xyz)+v);c+=vec3(1.)*smoothstep(.975,.985,dot(n,half0))*.55;
          // The face, flat on the front: x around the body, y up.
          if(vP.z>0.){vec2 f=vec2(atan(vP.x,vP.z),vP.y);vec2 m=vec2(abs(f.x),f.y);float big=1.+fear*.14;
            float cheek=fill(oval(m-vec2(.62,.66),vec2(.13,.075))+.02);c=mix(c,vec3(1.,.36,.46)*.95,cheek*.55*(1.-ink));
            vec2 e=m-vec2(.36,.94);float open=1.-shut,d=oval(e,vec2(.165*big,max(.02,.255*open*big)));
            float white=fill(d-.022)*fear;c=mix(c,vec3(.95),white);vec2 look=vec2(f.x>0.?e.x-gaze.x:e.x+gaze.x,e.y-gaze.y);float iris=fear>.5?fill(oval(look,vec2(.07,.10)*(1.-.3*fear))):fill(d);vec3 deep=mix(vec3(.035,.018,.085),vec3(.20,.12,.42),smoothstep(0.,-.24,e.y));
            c=mix(c,deep,iris*step(.12,open));vec2 g=vec2(e.x*(f.x>0.?1.:-1.),e.y);float shine=fill(oval(g-vec2(-.045,.095),vec2(.055,.075)))+fill(oval(g-vec2(.055,-.09),vec2(.028,.036)))*.8;c=mix(c,vec3(1.),clamp(shine,0.,1.)*iris*step(.5,open));
            if(shut>.6){float s=abs(e.y+.02+e.x*e.x*2.4-.04);c=mix(c,vec3(.05,.02,.09),fill(s-.018)*step(abs(e.x),.16));}
            vec2 o=vec2(f.x,f.y-.66);float smile=abs(o.y-o.x*o.x*3.2+.03)-.018;float mouth=fear>.5?fill(oval(o+vec2(0.,.02),vec2(.085,.10+.02*sin(time*30.)))):fill(smile)*step(abs(o.x),.16);c=mix(c,vec3(.16,.03,.09),mouth*(1.-wild));}
          // What climbs: veins first, then everything.
          float q=fb(vP*2.3+seed),front=ink*1.35-.42+ink*ink*ink*1.2+(q-.5)*.95,black=smoothstep(h-.05,h+.05,front),vein=smoothstep(.055,.0,abs(fb(vP*vec3(3.4,1.8,3.4)+seed*2.)-.5))*smoothstep(h-.55,h,front)*step(.001,ink);
          float all=max(black,vein*.95);vec3 dark=vec3(.010,.004,.022)+vec3(.36,.08,.95)*pow(r,2.2)*(.12+.7*fb(vP*3.+vec3(0.,-time*2.,0.)));c=mix(c,dark,all);c+=vec3(.75,.18,1.4)*smoothstep(.10,0.,abs(front-h))*step(.001,ink)*(1.-step(1.6,front))*1.3;
          if(wild>0.&&vP.z>0.){vec2 m=vec2(abs(atan(vP.x,vP.z)),vP.y),e=m-vec2(.37,.95);float lid=.17-(.34-e.x)*.42,d=max(oval(e,vec2(.20,.22)),e.y-lid+.02);float k=fill(d)*wild,ang=atan(e.y,e.x),rr=length(e/vec2(.20,.22));float sp=.5+.5*sin(ang*1.+rr*13.-time*9.);c=mix(c,mix(eye*1.6,eye*.25,smoothstep(.35,.65,sp)),k);c=mix(c,vec3(3.,1.9,2.1),k*smoothstep(.3,.16,rr));c+=eye*wild*.9*smoothstep(.16,0.,max(d,0.))*(1.-k);
            vec2 o=vec2(atan(vP.x,vP.z),vP.y-.56);float tooth=abs(fract(o.x*7.+.5)-.5)*.16,jaw=max(abs(o.x)-.36,abs(o.y-o.x*o.x*.5)-.085);c=mix(c,eye*.5,fill(jaw)*wild);c=mix(c,vec3(1.),fill(max(jaw+.012,tooth-abs(o.y-o.x*o.x*.5)+.0))*wild*.9);}
          c*=1.-dim*.55*vec3(1.,.9,.6);gl_FragColor=vec4(c,1.);
          #include <encodings_fragment>
        }` }));
    const mesh = new T.Mesh(dome, m); mesh.frustumCulled = false; scene.add(mesh); return { mesh, m };
  }
  // o: wide, tall, tilt, roll, ink, rage, wild, shut, fear, gaze [x, y], dim
  function soul(x, y, z, yaw, k, color, o = {}) {
    const a = souls[live] ||= makeSoul(); live++; const u = a.m.uniforms, w = (o.wide ?? 1) * k; a.mesh.visible = true; a.mesh.position.set(x, y + (y < 60 ? lift(x, z) : 0), z); a.mesh.rotation.set(o.tilt || 0, yaw, o.roll || 0, 'YXZ'); a.mesh.scale.set(w, (o.tall ?? 1) * k, w); u.tone.value.setHex(color).convertSRGBToLinear();
    for (const n of ['ink', 'rage', 'wild', 'shut', 'fear', 'dim']) u[n].value = o[n] || 0; u.seed.value = o.seed || 0; u.gaze.value.set(...(o.gaze || [0, 0]));
  }

  // ------------------------------------------------------------ one frame
  function begin(now) { time.value = now % 600; for (const q of lords.values()) q.used = false; count = used = live = 0; }
  function end() { for (const q of lords.values()) if (!q.used) q.root.visible = false; for (let i = used; i < arms.length; i++) arms[i].mesh.visible = false; for (let i = live; i < souls.length; i++) souls[i].mesh.visible = false; if (fog) { fog.mesh.visible = count > 0; fog.g.instanceCount = count; if (count) { fog.at.needsUpdate = fog.more.needsUpdate = true; } } }
  return { begin, end, lord, puff, arm, coil, soul, carve, torso, limb, NOISE, lin, level, soft, glowMaterial, time, get counts() { return { puffs: count, arms: used, souls: live }; } };
})();
