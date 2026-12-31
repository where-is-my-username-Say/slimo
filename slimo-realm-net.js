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
    roster() { return [...this.players.values()].filter(p => p.joined).map(p => ({ id: p.id, name: p.name, color: p.color, ranks: p.ranks, wins: p.wins || 0, maxHp: p.maxHp, level: p.hero.level, look: p.hero.look, gear: p.hero.gear, pet: p.hero.pet || '', chick: p.hero.chick || 0, title: p.hero.title || 0, yard: p.id === 1 && p.hero.yard || '', duel: p.duel || 0 })); }
    all(data) { const raw = JSON.stringify(data); for (const p of this.players.values()) if (p.joined) p.post(raw); }
    tellRoster() { const list = this.roster(); this.all({ t: 'roster', players: list.length, roster: list }); this.onroster(list); }
    // Takes a seat. post sends to that player; the returned function receives from them.
    seat(post) {
      let id = 1; while (this.players.has(id)) id++;
      const p = { id, post, joined: false, name: 'Slime', color: 0, ranks: {}, wins: 0, x: 0, z: 0, r: 0, vx: 0, vz: 0, kx: 0, kz: 0, vy: 0, air: 0, hp: 100, en: 0, seq: 0, hasInput: false, inputAt: 0, ready: false, actions: {}, attack: '', attackTime: 0, duration: 0, contactTime: 0, dashTime: 0, dash: 0, stun: 0, emote: 0, emoteAge: 0, emoteUntil: 0, chatAt: 0, aim: 0 };
      this.realm.prepare(p); this.players.set(id, p); return { id, take: raw => this.take(p, raw), leave: () => this.leave(p) };
    }
    leave(p) { if (this.players.get(p.id) !== p) return; if (p.joined && p.mark && p.hp > 0) { (this.places ||= new Map()).set(p.mark, { x: p.x, z: p.z, at: Date.now() }); if (this.places.size > 24) this.places.delete(this.places.keys().next().value); } this.players.delete(p.id); if (p.joined) this.tellRoster(); }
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
        Object.assign(p, WORLD.nearestWalkable(WORLD.spawn.x + (p.id - 1) % 4 * 2.2 - (p.id > 1 ? 3 : 0), WORLD.spawn.z, 1)); { p.mark = clean(m.browserKey, 80); const was = p.id > 1 && this.places?.get(p.mark); if (was && Date.now() - was.at < 180000 && was.x > -9000) Object.assign(p, WORLD.nearestWalkable(was.x, was.z, 1)); } /* The line was gone for a moment: you go on where you were. */ this.realm.setHero(p, m.hero); p.post(JSON.stringify({ t: 'joined', id: p.id, players: this.size, roster: this.roster() })); this.realm.comeIn?.(p); return this.tellRoster();
      }
      if (!p.joined || this.realm.receive(p, m)) return;
      if (m.t === 'ping') p.post(JSON.stringify({ t: 'pong', stamp: m.stamp }));
      else if (m.t === 'chat') { const now = Date.now(), text = clean(m.text, 320); if (!text) return; if (now - p.chatAt < 750) return p.post('{"t":"chatWait"}'); p.chatAt = now; this.all({ t: 'chat', id: ++this.chatId, who: p.id, name: p.name, color: p.color, text }); }
      else if (m.t === 'call') { const now = Date.now(); if (now - (p.callAt || 0) < 5000) return; p.callAt = now; this.all({ t: 'called', from: p.id, x: Math.round(p.x), z: Math.round(p.z) }); }
      else if (m.t === 'voiceSignal') { const q = this.players.get(m.to); if (q?.joined && q !== p && JSON.stringify(m.data || 0).length < 12000) q.post(JSON.stringify({ t: 'voiceSignal', from: p.id, data: m.data })); }
      else if (m.t === 'emote') { if (m.key === 'playSlap') { this.realm.startMove(p, 'slap'); return; } const n = m.key === 'random' ? 1 + Math.floor(Math.random() * 5) : EMOTES.indexOf(m.key); if (n < 0 || n > 5) return; p.emote = p.emote === n ? 0 : n; p.emoteAge = 0; p.emoteUntil = EMOTE_MS[p.emote] ? Date.now() + EMOTE_MS[p.emote] : 0; }
    }
    run() { // Keeps real time even when the browser slows the timer down.
      const now = performance.now(), gone = Math.min(1, (now - this.last) / 1000); this.last = now; const alone = this.size < 2; if (this.paused && alone) return; /* With friends inside it never stops, also when you were reading something as they came in. */ this.debt += gone * (alone ? this.pace() : 1);
      let steps = 0; while (this.debt >= .05 && steps++ < 20) { this.debt -= .05; this.realm.tick(.05, Date.now()); } if (steps) this.share(steps);
    }
    share(steps = 1) { // The beat counts steps of 50 ms, so receivers can tell when this really happened.
      const R = this.realm, players = [...this.players.values()].filter(p => p.joined); if (!players.length) return; this.beat = this.beat + steps >>> 0; this.turn++; if (players.length > 1 && this.turn % 16 === 0) { const crew = JSON.stringify({ t: 'crew', p: players.map(p => [p.id, Math.round(p.x), Math.round(p.z), +Math.max(0, p.hp / (p.maxHp || 1)).toFixed(2), p.hero.level]) }); for (const p of players) p.post(crew); } // Where everybody is, also those too far away to see.
      const poses = players.map(p => ({ ...p, countering: p.counterUntil > R.time, attackPlayful: R.safe(p) })), bullets = R.bullets.slice(0, 120), data = encodeRoomState(this.beat, 0, poses, bullets), moves = R.events.splice(0), fx = R.takeFx(), mail = R.takeMail();
      for (const p of players) {
        p.post(NET.interestSnapshot(data, players, bullets, p, PLAYER_BYTES, GLOB_BYTES)); if (this.turn % 2 === 0) p.post(JSON.stringify(R.view(p)));
        const near = q => q.all || q.i === p.id || q.j === p.id || Math.hypot(q.x - p.x, q.z - p.z) < (q.w9 ? 420 : 60) /* w9: seen from far away, the dragon */, a = moves.filter(near), b = fx.filter(near); if (a.length) p.post(JSON.stringify({ t: 'fx', events: a.slice(-90) })); if (b.length) p.post(JSON.stringify({ t: 'realmFx', events: b.slice(-120) }));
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
  const ICE = { config: { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun1.l.google.com:19302' }, { urls: 'stun:stun.cloudflare.com:3478' }] } };
  // The way over our own server (slimo-world-relay.js). It works on every network, also where two phones cannot reach each other.
  // Everything for all friends goes out in one bundle each beat: [kind, friend, length, bytes]. kind 0: text, 1: bytes, 2: came or left.
  let codes = null, words = null; const NOBODY = 4004, TAKEN = 4009, FULL = 4010, text = { encode: s => (codes ||= new TextEncoder()).encode(s) }, plain = { decode: b => (words ||= new TextDecoder()).decode(b) }, base = () => { const u = new URL(typeof slimoWorker === 'string' ? slimoWorker : 'https://slimo-meadow.balochnajool.workers.dev'); u.protocol = u.protocol === 'https:' ? 'wss:' : 'ws:'; return u; };
  const relayTo = (id, role, key = '') => { const u = base(); u.pathname = '/world/' + id; u.searchParams.set('role', role); if (key) u.searchParams.set('key', key); const ws = new WebSocket(u); ws.binaryType = 'arraybuffer'; return ws; };
  // The short way. Our server stands in another part of the world, so everything that goes over it arrives a quarter of a second late, even between
  // two phones on one table. So the two also look for a way straight to each other, and only talk about how over the server. Where they find
  // one it carries everything: positions on a channel that never waits for a lost packet, words on one that keeps the order. Where they do
  // not, or when it breaks, the server goes on as before. say: tells the other side something over the server. deliver: what has arrived.
  const RTC = '{"t":"rtc"', QUIET = 4000;
  function way(say, starts, deliver) {
    let pc = null, fast = null, main = null, on = false, ready = false, hold = [], heard = 0, early = [], tries = 0, dead = false, again = 0; const now = () => performance.now(), tell = m => { try { say(JSON.stringify({ t: 'rtc', ...m })); } catch {} };
    function stop(loud) { if (!pc) return; const old = pc; pc = fast = main = null; on = ready = false; early = []; const left = hold; hold = []; for (const d of left) deliver(d); try { old.close(); } catch {} if (loud) tell({ off: 1 }); if (starts && !dead && tries < 4) { clearTimeout(again); again = setTimeout(begin, 6000 * tries); } }
    function wire(ch) {
      if (ch.label === 'fast') fast = ch; else main = ch; ch.binaryType = 'arraybuffer'; const mine = pc; ch.onopen = () => { if (pc !== mine || on || fast?.readyState !== 'open' || main?.readyState !== 'open') return; heard = now(); tell({ go: 1 }); on = true; }; // From here on I use the short way. The word itself goes over the server, behind everything I sent there before.
      ch.onmessage = e => { if (pc !== mine) return; heard = now(); if (e.data === '.') return; if (ch === main && !ready) { hold.push(e.data); return; } deliver(e.data); }; ch.onclose = () => { if (pc === mine) stop(true); };
    }
    function open() { stop(false); pc = new RTCPeerConnection(ICE.config); const mine = pc; pc.onicecandidate = e => { if (pc === mine && e.candidate) tell({ c: e.candidate.toJSON() }); }; pc.ondatachannel = e => { if (pc === mine) wire(e.channel); }; pc.onconnectionstatechange = () => { if (pc === mine && mine.connectionState === 'failed') stop(true); }; return mine; }
    async function begin() { if (dead || typeof RTCPeerConnection !== 'function') return; tries++; try { const mine = open(); wire(mine.createDataChannel('fast', { ordered: false, maxRetransmits: 0 })); wire(mine.createDataChannel('main')); await mine.setLocalDescription(await mine.createOffer()); if (pc === mine) tell({ o: mine.localDescription.sdp }); } catch { stop(false); } }
    async function take(m) {
      try {
        if (m.o && !starts) { const mine = open(); await mine.setRemoteDescription({ type: 'offer', sdp: m.o }); const c = early; early = []; for (const q of c) await mine.addIceCandidate(q).catch(() => {}); await mine.setLocalDescription(await mine.createAnswer()); if (pc === mine) tell({ a: mine.localDescription.sdp }); }
        else if (m.a && starts && pc) { const mine = pc; await mine.setRemoteDescription({ type: 'answer', sdp: m.a }); const c = early; early = []; for (const q of c) await mine.addIceCandidate(q).catch(() => {}); }
        else if (m.c && pc) { if (pc.remoteDescription) await pc.addIceCandidate(m.c); else if (early.length < 60) early.push(m.c); }
        else if (m.go && pc) { ready = true; const left = hold; hold = []; for (const d of left) deliver(d); }
        else if (m.off) stop(false);
      } catch { stop(true); }
    }
    let idle = 0; const beat = setInterval(() => { if (++idle % 40 === 0) tell({ k: 1 }); /* so nobody hangs up on the server way meanwhile */ if (!on) return; if (idle % 60 === 0) tries = 1; if (now() - heard > QUIET) return stop(true); try { if (fast?.readyState === 'open' && fast.bufferedAmount < 4000) fast.send('.'); } catch {} }, 500);
    if (starts) setTimeout(begin, 300);
    // True when it went the short way. Positions are dropped when the line is full: the next ones are newer anyway.
    const send = data => { if (!on) return false; try { if (typeof data === 'string') { if (main.readyState !== 'open') { stop(true); return false; } main.send(data); } else if (fast.readyState === 'open' && fast.bufferedAmount < 24000) fast.send(data); return true; } catch { stop(true); return false; } };
    return { take, send, stop() { dead = true; clearInterval(beat); clearTimeout(again); stop(false); }, get direct() { return on && ready; } };
  }
  const ways = new Set();
  function host(mine, id, key) {
    const seats = new Map(); let ws = null, out = [], size = 0, due = 0, dead = false, tries = 0, ready = null; const over = { destroy() { dead = true; clearTimeout(due); try { put(2, 255, ''); flush(); ws?.close(1000); } catch {} for (const s of seats.values()) s.leave(); seats.clear(); }, relay: true }; const gone = to => { const s = seats.get(to); if (!s) return; ways.delete(s.way); s.way.stop(); s.leave(); seats.delete(to); };
    const flush = () => { due = 0; if (!out.length) return; const all = new Uint8Array(size); let o = 0; for (const p of out) { all.set(p, o); o += p.length; } out = []; size = 0; if (ws?.readyState === 1) ws.send(all); };
    const put = (kind, to, data) => { const body = typeof data === 'string' ? text.encode(data) : data instanceof ArrayBuffer ? new Uint8Array(data) : new Uint8Array(data.buffer, data.byteOffset, data.byteLength), p = new Uint8Array(6 + body.length); p[0] = kind; p[1] = to; new DataView(p.buffer).setUint32(2, body.length); p.set(body, 6); out.push(p); size += p.length; if (size > 400000) flush(); else due ||= setTimeout(flush, 0); };
    const seat = to => { gone(to); let short = null; const s = mine.seat(data => { if (short?.send(data)) return; if (ws?.readyState !== 1 || ws.bufferedAmount > 160000 && typeof data !== 'string') return; put(typeof data === 'string' ? 0 : 1, to, data); }), q = { take: s.take, leave: () => { ways.delete(short); short.stop(); s.leave(); } }; short = q.way = way(m => { if (ws?.readyState === 1) put(0, to, m); }, false, data => s.take(data)); ways.add(short); seats.set(to, q); };
    const start = () => { const now = ws = relayTo(id, 'host', key); now.onmessage = e => {
      const v = new DataView(e.data); for (let o = 0; o + 6 <= e.data.byteLength;) { const kind = v.getUint8(o), from = v.getUint8(o + 1), n = v.getUint32(o + 2), body = e.data.slice(o + 6, o + 6 + n); o += 6 + n; if (kind === 2) { const what = plain.decode(body); if (from === 255) { tries = 0; ready?.ok(over); ready = null; } else if (what === '1') { if (!seats.has(from)) seat(from); } else gone(from); } else { const s = seats.get(from), d = kind ? body : plain.decode(body); if (!kind && d.startsWith(RTC)) { try { void s?.way.take(JSON.parse(d)); } catch {} } else s?.take(d); } }
    }; now.onclose = e => { if (dead || ws !== now) return; if (ready) { dead = true; ready.no(Object.assign(Error('The friend service did not answer. Try again in a moment.'), { type: e.code === TAKEN ? 'unavailable-id' : 'relay' })); ready = null; return; } if (room !== mine) return; setTimeout(() => { if (!dead) start(); }, Math.min(4000, 250 * 2 ** tries++)); }; };
    return new Promise((ok, no) => { const timer = setTimeout(() => { if (ready) { ready = null; over.destroy(); no(Object.assign(Error('The friend service did not answer. Try again in a moment.'), { type: 'relay' })); } }, 9000); ready = { ok: v => { clearTimeout(timer); ok(v); }, no: v => { clearTimeout(timer); no(v); } }; start(); });
  }
  // Opens your running world to friends and returns the code.
  // Given a code, it takes over that one: the friend next in line does this when the host is gone.
  async function invite(keep) {
    if (!room) throw Error('Enter your world first.'); if (code) return code; const mine = room, key = Array.from(crypto.getRandomValues(new Uint8Array(12)), n => LETTERS[n % LETTERS.length]).join(''); let direct = false;
    for (let tries = 0; tries < 3; tries++) {
      const id = keep ? keep + (tries ? SPARE : '') : Array.from(crypto.getRandomValues(new Uint8Array(5)), n => LETTERS[n % LETTERS.length]).join('');
      try {
        if (!direct) { const p = await host(mine, id, key).catch(e => { if (e.type === 'relay') direct = true; else throw e; }); if (p) { if (room !== mine) { p.destroy(); throw Error('That world was closed.'); } peer = p; return code = keep || id; } }
        await loadPeer(); // Our server cannot be reached: phones and computers talk to each other directly, where the network lets them.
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
    const pipe = new Pipe(), id = clean(text, 12).toUpperCase().replace(/[^A-Z0-9]/g, ''); let ws = null, second = null, left = false, short = null; const cut = () => { if (short) { ways.delete(short); short.stop(); short = null; } }; pipe.onleave = () => { left = true; cut(); try { ws?.close(1000); second?.close(); } catch {} };
    const stop = (why, gone = false) => { if (left || pipe.readyState === 3) return; cut(); pipe.reason = why; pipe.gone = gone; pipe.close(); };
    // Not on our server: the old way, from one to the other.
    const other = () => { if (left) return; second = joinDirect(text, wait, spare); second.addEventListener('open', () => { pipe.out = data => second.send(data); pipe.open(); }); second.addEventListener('message', e => pipe.take(e.data)); second.addEventListener('close', () => stop(second.reason, second.gone)); };
    const go = name => { let opened = false; const now = ws = relayTo(name, 'friend'), timer = setTimeout(() => { if (!opened) { now.onclose = null; now.close(); other(); } }, 8000); now.onmessage = e => { if (opened) { if (typeof e.data === 'string' && e.data.startsWith(RTC)) { try { void short?.take(JSON.parse(e.data)); } catch {} return; } return pipe.take(e.data); } opened = true; clearTimeout(timer); short = way(m => { if (now.readyState === 1) now.send(m); }, true, data => pipe.take(data)); ways.add(short); pipe.out = data => { if (short?.send(data)) return; if (now.readyState === 1 && (typeof data === 'string' || now.bufferedAmount < 60000)) now.send(data); }; pipe.open(); }; // Its first word: you are in.
      now.onclose = e => { clearTimeout(timer); if (left) return; if (e.code === NOBODY) { if (name === id && !spare) go(id + SPARE); else stop('No open world has that code. Ask your friend to check it.', true); } else if (e.code === FULL) stop('This world is full.'); else if (opened) stop(e.code === 4001 ? 'Your friend closed the world.' : 'The connection to your friend was lost.', e.code === 4001); else other(); }; };
    setTimeout(() => go(id + (spare ? SPARE : '')), 0); return pipe;
  }
  function joinDirect(text, wait = 15000, spare = false) {
    const pipe = new Pipe(), id = clean(text, 12).toUpperCase().replace(/[^A-Z0-9]/g, ''); let mine = null; const both = !spare;
    const fail = e => { if (pipe.readyState === 3) return; pipe.reason = why(e); pipe.gone = e?.type === 'peer-unavailable'; pipe.close(); };
    loadPeer().then(() => { mine = new Peer(ICE); const timer = setTimeout(() => fail(Error('Your friend’s world did not answer. Their game must stay open.')), wait), call = () => { const link = mine.connect(named(id + (spare ? SPARE : '')), { serialization: 'raw', reliable: true }); link.on('open', () => { clearTimeout(timer); pipe.out = data => { if (link.open) link.send(data); }; pipe.open(); }); link.on('data', async data => pipe.take(data instanceof Blob ? await data.arrayBuffer() : data)); link.on('close', () => fail(Error('Your friend closed the world.'))); link.on('error', fail); link.on('iceStateChanged', s => { if (s === 'failed') fail(Error('The connection to your friend was lost.')); }); };
      mine.on('error', e => { if (e?.type === 'peer-unavailable' && !spare && !pipe.readyState) { spare = true; call(); } else if (pipe.readyState !== 1 || e?.type === 'webrtc') { clearTimeout(timer); fail(e); } }); mine.on('open', () => { if (!pipe.readyState && spare !== both) call(); }); }).catch(fail);
    pipe.onleave = () => { try { mine?.destroy(); } catch {} }; return pipe;
  }
  return { Pipe, RealmRoom, openWorld, joinWorld, invite, closeWorld, way, /* how many friends are reached the short way */ get direct() { return [...ways].filter(w => w.direct).length; }, get room() { return room; }, get code() { return code; } };
})();
