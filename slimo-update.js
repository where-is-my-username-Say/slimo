'use strict';
// The version of this game, and the Update button. app-version.json on the website names the newest one. In the Android app the
// button opens the new app file, on the web it loads the page again. No internet: nothing is shown. Loads before slimo-layout.js.
globalThis.SlimoUpdate = (() => {
  const VERSION = { name: '8.2.0', code: 28 }, SITE = 'https://slimo-ten.vercel.app/', app = globalThis.SlimoNative, S = { next: null, at: 0 };
  const b = document.createElement('button'); b.id = 'updateBtn'; b.className = 'primary'; b.type = 'button'; b.hidden = true; b.onclick = () => get(); $('lobby').append(b); const tag = document.createElement('span'); tag.id = 'versionTag'; tag.textContent = 'Slimo ' + VERSION.name; $('lobby').append(tag);
  const clean = q => q && Number.isInteger(q.code) && q.code > 0 && typeof q.name === 'string' && /^[\d.]{1,12}$/.test(q.name) ? { code: q.code, name: q.name, note: typeof q.note === 'string' ? q.note.slice(0, 120) : '' } : null;
  const newer = q => !!q && q.code > VERSION.code;
  function show() { b.hidden = !newer(S.next); if (!b.hidden) { b.textContent = 'Update to ' + S.next.name; b.title = S.next.note; } }
  async function check(loud) {
    S.at = Date.now(); try { const r = await fetch(SITE + 'app-version.json?t=' + S.at, { cache: 'no-store' }); if (!r.ok) throw Error(); S.next = clean(await r.json()); show(); if (loud) toast(newer(S.next) ? 'Version ' + S.next.name + ' is here!' : 'You have the newest version.'); } catch { if (loud) toast('No connection. Try again later.'); } return newer(S.next);
  }
  // The app file comes from the website, through the phone's own browser. Installing it over the old one keeps the save.
  function get() { if (!newer(S.next)) return; playSound('ui'); if (app) { app.open(SITE + 'Slimo.apk?v=' + S.next.code); toast('Download it, then open the file to install.'); } else location.href = SITE + '?v=' + S.next.code; }
  async function ask() { if (newer(S.next) || await check(true)) get(); }
  addEventListener('load', () => setTimeout(check, 1200)); document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - S.at > 6e5) void check(); });
  return { VERSION, S, clean, newer, check, show, ask, get };
})();
