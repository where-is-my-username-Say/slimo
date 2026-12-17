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
    void el.offsetWidth; el.classList.add(open ? 'opening' : 'closing');
    timers.set(el, setTimeout(() => el.classList.remove('opening', 'closing'), open ? 620 : CLOSE));
  }
  const observer = new MutationObserver(list => { for (const item of list) changed(item.target); });
  for (const el of watched) observer.observe(el, { attributes: true, attributeFilter: ['hidden'] });

  // ------------------------------------------------------------ buttons
  const layer = document.createElement('div'); layer.id = 'tapLayer'; layer.setAttribute('aria-hidden', 'true'); document.body.append(layer);
  const live = []; const combat = '#touchControls';
  function burst(button, x, y) {
    while (live.length > 34) live.shift().remove();
    const style = getComputedStyle(button), box = button.getBoundingClientRect(), strong = button.matches('.primary, .mode-card'); if (!box.width || !box.height) return; // Already off the screen.
    const color = strong ? style.backgroundColor : 'rgb(213, 245, 138)';
    const ring = document.createElement('i'); ring.className = 'tap-ring'; ring.style.cssText = `left:${box.left}px;top:${box.top}px;width:${box.width}px;height:${box.height}px;border-radius:${style.borderRadius};color:${color}`;
    layer.append(ring); live.push(ring);
    ring.animate([{ opacity: .85, transform: 'scale(1)' }, { opacity: 0, transform: `scale(${1 + 16 / box.width}, ${1 + 16 / box.height})` }], { duration: 340, easing: 'cubic-bezier(.2,.7,.3,1)' }).onfinish = () => ring.remove();
    const n = strong ? 11 : 6;
    for (let i = 0; i < n; i++) {
      const dot = document.createElement('i'), a = i / n * 6.283 + Math.random() * .7, d = (strong ? 34 : 20) + Math.random() * (strong ? 34 : 18), s = 4 + Math.random() * (strong ? 6 : 3);
      dot.className = 'tap-dot'; dot.style.cssText = `left:${x}px;top:${y}px;width:${s}px;height:${s}px;background:${i % 3 ? color : '#fff'}`; layer.append(dot); live.push(dot);
      dot.animate([{ transform: 'translate(-50%,-50%) scale(1)', opacity: 1 }, { transform: `translate(calc(-50% + ${Math.cos(a) * d}px), calc(-50% + ${Math.sin(a) * d + 10}px)) scale(.1)`, opacity: 0 }], { duration: 330 + Math.random() * 190, easing: 'cubic-bezier(.15,.75,.35,1)' }).onfinish = () => dot.remove();
    }
  }
  document.addEventListener('click', event => {
    const button = event.target.closest?.('button'); if (!button || button.disabled || still() || button.closest(combat)) return;
    const box = button.getBoundingClientRect(), keyboard = !event.clientX && !event.clientY;
    burst(button, keyboard ? box.left + box.width / 2 : event.clientX, keyboard ? box.top + box.height / 2 : event.clientY);
    button.classList.remove('popped'); void button.offsetWidth; button.classList.add('popped');
  }, true);
  // ------------------------------------------------------------ jump attack: a ring round Slap fills up until the next one is ready
  const slapButton = $('aSlap'), sweep = document.createElement('em'); sweep.className = 'air-ring'; sweep.setAttribute('aria-hidden', 'true'); slapButton.append(sweep);
  let diving = false, readyAt = 0, drawn = -1;
  (function watch() {
    requestAnimationFrame(watch); const p = typeof state === 'object' && state.p?.[mode === 'public' ? 0 : localSlot || 0]; if (!p) return; const now = performance.now(), wait = AIR.cooldown * 1000;
    if (p.airMove > 0) diving = true; else if (diving) { diving = false; readyAt = now + wait; }
    const left = diving ? 1 : Math.max(0, (readyAt - now) / wait), step = Math.ceil(left * 40); if (step === drawn) return; drawn = step; sweep.hidden = !step; sweep.style.setProperty('--left', left.toFixed(3));
  })();
  document.addEventListener('animationend', event => { if (event.animationName === 'button-release') event.target.classList.remove('popped'); });
})();
