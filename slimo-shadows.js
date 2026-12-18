'use strict';
// Shadows in two layers. Everything that stands still is drawn into its own shadow picture once, and again only after
// you have walked a few steps. Each frame copies that picture and adds just the things that move. The result is the
// same shadow map as before for a small part of the work. Loads after slimo-trees.js and before slimo-graphics.js.
const SlimoShadows = (() => {
  const gl = renderer.getContext(), map = renderer.shadowMap, plain = map.render, can = renderer.capabilities.isWebGL2, LAYER = 6, stats = { still: 0, moving: 0 };
  const stillEye = { layers: new T.Layers() }; stillEye.layers.set(LAYER);
  let still = null, live = null, stills = null, roofs = '', stale = true; const at = new T.Vector3(1e9, 0, 0);
  // Things inside the meadow that cast a shadow and never move. They only cast while the still picture is drawn.
  function collect() { stills = []; const visit = (o, moves) => { moves = moves || !!o.userData.moves; if (o.isMesh && o.castShadow && !moves && !o.userData.low) { o.layers.enable(LAYER); o.castShadow = false; stills.push(o); } for (const c of o.children) visit(c, moves); }; visit(groveRoot, false); }
  function forget() { for (const t of [still, live]) t?.dispose(); if (sun.shadow.map && (sun.shadow.map === live || sun.shadow.map === still)) sun.shadow.map = null; still = live = null; stale = true; }
  const buffer = t => renderer.properties.get(t).__webglFramebuffer;
  // Goes where the shadow map would be wiped: puts the still picture there instead, colour and depth.
  function copy() { gl.bindFramebuffer(gl.READ_FRAMEBUFFER, buffer(still)); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, buffer(live)); gl.blitFramebuffer(0, 0, still.width, still.height, 0, 0, live.width, live.height, gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT, gl.NEAREST); gl.bindFramebuffer(gl.FRAMEBUFFER, buffer(live)); }
  if (can) map.render = function (lights, where, eye) {
    if (!map.enabled || !lights.length || !map.autoUpdate && !map.needsUpdate) return;
    if (!groveRoot.visible) { if (still) forget(); plain.call(map, lights, where, eye); return; }
    if (!stills) collect(); const size = sun.shadow.mapSize; if (still && still.width !== size.x) forget(); if (sun.shadow.map && sun.shadow.map !== live) { sun.shadow.map.dispose(); sun.shadow.map = null; }
    const open = meadowExpansion.roofs(); if (stale || !still || !at.equals(sun.position) || open !== roofs) {
      const lens = sun.shadow.camera, back = meadowExpansion.showNear(sun.target.position, 85); SlimoTrees.castFrom(sun.target.position.x, sun.target.position.z, Math.max(lens.right, lens.top) + 24);
      globalThis.SlimoHills?.shadowAt(sun.target.position.x, sun.target.position.z); sun.shadow.map = still; for (const o of stills) o.castShadow = true; plain.call(map, lights, where, stillEye); for (const o of stills) o.castShadow = false; still = sun.shadow.map; back(); at.copy(sun.position); roofs = open; stale = false; stats.still++; map.needsUpdate = true;
    }
    if (!live) { live = new T.WebGLRenderTarget(still.width, still.height, { minFilter: T.NearestFilter, magFilter: T.NearestFilter, format: T.RGBAFormat }); live.texture.name = 'sun.shadowMap'; }
    sun.shadow.map = live; const clear = renderer.clear; renderer.clear = copy; try { plain.call(map, lights, where, eye); } finally { renderer.clear = clear; } stats.moving++;
  };
  return { stats, refresh() { stale = true; }, supported: can };
})();
