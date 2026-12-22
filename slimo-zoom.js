'use strict';
// Zooming in and out: the wheel or a touchpad pinch, + and - on a keyboard, two fingers on a touch screen. It works in every
// mode, glides, and is remembered. Loads after slimo-pc.js.
globalThis.SlimoZoom = (() => {
  const NEAR = 3, FAR = 18, START = 7.25, clampTo = v => Math.max(NEAR, Math.min(FAR, v));
  // How far a gap between two fingers moves the camera. Twice as wide is half as far.
  const pinched = (dist, was, now) => clampTo(dist * was / Math.max(24, now)), wheeled = (dist, delta, fine) => clampTo(dist * Math.exp((fine ? delta * .011 : Math.sign(delta) * Math.min(1, Math.abs(delta) / 60) * .13)));
  if (typeof canvas === 'undefined') return { pinched, wheeled, NEAR, FAR };
  let keep = 0; const closed = () => mode === 'lobby' || !!globalThis.SlimoPC?.windowOpen();
  function to(dist) { settings.dist = clampTo(dist); clearTimeout(keep); keep = setTimeout(() => saveSettings('dist'), 500); }
  addEventListener('wheel', e => { if (closed() || e.target.closest?.('.overlay, .talk, input, select') || globalThis.SlimoPhoto?.on) return; to(wheeled(settings.dist, e.deltaY * (e.deltaMode ? 30 : 1), e.ctrlKey)); e.preventDefault(); }, { passive: false });
  addEventListener('keydown', e => { if (closed() || e.ctrlKey || e.metaKey || e.target.matches?.('input, textarea, select, [contenteditable]')) return; const way = e.key === '+' || e.key === '=' ? -1 : e.key === '-' || e.key === '_' ? 1 : 0; if (way) to(settings.dist * Math.exp(way * .13)); else if (e.key === '0' && !e.repeat) to(START); });
  // Two fingers. Both on the picture always zoom. One of them on the side of the stick only when they came down together, so walking and
  // looking at the same time never zooms.
  const fingers = new Map(), stickSide = typeof zone === 'undefined' ? null : zone; let gap = 0;
  const api = { pinching: false, pinched, wheeled, to, NEAR, FAR, START };
  const apart = () => { const [a, b] = [...fingers.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
  addEventListener('pointerdown', e => {
    if (e.pointerType !== 'touch' || e.target !== canvas && e.target !== stickSide || closed() || globalThis.SlimoPhoto?.on) return; const now = performance.now(); fingers.set(e.pointerId, { x: e.clientX, y: e.clientY, at: now, side: e.target === stickSide }); if (fingers.size !== 2) return;
    const [a, b] = [...fingers.values()]; if ((a.side || b.side) && now - a.at > 160) return; api.pinching = true; gap = apart(); if (drag) drag = null; if (stickPointer !== null) releaseStick({ pointerId: stickPointer }); e.stopPropagation(); // Neither the stick nor looking around gets this finger.
  }, true);
  addEventListener('pointermove', e => { const f = fingers.get(e.pointerId); if (!f) return; f.x = e.clientX; f.y = e.clientY; if (!api.pinching || fingers.size < 2) return; const now = apart(); if (Math.abs(now - gap) > 1) { to(pinched(settings.dist, Math.max(24, gap), now)); gap = now; } }, true);
  const up = e => { if (!fingers.delete(e.pointerId)) return; if (fingers.size < 2) { api.pinching = false; gap = 0; } }; for (const type of ['pointerup', 'pointercancel']) addEventListener(type, up, true); addEventListener('blur', () => { fingers.clear(); api.pinching = false; });
  for (const type of ['gesturestart', 'gesturechange']) addEventListener(type, e => e.preventDefault(), { passive: false }); // Safari would zoom the page.
  return api;
})();
