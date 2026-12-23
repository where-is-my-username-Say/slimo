import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import './slimo-isles.js'; import './slimo-firm.js'; import './slimo-world.js';
const read = f => readFileSync(new URL(f, import.meta.url), 'utf8'), server = read('./server.js'), W = globalThis.SlimoWorld;
test('the server knows the numbers of the world without loading it', () => {
  assert.equal(+server.match(/PROTOCOL=(\d+)/)[1], W.protocol); assert.equal(+server.match(/DUEL_PROTOCOL=(\d+)/)[1], W.duelProtocol); assert.equal(+server.match(/CAP=(\d+)/)[1], +read('./worker.js').match(/CAP=(\d+)/)[1]);
});
test('Cloudflare starts server.js, and nothing it loads at the start makes the world', () => {
  assert.match(read('./wrangler.jsonc'), /"main": "server\.js"/); const seen = new Set(), walk = f => { if (seen.has(f)) return; seen.add(f); if (f.includes('generated')) return; for (const m of read(f).matchAll(/^(?:import|export)[^'(\n]*'(\.\/[^']+)'/gm)) walk(m[1]); }; walk('./server.js'); assert.ok(seen.size > 2); for (const f of ['./slimo-world.js', './worker.js', './accounts.mjs']) assert.ok(!seen.has(f), f);
  for (const name of ['GameRoom', 'SlimoAccounts', 'DuelRelay']) assert.match(server, new RegExp('export (class|\\{) ' + name));
});
