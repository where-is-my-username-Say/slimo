import { DurableObject } from 'cloudflare:workers';

// The way between you and your friends when phones cannot reach each other directly (most mobile networks do not allow that). One
// object for each world code. It only hands packets on: the world itself runs in the browser of whoever opened it.
// Host packets are bundles of parts: [kind, friend, length (4 bytes), bytes]. kind 0: text, 1: bytes, 2: friend came (1) or left (0).
export const CAP = 7, WAIT = 9000, GONE = 4001, NOBODY = 4004, TAKEN = 4009, FULL = 4010;
const text = new TextEncoder(), plain = new TextDecoder();
export const part = (kind, id, data) => { const body = typeof data === 'string' ? text.encode(data) : new Uint8Array(data), out = new Uint8Array(6 + body.length); out[0] = kind; out[1] = id; new DataView(out.buffer).setUint32(2, body.length); out.set(body, 6); return out; };
export class WorldRelay extends DurableObject {
  constructor(ctx, env) { super(ctx, env); this.host = null; this.key = ''; this.friends = new Map(); this.rates = new Map(); this.who = new Map(); this.timer = 0; }
  // Kept awake while a world is open: it has to remember who belongs together.
  open(ws, me) { ws.binaryType = 'arraybuffer'; ws.accept(); this.who.set(ws, me); ws.addEventListener('message', e => this.message(ws, e.data)); ws.addEventListener('close', () => this.closed(ws)); ws.addEventListener('error', () => this.closed(ws)); }
  tell(ws, data) { try { ws.send(data); return true; } catch { return false; } }
  async fetch(req) {
    if (req.headers.get('Upgrade')?.toLowerCase() !== 'websocket') return new Response('WebSocket required', { status: 426 });
    const u = new URL(req.url), role = u.searchParams.get('role') === 'host' ? 'host' : 'friend', key = String(u.searchParams.get('key') || '').slice(0, 40), pair = new WebSocketPair(), [client, server] = Object.values(pair), no = (code, why) => { server.accept(); server.close(code, why); return new Response(null, { status: 101, webSocket: client }); };
    if (role === 'host') {
      if ((this.host || this.timer) && key !== this.key) return no(TAKEN, 'This code is in use');
      const old = this.host; this.key = key; this.host = server; clearTimeout(this.timer); this.timer = 0; this.open(server, { role }); if (old) try { old.close(1000, 'Replaced'); } catch {}
      this.tell(server, part(2, 255, 'ok')); for (const id of this.friends.keys()) this.tell(server, part(2, id, '1'));
    } else {
      if (!this.host && !this.timer) return no(NOBODY, 'No open world has that code'); if (this.friends.size >= CAP) return no(FULL, 'This world is full'); let id = 1; while (this.friends.has(id)) id++;
      this.open(server, { role, id }); this.friends.set(id, server); this.tell(server, '{"relay":"ok"}'); if (this.host) this.tell(this.host, part(2, id, '1'));
    }
    return new Response(null, { status: 101, webSocket: client });
  }
  // Nobody may flood the others.
  fits(ws, size, host) { const now = Date.now(); let r = this.rates.get(ws); if (!r || now - r.at >= 1000) this.rates.set(ws, r = { at: now, n: 0, bytes: 0 }); return ++r.n <= (host ? 200 : 120) && (r.bytes += size) <= (host ? 2500000 : 200000); }
  message(ws, raw) {
    const me = this.who.get(ws); if (!me) return; const size = typeof raw === 'string' ? raw.length : raw.byteLength; if (!this.fits(ws, size, me.role === 'host')) { ws.close(1008, 'Too much at once'); return; }
    if (me.role === 'friend') { if (this.friends.get(me.id) !== ws || size > 65536) return; if (this.host) this.tell(this.host, part(typeof raw === 'string' ? 0 : 1, me.id, raw)); return; }
    if (this.host !== ws || typeof raw === 'string') return; const view = new DataView(raw);
    for (let o = 0; o + 6 <= raw.byteLength;) { const kind = view.getUint8(o), id = view.getUint8(o + 1), n = view.getUint32(o + 2); o += 6; if (o + n > raw.byteLength) return; const body = raw.slice(o, o + n); o += n; if (kind === 2 && id === 255) { this.shut(); return; } const to = this.friends.get(id); if (!to) continue; if (kind === 2) { this.friends.delete(id); try { to.close(1000, 'Bye'); } catch {} } else if (!this.tell(to, kind ? body : plain.decode(body))) this.lost(to, id); }
  }
  lost(ws, id) { if (this.friends.get(id) !== ws) return; this.friends.delete(id); if (this.host) this.tell(this.host, part(2, id, '0')); }
  shut() { clearTimeout(this.timer); this.timer = 0; const all = [...this.friends.values()], host = this.host; this.friends.clear(); this.host = null; this.key = ''; for (const f of all) try { f.close(GONE, 'Your friend closed the world'); } catch {} try { host?.close(1000, 'Closed'); } catch {} }
  closed(ws) {
    const me = this.who.get(ws); this.who.delete(ws); this.rates.delete(ws); if (me?.role === 'friend') { this.lost(ws, me.id); return; } if (me?.role !== 'host' || this.host !== ws) return;
    this.host = null; clearTimeout(this.timer); this.timer = setTimeout(() => { this.timer = 0; if (!this.host) this.shut(); }, WAIT); // A phone that changes from Wi-Fi to mobile data comes back in a moment. The friends wait that long.
  }
}
