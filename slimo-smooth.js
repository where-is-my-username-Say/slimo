'use strict';
// Less work for the same picture. Nothing here changes how anything looks.
// 1. Hidden things keep their old place in the world until somebody shows them again.
// 2. Every material is made ready while you arrive, a few each frame, so the first monster or spell does not stop the game.
// Loads after slimo-graphics.js and everything that builds the world.
globalThis.SlimoSmooth = (() => {
  if (typeof scene === 'undefined' || typeof renderer === 'undefined') return null;
  const own = T.Object3D.prototype.updateMatrixWorld;
  // The same as in three.js, but it does not go into anything that is not shown. Such a branch is marked, and catches up in the frame it is shown.
  function place(o, force) {
    if (o.updateMatrixWorld !== own && o !== scene) { o.updateMatrixWorld(force); return; }
    // What did not move keeps its matrix: ten numbers are compared instead of a matrix built and multiplied, for the thing and all its parts.
    if (o.matrixAutoUpdate) { const p = o.position, q = o.quaternion, k = o.scale, m = o._was; if (m === undefined) { o._was = [p.x, p.y, p.z, q._x, q._y, q._z, q._w, k.x, k.y, k.z]; o.updateMatrix(); } else if (m[0] !== p.x || m[2] !== p.z || m[1] !== p.y || m[4] !== q._y || m[6] !== q._w || m[3] !== q._x || m[5] !== q._z || m[7] !== k.x || m[8] !== k.y || m[9] !== k.z) { m[0] = p.x; m[1] = p.y; m[2] = p.z; m[3] = q._x; m[4] = q._y; m[5] = q._z; m[6] = q._w; m[7] = k.x; m[8] = k.y; m[9] = k.z; o.updateMatrix(); } } else o._was = undefined;
    if (o.matrixWorldNeedsUpdate || force) { if (o.parent === null) o.matrixWorld.copy(o.matrix); else o.matrixWorld.multiplyMatrices(o.parent.matrixWorld, o.matrix); o.matrixWorldNeedsUpdate = false; force = true; }
    const list = o.children; for (let i = 0, n = list.length; i < n; i++) { const c = list[i]; if (c.visible) place(c, force); else if (force) c.matrixWorldNeedsUpdate = true; }
  }
  scene.updateMatrixWorld = force => place(scene, force);
  if (!/^(localhost|127\.)/.test(globalThis.location?.hostname || '')) renderer.debug.checkShaderErrors = false; // Asking for errors makes the graphics chip wait. They are looked for while testing.

  // ------------------------------------------------------------ materials made ready ahead of time
  const S = { queue: [], known: new WeakSet(), at: 0, made: 0, time: () => performance.now() }; let tiny = null;
  // compile() looks at a whole scene. This one says it is the scene, with its light, fog and sky, but holds one thing at a time.
  const slice = Object.create(scene); let one = null; slice.traverse = run => { if (one) run(one); }; slice.traverseVisible = run => scene.traverseVisible(run);
  function collect() { const waits = new Set(S.queue); scene.traverse(o => { const list = Array.isArray(o.material) ? o.material : o.material ? [o.material] : null; if (!list || !o.geometry) return; for (const m of list) if (!S.known.has(m) && !waits.has(o)) { S.queue.push(o); break; } }); }
  function ready(ms) {
    if (!S.queue.length) return; const was = renderer.getRenderTarget(); if (!tiny) { tiny = new T.WebGLRenderTarget(4, 4); tiny.texture.encoding = T.sRGBEncoding; } renderer.setRenderTarget(tiny); const from = S.time();
    try { do { one = S.queue.pop(); for (const m of Array.isArray(one.material) ? one.material : [one.material]) if (m) S.known.add(m); try { renderer.compile(slice, camera); S.made++; } catch { S.failed = (S.failed || 0) + 1; } } while (S.queue.length && S.time() - from < ms); } finally { one = null; renderer.setRenderTarget(was); }
  }
  return { S, collect, ready, frame() {
    if (mode !== 'public' || !publicRoom.id || !inMeadow() || !settings.quality) { S.at = 0; return; } const now = performance.now(); if (!S.at || now - S.at > (S.calm ? 12000 : 4000)) { S.at = now; collect(); } ready(document.body.classList.contains('in-film') ? 6 : 1);
  } };
})();
