'use strict';
// Great moments, kept by themselves: a boss that falls, a hit like never before, a goal, something found, a flight nobody planned. As a short clip where
// the device can do it, as a picture everywhere else. They stay in this browser until it is closed: nobody else sees one unless you save or share it.
// slimo-game.js calls develop() right after a frame is drawn. slimo-photo.js opens the page. Loads after slimo-deeds-ui.js.
globalThis.SlimoMoments = (() => {
  // ------------------------------------------------------------ what is worth keeping. Pure, so a test can play it.
  // Every moment has a weight. After one there is a pause, but a much better one may come in between; the list keeps the best and newest.
  const MOST = 8, PAUSE = 22, AFTER = 2.4, LONG = 9; function worth(last, now, weight) { return !last || now - last.t > PAUSE || weight > last.w * 1.6 && now - last.t > 4; }
  function trim(list) { if (list.length <= MOST) return []; const l = [...list].sort((a, b) => (b.kept ? 99 : b.w) - (a.kept ? 99 : a.w) || b.t - a.t); return l.slice(MOST); }
  // A hit counts when it is far over everything before it, and the hits before were enough to know.
  function big(m, n) { m.n = (m.n || 0) + 1; const was = m.top || 0; if (n > was) m.top = n; return m.n > 25 && n > was * 1.25; }
  if (typeof document === 'undefined') return Object.freeze({ worth, trim, big, MOST, PAUSE, AFTER, LONG });

  const M = { list: [], last: null, hits: {}, rec: [], canvas: null, at: 0, want: null, slow: 0, off: false, high: 0, tap: null }, coarseNow = typeof coarse !== 'undefined' && coarse, now = () => performance.now() / 1000;
  const kind = ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm', 'video/mp4'].find(t => globalThis.MediaRecorder?.isTypeSupported?.(t)) || '', can = !!kind && !!HTMLCanvasElement.prototype.captureStream;
  // 0 off, 1 pictures, 2 clips.
  const how = () => { const v = settings.moments ?? (coarseNow ? 1 : 2); return v === 2 && (!can || M.off) ? 1 : v; }, playing = () => mode === 'public' && !!publicRoom.id && !activeOverlay && !globalThis.SlimoCinema?.on && !globalThis.SlimoPhoto?.on && !document.hidden;
  // ------------------------------------------------------------ the tape: two recorders take turns, so there are always at least nine seconds from before
  function canvasOf() { const from = renderer.domElement, k = Math.min(1, 960 / Math.max(from.width, from.height)), w = Math.max(2, Math.round(from.width * k / 2) * 2), h = Math.max(2, Math.round(from.height * k / 2) * 2); if (!M.canvas) { M.canvas = document.createElement('canvas'); M.pen = M.canvas.getContext('2d', { alpha: false }); } if (M.canvas.width !== w || M.canvas.height !== h) { M.canvas.width = w; M.canvas.height = h; stop(); } return M.canvas; }
  function sound() { try { if (typeof audio === 'undefined' || !audio?.ctx || !audio.master) return []; if (!M.tap || M.tap.context !== audio.ctx) { M.tap = audio.ctx.createMediaStreamDestination(); audio.master.connect(M.tap); } return M.tap.stream.getAudioTracks(); } catch { return []; } }
  function start() { try { M.stream ||= canvasOf().captureStream(30); const s = new MediaStream([...M.stream.getVideoTracks(), ...sound()]), r = new MediaRecorder(s, { mimeType: kind, videoBitsPerSecond: 4.2e6 }), q = { r, parts: [], from: now(), keep: null }; r.ondataavailable = e => { if (e.data.size) q.parts.push(e.data); }; r.onstop = () => { if (q.keep) add({ ...q.keep, blob: new Blob(q.parts, { type: kind.split(';')[0] }), long: now() - q.from }); q.parts = []; }; r.onerror = () => { M.off = true; stop(); }; r.start(); M.rec.push(q); } catch { M.off = true; stop(); } }
  function stop(keepOnly) { for (const q of [...M.rec]) if (!keepOnly || !q.keep) { M.rec.splice(M.rec.indexOf(q), 1); try { if (q.r.state !== 'inactive') q.r.stop(); } catch {} } if (!M.rec.length && M.stream) { for (const t of M.stream.getVideoTracks()) t.stop(); M.stream = null; } }
  function tape(t) {
    const free = M.rec.filter(q => !q.keep); if (!free.length || t - free.at(-1).from > LONG && free.length < 2) start(); if (free.length > 1 && t - free[0].from > LONG * 2) { const q = free[0]; M.rec.splice(M.rec.indexOf(q), 1); try { q.r.stop(); } catch {} } for (const q of M.rec) if (q.keep && t > q.keep.until) { M.rec.splice(M.rec.indexOf(q), 1); try { q.r.stop(); } catch {} }
  }
  // ------------------------------------------------------------ once a frame, while the picture is still there
  let was = 0; function develop() {
    const t = now(), dt = t - was; was = t; if (how() === 0 || !playing()) { if (M.rec.length && !M.rec.some(q => q.keep)) stop(); return; } watch();
    if (how() === 2) { // The tape costs something. When the game gets slow while it runs, it gives up by itself and keeps pictures instead.
      M.slow = dt > .030 && dt < .5 ? M.slow + dt : Math.max(0, M.slow - dt * .5); if (M.slow > 9) { M.off = true; stop(); return; } if (t - M.at > .031) { M.at = t; const c = canvasOf(); M.pen.drawImage(renderer.domElement, 0, 0, c.width, c.height); tape(t); } }
    if (M.want && t > M.want.at) { const w = M.want; M.want = null; if (how() === 1) { const c = document.createElement('canvas'), from = renderer.domElement, k = Math.min(1, 1280 / Math.max(from.width, from.height)); c.width = Math.round(from.width * k); c.height = Math.round(from.height * k); c.getContext('2d').drawImage(from, 0, 0, c.width, c.height); c.toBlob(blob => { if (blob) add({ ...w, blob, still: true }); }, 'image/jpeg', .9); } }
  }
  function mark(text, weight = 1, wait = .12) { const t = now(); if (how() === 0 || !playing() || !worth(M.last, t, weight)) return false; M.last = { t, w: weight }; const m = { text, w: weight, t, at: t + wait, until: t + AFTER, place: globalThis.SlimoPhoto?.placeAt(state.p[0].x, state.p[0].z)?.name || '' }; if (how() === 2) { const q = M.rec.find(q => !q.keep); if (q) { q.keep = m; return true; } } M.want = m; return true; }
  function add(m) { m.url = URL.createObjectURL(m.blob); M.list.push(m); for (const old of trim(M.list)) { M.list.splice(M.list.indexOf(old), 1); URL.revokeObjectURL(old.url); } if (!M.told && !SAVE().totals.moments) { M.told = true; SAVE().totals.moments = 1; toast('Kept a great moment. It waits in Photo, under Moments.'); } }
  const SAVE = () => globalThis.SlimoSave.get();
  // ------------------------------------------------------------ who notices them. Some are told by the world, some are only seen.
  function fx(e) { const own = e.i === publicRoom.id; if (e.type === 'mdie' && e.rank === 'boss' && Math.hypot(e.x - state.p[0].x, e.z - state.p[0].z) < 60) mark(R().kinds[e.kind]?.name + ' falls', 5, .5); else if (e.type === 'mhit' && own && e.n > 0 && big(M.hits, e.n)) mark('A hit of ' + Math.round(e.n).toLocaleString('en'), 2); else if (e.type === 'ballgoal' && e.id === publicRoom.id && !e.own) mark('Goal!', 3, .3); }
  const R = () => globalThis.SlimoRealm; function watch() { const p = state.p[0], up = p.boat || globalThis.SlimoJetUI?.U.mine ? 0 : p.air || 0; if (up > 9 && M.high <= 9) mark('Higher than planned', 1.5, .4); M.high = up; }

  // ------------------------------------------------------------ the page
  const el = (t, c = '', s = '') => { const n = document.createElement(t); if (c) n.className = c; if (s) n.textContent = s; return n; }, btn = (s, run, c = '') => { const b = el('button', c, s); b.type = 'button'; b.onclick = run; return b; }, ext = m => m.still ? 'jpg' : m.blob.type.includes('mp4') ? 'mp4' : 'webm', name = m => 'Slimo - ' + m.text.replace(/[^\p{L}\p{N} ,-]/gu, '') + '.' + ext(m);
  function save(m) { const a = el('a'); a.href = m.url; a.download = name(m); a.click(); m.kept = true; } async function share(m) { try { await navigator.share({ files: [new File([m.blob], name(m), { type: m.blob.type })], title: 'Slimo: ' + m.text }); m.kept = true; } catch (e) { if (e?.name !== 'AbortError') toast('Sharing did not work. Use Save instead.'); } }
  function page(sheet, back) {
    const grid = el('div', 'moment-list'), list = [...M.list].reverse(); let shares = false; try { shares = !!navigator.canShare?.({ files: [new File([''], 'a.jpg', { type: 'image/jpeg' })] }); } catch {}
    for (const m of list) { const d = el('figure', 'moment'), v = m.still ? el('img') : el('video'), row = el('div', 'photo-row'); v.src = m.url; if (m.still) v.alt = m.text; else { v.controls = true; v.playsInline = true; v.loop = true; v.preload = 'metadata'; } row.append(btn('Save', () => save(m), 'primary')); if (shares) row.append(btn('Share', () => share(m))); row.append(btn('Delete', () => { M.list.splice(M.list.indexOf(m), 1); URL.revokeObjectURL(m.url); page(sheet, back); })); const cap = el('figcaption', '', m.text + (m.place ? ' · ' + m.place : '')); d.append(v, cap, row); grid.append(d); }
    const words = how() === 0 ? 'This is switched off. You find it in Settings, under Picture.' : list.length ? 'They stay here until you close the game. Nobody sees them unless you share them.' : 'Bosses that fall, great hits, goals and wild flights are kept here by themselves' + (how() === 2 ? ', as short clips.' : ', as pictures.'); sheet.className = 'photo-sheet'; sheet.replaceChildren(el('h2', '', 'Moments'), el('p', '', words), grid, btn('Back', back, 'primary')); sheet.hidden = false; sheet.lastChild.focus({ preventScroll: true });
  }
  addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
  const css = el('style'); css.textContent = '.moment-list{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:12px;width:100%}.moment{margin:0;padding:8px;border-radius:10px;background:#ffffff12}.moment :is(img,video){display:block;width:100%;border-radius:6px;background:#000}.moment figcaption{padding:7px 2px;font-weight:600}'; document.head.append(css);
  return Object.freeze({ worth, trim, big, MOST, PAUSE, AFTER, LONG, M, develop, mark, fx, page, how, can, get count() { return M.list.length; } });
})();
if (typeof module === 'object') module.exports = globalThis.SlimoMoments;
