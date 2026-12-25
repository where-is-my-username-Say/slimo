'use strict';
// The sounds of the game: slaps, spit, hits, wings, coins, chickens. Real recordings (public domain) and struck notes, mixed by
// sculpt/make-sounds.py into one file, sounds.bin. Most have several takes, so the same slap is never heard twice in a row.
// A take is packed with four bits per sample and unpacked the first time it is heard. Until the file is here, slimo-audio-synth.js plays.
// "x!" is the heavy take of x, "film-x" the one for the films, "amb-x" a loop of the world. Loads before slimo-game.js.
globalThis.SlimoSounds = (() => {
  const S = { head: null, data: null, base: 0, job: null, failed: 0, made: new Map(), last: new Map() };
  const STEP = [7, 8, 9, 10, 11, 12, 13, 14, 16, 17, 19, 21, 23, 25, 28, 31, 34, 37, 41, 45, 50, 55, 60, 66, 73, 80, 88, 97, 107, 118, 130, 143, 157, 173, 190, 209, 230, 253, 279, 307, 337, 371, 408, 449, 494, 544, 598, 658, 724, 796, 876, 963, 1060, 1166, 1282, 1411, 1552, 1707, 1878, 2066, 2272, 2499, 2749, 3024, 3327, 3660, 4026, 4428, 4871, 5358, 5894, 6484, 7132, 7845, 8630, 9493, 10442, 11487, 12635, 13899, 15289, 16818, 18500, 20350, 22385, 24623, 27086, 29794, 32767], NEXT = [-1, -1, -1, -1, 2, 4, 6, 8];
  function open(bytes) { const view = new DataView(bytes), n = view.getUint32(0, true); S.head = JSON.parse(new TextDecoder().decode(new Uint8Array(bytes, 4, n))); S.data = new Uint8Array(bytes); S.base = 4 + n; return S.head; }
  function load() { if (S.head || S.job || S.failed > 3) return S.job; return S.job = fetch('./sounds.bin').then(r => { if (!r.ok) throw Error('HTTP ' + r.status); return r.arrayBuffer(); }).then(open).catch(e => { S.failed++; console.warn('Could not load the sounds:', e); return null; }).finally(() => { S.job = null; }); }
  // One take as plain samples.
  function unpack([at, count, index]) {
    const out = new Float32Array(count), d = S.data; let v = 0, ix = index; for (let i = 0; i < count; i++) {
      const byte = d[S.base + at + (i >> 1)], b = i & 1 ? byte >> 4 : byte & 15, s = STEP[ix]; let q = s >> 3; if (b & 4) q += s; if (b & 2) q += s >> 1; if (b & 1) q += s >> 2;
      v += b & 8 ? -q : q; v = v > 32767 ? 32767 : v < -32768 ? -32768 : v; ix += NEXT[b & 7]; ix = ix < 0 ? 0 : ix > 88 ? 88 : ix; out[i] = v / 32000;
    } return out;
  }
  const has = kind => !!S.head && Object.hasOwn(S.head.cues, kind), film = kind => has('film-' + kind) ? 'film-' + kind : kind;
  // The next take of a sound: { buffer, gain }, or null while there is none.
  function take(ctx, kind, heavy = false) {
    if (!S.head) { load(); return null; } const id = heavy && has(kind + '!') ? kind + '!' : kind; if (!has(id)) return null;
    const list = S.head.cues[id], old = S.last.get(id) ?? -1; let n = 0; if (list.length > 1) { n = Math.floor(Math.random() * (list.length - (old < 0 ? 0 : 1))); if (old >= 0 && n >= old) n++; } S.last.set(id, n);
    const row = list[n], key = row[0]; let made = S.made.get(key); if (!made || made.ctx !== ctx) { const samples = unpack(row), buffer = ctx.createBuffer(1, samples.length, S.head.rate); buffer.getChannelData(0).set(samples); made = { ctx, buffer }; S.made.set(key, made); }
    return { buffer: made.buffer, gain: row[3] };
  }
  return { load, open, take, has, film, unpack, S, get ready() { return !!S.head; } };
})();
