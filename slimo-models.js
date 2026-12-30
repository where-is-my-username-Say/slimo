'use strict';
// The sculpted monsters: reads models/<kind>.bin (made by sculpt/build.mjs), keeps their bones and draws them. How they move is in
// slimo-moves.js. A monster whose file is not there yet, or cannot be read, keeps its simple body from slimo-land-view.js.
globalThis.SlimoModels = (() => {
  const T = globalThis.THREE, S = Math.sin, C = Math.cos, clamp = (v, a, b) => v < a ? a : v > b ? b : v, store = new Map(), waiting = new Set(), pools = new Map(), news = new Set();
  const MOVES = () => globalThis.SlimoMoves || {}, has = kind => !!MOVES()[kind], ready = kind => !!store.get(kind)?.geo;

  // ------------------------------------------------------------ files
  async function open(buf) { const head = new Uint8Array(buf); if (head[0] !== 0x1f) return buf; return new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); }
  function read(buf) {
    const v = new DataView(buf), size = v.getUint32(4, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, size))), { n, m, R } = h; let at = 8 + size; const next = bytes => { const a = at; at += bytes; return new Uint8Array(buf, a, bytes); };
    const wide = (count, step) => { const lo = next(count), hi = next(count), o = new Int32Array(count); for (let i = 0; i < count; i++) o[i] = ((lo[i] | hi[i] << 8) + (i >= step ? o[i - step] : 0)) & 65535; return o; }; // Kept as steps from one to the next, that packs small.
    const P = wide(n * 3, 3), pos = new Float32Array(n * 3); for (let i = 0; i < pos.length; i++) pos[i] = (P[i] << 16 >> 16) / 32767 * R; const nor = new Int8Array(next(n * 3).slice().buffer), col = next(n * 3).slice(), mat = next(n * 3).slice(), bi = next(n * 4).slice(), bw = next(n * 4).slice(), I0 = wide(m, 1), I1 = wide(h.far, 1), full = (a, k) => { if (!h.big) return Uint16Array.from(a); const top = next(k), o = new Uint32Array(k); for (let i = 0; i < k; i++) o[i] = (a[i] & 65535) + top[i] * 65536; return o; }, idx = full(I0, m), few = full(I1, h.far);
    const g = new T.BufferGeometry(), put = (name, a, k, norm) => g.setAttribute(name, new T.BufferAttribute(a, k, norm)); put('position', pos, 3); put('normal', nor, 3, true); put('color', col, 3, true); put('surf', mat, 3, true); put('skinIndex', bi, 4); put('skinWeight', bw, 4, true); g.setIndex(new T.BufferAttribute(idx, 1)); if (h.film) { g.addGroup(0, m - h.film, 0); g.addGroup(m - h.film, h.film, 1); }
    g.boundingSphere = new T.Sphere(new T.Vector3((h.lo[0] + h.hi[0]) / 2, (h.lo[1] + h.hi[1]) / 2, (h.lo[2] + h.hi[2]) / 2), Math.hypot(h.hi[0] - h.lo[0], h.hi[1] - h.lo[1], h.hi[2] - h.lo[2]) / 2 * 1.25);
    const low = new T.BufferGeometry(); for (const [k, v] of Object.entries(g.attributes)) low.setAttribute(k, v); low.setIndex(new T.BufferAttribute(few, 1)); low.boundingSphere = g.boundingSphere; if (h.film) { low.addGroup(0, h.far - h.farFilm, 0); low.addGroup(h.far - h.farFilm, h.farFilm, 1); } // For far away, with the same corners.
    const names = {}; h.bones.forEach((b, i) => { names[b[0]] = i; }); return { geo: g, low, names, bones: h.bones.map(([name, parent, x, y, z]) => ({ name, parent, x, y, z })), film: !!h.film, top: h.tags.top ?? h.hi[1], lo: h.lo, hi: h.hi, tags: h.tags };
  }
  function want(kind) {
    if (store.has(kind) || waiting.has(kind) || !has(kind) || !T) return; waiting.add(kind); const file = 'models/' + kind + '.bin', url = globalThis.SlimoPack?.urls?.[file] || './' + file;
    fetch(url).then(r => { if (!r.ok) throw Error(r.status); return r.arrayBuffer(); }).then(open).then(b => { store.set(kind, read(b)); for (const f of news) f(kind); }).catch(e => { store.set(kind, { bad: String(e) }); setTimeout(() => store.delete(kind), 30000); }).finally(() => waiting.delete(kind));
  }

  // ------------------------------------------------------------ the surface
  const shade = `
    attribute vec3 surf; varying vec3 vSurf;`;
  // One of them is not from around here (sculpt/make-maestro.mjs): skin with pores, cloth that is woven. The grain is read where the body was
  // sculpted, so it does not swim when he moves. Which stuff it is, the roughness says.
  const REAL = `
    float h31(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
    float n31(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
    float grain(vec3 p,float skin,float wool){if(skin>.5){float a=n31(p*620.);return (n31(p*1350.)*.5-pow(a,5.)*1.9+n31(p*240.)*.55)*.00042;}return wool>.5?(sin(p.x*1900.+sin(p.y*50.))*sin(p.y*1700.)*.5+n31(p*420.)*.9)*.0005:0.;}`;
  // The dragon (sculpt/make-zimovey.mjs): rows of scales, each over the next, on all that is skin. Read where he was sculpted, from the side it looks to.
  const SCALES = `
    vec2 row9(vec2 p){p*=vec2(21.,26.);float r=floor(p.y);p.x+=.5*mod(r,2.);vec2 f=vec2(fract(p.x)-.5,fract(p.y)-.5);float d=length(vec2(f.x*1.05,f.y*.92+.10));float k=1.-smoothstep(.30,.60,d);return vec2(k*(.62+f.y*.75),fract(sin(dot(vec2(floor(p.x),r),vec2(12.9898,78.233)))*43758.5453));}
    vec2 scales9(vec3 p,vec3 n){vec3 w=pow(abs(n),vec3(5.));w/=w.x+w.y+w.z;return row9(p.zy)*w.x+row9(p.xz)*w.y+row9(p.xy)*w.z;}`;
  function surface(o = {}, shared) { const real = o.real, scaly = o.scales; if (real || scaly) { o = { ...o }; delete o.real; delete o.scales; }
    const u = shared || { uFlash: { value: 0 }, uGlow: { value: 1 }, uGone: { value: 0 }, uTint: { value: new T.Color(1, 1, 1) }, uSkin: { value: new T.Color(1, 1, 1) } }, m = new T.MeshStandardMaterial({ vertexColors: true, skinning: true, roughness: 1, metalness: 1, envMapIntensity: .55, ...o }); m.u = u;
    if (globalThis.SlimoHills) SlimoHills.solid(m);
    m.onBeforeCompile = s => { Object.assign(s.uniforms, u);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>' + shade).replace('#include <begin_vertex>', '#include <begin_vertex>\nvSurf=surf;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vSurf;uniform float uFlash,uGlow,uGone;uniform vec3 uTint,uSkin;')
        .replace('#include <color_fragment>', '#include <color_fragment>\nfloat skin=(1.-smoothstep(.02,.045,abs(vSurf.z-.30)))*step(.001,3.-dot(uSkin,vec3(1.)));diffuseColor.rgb*=uTint*mix(vec3(1.),uSkin,skin);if(uGone>0.){vec3 gq=floor(vViewPosition*9.);if(fract(sin(dot(gq,vec3(12.9898,78.233,37.719)))*43758.5453)<uGone)discard;}')
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=max(.05,vSurf.x);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vSurf.y;')
        .replace('#include <emissivemap_fragment>', 'float glows=smoothstep(.5,1.,vSurf.z);totalEmissiveRadiance+=diffuseColor.rgb*.17;totalEmissiveRadiance+=mix(diffuseColor.rgb*mix(vSurf.z,.12,skin),pow(diffuseColor.rgb,vec3(1.55))*1.3*uGlow,glows);diffuseColor.rgb*=1.-glows*.7;')
        .replace('#include <tonemapping_fragment>', 'float rim=1.-abs(dot(normalize(normal),normalize(vViewPosition)));gl_FragColor.rgb+=vec3(.55,.62,.75)*pow(rim,3.5)*.16*(1.-glows);gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(1.),uFlash);\n#include <tonemapping_fragment>'); };
    if (real) { const was = m.onBeforeCompile; m.u.uReal = { value: 1 }; m.onBeforeCompile = s => { was(s); s.vertexShader = s.vertexShader.replace('varying vec3 vSurf;', 'varying vec3 vSurf,vRest;').replace('vSurf=surf;', 'vSurf=surf;vRest=position;'); s.fragmentShader = s.fragmentShader.replace('varying vec3 vSurf;', 'varying vec3 vSurf,vRest;' + REAL)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        float isSkin=(1.-smoothstep(.02,.05,abs(vSurf.x-.52)))*(1.-step(.03,vSurf.z)),isWool=step(.82,vSurf.x),fine=(1.-smoothstep(3.,11.,vViewPosition.z))*uReal;{vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition),c1=cross(py,normal),c2=cross(normal,px);float det=dot(px,c1),g0=grain(vRest,isSkin,isWool);vec2 dg=vec2(dFdx(g0),dFdy(g0))*fine;normal=normalize(abs(det)*normal-sign(det)*(dg.x*c1+dg.y*c2));}
        if(isSkin>.5){diffuseColor.rgb*=mix(vec3(1.),vec3(.80,.62,.55),pow(n31(vRest*620.),5.)*.9*fine);diffuseColor.rgb*=mix(vec3(1.06,1.02,.98),vec3(.93,.80,.76),n31(vRest*85.))*(.92+.16*n31(vRest*300.));}if(isWool>.5)diffuseColor.rgb*=.80+.36*n31(vRest*700.);diffuseColor.a=0.;` /* no outlines round him, see slimo-graphics.js */)
      .replace('#include <tonemapping_fragment>', 'if(isSkin>.5){float k=1.-abs(dot(normalize(normal),normalize(vViewPosition)));gl_FragColor.rgb+=diffuseColor.rgb*vec3(.55,.10,.05)*pow(k,2.)*.35;}\n#include <tonemapping_fragment>').replace('uniform float uFlash,', 'uniform float uReal,uFlash,'); }; }
    if (scaly) { const was = m.onBeforeCompile; m.onBeforeCompile = s => { was(s); s.vertexShader = s.vertexShader.replace('varying vec3 vSurf;', 'varying vec3 vSurf,vRest,vSide;').replace('vSurf=surf;', 'vSurf=surf;vRest=position;vSide=normal;'); s.fragmentShader = s.fragmentShader.replace('varying vec3 vSurf;', 'varying vec3 vSurf,vRest,vSide;' + SCALES)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        float isHide=1.-smoothstep(.02,.05,abs(vSurf.x-.46)),fine9=1.-smoothstep(26.,70.,vViewPosition.z);if(isHide*fine9>.01){vec2 sc=scales9(vRest,vSide);vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition),c1=cross(py,normal),c2=cross(normal,px);float det=dot(px,c1);vec2 dg=vec2(dFdx(sc.x),dFdy(sc.x))*.085*isHide*fine9;normal=normalize(abs(det)*normal-sign(det)*(dg.x*c1+dg.y*c2));diffuseColor.rgb*=mix(1.,(.52+.72*sc.x)*(.86+.28*sc.y),isHide*fine9);roughnessFactor=mix(roughnessFactor,.30+.35*(1.-sc.x),isHide*fine9);}`); }; }
    if (o.transparent) { const was = m.onBeforeCompile; m.onBeforeCompile = s => { was(s); s.fragmentShader = s.fragmentShader.replace('#include <tonemapping_fragment>', 'gl_FragColor.a=mix(gl_FragColor.a,1.,max(pow(rim,2.)*.85,smoothstep(.9,2.5,max(gl_FragColor.r,max(gl_FragColor.g,gl_FragColor.b)))));\n#include <tonemapping_fragment>'); }; } m.customProgramCacheKey = () => 'slimo-model' + (o.transparent ? '-film' : '') + (real ? '-real' : '') + (scaly ? '-scales' : ''); return m;
  }
  const deep = T && (m => globalThis.SlimoHills ? SlimoHills.solid(m) : m)(new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, skinning: true }));

  // ------------------------------------------------------------ bones
  // Turns are in the order y, x, z, like everywhere. Every frame starts from the way it was sculpted.
  class Bones {
    constructor(M) { const n = M.bones.length; this.M = M; this.n = n; this.e = new Float64Array(n * 3); this.p = new Float64Array(n * 3); this.s = new Float64Array(n * 3); this.o = new Array(n).fill(null); this.w = new Float64Array(n * 12); const side = Math.max(4, T.MathUtils.ceilPowerOfTwo(Math.sqrt(n * 4))); this.boneMatrices = new Float32Array(side * side * 4); this.boneTexture = new T.DataTexture(this.boneMatrices, side, side, T.RGBAFormat, T.FloatType); this.boneTextureSize = side; this.bones = M.bones; this.frame = -1; this.clear(); }
    clear() { this.e.fill(0); this.p.fill(0); this.s.fill(1); this.o.fill(null); return this; }
    id(n) { const i = this.M.names[n]; if (i === undefined) throw Error('no bone ' + n); return i; }
    can(n) { return this.M.names[n] !== undefined; }
    rot(n, x = 0, y = 0, z = 0) { const i = this.id(n) * 3, e = this.e; e[i] += x; e[i + 1] += y; e[i + 2] += z; return this; }
    move(n, x = 0, y = 0, z = 0) { const i = this.id(n) * 3, p = this.p; p[i] += x; p[i + 1] += y; p[i + 2] += z; return this; }
    size(n, x, y = x, z = x) { const i = this.id(n) * 3, s = this.s; s[i] *= x; s[i + 1] *= y; s[i + 2] *= z; return this; }
    local(i) { const o = this.o[i]; if (o) return o; const j = i * 3, e = this.e; return turn(e[j], e[j + 1], e[j + 2]); }
    // Where a bone is now, as [turn (9 numbers), place]. Sizes are left out: only used for reaching.
    where(i) { const B = this.M.bones[i], p = this.p, r = this.local(i), up = B.parent; if (up < 0) return [r, [B.x + p[i * 3], B.y + p[i * 3 + 1], B.z + p[i * 3 + 2]]]; const [R, O] = this.where(up), Q = this.M.bones[up], v = mv(R, [B.x - Q.x + p[i * 3], B.y - Q.y + p[i * 3 + 1], B.z - Q.z + p[i * 3 + 2]]); return [mm(R, r), [O[0] + v[0], O[1] + v[1], O[2] + v[2]]]; }
    place(n) { return this.where(this.id(n))[1]; }
    // Two bones reach for a place, the joint between them points to the side of pole. For arms, and for legs that must stand somewhere.
    reach(a, b, c, to, pole) {
      const A = this.id(a), B = this.id(b), E = this.id(c), L = this.M.bones, [R, O] = L[A].parent < 0 ? [ONE, [0, 0, 0]] : this.where(L[A].parent), o = L[A].parent < 0 ? { x: 0, y: 0, z: 0 } : L[L[A].parent], v0 = mv(R, [L[A].x - o.x + this.p[A * 3], L[A].y - o.y + this.p[A * 3 + 1], L[A].z - o.z + this.p[A * 3 + 2]]), e0 = [L[B].x - L[A].x, L[B].y - L[A].y, L[B].z - L[A].z], f0 = [L[E].x - L[B].x, L[E].y - L[B].y, L[E].z - L[B].z], l1 = len(e0), l2 = len(f0);
      const d = vm(R, [to[0] - O[0] - v0[0], to[1] - O[1] - v0[1], to[2] - O[2] - v0[2]]), far = len(d) || 1e-6, D = clamp(far, Math.abs(l1 - l2) + .001, (l1 + l2) * .9995), u = d.map(q => q / far), P = vm(R, pole), k = P[0] * u[0] + P[1] * u[1] + P[2] * u[2], h = [P[0] - u[0] * k, P[1] - u[1] * k, P[2] - u[2] * k], hl = len(h) || 1, x = (l1 * l1 - l2 * l2 + D * D) / (2 * D), y = Math.sqrt(Math.max(0, l1 * l1 - x * x)), el = [0, 1, 2].map(i => u[i] * x + h[i] / hl * y), Ru = arc(e0, el), f = vm(Ru, [0, 1, 2].map(i => u[i] * D - el[i]));
      this.o[A] = Ru; this.o[B] = arc(f0, f); return this;
    }
    // A bone looks a certain way, whatever its parents do.
    face(n, x = 0, y = 0, z = 0) { const i = this.id(n), up = this.M.bones[i].parent; this.o[i] = up < 0 ? turn(x, y, z) : mm(tr(this.where(up)[0]), turn(x, y, z)); return this; }
    done() {
      const { n, w, p, s, boneMatrices: out } = this, L = this.M.bones; for (let i = 0; i < n; i++) { const B = L[i], r = this.local(i), j = i * 3, k = i * 12, up = B.parent, sx = s[j], sy = s[j + 1], sz = s[j + 2]; let a = r[0] * sx, b = r[1] * sy, c = r[2] * sz, d = r[3] * sx, e = r[4] * sy, f = r[5] * sz, g = r[6] * sx, h = r[7] * sy, q = r[8] * sz, x, y, z;
        if (up < 0) { x = B.x + p[j]; y = B.y + p[j + 1]; z = B.z + p[j + 2]; } else { const u = up * 12, Q = L[up], X = B.x - Q.x + p[j], Y = B.y - Q.y + p[j + 1], Z = B.z - Q.z + p[j + 2], m0 = w[u], m1 = w[u + 1], m2 = w[u + 2], m3 = w[u + 3], m4 = w[u + 4], m5 = w[u + 5], m6 = w[u + 6], m7 = w[u + 7], m8 = w[u + 8]; x = m0 * X + m1 * Y + m2 * Z + w[u + 9]; y = m3 * X + m4 * Y + m5 * Z + w[u + 10]; z = m6 * X + m7 * Y + m8 * Z + w[u + 11]; const A = a, B1 = b, C1 = c, D = d, E = e, F = f, G = g, H = h, I = q; a = m0 * A + m1 * D + m2 * G; b = m0 * B1 + m1 * E + m2 * H; c = m0 * C1 + m1 * F + m2 * I; d = m3 * A + m4 * D + m5 * G; e = m3 * B1 + m4 * E + m5 * H; f = m3 * C1 + m4 * F + m5 * I; g = m6 * A + m7 * D + m8 * G; h = m6 * B1 + m7 * E + m8 * H; q = m6 * C1 + m7 * F + m8 * I; }
        w[k] = a; w[k + 1] = b; w[k + 2] = c; w[k + 3] = d; w[k + 4] = e; w[k + 5] = f; w[k + 6] = g; w[k + 7] = h; w[k + 8] = q; w[k + 9] = x; w[k + 10] = y; w[k + 11] = z; const o = i * 16; out[o] = a; out[o + 1] = d; out[o + 2] = g; out[o + 3] = 0; out[o + 4] = b; out[o + 5] = e; out[o + 6] = h; out[o + 7] = 0; out[o + 8] = c; out[o + 9] = f; out[o + 10] = q; out[o + 11] = 0; out[o + 12] = x - (a * B.x + b * B.y + c * B.z); out[o + 13] = y - (d * B.x + e * B.y + f * B.z); out[o + 14] = z - (g * B.x + h * B.y + q * B.z); out[o + 15] = 1; }
      this.boneTexture.needsUpdate = true; return this;
    }
    // A sculpted point, carried along with its bone. After done(). For sparks at a blade, light in a lamp.
    point(n, x, y, z) { const i = this.id(n), B = this.M.bones[i], k = i * 12, w = this.w; x -= B.x; y -= B.y; z -= B.z; return [w[k] * x + w[k + 1] * y + w[k + 2] * z + w[k + 9], w[k + 3] * x + w[k + 4] * y + w[k + 5] * z + w[k + 10], w[k + 6] * x + w[k + 7] * y + w[k + 8] * z + w[k + 11]]; }
    update() {} pose() {} dispose() { this.boneTexture.dispose(); }
  }
  const ONE = [1, 0, 0, 0, 1, 0, 0, 0, 1], len = v => Math.hypot(v[0], v[1], v[2]), mv = (m, v) => [m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[3] * v[0] + m[4] * v[1] + m[5] * v[2], m[6] * v[0] + m[7] * v[1] + m[8] * v[2]], vm = (m, v) => [m[0] * v[0] + m[3] * v[1] + m[6] * v[2], m[1] * v[0] + m[4] * v[1] + m[7] * v[2], m[2] * v[0] + m[5] * v[1] + m[8] * v[2]], tr = m => [m[0], m[3], m[6], m[1], m[4], m[7], m[2], m[5], m[8]];
  const mm = (a, b) => [a[0] * b[0] + a[1] * b[3] + a[2] * b[6], a[0] * b[1] + a[1] * b[4] + a[2] * b[7], a[0] * b[2] + a[1] * b[5] + a[2] * b[8], a[3] * b[0] + a[4] * b[3] + a[5] * b[6], a[3] * b[1] + a[4] * b[4] + a[5] * b[7], a[3] * b[2] + a[4] * b[5] + a[5] * b[8], a[6] * b[0] + a[7] * b[3] + a[8] * b[6], a[6] * b[1] + a[7] * b[4] + a[8] * b[7], a[6] * b[2] + a[7] * b[5] + a[8] * b[8]];
  const turn = (x, y, z) => { const a = C(x), b = S(x), c = C(y), d = S(y), e = C(z), f = S(z), ce = c * e, cf = c * f, de = d * e, df = d * f; return [ce + df * b, de * b - cf, a * d, a * f, a * e, -b, cf * b - de, df + ce * b, a * c]; };
  function arc(a, b) { const la = len(a) || 1, lb = len(b) || 1, x = a[0] / la, y = a[1] / la, z = a[2] / la, X = b[0] / lb, Y = b[1] / lb, Z = b[2] / lb, c = x * X + y * Y + z * Z; if (c < -.9999) return [1, 0, 0, 0, -1, 0, 0, 0, -1]; const vx = y * Z - z * Y, vy = z * X - x * Z, vz = x * Y - y * X, k = 1 / (1 + c); return [vx * vx * k + c, vy * vx * k - vz, vz * vx * k + vy, vx * vy * k + vz, vy * vy * k + c, vz * vy * k - vx, vx * vz * k - vy, vy * vz * k + vx, vz * vz * k + c]; }

  // ------------------------------------------------------------ drawing
  const M4 = T && new T.Matrix4(), Q1 = T && new T.Quaternion(), P1 = T && new T.Vector3(), S1 = T && new T.Vector3(), UP = T && new T.Vector3(0, 1, 0), sight = T && new T.Frustum(), ball = T && new T.Sphere(); let looked = -1;
  function make(kind) { const M = store.get(kind), skin = surface(M.tags.real ? { real: 1 } : M.tags.scales ? { scales: 1 } : {}), mesh = new T.SkinnedMesh(M.geo, M.film ? [skin, surface({ transparent: true, opacity: M.tags.film ?? .4, envMapIntensity: 1.2 }, skin.u)] : skin); mesh.u = skin.u; mesh.skeleton = new Bones(M); mesh.bindMode = 'detached'; mesh.matrixAutoUpdate = false; mesh.frustumCulled = false; mesh.castShadow = mesh.receiveShadow = true; mesh.customDepthMaterial = deep; mesh.name = 'model ' + kind; return mesh; }
  function take(kind, house) { let p = pools.get(kind); if (!p) pools.set(kind, p = { list: [], used: 0 }); let q = p.list[p.used]; if (!q) p.list.push(q = make(kind)); p.used++; if (q.parent !== house) house.add(q); q.visible = true; return q; }
  // Before every picture of the world.
  function begin() { for (const p of pools.values()) { for (let i = 0; i < p.list.length; i++) if (p.list[i].visible) p.list[i].visible = false; p.used = 0; } looked = -1; }
  const seen = (camera, x, y, z, r) => { if (looked < 0) { camera.updateMatrixWorld(); sight.setFromProjectionMatrix(M4.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); looked = 1; } ball.center.set(x, y, z); ball.radius = r; return (T.Frustum.prototype.intersectsSphere.plain || T.Frustum.prototype.intersectsSphere).call(sight, ball); };
  // b: where and how (as B in slimo-land-view.js). a: what it is doing, see act() below. Gives the bones back, or null.
  function draw(kind, b, a, o = {}) {
    if (!has(kind)) return null; const M = store.get(kind); if (!M?.geo) { want(kind); return null; }
    const up = o.lift || 0, s = b.s, G = M.geo.boundingSphere; const star = o.near && globalThis.SlimoCinema?.on; /* in a film the lens may jump in this very picture */ if (!star && o.camera && !seen(o.camera, b.x, b.y + up + G.center.y * s, b.z, G.radius * s + 2.5)) return hidden; if (!star && o.camera && globalThis.SlimoHide?.near && globalThis.SlimoHide.ball(b.x, b.y + up + G.center.y * s + (globalThis.SlimoHills?.frame?.[2] || 0), b.z, G.radius * s + .5)) return hidden;
    const q = take(kind, o.house || scene); q.castShadow = o.shadow !== false; const K = q.skeleton.clear(), near = !o.camera || o.near || M.hi[1] * s * renderer.domElement.height * .5 * o.camera.projectionMatrix.elements[5] > (M.tags.real ? 430 : 180) * Math.hypot(b.x - o.camera.position.x, b.y + up - o.camera.position.y, b.z - o.camera.position.z), move = MOVES()[kind]; if (q.geometry !== (near ? M.geo : M.low)) q.geometry = near ? M.geo : M.low; move(K, a); K.done(); Q1.setFromAxisAngle(UP, b.yaw); if (b.lean) Q1.premultiply(b.lean); q.matrix.compose(P1.set(b.x, b.y + up, b.z), Q1, S1.set(s * b.wide, s * b.tall, s * b.wide)); q.matrixWorldNeedsUpdate = true; q.updateMatrixWorld(true);
    const u = q.u; u.uFlash.value = b.white ? .85 : 0; u.uGlow.value = a.heat ?? 1; u.uGone.value = a.gone || 0; if (a.tint) u.uTint.value.setHex(a.tint); else u.uTint.value.setRGB(1, 1, 1); if (o.skin) u.uSkin.value.copy(o.skin); return K;
  }
  const hidden = { point: () => null, away: true };

  // What a monster is doing, eased: w winds up (0 to 1), hit the time since it struck (0 to 1, then 9), hurt, tired, dizzy, come: walks on.
  function act(m, b, t, dt, o = {}) {
    const e = m.act ||= { w: 0, tired: 0, dizzy: 0, mad: 0, was: 0, at: -9, born: t }, near = r => 1 - Math.exp(-r * dt), f = b.flags || 0, w = b.wind ? 1 : 0;
    if (dt > 0) { e.w += (w - e.w) * near(w ? 9 : 22); e.tired += ((f & 8192 ? 1 : 0) - e.tired) * near(6); e.dizzy += ((f & 16384 ? 1 : 0) - e.dizzy) * near(6); e.mad += ((b.angry ? 1 : 0) - e.mad) * near(4); e.hurt = Math.max(0, (e.hurt || 0) - dt * 4.5); if (m.flash > (e.fl || 0) + .2) e.hurt = 1; e.fl = m.flash; if (e.was && !w) { e.at = t; e.n = (e.n || 0) + 1; } e.was = w; }
    const h = (t - e.at) / (o.time || .5); return { t: f & 2 ? m.id : t, id: m.id || 0, p: b.walk || 0, g: b.go || 0, rise: o.rise || 0, w: e.w, hit: h < 1 && h >= 0 ? h : 9, n: e.n || 0, hurt: e.hurt || 0, tired: e.tired, dizzy: e.dizzy, mad: e.mad, come: clamp((t - e.born) / 1.6, 0, 1), boss: m.rank === 'boss', flags: f, air: m.air || 0, empty: !!o.empty, awake: o.awake, heat: 1 + e.w * 1.2 + e.mad * .5 };
  }
  const calm = o => ({ t: 0, id: 0, p: 0, g: 0, rise: 0, w: 0, hit: 9, n: 0, hurt: 0, tired: 0, dizzy: 0, mad: 0, come: 1, boss: false, flags: 0, air: 0, empty: false, heat: 1, ...o });
  return { has, ready, want, begin, draw, act, calm, read, open, surface, Bones, store, pools, news, onload(f) { news.add(f); }, turn };
})();
