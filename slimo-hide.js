'use strict';
// What stands behind a house is not drawn. The houses of both cities are boxes without holes; a thing is hidden when all
// eight corners of its own box lie behind the same house. That is exact for one house, and nothing visible ever goes missing.
// Rules only, no drawing. Loads after slimo-world.js and slimo-giant.js; hide.test.mjs tests it.
globalThis.SlimoHide = (() => {
  const W = globalThis.SlimoWorld, S = Math.sin, C = Math.cos, SLIM = .35; let all = null, list = [], eye = { x: 0, y: 0, z: 0 }, count = 0;
  function boxes() {
    if (all) return all; const box = (x, z, w, d, yaw, top) => ({ x, z, w: w / 2 - SLIM, d: d / 2 - SLIM, c: C(yaw || 0), s: S(yaw || 0), low: -4, top: top - .3, r: Math.hypot(w, d) / 2 });
    // The front of a shop stands open, so there the house is only as deep as its closed part.
    const home = h => { const s = h.shop; if (!s) return box(h.x, h.z, h.w, h.d, h.yaw, h.top); const cut = 1.8, p = s.side ? h.world(-s.side * cut / 2, 0) : h.world(0, -cut / 2); return box(p.x, p.z, h.w - (s.side ? cut : 0), h.d - (s.side ? 0 : cut), h.yaw, h.top); };
    all = [...(W.houses || []).map(home), ...(W.houses || []).filter(h => h.wing).map(h => box(h.wing.x, h.wing.z, h.wing.w, h.wing.d, 0, h.wing.top))]; const G = globalThis.SlimoGiant; if (G?.boxes) for (const b of G.boxes) { const y = G.TOP || 0; if (b.w > 4 && b.d > 4 && b.high > 5) all.push({ ...box(b.x, b.z, b.w, b.d, b.yaw, y + b.high), low: y - 6 }); }
    return all;
  }
  // Once per picture, when the eye has its place: which houses are close and tall enough to hide anything.
  function frame(x, y, z) {
    eye = { x, y, z }; count = 0; list = []; for (const b of boxes()) { const dx = x - b.x, dz = z - b.z, d = Math.hypot(dx, dz); if (d > 75 || y > b.top + 14) continue; const ex = dx * b.c - dz * b.s, ez = dx * b.s + dz * b.c; if (Math.abs(ex) < b.w + .2 && Math.abs(ez) < b.d + .2 && y < b.top + .2) continue; list.push({ b, ex, ez, d: d - b.r }); }
    list.sort((p, q) => p.d - q.d); if (list.length > 16) list.length = 16; return list.length;
  }
  // Does the line from the eye to this point go through the house?
  function behind(q, x, y, z) {
    const { b, ex, ez } = q, dx = x - b.x, dz = z - b.z, vx = dx * b.c - dz * b.s - ex, vz = dx * b.s + dz * b.c - ez, vy = y - eye.y; let a = 0, e = 1;
    if (Math.abs(vx) < 1e-6) { if (Math.abs(ex) > b.w) return false; } else { const m = (-b.w - ex) / vx, n = (b.w - ex) / vx; a = Math.max(a, Math.min(m, n)); e = Math.min(e, Math.max(m, n)); }
    if (Math.abs(vz) < 1e-6) { if (Math.abs(ez) > b.d) return false; } else { const m = (-b.d - ez) / vz, n = (b.d - ez) / vz; a = Math.max(a, Math.min(m, n)); e = Math.min(e, Math.max(m, n)); }
    if (Math.abs(vy) < 1e-6) { if (eye.y < b.low || eye.y > b.top) return false; } else { const m = (b.low - eye.y) / vy, n = (b.top - eye.y) / vy; a = Math.max(a, Math.min(m, n)); e = Math.min(e, Math.max(m, n)); }
    return a <= e;
  }
  // Is everything between these two corners behind one house? The far top corner says no most of the time, so it goes first.
  function box(x0, y0, z0, x1, y1, z1) {
    for (const q of list) { if (!behind(q, x1, y1, z1) || !behind(q, x0, y1, z0) || !behind(q, x1, y1, z0) || !behind(q, x0, y1, z1) || !behind(q, x0, y0, z0) || !behind(q, x1, y0, z1) || !behind(q, x1, y0, z0) || !behind(q, x0, y0, z1)) continue; count++; return true; }
    return false;
  }
  const ball = (x, y, z, r) => list.length > 0 && box(x - r, y - r, z - r, x + r, y + r, z + r);
  return Object.freeze({ frame, box, ball, get near() { return list.length; }, get count() { return count; } });
})();
