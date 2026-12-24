'use strict';
// WANTED. After a good slap chain (slimo-chain.js) your face hangs on the lamp posts of Slimo City, and the reward grows with your record.
globalThis.SlimoWanted = (() => {
  const FROM = 6, SPOTS = [[-5, 24.8], [5, -24.8], [26.6, 8], [-26.6, -8], [34, -4.3], [46, 4.3], [4.3, 44], [-4.3, -44], [-46, -4.3], [12, 26.4]];
  const REWARDS = [[6, 'One bun', 'A bit cheeky.'], [10, 'Two buns', 'Do not turn your cheek.'], [15, 'A whole cake', 'Slaps first, says sorry never.'], [20, 'A cake and a hen', 'Hide your hats.'], [30, 'The Mayor’s hat', 'We are honestly impressed.']], rewardOf = n => REWARDS.filter(r => r[0] <= n).pop();
  if (typeof document === 'undefined' || typeof THREE === 'undefined') return { FROM, SPOTS, rewardOf };
  const T = THREE, P = { root: null, sheet: null, map: null, key: '', next: 0 };
  function build() {
    P.sheet = document.createElement('canvas'); P.sheet.width = 300; P.sheet.height = 400; P.map = new T.CanvasTexture(P.sheet); P.map.encoding = T.sRGBEncoding; P.map.anisotropy = 4;
    const mat = new T.MeshStandardMaterial({ map: P.map, roughness: .95, metalness: 0 }), geo = new T.PlaneGeometry(.92, 1.22, 5, 5), at = geo.attributes.position; for (let i = 0; i < at.count; i++) { const x = at.getX(i) / .46, y = at.getY(i) / .61; at.setZ(i, (Math.abs(x) > .9 && y < -.9 ? .10 : 0) + x * x * .025); } geo.computeVertexNormals(); // The lower corners curl.
    P.root = new T.Group(); for (const [x, z] of SPOTS) { const yaw = Math.abs(x) < 4.5 ? 0 : Math.abs(z) < 4.5 ? Math.PI / 2 : Math.atan2(-x, -z), y = (globalThis.SlimoHills?.at(x, z) || 0) + 1.42; for (const e of [0, Math.PI]) { const m = new T.Mesh(geo, mat), a = yaw + e; m.position.set(x + Math.sin(a) * .14, y, z + Math.cos(a) * .14); m.rotation.set(0, a, e ? -.025 : .03); m.userData.moves = true; m.receiveShadow = true; P.root.add(m); } } groveRoot.add(P.root);
  }
  function paint(n, look) {
    const c = P.sheet.getContext('2d'), W = 300, H = 400, [, prize, warn] = rewardOf(n), INK = '#3a2616'; let seed = 9; const roll = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; }, words = (t, y, font, fit = 262, color = INK) => { c.fillStyle = color; c.font = font; const w = c.measureText(t).width; c.save(); c.translate(W / 2, y); if (w > fit) c.scale(fit / w, 1); c.fillText(t, 0, 0); c.restore(); };
    c.fillStyle = '#dcc391'; c.fillRect(0, 0, W, H); for (let i = 0; i < 60; i++) { c.fillStyle = `rgba(${i % 2 ? '120,80,35' : '255,240,200'},${.04 + roll() * .06})`; c.beginPath(); c.ellipse(roll() * W, roll() * H, 8 + roll() * 60, 6 + roll() * 40, roll() * 3, 0, 7); c.fill(); }
    c.strokeStyle = INK; c.lineWidth = 3; c.strokeRect(13, 13, W - 26, H - 26); c.lineWidth = 1.2; c.strokeRect(19, 19, W - 38, H - 38); c.textAlign = 'center'; words('WANTED', 66, '700 54px "Slimo Wide",Georgia,serif'); words('for slapping ' + n + ' people in a row', 92, '600 18px "Slimo Text",sans-serif', 240);
    c.fillStyle = '#c9ab74'; c.fillRect(58, 106, 184, 172); c.strokeRect(58, 106, 184, 172); words('Reward: ' + prize, 312, '700 27px "Slimo Wide",Georgia,serif', 250, '#8a2c1c'); words(warn, 340, 'italic 600 17px "Slimo Text",sans-serif', 244); words('The Watch of Slimo City', 370, '600 15px "Slimo Text",sans-serif', 240);
    c.fillStyle = '#5a5048'; for (const [x, y] of [[10, 10], [W - 10, 10]]) { c.beginPath(); c.arc(x, y, 4, 0, 7); c.fill(); } P.map.needsUpdate = true;
    const svg = SlimoWardrobe.portrait(look.skin, look.hat, { angry: true }).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="276" height="360" '), img = new Image(), key = P.key; img.onload = () => { if (key !== P.key) return; c.save(); c.beginPath(); c.rect(60, 108, 180, 168); c.clip(); c.filter = 'sepia(.35) saturate(.85)'; c.drawImage(img, 76, 92, 148, 193); c.restore(); P.map.needsUpdate = true; }; img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }
  // Now and then: is there something to hang up, or a better record?
  function frame(dt, me) {
    if ((P.next -= dt) > 0) return; P.next = .8; const s = globalThis.SlimoSave?.get(), n = s?.world.chain || 0, on = n >= FROM && globalThis.SlimoWorld.home(me.x, me.z, 20); if (!on) { if (P.root) P.root.visible = false; return; }
    if (!P.root) build(); P.root.visible = true; const look = { skin: typeof s.look.skin === 'number' ? s.look.skin : 0, hat: s.look.hat }, key = n + ' ' + look.skin + ' ' + look.hat; if (key === P.key) return; P.key = key; if (document.fonts?.load) Promise.all(['700 54px "Slimo Wide"', '600 18px "Slimo Text"'].map(f => document.fonts.load(f))).finally(() => { if (P.key === key) paint(n, look); }); else paint(n, look);
  }
  return { FROM, SPOTS, rewardOf, frame, P };
})();
