'use strict';
// Keeps the save file safe. Every write is read back, a good copy is kept beside it, and a damaged file is put aside
// instead of being written over. Also turns a save into a code you can keep or move to another phone, and back.
// Loads before slimo-solo-ui.js, which owns the save itself.
globalThis.SlimoStore = (() => {
  const COPY = '.backup', BAD = '.damaged', HEAD = 'SLIMO', EVERY = 60000; let onFail = () => {}, failing = false, copied = -Infinity;
  const isSave = v => !!v && typeof v === 'object' && !Array.isArray(v), box = () => { try { return globalThis.localStorage; } catch { return null; } };
  const parse = raw => { try { const v = JSON.parse(raw); return isSave(v) ? v : null; } catch { return null; } };
  // Returns { data, from }. from is 'new', 'save', or 'backup' when the main file was damaged.
  function load(key) {
    const s = box(); if (!s) return { data: null, from: 'new' }; let raw = null, spare = null; try { raw = s.getItem(key); spare = s.getItem(key + COPY); } catch { return { data: null, from: 'new' }; }
    const main = raw === null ? null : parse(raw); if (main) return { data: main, from: 'save' }; if (raw !== null) try { s.setItem(key + BAD, raw); } catch {}
    const back = spare === null ? null : parse(spare); return back ? { data: back, from: 'backup' } : { data: null, from: 'new' };
  }
  function write(key, value, now = Date.now()) {
    const s = box(), raw = JSON.stringify(value); let ok = false;
    for (let tries = 0; tries < 2 && !ok && s; tries++) { try { s.setItem(key, raw); ok = s.getItem(key) === raw; } catch { try { s.removeItem(key + BAD); } catch {} } } // Full? Make room and try once more.
    if (ok && now - copied > EVERY) { copied = now; try { s.setItem(key + COPY, raw); } catch {} }
    if (!ok && !failing) onFail(); failing = !ok; return ok;
  }

  // ------------------------------------------------------------ codes: SLIMO1 is plain, SLIMO2 is squeezed. The last part is a check.
  const sum = bytes => { let h = 2166136261; for (const b of bytes) h = Math.imul(h ^ b, 16777619); return (h >>> 0).toString(36); };
  const to64 = bytes => { let t = ''; for (let i = 0; i < bytes.length; i += 4096) t += String.fromCharCode(...bytes.subarray(i, i + 4096)); return btoa(t).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
  const from64 = text => Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
  async function through(bytes, stream, most = Infinity) { const w = stream.writable.getWriter(); w.write(bytes).catch(() => {}); w.close().catch(() => {}); const r = stream.readable.getReader(), parts = []; let n = 0; for (;;) { const { done, value } = await r.read(); if (done) break; n += value.length; if (n > most) { r.cancel().catch(() => {}); throw Error('This code is too large.'); } parts.push(value); } const out = new Uint8Array(n); let at = 0; for (const p of parts) { out.set(p, at); at += p.length; } return out; }
  async function encode(data) {
    const plain = new TextEncoder().encode(JSON.stringify(data)); let bytes = plain, kind = 1;
    if (typeof CompressionStream === 'function' && typeof DecompressionStream === 'function') try { bytes = await through(plain, new CompressionStream('deflate')); kind = 2; } catch { bytes = plain; kind = 1; }
    return HEAD + kind + '.' + to64(bytes) + '.' + sum(bytes) + '.END';
  }
  async function decode(text) {
    const m = String(text ?? '').replace(/\s+/g, '').match(/SLIMO([12])\.([A-Za-z0-9_-]+)\.([a-z0-9]+)\.END/); if (!m) throw Error(/SLIMO[12]\./.test(text) ? 'Part of the code is missing. Copy all of it, up to END.' : 'That is not a Slimo save code.'); if (m[2].length > 400000) throw Error('This code is too large.');
    let bytes; try { bytes = from64(m[2]); } catch { throw Error('Part of the code is missing. Copy all of it.'); } if (sum(bytes) !== m[3]) throw Error('Part of the code is missing. Copy all of it.');
    if (m[1] === '2') { if (typeof DecompressionStream !== 'function') throw Error('This browser is too old to open the code. Update it first.'); bytes = await through(bytes, new DecompressionStream('deflate'), 2e6); }
    const data = parse(new TextDecoder().decode(bytes)); if (!data) throw Error('That code holds no save.'); return data;
  }
  return { load, write, encode, decode, get failing() { return failing; }, set onFail(f) { onFail = f; } };
})();
