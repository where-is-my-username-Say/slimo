'use strict';
// The whole screen, and the game as an app. A button brings the full screen back whenever it is gone: in the bar at the top of the world and
// on the home screen. Where a browser can install the game, there is a button for it; where it cannot say so itself (Safari), a small card
// shows the way. An iPhone gives a web page no full screen at all: there the game has to be on the home screen. Loads after slimo-pc.js.
globalThis.SlimoScreen = (() => {
  const doc = document, page = doc.documentElement, ua = navigator.userAgent, shell = !!doc.querySelector('script[src*="slimo-app.js"]'), apple = /iPhone|iPod/.test(ua), pad = /iPad/.test(ua) || /Macintosh/.test(ua) && navigator.maxTouchPoints > 1, safari = /Safari\//.test(ua) && !/Chrome|Chromium|CriOS|FxiOS|EdgiOS|Android/.test(ua);
  const el = (tag, cls = '', text) => { const n = doc.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; return n; }, shows = q => { try { return matchMedia('(display-mode: ' + q + ')').matches; } catch { return false; } };
  const asApp = () => shell || navigator.standalone === true || shows('standalone') || shows('fullscreen') && !element() || shows('minimal-ui') || shows('window-controls-overlay'), element = () => doc.fullscreenElement || doc.webkitFullscreenElement || null;
  const can = () => !!(page.requestFullscreen || page.webkitRequestFullscreen) && (doc.fullscreenEnabled ?? doc.webkitFullscreenEnabled ?? true) !== false;
  // F11 fills the screen too, but tells nobody. Then the window is as big as the screen.
  const full = () => !!element() || shows('fullscreen') || !coarse && innerWidth >= screen.width - 1 && innerHeight >= screen.height - 1;
  async function enter() {
    if (!element() && can()) { const run = page.requestFullscreen ? page.requestFullscreen({ navigationUI: 'hide' }) : page.webkitRequestFullscreen(); await run; }
    // Esc opens menus here. Where the browser lets us, a short press no longer throws you out of the full screen; holding it still does.
    if (element() && !coarse) navigator.keyboard?.lock?.(['Escape']).catch(() => {}); if (element() && screen.orientation?.lock && coarse) await screen.orientation.lock('landscape').catch(() => {});
  }
  async function leave() { navigator.keyboard?.unlock?.(); const out = doc.exitFullscreen || doc.webkitExitFullscreen; if (element() && out) await out.call(doc); }
  const quiet = run => run().catch(() => {});

  // ------------------------------------------------------------ the buttons
  const ART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/></svg>', GET = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11M7.500 11l4.500 4.500L16.500 11M5 20h14"/></svg>';
  const press = () => { if (can()) quiet(enter); else card(); }, make = (id, art, name, run) => { const b = el('button', 'screen-btn'); b.id = id; b.type = 'button'; b.innerHTML = art; b.append(el('span', '', name)); b.setAttribute('aria-label', name); b.title = name; b.onclick = e => { e.stopPropagation(); run(); b.blur(); }; b.hidden = true; return b; };
  const world = make('landFull', ART, 'Full screen', press), home = make('homeFull', ART, 'Full screen', press), get = make('homeInstall', GET, 'Install', install); $('landTop')?.prepend(world); $('homeSettings')?.before(get, home);
  let offer = null, done = false; addEventListener('beforeinstallprompt', e => { e.preventDefault(); offer = e; refresh(); }); addEventListener('appinstalled', () => { offer = null; done = true; refresh(); toast('Slimo is on your device now. Open it from there.'); });
  // Chrome and Edge ask by themselves once the button is pressed. Safari has its own way, on every device.
  async function install() { if (offer) { const q = offer; offer = null; q.prompt(); const r = await q.userChoice.catch(() => null); if (r?.outcome !== 'accepted') offer = q; refresh(); } else card(); }
  const wayIn = () => !!offer || apple || pad || safari;
  function refresh() { const app = asApp(), show = !full() && !shell && (can() ? !(app && !coarse && shows('fullscreen')) : apple && !app); world.hidden = home.hidden = !show; get.hidden = app || done || !wayIn(); doc.body.classList.toggle('not-full', show); }

  // ------------------------------------------------------------ the card that shows how
  const SHARE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V3M8 7l4-4 4 4M7 11H5v10h14V11h-2"/></svg>'; let sheet = null;
  function card() {
    if (sheet) return; const mac = !apple && !pad && safari, steps = mac ? [['', 'Click File in the bar at the top'], ['', 'Choose Add to Dock']] : apple || pad ? [[SHARE, 'Tap Share' + (apple ? ' (maybe behind the three dots)' : '')], ['', 'Choose Add to Home Screen'], ['', 'Open Slimo from there']] : [['', 'Open the menu of your browser'], ['', 'Choose Install, or Add to Home screen']];
    sheet = el('div', 'screen-card'); sheet.setAttribute('role', 'dialog'); sheet.setAttribute('aria-label', 'Play full screen'); const box = el('div'), list = el('ol'); for (const [art, text] of steps) { const li = el('li'); li.append(el('span', '', text)); if (art) li.insertAdjacentHTML('beforeend', art); list.append(li); }
    const save = globalThis.SlimoSave?.code ? el('p', 'fine', '') : null, ok = el('button', 'primary', 'Got it'); ok.type = 'button'; ok.onclick = shut; box.append(el('h2', '', apple ? 'Full screen on iPhone' : 'Slimo as an app'), el('p', '', apple ? 'Safari keeps its bars on every website. From your home screen the game gets the whole screen.' : 'It opens in its own window, without the bars of the browser.'), list, ...(save ? [save] : []), ok); sheet.append(box); sheet.onclick = e => { if (e.target === sheet) shut(); }; doc.body.append(sheet); ok.focus({ preventScroll: true });
  }
  function shut() { sheet?.remove(); sheet = null; } addEventListener('keydown', e => { if (sheet && e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); shut(); } }, true);

  // F11 as our own full screen: the page knows about it, and Esc stays a key of the game.
  addEventListener('keydown', e => { if (e.key !== 'F11' || coarse || !can() || e.repeat) return; if (!element() && full()) return; e.preventDefault(); quiet(element() ? leave : enter); });
  let late = 0, was = full(); const changed = () => { refresh(); clearTimeout(late); late = setTimeout(() => { refresh(); const now = full(); if (now !== was) { was = now; globalThis.SlimoPC?.again?.(); } }, 350); }; for (const n of ['fullscreenchange', 'webkitfullscreenchange']) doc.addEventListener(n, changed); addEventListener('resize', changed); addEventListener('focus', changed); doc.addEventListener('visibilitychange', changed); refresh();
  // Everything is fetched once and kept (sw.js). The little line with the version says how far it is.
  if (!shell && 'serviceWorker' in navigator && (location.protocol === 'https:' || globalThis.SLIMO_KEEP)) addEventListener('load', () => navigator.serviceWorker.register('/sw.js').then(async () => {
    const reg = await navigator.serviceWorker.ready, ask = () => (navigator.serviceWorker.controller || reg.active)?.postMessage('all'); void navigator.storage?.persist?.().catch(() => {}); let tries = 0; navigator.serviceWorker.addEventListener('message', e => { const q = e.data; if (!q || !('files' in q)) return; const full = q.of && q.files >= q.of; globalThis.SlimoUpdate?.kept(full ? 1 : q.of ? q.files / q.of : 0, q.end); if (q.end && !full && tries++ < 5) setTimeout(ask, 15000 * tries); }); setTimeout(ask, 3500);
  }).catch(() => {}));
  return { enter, leave, full, can, asApp, refresh, card, shut, get open() { return !!sheet; } };
})();
