'use strict';
// Button feedback and menu transitions. Watches the page instead of changing
// menu code: the hidden attribute still flips at once, so focus and game logic
// never wait for an animation.
(() => {
  const still = () => settings.reduced, CLOSE = 190;
  // ------------------------------------------------------------ menus
  const watched = [...document.querySelectorAll('.overlay'), $('accountGate'), $('soloResult'), ...document.querySelectorAll('.solo-view'), document.querySelector('.lobby-content')].filter(Boolean);
  const timers = new WeakMap(), shown = new WeakMap(watched.map(el => [el, !el.hidden]));
  function changed(el) {
    const open = !el.hidden; if (shown.get(el) === open) return; shown.set(el, open);
    clearTimeout(timers.get(el)); el.classList.remove('opening', 'closing'); if (still()) return;
    const view = el.matches('.solo-view, .lobby-content');
    if (!open && view) return; // Views replace each other, so only the new one moves.
    void el.offsetWidth; el.classList.add(open ? 'opening' : 'closing'); if (open) { const list = el.querySelector('#setBody, .quest-list, #questList, #wardrobeGrid'); if (list) cascade(list.children); }
    timers.set(el, setTimeout(() => el.classList.remove('opening', 'closing'), open ? 620 : CLOSE));
  }
  const observer = new MutationObserver(list => { for (const item of list) changed(item.target); });
  for (const el of watched) observer.observe(el, { attributes: true, attributeFilter: ['hidden'] });

  // ------------------------------------------------------------ buttons
  const layer = document.createElement('div'); layer.id = 'tapLayer'; layer.setAttribute('aria-hidden', 'true'); document.body.append(layer);
  const live = []; const combat = '#touchControls';
  function burst(button) {
    while (live.length > 6) live.shift().remove();
    const style = getComputedStyle(button), box = button.getBoundingClientRect(); if (!box.width || !box.height) return; // Already off the screen.
    const ring = document.createElement('i'); ring.className = 'tap-ring'; ring.style.cssText = `left:${box.left}px;top:${box.top}px;width:${box.width}px;height:${box.height}px;border-radius:${style.borderRadius}`;
    layer.append(ring); live.push(ring);
    ring.animate([{ opacity: .5, transform: 'scale(1)' }, { opacity: 0, transform: `scale(${1 + 14 / box.width}, ${1 + 14 / box.height})` }], { duration: 380, easing: 'cubic-bezier(.16,1,.3,1)' }).onfinish = () => ring.remove();
  }
  // The springs of Tracky (motion/glide.js): solved once, then the graphics chip plays them. A move that is interrupted goes on from where it is.
  const curves = new Map(), spring = (f = 2.6, z = .82) => { const key = f + ',' + z; if (curves.has(key)) return curves.get(key); const w = 2 * Math.PI * f, d = w * Math.sqrt(1 - z * z), T = Math.min(.9, 6.2 / (z * w)), p = Array.from({ length: 29 }, (_, i) => i === 28 ? 1 : +(1 - Math.exp(-z * w * T * i / 28) * (Math.cos(d * T * i / 28) + z * w / d * Math.sin(d * T * i / 28))).toFixed(4)), made = { duration: T * 1000, easing: `linear(${p})` }; curves.set(key, made); return made; };
  const play = (el, frames, how) => { try { return el.animate(frames, how); } catch { return el.animate(frames, { ...how, easing: 'cubic-bezier(.16,1,.3,1)' }); /* an older browser without linear() */ } };
  // The marked plate in a row of choices slides to the one you tap. A page may build its buttons anew, so the new one is looked for where the finger was.
  const ON = '[aria-pressed="true"]'; let slide = null;
  function leave(button) {
    const row = button.parentElement, old = row && [...row.children].find(b => b !== button && b.matches('button' + ON)); if (!old || row.closest(combat)) return;
    const from = (slide?.row === row && slide.plate.isConnected ? slide.plate : old).getBoundingClientRect(), box = button.getBoundingClientRect(), x = box.left + box.width / 2, y = box.top + box.height / 2;
    requestAnimationFrame(() => {
      const to = button.isConnected ? button : document.elementFromPoint(x, y)?.closest('button'), at = to?.getBoundingClientRect(); if (!at?.width || !to.matches(ON) || !from.width || Math.hypot(at.left - from.left, at.top - from.top) > innerWidth * .9) return;
      slide?.end(); const plate = to.cloneNode(true), home = to.parentElement; for (const e of [plate, ...plate.querySelectorAll('[id]')]) e.removeAttribute('id'); plate.classList.remove('popped'); plate.classList.add('slide-plate'); plate.setAttribute('aria-hidden', 'true'); plate.tabIndex = -1;
      plate.style.cssText += `;position:absolute!important;margin:0!important;width:${at.width}px;height:${at.height}px;left:0;top:0`; to.classList.add('slide-under'); home.append(plate);
      const base = plate.getBoundingClientRect(), dx = at.left - base.left, dy = at.top - base.top, end = () => { plate.remove(); to.classList.remove('slide-under'); if (slide?.plate === plate) slide = null; }; slide = { row: home, plate, end };
      play(plate, [{ transformOrigin: '0 0', transform: `translate(${dx + from.left - at.left}px,${dy + from.top - at.top}px) scale(${from.width / at.width},${from.height / at.height})` }, { transformOrigin: '0 0', transform: `translate(${dx}px,${dy}px)` }], { ...spring(3, .86), fill: 'both' }).onfinish = end;
    });
  }
  // What is in a panel comes up one after another, only what can be seen.
  function cascade(list, y = 22) { [...list].filter(e => { const r = e.getBoundingClientRect(); return r.height && r.top < innerHeight && r.bottom > 0; }).slice(0, 9).forEach((e, i) => e.animate([{ opacity: 0, transform: `translate3d(0,${y}px,0)` }, { opacity: 1, transform: 'none' }], { duration: 440, delay: 30 + i * 32, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' })); }
  document.addEventListener('click', event => {
    const button = event.target.closest?.('button'); if (!button || button.disabled || still() || button.closest(combat)) return;
    burst(button); leave(button);
    play(button, [{ scale: .955 }, { scale: 1 }], spring(2.6, .5));
    if (button.parentElement?.id === 'setTabs' && !button.matches(ON)) requestAnimationFrame(() => cascade($('setBody').children, 16));
  }, true);
  // ------------------------------------------------------------ jump attack: a ring round Slap fills up until the next one is ready
  const slapButton = $('aSlap'), sweep = document.createElement('em'); sweep.className = 'air-ring'; sweep.setAttribute('aria-hidden', 'true'); slapButton.append(sweep);
  let diving = false, readyAt = 0, drawn = -1;
  (function watch() {
    requestAnimationFrame(watch); const p = typeof state === 'object' && state.p?.[mode === 'public' ? 0 : localSlot || 0]; if (!p) return; const now = performance.now(), wait = AIR.cooldown * 1000;
    if (p.airMove > 0) diving = true; else if (diving) { diving = false; readyAt = now + wait; }
    const left = diving ? 1 : Math.max(0, (readyAt - now) / wait), step = Math.ceil(left * 40); if (step === drawn) return; drawn = step; sweep.hidden = !step; sweep.style.setProperty('--left', left.toFixed(3));
  })();
})();
