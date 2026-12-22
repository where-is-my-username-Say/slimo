'use strict';
// The icons on the buttons: one set of plain light shapes, drawn at the size they are shown. Loads before slimo-land.js.
// The boxes and discs behind them are in slimo-pixel.css.
globalThis.SlimoPixel = (() => {
  // ------------------------------------------------------------ icons
  // Any picture at the size of a button, with smooth edges.
  function crisp(source, n = 18) { const c = document.createElement('canvas'); c.width = c.height = n * 5; const g = c.getContext('2d'); if (!g?.drawImage) return source.toDataURL?.() || ''; g.imageSmoothingQuality = 'high'; g.drawImage(source, 0, 0, c.width, c.height); return c.toDataURL(); }
  function iconOf(svg, n = 18, color = '#f3f1ea', width = 2.3) {
    const c = document.createElement('canvas'); c.width = c.height = n * 6; const g = c.getContext('2d'), box = Number((svg.getAttribute('viewBox') || '0 0 32 32').split(' ')[2]), k = n * 6 / box; g.scale(k, k); g.strokeStyle = color; g.lineWidth = width * box / 32; g.lineJoin = g.lineCap = 'round';
    for (const e of svg.children) { if (e.tagName === 'path') g.stroke(new Path2D(e.getAttribute('d'))); else if (e.tagName === 'circle') { g.beginPath(); g.arc(+e.getAttribute('cx'), +e.getAttribute('cy'), +e.getAttribute('r'), 0, 7); g.stroke(); } } return crisp(c, n);
  }
  // The fight buttons: a white shape on a board of 32 units.
  const DRAWN = {
    slap: 'M10 28C6 24 4 19 3 16C2 13 6 12 8 15L10 18V7C10 3.500 14.500 3.500 14.500 7V5C14.500 1.500 19 1.500 19 5V7C19 4 23.500 4 23.500 7.500V10C23.500 7.500 28 7.500 28 11V20C28 28 22 31 17 31C14 31 12 30 10 28Z', spit: 'M16 2C21 9 26 14 26 21A10 9.500 0 0 1 6 21C6 14 11 9 16 2Z',
    dash: 'M3 7L8 4L18 16L8 28L3 25L10 16ZM15 7L20 4L30 16L20 28L15 25L22 16Z', jump: 'M16 2L29 15L25 19L20 15V29H12V15L7 19L3 15Z', nova: 'M16 1L20 11L31 12L23 19L25.500 30L16 24L6.500 30L9 19L1 12L12 11Z'
  };
  function drawn(d, dark = '', light = '#ffffff') { const c = document.createElement('canvas'); c.width = c.height = 108; const g = c.getContext('2d'); if (!g?.stroke) return ''; const p = new Path2D(d); g.scale(2.900, 2.900); g.translate(2.600, 2.600); if (dark) { g.lineJoin = 'round'; g.lineWidth = 5; g.strokeStyle = dark; g.stroke(p); } g.fillStyle = light; g.fill(p); return c.toDataURL(); }
  function swap(svg, n, color, width) { const i = document.createElement('img'); i.className = 'ico'; i.alt = ''; i.draggable = false; i.src = iconOf(svg, n, color, width); svg.replaceWith(i); return i; }

  function start() {
    for (const b of document.querySelectorAll('.ability')) { const s = b.querySelector('svg'); if (s) swap(s, 18).src = drawn(DRAWN[b.dataset.action]); }
    for (const b of document.querySelectorAll('#landTop>button')) { const s = b.querySelector('svg'); if (s) swap(s, 16); }
  }
  if (typeof document !== 'undefined' && document.body?.append) start();
  return { crisp, iconOf, swap };
})();
