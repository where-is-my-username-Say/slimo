'use strict';
// The version of this game, and the Update button. app-version.json on the website names the newest one. In the Android app the
// button fetches what changed and starts again (app/slimo-app.js); apps before 8.4.1 open the new app file. On the web it loads the page again. No internet: nothing is shown. Loads before slimo-layout.js.
globalThis.SlimoUpdate = (() => {
  const VERSION = { name: '10.63.0', code: 29 }, SITE = 'https://slimo-ten.vercel.app/', app = globalThis.SlimoNative, S = { next: null, at: 0 };
  const b = document.createElement('button'); b.id = 'updateBtn'; b.className = 'primary'; b.type = 'button'; b.hidden = true; b.onclick = () => get(); $('lobby').append(b); const tag = document.createElement('span'); tag.id = 'versionTag'; tag.textContent = 'Slimo ' + VERSION.name; $('lobby').append(tag);
  const clean = q => q && Number.isInteger(q.code) && q.code > 0 && typeof q.name === 'string' && /^[\d.]{1,12}$/.test(q.name) ? { code: q.code, name: q.name, note: typeof q.note === 'string' ? q.note.slice(0, 120) : '' } : null;
  const num = v => v.split('.').reduce((n, x, i) => n + (+x || 0) * 1000 ** (3 - i), 0), newer = q => !!q && (q.code > VERSION.code || q.code === VERSION.code && !!globalThis.SlimoSelf && num(q.name) > num(VERSION.name)); // The app compares names too: it can bring itself up to date.
  function show() { b.hidden = !newer(S.next); if (!b.hidden) { b.textContent = 'Update to ' + S.next.name; b.title = S.next.note; } }
  async function check(loud) {
    S.at = Date.now(); try { const r = await fetch(SITE + 'app-version.json?t=' + S.at, { cache: 'no-store' }); if (!r.ok) throw Error(); S.next = clean(await r.json()); show(); if (loud) toast(newer(S.next) ? 'Version ' + S.next.name + ' is here!' : 'You have the newest version.'); } catch { if (loud) toast('No connection. Try again later.'); } return newer(S.next);
  }
  // Shows how much of the game is on this device already. Says it once when everything is.
  let told = false; function kept(k, end) { const name = 'Slimo ' + VERSION.name; if (k >= 1) { if (told === 'on') { tag.textContent = name + ' · ready for fast starts'; setTimeout(() => { tag.textContent = name; }, 6000); } told = true; } else if (told !== true) { told = 'on'; tag.textContent = name + (end ? '' : ' · getting everything ready ' + Math.floor(k * 100) + '%'); } }
  // The Android app fetches a new version by itself while you play. It is there at the next start.
  let quiet = false; async function ahead() { if (quiet || working || !globalThis.SlimoSelf || !newer(S.next)) return; quiet = true; try { const name = await SlimoSelf.update(k => { tag.textContent = 'Slimo ' + VERSION.name + ' · getting ' + S.next.name + ' ' + Math.round(k * 100) + '%'; }); tag.textContent = 'Slimo ' + VERSION.name + ' · ' + name + ' is ready'; b.hidden = false; b.disabled = false; b.textContent = 'Start ' + name; b.onclick = () => SlimoSelf.restart(); if (mode === 'lobby') toast('A new version is ready. Tap Start, or it starts next time.'); } catch { tag.textContent = 'Slimo ' + VERSION.name; quiet = false; } }
  // The app file comes from the website, through the phone's own browser. Installing it over the old one keeps the save.
  let working = false; async function self() { if (working) return; working = true; b.hidden = false; b.disabled = true; try { await SlimoSelf.update(k => { b.textContent = 'Updating ' + Math.round(k * 100) + '%'; }); b.textContent = 'Starting…'; toast('Updated. The game starts again.'); setTimeout(() => SlimoSelf.restart(), 900); } catch { toast('The update did not work. Check the internet and try again.'); b.disabled = false; working = false; show(); } }
  function get() { if (!newer(S.next)) return; playSound('ui'); if (globalThis.SlimoSelf) void self(); else if (app) { app.open(SITE + 'Slimo.apk?v=' + S.next.code); toast('Download it, then open the file to install.'); } else location.href = SITE + '?v=' + S.next.code; }
  async function ask() { if (newer(S.next) || await check(true)) get(); }
  addEventListener('load', () => setTimeout(() => check().then(ahead), 1200)); document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - S.at > 6e5) void check().then(ahead); });
  return { VERSION, S, clean, newer, kept, check, show, ask, get };
})();
