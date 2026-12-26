// Keeps every file of the game on the device, so the next start needs almost nothing from the internet and nothing has to be fetched
// while you play. app-files.json names all files with a hash. A start asks for the newest list and the newest page; every other file is
// taken from the store when its hash is the one in the list, and fetched when it is not. So you always play the newest version.
const OFFLINE = '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Slimo</title><body style="margin:0;min-height:100vh;display:grid;place-items:center;background:#13212b;color:#f3e6cb;font:18px Georgia,serif;text-align:center"><div><h1>No connection</h1><p>Slimo needs the internet for its first start.</p><button onclick="location.reload()" style="font:inherit;padding:12px 28px;border:0;background:#e8bd62;color:#13212b">Try again</button></div>';
const STORE = 'slimo-files', LIST = '/kept/list', PAGE = '/kept/page', key = hash => '/kept/' + hash, open = () => caches.open(STORE); let list = null, busy = null, blind = false;
self.addEventListener('install', () => self.skipWaiting()); self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
const soon = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(Error('slow')), ms))]);
const known = async () => { if (blind) return null; if (list) return list; try { const r = await (await open()).match(LIST); if (r) list = await r.json(); } catch {} return list; };
const sum = async buf => [...new Uint8Array(await crypto.subtle.digest('SHA-256', buf))].slice(0, 8).map(b => b.toString(16).padStart(2, '0')).join('');
async function keep(path, hash, r) { try { const buf = await r.arrayBuffer(); if (await sum(buf) !== hash) return false; await (await open()).put(key(hash), new Response(buf, { headers: { 'Content-Type': r.headers.get('Content-Type') || 'application/octet-stream', 'Content-Length': String(buf.byteLength) } })); return true; } catch { return false; } }
async function page(req) {
  const fresh = fetch('/app-files.json', { cache: 'no-store' }).then(async r => { if (!r.ok) throw Error(); const q = await r.clone().json(); if (!q?.files) throw Error(); list = q; blind = false; await (await open()).put(LIST, r); });
  fresh.catch(() => {});
  try { const r = await soon(fetch(req.url, { cache: 'no-store', credentials: 'same-origin' }), 9000); await soon(fresh, 6000).catch(() => { blind = true; }); if (r.ok) // Without the newest list nothing old may mix with the new page: then all comes from the internet.
    { const copy = r.clone(); void open().then(c => c.put(PAGE, copy)).catch(() => {}); } return r; }
  catch { blind = false; return await (await open()).match(PAGE).catch(() => null) || new Response(OFFLINE, { headers: { 'Content-Type': 'text/html; charset=utf-8' } }); }
}
// Music asks for a part of a file.
async function piece(r, range) { const m = /^bytes=(\d*)-(\d*)$/.exec(range || ''); if (!m || !r.ok) return r; const all = await r.blob(), a = m[1] ? +m[1] : Math.max(0, all.size - +m[2]), b = m[1] && m[2] ? Math.min(all.size - 1, +m[2]) : all.size - 1; if (a > b) return new Response('', { status: 416, headers: { 'Content-Range': 'bytes */' + all.size } }); return new Response(all.slice(a, b + 1), { status: 206, headers: { 'Content-Type': r.headers.get('Content-Type') || 'audio/mpeg', 'Accept-Ranges': 'bytes', 'Content-Range': `bytes ${a}-${b}/${all.size}`, 'Content-Length': String(b - a + 1) } }); }
async function file(req, path) {
  const range = req.headers.get('Range'), q = await known(), hash = q?.files[path]; if (!hash) return fetch(req); let r = null; try { r = await (await open()).match(key(hash)); } catch {} if (r) return piece(r, range);
  r = await fetch('/' + path, { cache: 'no-cache', credentials: 'same-origin' }); if (!r.ok) return r; void keep(path, hash, r.clone()); return piece(r, range);
}
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return; if (e.request.mode === 'navigate') { if (u.pathname === '/' || u.pathname === '/index.html') e.respondWith(page(e.request)); return; }
  const path = decodeURIComponent(u.pathname.slice(1)); if (/^(?:models\/)?[\w.-]+\.(?:js|css|mp3|bin|webp)$/.test(path) && path !== 'sw.js') e.respondWith(file(e.request, path));
});
// The page asks for everything once it stands. What is there already is not fetched again; what no version needs any more is thrown away.
async function all(tell) {
  if (!await known()) { const r = await fetch('/app-files.json', { cache: 'no-store' }); list = await r.clone().json(); blind = false; await (await open()).put(LIST, r); } const q = list, c = await open(), have = new Set((await c.keys()).map(r => new URL(r.url).pathname)), files = Object.entries(q.files).filter(([p]) => p !== 'app/game.html'), rank = p => p.endsWith('.mp3') ? 2 : p.endsWith('.bin') ? 1 : 0, need = files.filter(([, h]) => !have.has(key(h))).sort((a, b) => rank(a[0]) - rank(b[0])), total = files.length; let done = total - need.length, bad = 0; tell(done, total);
  const work = async () => { for (let f; (f = need.shift()) && bad < 6;) { try { const r = await fetch('/' + f[0], { credentials: 'same-origin', priority: 'low' }); if (r.ok && await keep(f[0], f[1], r)) done++; else bad++; } catch { bad++; } tell(done, total); } }; await Promise.all([work(), work(), work()]);
  if (done === total) { const now = new Set([LIST, PAGE, ...files.map(([, h]) => key(h))]); for (const r of await c.keys()) if (!now.has(new URL(r.url).pathname)) await c.delete(r); } tell(done, total, true);
}
self.addEventListener('message', e => { if (e.data !== 'all') return; const to = e.source, tell = (done, total, end = false) => to?.postMessage({ files: done, of: total, end }); e.waitUntil(busy ||= all(tell).catch(() => tell(0, 0, true)).finally(() => { busy = null; })); });
