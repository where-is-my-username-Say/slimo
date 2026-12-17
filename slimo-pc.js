'use strict';
// Playing with a mouse. One click in the world catches the mouse: moving it looks around, left slaps, right spits, the
// wheel moves the camera, Ctrl locks on. Esc or any open window gives the mouse back. Where a browser does not allow that, dragging
// still works as before. Loads after slimo-layout.js.
globalThis.SlimoPC = (() => {
  const P = { refused: false, want: false, was: 0, told: false, pull: 0, pullAt: 0, room: 0, skip: 0 }, hint = document.createElement('div');
  hint.id = 'mouseHint'; hint.hidden = true; hint.textContent = 'Click or press Ctrl to look around. Esc frees the mouse.'; $('pcHint').after(hint);
  const caught = () => document.pointerLockElement === canvas;
  // Whenever something is open that you click on, the mouse is yours.
  const windowOpen = () => mode === 'lobby' || !!activeOverlay || state.paused || !['fight', 'countdown'].includes(state.phase) || !!globalThis.SlimoLand?.busy || typeof meadowMapOpen !== 'undefined' && meadowMapOpen || !$('quickChatBar').hidden || document.body.classList.contains('menu-open') || !$('landInvite').hidden || !!globalThis.SlimoPad?.editing;
  function refuse() { if (!caught()) P.refused = true; }
  function grab(byClick) { if (P.refused || coarse || caught() || windowOpen() || !canvas.requestPointerLock) return false; P.want = true; try { const r = canvas.requestPointerLock(); r?.catch?.(e => { if (byClick && e?.name !== 'AbortError' && e?.name !== 'InvalidStateError') refuse(); P.want = false; }); } catch { refuse(); } return true; }
  // The game asks this first for every press on the world. True means it was handled here.
  function down(event) { if (event.pointerType !== 'mouse' || coarse) return false; if (caught()) return true; if (P.refused || event.button === 1 || !grab(true)) return false; unlockAudio(); return true; }
  document.addEventListener('pointerlockerror', () => { if (P.want && document.hasFocus()) refuse(); P.want = false; });
  document.addEventListener('pointerlockchange', () => {
    if (caught()) { P.skip = 2; if (!P.told) { P.told = true; } if (mode === 'public' && P.room !== publicRoom.id) { P.room = publicRoom.id; if (publicRoom.locked) lockOn(false); } }
    else { P.want = false; P.freed = performance.now(); setSlapHeld(false); held.delete('slap'); spitHold = null; }
  });
  document.addEventListener('mousemove', event => {
    if (!caught() || windowOpen()) return; if (P.skip > 0) { P.skip--; return; } const dx = clamp(event.movementX || 0, -260, 260), dy = clamp(event.movementY || 0, -260, 260), now = performance.now();
    if (view.lock) { P.pull = now - P.pullAt > 260 ? dx : P.pull + dx; P.pullAt = now; if (Math.abs(P.pull) > 260) { P.pull = 0; lockOn(false); } return; } // A hard pull lets go of the enemy.
    view.targetYaw = (view.targetYaw - dx * .0024 * settings.sens) % TAU; view.targetPitch = clamp(view.targetPitch + dy * .0017 * settings.sensY * (settings.inv ? -1 : 1), -.15, .49); if (!view.finish) { view.yaw += angleDiff(view.yaw, view.targetYaw) * .7; view.pitch += (view.targetPitch - view.pitch) * .7; }
  });
  document.addEventListener('mousedown', event => {
    if (!caught() || windowOpen()) return; event.preventDefault();
    if (event.button === 0) { setSlapHeld(true); held.add('slap'); trigger('slap'); } else if (event.button === 2) beginSpitHold(); else if (event.button === 1) lockOn(mode === 'public' ? !publicRoom.locked : !view.lock);
  });
  document.addEventListener('mouseup', event => { if (event.button === 0 && held.has('slap') && !coarse) { held.delete('slap'); setSlapHeld(false); } else if (event.button === 2 && caught()) releaseSpitHold(); });
  canvas.addEventListener('wheel', event => { if (windowOpen()) return; settings.dist = clamp(settings.dist + Math.sign(event.deltaY) * .5, 5, 11); clearTimeout(P.keep); P.keep = setTimeout(() => saveSettings('dist'), 500); event.preventDefault(); }, { passive: false });
  // Ctrl catches the mouse. With the mouse caught it locks on the enemy in front of you, and lets go again.
  addEventListener('keydown', event => {
    if (coarse || event.key !== 'Control' || event.repeat || event.altKey || windowOpen() || event.target.matches?.('input, textarea, select, [contenteditable]')) return; event.preventDefault(); P.ctrl = performance.now();
    if (!caught() && !P.refused) { grab(false); return; } const on = mode === 'public' ? publicRoom.locked : view.lock; lockOn(!on); P.pull = 0;
  });
  // Ctrl and W close a tab. Right after Ctrl the browser asks first.
  addEventListener('beforeunload', event => { if (mode !== 'lobby' && P.ctrl && performance.now() - P.ctrl < 4000) { event.preventDefault(); event.returnValue = ''; } });
  // A button you clicked must not take the next Space or Enter.
  addEventListener('click', event => { if (!coarse && mode !== 'lobby' && !windowOpen() && event.detail > 0 && event.target.closest?.('button')) event.target.closest('button').blur(); });
  let open = true;
  function frame() {
    if (coarse) return; const now = windowOpen(); if (now && caught()) { P.back = true; document.exitPointerLock(); } else if (!now && open && P.back) { P.back = false; grab(false); } open = now;
    hint.hidden = now || caught() || P.refused || mode === 'lobby'; document.body.classList.toggle('mouse-look', caught());
  }
  return { down, frame, grab, P, get caught() { return caught(); } };
})();
