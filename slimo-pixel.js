'use strict';
// The living part of the jelly garden: every fight button has a plant on it that drops petals or falls over when you tap,
// and grows back. All icons are redrawn round and thick. Loads before slimo-land.js. The pictures are in slimo-pixel.css.
globalThis.SlimoPixel = (() => {
  const BITS = {"petal": "data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%20width%3D%2224%22%20height%3D%2224%22%3E%3Cpath%20d%3D%22M12%202C21%206%2020%2019%2012%2022C4%2019%203%206%2012%202Z%22%20fill%3D%22%23ff94bf%22%20stroke%3D%22%2317303a%22%20stroke-width%3D%222%22/%3E%3C/svg%3E", "petalb": "data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%20width%3D%2224%22%20height%3D%2224%22%3E%3Cpath%20d%3D%22M12%202C21%206%2020%2019%2012%2022C4%2019%203%206%2012%202Z%22%20fill%3D%22%238fd0ff%22%20stroke%3D%22%2317303a%22%20stroke-width%3D%222%22/%3E%3C/svg%3E", "petaly": "data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%20width%3D%2224%22%20height%3D%2224%22%3E%3Cpath%20d%3D%22M12%202C21%206%2020%2019%2012%2022C4%2019%203%206%2012%202Z%22%20fill%3D%22%23ffd257%22%20stroke%3D%22%2317303a%22%20stroke-width%3D%222%22/%3E%3C/svg%3E", "petalv": "data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%20width%3D%2224%22%20height%3D%2224%22%3E%3Cpath%20d%3D%22M12%202C21%206%2020%2019%2012%2022C4%2019%203%206%2012%202Z%22%20fill%3D%22%23c39bff%22%20stroke%3D%22%2317303a%22%20stroke-width%3D%222%22/%3E%3C/svg%3E", "leaf": "data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%20width%3D%2224%22%20height%3D%2224%22%3E%3Cpath%20d%3D%22M3%2021C1%208%2010%202%2022%203C22%2015%2014%2022%203%2021Z%22%20fill%3D%22%237ed957%22%20stroke%3D%22%2317303a%22%20stroke-width%3D%222%22/%3E%3C/svg%3E", "apple": "data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%20width%3D%2224%22%20height%3D%2224%22%3E%3Cpath%20d%3D%22M12%207C2%203%201%2014%205%2019C8%2023%2016%2023%2019%2019C23%2014%2022%203%2012%207Z%22%20fill%3D%22%23ff6b61%22%20stroke%3D%22%2317303a%22%20stroke-width%3D%222%22/%3E%3Cpath%20d%3D%22M12%207V2%22%20stroke%3D%22%2317303a%22%20stroke-width%3D%222%22/%3E%3C/svg%3E", "ladybug": "data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%20width%3D%2224%22%20height%3D%2224%22%3E%3Ccircle%20cx%3D%2212%22%20cy%3D%226%22%20r%3D%224%22%20fill%3D%22%2317303a%22/%3E%3Cpath%20d%3D%22M3%2020C2%207%2022%207%2021%2020Z%22%20fill%3D%22%23ff6b61%22%20stroke%3D%22%2317303a%22%20stroke-width%3D%222%22/%3E%3C/svg%3E"};
  // ------------------------------------------------------------ icons
  // Any picture at the size of a button, with smooth edges.
  function crisp(source, n = 18) { const c = document.createElement('canvas'); c.width = c.height = n * 5; const g = c.getContext('2d'); if (!g?.drawImage) return source.toDataURL?.() || ''; g.imageSmoothingQuality = 'high'; g.drawImage(source, 0, 0, c.width, c.height); return c.toDataURL(); }
  function iconOf(svg, n = 18, color = '#17303a', width = 3.4) {
    const c = document.createElement('canvas'); c.width = c.height = n * 6; const g = c.getContext('2d'), box = Number((svg.getAttribute('viewBox') || '0 0 32 32').split(' ')[2]), k = n * 6 / box; g.scale(k, k); g.strokeStyle = color; g.lineWidth = width * box / 32; g.lineJoin = g.lineCap = 'round';
    for (const e of svg.children) { if (e.tagName === 'path') g.stroke(new Path2D(e.getAttribute('d'))); else if (e.tagName === 'circle') { g.beginPath(); g.arc(+e.getAttribute('cx'), +e.getAttribute('cy'), +e.getAttribute('r'), 0, 7); g.stroke(); } } return crisp(c, n);
  }
  // The fight buttons have icons drawn by hand: k is the dark line, w the white inside.
  // The fight buttons: a white shape with a dark edge, on a board of 32 units.
  const DRAWN = {
    slap: 'M10 28C6 24 4 19 3 16C2 13 6 12 8 15L10 18V7C10 3.500 14.500 3.500 14.500 7V5C14.500 1.500 19 1.500 19 5V7C19 4 23.500 4 23.500 7.500V10C23.500 7.500 28 7.500 28 11V20C28 28 22 31 17 31C14 31 12 30 10 28Z', spit: 'M16 2C21 9 26 14 26 21A10 9.500 0 0 1 6 21C6 14 11 9 16 2Z',
    dash: 'M3 7L8 4L18 16L8 28L3 25L10 16ZM15 7L20 4L30 16L20 28L15 25L22 16Z', jump: 'M16 2L29 15L25 19L20 15V29H12V15L7 19L3 15Z', nova: 'M16 1L20 11L31 12L23 19L25.500 30L16 24L6.500 30L9 19L1 12L12 11Z'
  };
  function drawn(d, dark = '#17303a', light = '#ffffff') { const c = document.createElement('canvas'); c.width = c.height = 108; const g = c.getContext('2d'); if (!g?.stroke) return ''; const p = new Path2D(d); g.scale(2.900, 2.900); g.translate(2.600, 2.600); g.lineJoin = 'round'; g.lineWidth = 5; g.strokeStyle = dark; g.stroke(p); g.fillStyle = light; g.fill(p); return c.toDataURL(); }
  function swap(svg, n, color, width) { const i = document.createElement('img'); i.className = 'ico'; i.alt = ''; i.draggable = false; i.src = iconOf(svg, n, color, width); svg.replaceWith(i); return i; }

  // ------------------------------------------------------------ plants on the buttons: picture, width, height for its width, sideways place, what falls
  const PLANTS = { slap: ['tree', .46, 1, -.06, ['leaf', 'leaf', 'petal'], 5], spit: ['bluebell', .34, .75, .1, ['petalb', 'petalb'], 1], dash: ['shroom', .38, 1.1, -.08, ['leaf', 'petaly'], 1], jump: ['sprout', .36, .9, .06, ['leaf', 'leaf'], 1], nova: ['butterfly', .42, 1.375, .14, ['petalv', 'petal', 'petaly'], 1] };
  const still = () => typeof settings === 'object' && settings.reduced, pool = [], beds = new Map(); let turn = 0;
  function bit() { if (pool.length < 34) { const e = document.createElement('i'); e.className = 'bit'; e.hidden = true; document.body.append(e); pool.push(e); return e; } return pool[turn++ % pool.length]; }
  // Petals, leaves and now and then an apple tumble down in little steps.
  function drop(x, y, kinds, n = 3, wide = 40) {
    if (still() || !Element.prototype.animate) return;
    for (let i = 0; i < n; i++) { const e = bit(), kind = kinds[Math.floor(Math.random() * kinds.length)], s = 8 + Math.random() * 5, dx = (Math.random() - .5) * wide, down = 54 + Math.random() * 60, r = (Math.random() - .5) * 420; for (const a of e.getAnimations()) a.cancel(); e.hidden = false; e.style.backgroundImage = 'url("' + BITS[kind] + '")'; e.style.width = e.style.height = s + 'px';
      const at = (a, b, q) => 'translate(' + (x + a - s / 2).toFixed(1) + 'px,' + (y + b - s / 2).toFixed(1) + 'px) rotate(' + q.toFixed(0) + 'deg)'; e.animate([{ transform: at(dx * .3, 0, 0), opacity: 1 }, { transform: at(dx * .8, -12 - Math.random() * 12, r * .25), opacity: 1, offset: .22 }, { transform: at(dx * 1.1 + 8, down * .5, r * .6), opacity: 1, offset: .62 }, { transform: at(dx * 1.1, down, r), opacity: 0 }], { duration: 720 + Math.random() * 480, easing: 'ease-in', fill: 'forwards' }).onfinish = () => { e.hidden = true; }; }
  }
  function grow(button, name) {
    const p = PLANTS[name]; if (!p || button.querySelector('.sprig')) return; const e = document.createElement('i'); e.className = 'sprig sway'; e.setAttribute('aria-hidden', 'true'); e.style.setProperty('--img', 'var(--s-' + p[0] + ')'); e.style.setProperty('--w', p[1]); e.style.setProperty('--ar', p[2]); e.style.setProperty('--ox', p[3]); e.style.animationDelay = -Math.random() * 2 + 's'; button.append(e); beds.set(button, { e, p, taps: 0, down: false });
  }
  function tapped(button) {
    const box = button.getBoundingClientRect(), x = box.left + box.width / 2, bed = beds.get(button); if (!bed) { const wide = box.width; drop(x, box.top + 4, ['petal', 'petaly', 'leaf', 'petalb'], button.classList.contains('primary') || wide > 150 ? 7 : 3, wide * .8); return; }
    bed.taps++; const { e, p } = bed; drop(x, box.top - box.height * .12, Math.random() < .08 ? [...p[4], 'apple', 'ladybug'] : p[4], p[0] === 'tree' ? 2 : 3); if (still() || bed.down || !e.animate) return;
    // The tree only shakes. Every fifth tap it tips over. The small ones fall at every tap.
    if (bed.taps % p[5]) { e.animate([{ rotate: '0deg' }, { rotate: '-13deg' }, { rotate: '10deg' }, { rotate: '-5deg' }, { rotate: '0deg' }], { duration: 260, easing: 'ease-out' }); return; }
    bed.down = true; const side = Math.random() < .5 ? -1 : 1, fly = p[0] === 'butterfly';
    e.animate(fly ? [{ translate: '0 0', opacity: 1 }, { translate: side * 16 + 'px -22px', offset: .3 }, { translate: side * 34 + 'px -14px', offset: .6 }, { translate: side * 58 + 'px -48px', opacity: 0 }] : [{ rotate: '0deg', translate: '0 0', opacity: 1 }, { rotate: side * 84 + 'deg', translate: side * 6 + 'px -3px', offset: .45 }, { rotate: side * 150 + 'deg', translate: side * 22 + 'px 44px', opacity: 0 }], { duration: fly ? 900 : 480, easing: 'ease-in', fill: 'forwards' }).onfinish = a => { setTimeout(() => { a.target.cancel(); e.animate([{ scale: '0 0' }, { scale: '.7 .5' }, { scale: '.9 1.25' }, { scale: '1 1' }], { duration: 420, easing: 'ease-out' }); bed.down = false; }, 650); };
  }
  function start() {
    for (const b of document.querySelectorAll('.ability')) { const s = b.querySelector('svg'); if (s) swap(s, 18).src = drawn(DRAWN[b.dataset.action]); grow(b, b.dataset.action); }
    for (const b of document.querySelectorAll('#landTop>button')) { const s = b.querySelector('svg'); if (s) swap(s, 16); }
    addEventListener('pointerdown', e => { const b = e.target.closest?.('button'); if (b && !b.disabled && !b.closest('#padEdit')) tapped(b); }, { capture: true, passive: true });
  }
  if (typeof document !== 'undefined' && document.body?.append) start();
  return { crisp, iconOf, swap, grow, tapped, drop, PLANTS };
})();
