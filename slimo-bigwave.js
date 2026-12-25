'use strict';
// The wave of the last island: what it looks like, how it lifts what swims, where the camera stands while it comes, and how it sounds.
// When it comes and whom it breaks: tickSurge in slimo-fleet.js. Loads after slimo-fleet-ui.js. Nothing is drawn on the glass of the screen.
globalThis.SlimoBigWave = (() => {
  const G = globalThis.SlimoTall, H = globalThis.SlimoHills, I = globalThis.SlimoIsles, T = globalThis.THREE; if (!G || !H || !T) return null; const S = Math.sin, C = Math.cos, PI = Math.PI, clamp = (v, a, b) => v < a ? a : v > b ? b : v, smooth = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); }, mix = (a, b, t) => a + (b - a) * t;
  const { rise: RISE, high: HIGH, fly: FLY } = G.WAVE, SPEED = 34, HALF = 330, waves = new Map(), cam = { k: 0, spot: new T.Vector3(), look: new T.Vector3(), said: false, roar: null };
  // ------------------------------------------------------------ rules of the picture. w: { i, a, x, z, t, safe, hit }
  const front = w => (RISE - w.t) * SPEED, tall = w => HIGH * (w.t < RISE ? mix(.10, 1, smooth(0, RISE * .86, w.t)) : 1 - smooth(1.6, 6.4, w.t - RISE)); // metres it is still behind, and its height
  // How high the water stands s metres in front of the crest.
  const shape = s => s > 46 ? 0 : s > 4 ? Math.pow(1 - (s - 4) / 42, 2.2) : Math.exp(-(((s - 4) / 62) ** 2));
  const across = u => { const v = clamp(Math.abs(u) / HALF, 0, 1); return Math.pow(1 - v * v, .8); };
  // Thrown: up in one go, over the top, and down on its side.
  const toss = t => { const u = clamp(t / FLY, 0, 1); return { y: 104 * S(PI * Math.pow(u, .72)), up: .75 * C(PI * Math.pow(u, .8)), side: .15 + 1.1 * u * u }; };
  const waveAt = (w, x, z) => { const dx = x - w.x, dz = z - w.z, s = S(w.a), c = C(w.a); return tall(w) * across(dx * c - dz * s) * shape(dx * s + dz * c + front(w)); };
  function lift(x, z) { let y = 0; for (const w of waves.values()) { const dx = x - w.x, dz = z - w.z, s = S(w.a), c = C(w.a), along = dx * s + dz * c, u = dx * c - dz * s; if (w.fly !== undefined && !w.safe) { const o = G.flight({ ...w.at, a: w.a }, Math.min(w.fly, FLY)), q = toss(w.fly), ex = x - o.x, ez = z - o.z, d = Math.hypot(ex, ez); if (d < 9 + (w.long || 4) * 1.25) { y = Math.max(y, q.y + clamp((ex * s + ez * c) * q.up + (ex * c - ez * s) * q.side, -70, 70)); continue; } } y = Math.max(y, tall(w) * across(u) * shape(along + front(w))); } return y; }
  // Everything that swims asks H.swell how high the water is. slimo-sea.js puts it there when the world opens, so this goes on top of it late.
  let mine = null; function join() { if (H.swell === mine) return; const was = H.swell; mine = H.swell = (x, z) => was(x, z) + (waves.size && Math.abs(H.at(x, z) - I.SEA) < .002 ? lift(x, z) : 0); }

  // ------------------------------------------------------------ the body of it
  // From the foot in front over the hollow face and the lip to the long back. s: metres forward, y: share of its height, f: how white.
  const LINE = [[66, -.02, .15], [46, .015, .7], [33, .07, .25], [22, .18, .1], [13.5, .34, .1], [8.5, .52, .15], [6.6, .70, .25], [8.4, .84, .45], [13.5, .915, .8], [19, .875, 1], [17.5, .93, 1], [11, .985, .85], [3, 1, .55], [-9, .955, .3], [-24, .84, .2], [-44, .60, .12], [-70, .30, .08], [-100, .10, .05], [-140, -.02, 0]];
  const curve = v => { const k = v * (LINE.length - 1), i = Math.min(LINE.length - 2, Math.floor(k)), t = k - i, P = [LINE[Math.max(0, i - 1)], LINE[i], LINE[i + 1], LINE[Math.min(LINE.length - 1, i + 2)]]; return [0, 1, 2].map(n => .5 * (2 * P[1][n] + (P[2][n] - P[0][n]) * t + (2 * P[0][n] - 5 * P[1][n] + 4 * P[2][n] - P[3][n]) * t * t + (3 * P[1][n] - P[0][n] - 3 * P[2][n] + P[3][n]) * t * t * t)); };
  const NOISE = 'float h1(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1.,0.)),f.x),mix(h1(i+vec2(0.,1.)),h1(i+vec2(1.,1.)),f.x),f.y);}';
  const uni = { uTime: { value: 0 }, uHigh: { value: 1 }, uNight: { value: 0 }, uFade: { value: 1 }, uFog: { value: new T.Color(0xbfd8d8) }, uSun: { value: new T.Vector3(.4, .8, .3) }, uWild: { value: 0 } }; let body = null, spray = null, group = null;
  function build() {
    const cols = 120, rows = 54, pos = [], uv = [], idx = []; for (let j = 0; j <= rows; j++) { const v = j / rows, q = curve(v); for (let i = 0; i <= cols; i++) { const u = i / cols * 2 - 1; pos.push(u * HALF, q[1], q[0]); uv.push(v, q[2]); } } for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const k = j * (cols + 1) + i; idx.push(k, k + 1, k + cols + 1, k + 1, k + cols + 2, k + cols + 1); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    const move = `uniform float uTime,uHigh;${NOISE}
      vec3 water(vec3 p,out float big){float e=pow(max(0.,1.-pow(abs(p.x)/${HALF.toFixed(1)},2.)),.8),n=vn(vec2(p.x*.021,uTime*.10)),m=vn(vec2(p.x*.075+9.,uTime*.22));big=uHigh*e*(.86+.20*n+.05*m);vec3 q=p;q.y=p.y*big;float k=clamp(uHigh/${HIGH.toFixed(1)},.25,1.);q.z=p.z*k+(n-.5)*26.*k+(m-.5)*7.*k*p.y-(1.-e)*34.;q.y+=(vn(vec2(p.x*.16+uTime*.9,p.z*.12))-.5)*2.6*smoothstep(0.,.2,p.y);return q;}`;
    const m = new T.ShaderMaterial({ side: T.DoubleSide, transparent: true, uniforms: uni, vertexShader: `varying vec2 vU;varying vec3 vP,vN,vW;varying float vB,vD;${move}
      void main(){float b,c;vec3 q=water(position,b),a=water(position+vec3(2.,0.,0.),c);vec3 along=normalize(a-q);vU=uv;vP=vec3(position.x,position.y,position.z);vB=b;vN=along;vec4 w=modelMatrix*vec4(q,1.);vW=w.xyz;vec4 e=viewMatrix*w;vD=-e.z;gl_Position=projectionMatrix*e;}`, fragmentShader: `varying vec2 vU;varying vec3 vP,vN,vW;varying float vB,vD;uniform float uTime,uNight,uFade,uWild;uniform vec3 uFog,uSun;${NOISE}
      void main(){vec3 n=normalize(cross(dFdx(vW),dFdy(vW)));if(dot(n,cameraPosition-vW)<0.)n=-n;float y=vP.y,v=vU.x,face=smoothstep(.62,.40,v);
        // The water is pulled up the face: long streaks that climb, finer ones on top of them.
        float up=vB*y;float s1=vn(vec2(vP.x*.085,up*.050-uTime*.55)),s2=vn(vec2(vP.x*.30+4.,up*.13-uTime*1.5)),s3=vn(vec2(vP.x*.95,up*.42-uTime*3.4));
        vec3 deep=vec3(.020,.120,.205),mid=vec3(.035,.300,.400),lit=vec3(.170,.690,.680),c=mix(deep,mid,smoothstep(.0,.55,y+(s1-.5)*.35));
        float thin=smoothstep(.52,.90,y)*face,sun=max(0.,dot(n,normalize(uSun)));c=mix(c,lit,thin*(.70+.30*s1));c*=.62+.55*sun;c+=vec3(.05,.18,.19)*pow(1.-abs(dot(n,normalize(cameraPosition-vW))),3.);
        float web=smoothstep(.60,.80,s1*.42+s2*.38+s3*.28+vU.y*.30),lip=smoothstep(.55,.95,vU.y+(s2-.5)*.7+(s3-.5)*.4),foot=smoothstep(.09,.02,y)*smoothstep(.30,.02,v)*smoothstep(.30,.62,s2+(s3-.5)*.5);
        float white=clamp(max(max(web*.75,lip),foot),0.,1.);vec3 foam=vec3(.86,.94,.96)*(.70+.36*sun+.10*s3);c=mix(c,foam,white);
        c=mix(c,vec3(.95,.99,1.),pow(max(0.,dot(reflect(-normalize(uSun),n),normalize(cameraPosition-vW))),40.)*.5*(1.-white));c*=mix(1.,.30,uNight);
        float hz=1.-exp(-vD*.00125);c=mix(c,uFog,hz);float end=smoothstep(1.,.86,abs(vP.x)/${HALF.toFixed(1)}),low=smoothstep(-.015,.035,y);gl_FragColor=vec4(c,uFade*end*max(low,white*.7));}` });
    body = new T.Mesh(g, m); body.frustumCulled = false; body.renderOrder = 51;
    // What the wind tears from the lip, and the white water at the foot.
    const n = 260, P = new Float32Array(n * 12), A = new Float32Array(n * 16), J = []; const H1 = (i, k) => { const v = S(i * 127.1 + k * 311.7) * 43758.5; return v - Math.floor(v); }; for (let i = 0; i < n; i++) { const low = i % 3 === 0; for (let k = 0; k < 4; k++) { P.set([(H1(i, 1) * 2 - 1) * HALF * .92, low ? .01 : .93, low ? 50 : 16], (i * 4 + k) * 3); A.set([k & 1 ? 1 : -1, k & 2 ? 1 : -1, H1(i, 2), (low ? 9 : 5) + H1(i, 3) * (low ? 11 : 9)], (i * 4 + k) * 4); } J.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 1, i * 4 + 3, i * 4 + 2); } const sg = new T.BufferGeometry(); sg.setAttribute('position', new T.BufferAttribute(P, 3)); sg.setAttribute('aM', new T.BufferAttribute(A, 4)); sg.setIndex(J);
    spray = new T.Mesh(sg, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: uni, vertexShader: `attribute vec4 aM;varying vec4 vM;varying float vD;${move}
      void main(){float b,low=step(position.y,.5),t=fract(uTime*(.34+.2*aM.z)+aM.z*7.);vec3 q=water(position,b);q.y+=low>.5?t*(1.-t)*26.+2.:b*.02+t*9.-t*t*26.;q.z+=low>.5?t*10.:t*(-34.)+4.;vec4 e=viewMatrix*modelMatrix*vec4(q,1.);float s=aM.w*(.5+t)*clamp(b/40.,.15,1.3);e.xy+=aM.xy*s;vM=vec4(aM.xy,t,aM.z);vD=-e.z;gl_Position=projectionMatrix*e;}`, fragmentShader: `varying vec4 vM;varying float vD;uniform float uTime,uNight,uFade;uniform vec3 uFog;${NOISE}void main(){float d=length(vM.xy),n=vn(vM.xy*2.6+vM.w*40.)*.6+vn(vM.xy*7.+vM.w*11.)*.4,a=smoothstep(1.,.2,d+(n-.5)*.9)*smoothstep(0.,.12,vM.z)*smoothstep(1.,.45,vM.z);vec3 c=mix(vec3(.93,.98,1.)*mix(1.,.32,uNight),uFog,1.-exp(-vD*.00125));gl_FragColor=vec4(c,a*.36*uFade*smoothstep(3.,22.,vD));}` })); spray.frustumCulled = false; spray.renderOrder = 56;
    group = new T.Group(); group.add(body, spray); group.visible = false; scene.add(group);
  }
  const own = () => typeof publicRoom !== 'undefined' ? waves.get(publicRoom.id) : null, posOf = i => i === publicRoom.id ? fighters[0] : publicRoom.players?.get?.(i) || null;

  // ------------------------------------------------------------ the sound: a roll that grows out of nothing for eight seconds
  function roar(w) {
    const A = typeof audio !== 'undefined' ? audio : null; if (!A?.ctx || !settings.volume && settings.volume !== undefined) return; try { const x = A.ctx, long = RISE + 5, n = x.sampleRate * 3 | 0, buf = x.createBuffer(1, n, x.sampleRate), d = buf.getChannelData(0); let a = 0, b = 0; for (let i = 0; i < n; i++) { const r = Math.random() * 2 - 1; a += (r - a) * .035; b += (a - b) * .20; d[i] = b * 5.2 + r * .05; } for (let i = 0; i < 4000; i++) { const k = i / 4000; d[i] = d[i] * k + d[n - 4000 + i] * (1 - k); } const s = x.createBufferSource(), f = x.createBiquadFilter(), g = x.createGain(), t = x.currentTime; s.buffer = buf; s.loop = true; s.loopEnd = (n - 4000) / x.sampleRate; f.type = 'lowpass'; f.frequency.setValueAtTime(110, t); f.frequency.exponentialRampToValueAtTime(1500, t + RISE); f.frequency.exponentialRampToValueAtTime(240, t + long); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.10, t + RISE * .4); g.gain.exponentialRampToValueAtTime(.62, t + RISE); g.gain.exponentialRampToValueAtTime(.0001, t + long); s.connect(f); f.connect(g); g.connect(A.master || x.destination); s.start(); s.stop(t + long + .1); w.sound = { s, g, x }; } catch { /* a page without sound */ }
  }
  const hush = w => { if (w?.sound) try { const { g, x, s } = w.sound; g.gain.cancelScheduledValues(x.currentTime); g.gain.setTargetAtTime(.0001, x.currentTime, .4); s.stop(x.currentTime + 2); } catch { /* it has ended */ } };

  function event(q) {
    if (q.type === 'surge') { const w = { i: q.i, a: q.a, x: q.x, z: q.z, t: 0, safe: !!q.s, long: q.l || 4 }; waves.set(q.i, w); if (q.i === publicRoom.id) { roar(w); setTimeout(() => callout('Behind you', w.safe ? 'Hold the wheel. She was built for this.' : 'Something very big gets up out of the sea', 3.4), 700); playSound('bell', q.x, q.z); vibrate('heavy'); } return true; }
    if (q.type === 'surgeend') { const w = waves.get(q.i); if (w && !w.hit) { hush(w); w.t = Math.max(w.t, RISE + 1.6); w.hit = true; } return true; }
    if (q.type === 'surgehit') { const w = waves.get(q.i); if (!w) return true; w.t = Math.max(w.t, RISE); w.hit = true; w.x = q.x; w.z = q.z; w.at = { x: q.x, z: q.z }; w.safe = !!q.s; if (!w.safe) w.fly = 0; if (q.i === publicRoom.id) { playSound('blast', q.x, q.z); playSound('splash', q.x, q.z); if (!w.safe) playSound('smash', q.x, q.z); if (!settings.reduced) kickCamera(.7, .04); vibrate('heavy'); if (w.safe) setTimeout(() => callout('Over the top', 'Only the biggest ship there is can do that', 3.2), 1500); } return true; }
    if (q.type === 'wreck') { const w = waves.get(q.i); if (w) { w.fly = undefined; w.down = { x: q.x, z: q.z }; hush(w); if (!q.s) { for (let i = 0; i < 70; i++) particles(q.x + S(i * 2.4) * i * .06, .8, q.z + C(i * 2.4) * i * .06, 1, i % 3 ? 0xffffff : 0xc8935c, 7, 12, 1.6, 'drop'); playSound('smash', q.x, q.z); playSound('blast', q.x, q.z); kickCamera(.5, .03); return true; } } return false; } return false;
  }
  // While it throws you nobody steers.
  const holds = p => { const w = p === fighters?.[0] || p?.id === undefined ? own() : null; return !!w && w.fly !== undefined && !w.safe; };
  function drive(p, dt) { const w = own(); if (!w || w.fly === undefined || w.safe) return false; const to = G.flight({ ...w.at, a: w.a }, Math.min(w.fly, FLY)); p.x = to.x; p.z = to.z; p.vx = p.vz = p.kx = p.kz = 0; void dt; return true; }

  function frame(dt) {
    if (!waves.size) { if (group) group.visible = false; cam.k = 0; return; } if (!group) build(); join(); let best = null, near = 1e9; const me = fighters[0];
    for (const [i, w] of waves) { w.t += dt; if (w.fly !== undefined) w.fly += dt; if (!w.hit) { const p = posOf(i); if (p) { w.x = p.x; w.z = p.z; } if (w.t > RISE + .9) w.hit = true; } if (w.t > RISE + 7 || mode !== 'public') { waves.delete(i); continue; } const d = Math.hypot(w.x - me.x, w.z - me.z) + (i === publicRoom.id ? -1e6 : 0); if (d < near) { near = d; best = w; } }
    if (!best) { group.visible = false; return; } const f = -front(best); group.visible = true; group.position.set(best.x + S(best.a) * f, I.SEA - H.frame[2], best.z + C(best.a) * f); group.rotation.y = best.a; uni.uHigh.value = Math.max(.01, tall(best)); uni.uTime.value = (uni.uTime.value + dt) % 600; uni.uFade.value = smooth(0, 1.4, best.t) * (1 - smooth(4.4, 6.4, best.t - RISE)); const sun = globalThis.SlimoSunlight?.now; uni.uNight.value = sun?.night || 0; if (typeof meadowSun !== 'undefined') uni.uSun.value.copy(meadowSun).normalize(); if (typeof meadowFog !== 'undefined') uni.uFog.value.copy(meadowFog.color);
    if (best === own() && !settings.reduced && best.t < RISE + 1.4 && best.t > 2) { const k = smooth(2, RISE, best.t); view.slideY = 0; if (Math.random() < dt * 9 * k) kickCamera(.05 + .16 * k, .004); }
  }
  // The camera goes in front of the bow and looks back, so that you see what comes. Afterwards it lets you have it again.
  function lens(spot, target) {
    const w = own(), on = w && !settings.reduced ? smooth(.7, 2.3, w.t) * (w.safe ? 1 - smooth(1.5, 2.7, w.t - RISE) : 1 - smooth(FLY + 1.1, FLY + 1.9, w.t - RISE)) : 0; if (on < .001) return; const L = w.long, s = S(w.a), c = C(w.a), o = w.at || w, me = w.down || w.at && fighters[0] || w, y0 = I.SEA - H.frame[2], gone = Math.max(0, w.t - RISE), near = smooth(3, RISE - .4, w.t);
    // Before the bow, low, so that the wave stands over the mast. When it takes you the camera goes up with you, and the crest runs through below.
    const air = w.fly !== undefined && !w.safe ? toss(w.fly).y : 0, ride = w.safe && w.hit ? Math.max(0, lift(me.x, me.z)) : 0, D = mix(22 + L * 1.35, 30 + L * 1.45, near) + (w.safe ? 0 : Math.min(gone, 1.2) * 5), side = mix(13 + L * .8, 17 + L * .85, near), up = Math.max(air - 9, 0) * (w.down ? 0 : 1), fall = w.down ? 7 : 0;
    cam.spot.set(me.x + s * D + c * side, y0 + mix(5, 7, near) + L * .3 + up + fall + ride * .9, me.z + c * D - s * side); cam.look.set(me.x - s * L * .3, y0 + 3 + L * .2 + (w.down ? 0 : w.hit ? air + ride * .8 : tall(w) * .30 * near), me.z - c * L * .3); { let y = 0; for (const o of waves.values()) y = Math.max(y, waveAt(o, cam.spot.x, cam.spot.z)); cam.spot.y = Math.max(cam.spot.y, y0 + y + 4); } spot.lerp(cam.spot, on); target.lerp(cam.look, on);
  }
  const tossed = (x, z) => { for (const w of waves.values()) if (w.fly !== undefined && !w.safe && w.at && Math.hypot(x - w.at.x, z - w.at.z) < 90) return true; return false; };
  return Object.freeze({ waves, tossed, front, tall, shape, toss, lift, curve, event, frame, lens, holds, drive });
})();
