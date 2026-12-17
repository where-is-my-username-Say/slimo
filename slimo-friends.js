'use strict';
// Friends near you are drawn with the same slime as your own: gel body, face, arms, skin, clothes, sword and jiggle.
// Those further away, or the ones too many, keep the light model of slimo-game.js, which also goes on carrying their
// place and name. Loads after slimo-bag.js.
globalThis.SlimoFriends = (() => {
  const LOOK = SlimoWardrobe, ARMS = SlimoArmory, spare = [], using = new Set(), NEAR = 26, most = () => (coarse ? [1, 3, 5] : [2, 5, 7])[settings.quality] ?? 3;
  function make() { const f = makeFighter(5); f.ragSize = 1; SlimoGraphics.join?.(f); return f; }
  function hide(f) { f.root.visible = f.shadow.visible = f.dizzy.visible = false; }
  function drop(m) { const f = m.full; if (!f) return; m.full = null; using.delete(m); globalThis.SlimoKnockout?.tidy(f); f.rag = null; LOOK.undress(f); ARMS.drop(f); LOOK.trail(f, { trail: 'none', active: false, air: 0 }, 0); f.jiggle = null; hide(f); spare.push(f); }
  const reach = new T.Vector3(), out = new T.Vector3();
  const handOf = f => (side, x, y, z, size) => { const arm = f.arms.find(a => a.side === side), s = arm.shoulder; s.position.set(side * .76, .56, .06); reach.set(x, y, z).sub(s.position); const len = Math.max(.2, reach.length()); s.quaternion.setFromUnitVectors(out.set(side, 0, 0), reach.divideScalar(len)); s.scale.set(len / .56, .85, .85); arm.palm.position.set(side * .56, 0, 0); arm.palm.rotation.set(0, 0, 0); arm.palm.scale.set(size * .56 / len, size / .85, size / .85); };
  // True when the full slime is drawn and the light one should not be.
  function show(m, meta, p, dt, time) {
    const me = state.p[0], far = Math.hypot(m.x - me.x, m.z - me.z); if (m.full && far > NEAR + 4) drop(m);
    if (!m.full && far < NEAR) {
      if (using.size >= most()) { let last = null, d = far + 5; for (const o of using) { const q = Math.hypot(o.x - me.x, o.z - me.z); if (q > d) { d = q; last = o; } } if (last) drop(last); }
      if (using.size < most()) { const f = m.full = spare.pop() || make(); f.hand ||= handOf(f); using.add(m); Object.assign(f, { x: m.x, z: m.z, yaw: m.yaw, bob: 0, wobble: 0, wobbleSpeed: 0, inkColor: -1, rag: null }); }
    }
    const f = m.full; if (!f) return false; while (using.size > most()) { const o = [...using].pop(); drop(o); if (o === m) return false; }
    const set = meta.gear || {}, base = meta.look || {}, look = set.helm ? { ...base, hat: 'none', hair: 'none' } : base, skin = Number.isInteger(look.skin) && palette[look.skin] ? look.skin : meta.color || 0, q = { ...p, color: skin, look, hat: meta.look ? 'none' : meta.hat };
    if (m.wobbleSpeed) { f.wobbleSpeed = m.wobbleSpeed; f.hitX = m.hitX || 0; f.hitZ = m.hitZ || 0; m.wobbleSpeed = 0; } if (!m.rag) f.rag = null;
    animateFighter(f, q, 2 + p.id, dt, time); if (!m.root.visible) { hide(f); return true; } globalThis.SlimoLandView?.pose(f, p.id, dt);
    if (meta.look) { LOOK.wear(f, { hat: look.hat }, time); LOOK.dress(f, look, time, { ...q, size: f.size = p.size }); f.crown.visible = look.hat === 'crown'; LOOK.trail(f, { ...q, trail: look.trail }, time); }
    ARMS.wear(f, set, f.jelly); for (const e of f.eyes) e.brow.visible = !f.armory?.helm; if (Object.keys(f.armory || {}).length) ARMS.pose(f, p, time, dt, f.rag || p.knockedOut ? () => {} : f.hand);
    return true;
  }
  return { show, drop, using, models: () => [...using].map(m => m.full) };
})();
