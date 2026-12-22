'use strict';
// Only used inside the Android app (app/build-apk.py packs it). The app serves these files itself, so solo
// play works with no connection. Online play opens the website, because Google
// does not allow its sign-in inside an app's web view.
(() => {
  const native = globalThis.SlimoNative, site = 'https://slimo-ten.vercel.app/';
  // The app is already full screen.
  fullscreen = async () => {};
  const css = document.createElement('style');
  css.textContent = '#fs,#signInChip,#rotateFull{display:none!important}';
  document.head.append(css);
  $('goOnline').setAttribute('aria-label', 'Online. Opens in your browser');
  $('goOnline').onclick = () => native?.open(site);
  // ---- The app brings itself up to date: only files that changed are fetched, kept in the app's own store, and started by boot.html.
  const store = run => new Promise((ok, no) => { const r = indexedDB.open('slimo-app', 1); r.onupgradeneeded = () => r.result.createObjectStore('files'); r.onerror = () => no(r.error); r.onsuccess = () => { const t = r.result.transaction('files', 'readwrite'), q = run(t.objectStore('files')); t.oncomplete = () => { r.result.close(); ok(q?.result); }; t.onerror = t.onabort = () => { r.result.close(); no(t.error); }; }; });
  const sum = async buf => [...new Uint8Array(await crypto.subtle.digest('SHA-256', buf))].slice(0, 8).map(b => b.toString(16).padStart(2, '0')).join('');
  let busy = null;
  globalThis.SlimoSelf = { update(tell = () => {}) { return busy ||= (async () => {
    const packed = await fetch('./app-files.json').then(r => r.json()), next = await fetch(site + 'app-files.json?t=' + Date.now(), { cache: 'no-store' }).then(r => { if (!r.ok) throw Error('list'); return r.json(); });
    if (!next || typeof next.files !== 'object' || !/^[\d.]{1,12}$/.test(next.name) || !next.files['app/game.html']) throw Error('list');
    const have = new Set(await store(s => s.getAllKeys())), need = Object.entries(next.files).filter(([path, hash]) => /^[\w./-]+$/.test(path) && packed.files[path] !== hash && !have.has(hash)); let done = 0;
    const work = async () => { for (let q; (q = need.shift());) { const [path, hash] = q, all = done + need.length + 1, buf = await fetch(site + path + '?v=' + hash).then(r => { if (!r.ok) throw Error(path); return r.arrayBuffer(); }); if (await sum(buf) !== hash) throw Error('changed ' + path); const type = path.endsWith('.js') ? 'text/javascript' : path.endsWith('.css') ? 'text/css' : path.endsWith('.mp3') ? 'audio/mpeg' : 'text/html'; await store(s => s.put(new Blob([buf], { type }), hash)); done++; tell(Math.min(.99, done / all)); } }, total = need.length;
    tell(0); void total; await Promise.all([work(), work(), work(), work()]); const keep = new Set(Object.values(next.files)); await store(s => { for (const k of have) if (k !== 'pack' && !keep.has(k)) s.delete(k); return s.put(next, 'pack'); }); localStorage.removeItem('slimo-app-tries'); tell(1); return next.name;
  })().finally(() => { busy = null; }); }, restart() { location.replace('./index.html'); } };
  // It started and ran for a while: this version is good.
  setTimeout(() => { try { localStorage.removeItem('slimo-app-tries'); } catch {} }, 6000);
  // Music loops reliably from memory, not from a streamed reply.
  if (globalThis.SlimoPack) for (const [k, v] of Object.entries(AUDIO_FILES)) { const u = SlimoPack.urls[v.replace('./', '')]; if (u) AUDIO_FILES[k] = u; }
  for (const name of [lobbyTrack, ...fightTracks]) fetch(AUDIO_FILES[name]).then(r => r.blob()).then(blob => {
    AUDIO_FILES[name] = URL.createObjectURL(blob);
    const playing = audio?.tracks.get(name);
    if (playing && playing.track.paused) { playing.track.src = AUDIO_FILES[name]; playing.retryAt = 0; }
  }).catch(() => {});
  // Android back button: close what is open, then leave the fight, then go home.
  let leaveAt = -Infinity;
  globalThis.SlimoBack = () => {
    if (!$('accountGate').hidden) { $('accountGate').hidden = true; return; }
    if (globalThis.SlimoSeaUI?.Q.open) { SlimoSeaUI.close(); return; }
    if (activeOverlay) { if (activeOverlay === 'buildOverlay') finishBuild(false); else closeOverlay(); return; }
    if (SlimoLand.busy) { SlimoLand.closeShop(); SlimoLand.closeTree(); SlimoBag.close(); return; }
    if (!$('landInvite').hidden) { $('landInvite').hidden = true; return; }
    if (meadowMapOpen) { meadowMapOpen = false; return; }
    if (mode !== 'lobby' || pending) {
      if (state.phase === 'over' || pending || performance.now() - leaveAt < 2400) { leave(); return; }
      leaveAt = performance.now(); toast(mode === 'public' ? 'Press back again to leave the world' : 'Press back again to leave the fight'); return;
    }
    if ($('lobby').dataset.view !== 'home') { $('homeBack').click(); return; }
    native?.hide();
  };
})();
