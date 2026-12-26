'use strict';
// The waves a ship makes. Not a picture that is dragged behind it: wherever a hull has pushed the water, that spot sends out rings, and in
// deep water long waves run faster than short ones (a wave of number k turns with the square root of g k). All rings of the way together
// give what is seen behind every real ship: two arms at 19.47 degrees, waves that run outwards in them, and round ones across between them,
// longer and higher the faster it goes. The rings stay where they were made, so they go on running when the ship turns or stops.
// The result is one map of the sea round you: how high, and which way the water leans. slimo-ocean.js lifts its sheet by it.
globalThis.SlimoWake = (() => {
  const G = 36, KELVIN = Math.asin(1 / 3); // G: metres here are half as long as real ones, so waves look as large as the ships need.
  // What one spot does to the water at distance r after t seconds. Tests use it to look for the two arms.
  function ring(r, t, U, size) { const q = Math.sqrt(r * r + size * size * .25), k = G * t * t / (4 * q * q), k0 = G / (U * U); if (k * size > 4.2 || k < k0 * .3) return 0; return t * t / (q * q * q) * Math.exp(-k * k * size * size * .5) / (1 + (k0 * .62 / k) ** 6) * Math.cos(G * t * t / (4 * q) + .785); }
  const force = (B, size) => (.15 * B + .16) / (.0105 * Math.pow(6 / size, .65)); // So that the arms of a ship of this width have the right height at full speed.
  function start({ T, coarse }) {
    const stage = new T.Scene(), lens = new T.Camera(), at = { value: new T.Vector4(0, 0, 200, 0) }, map = { value: null }, all = new Set(), N = coarse ? 60 : 100; let target = null, able = null; stage.autoUpdate = false;
    const corner = new Float32Array([-1, 0, -1, 1, 0, -1, -1, 0, 1, 1, 0, 1]), look = new T.ShaderMaterial({ depthTest: false, depthWrite: false, transparent: true, side: T.DoubleSide, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneFactor, blendSrcAlpha: T.OneFactor, blendDstAlpha: T.OneFactor,
      uniforms: { uAt: at, uShip: { value: new T.Vector4() }, uLife: { value: 14 }, uBack: { value: new T.Vector2() } },
      // aSpot: x, z, seconds old, speed. aWay: which way it went. uBack: how far behind the bow, and whether it lifts or pulls (the stern leaves a hole).
      vertexShader: `attribute vec4 aSpot;attribute vec2 aWay;uniform vec4 uAt,uShip;uniform vec2 uBack;uniform float uLife;varying vec2 vR;varying float vT,vU;void main(){float t=aSpot.z,U=max(1.5,aSpot.w),reach=min(260.,t*sqrt(${(G / 4).toFixed(2)}/(${G.toFixed(1)}/(U*U)*.42))+uShip.x);vT=t;vU=U;vR=position.xz*reach;vec2 p=aSpot.xy-aWay*uBack.x+vR;gl_Position=t>uLife||aSpot.w<1.5?vec4(3.,3.,3.,1.):vec4((p-uAt.xy)/uAt.z*2.,0.,1.);}`,
      fragmentShader: `precision highp float;varying vec2 vR;varying float vT,vU;uniform vec4 uShip;uniform vec2 uBack;uniform float uLife;void main(){float r2=dot(vR,vR),q2=r2+uShip.x*uShip.x*.25,q=sqrt(q2),k=${G.toFixed(1)}*vT*vT/(4.*q2),k0=${G.toFixed(1)}/(vU*vU);if(k*uShip.x>4.2||k<k0*.3)discard;float low=k0*.62/k;low*=low;
        float a=vT*vT/(q2*q)*exp(-k*k*uShip.x*uShip.x*.5)/(1.+low*low*low)*exp(-vT*.075)*(1.-pow(vT/uLife,3.))*uShip.y*uBack.y,f=${G.toFixed(1)}*vT*vT/(4.*q)+.785;gl_FragColor=vec4(a*cos(f),vR*(a*sin(f)*(f-.785)/q2),0.);}` });
    // One hull. L, B: half its length and half its width.
    function make(L, B) {
      const size = Math.max(.7, B * .33), gap = size * .95, spot = new T.InstancedBufferAttribute(new Float32Array(N * 4).fill(0), 4).setUsage(T.DynamicDrawUsage), way = new T.InstancedBufferAttribute(new Float32Array(N * 2), 2).setUsage(T.DynamicDrawUsage), geo = new T.InstancedBufferGeometry(), born = new Float32Array(N).fill(-99); geo.setAttribute('position', new T.BufferAttribute(corner, 3)); geo.setIndex([0, 2, 1, 1, 2, 3]); geo.setAttribute('aSpot', spot); geo.setAttribute('aWay', way); geo.instanceCount = N;
      const life = Math.min(16, N * gap / 15), meshes = [[0, 1], [L * 1.86, -.72]].map(([back, sign]) => { const mat = look.clone(); mat.uniforms = { uAt: at, uShip: { value: new T.Vector4(size, force(B, size) * gap, 0, 0) }, uLife: { value: life }, uBack: { value: new T.Vector2(back, sign) } }; const m = new T.Mesh(geo, mat); m.frustumCulled = false; m.visible = false; stage.add(m); return m; });
      let n = 0, clock = 0, last = null, speed = 0; const it = { L, B, x: 0, z: 0, on: false, life, get speed() { return speed; },
        // x, z: the bow. s, c: where it points. wet: false while it lies on the beach.
        go(x, z, s, c, dt, wet = true) {
          clock += dt; it.x = x; it.z = z; if (last && Math.hypot(x - last.x, z - last.z) > L * 3 + 12) { last = null; born.fill(-99); speed = 0; } if (!last) last = { x, z, px: x, pz: z };
          const v = Math.max(0, ((x - last.px) * s + (z - last.pz) * c) / Math.max(dt, .004)); speed += (Math.min(40, v) - speed) * (1 - Math.exp(-dt * 5)); last.px = x; last.pz = z; let d = Math.hypot(x - last.x, z - last.z), guard = 0;
          while (wet && d >= gap && guard++ < 12) { const u = gap / d; last.x += (x - last.x) * u; last.z += (z - last.z) * u; d -= gap; spot.array[n * 4] = last.x; spot.array[n * 4 + 1] = last.z; spot.array[n * 4 + 3] = speed; way.array[n * 2] = s; way.array[n * 2 + 1] = c; born[n] = clock - d / Math.max(speed, 1); n = (n + 1) % N; way.needsUpdate = true; }
          it.age();
        },
        power(k) { meshes.forEach(m => { m.material.uniforms.uShip.value.y = force(B, size) * gap * k; }); }, // Less than its own weight: something that only presses on the water from the air.
        rest(dt) { clock += dt; speed = 0; last = null; it.age(); },
        age() { let some = false; for (let i = 0; i < N; i++) { const t = clock - born[i]; spot.array[i * 4 + 2] = t; if (t < life && spot.array[i * 4 + 3] >= 1.5) some = true; } spot.needsUpdate = true; it.on = some; for (const m of meshes) m.visible = some; },
        drop() { for (const m of meshes) { stage.remove(m); m.material.dispose(); } geo.dispose(); all.delete(it); } }; all.add(it); return it;
    }
    // Draws the map round x, z. Without half floats there is no map, and the sea is as it was.
    function paint(r, x, z, wide) {
      if (able === null) able = r.capabilities.isWebGL2 && (!!r.extensions.get('EXT_color_buffer_float') || !!r.extensions.get('EXT_color_buffer_half_float')); let near = false; for (const q of all) if (q.on && Math.hypot(q.x - x, q.z - z) < wide) near = true; at.value.z = wide; at.value.w = able && near && settings.quality > 0 ? 1 : 0; if (!at.value.w) return;
      if (!target) { const n = coarse ? 256 : 512; target = new T.WebGLRenderTarget(n, n, { type: T.HalfFloatType, depthBuffer: false, stencilBuffer: false, minFilter: T.LinearFilter, magFilter: T.LinearFilter }); target.texture.generateMipmaps = false; map.value = target.texture; }
      const px = wide / target.width; at.value.x = Math.round(x / px) * px; at.value.y = Math.round(z / px) * px; const was = r.getRenderTarget(), auto = r.autoClear, sh = r.shadowMap.autoUpdate, color = r.getClearColor(new T.Color()), alpha = r.getClearAlpha(); r.shadowMap.autoUpdate = false; r.setClearColor(0, 0); r.autoClear = true; r.setRenderTarget(target); r.render(stage, lens); r.setRenderTarget(was); r.setClearColor(color, alpha); r.autoClear = auto; r.shadowMap.autoUpdate = sh;
    }
    return { make, paint, at, map, all, get target() { return target; } };
  }
  return { start, ring, force, G, KELVIN };
})();
