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
  // Things that come and go, such as the parts of an island. They join the still picture while they are there.
  function add(list) { if (!can) return; if (!stills) collect(); for (const o of list) if (!stills.includes(o)) { o.layers.enable(LAYER); o.castShadow = false; o.userData.comes = true; stills.push(o); } stale = true; }
  function remove(list) { if (stills) stills = stills.filter(o => !list.includes(o)); stale = true; }
  function forget() { for (const t of [still, live, next]) t?.dispose(); if (sun.shadow.map && (sun.shadow.map === live || sun.shadow.map === still)) sun.shadow.map = null; still = live = next = job = null; stale = true; }
  // After a few steps the still picture has to be drawn again from a new place. Doing that in one frame is a small jolt, so it is drawn
  // in parts on a second sheet while the first one is still used, and then the two change places.
  const PARTS = 6, passed = new T.Vector3(1e9, 0, 0); let next = null, job = null;
  function paint(sheet, list, wipe) {
    const lens = sun.shadow.camera, aim = sun.target.position, back = meadowExpansion.showNear(aim, 85), clear = renderer.clear, live0 = sun.shadow.map; if (wipe) SlimoTrees.castFrom(aim.x, aim.z, Math.max(lens.right, lens.top) + 24); globalThis.SlimoHills?.shadowAt(aim.x, aim.z);
    sun.shadow.map = sheet === 'still' ? still : next; if (!wipe) renderer.clear = () => {}; for (const o of stills) o.castShadow = false; const guests = list.filter(o => o.userData.comes), seen = guests.map(o => [o.visible, o.geometry.drawRange.count]); for (const o of guests) { const b = o.userData.ball; o.visible = Math.hypot(b.center.x - aim.x, b.center.z - aim.z) - b.radius < 85; if (o.visible) o.geometry.userData.fine?.(.13); } for (const o of list) o.castShadow = true;
    try { plain.call(map, [sun], scene, stillEye); } finally { renderer.clear = clear; for (const o of list) o.castShadow = false; guests.forEach((o, i) => { o.visible = seen[i][0]; o.geometry.setDrawRange(0, seen[i][1]); }); } if (sheet === 'still') still = sun.shadow.map; else { next = sun.shadow.map; sun.shadow.map = live0; } back(); map.needsUpdate = true;
  }
  // Asked before the sun moves along with you: may it stand there already? Far jumps are answered at once.
  // The way to the light that the shadows are drawn with now. When the sun has moved on, the new one takes over with the next finished sheet.
  let way = null, wanted = null; const lent = new T.Vector3(); function from(offset) { wanted = offset; if (!way || !can || !still || !live || stale) way = offset.clone(); return lent.copy(way); }
  function step(focus, from) {
    // Both sheets change places here, before the sun moves, so the picture and the sun always belong together.
    if (job?.done) { way = job.way; [still, next] = [next, still]; at.copy(job.position); passed.copy(job.aim); job = null; stats.still++; globalThis.SlimoHills?.shadowAt(passed.x, passed.z); return passed; }
    // From high above nobody sees them, and at that speed they would never be ready: they wait until you come down.
    if ((globalThis.SlimoJetUI?.U?.mine?.y || 0) > 110 && still && live && !stale) { job = null; return passed; }
    if (!can || !groveRoot.visible || !still || !live || stale || !map.enabled || passed.equals(focus) && (!wanted || way.equals(wanted)) || meadowExpansion.roofs() !== roofs) { passed.copy(focus); return focus; }
    if (Math.hypot(passed.x - focus.x, passed.z - focus.z) > 14) { job = null; passed.copy(focus); return focus; }
    if (!job) job = { part: 0, aim: focus.clone(), way: (wanted || from).clone(), position: focus.clone().add(wanted || from) }; return passed;
  }
  const buffer = t => renderer.properties.get(t).__webglFramebuffer;
  // Goes where the shadow map would be wiped: puts the still picture there instead, colour and depth.
  function copy() { gl.bindFramebuffer(gl.READ_FRAMEBUFFER, buffer(still)); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, buffer(live)); gl.blitFramebuffer(0, 0, still.width, still.height, 0, 0, live.width, live.height, gl.DEPTH_BUFFER_BIT, gl.NEAREST); gl.bindFramebuffer(gl.FRAMEBUFFER, buffer(live)); }
  if (can) map.render = function (lights, where, eye) {
    if (!map.enabled || !lights.length || !map.autoUpdate && !map.needsUpdate) return;
    if (!groveRoot.visible) { if (still) forget(); plain.call(map, lights, where, eye); return; }
    if (!stills) collect(); const size = sun.shadow.mapSize; if (still && still.width !== size.x) forget(); if (sun.shadow.map && sun.shadow.map !== live) { sun.shadow.map.dispose(); sun.shadow.map = null; }
    const open = meadowExpansion.roofs(); if (stale || !still || !at.equals(sun.position) || open !== roofs) { job = null; paint('still', stills, true); at.copy(sun.position); roofs = open; stale = false; stats.still++; map.needsUpdate = true; }
    else if (job && !job.done) {
      const position = sun.position.clone(), aim = sun.target.position.clone(), level = globalThis.SlimoHills?.frame[3]; sun.position.copy(job.position); sun.target.position.copy(job.aim); sun.target.updateMatrixWorld(); sun.updateMatrixWorld();
      paint('next', stills.filter((o, i) => i % PARTS === job.part), job.part === 0); job.done = ++job.part >= PARTS;
      sun.position.copy(position); sun.target.position.copy(aim); sun.target.updateMatrixWorld(); sun.updateMatrixWorld(); if (globalThis.SlimoHills) globalThis.SlimoHills.frame[3] = level;
    }
    if (!live) { live = new T.WebGLRenderTarget(still.width, still.height, { minFilter: T.NearestFilter, magFilter: T.NearestFilter, format: T.RGBAFormat }); live.texture.name = 'sun.shadowMap'; }
    sun.shadow.map = live; const clear = renderer.clear; renderer.clear = copy; try { plain.call(map, lights, where, eye); } finally { renderer.clear = clear; } stats.moving++;
  };
  return { stats, from, step, add, remove, refresh() { stale = true; }, supported: can };
})();
