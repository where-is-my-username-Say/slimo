'use strict';
// How strongly skills are drawn (Settings, Picture, "My skills visible"). At 20% you look through your own fire and light and see the fight behind it.
// Only what heroes do: the modules that draw skills run through wrap(), and whatever they make in that time is marked. What bosses and monsters throw,
// and every warning on the ground, is made outside of it and stays as clear as ever. Loads before slimo-skillfx.js.
globalThis.SlimoSee = (() => {
  const u = { value: 1 }; let deep = 0;
  const value = () => { if (typeof mode === 'undefined' || mode !== 'public' || globalThis.SlimoBag?.open || document.body.classList.contains('shopping')) return 1; /* in the wardrobe and the shops everything is shown as it is */ const v = typeof settings !== 'undefined' ? settings.gskill : 1; return Number.isFinite(v) ? Math.max(.1, Math.min(1, v)) : 1; };
  const run = f => { deep++; try { return f(); } finally { deep--; } }, wrap = f => function (...a) { deep++; try { return f.apply(this, a); } finally { deep--; } };
  // A colour that is added to the picture is made darker, a cover thinner, and a solid body is drawn with holes, dot by dot.
  function patch(m) {
    if (!m || m.userData.see) return; m.userData.see = true; const old = m.onBeforeCompile, oldKey = m.customProgramCacheKey, pre = m.premultipliedAlpha || m.blending === THREE.CustomBlending && m.blendSrc === THREE.OneFactor, code = m.transparent ? pre ? 'gl_FragColor*=uSee;' : 'gl_FragColor.a*=uSee;' : 'if(uSee<.99&&fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))>uSee)discard;';
    m.onBeforeCompile = function (s, r) { old?.call(this, s, r); s.uniforms.uSee = u; const i = s.fragmentShader.lastIndexOf('}'); s.fragmentShader = 'uniform float uSee;\n' + s.fragmentShader.slice(0, i) + '\n' + code + '\n}'; }; m.customProgramCacheKey = function () { return (oldKey ? oldKey.call(this) : '') + 'see' + (m.transparent ? pre ? 1 : 2 : 3); }; m.needsUpdate = true;
  }
  const mark = o => { o?.traverse?.(q => { if (!q.material || q.userData.see) return; q.userData.see = true; for (const m of Array.isArray(q.material) ? q.material : [q.material]) patch(m); }); return o; };
  // Everything a skill hangs into the world is marked on the way in. Its dust and drops become fewer.
  if (typeof scene !== 'undefined') { const add = scene.add; scene.add = function (...o) { if (deep) o.forEach(mark); return add.apply(this, o); }; }
  if (typeof particles === 'function') { const old = particles; globalThis.particles = function (x, y, z, n, ...more) { if (deep && u.value < .99) { n = n * u.value; n = Math.floor(n) + (Math.random() < n % 1 ? 1 : 0); if (n < 1) return; } return old(x, y, z, n, ...more); }; }
  const frame = () => { u.value = value(); };
  return Object.freeze({ u, run, wrap, mark, patch, frame, get on() { return deep > 0; }, get k() { return u.value; }, get now() { return deep ? u.value : 1; } });
})();
