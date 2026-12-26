'use strict';
// Small life: the wind you can see, dust in the sun, butterflies, fireflies, pollen, and birds that fly up when you come
// too close. Four draw calls in all, moved by the graphics chip. Loads after slimo-graphics.js and slimo-land-view.js.
globalThis.SlimoNature = (() => {
  const wind = SlimoTrees.shared.uWind, time = { value: 0 }, eye = { value: new T.Vector3() }, root = new T.Group(); groveRoot.add(root);
  const W = globalThis.SlimoWorld, linear = hex => new T.Color(hex).convertSRGBToLinear(), N = { birds: 0, flights: 0 }, mesh = (g, m, order = 5) => { const q = new T.Mesh(g, m); q.frustumCulled = false; q.renderOrder = order; root.add(q); return q; };

  // ------------------------------------------------------------ wind lines: white strokes that run along the wind, curl once and fade
  const LINES = 30, SEGS = 44, strip = new T.InstancedBufferGeometry(); {
    const pos = [], idx = []; for (let i = 0; i <= SEGS; i++) for (const e of [-1, 1]) pos.push(i / SEGS, e, 0); for (let i = 0; i < SEGS; i++) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 2, k + 1, k + 3); } strip.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); strip.setIndex(idx);
  }
  const lineAt = new T.InstancedBufferAttribute(new Float32Array(LINES * 4).fill(-99), 4), lineHow = new T.InstancedBufferAttribute(new Float32Array(LINES * 4), 4); for (const a of [lineAt, lineHow]) a.setUsage(T.DynamicDrawUsage); strip.setAttribute('aAt', lineAt); strip.setAttribute('aHow', lineHow); strip.instanceCount = LINES;
  const lines = mesh(strip, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { uTime: time, windVector: wind, uTone: { value: new T.Color(1, 1, 1) } }, vertexShader: `attribute vec4 aAt,aHow;uniform float uTime;uniform vec2 windVector;varying float vA;varying float vE;
    // aAt: where it starts and when. aHow: length, curl (size and side), waviness, lifetime.
    vec3 path(float s){vec2 w=normalize(windVector);float k=smoothstep(.40,.74,s)*6.2832,r=abs(aHow.y);vec3 p=aAt.xyz;p.xz+=w*(aHow.x*s-r*2.2*smoothstep(.40,.74,s)+sin(k)*r);p.y+=(1.-cos(k))*r+sin(s*7.+aHow.z)*.22;p.xz+=vec2(-w.y,w.x)*(sin(s*4.+aHow.z)*.7+smoothstep(.40,.74,s)*sign(aHow.y)*.55);return p;}
    void main(){float t=(uTime-aAt.w)/aHow.w;vA=0.;if(t<0.||t>1.){gl_Position=vec4(2.,2.,2.,1.);return;}
      float head=t*1.5,s=clamp(head-.5+position.x*.5,0.,1.);vec3 p=path(s),q=path(min(1.,s+.01))-path(max(0.,s-.01));vec3 look=p-cameraPosition;float away=length(look);vec3 side=normalize(cross(q+vec3(1e-5),look));
      float tail=position.x;vE=position.y;vA=smoothstep(0.,.55,tail)*smoothstep(1.,.93,tail)*smoothstep(2.5,6.,away)*smoothstep(0.,.1,t)*smoothstep(1.,.85,t);
      p+=side*position.y*(.012+.026*sin(tail*3.1416))*(.6+away*.07);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader: 'varying float vA,vE;uniform vec3 uTone;void main(){float a=vA*(1.-vE*vE*vE*vE)*.75;if(a<.01)discard;gl_FragColor=vec4(uTone,a);}' }));
  let lineNext = 0, lineSlot = 0;
  function blow(now) {
    if (now < lineNext || globalThis.SlimoFarzoneUI?.here) return; const sea = globalThis.SlimoSea?.state, far0 = sea?.sea && sea.to, wild = far0 ? globalThis.SlimoSea.big.value : 0; lineNext = now + (far0 ? .09 + rollFx() * .07 - wild * .03 : .5 + rollFx() * .75); const i = lineSlot++ % LINES, a = view.yaw + (rollFx() - .5) * (far0 ? 1.9 : 1.5), d = far0 ? 6 + rollFx() * 20 : 6 + rollFx() * 13, w = Math.hypot(wind.value.x, wind.value.y) || 1, l = (9 + rollFx() * 7) * (far0 ? 1.8 : 1);
    lineAt.setXYZW(i, camera.position.x + Math.sin(a) * d - wind.value.x / w * l * .5, .7 + rollFx() * 3.4, camera.position.z + Math.cos(a) * d - wind.value.y / w * l * .5, now); lineHow.setXYZW(i, l, (rollFx() < (far0 ? .3 : .72) ? .34 + rollFx() * .42 : .001) * (rollFx() < .5 ? -1 : 1), rollFx() * 6, (2.3 + rollFx() * 1.1) * (far0 ? .72 - wild * .25 : 1)); lineAt.needsUpdate = lineHow.needsUpdate = true;
  }

  // ------------------------------------------------------------ motes: one cloud of soft dots round the camera that is dust, fireflies, pollen, sparks or snow
  const MOTES = coarse ? 190 : 320, BOX = [26, 9, 26], moteGeo = new T.BufferGeometry(), seeds = new Float32Array(MOTES * 3), roll = seeded(4711); for (let i = 0; i < seeds.length; i++) seeds[i] = roll(); moteGeo.setAttribute('position', new T.BufferAttribute(seeds, 3));
  const mood = { uColor: { value: new T.Color() }, uOther: { value: new T.Color() }, uDrift: { value: new T.Vector3() }, uLook: { value: new T.Vector4(1, 0, 0, 0) }, uHigh: { value: 1 }, uTime: time, uScale: { value: 400 } };
  const motes = new T.Points(moteGeo, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { ...mood, uSunAt: { value: meadowSun.clone().normalize() } }, vertexShader: `uniform float uTime,uScale,uHigh;uniform vec3 uDrift,uSunAt;uniform vec4 uLook;varying float vA,vMix;
    // uLook: size, pulse, strength, how much it needs the sun behind it.
    void main(){vec3 box=vec3(${BOX.map(v => v.toFixed(1))}),s=position;vec3 p=s*box+uDrift*uTime*(.6+s.y*.8)+vec3(sin(uTime*.7+s.x*40.),sin(uTime*.9+s.z*50.)*.6,cos(uTime*.6+s.y*60.))*.6;
      vec3 low=vec3(cameraPosition.x-box.x*.5,-.1,cameraPosition.z-box.z*.5);p=low+mod(p-low,box);p.y=low.y+(p.y-low.y)*uHigh;vec3 look=p-cameraPosition;float away=length(look);
      float pulse=mix(1.,smoothstep(.25,1.,sin(uTime*(1.1+s.x*1.7)+s.z*60.)),uLook.y),lit=mix(1.,.28+1.5*pow(max(0.,dot(look/away,uSunAt)),3.),uLook.w);
      vA=uLook.z*pulse*lit*smoothstep(1.2,3.,away)*smoothstep(15.,9.,away);vMix=s.y;vec4 v=viewMatrix*vec4(p,1.);gl_Position=vA<.01?vec4(2.,2.,2.,1.):projectionMatrix*v;gl_PointSize=uLook.x*(.6+s.x*.8)*uScale/-v.z;}`,
    fragmentShader: 'uniform vec3 uColor,uOther;varying float vA,vMix;void main(){float d=length(gl_PointCoord-.5)*2.,a=smoothstep(1.,.0,d);a=a*a*.55+smoothstep(.42,.3,d);gl_FragColor=vec4(mix(uColor,uOther,vMix)*a*vA,1.);}' })); motes.frustumCulled = false; motes.renderOrder = 6; root.add(motes);
  // color, other color, drift, [size, pulse, strength, sun]
  const MOODS = { dust: [0xffe9a8, 0xffffff, [.35, .05, .25], [.11, .25, .8, 1]], fireflies: [0xd8ff5a, 0x9dff7a, [.1, .04, .08], [.34, 1, 1.3, 0]], pollen: [0xd79aff, 0x8ff0ff, [.16, .34, .1], [.26, .45, 1.1, 0]], sparks: [0xff8a3c, 0xffd05a, [.5, .9, .2], [.13, .6, 1.2, 0]], snow: [0xffffff, 0xdff2ff, [.9, -1.1, .5], [.15, 0, .8, 0]], none: [0xffe9a8, 0xffffff, [.3, .05, .2], [.05, .2, 0, 1]] };
  const tmp = new T.Color(), tmpV = new T.Vector3(), tmpL = new T.Vector4(), moodNow = { id: '' };
  // Which dots belong to this land at this hour.
  function moodOf(zone, night, town) { if (globalThis.SlimoSea?.state.sea) return 'none'; if (zone === 'crystals' && !town) return 'pollen'; if (zone === 'obsidian' && !town) return 'sparks'; if (zone === 'lake' && !town) return 'snow'; if (night > .35) return zone === 'hollow' || zone === 'meadow' && !town ? 'fireflies' : 'none'; return 'dust'; }
  function setMood(id, dt) {
    const m = MOODS[id], u = mood, quick = moodNow.id ? Math.min(1, dt * 1.2) : 1; if (moodNow.id !== id && moodNow.id) { // Fade out, change, fade in.
      u.uLook.value.z *= 1 - Math.min(1, dt * 3); if (u.uLook.value.z > .03) return; }
    if (moodNow.id !== id) { moodNow.id = id; u.uColor.value.copy(linear(m[0])); u.uOther.value.copy(linear(m[1])); u.uDrift.value.set(...m[2]); u.uHigh.value = id === 'fireflies' ? .3 : id === 'pollen' ? .6 : id === 'snow' ? 1 : .7; u.uLook.value.set(m[3][0], m[3][1], 0, m[3][3]); }
    u.uLook.value.z += (m[3][2] - u.uLook.value.z) * quick;
  }

  // ------------------------------------------------------------ butterflies over the flowers of the woods and the gardens in town, by day
  const FLIES = coarse ? 26 : 44, wingGeo = new T.InstancedBufferGeometry(); wingGeo.setAttribute('position', new T.Float32BufferAttribute([0, 0, -.5, 1, 0, -.75, .85, 0, .1, 0, 0, .5, .7, 0, .7, 0, 0, -.5, -1, 0, -.75, -.85, 0, .1, 0, 0, .5, -.7, 0, .7], 3)); wingGeo.setIndex([0, 1, 2, 0, 2, 3, 3, 2, 4, 5, 6, 7, 5, 7, 8, 8, 7, 9]);
  { const a = new Float32Array(FLIES * 4); for (let i = 0; i < a.length; i++) a[i] = roll(); wingGeo.setAttribute('aSeed', new T.InstancedBufferAttribute(a, 4)); wingGeo.instanceCount = FLIES; }
  const flyOn = { value: 0 }, flies = mesh(wingGeo, new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { uTime: time, uOn: flyOn, uEye: eye, uHero: SlimoTrees.shared.uHero }, vertexShader: `attribute vec4 aSeed;uniform float uTime,uOn;uniform vec3 uEye,uHero;varying vec2 vQ;varying float vT;
    void main(){float t=uTime*(.5+aSeed.z*.5)+aSeed.w*50.;vec2 at=aSeed.xy*30.;at=uEye.xz+mod(at-uEye.xz+15.,30.)-15.;vec3 p=vec3(at.x+sin(t)*1.5+sin(t*2.3)*.6,.75+aSeed.z*.8+sin(t*3.1)*.28+sin(t*1.3)*.2,at.y+cos(t*.8)*1.5+cos(t*2.9)*.5);
      vec2 flee=p.xz-uHero.xz;float d=length(flee);p.xz+=flee/max(d,.1)*smoothstep(3.,.5,d)*1.8;p.y+=smoothstep(3.,.5,d)*1.4;
      float yaw=atan(cos(t)*1.5+cos(t*2.3)*1.38,-sin(t*.8)*1.2-sin(t*2.9)*1.45),flap=abs(sin(uTime*(13.+aSeed.x*5.)+aSeed.y*9.))*1.25,c=cos(flap),s=sin(flap);vec3 q=vec3(position.x*c,abs(position.x)*s,position.z)*(.21+aSeed.w*.1)*uOn;
      vQ=position.xz;vT=aSeed.x;float far=distance(p,cameraPosition);q*=smoothstep(4.,7.,far);gl_Position=uOn<.02||far>19.?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(p+vec3(q.x*cos(yaw)+q.z*sin(yaw),q.y,q.z*cos(yaw)-q.x*sin(yaw)),1.);}`,
    fragmentShader: `varying vec2 vQ;varying float vT;void main(){vec3 c=vT<.3?vec3(1.,.55,.12):vT<.55?vec3(.25,.6,1.):vT<.8?vec3(1.,.93,.6):vec3(1.,.5,.75);float e=max(abs(vQ.x)*1.12,abs(vQ.y)*1.15);c=mix(c,vec3(.05,.03,.08),smoothstep(.72,.82,e));c=mix(c,vec3(1.),smoothstep(.2,.14,length(vec2(abs(vQ.x)-.55,vQ.y+.25)))*.8);gl_FragColor=vec4(c,.4);
      #include <encodings_fragment>
      }` }), 0);

  // ------------------------------------------------------------ birds: they sit in some of the trees and leave when you run up or a fight starts below
  const FLOCK = 7, SEATS = 6, birdGeo = new T.InstancedBufferGeometry(); {
    // A small body, a beak, a tail and two wings. x of a wing vertex tells the shader how much it flaps.
    const pos = [0, .16, -.1, .13, 0, 0, -.13, 0, 0, 0, -.1, .05, 0, .12, .38, 0, .05, .6, 0, .04, -.62, .12, .03, -.6, -.12, .03, -.6, .1, .06, .18, .1, .06, -.2, .95, .06, -.18, .6, .06, .14, -.1, .06, .18, -.1, .06, -.2, -.95, .06, -.18, -.6, .06, .14];
    birdGeo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); birdGeo.setIndex([0, 1, 4, 0, 4, 2, 3, 4, 1, 3, 2, 4, 1, 5, 4, 0, 7, 1, 0, 8, 7, 0, 2, 8, 3, 7, 8, 3, 1, 7, 3, 8, 2, 9, 10, 11, 9, 11, 12, 13, 15, 14, 13, 16, 15]);
  }
  const birdAt = new T.InstancedBufferAttribute(new Float32Array(FLOCK * SEATS * 4), 4), birdHow = new T.InstancedBufferAttribute(new Float32Array(FLOCK * SEATS * 4), 4); for (const a of [birdAt, birdHow]) a.setUsage(T.DynamicDrawUsage); birdGeo.setAttribute('aAt', birdAt); birdGeo.setAttribute('aHow', birdHow); birdGeo.instanceCount = 0;
  const birds = mesh(birdGeo, new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { uTime: time }, vertexShader: `attribute vec4 aAt,aHow;uniform float uTime;varying float vL,vT;
    // aAt: place and size. aHow: turn, climb, flapping (0 sits), colour.
    void main(){vec3 p=position;float w=step(.099,abs(p.x))*step(abs(p.y-.06),.001),f=sin(uTime*17.+aHow.w*40.)*aHow.z;p.y+=abs(p.x)*f*.95*w;p.x*=mix(1.,mix(.28,1.,step(.01,aHow.z)),w);float a=aHow.y,y=p.y*cos(a)+p.z*sin(a),z=p.z*cos(a)-p.y*sin(a);p=vec3(p.x*cos(aHow.x)+z*sin(aHow.x),y,z*cos(aHow.x)-p.x*sin(aHow.x))*aAt.w;
      vL=w>.5?.75:.6+position.y*2.2;vT=aHow.w;gl_Position=projectionMatrix*viewMatrix*vec4(aAt.xyz+p,1.);}`,
    fragmentShader: `varying float vL,vT;uniform float uTime;void main(){vec3 c=vT<.35?vec3(.95,.97,1.):vT<.7?vec3(.22,.42,.72):vec3(.95,.45,.25);gl_FragColor=vec4(c*clamp(vL,.35,1.1),1.);
      #include <encodings_fragment>
      }` }), 0);
  const perches = SlimoTrees.plants.filter((p, i) => !p.bush && p.s > .6 && i % 4 === 0 && !p.outer).map((p, i) => ({ x: p.x, z: p.z, y: (p.kind === 'pine' || p.kind === 'snowpine' ? 7.6 : 6.4) * p.s, s: p.s, home: 0, n: 4 + i % 4 })), flocks = [];
  let birdCheck = 0;
  function startle(f, from) { if (f.state !== 'sit') return; f.state = 'fly'; f.t = 0; N.flights++; const a = Math.atan2(f.x - from.x, f.z - from.z) + (rollFx() - .5) * .9; f.dir = a; f.birds.forEach(b => { b.wait = rollFx() * .35; b.turn = a + (rollFx() - .5) * .8; b.v = 5.5 + rollFx() * 2.5; b.up = 2.6 + rollFx() * 1.8; }); playSound('flap', f.x, f.z); setTimeout(() => playSound('tweet', f.x, f.z), 180); particles(f.x, f.y - .8, f.z, 8, 0x7cc455, 2, 2, .9, 'dust'); }
  function flyBirds(dt, now) {
    const p = state.p[localSlot], me = fighters[0], speed = Math.hypot(p?.vx || 0, p?.vz || 0);
    if (now > birdCheck) { birdCheck = now + .4; for (let i = flocks.length - 1; i >= 0; i--) { const f = flocks[i]; if (f.state === 'sit' && Math.hypot(f.x - me.x, f.z - me.z) > 62 || f.state === 'gone') { if (f.state === 'gone') f.seat.home = now + 45; else f.seat.home = 0; f.seat.used = false; flocks.splice(i, 1); } }
      if (flocks.length < SEATS) { let best = null, least = 52; for (const s of perches) { if (s.used || s.home > now) continue; const d = Math.hypot(s.x - me.x, s.z - me.z); if (d < least && d > 12 && !flocks.some(f => Math.hypot(f.x - s.x, f.z - s.z) < 11)) { least = d; best = s; } } if (best) { best.used = true; flocks.push({ seat: best, state: 'sit', x: best.x, y: best.y, z: best.z, t: 0, birds: Array.from({ length: best.n }, (_, i) => { const a = i * 2.4, d = .35 + (i % 3) * .42; return { x: best.x + Math.sin(a) * d * best.s, y: best.y - (i % 3) * .34 * best.s, z: best.z + Math.cos(a) * d * best.s, r: rollFx() * TAU, c: rollFx() * .33 + (best.n % 3) * .34, peck: rollFx() * 9 }; }) }); } }
      for (const f of flocks) if (f.state === 'sit') { const d = Math.hypot(f.x - me.x, f.z - me.z); if (d < 8 && speed > 2.5 || d < 15 && (p?.attack && d < 11 || N.noise > now)) startle(f, me); } }
    let n = 0; for (const f of flocks) { f.t += dt; let seen = false; for (const b of f.birds) {
      let flap = 0, climb = 0, yaw = b.r, y = b.y; if (f.state === 'fly' && f.t > b.wait) { flap = 1; const k = f.t - b.wait; b.turn += Math.sin(k * 1.4 + b.peck) * dt * .5; yaw = b.r = b.turn; const go = Math.min(1, k * 2.4) * b.v; b.x += Math.sin(yaw) * go * dt; b.z += Math.cos(yaw) * go * dt; b.y += b.up * Math.max(.25, 1 - k * .16) * dt; y = b.y; climb = .35; if (k < 7.5) seen = true; } else { seen = true; y += settings.reduced ? 0 : Math.max(0, Math.sin(now * 3 + b.peck * 7)) ** 14 * .07; }
      birdAt.setXYZW(n, b.x, y, b.z, .85); birdHow.setXYZW(n, yaw, climb, flap, b.c); n++; } if (!seen) f.state = 'gone'; }
    N.birds = n; birdGeo.instanceCount = n; if (n) birdAt.needsUpdate = birdHow.needsUpdate = true;
  }

  // ------------------------------------------------------------ grass: what bends it, and the bits that fly up
  const prints = SlimoGraphics.grass, last = { x: 0, z: 0, d: 0, attack: '' }, GREEN = [0x8fd44a, 0x5fae3a, 0xc4e86a];
  const grassy = (x, z) => !W.sea.atSea(x, z) && W.sea.coast(x, z) > 42 - 18 * W.sea.rocky(x, z) && W.grid.at(x, z) === W.grid.kinds.FREE && ['meadow', 'hollow'].includes(W.landAt(x, z)?.id);
  function tread(dt) {
    const p = state.p[localSlot], m = fighters[0]; if (!prints || !p || !m.root.visible) return; const low = m.root.position.y < .5, d = Math.hypot(m.x - last.x, m.z - last.z); if (d > 4) { last.x = m.x; last.z = m.z; }
    // The trail lags behind you, so blades rise again after you have passed.
    prints[1].x += (m.x - prints[1].x) * Math.min(1, dt * 2.6); prints[1].y += (m.z - prints[1].y) * Math.min(1, dt * 2.6); prints[1].z = low ? 1.5 : 0; prints[1].w = low ? .7 : 0; if (Math.hypot(prints[1].x - m.x, prints[1].y - m.z) > 5) { prints[1].x = m.x; prints[1].y = m.z; }
    const swing = p.attack && p.attack !== last.attack; last.attack = p.attack; if (swing) { const heavy = p.attack !== 'slap', x = m.x + Math.sin(p.aim || m.yaw) * (heavy ? 0 : 1.7), z = m.z + Math.cos(p.aim || m.yaw) * (heavy ? 0 : 1.7); prints[3].set(x, z, heavy ? 5 : 2.6, heavy ? 1.5 : 1.1); if (grassy(x, z) && low) particles(x, .35, z, heavy ? 16 : 9, GREEN[Math.floor(rollFx() * 3)], heavy ? 5 : 3.4, 4, .7, 'dust'); } prints[3].w = Math.max(0, prints[3].w - dt * 2.2);
    if (low && d > .85) { last.x = m.x; last.z = m.z; if (d < 4 && grassy(m.x, m.z) && settings.quality > 0) { if (rollFx() < .22) playSound('rustle', m.x, m.z); } }
  }

  function frame(dt) {
    root.visible = groveRoot.visible; if (!groveRoot.visible) return; const still = settings.reduced, now = (time.value = (time.value + (still ? 0 : dt)) % 3600), m = fighters[0], q = settings.quality, night = SlimoSunlight.now.night; if (now < dt) { lineNext = birdCheck = 0; N.noise = 0; for (const s of perches) if (!s.used) s.home = 0; }
    // The wind turns slowly and comes in gusts.
    const turn = .6 + Math.sin(now * .021) * .5, gust = .75 + Math.sin(now * .23) * .25 + Math.sin(now * .61) * .16; { const s = globalThis.SlimoSea?.state; let ax = Math.cos(turn), az = Math.sin(turn); if (s?.sea && s.to) { const d = (m.swept || globalThis.SlimoMoveKind?.swept ? SlimoIsles.currentAt : SlimoIsles.windAt)(m.x, m.z, s.to), q = Math.hypot(d.x, d.z); if (q > .05) { ax = d.x / q; az = d.z / q; } } wind.value.set(ax * gust, az * gust); } eye.value.set(camera.position.x + Math.sin(view.yaw) * 10, 0, camera.position.z + Math.cos(view.yaw) * 10);
    const zone = W.landAt(m.x, m.z)?.id || 'meadow', town = W.inTown(m.x, m.z); mood.uScale.value = renderer.domElement.height / (2 * Math.tan(camera.fov * Math.PI / 360)); motes.visible = q > 0 && !still; if (motes.visible) setMood(moodOf(zone, night, town), dt);
    lines.visible = q > 0 && !still && mode !== 'lobby' && !(globalThis.SlimoSea?.state.under > .3); if (lines.visible) { blow(now); lines.material.uniforms.uTone.value.setScalar(1 - night * .45); }
    flyOn.value += ((!night && !still && !globalThis.SlimoSea?.state.sea && !(globalThis.SlimoWeather?.now.rain > .1) && (zone === 'meadow' || zone === 'hollow' || town) ? town ? .7 : 1 : 0) - flyOn.value) * Math.min(1, dt * 1.5); flies.visible = flyOn.value > .02 && q > 0;
    birds.visible = q > 0; if (birds.visible) flyBirds(dt, now); tread(dt);
  }
  // A fight, an explosion or a finisher close by also scares birds.
  function noise() { N.noise = time.value + .5; }
  return { frame, noise, moodOf, startle, flocks, perches, N, wind, get mood() { return moodNow.id; }, parts: { lines, motes, flies, birds } };
})();
