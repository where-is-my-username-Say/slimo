'use strict';
// Where a world lives. RealmRoom is the referee: it owns the players, monsters, shots and loot, and steps them
// on its own timer, apart from drawing. Your browser runs one for you. Friends connect to it directly over
// WebRTC with a short code, and they get exactly the same world. Loads after slimo-game.js.
globalThis.SlimoRealmNet = (() => {
  const { Realm, cleanHero } = globalThis.SlimoRealm, NET = globalThis.SlimoNetwork, CAP = 8, LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const EMOTES = ['none', 'dance', 'sit', 'wave', 'spin', 'bounce', 'bow', 'meteor'], EMOTE_MS = [0, 0, 0, 1650, 1150, 1450, 1650, 1900];
  const clean = (s, n) => String(s ?? '').replace(/[\x00-\x1f\x7f]/g, ' ').trim().slice(0, n);

  // A pipe with the same face as a WebSocket, so the game's online code can use it unchanged.
  class Pipe extends EventTarget {
    constructor() { super(); this.readyState = 0; this.bufferedAmount = 0; this.out = () => {}; }
    open() { if (this.readyState) return; this.readyState = 1; this.dispatchEvent(new Event('open')); }
    take(data) { if (this.readyState === 1) this.dispatchEvent(new MessageEvent('message', { data })); }
    send(data) { if (this.readyState === 1) this.out(data); }
    close() { if (this.readyState === 3) return; this.readyState = 3; this.onleave?.(); this.dispatchEvent(new Event('close')); }
  }

  class RealmRoom {
    constructor() { this.players = new Map(); this.realm = new Realm(this.players); this.realm.raids = true; this.beat = 0; this.turn = 0; this.chatId = 0; this.paused = false; this.pace = () => 1; this.last = performance.now(); this.debt = 0; this.timer = setInterval(() => this.run(), 50); this.onroster = () => {}; }
    get size() { return this.roster().length; }
    roster() { return [...this.players.values()].filter(p => p.joined).map(p => ({ id: p.id, name: p.name, color: p.color, ranks: p.ranks, wins: p.wins || 0, maxHp: p.maxHp, level: p.hero.level, look: p.hero.look, gear: p.hero.gear, pet: p.hero.pet || '', duel: p.duel || 0 })); }
    all(data) { const raw = JSON.stringify(data); for (const p of this.players.values()) if (p.joined) p.post(raw); }
    tellRoster() { const list = this.roster(); this.all({ t: 'roster', players: list.length, roster: list }); this.onroster(list); }
    // Takes a seat. post sends to that player; the returned function receives from them.
    seat(post) {
      let id = 1; while (this.players.has(id)) id++;
      const p = { id, post, joined: false, name: 'Slime', color: 0, ranks: {}, wins: 0, x: 0, z: 0, r: 0, vx: 0, vz: 0, kx: 0, kz: 0, vy: 0, air: 0, hp: 100, en: 0, seq: 0, hasInput: false, inputAt: 0, ready: false, actions: {}, attack: '', attackTime: 0, duration: 0, contactTime: 0, dashTime: 0, dash: 0, stun: 0, emote: 0, emoteAge: 0, emoteUntil: 0, chatAt: 0, aim: 0 };
      this.realm.prepare(p); this.players.set(id, p); return { id, take: raw => this.take(p, raw), leave: () => this.leave(p) };
    }
    leave(p) { if (this.players.get(p.id) !== p) return; this.players.delete(p.id); if (p.joined) this.tellRoster(); }
    take(p, raw) {
      if (this.players.get(p.id) !== p) return;
      if (typeof raw !== 'string') {
        const buffer = raw instanceof ArrayBuffer ? raw : ArrayBuffer.isView(raw) ? raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength) : null, m = p.joined && buffer && decodeRoomInput(buffer); if (!m) return;
        const step = m.seq - p.seq >>> 0; if (p.hasInput && (step === 0 || step >= 0x80000000)) return; const first = !p.hasInput;
        Object.assign(p, { seq: m.seq, hasInput: true, inputAt: Date.now(), ready: m.ready, ix: m.x, iz: m.z, spitCharge: m.spitCharge, slapHeld: m.slapHeld }); if (!p.beam && !p.leap || p.beam) p.aim = m.aim;
        for (const key of actions) { if (m.a[key] === p.actions[key]) continue; p.actions[key] = m.a[key]; if (!first && p.ready) this.realm.press(p, key); } return;
      }
      if (raw.length > 12000) return; let m; try { m = JSON.parse(raw); } catch { return; } if (!m || typeof m.t !== 'string') return;
      if (m.t === 'leave') return this.leave(p);
      if (m.t === 'join') {
        if (p.joined) return; if (m.protocol !== MEADOW_PROTOCOL) { p.post(JSON.stringify({ t: 'error', message: 'You and your friend have different versions of Slimo. Reload both.' })); return this.leave(p); }
        if (this.size >= CAP) { p.post(JSON.stringify({ t: 'error', message: 'This world is full.' })); return this.leave(p); }
        p.joined = true; p.name = clean(m.name, 16) || 'Slime'; p.color = Math.min(3, Math.max(0, m.color | 0)); p.hero = cleanHero(m.hero); this.realm.prepare(p);
        Object.assign(p, WORLD.nearestWalkable(WORLD.spawn.x + (p.id - 1) % 4 * 2.2 - (p.id > 1 ? 3 : 0), WORLD.spawn.z, 1)); p.post(JSON.stringify({ t: 'joined', id: p.id, players: this.size, roster: this.roster() })); return this.tellRoster();
      }
      if (!p.joined || this.realm.receive(p, m)) return;
      if (m.t === 'ping') p.post(JSON.stringify({ t: 'pong', stamp: m.stamp }));
      else if (m.t === 'chat') { const now = Date.now(), text = clean(m.text, 320); if (!text) return; if (now - p.chatAt < 750) return p.post('{"t":"chatWait"}'); p.chatAt = now; this.all({ t: 'chat', id: ++this.chatId, who: p.id, name: p.name, color: p.color, text }); }
      else if (m.t === 'voiceSignal') { const q = this.players.get(m.to); if (q?.joined && q !== p && JSON.stringify(m.data || 0).length < 12000) q.post(JSON.stringify({ t: 'voiceSignal', from: p.id, data: m.data })); }
      else if (m.t === 'emote') { if (m.key === 'playSlap') { this.realm.startMove(p, 'slap'); return; } const n = m.key === 'random' ? 1 + Math.floor(Math.random() * 5) : EMOTES.indexOf(m.key); if (n < 0 || n > 5) return; p.emote = p.emote === n ? 0 : n; p.emoteAge = 0; p.emoteUntil = EMOTE_MS[p.emote] ? Date.now() + EMOTE_MS[p.emote] : 0; }
    }
    run() { // Keeps real time even when the browser slows the timer down.
      const now = performance.now(), gone = Math.min(1, (now - this.last) / 1000); this.last = now; if (this.paused) return; const alone = this.size < 2; this.debt += gone * (alone ? this.pace() : 1);
      let steps = 0; while (this.debt >= .05 && steps++ < 20) { this.debt -= .05; this.realm.tick(.05, Date.now()); } if (steps) this.share(steps);
    }
    share(steps = 1) { // The beat counts steps of 50 ms, so receivers can tell when this really happened.
      const R = this.realm, players = [...this.players.values()].filter(p => p.joined); if (!players.length) return; this.beat = this.beat + steps >>> 0; this.turn++;
      const poses = players.map(p => ({ ...p, countering: p.counterUntil > R.time, attackPlayful: R.safe(p) })), bullets = R.bullets.slice(0, 120), data = encodeRoomState(this.beat, 0, poses, bullets), moves = R.events.splice(0), fx = R.takeFx(), mail = R.takeMail();
      for (const p of players) {
        p.post(NET.interestSnapshot(data, players, bullets, p, PLAYER_BYTES, GLOB_BYTES)); if (this.turn % 2 === 0) p.post(JSON.stringify(R.view(p)));
        const near = q => q.all || q.i === p.id || q.j === p.id || Math.hypot(q.x - p.x, q.z - p.z) < 60, a = moves.filter(near), b = fx.filter(near); if (a.length) p.post(JSON.stringify({ t: 'fx', events: a.slice(-90) })); if (b.length) p.post(JSON.stringify({ t: 'realmFx', events: b.slice(-120) }));
        for (const { to, msg } of mail) if (to === p.id) p.post(JSON.stringify(msg));
      }
      if (R.rosterDirty) { R.rosterDirty = false; this.tellRoster(); }
    }
    close() { clearInterval(this.timer); for (const p of [...this.players.values()]) p.post('{"t":"error","closed":true,"message":"The host closed this world."}'); this.players.clear(); }
  }

  // ------------------------------------------------------------ your own world
  let room = null, peer = null, code = '';
  function openWorld() {
    closeWorld(); room = new RealmRoom(); const pipe = new Pipe(), seat = room.seat(data => queueMicrotask(() => pipe.take(data))); pipe.out = data => seat.take(data); pipe.onleave = () => { seat.leave(); closeWorld(); };
    setTimeout(() => pipe.open(), 0); return pipe;
  }
  function closeWorld() { const r = room, p = peer; room = peer = null; code = ''; r?.close(); try { p?.destroy(); } catch {} }

  // ------------------------------------------------------------ friends
  let library = null;
  const loadPeer = () => library ||= new Promise((ok, no) => { if (globalThis.Peer) return ok(); const s = document.createElement('script'); s.src = './peerjs-v1.5.5.min.js'; s.onload = ok; s.onerror = () => { library = null; no(Error('The friend connection could not load. Check your internet and try again.')); }; document.head.append(s); });
  const SPARE = 'B', named = id => 'slimo-world-' + id, why = e => e?.type === 'peer-unavailable' ? 'No open world has that code. Ask your friend to check it.' : ['network', 'server-error', 'socket-error', 'browser-incompatible'].includes(e?.type) ? 'Could not reach the friend service. Check your internet and try again.' : e?.message || 'The connection failed.';
  const ICE = { config: { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun1.l.google.com:19302' }] } };
  // Opens your running world to friends and returns the code. Devices on one Wi-Fi talk to each other directly.
  // Given a code, it takes over that one: the friend next in line does this when the host is gone.
  async function invite(keep) {
    if (!room) throw Error('Enter your world first.'); if (code) return code; await loadPeer(); const mine = room;
    for (let tries = 0; tries < 3; tries++) {
      const id = keep ? keep + (tries ? SPARE : '') : Array.from(crypto.getRandomValues(new Uint8Array(5)), n => LETTERS[n % LETTERS.length]).join('');
      try {
        const p = await new Promise((ok, no) => { const q = new Peer(named(id), ICE), timer = setTimeout(() => { q.destroy(); no(Error('The friend service did not answer. Try again in a moment.')); }, 12000); q.on('open', () => { clearTimeout(timer); ok(q); }); q.on('error', e => { clearTimeout(timer); if (!q.open) { q.destroy(); no(e); } }); });
        if (room !== mine) { p.destroy(); throw Error('That world was closed.'); } peer = p; code = keep || id; p.on('connection', link => welcome(mine, link)); p.on('disconnected', () => { if (peer === p && !p.destroyed) setTimeout(() => { try { p.reconnect(); } catch {} }, 1500); }); return code;
      } catch (e) { if (e.type !== 'unavailable-id') throw Error(why(e)); }
    }
    throw Error('Could not make a code. Try again.');
  }
  function welcome(mine, link) {
    let seat = null; const drop = () => { seat?.leave(); seat = null; };
    link.on('open', () => { if (room !== mine) return link.close(); seat = mine.seat(data => { if (!link.open) return; const heavy = (link.dataChannel?.bufferedAmount || 0) > 60000; if (heavy && typeof data !== 'string') return; link.send(data); }); }); // A slow friend skips position updates, never messages.
    link.on('data', data => seat?.take(data)); link.on('close', drop); link.on('error', drop); link.on('iceStateChanged', s => { if (s === 'failed' || s === 'closed') drop(); });
  }
  // Looks for the world under its code, then under the spare name a new host uses while the old one is still listed.
  function joinWorld(text, wait = 15000, spare = false) {
    const pipe = new Pipe(), id = clean(text, 12).toUpperCase().replace(/[^A-Z0-9]/g, ''); let mine = null; const both = !spare;
    const fail = e => { if (pipe.readyState === 3) return; pipe.reason = why(e); pipe.gone = e?.type === 'peer-unavailable'; pipe.close(); };
    loadPeer().then(() => { mine = new Peer(ICE); const timer = setTimeout(() => fail(Error('Your friend’s world did not answer. Their game must stay open.')), wait), call = () => { const link = mine.connect(named(id + (spare ? SPARE : '')), { serialization: 'raw', reliable: true }); link.on('open', () => { clearTimeout(timer); pipe.out = data => { if (link.open) link.send(data); }; pipe.open(); }); link.on('data', async data => pipe.take(data instanceof Blob ? await data.arrayBuffer() : data)); link.on('close', () => fail(Error('Your friend closed the world.'))); link.on('error', fail); link.on('iceStateChanged', s => { if (s === 'failed') fail(Error('The connection to your friend was lost.')); }); };
      mine.on('error', e => { if (e?.type === 'peer-unavailable' && !spare && !pipe.readyState) { spare = true; call(); } else if (pipe.readyState !== 1 || e?.type === 'webrtc') { clearTimeout(timer); fail(e); } }); mine.on('open', () => { if (!pipe.readyState && spare !== both) call(); }); }).catch(fail);
    pipe.onleave = () => { try { mine?.destroy(); } catch {} }; return pipe;
  }
  return { Pipe, RealmRoom, openWorld, joinWorld, invite, closeWorld, get room() { return room; }, get code() { return code; } };
})();
