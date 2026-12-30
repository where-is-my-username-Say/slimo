'use strict';
// Photo mode and postcards. The world stands still while you are alone in it, the camera goes round your slime, and every
// place gives a postcard the first time you photograph it. Loads last. What you own is a number in save.totals, so save
// codes and the cloud keep it; the small pictures stay on this device.
globalThis.SlimoPhoto = (() => {
  const ISLE = { desert: 0xf0c070, coral: 0xff8f9e, candy: 0xffa0d8, carnival: 0xff6a5a, clock: 0xd9a44a, sky: 0x9fd4ff, dark: 0x7be08a, maestro: 0xf0d890 };
  const PLACES = [['Town', 'town', 'Slimo City', 0xffd28a], ...WORLD.zones.map(z => [z.id[0].toUpperCase() + z.id.slice(1), z.id, z.name, z.color]), ['Castle', 'castle', WORLD.castle.name, 0x9a7bff], ...WORLD.isles.filter(q => !q.giant).map(q => [q.id[0].toUpperCase() + q.id.slice(1), q.id, q.name, ISLE[q.id]]), ['Sea', 'sea', 'The Open Sea', 0x4fb3d9]].map(([key, id, name, color]) => ({ key: 'card' + key, id, name, color: '#' + color.toString(16).padStart(6, '0') }));
  const PAY = 150 * (globalThis.SlimoPace?.coins || 1), ALL = 2500 * (globalThis.SlimoPace?.coins || 1), POSES = [['smile', 'Smile'], ['wave', 'Wave'], ['cheer', 'Cheer'], ['leap', 'Leap'], ['sit', 'Sit'], ['cool', 'Cool'], ['sleepy', 'Sleepy'], ['silly', 'Silly']];
  // Each look is a flat colour laid over the picture, so what you see is what is saved, in every browser.
  const LOOKS = [['clear', 'Clear', []], ['warm', 'Warm', [['soft-light', '#ff9a3c', .5]]], ['cool', 'Cool', [['soft-light', '#3c7bff', .55]]], ['dream', 'Dream', [['screen', '#ff8fd0', .16], ['soft-light', '#b070ff', .4]]], ['old', 'Old', [['saturation', '#808080', 1], ['multiply', '#f0d3a2', .75]]]];
  const KEEP = 'slimoAlbum1', P = { mx: 0, my: 0, mz: 0, lens: 42, blur: 0, on: false, yaw: 0, pitch: .12, far: 6.4, pose: 'smile', look: 0, face: true, take: false, hp: 0, last: null, fingers: new Map(), gap: 0 };
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; return n; }, button = (text, run, cls = '') => { const b = el('button', cls, text); b.type = 'button'; b.onclick = run; return b; };
  const save = () => globalThis.SlimoSave.get(), owned = () => PLACES.filter(q => save().totals[q.key]).length;
  const placeAt = (x, z) => { const id = WORLD.castle.near(x, z, 8) ? 'castle' : globalThis.SlimoIsles.isleAt(x, z)?.id || (WORLD.sea.atSea(x, z) ? 'sea' : WORLD.home(x, z) ? 'town' : (WORLD.zoneAt(x, z) || WORLD.landAt(x, z))?.id); return PLACES.find(q => q.id === id) || PLACES[0]; };
  const album = () => { try { const v = JSON.parse(localStorage.getItem(KEEP)); return v && typeof v === 'object' ? v : {}; } catch { return {}; } };

  // ------------------------------------------------------------ what you see
  const root = el('div'), pad = el('div', 'photo-pad'), tint = el('div', 'photo-tint'), top = el('div', 'photo-top'), where = el('span', 'photo-where'), bar = el('div', 'photo-bar'), poses = el('div', 'photo-row'), looks = el('div', 'photo-row'), shut = button('Take photo', () => { P.take = true; }, 'primary photo-shut'), sheet = el('section', 'photo-sheet'), flash = el('div', 'photo-flash');
  root.id = 'photoMode'; root.hidden = tint.hidden = true; root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', 'Photo mode'); sheet.hidden = true;
  poses.setAttribute('role', 'group'); poses.setAttribute('aria-label', 'Pose'); looks.setAttribute('role', 'group'); looks.setAttribute('aria-label', 'Colours');
  for (const [id, name] of POSES) poses.append(Object.assign(button(name, () => { P.pose = id; draw(); playSound('ui'); }), { value: id }));
  for (const [i, [, name]] of LOOKS.entries()) looks.append(Object.assign(button(name, () => { P.look = i; draw(); playSound('ui'); }), { value: i }));
  const face = button('Looks at you', () => { P.face = !P.face; draw(); playSound('ui'); }), cards = button('', () => { showAlbum(); playSound('ui'); });
  const moments = button('Moments', () => { globalThis.SlimoMoments?.page(sheet, back); playSound('ui'); }); top.append(where, face, moments, cards, button('Close', () => close(), 'photo-close')); bar.append(poses, looks, shut); root.append(pad, top, bar, flash, sheet); document.body.append(tint, root); // The colours lie outside, or they could not mix with the world.
  function draw() {
    for (const b of poses.children) b.setAttribute('aria-pressed', String(b.value === P.pose)); for (const b of looks.children) b.setAttribute('aria-pressed', String(Number(b.value) === P.look)); face.setAttribute('aria-pressed', String(P.face)); moments.textContent = 'Moments ' + (globalThis.SlimoMoments?.count || 0); cards.textContent = 'Postcards ' + owned() + '/' + PLACES.length;
    tint.replaceChildren(...LOOKS[P.look][2].map(([blend, color, a]) => { const n = el('i'); n.style.cssText = `mix-blend-mode:${blend};background:${color};opacity:${a}`; return n; }));
    const p = state.p[0], q = placeAt(p.x, p.z); where.textContent = q.name + (save().totals[q.key] ? '' : ' · new postcard'); where.style.setProperty('--c', q.color);
  }

  // ------------------------------------------------------------ in and out
  function open() {
    if (P.on || mode !== 'public' || !publicRoom.id || state.p[0].hp <= 0 || activeOverlay || globalThis.SlimoCinema?.on || globalThis.SlimoLand?.busy) return false;
    resetInputs(); if (document.pointerLockElement) document.exitPointerLock?.(); if (meadowMapOpen) toggleMeadowMap(); document.body.classList.remove('menu-open');
    Object.assign(P, { mx: 0, my: 0, mz: 0, on: true, yaw: fighters[0].yaw + .35, pitch: .2, far: camera.aspect < 1 ? 11.5 : 6.6, take: false, hp: state.p[0].hp }); P.fingers.clear(); root.hidden = tint.hidden = false; sheet.hidden = true; document.body.classList.add('photo-on'); globalThis.SlimoLand.pause(true); draw(); shut.focus({ preventScroll: true }); playSound('ui'); return true;
  }
  function close(why) { if (!P.on) return; P.on = P.take = false; root.hidden = tint.hidden = true; document.body.classList.remove('photo-on'); globalThis.SlimoLand?.pause(false); view.fresh = true; resetInputs(); playSound('back'); if (typeof why === 'string') toast(why); }

  // ------------------------------------------------------------ the camera
  const spot = new T.Vector3();
  function aim(cam) {
    if (!P.on) return; const m = fighters[0], p = state.p[0]; if (mode !== 'public' || p.hp <= 0 || p.hp < P.hp - 1) return close(mode === 'public' ? 'Something hit you!' : ''); P.hp = p.hp;
    const flat = Math.cos(P.pitch) * P.far, middle = 1.0 * (p.size || 1); spot.set(m.x + P.mx + Math.sin(P.yaw) * flat, middle + P.my + Math.sin(P.pitch) * P.far + .25, m.z + P.mz + Math.cos(P.yaw) * flat); keysMove();
    let near = 1; for (const c of runCover()) { const f = segmentCircle(m.x + P.mx, m.z + P.mz, spot.x, spot.z, c.x, c.z, c.r + .3); if (f < near && lerp(middle, spot.y, f) < c.height + .3) near = f; } if (near < 1) spot.set(lerp(m.x, spot.x, Math.max(.3, near - .06)), lerp(middle, spot.y, Math.max(.3, near - .06)), lerp(m.z, spot.z, Math.max(.3, near - .06)));
    spot.y = Math.max(spot.y, SlimoHills.lift(spot.x, spot.z) + .35); for (let k = 2; k < 8; k++) { const u = k / 8, x0 = m.x + P.mx, z0 = m.z + P.mz, y = SlimoHills.lift(lerp(x0, spot.x, u), lerp(z0, spot.z, u)) + .75; if (y > lerp(middle, spot.y, u)) spot.y = middle + (y - middle) / u; } /* on a slope it looks over the hill, not into it */ cam.position.copy(spot); cam.fov = P.lens; const low = camera.aspect < 1 ? -.35 : .05; cam.lookAt(m.x + P.mx, middle + P.my + low + (P.pose === 'leap' ? .55 : 0), m.z + P.mz); cam.updateProjectionMatrix();
    if (P.face) m.tilt.rotation.y = P.yaw;
  }
  pad.addEventListener('pointerdown', e => { P.fingers.set(e.pointerId, [e.clientX, e.clientY]); P.gap = 0; try { pad.setPointerCapture(e.pointerId); } catch {} });
  pad.addEventListener('pointermove', e => {
    const was = P.fingers.get(e.pointerId); if (!was) return; const dx = e.clientX - was[0], dy = e.clientY - was[1]; P.fingers.set(e.pointerId, [e.clientX, e.clientY]);
    if (P.fingers.size > 1) { const [a, b] = [...P.fingers.values()], gap = Math.hypot(a[0] - b[0], a[1] - b[1]); move(-dx * .5, dy * .5); if (P.gap) zoom(P.gap / Math.max(1, gap)); P.gap = gap; return; }
    if (e.buttons & 2 || e.shiftKey) { move(-dx, dy); return; }
    P.yaw = (P.yaw - dx * .008) % TAU; P.pitch = clamp(P.pitch + dy * .006, -.12, 1.25);
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) pad.addEventListener(type, e => { P.fingers.delete(e.pointerId); P.gap = 0; });
  // The place you look at can be moved: two fingers, the right mouse button, or the keys you walk with. It stays near your slime.
  function move(right, up) { const k = P.far * .0022, r = right * k; P.mx = clamp(P.mx + Math.cos(P.yaw) * r, -7, 7); P.mz = clamp(P.mz - Math.sin(P.yaw) * r, -7, 7); P.my = clamp(P.my + up * k, -.8, 5); }
  const held = new Set(); function keysMove() { if (!held.size) return; const d = k => held.has(k) ? 1 : 0, x = d('KeyD') + d('ArrowRight') - d('KeyA') - d('ArrowLeft'), z = d('KeyS') + d('ArrowDown') - d('KeyW') - d('ArrowUp'), s = .06; P.mx = clamp(P.mx + (Math.cos(P.yaw) * x + Math.sin(P.yaw) * z) * s, -7, 7); P.mz = clamp(P.mz + (Math.cos(P.yaw) * z - Math.sin(P.yaw) * x) * s, -7, 7); P.my = clamp(P.my + (d('KeyE') - d('KeyQ')) * s, -.8, 5); }
  addEventListener('keyup', e => held.delete(e.code), true); pad.addEventListener('contextmenu', e => e.preventDefault());
  const slider = (name, min, max, step, key) => { const l = el('label', 'photo-slide'), i = el('input'); Object.assign(i, { type: 'range', min, max, step }); i.value = P[key]; i.oninput = () => { P[key] = Number(i.value); }; l.append(el('span', '', name), i); return l; };
  { const row = el('div', 'photo-row'); row.append(slider('Lens', 18, 85, 1, 'lens'), slider('Blur behind', 0, 1, .05, 'blur')); poses.before(row); }
  const zoom = k => { P.far = clamp(P.far * k, 3.2, 17); }; pad.addEventListener('wheel', e => { zoom(1 + Math.sign(e.deltaY) * .09); e.preventDefault(); }, { passive: false });

  // ------------------------------------------------------------ the picture. Called right after a frame is drawn, the only moment it can be read.
  function develop() {
    if (!P.take) return; P.take = false; const p = state.p[0], q = placeAt(p.x, p.z), from = renderer.domElement, k = Math.min(1, 1600 / Math.max(from.width, from.height)), w = Math.round(from.width * k), h = Math.round(from.height * k), unit = Math.max(3, Math.round(Math.min(w, h) / 110)), edge = unit * 4, foot = unit * 15, c = el('canvas'), g = c.getContext('2d');
    c.width = w + edge * 2; c.height = h + edge + foot; g.fillStyle = '#fff6e0'; g.fillRect(0, 0, c.width, c.height); g.drawImage(from, edge, edge, w, h);
    for (const [blend, color, a] of LOOKS[P.look][2]) { g.globalCompositeOperation = blend; g.globalAlpha = a; g.fillStyle = color; g.fillRect(edge, edge, w, h); } g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
    // The frame: a pixel line, the name of the place, and a stamp.
    g.fillStyle = '#12141f'; for (const [x, y, a, b] of [[edge - unit, edge - unit, w + unit * 2, unit], [edge - unit, edge + h, w + unit * 2, unit], [edge - unit, edge, unit, h], [edge + w, edge, unit, h]]) g.fillRect(x, y, a, b);
    const mid = edge + h + foot / 2 + unit * .6, stamp = unit * 9; g.textBaseline = 'middle'; let size = unit * 7; const room = w - stamp - unit * 4; do { g.font = size + 'px "Slimo Sans", sans-serif'; size -= 1; } while (g.measureText(q.name).width > room * .66 && size > 8); g.fillText(q.name, edge, mid); const past = g.measureText(q.name).width + unit * 5; g.font = Math.round(unit * 4) + 'px "Slimo Sans", sans-serif'; g.fillStyle = '#8a7a5c'; g.fillText('SLIMO', edge + past, mid);
    g.fillStyle = q.color; g.fillRect(edge + w - stamp, mid - stamp / 2, stamp, stamp); g.fillStyle = palette[p.color] ? '#' + palette[p.color].body.toString(16).padStart(6, '0') : '#59c9a8'; const s = stamp / 9; for (const [x, y, a, b] of [[2, 5, 5, 2], [2.5, 3, 4, 2], [3.5, 2, 2, 1]]) g.fillRect(edge + w - stamp + x * s, mid - stamp / 2 + y * s, a * s, b * s); g.fillStyle = '#12141f'; for (const x of [3.3, 5.2]) g.fillRect(edge + w - stamp + x * s, mid - stamp / 2 + 4 * s, s * .6, s);
    if (!settings.reduced) { flash.classList.remove('go'); void flash.offsetWidth; flash.classList.add('go'); } playSound('ping'); vibrate('light'); collect(q, c); P.last = { canvas: c, name: q.name }; showPhoto(q);
  }
  function collect(q, picture) {
    globalThis.SlimoLand?.goalStep('photo');
    const list = album(), s = save(), small = el('canvas'); small.width = 240; small.height = 150; const k = Math.max(240 / picture.width, 150 / picture.height), g = small.getContext('2d'); g.drawImage(picture, (240 - picture.width * k) / 2, (150 - picture.height * k) / 2, picture.width * k, picture.height * k); list[q.id] = small.toDataURL('image/jpeg', .72); try { localStorage.setItem(KEEP, JSON.stringify(list)); } catch {} // No room: the postcard still counts.
    P.prize = ''; if (!s.totals[q.key]) { s.coins += PAY; s.totals[q.key] = 1; P.prize = 'New postcard! +' + PAY + ' coins'; if (owned() === PLACES.length && !s.totals.cardAll) { s.totals.cardAll = 1; s.coins += ALL; P.prize = 'All ' + PLACES.length + ' postcards! +' + (PAY + ALL).toLocaleString('en') + ' coins'; playSound('victory'); } else playSound('upgrade'); globalThis.SlimoSave.store(); }
  }
  const fileOf = () => new Promise(done => P.last.canvas.toBlob(done, 'image/png')), nameOf = () => 'Slimo ' + P.last.name + '.png';
  async function keep() { const blob = await fileOf(); if (!blob) return toast('This picture could not be saved.'); const a = el('a'), url = URL.createObjectURL(blob); a.href = url; a.download = nameOf(); a.click(); setTimeout(() => URL.revokeObjectURL(url), 30000); }
  async function share() { const blob = await fileOf(), files = blob && [new File([blob], nameOf(), { type: 'image/png' })]; try { await navigator.share({ files, title: 'Slimo' }); } catch (e) { if (e?.name !== 'AbortError') toast('Sharing did not work. Use Save instead.'); } }
  const back = () => { sheet.hidden = true; draw(); shut.focus({ preventScroll: true }); };
  function showPhoto() {
    const img = el('img'), row = el('div', 'photo-row'); img.alt = 'Your photo of ' + P.last.name; img.src = P.last.canvas.toDataURL('image/jpeg', .92); row.append(button('Save', keep, 'primary')); let can = false; try { can = !!navigator.canShare?.({ files: [new File([''], 'a.png', { type: 'image/png' })] }); } catch {} if (can) row.append(button('Share', share)); row.append(button('Take another', back));
    sheet.className = 'photo-sheet one'; sheet.replaceChildren(img, el('p', 'photo-prize', P.prize || ''), row); sheet.hidden = false; row.firstChild.focus({ preventScroll: true });
  }
  function showAlbum() {
    const list = album(), grid = el('div', 'photo-grid'); for (const q of PLACES) { const has = !!save().totals[q.key], d = el('figure', has ? 'has' : ''); d.style.setProperty('--c', q.color); if (has && typeof list[q.id] === 'string' && list[q.id].startsWith('data:image/jpeg')) { const img = el('img'); img.src = list[q.id]; img.alt = ''; d.append(img); } else d.append(el('b', '', has ? '✓' : '?')); d.append(el('figcaption', '', q.name)); grid.append(d); }
    const all = !!save().totals.cardAll; sheet.className = 'photo-sheet'; sheet.replaceChildren(el('h2', '', 'Postcards'), el('p', '', all ? 'You have been everywhere. New photos replace the old ones.' : 'Take a photo in every place. ' + PAY + ' coins each, and ' + ALL.toLocaleString('en') + ' more for all of them.'), grid, button('Back', back, 'primary')); sheet.hidden = false; sheet.lastChild.focus({ preventScroll: true });
  }
  $('photoOpen').onclick = () => { if (!open()) toast('Not right now.'); };
  addEventListener('keydown', e => {
    if (!P.on) { if (e.code === 'KeyP' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && mode === 'public' && $('quickChatBar').hidden && !e.target.matches?.('input, textarea, select')) { if (open()) e.preventDefault(); } return; }
    if (e.key === 'Escape') { sheet.hidden ? close() : back(); e.preventDefault(); } if (sheet.hidden && !e.target.matches?.('input')) held.add(e.code); if (e.key !== 'Tab') e.stopImmediatePropagation(); // The game does not hear keys now.
  }, true);

  // ------------------------------------------------------------ your slime on the first screen likes to be poked
  const TRICKS = ['giggle', 'hop', 'wiggle', 'spin']; let poke = 0;
  addEventListener('pointerdown', e => { // The menu lies over the picture, so this listens everywhere and leaves out everything you can press.
    if (mode !== 'lobby' || activeOverlay || e.button || $('lobby').dataset.view === 'road' || e.target.closest?.('button, input, a, select, .overlay, .solo-view > *, .lobby-content')) return; const m = fighters[0], a = project(m.x, 1.1, m.z), b = project(m.x, 2.2, m.z); if (!a || !b || Math.hypot(e.clientX - a.x, e.clientY - a.y) > Math.abs(a.y - b.y) * 1.5) return;
    unlockAudio(); SlimoActing.play(m, TRICKS[poke++ % TRICKS.length], worldTime); SlimoMotion.kick(m, (a.x - e.clientX) / 60, -.6, 1.1); playSound(poke % 4 ? 'boing' : 'splat'); vibrate('light');
  });
  return { open, close, aim, develop, PLACES, placeAt, get on() { return P.on; }, get pose() { return P.on ? P.pose : ''; }, get lens() { return P.on && P.blur > 0 ? [Math.hypot(camera.position.x - fighters[0].x, camera.position.z - fighters[0].z), P.blur * 1.1] : null; }, get state() { return P; } };
})();
