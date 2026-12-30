'use strict';
// You and your friends: who is online and where, one tap to join or invite, and in the world a small list of everybody with their
// health, how far away they are and in which direction. Tap a name and the trail leads to them; "Call" shows everybody where you are.
// The server part is in accounts.mjs (here, ask, friend), the places of your friends come from slimo-realm-net.js. Loads after slimo-front.js.
globalThis.SlimoParty = (() => {
  const $ = id => document.getElementById(id), NET = globalThis.SlimoRealmNet, LAND = globalThis.SlimoLand, GUIDE = globalThis.SlimoGuide, W = globalThis.SlimoWorld;
  const el = (tag, cls = '', text = '') => { const n = document.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; return n; }, button = (cls, text, run) => { const b = el('button', cls, text); b.type = 'button'; b.onclick = run; return b; };
  const P = { crew: new Map(), rows: new Map(), list: [], calls: new Map(), sent: '', sentAt: 0, notes: new Set(), first: true, card: null, follow: 0, asked: new Map() };
  const placeName = (x, z) => W.home(x, z) ? 'Slimo City' : W.zoneAt?.(x, z)?.name || '', codeNow = () => NET.code || (LAND.G?.kind === 'friend' ? LAND.G.code : '');
  // ------------------------------------------------------------ going to a friend
  function join(code) { if (!/^[A-Z0-9]{4,9}$/.test(code || '')) return; if (code === codeNow() && mode === 'public') return toast('You are already in this world.'); shut(); if (mode !== 'lobby') leave(); setTimeout(() => LAND.enterWorld(code), 60); }
  async function ask(name) { // Your world opens by itself when you invite the first friend.
    if (mode !== 'public') return toast('Go into your world first, then invite.'); try { if (!codeNow()) await NET.invite(); await tellHere(true); await slimoApi('ask', { username: name }); P.asked.set(name, performance.now()); toast('Invited ' + name + '.'); } catch (e) { toast(e.message); }
  }
  // Says where you are, so your friends can find you: only when it changed, and once a minute.
  async function tellHere(now = false) {
    if (!slimoAccount?.username) return; const inside = mode === 'public' && !!publicRoom.id, code = inside ? codeNow() : '', p = state.p[0], place = inside ? placeName(p.x, p.z) : '', level = globalThis.SlimoSave.get().world.level, text = [code, place, level].join('|'), at = performance.now(); if (!now && (at - P.sentAt < 8000 || text === P.sent && at - P.sentAt < 60000)) return; P.sent = text; P.sentAt = at; await slimoApi('here', { code, place, level });
  }
  // ------------------------------------------------------------ the friends page and the list in the menu
  const rank = f => (f.both && f.code ? 0 : f.on ? 1 : f.both ? 2 : 3);
  function row(f, small) {
    const line = el('div', 'friend' + (f.on ? ' on' : '')), who = el('span'); who.append(el('b', '', f.username + (f.owner ? ' · Owner' : '')), el('small', '', !f.both ? 'Has not added you yet' : f.on ? (f.place ? 'In ' + f.place : 'Online') + (f.level ? ' · Level ' + f.level : '') : 'Offline')); line.append(el('i', 'dot'), who);
    if (f.both && f.code && f.code !== codeNow()) line.append(button('primary', 'Join', () => join(f.code))); else if (f.both && f.on && mode === 'public' && !f.code) { const late = performance.now() - (P.asked.get(f.username) || -99999) < 20000, b = button('', late ? 'Invited' : 'Invite', () => { b.disabled = true; b.textContent = 'Invited'; void ask(f.username); }); b.disabled = late; line.append(b); }
    if (!small) { let sure = false; const b = button('quiet', '×', async () => { if (!sure) { sure = true; b.textContent = 'Remove?'; setTimeout(() => { sure = false; b.textContent = '×'; }, 3500); return; } try { await slimoApi('friend/remove', { username: f.username }); line.remove(); } catch (e) { toast(e.message); } }); b.setAttribute('aria-label', 'Remove ' + f.username); line.append(b); } return line;
  }
  function render(list, friends) { for (const f of [...friends].sort((a, b) => rank(a) - rank(b) || a.username.localeCompare(b.username))) list.append(row(f)); }
  function drawHome() { const box = $('friendNow'); if (!box) return; const on = P.list.filter(f => f.both && f.on); box.hidden = !on.length; box.replaceChildren(...on.slice(0, 4).map(f => row(f, true))); const n = on.length, s = $('goFriends').querySelector('strong'); if (s) s.textContent = n ? 'Play with friends · ' + n + ' online' : 'Play with friends'; }
  function drawInvite() { const box = $('inviteFriends'); if (box) box.replaceChildren(...P.list.filter(f => f.both && f.on).slice(0, 6).map(f => row(f, true))); } // In the world: who could come along.
  // Every five seconds from slimo-account.js.
  function social(data) {
    P.list = data.friends || []; if (mode === 'lobby') drawHome(); else if (!$('landInvite').hidden) drawInvite(); void tellHere().catch(() => {});
    for (const n of data.notifications || []) { if (P.notes.has(n.id)) continue; P.notes.add(n.id); if (n.kind === 'world') invited(n); else if (n.kind === 'friend' && !P.first) toast(n.username + ' added you as a friend.'); } P.first = false;
  }
  const note = (n, line, act) => { if (n.kind === 'world') line.append(act('Join', async () => { void slimoApi('notify/read', { id: n.id }).catch(() => {}); join(n.room); })); else if (n.kind === 'friend' && !P.list.some(f => f.username === n.username && f.both)) line.append(act('Add', async () => { await slimoApi('friend', { username: n.username }); await slimoApi('notify/read', { id: n.id }); line.remove(); })); }, words = n => n.kind === 'world' ? n.username + ' invites you to their world' : n.kind === 'friend' ? n.username + ' added you as a friend' : '';
  // ------------------------------------------------------------ an invitation: a small card at the side, never in the middle
  function shut() { P.card?.remove(); P.card = null; }
  function invited(n) { if (n.room === codeNow()) return; shut(); const c = P.card = el('div', 'party-card'); c.setAttribute('role', 'status'); const away = () => { void slimoApi('notify/read', { id: n.id }).catch(() => {}); }; c.append(el('p', '', n.username + ' invites you'), button('primary', 'Join', () => { away(); join(n.room); }), button('', 'Later', shut)); document.body.append(c); playSound('ui'); setTimeout(() => { if (P.card === c) shut(); }, 25000); }

  // ------------------------------------------------------------ who is with you
  function receive(q) {
    if (q.t === 'crew' && Array.isArray(q.p)) { const seen = new Set(); for (const [id, x, z, hp, level] of q.p.slice(0, 16)) { if (![id, x, z, hp].every(Number.isFinite)) continue; seen.add(id); P.crew.set(id, { id, x, z, hp, level }); } for (const id of P.crew.keys()) if (!seen.has(id)) P.crew.delete(id); return true; }
    if (q.t === 'called' && Number.isFinite(q.x) && Number.isFinite(q.z) && q.from !== publicRoom.id) { const who = publicRoom.roster.get(q.from)?.name || 'A friend'; P.calls.set(q.from, performance.now() + 14000); toast(who + ' calls you. Tap the name to go there.'); playSound('bell'); return true; } return q.t === 'called';
  }
  const box = el('div'); box.id = 'partyList'; box.hidden = true; box.setAttribute('aria-label', 'Friends in this world'); document.body.append(box);
  const callB = button('party-call', 'Call', () => { if (performance.now() - (P.callAt || -9999) < 6000) return; P.callAt = performance.now(); publicRoom.ws?.send(JSON.stringify({ t: 'call' })); toast('Everybody sees where you are.'); });
  const placeOf = id => { const m = id === publicRoom.id ? null : publicRoom.models.get(id), c = P.crew.get(id); return m && m.root?.visible && !m.dead && Math.hypot(m.x - (c?.x ?? m.x), m.z - (c?.z ?? m.z)) < 40 ? { x: m.x, z: m.z } : c; };
  function lead(id) { const q = placeOf(id), name = publicRoom.roster.get(id)?.name || ''; if (P.follow === id) { P.follow = 0; GUIDE.set(null); return toast('Trail off.'); } if (!q) return; P.follow = id; const spot = () => { const a = placeOf(id); return a && { x: a.x, z: a.z, near: 4, name, color: 0x9adfff }; }; GUIDE.set(spot(), spot); toast('The trail leads to ' + name + '.'); }
  let due = 0;
  function frame() {
    const now = performance.now(); if (now < due) return; due = now + 160; const inside = mode === 'public' && !!publicRoom.id && publicRoom.roster.size > 1 && !globalThis.SlimoCinema?.on; if (box.hidden === inside) box.hidden = !inside; if (!inside) { if (P.rows.size) { P.rows.clear(); box.replaceChildren(); P.crew.clear(); } P.follow = 0; return; }
    const me = state.p[0], ids = [...publicRoom.roster.keys()].filter(id => id !== publicRoom.id).slice(0, 7); for (const id of P.rows.keys()) if (!ids.includes(id)) { P.rows.get(id).remove(); P.rows.delete(id); if (P.follow === id) { P.follow = 0; GUIDE.set(null); } }
    for (const id of ids) {
      let r = P.rows.get(id); if (!r) { r = button('party-row', '', () => lead(id)); r.arrow = el('i', 'party-arrow'); r.who = el('b'); r.far = el('small'); const bar = el('span', 'party-bar'); r.fill = el('u'); bar.append(r.fill); r.append(r.arrow, r.who, r.far, bar); P.rows.set(id, r); }
      const info = publicRoom.roster.get(id), c = P.crew.get(id), q = placeOf(id), d = q ? Math.hypot(q.x - me.x, q.z - me.z) : 0; setText(r.who, info.name); setText(r.far, !q ? '' : d < 1000 ? Math.round(d) + ' m' : (d / 1000).toFixed(1) + ' km'); const hp = Math.max(0, Math.min(1, c?.hp ?? 1)), w = Math.round(hp * 100) + '%'; if (r.w !== w) { r.w = w; r.fill.style.width = w; r.classList.toggle('low', hp < .3); r.classList.toggle('down', hp <= 0); }
      if (q) { const a = Math.round((view.yaw - Math.atan2(q.x - me.x, q.z - me.z)) * 57.3 / 4) * 4; if (r.a !== a) { r.a = a; r.arrow.style.rotate = a + 'deg'; } } r.classList.toggle('calls', (P.calls.get(id) || 0) > now); r.classList.toggle('led', P.follow === id); if (!r.isConnected) box.append(r);
    } if (box.lastChild !== callB) box.append(callB);
  }
  // For the map: where your friends are.
  const pins = () => mode !== 'public' ? [] : [...publicRoom.roster.keys()].filter(id => id !== publicRoom.id).map(id => { const q = placeOf(id); return q && { x: q.x, z: q.z, name: publicRoom.roster.get(id).name, calls: (P.calls.get(id) || 0) > performance.now() }; }).filter(Boolean);
  return Object.freeze({ P, render, social, receive, frame, pins, join, note, words, drawHome, drawInvite });
})();
