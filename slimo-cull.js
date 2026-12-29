'use strict';
// What is not in the picture is not drawn. Three.js asks for every mesh whether its ball touches the picture. Here the question is asked
// more exactly for the main camera: the box of the mesh, lifted with the hills as the shaders lift it, against the picture (outside), and
// against the skyline of slimo-hide.js (behind houses, hills and mountains). The picture stays the same to the last point: perf.test.mjs
// and the notes in README.md. Shadows, mirrors and portraits are drawn as before. Loads after slimo-shadows.js.
const SlimoCull = (() => {
  const H = globalThis.SlimoHills, HIDE = globalThis.SlimoHide, P = T.Frustum.prototype, plain = P.intersectsObject, memo = new WeakMap(), box = new T.Box3(), one = new T.Box3(), all = new T.Box3(), M = new T.Matrix4(), stats = { asked: 0, outside: 0, behind: 0 }, ROOM = .8;
  let on = true, main = false, still = false; const lights = () => sun.shadow?.getFrustum?.();
  // How high and how low the land is under a piece of the map.
  const land = [0, 0]; function under(x0, z0, x1, z1) { const { NX, NZ, CELL } = H, X = H.WIDE / 2, Z = H.DEEP / 2, c = (v, n) => Math.max(0, Math.min(n - 1, v)), i0 = c(Math.floor((x0 + X) / CELL), NX), i1 = c(Math.ceil((x1 + X) / CELL), NX), j0 = c(Math.floor((z0 + Z) / CELL), NZ), j1 = c(Math.ceil((z1 + Z) / CELL), NZ); let lo = 1e9, hi = -1e9; for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const h = H.H[j * NX + i]; if (h < lo) lo = h; if (h > hi) hi = h; } land[0] = lo; land[1] = hi; }
  // Where all copies of a batch are together.
  function around(o) { const g = o.geometry; if (!g.boundingBox) g.computeBoundingBox(); if (!o.isInstancedMesh) return all.copy(g.boundingBox); all.makeEmpty(); for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, M); all.union(one.copy(g.boundingBox).applyMatrix4(M)); } return all; }
  const same = (a, b, up) => { for (let i = 0; i < 16; i++) if (i === 13 ? Math.abs(a[i] - b[i] - up) > 1e-3 : a[i] !== b[i]) return false; return true; };
  // The box of a mesh in the world, measured from sea level as the land is. Kept until the mesh changes; what moves all the time is left to three.js.
  function entry(o) {
    const g = o.geometry, p = g.attributes.position, gone = !!globalThis.SlimoRuins?.on, n = o.isInstancedMesh ? o.instanceMatrix.version * 4096 + o.count : 0; let e = memo.get(o); if (e?.free) return null; const m = o.matrixWorld.elements;
    if (e && e.g === g && e.v === p?.version && e.n === n && e.gone === gone && same(e.m, m, e.flat ? H.frame[2] : 0)) return e.ok ? e : null;
    if (!e) memo.set(o, e = { m: new Float64Array(16), times: 0, free: false }); else if ((e.v !== p?.version || e.n !== n || !same(e.m, m, e.flat ? H.frame[2] : 0)) && ++e.times > 12) { e.free = true; return null; }
    e.g = g; e.v = p?.version; e.n = n; e.gone = gone; e.m.set(m); e.ok = e.flat = false; const mat = Array.isArray(o.material) ? o.material[0] : o.material; if (!p || !p.array || o.isSkinnedMesh || g.morphAttributes.position || g.attributes.offset || g.isInstancedBufferGeometry || !mat) return null;
    const trusted = o.userData.still, b = o.userData.box ? all.copy(o.userData.box) : around(o); if (b.isEmpty() || !isFinite(b.min.x)) return null; if (!trusted && !g.userData.exact) { if (o.isInstancedMesh) return null; const s = g.boundingSphere || (g.computeBoundingSphere(), g.boundingSphere), r = b.min.distanceTo(b.max) / 2; if (s.radius > r * 1.02 + .05) return null; /* somebody gave it more room on purpose */ }
    b.applyMatrix4(o.matrixWorld); b.expandByScalar(ROOM); e.x0 = b.min.x; e.z0 = b.min.z; e.x1 = b.max.x; e.z1 = b.max.z; e.flat = mat.defines?.HILL_NONE !== undefined || !!mat.userData.level; if (e.flat) { const up = H.frame[2]; e.m[13] += up; b.min.y += up; b.max.y += up; } /* these are set to your height every frame: counted from the sea they stand still */ e.both = !!mat.isShaderMaterial && !e.flat; e.b0 = b.min.y; e.b1 = b.max.y; e.wide = Math.max(e.x1 - e.x0, e.z1 - e.z0);
    if (!e.flat) { if (e.wide > 420 || e.x0 < -8990) return null; /* in the Farlands the shaders lift such a thing with you, not with this map */ under(e.x0, e.z0, e.x1, e.z1); e.y0 = b.min.y + land[0] - .5; e.y1 = b.max.y + land[1] + .5; }
    e.deep = mat.depthTest !== false && e.wide < 420; e.ok = true; return e;
  }
  P.intersectsObject = function (o) {
    if (!main || !on || stats.spare?.has(o)) return o.userData.still ? true : plain.call(this, o); if (this === still) return o.userData.still ? true : plain.call(this, o);
    const e = o.isMesh ? entry(o) : null; if (!e) return o.userData.still ? true : plain.call(this, o); stats.asked++;
    const up = H.frame[2]; let y0 = e.flat ? e.b0 : e.y0, y1 = e.flat ? e.b1 : e.y1; if (e.both) { y0 = Math.min(y0, e.b0 + up); y1 = Math.max(y1, e.b1 + up); }
    box.min.set(e.x0, y0 - up, e.z0); box.max.set(e.x1, y1 - up, e.z1); if (!this.intersectsBox(box)) { stats.outside++; if (stats.list) stats.list.push([o, 'outside']); return false; }
    if (e.deep && HIDE.near && HIDE.box(e.x0, y0, e.z0, e.x1, y1, e.z1)) { stats.behind++; if (stats.list) stats.list.push([o, 'behind']); return false; } return true;
  };
  const render = renderer.render; renderer.render = function (where, eye) {
    const was = main; main = on && where === scene && eye === camera && !!H?.frame[0]; if (main) { still = lights(); eye.updateMatrixWorld(); const m = eye.matrixWorld.elements, y = m[13] + H.frame[2], q = HIDE.eye; if (q.x !== m[12] || q.y !== y || q.z !== m[14]) HIDE.frame(m[12], y, m[14]); stats.asked = stats.outside = stats.behind = 0; }
    try { return render.apply(this, arguments); } finally { main = was; }
  };
  // A batch of things that stand still, cut into fields of the map, so that only the fields in the picture are drawn.
  function fields(mesh, size = 48) {
    const cells = new Map(), c = new T.Color(); for (let i = 0; i < mesh.count; i++) { mesh.getMatrixAt(i, M); const k = Math.floor(M.elements[12] / size) + ',' + Math.floor(M.elements[14] / size); (cells.get(k) || cells.set(k, []).get(k)).push(i); }
    const out = []; for (const list of cells.values()) { const m = new T.InstancedMesh(mesh.geometry, mesh.material, list.length); list.forEach((i, n) => { mesh.getMatrixAt(i, M); m.setMatrixAt(n, M); if (mesh.instanceColor) { mesh.getColorAt(i, c); m.setColorAt(n, c); } }); for (const k of ['castShadow', 'receiveShadow', 'customDepthMaterial', 'renderOrder', 'name', 'visible']) m[k] = mesh[k]; m.position.copy(mesh.position); trust(m); mesh.parent?.add(m); out.push(m); } mesh.parent?.remove(mesh); return out;
  }
  // One big mesh, cut the same way: every field has its own list of triangles, the corners belong to all. room: how far the shader may move them.
  function pieces(mesh, size = 80, room = 0) {
    const g = mesh.geometry, p = g.attributes.position, ix = g.index, n = ix ? ix.count : p.count, cells = new Map(), at = i => ix ? ix.getX(i) : i; for (let i = 0; i < n; i += 3) { const a = at(i), b = at(i + 1), c = at(i + 2), k = Math.floor((p.getX(a) + p.getX(b) + p.getX(c)) / 3 / size) + ',' + Math.floor((p.getZ(a) + p.getZ(b) + p.getZ(c)) / 3 / size); (cells.get(k) || cells.set(k, []).get(k)).push(a, b, c); }
    const out = [], v = new T.Vector3(); for (const list of cells.values()) { const q = new T.BufferGeometry(); for (const k in g.attributes) q.setAttribute(k, g.attributes[k]); q.setIndex(new T.BufferAttribute(p.count > 65535 ? Uint32Array.from(list) : Uint16Array.from(list), 1)); q.boundingBox = new T.Box3(); for (const i of list) q.boundingBox.expandByPoint(v.fromBufferAttribute(p, i)); q.boundingBox.expandByScalar(room); q.boundingSphere = q.boundingBox.getBoundingSphere(new T.Sphere()); const m = new T.Mesh(q, mesh.material); for (const k of ['castShadow', 'receiveShadow', 'customDepthMaterial', 'renderOrder', 'name', 'visible']) m[k] = mesh[k]; m.position.copy(mesh.position); trust(m); mesh.parent?.add(m); out.push(m); } mesh.parent?.remove(mesh); return out;
  }
  // This mesh stands still and its corners are where its geometry says: its box may be asked.
  function trust(m) { m.userData.still = true; m.frustumCulled = true; return m; }
  // For looking into it: what is known about a mesh.
  const why = o => { const e = memo.get(o); return !e ? 'never asked' : e.free ? 'moves' : !e.ok ? 'not sure' : 'box ' + [e.x0, e.flat ? e.b0 : e.y0, e.z0, e.x1, e.flat ? e.b1 : e.y1, e.z1].map(Math.round); };
  for (const m of strewn) fields(m, 170); // Small stones: few, large fields, or every second stone would be a call of its own.
  // Wide batches of the old land, such as the paving or the gardens of a whole quarter: cut before the first picture, so that a street does not draw the next one.
  { const list = []; const visit = (o, moves) => { moves ||= !!o.userData.moves; const g = o.geometry; if (o.isMesh && !moves && !o.isInstancedMesh && !o.isSkinnedMesh && o.frustumCulled && !Array.isArray(o.material) && !o.material.isShaderMaterial && !o.material.transparent && g.attributes.position?.count > 12000 && !g.groups.length && !o.children.length && !Object.keys(o.userData).length) { g.computeBoundingBox(); const b = g.boundingBox; if (Math.max(b.max.x - b.min.x, b.max.z - b.min.z) > 45 && o.scale.x === 1 && !o.rotation.y) list.push(o); } for (const c of o.children) visit(c, moves); }; const root = groveRoot.children.find(o => o.name === 'Meadow expansion') || scene.getObjectByName('Meadow expansion'); if (root) visit(root, false); for (const m of list) { const { layers, matrixAutoUpdate } = m; for (const q of pieces(m, 34)) { q.layers.mask = layers.mask; q.matrixAutoUpdate = matrixAutoUpdate; q.updateMatrix(); } } stats.cut = list.length; }
  return { fields, pieces, trust, why, stats, get on() { return on; }, set on(v) { on = v; } };
})();
