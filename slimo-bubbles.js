'use strict';
// Skill choice inside the world. Three bubbles rise out of an energy core under
// your slime; the one you take flies into its body and melts into the middle.
// Loads after slimo-game.js. The game calls frame() once per drawn frame and
// reads timeScale. Cards in #draftCards stay in the page for keyboards and
// screen readers, and are hidden from view.
globalThis.SlimoBubbles = (() => {
  // ------------------------------------------------------------ state machine
  const STEPS = {
    IDLE: { spawn: 'SPAWNING' },
    SPAWNING: { ready: 'AWAITING_CHOICE', reset: 'IDLE' },
    AWAITING_CHOICE: { choose: 'ABSORBING', respawn: 'SPAWNING', reset: 'IDLE' },
    ABSORBING: { fused: 'COMPLETE', reset: 'IDLE' },
    COMPLETE: { done: 'IDLE', reset: 'IDLE' }
  };
  // Every change goes through send(). An event that makes no sense in the current state is ignored.
  function createMachine(enter = {}) {
    const m = { state: 'IDLE', time: 0,
      send(name, data) { const next = STEPS[m.state][name]; if (!next) return false; const from = m.state; m.state = next; m.time = 0; enter[next]?.(data, from); return true; },
      tick(dt) { m.time += dt; return m.time; } };
    return m;
  }
  // ------------------------------------------------------------ maths
  const lim = (v, a, b) => Math.min(b, Math.max(a, v));
  const ease = t => { t = lim(t, 0, 1); return t * t * (3 - 2 * t); };
  const outBack = t => { t = lim(t, 0, 1) - 1; return 1 + t * t * (2.35 * t + 1.35); };
  function bezier(a, b, c, d, t, out = {}) { const u = 1 - t, w0 = u * u * u, w1 = 3 * u * u * t, w2 = 3 * u * t * t, w3 = t * t * t; for (const k of ['x', 'y', 'z']) out[k] = a[k] * w0 + b[k] * w1 + c[k] * w2 + d[k] * w3; return out; }
  // Where everything sits, in slime sizes. x is across the screen, y is up, f is towards the camera.
  function layout(aspect, count = 3) {
    const tall = aspect < 1, r = tall ? .56 : .6;
    const spots = tall ? [[-1.06, 2.5, 1.1], [0, 3.72, 1], [1.06, 2.5, 1.1]] : [[-2.2, 2.2, 1.15], [0, 2.72, .9], [2.2, 2.2, 1.15]];
    const use = count >= 3 ? spots : count === 2 ? [spots[0], spots[2]] : [spots[1]];
    return { r, spots: use.map(([x, y, f]) => ({ x, y, f })), dist: tall ? 8.3 + Math.max(0, .46 - aspect) * 12 : 6.1, height: tall ? 2.35 : 2.15, aim: tall ? 2.05 : 1.86, fov: tall ? 56 : 47 };
  }
  // Outward push of the skin at a distance d from the entry point, t seconds after contact. Same formula as the shader.
  function ripple(d, t) {
    if (t <= 0 || t > 2) return 0;
    const reached = ease((t * 4.2 - d) * 4 + .5), dent = -.36 * Math.exp(-d * d * 4) * Math.exp(-t * 6);
    return dent + Math.sin(d * 8 - t * 23) * Math.exp(-d * .7 - t * 3.1) * .16 * reached;
  }
  const TIMES = { stagger: .13, rise: .85, pull: .6, sink: .36, finish: .62, slow: .15 };
  const pure = { STEPS, createMachine, bezier, layout, ripple, TIMES };
  if (typeof T === 'undefined' || typeof scene === 'undefined') return pure; // Logic tests run without the page.

  // ------------------------------------------------------------ bubble look
  const shared = { time: { value: 0 }, scene: { value: null }, res: { value: new T.Vector2(1, 1) }, clear: { value: 0 } };
  const bubbleVertex = `uniform float time,wob,seed;varying vec3 vN,vP,vL;
    float w(vec3 p){return (sin(p.x*3.1+time*2.1+seed)+sin(p.y*3.7-time*1.7+seed*2.)+sin(p.z*3.4+time*1.9+seed*3.)+.5*sin(p.y*7.3+p.x*5.1-time*3.3))*wob;}
    void main(){vec3 n=normalize(position),a=normalize(abs(n.y)<.9?cross(n,vec3(0.,1.,0.)):cross(n,vec3(1.,0.,0.))),b=cross(n,a);float e=.05;
      vec3 p=n*(1.+w(n)),q=normalize(n+a*e),r=normalize(n+b*e);q*=1.+w(q);r*=1.+w(r);vL=n;
      vN=normalize(normalMatrix*normalize(cross(q-p,r-p)));vec4 v=modelViewMatrix*vec4(p,1.);vP=v.xyz;gl_Position=projectionMatrix*v;}`;
  const bubbleFragment = `uniform sampler2D scene;uniform vec2 res;uniform float time,clear,glow,alpha,pop,seed;uniform vec3 tint;varying vec3 vN,vP,vL;
    float h(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
    float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
    vec3 lin(vec3 c){return pow(max(c,0.),vec3(2.2));}
    void main(){if(pop>0.&&n3(vL*6.+seed)<pop*1.15)discard;
      vec3 n=normalize(vN),v=normalize(-vP);float c=clamp(dot(n,v),0.,1.),f=pow(1.-c,2.6),edge=pow(1.-c,6.);
      // Soap film: thickness drains downwards and drifts, and colour follows thickness and angle.
      float film=.55+.32*vL.y+.3*n3(vL*2.3+vec3(0.,time*.35,seed))+.08*sin(time*.8+vL.x*4.);
      vec3 rainbow=.5+.5*cos(6.2832*(film*1.5+(1.-c)*.9+vec3(0.,.33,.67)));
      vec3 col;float a;
      vec3 shine=vec3(0.);vec3 r=reflect(-v,n);
      shine+=vec3(1.)*smoothstep(.93,.985,dot(r,normalize(vec3(-.5,.72,.55))))*.8;
      shine+=tint*smoothstep(.8,1.,dot(r,normalize(vec3(.55,-.6,.6))))*.4;
      vec3 rim=tint*f*(.62+glow*.5)+tint*edge*(.5+glow*.8)+rainbow*f*.34+rainbow*.03;
      if(clear>.5){ // Bend the picture behind the bubble, a little more in blue than in red.
        vec2 uv=gl_FragCoord.xy/res,o=-n.xy*(.018+.085*(1.-c))*vec2(res.y/res.x,1.);
        vec3 s=lin(vec3(texture2D(scene,uv+o*.86).r,texture2D(scene,uv+o).g,texture2D(scene,uv+o*1.16).b));
        col=s*mix(vec3(.92),tint*1.15+.1,.42+.14*glow)*(1.-f*.55)*.86+rim+shine;a=1.;
      }else{col=rim+shine+tint*.1;a=clamp(.2+f*.85+shine.r,0.,1.);}
      gl_FragColor=vec4(col,a*alpha);
      #include <encodings_fragment>
    }`;
  const sphereGeo = new T.SphereGeometry(1, 44, 32), hitGeo = new T.SphereGeometry(1, 10, 8), tubeCap = new T.SphereGeometry(1, 8, 6);
  const mist = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), d = g.createRadialGradient(64, 64, 0, 64, 64, 64); d.addColorStop(0, 'rgba(255,255,255,1)'); d.addColorStop(.35, 'rgba(255,255,255,.42)'); d.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = d; g.fillRect(0, 0, 128, 128); return new T.CanvasTexture(c); })();
  // Copies the picture drawn so far, once per frame, right before the first bubble is drawn.
  let grab = null, grabbed = -1; const origin = new T.Vector2(), buffer = new T.Vector2();
  function capture(r, _, cam) {
    if (cam !== camera || grabbed === drawn || !settings.quality || !renderer.capabilities.isWebGL2) return; grabbed = drawn;
    const target = r.getRenderTarget(); if (target) buffer.set(target.width, target.height); else r.getDrawingBufferSize(buffer);
    if (!grab || grab.image.width !== buffer.x || grab.image.height !== buffer.y) { grab?.dispose(); grab = new T.DataTexture(null, buffer.x, buffer.y, T.RGBFormat); grab.minFilter = grab.magFilter = T.LinearFilter; grab.generateMipmaps = false; shared.scene.value = grab; shared.res.value.copy(buffer); }
    r.copyFramebufferToTexture(origin, grab); shared.clear.value = 1;
  }
  let drawn = 0;

  // ------------------------------------------------------------ 3D emblems, made once per icon from the same line art as before
  const emblems = new Map();
  function emblem(icon) {
    if (emblems.has(icon)) return emblems.get(icon);
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path'); path.setAttribute('d', iconPaths[icon]);
    const total = path.getTotalLength(), n = Math.max(12, Math.round(total / 1.5)), runs = [[]]; let last = null;
    for (let i = 0; i <= n; i++) { const p = path.getPointAtLength(total * i / n); if (last && Math.hypot(p.x - last.x, p.y - last.y) > total / n * 1.6 + .2) runs.push([]); runs.at(-1).push(new T.Vector3(p.x / 28, -p.y / 28, 0)); last = p; }
    const pieces = [], wide = .078;
    for (const run of runs) {
      const clean = run.filter((p, i) => !i || p.distanceTo(run[i - 1]) > .012);
      if (clean.length > 1) pieces.push(new T.TubeGeometry(new T.CatmullRomCurve3(clean, clean[0].distanceTo(clean.at(-1)) < .03), clean.length * 2, wide, 7, false));
      for (const p of clean.length > 1 ? [clean[0], clean.at(-1)] : clean) { const g = tubeCap.clone(); g.scale(wide, wide, wide); g.translate(p.x, p.y, p.z); pieces.push(g); }
    }
    const pos = [], nor = [], index = []; let base = 0;
    for (const g of pieces) { pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); for (const i of g.index.array) index.push(i + base); base += g.attributes.position.count; g.dispose(); }
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); geo.setIndex(index);
    emblems.set(icon, geo); return geo;
  }

  // ------------------------------------------------------------ fixed pool: three bubbles, one core, one droplet mesh
  const root = new T.Group(); root.name = 'bubbles'; root.visible = false; scene.add(root);
  const halo = () => new T.SpriteMaterial({ map: mist, transparent: true, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false, opacity: 0 });
  const bubbles = [0, 1, 2].map(i => {
    const g = new T.Group(), uniforms = { ...shared, tint: { value: new T.Color() }, wob: { value: .03 }, seed: { value: i * 2.7 }, glow: { value: 0 }, alpha: { value: 1 }, pop: { value: 0 } };
    const skin = new T.Mesh(sphereGeo, new T.ShaderMaterial({ uniforms, vertexShader: bubbleVertex, fragmentShader: bubbleFragment, transparent: true, depthWrite: false, toneMapped: false })); skin.renderOrder = 12; skin.onBeforeRender = capture;
    const glyph = new T.Mesh(tubeCap, new T.MeshStandardMaterial({ roughness: .3, emissiveIntensity: .4, transparent: true, toneMapped: false })); glyph.renderOrder = 13;
    const hit = new T.Mesh(hitGeo, new T.MeshBasicMaterial()); hit.visible = false; hit.userData.index = i; // Never drawn. Larger than it looks, for thumbs.
    const aura = new T.Sprite(halo()); aura.renderOrder = 9;
    g.add(skin, glyph, hit, aura); g.visible = false; root.add(g);
    return { i, g, skin, glyph, hit, aura, uniforms, pos: new T.Vector3(), from: {}, a: {}, b: {}, home: new T.Vector3(), scale: 0, focus: 0, popAt: -1, live: false, key: '', color: new T.Color() };
  });
  const coreUniforms = { time: shared.time, power: { value: 0 }, tint: { value: new T.Color(0xffd76a) } };
  const core = new T.Mesh(new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), new T.ShaderMaterial({ uniforms: coreUniforms, transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -4,
    vertexShader: 'varying vec2 p;void main(){p=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 p;uniform float time,power;uniform vec3 tint;void main(){float r=length(p),a=atan(p.y,p.x);
      float ring=exp(-pow((r-.72)*17.,2.))+.55*exp(-pow((r-.5-.03*sin(a*6.+time*2.))*24.,2.)),ray=pow(.5+.5*sin(a*9.-time*1.6+r*7.),5.)*smoothstep(.95,.3,r)*.5;
      float pulse=exp(-pow((r-fract(time*.55)*.95)*13.,2.))*(1.-fract(time*.55))*.8,c=exp(-r*r*7.);
      float v=(ring*.95+ray*.8+pulse*.7+c*.35)*smoothstep(1.,.86,r);gl_FragColor=vec4(tint*(.75+.35*v),clamp(v,0.,1.)*power*.85);
      #include <encodings_fragment>
    }` })); core.renderOrder = 3; root.add(core);
  const pillar = new T.Mesh(new T.CylinderGeometry(1.12, 1.38, 1, 40, 1, true).translate(0, .5, 0), new T.ShaderMaterial({ uniforms: coreUniforms, transparent: true, depthWrite: false, toneMapped: false, side: T.BackSide, blending: T.AdditiveBlending,
    vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 u;uniform float time,power;uniform vec3 tint;void main(){float s=.45+.55*pow(.5+.5*sin(u.x*62.+sin(u.x*19.+time)*3.-time*1.4),3.);gl_FragColor=vec4(tint*s*pow(1.-u.y,1.7)*power*.085,1.);
      #include <encodings_fragment>
    }` })); pillar.renderOrder = 4; root.add(pillar);
  const heart = new T.Sprite(halo()); heart.material.depthTest = false; heart.renderOrder = 14; heart.visible = false; root.add(heart); // Light seen through the body.
  const DROPS = 150, drops = Array.from({ length: DROPS }, () => ({ life: 0 })), dropMesh = new T.InstancedMesh(new T.SphereGeometry(1, 8, 6), new T.MeshStandardMaterial({ roughness: .1, transparent: true, opacity: .85, emissive: 0xffffff, emissiveIntensity: .12 }), DROPS);
  dropMesh.frustumCulled = false; dropMesh.instanceMatrix.setUsage(T.DynamicDrawUsage); dropMesh.setColorAt(0, new T.Color()); dropMesh.count = 0; dropMesh.renderOrder = 11; root.add(dropMesh); let dropAt = 0;
  function spray(at, count, color, speed, rise, spread = .5) {
    for (let i = 0, n = Math.round(count * (settings.reduced ? .4 : 1)); i < n; i++) {
      const a = rollFx() * TAU, u = rollFx() * 2 - 1, q = Math.sqrt(1 - u * u), life = .45 + rollFx() * .75, d = drops[dropAt++ % DROPS];
      Object.assign(d, { x: at.x + Math.cos(a) * q * spread, y: at.y + u * spread, z: at.z + Math.sin(a) * q * spread, vx: Math.cos(a) * q * speed * (.4 + rollFx()), vy: u * speed * .6 + rise * (.5 + rollFx() * .8), vz: Math.sin(a) * q * speed * (.4 + rollFx()), life, total: life, size: .022 + rollFx() * .05, color });
    }
  }

  // ------------------------------------------------------------ one selection
  const me = () => fighters[localSlot], size = () => state.p[localSlot].size || 1, quiet = () => settings.reduced ? .3 : 1;
  const com = new T.Vector3(), tmp = new T.Vector3(), tmp2 = new T.Vector3(), tmpC = new T.Color(), quatA = new T.Quaternion(), eyeSpot = new T.Vector3(), eyeAim = new T.Vector3(), up = new T.Vector3(0, 1, 0), aimer = new T.Object3D();
  let lastKey = '', shownId = null, handled = null, yaw = 0, weight = 0, coreOn = 0, focus = -1, picked = null, pull = null, shock = 9, flash = 9, tip = -1, plan = layout(1.7), base = { x: 0, z: 0, s: 1 }, slow = 1, chain = false;
  const flashColor = new T.Color(), dimness = { volcano: .42, midnight: .55, rome: .8, frost: .8 }, dim = () => dimness[activeEnvironment] || 1; // Dark arenas glow more, so the flash gives less.
  const centre = out => { const m = me(); return out.set(m.x, (state.p[localSlot].air || 0) + .78 * size(), m.z); };
  const machine = createMachine({
    SPAWNING(draft, from) {
      const m = me(); shownId = draft.id; focus = -1; picked = null; pull = null;
      if (m.rag) m.rag = null; // You pick standing up, even after losing the bout.
      base = { x: m.x, z: m.z, s: size() }; if (from === 'IDLE' && !chain) yaw = clearYaw(); chain = false;
      const offers = draft.offers[localSlot]; plan = layout(camera.aspect, offers.length);
      for (const b of bubbles) {
        const key = offers[b.i]; b.live = !!key; b.popAt = -1; b.g.visible = !!key; if (!key) continue;
        const it = skills[key], a = yaw + (b.i - (offers.length - 1) / 2) * 1.35 + Math.PI, r = base.s;
        b.key = key; b.color.setHex(it.color); b.scale = 0; b.focus = 0; Object.assign(b.uniforms.pop, { value: 0 }); b.uniforms.alpha.value = 1; b.uniforms.tint.value.setHex(it.color).convertSRGBToLinear();
        b.skin.material.depthTest = b.glyph.material.depthTest = true; b.glyph.geometry = emblem(it.icon); b.glyph.material.color.setHex(0xffffff).lerp(tmpC.setHex(it.color), .12); b.glyph.material.emissive.setHex(0xffffff).lerp(tmpC.setHex(it.color), .45); b.glyph.material.opacity = 1; b.glyph.rotation.set(0, 0, 0);
        // Out of the ring behind the slime, low and wide, then up into place.
        b.from = { x: base.x + Math.sin(a) * .8 * r, y: .05, z: base.z + Math.cos(a) * .8 * r }; b.a = { x: base.x + Math.sin(a) * 2.5 * r, y: .35, z: base.z + Math.cos(a) * 2.5 * r };
      }
      coreUniforms.tint.value.setHex(offers.some(k => skills[k].fusion) ? 0xffb21f : 0x35e08a); playSound('core', base.x, base.z);
    },
    ABSORBING(i) {
      const b = bubbles[i]; picked = b; lastKey = b.key; tip = -1; pull = { t: 0, inside: -1, from: b.pos.clone(), entry: null };
      for (const o of bubbles) if (o !== b && o.live) burst(o);
      playSound('pull', base.x, base.z); if (mode !== 'bot') submit(); // Online, your rival is waiting, so the choice goes out now.
    },
    COMPLETE() {
      const b = picked, p = centre(tmp); flash = 0; flashColor.copy(b.color); b.g.visible = false; b.live = false;
      spray(p, 46, b.color.getHex(), 3.4 * base.s, 3.6, .8 * base.s); shockRing(p.x, .08, p.z, .5, 4.4 * base.s, b.color.getHex(), .5, .9); SlimoFlash?.(p.x, 1.6, p.z, b.color.getHex(), 2.4 * dim());
      if (skills[b.key].fusion) { shockRing(p.x, .1, p.z, .4, 6.4 * base.s, 0xffd45c, .7, .9); spray(p, 30, 0xffd45c, 5, 5, 1); }
      playSound('fuse', p.x, p.z); vibrate('light'); handled = shownId; if (mode === 'bot' && state.phase === 'draft') submit(); // You can move again at once. The glow finishes while you play.
    },
    IDLE() { for (const b of bubbles) if (b.live && b.popAt < 0) burst(b); picked = pull = null; focus = -1; }
  });
  function submit() { draftSelection = picked ? picked.key : lastKey; submitDraftChoice(); } // Always the bubble you took, whatever was pressed since.
  function burst(b) { b.popAt = 0; b.live = false; spray(b.pos, 22, b.color.getHex(), 1.7, 2.6, b.scale * .9); playSound('pop', b.pos.x, b.pos.z); }
  // Stand the camera where no pillar, wall or fallen rival gets in the way, as close to its current side as possible.
  function clearYaw() {
    const now = Math.atan2(camera.position.x - base.x, camera.position.z - base.z), q = layout(camera.aspect), b = arenaSize(), other = fighters[1 - localSlot]; let best = now, least = Infinity;
    for (let k = 0; k < 24; k++) {
      const off = (k % 2 ? -1 : 1) * Math.ceil(k / 2) * TAU / 24, a = now + off, x = base.x + Math.sin(a) * q.dist * base.s, z = base.z + Math.cos(a) * q.dist * base.s; let cost = Math.abs(off) * .6;
      const edge = Math.hypot(x / b.x, z / b.z); if (edge > .97) cost += (edge - .97) * 22;
      for (const o of runCover()) { if (segmentCircle(base.x, base.z, x, z, o.x, o.z, o.r + 1.3) < Infinity) cost += 9; for (const s of q.spots) { const c = Math.cos(a), d = Math.sin(a); if (Math.hypot(base.x + (c * s.x + d * s.f) * base.s - o.x, base.z + (-d * s.x + c * s.f) * base.s - o.z) < o.r + .9) cost += 5; } }
      if (other.root.visible && segmentCircle(base.x, base.z, x, z, other.x, other.z, 1.6) < Infinity) cost += 4;
      if (cost < least) { least = cost; best = a; }
    }
    return best;
  }

  // ------------------------------------------------------------ input: one raycaster for mouse, pen and touch
  const ray = new T.Raycaster(), ndc = new T.Vector2(), hits = [], panel = $('draftPanel'); let press = null, device = 'mouse';
  function pointed(event) {
    const box = renderer.domElement.getBoundingClientRect(); ndc.set((event.clientX - box.left) / box.width * 2 - 1, 1 - (event.clientY - box.top) / box.height * 2);
    root.updateMatrixWorld(true); ray.setFromCamera(ndc, camera); let best = -1, near = Infinity;
    for (const b of bubbles) { if (!b.live) continue; hits.length = 0; ray.intersectObject(b.hit, false, hits); if (!hits.length) continue; const d = ray.ray.distanceToPoint(b.pos); if (d < near) { near = d; best = b.i; } } // Hit areas overlap, so the closest centre wins.
    return best;
  }
  function look(i, silent) { if (i === focus) return; focus = i; if (i < 0) return; if (!silent) playSound('ping', base.x, base.z); if (draftSelection !== bubbles[i].key) selectDraftCard(bubbles[i].key); }
  const waiting = () => machine.state === 'AWAITING_CHOICE' && !activeOverlay && state.phase === 'draft';
  function choose(i) { const draft = state.run?.draft; if (!waiting() || !bubbles[i]?.live || !draft || draft.locked[localSlot] || draftRemaining() <= 0) return false; look(i, true); return machine.send('choose', i); }
  panel.addEventListener('pointermove', e => { if (!waiting() || e.target.closest('button')) return; if (e.pointerType === 'touch' && !press) return; device = e.pointerType; const i = pointed(e); if (i >= 0 || e.pointerType !== 'touch') look(i); });
  panel.addEventListener('pointerdown', e => { if (!waiting() || e.target.closest('button') || e.button > 0) return; device = e.pointerType; const i = pointed(e); press = { i, again: i === focus }; if (i >= 0) look(i); });
  panel.addEventListener('pointerup', e => {
    const was = press; press = null; if (!was || !waiting()) return; const i = pointed(e); if (i < 0 || i !== was.i) return;
    if (e.pointerType !== 'touch' || was.again) choose(i); // A finger cannot hover, so its first tap reads the bubble and its second takes it.
  });
  panel.addEventListener('pointercancel', () => { press = null; });
  // Keyboard and screen readers: 1 to 3 or the arrows look, pressing again or Enter takes.
  function key(event) {
    if (!waiting()) return false; const n = bubbles.filter(b => b.live).length, step = { ArrowLeft: -1, ArrowRight: 1, a: -1, d: 1 }[event.key]; device = 'keyboard';
    if (step) { look(focus < 0 ? step > 0 ? 0 : n - 1 : (focus + step + n) % n); return true; }
    const i = Number(event.key) - 1; if (Number.isInteger(i) && bubbles[i]?.live) { if (focus === i) choose(i); else look(i); return true; } return false;
  }
  function confirm() { if (focus < 0) look(Math.max(0, bubbles.findIndex(b => b.live && b.key === draftSelection))); else choose(focus); }

  // ------------------------------------------------------------ the small card beside a bubble
  const card = $('bubbleCard'); let cardKey = '';
  function drawCard() {
    const b = bubbles[focus], on = machine.state === 'AWAITING_CHOICE' && b?.live && !activeOverlay; card.classList.toggle('on', !!on); if (!on) { cardKey = ''; return; }
    const it = skills[b.key], rank = skillRank(state.p[localSlot], b.key) + 1, id = b.key + rank + device;
    if (cardKey !== id) {
      cardKey = id; card.style.setProperty('--c', '#' + it.color.toString(16).padStart(6, '0')); card.classList.toggle('gold', !!it.fusion);
      $('bubbleName').textContent = it.name; $('bubbleTier').textContent = it.fusion ? 'Fusion' : 'Tier ' + 'I'.repeat(rank); $('bubbleText').textContent = it.levels[rank - 1].text;
      const hint = it.solo ? globalThis.SlimoPowers.hint(b.key, state.p[localSlot].ranks) : ''; $('bubbleHint').textContent = it.fusion ? '' : hint; $('bubbleHint').hidden = !hint || !!it.fusion;
      $('bubbleTap').textContent = device === 'touch' ? 'Tap again to absorb' : device === 'keyboard' ? 'Enter to absorb' : 'Click to absorb';
    }
    if (camera.aspect < 1) { card.style.transform = `translate(${((innerWidth - card.offsetWidth) / 2).toFixed(1)}px, ${(innerHeight * .755 - card.offsetHeight / 2).toFixed(1)}px)`; return; } // Upright there is only room under the slime.
    // Under the bubble, nudged so it never leaves the screen.
    tmp.copy(b.pos); tmp2.copy(tmp).addScaledVector(up, -b.scale * 1.12); tmp.project(camera); tmp2.project(camera);
    const w = card.offsetWidth, h = card.offsetHeight, x = (tmp.x * .5 + .5) * innerWidth + (innerHeight < 560 ? (focus - 1) * w * .46 : 0), y = (.5 - tmp2.y * .5) * innerHeight + 10;
    card.style.transform = `translate(${lim(x - w / 2, 12, innerWidth - w - 12).toFixed(1)}px, ${lim(y, 12, innerHeight - h - (innerHeight < 560 ? 66 : 74)).toFixed(1)}px)`;
  }

  // ------------------------------------------------------------ every frame
  function pose(b, dt, t) {
    const L = plan, s = base.s, q = L.spots[b.i] || L.spots[0], c = Math.cos(yaw), d = Math.sin(yaw), calm = quiet();
    const bob = Math.sin(t * 1.7 + b.i * 2.1) * .085 * calm, sway = Math.cos(t * 1.15 + b.i * 1.7) * .05 * calm;
    b.home.set(base.x + (c * (q.x + sway) + d * q.f) * s, (q.y + bob) * s, base.z + (-d * (q.x + sway) + c * q.f) * s);
    const wish = focus === b.i && machine.state === 'AWAITING_CHOICE' ? 1 : 0; b.focus += (wish - b.focus) * (1 - Math.exp(-dt * 13)); let grow = 1;
    if (machine.state === 'SPAWNING') {
      const k = lim((machine.time - .22 - b.i * TIMES.stagger) / TIMES.rise, 0, 1); grow = k <= 0 ? 0 : Math.max(.05, outBack(k * 1.05)); b.b = { x: lerp(b.a.x, b.home.x, .7), y: b.home.y + .75 * s, z: lerp(b.a.z, b.home.z, .7) };
      bezier(b.from, b.a, b.b, b.home, ease(k), b.pos); if (k > 0 && k < .9 && rollFx() < dt * 34) spray(b.pos, 1, b.color.getHex(), .4, .3, .2);
    } else if (b !== picked || !pull) b.pos.copy(b.home);
    b.scale = L.r * s * grow * (1 + .2 * b.focus); b.uniforms.wob.value = (.016 + .012 * b.focus) * calm; b.uniforms.glow.value = b.focus;
  }
  function absorb(dt) {
    const b = picked, m = me(), c = centre(com), s = size(), L = pull; L.t += dt; let k;
    if (L.inside < 0) {
      k = lim(L.t / TIMES.pull, 0, 1); const go = k * k * (2.1 * k - .9) < 0 ? k * k * (2.1 * k - .9) * .55 : k * k * (2.1 * k - .9) / 1.2; // A small pull back first, then faster and faster.
      tmp.copy(L.from).lerp(c, .45); tmp.y += 1.15 * base.s; const side = b.i - 1; tmp.x += Math.cos(yaw) * side * .9 * base.s; tmp.z -= Math.sin(yaw) * side * .9 * base.s;
      if (go >= 0) bezier(L.from, tmp, tmp, c, go, b.pos); else b.pos.copy(L.from).addScaledVector(tmp2.copy(L.from).sub(c).normalize(), -go * 4);
      const speed = ease(k * 1.4 - .4); b.scale = plan.r * base.s * (1.2 - speed * .45); b.uniforms.glow.value = 1 + speed; b.uniforms.wob.value = (.03 + speed * .03) * quiet(); if (rollFx() < dt * 60 * speed) spray(b.pos, 1, b.color.getHex(), .6, .2, .3);
      const gap = b.pos.distanceTo(c); if (gap < 1.05 * s + b.scale * .55 || k >= 1) touch(b, m, c, s);
    } else {
      L.inside += dt; k = lim(L.inside / TIMES.sink, 0, 1); b.pos.copy(L.entry).lerp(c, ease(k)); b.scale = lerp(L.size, .1 * s, k * k * (3 - 2 * k)); b.uniforms.glow.value = 2; b.uniforms.alpha.value = .78 - k * .25;
      heart.visible = true; heart.position.copy(b.pos); heart.scale.setScalar((1.1 + k * 1.3) * s); heart.material.color.copy(b.color); heart.material.opacity = (.16 + k * .22) * dim();
      if (k >= 1) machine.send('fused');
    }
  }
  // The bubble breaks the surface: remember where, in the body's own space, so the ripple starts from exactly that point.
  function touch(b, m, c, s) {
    tmp.copy(b.pos).sub(c); if (tmp.lengthSq() < .01) tmp.set(Math.sin(yaw), .6, Math.cos(yaw)); const d = tmp.normalize(), reach = 1 / Math.sqrt((d.x * d.x + d.z * d.z) / 1.2 + d.y * d.y / .62); // Body is about 1.1 wide and 0.8 high from its middle.
    const point = tmp2.copy(c).addScaledVector(d, reach * s); m.jelly.updateWorldMatrix(true, false); const local = m.jelly.worldToLocal(point.clone());
    m.fill.userData.ripple.value.set(local.x, local.y, local.z, 0); shock = 0; spray(point, 26, b.color.getHex(), 3, 2.6, .25); spray(point, 14, palette[state.p[localSlot].color]?.light || 0xffffff, 3.6, 2.2, .2);
    SlimoMotion?.kick(m, -d.x, -d.z, .9 * quiet()); playSound('membrane', point.x, point.z);
    b.skin.material.depthTest = b.glyph.material.depthTest = false; pull.inside = 0; pull.entry = b.pos.clone(); pull.size = b.scale; // From here it is seen through the jelly.
  }
  function frame(dt, realNow = clock) {
    const draft = mode !== 'lobby' && state.phase === 'draft' ? state.run?.draft : null, mine = draft && !draft.locked[localSlot] && draft.offers[localSlot].length; dt = Math.min(dt, .05); drawn++;
    // Follow the game: a new set of offers, a reroll, time running out, or leaving.
    if (draft && mine && handled !== draft.id) {
      if (machine.state === 'IDLE') machine.send('spawn', draft);
      else if (machine.state === 'AWAITING_CHOICE' && shownId !== draft.id) { for (const b of bubbles) if (b.live) burst(b); chain = true; regrow = draft; machine.send('reset'); }
    } else if (['SPAWNING', 'AWAITING_CHOICE'].includes(machine.state)) { handled = shownId; machine.send('reset'); }
    if (mode === 'lobby' && machine.state !== 'IDLE') machine.send('reset');
    const s = machine.state, t = machine.tick(dt);
    if (s === 'SPAWNING' && t > .22 + TIMES.rise + TIMES.stagger * 2) machine.send('ready');
    if (s === 'COMPLETE' && t > TIMES.finish) { machine.send('done'); if (mode === 'bot' && state.phase === 'draft' && state.run?.draft?.id !== handled) chain = true; }
    // Time, camera weight and the core all ease towards what the current state wants.
    const held = !!draft || machine.state === 'ABSORBING' && state.phase === 'draft'; slow += ((held && machine.state !== 'COMPLETE' ? TIMES.slow : 1) - slow) * (1 - Math.exp(-dt * 7)); if (slow > .995) slow = 1;
    weight = lim(weight + (held ? dt / .75 : -dt / .6), 0, 1); coreOn += ((held && machine.state !== 'IDLE' ? 1 : 0) - coreOn) * (1 - Math.exp(-dt * 5));
    shared.time.value = realNow % 600; root.visible = weight > 0 || coreOn > .01 || flash < 1 || bubbles.some(b => b.g.visible) || drops.some(d => d.life > 0);
    if (draft) { if (mode !== 'guest') state.p[localSlot].r = yaw; plan = layout(camera.aspect, draft.offers[localSlot].length || 3); } // Also follows a turned phone.
    shared.clear.value = 0; let shown = false;
    for (const b of bubbles) {
      if (!b.g.visible) continue;
      if (b.popAt >= 0) { b.popAt += dt; b.uniforms.pop.value = lim(b.popAt / .2, 0, 1); b.scale *= 1 + dt * 2.2; b.glyph.material.opacity = 1 - b.uniforms.pop.value; if (b.popAt > .2) { b.g.visible = false; continue; } }
      else if (b === picked && machine.state === 'ABSORBING') { absorb(dt); if (!b.g.visible) continue; }
      else pose(b, dt, realNow);
      shown = true; b.g.position.copy(b.pos); b.skin.scale.setScalar(Math.max(b.scale, .001)); b.hit.scale.setScalar(b.scale * 1.5); b.aura.scale.setScalar(b.scale * (3.5 + b.uniforms.glow.value * .7)); b.aura.material.color.copy(b.color); b.aura.material.opacity = (.05 + .13 * Math.min(1.5, b.uniforms.glow.value)) * (b.popAt >= 0 ? 1 - b.uniforms.pop.value : 1) * (b.skin.material.depthTest ? 1 : 0);
      b.glyph.scale.setScalar(b.scale * .56); b.glyph.lookAt(camera.position); b.glyph.rotateY(Math.sin(realNow * 1.3 + b.i) * .38 * quiet()); b.glyph.material.emissiveIntensity = .34 + Math.min(1, b.uniforms.glow.value) * .16;
    }
    core.visible = pillar.visible = coreOn > .02; if (core.visible) { coreUniforms.power.value = coreOn; core.position.set(base.x, .06, base.z); core.scale.setScalar(2.5 * base.s * (.6 + .4 * coreOn)); pillar.position.set(base.x, .05, base.z); pillar.scale.set(base.s, 2.6 * base.s * coreOn, base.s); }
    body(dt); moveDrops(dt); drawCard(); view3d();
    document.body.classList.toggle('bubbling', held); tipOff();
    if (regrow && machine.state === 'IDLE') { const d = regrow; regrow = null; if (state.run?.draft === d) machine.send('spawn', d); }
    return shown;
  }
  let regrow = null;
  function tipOff() { const p = $('bubblePrompt'), want = machine.state === 'AWAITING_CHOICE' && focus < 0 ? coarse ? 'Tap a bubble' : 'Choose a bubble' : ''; if (p.textContent !== want) p.textContent = want; }
  // Skin ripple, inner light and jelly bounce, laid over the slime's normal pose.
  function body(dt) {
    const m = me(); if (!m) return;
    if (shock < 2) { shock += dt; m.fill.userData.ripple.value.w = shock < 2 ? shock : 0; m.fill.userData.rippleSize.value = quiet(); m.ink.visible = shock > .8; } // The outline shell does not ripple, so it steps aside.
    const inside = machine.state === 'ABSORBING' && pull?.inside >= 0 ? ease(pull.inside / TIMES.sink) : 0;
    if (inside) { m.fill.emissive.copy(picked.color); m.fill.emissiveIntensity = .1 + inside * .25 * dim(); }
    if (flash < 1.4) {
      flash += dt; const f = Math.exp(-flash * 5.2); m.fill.emissive.copy(flashColor); m.fill.emissiveIntensity = .1 + .6 * f * dim();
      centre(com); heart.visible = flash < .7; heart.position.copy(com); heart.scale.setScalar((2.4 + flash * 5) * size()); heart.material.color.copy(flashColor); heart.material.opacity = .42 * dim() * Math.exp(-flash * 7);
      const y = 1 + .24 * quiet() * Math.exp(-flash * 4.6) * Math.sin(flash * 17 + .35), w = 1 / Math.sqrt(y); m.jelly.scale.x *= w; m.jelly.scale.y *= y; m.jelly.scale.z *= w; if (!m.jelly.matrixAutoUpdate) { m.jelly.matrix.scale(tmp.set(w, y, w)); m.jelly.matrixWorldNeedsUpdate = true; }
    } else if (!inside) heart.visible = false;
  }
  function moveDrops(dt) {
    let n = 0;
    for (const d of drops) { if (d.life <= 0) continue; d.life -= dt; const drag = Math.exp(-dt * 2.6); d.vx *= drag; d.vz *= drag; d.vy = d.vy * drag + dt * 1.1; d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt; const k = Math.max(.001, Math.min(1, d.life / d.total * 1.8)); tempObject.position.set(d.x, d.y, d.z); tempObject.rotation.set(0, 0, 0); tempObject.scale.setScalar(d.size * k); tempObject.updateMatrix(); dropMesh.setMatrixAt(n, tempObject.matrix); dropMesh.setColorAt(n++, tempColor.setHex(d.color)); }
    dropMesh.count = n; if (n) dropMesh.instanceMatrix.needsUpdate = dropMesh.instanceColor.needsUpdate = true;
  }
  function view3d() {
    if (weight <= 0) return; const L = plan, s = base.s, w = ease(weight), c = Math.cos(yaw), d = Math.sin(yaw), lean = machine.state === 'ABSORBING' ? ease(machine.time * 1.6) * .75 : machine.state === 'COMPLETE' ? .75 : 0, dist = (L.dist - lean) * s;
    eyeSpot.set(base.x + d * dist, L.height * s, base.z + c * dist); eyeAim.set(base.x, (L.aim - lean * .55) * s, base.z);
    const b = arenaSize(), edge = Math.hypot(eyeSpot.x / (b.x + .7), eyeSpot.z / (b.z + .62)); if (edge > 1) { eyeSpot.x /= edge; eyeSpot.z /= edge; eyeSpot.y += (edge - 1) * 5; }
    aimer.position.copy(eyeSpot); aimer.up.copy(up); quatA.setFromRotationMatrix(new T.Matrix4().lookAt(eyeSpot, eyeAim, up)); camera.position.lerp(eyeSpot, w); camera.quaternion.slerp(quatA, w); camera.fov = lerp(camera.fov, L.fov, w); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  }
  // Frees everything the GPU holds. Nothing is created per selection, so the game itself never needs this.
  function dispose() { machine.send('reset'); scene.remove(root); for (const g of [sphereGeo, hitGeo, tubeCap, core.geometry, pillar.geometry, dropMesh.geometry, ...emblems.values()]) g.dispose(); for (const x of [core.material, pillar.material, heart.material, dropMesh.material, mist, grab, ...bubbles.flatMap(b => [b.skin.material, b.glyph.material, b.hit.material, b.aura.material])]) x?.dispose(); emblems.clear(); }
  return { ...pure, machine, bubbles, frame, choose, confirm, key, look, dispose, pointed, get yaw() { return yaw; }, get timeScale() { return slow; }, get focus() { return focus; }, get card() { return card; } };
})();
