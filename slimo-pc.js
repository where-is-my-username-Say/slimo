'use strict';
// Playing with a mouse. One click in the world catches the mouse: moving it looks around, left slaps, right spits (with a weapon in your hand it looks through its sight), the
// wheel zooms (slimo-zoom.js), Ctrl locks on. Esc or any open window gives the mouse back. Where a browser does not allow that, dragging
// still works as before. Loads after slimo-layout.js.
globalThis.SlimoPC = (() => {
  const P = { speed: 0, looked: -9e9, refused: false, ever: false, no: 0, later: 0, want: false, was: 0, told: false, pull: 0, pullAt: 0, room: 0, skip: 0 }, hint = document.createElement('div');
  hint.id = 'mouseHint'; hint.hidden = true; hint.textContent = 'Click to look around. Hold Alt to use the mouse.'; $('pcHint').after(hint);
  const caught = () => document.pointerLockElement === canvas;
  // Whenever something is open that you click on, the mouse is yours.
  const windowOpen = () => mode === 'lobby' || document.body.classList.contains('in-board') /* the shipyard, the boards, the market */ || !!globalThis.SlimoStoryUI?.busy || !!activeOverlay || state.paused || !['fight', 'countdown'].includes(state.phase) || !!globalThis.SlimoLand?.busy || typeof meadowMapOpen !== 'undefined' && meadowMapOpen || !$('quickChatBar').hidden || document.body.classList.contains('menu-open') || !$('landInvite').hidden || !!globalThis.SlimoPad?.editing || !!globalThis.SlimoScreen?.open;
  // A browser says no for a second after Esc, F11 or a change of the full screen. That is not a no for ever: we ask again. Only one that has
  // never said yes, three times in a row, is taken at its word, and even that one is asked again later.
  function refuse() { if (caught()) return; P.no++; if (!P.ever && P.no >= 3) { P.refused = true; setTimeout(() => { P.refused = false; P.no = 0; }, 20000); } else { clearTimeout(P.later); P.later = setTimeout(() => grab(false), 1250); } }
  function grab(byClick) { if (P.refused || P.alt || coarse || caught() || windowOpen() || !canvas.requestPointerLock || !document.hasFocus()) return false; P.want = true; try { const r = canvas.requestPointerLock(); r?.catch?.(e => { P.want = false; if (byClick && e?.name !== 'InvalidStateError') refuse(); }); } catch { P.want = false; if (byClick) refuse(); } return true; }
  // After the full screen came or went: the mouse goes back to where it was, in the game.
  const again = () => { if (P.ever && !caught() && !windowOpen()) grab(true); };
  // The game asks this first for every press on the world. True means it was handled here.
  function down(event) { if (event.pointerType !== 'mouse' || coarse) return false; if (caught()) return true; if (P.refused || event.button === 1 || !grab(true)) return false; unlockAudio(); return true; }
  document.addEventListener('pointerlockerror', () => { const asked = P.want; P.want = false; if (asked && document.hasFocus()) refuse(); });
  document.addEventListener('pointerlockchange', () => {
    if (caught()) { P.skip = 2; P.ever = true; P.no = 0; clearTimeout(P.later); if (!P.told) { P.told = true; if (!P.refused) setTimeout(() => toast('Hold Alt to use the mouse'), 900); } if (mode === 'public' && P.room !== publicRoom.id) { P.room = publicRoom.id; if (publicRoom.locked) lockOn(false); } }
    else { P.want = false; P.freed = performance.now(); setSlapHeld(false); held.delete('slap'); spitHold = null; }
  });
  document.addEventListener('mousemove', event => {
    if (!caught() || windowOpen()) return; if (P.skip > 0) { P.skip--; return; } let dx = event.movementX || 0, dy = event.movementY || 0; const now = performance.now(), big = Math.hypot(dx, dy);
    // Some browsers now and then report one step of half a screen out of nowhere. A real flick builds up, so a lonely one is thrown away.
    if (big > 180 && big > P.speed * 7 + 90) { P.speed += 40; return; } P.speed = P.speed * .8 + big * .2; dx = clamp(dx, -900, 900); dy = clamp(dy, -900, 900); if (big) P.looked = now; if (globalThis.SlimoJetUI?.mouse(dx, dy)) return;
    if (view.lock) { P.pull = now - P.pullAt > 260 ? dx : P.pull + dx; P.pullAt = now; if (Math.abs(P.pull) > 260) { P.pull = 0; lockOn(false); } return; } // A hard pull lets go of the enemy.
    // The mouse is the look, at once and all of it: nothing is smoothed, so nothing drags behind or swims.
    const zoomed = globalThis.SlimoScope?.sens ?? 1, turn = dx * .0024 * settings.sens * zoomed, tilt = dy * .0017 * settings.sensY * zoomed * (settings.inv ? -1 : 1), pitch = view.targetPitch; view.targetYaw = (view.targetYaw - turn) % TAU; view.targetPitch = clamp(pitch + tilt, LOOK.up, LOOK.down); if (!view.finish) { view.yaw = (view.yaw - turn) % TAU; view.pitch = clamp(view.pitch + view.targetPitch - pitch, LOOK.up, LOOK.down); }
  });
  document.addEventListener('mousedown', event => {
    if (!caught() || windowOpen()) return; event.preventDefault();
    if (event.button === 0) { setSlapHeld(true); held.add('slap'); trigger('slap'); } else if (event.button === 2) { if (globalThis.SlimoScope?.armed()) SlimoScope.aim(true); else beginSpitHold(); } else if (event.button === 1) lockOn(mode === 'public' ? !publicRoom.locked : !view.lock);
  });
  document.addEventListener('mouseup', event => { if (event.button === 0 && held.has('slap') && !coarse) { held.delete('slap'); setSlapHeld(false); } else if (event.button === 2 && globalThis.SlimoScope?.on) SlimoScope.aim(false); else if (event.button === 2 && caught()) releaseSpitHold(); });
  // Ctrl catches the mouse. With the mouse caught it locks on the enemy in front of you, and lets go again.
  addEventListener('keydown', event => {
    if (coarse || event.key !== 'Control' || event.repeat || event.altKey || windowOpen() || event.target.matches?.('input, textarea, select, [contenteditable]')) return; event.preventDefault(); P.ctrl = performance.now();
    if (!caught() && !P.refused) { grab(false); return; } const on = mode === 'public' ? publicRoom.locked : view.lock; lockOn(!on); P.pull = 0;
  });
  // In the full screen Esc comes to us: it lets the mouse go. Walking on catches it again, so you never need a second click.
  addEventListener('keydown', event => { if (coarse) return; if (event.key === 'Escape') { P.esc = performance.now(); if (caught() && !windowOpen()) document.exitPointerLock(); return; } if (P.ever && !caught() && !event.repeat && MOVE_KEYS.includes(slimoKey(event)) && !event.target.matches?.('input, textarea, select, [contenteditable]') && performance.now() - (P.esc || -9e9) > 1200) grab(true); });
  // Alt held down: the mouse is yours, for a button or a chat. Let it go and the game has it back. The walking goes on.
  addEventListener('keydown', event => { if (coarse || event.key !== 'Alt' || mode === 'lobby') return; event.preventDefault(); if (event.repeat || P.alt) return; P.alt = true; P.altBack = caught(); if (P.altBack) document.exitPointerLock(); });
  const altUp = back => { if (!P.alt) return; P.alt = false; if (back && P.altBack && !windowOpen()) grab(true); }; addEventListener('keyup', event => { if (event.key === 'Alt' && !coarse) { event.preventDefault(); altUp(true); } }); addEventListener('blur', () => altUp(false));
  // Ctrl and W close a tab. Right after Ctrl the browser asks first.
  addEventListener('beforeunload', event => { if (mode !== 'lobby' && P.ctrl && performance.now() - P.ctrl < 4000) { event.preventDefault(); event.returnValue = ''; } });
  // A button you clicked must not take the next Space or Enter.
  addEventListener('click', event => { if (!coarse && mode !== 'lobby' && !windowOpen() && event.detail > 0 && event.target.closest?.('button')) event.target.closest('button').blur(); });
  // One thin strip with a picture and the key for everything you can do. Only with a mouse and keyboard, and it can be clicked.
  const strip = $('pcKeys'), KEYS = [['nova', 'Nova', 'Q', '.ability[data-action=nova]'], ['dash', 'Dodge', 'Shift', '.ability[data-action=dash]'], ['jump', 'Jump', 'Space', '.ability[data-action=jump]'], ['lock', 'Lock', 'Ctrl', '#aLock, .pad[data-pad=lock]'], ['use', 'Use', 'E', ''], ['bag', 'Bag', 'I', '#landBag'], ['tree', 'Skills', 'K', '#landSkills'], ['map', 'Map', 'M', '#landMap']], cells = {};
  const DRAWN = { lock: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4M12 9v6M9 12h6"/></svg>', use: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v11H11l-4 4v-4H4zM8 9h8M8 12h5"/></svg>' };
  function doKey(id) { if (id === 'nova' || id === 'dash' || id === 'jump') return trigger(id); if (id === 'lock') return lockOn(mode === 'public' ? !publicRoom.locked : !view.lock); if (id === 'use') return $('landPrompt').hidden ? null : $('landPrompt').click(); $({ bag: 'landBag', tree: 'landSkills', map: 'landMap' }[id]).click(); }
  function build() {
    const left = document.createElement('div'), right = document.createElement('div'); left.className = right.className = 'key-group'; for (const [id, name, key, from] of KEYS) { const b = document.createElement('button'), k = document.createElement('kbd'), i = document.createElement('i'); b.type = 'button'; b.className = 'pc-key'; b.dataset.key = id; b.setAttribute('aria-label', name + ', key ' + key); b.title = name; k.textContent = key; const art = DRAWN[id] ? null : document.querySelector(from)?.querySelector('img, svg'); if (art) b.append(art.cloneNode(true)); else b.innerHTML = DRAWN[id] || ''; b.append(i, k); b.addEventListener('mousedown', e => e.preventDefault()); b.onclick = () => doKey(id); cells[id] = b; (['bag', 'tree', 'map'].includes(id) ? right : left).append(b); }
    strip.append($('landBar'), left, right); document.body.classList.add('has-strip');
  }
  function keys(now) {
    const on = mode === 'public' && document.body.classList.contains('in-land') && !now; strip.hidden = !on; if (!on) return; if (!cells.nova) build(); const me = state.p[0], full = me.en >= 100 && !WORLD.inTown(me.x, me.z); cells.nova.classList.toggle('full', full); cells.nova.style.setProperty('--full', Math.min(100, me.en || 0) + '%'); cells.dash.classList.toggle('wait', me.dash > 0); cells.lock.classList.toggle('on', !!publicRoom.locked); cells.use.classList.toggle('on', !$('landPrompt').hidden);
  }
  let open = true;
  function frame() {
    if (coarse) return; const now = windowOpen(); if (now && caught()) { P.back = true; document.exitPointerLock(); } else if (!now && open && P.back) { P.back = false; grab(false); } open = now; keys(now);
    hint.hidden = now || caught() || P.alt || P.refused || mode === 'lobby'; document.body.classList.toggle('mouse-look', caught());
  }
  return { down, frame, grab, again, P, windowOpen, get caught() { return caught(); } };
})();
