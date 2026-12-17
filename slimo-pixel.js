'use strict';
// The living part of the pixel garden: every fight button has a plant on it that drops petals or falls over when you tap,
// and grows back. All icons are redrawn as chunky pixels. Loads before slimo-land.js. The pictures are in slimo-pixel.css.
globalThis.SlimoPixel = (() => {
  const BITS = {"petal": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAMAAAADCAYAAABWKLW/AAAAH0lEQVR4XmP433/gPwgzMDAwMIEIEHgQ2v+fEcYA0QAgMgwkWKaxJwAAAABJRU5ErkJggg==", "petalb": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAMAAAADCAYAAABWKLW/AAAAH0lEQVR4XmOoOfH/PwgzMDAwMIEIELBve/CfEcYA0QAW/wvQNccGVgAAAABJRU5ErkJggg==", "petaly": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAMAAAADCAYAAABWKLW/AAAAH0lEQVR4XmP4f9n3PwgzMDAwMIEIEHgwS/4/I4wBogERQQtwsX64TQAAAABJRU5ErkJggg==", "petalv": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAMAAAADCAYAAABWKLW/AAAAH0lEQVR4XmM4Pvv/fxBmYGBgYAIRINAVdeM/I4wBogEigAw6LQ8u7QAAAABJRU5ErkJggg==", "leaf": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAMAAAADCAYAAABWKLW/AAAAI0lEQVR4XmNkYGBgqL8T9R9EM8EYB/Y9YGACiYAYB9OOMQIA0vMMGHsmqeYAAAAASUVORK5CYII=", "apple": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAUAAAAECAYAAABGM/VAAAAAQElEQVR4XmNgYGBgsJ9l9b/+TtR/EBsEGIVE5P+/9bQDc4S3H2J49+YhIxOYt2gRmFosI80AUsQI4oAYMK0glQBGjhMtqA1EwwAAAABJRU5ErkJggg==", "ladybug": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAgAAAAGCAYAAAD+Bd/7AAAAQ0lEQVR4XmNgQAJCIvL/QRhZjBHEQReEgXdvHjIygiTfetqBxYS3HwLTyHwmmGqQJEgChGEKQYAFpgBZAmYCCBB0AwBP+hxKt8ePIQAAAABJRU5ErkJggg==", "butterfly": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAcAAAAFCAYAAACJmvbYAAAARElEQVR4XmP833/gPwMDAwNjoQMjiAYBmBgTsoCQiPx/mAQIgCUfHjsPUwMGMD4TyDh5K0MUSRAfJI6i892bh2B7YToBMEkeQzA9q5kAAAAASUVORK5CYII=", "bee": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAgAAAAFCAYAAAB4ka1VAAAATElEQVR4XmNggIL/UADiIrOZYAqQFSKLgRUIicj/Z7jixwDCwqIKCJqBgYEJJPl2vx5Yk7DjJQYYG6aR6d2bh4wgCRAAScLYIACSAwDQCiovf8FN3gAAAABJRU5ErkJggg=="};
  // ------------------------------------------------------------ pixel icons
  // Any picture becomes n by n hard pixels.
  function crisp(source, n = 18, least = 92) {
    const c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'); if (!g?.getImageData) return source.toDataURL?.() || ''; g.imageSmoothingQuality = 'high'; g.drawImage(source, 0, 0, n, n);
    const d = g.getImageData(0, 0, n, n); for (let i = 3; i < d.data.length; i += 4) d.data[i] = d.data[i] > least ? 255 : 0; g.putImageData(d, 0, 0); return c.toDataURL();
  }
  function iconOf(svg, n = 18, color = '#12141f', width = 3) {
    const c = document.createElement('canvas'); c.width = c.height = n * 6; const g = c.getContext('2d'), box = Number((svg.getAttribute('viewBox') || '0 0 32 32').split(' ')[2]), k = n * 6 / box; g.scale(k, k); g.strokeStyle = color; g.lineWidth = width * box / 32; g.lineJoin = g.lineCap = 'round';
    for (const e of svg.children) { if (e.tagName === 'path') g.stroke(new Path2D(e.getAttribute('d'))); else if (e.tagName === 'circle') { g.beginPath(); g.arc(+e.getAttribute('cx'), +e.getAttribute('cy'), +e.getAttribute('r'), 0, 7); g.stroke(); } } return crisp(c, n);
  }
  // The fight buttons have icons drawn by hand: k is the dark line, w the white inside.
  const DRAWN = {
    slap: '.....kk.......|....kwwkkk....|..kkkwwkwwkk..|.kwwkwwkwwkwk.|.kwwkwwkwwkwk.|.kwwkwwkwwkwk.|.kwwwwwwwwwwk.|kkkwwwwwwwwwk.|kwwkwwwwwwwwk.|kwwwwwwwwwwwk.|.kwwwwwwwwwwk.|..kwwwwwwwwk..|...kwwwwwwk...|....kkkkkk....', spit: '......kk......|.....kwwk.....|.....kwwk.....|....kwwwwk....|...kwwwwwwk...|...kwwwwwwk...|..kwwwwwwwwk..|..kwkwwwwwwk..|.kwwkwwwwwwwk.|.kwwwkwwwwwwk.|.kwwwwwwwwwwk.|..kwwwwwwwwk..|...kkwwwwkk...|.....kkkk.....',
    dash: 'kk....kk......|kwk...kwk.....|kwwk..kwwk....|.kwwk..kwwk...|..kwwk..kwwk..|...kwwk..kwwk.|....kwwk..kwwk|...kwwk..kwwk.|..kwwk..kwwk..|.kwwk..kwwk...|kwwk..kwwk....|kwk...kwk.....|kk....kk......|..............', jump: '......kk......|.....kwwk.....|....kwwwwk....|...kwwwwwwk...|..kwwwwwwwwk..|.kwwwwwwwwwwk.|.kkkkwwwwkkkk.|....kwwwwk....|....kwwwwk....|....kwwwwk....|....kkkkkk....|...k......k...|..kwk....kwk..|..kkk....kkk..',
    nova: '......kk......|......kk......|.....kwwk.....|.....kwwk.....|....kwwwwk....|..kkwwwwwwkk..|kkwwwwwwwwwwkk|kkwwwwwwwwwwkk|..kkwwwwwwkk..|....kwwwwk....|.....kwwk.....|.....kwwk.....|......kk......|......kk......'
  };
  function drawn(rows, dark = '#12141f', light = '#ffffff') { const r = rows.split('|'), c = document.createElement('canvas'); c.width = r[0].length; c.height = r.length; const g = c.getContext('2d'); r.forEach((l, y) => [...l].forEach((q, x) => { if (q === '.') return; g.fillStyle = q === 'k' ? dark : light; g.fillRect(x, y, 1, 1); })); return c.toDataURL(); }
  function swap(svg, n, color, width) { const i = document.createElement('img'); i.className = 'ico'; i.alt = ''; i.draggable = false; i.src = iconOf(svg, n, color, width); svg.replaceWith(i); return i; }

  // ------------------------------------------------------------ plants on the buttons: picture, width, height for its width, sideways place, what falls
  const PLANTS = { slap: ['tree', .46, 1, -.06, ['leaf', 'leaf', 'petal'], 5], spit: ['bluebell', .34, .75, .1, ['petalb', 'petalb'], 1], dash: ['shroom', .38, 1.1, -.08, ['leaf', 'petaly'], 1], jump: ['sprout', .36, .9, .06, ['leaf', 'leaf'], 1], nova: ['butterfly', .42, 1.375, .14, ['petalv', 'petal', 'petaly'], 1] };
  const still = () => typeof settings === 'object' && settings.reduced, pool = [], beds = new Map(); let turn = 0;
  function bit() { if (pool.length < 34) { const e = document.createElement('i'); e.className = 'bit'; e.hidden = true; document.body.append(e); pool.push(e); return e; } return pool[turn++ % pool.length]; }
  // Petals, leaves and now and then an apple tumble down in little steps.
  function drop(x, y, kinds, n = 3, wide = 40) {
    if (still() || !Element.prototype.animate) return;
    for (let i = 0; i < n; i++) { const e = bit(), kind = kinds[Math.floor(Math.random() * kinds.length)], s = 8 + Math.random() * 5, dx = (Math.random() - .5) * wide, down = 54 + Math.random() * 60, r = (Math.random() - .5) * 420; for (const a of e.getAnimations()) a.cancel(); e.hidden = false; e.style.backgroundImage = 'url(' + BITS[kind] + ')'; e.style.width = e.style.height = s + 'px';
      const at = (a, b, q) => 'translate(' + (x + a - s / 2).toFixed(1) + 'px,' + (y + b - s / 2).toFixed(1) + 'px) rotate(' + q.toFixed(0) + 'deg)'; e.animate([{ transform: at(dx * .3, 0, 0), opacity: 1 }, { transform: at(dx * .8, -12 - Math.random() * 12, r * .25), opacity: 1, offset: .22 }, { transform: at(dx * 1.1 + 8, down * .5, r * .6), opacity: 1, offset: .62 }, { transform: at(dx * 1.1, down, r), opacity: 0 }], { duration: 720 + Math.random() * 480, easing: 'steps(14)', fill: 'forwards' }).onfinish = () => { e.hidden = true; }; }
  }
  function grow(button, name) {
    const p = PLANTS[name]; if (!p || button.querySelector('.sprig')) return; const e = document.createElement('i'); e.className = 'sprig sway'; e.setAttribute('aria-hidden', 'true'); e.style.setProperty('--img', 'var(--s-' + p[0] + ')'); e.style.setProperty('--w', p[1]); e.style.setProperty('--ar', p[2]); e.style.setProperty('--ox', p[3]); e.style.animationDelay = -Math.random() * 2 + 's'; button.append(e); beds.set(button, { e, p, taps: 0, down: false });
  }
  function tapped(button) {
    const box = button.getBoundingClientRect(), x = box.left + box.width / 2, bed = beds.get(button); if (!bed) { const wide = box.width; drop(x, box.top + 4, ['petal', 'petaly', 'leaf', 'petalb'], button.classList.contains('primary') || wide > 150 ? 7 : 3, wide * .8); return; }
    bed.taps++; const { e, p } = bed; drop(x, box.top - box.height * .12, Math.random() < .08 ? [...p[4], 'apple', 'ladybug'] : p[4], p[0] === 'tree' ? 2 : 3); if (still() || bed.down || !e.animate) return;
    // The tree only shakes. Every fifth tap it tips over. The small ones fall at every tap.
    if (bed.taps % p[5]) { e.animate([{ rotate: '0deg' }, { rotate: '-13deg' }, { rotate: '10deg' }, { rotate: '-5deg' }, { rotate: '0deg' }], { duration: 260, easing: 'steps(8)' }); return; }
    bed.down = true; const side = Math.random() < .5 ? -1 : 1, fly = p[0] === 'butterfly';
    e.animate(fly ? [{ translate: '0 0', opacity: 1 }, { translate: side * 16 + 'px -22px', offset: .3 }, { translate: side * 34 + 'px -14px', offset: .6 }, { translate: side * 58 + 'px -48px', opacity: 0 }] : [{ rotate: '0deg', translate: '0 0', opacity: 1 }, { rotate: side * 84 + 'deg', translate: side * 6 + 'px -3px', offset: .45 }, { rotate: side * 150 + 'deg', translate: side * 22 + 'px 44px', opacity: 0 }], { duration: fly ? 900 : 480, easing: 'steps(9)', fill: 'forwards' }).onfinish = a => { setTimeout(() => { a.target.cancel(); e.animate([{ scale: '0 0' }, { scale: '.7 .5' }, { scale: '.9 1.25' }, { scale: '1 1' }], { duration: 420, easing: 'steps(8)' }); bed.down = false; }, 650); };
  }
  function start() {
    for (const b of document.querySelectorAll('.ability')) { const s = b.querySelector('svg'); if (s) swap(s, 18).src = drawn(DRAWN[b.dataset.action]); grow(b, b.dataset.action); }
    for (const b of document.querySelectorAll('#landTop>button')) { const s = b.querySelector('svg'); if (s) swap(s, 16); }
    addEventListener('pointerdown', e => { const b = e.target.closest?.('button'); if (b && !b.disabled && !b.closest('#padEdit')) tapped(b); }, { capture: true, passive: true });
  }
  if (typeof document !== 'undefined' && document.body?.append) start();
  return { crisp, iconOf, swap, grow, tapped, drop, PLANTS };
})();
