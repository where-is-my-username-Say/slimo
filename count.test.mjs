// Counting without names: only known steps, sums per day, and only the owner may read them.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs'; import './slimo-count.js';
const C = globalThis.SlimoCount, read = f => readFileSync(new URL('./' + f, import.meta.url), 'utf8');
test('only known steps get through, each once', () => { const q = C.clean({ n: 1, p: 1, name: 'x', s: [['open', 0], ['open', 1], ['<b>', 0], ['slap', 99], ['slap', 2], ['move', 1.5], 'x', null] }); assert.deepEqual(q, { fresh: 1, phone: 1, list: [['open', 0], ['slap', 2]] }); assert.deepEqual(C.clean(null).list, []); assert.deepEqual(C.clean({ s: 'open' }).list, []); });
test('times go into rough slots and the middle is found', () => { assert.equal(C.slot(3), 0); assert.equal(C.slot(45), 2); assert.equal(C.slot(1e6), 7); assert.equal(C.middle([1, 5, 1, 0, 0, 0, 0, 0]), 1); assert.equal(C.middle([0, 0]), -1); });
test('nothing that says who somebody is leaves the browser or is stored', () => { const src = read('slimo-count.js'); assert.match(src, /JSON\.stringify\(\{ n: fresh \? 1 : 0, p: coarse \? 1 : 0, s \}\)/); assert.doesNotMatch(src, /localStorage|cookie|username/i); assert.match(read('accounts.mjs'), /steps\(day INTEGER, step TEXT, slot INTEGER, fresh INTEGER, phone INTEGER, n INTEGER/); assert.match(read('slimo-layout.js'), /\['count'/); });
test('the server adds up, and only the owner reads', async () => {
  const { DatabaseSync } = await import('node:sqlite'), { registerHooks } = await import('node:module'); if (!registerHooks) return;
  registerHooks({ resolve(s, c, next) { return s === 'cloudflare:workers' ? { url: 'data:text/javascript,export class DurableObject{constructor(ctx,env){this.ctx=ctx;this.env=env}}', shortCircuit: true } : next(s, c); } });
  const { SlimoAccounts } = await import('./accounts.mjs'), db = new DatabaseSync(':memory:'), sql = { exec(q, ...a) { const s = db.prepare(q), rows = /^\s*(SELECT|PRAGMA)/i.test(q) || /RETURNING/i.test(q) ? s.all(...a) : (s.run(...a), []); return { toArray: () => rows }; } };
  const env = { SLIMO_ORIGIN: 'https://slimo.test' }, A = new SlimoAccounts({ storage: { sql, getAlarm: async () => 1, setAlarm: async () => {} }, blockConcurrencyWhile: f => f(), waitUntil() {} }, env);
  const post = (data, origin = env.SLIMO_ORIGIN) => A.fetch(new Request('https://slimo.test/api/slimo/count', { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: origin }, body: JSON.stringify(data) }));
  for (let i = 0; i < 3; i++) assert.equal((await post({ n: 1, p: 1, s: [['open', 0], ['slap', 2]] })).status, 200); assert.equal((await post({ s: [['open', 0]] }, 'https://bad.test')).status, 403);
  assert.deepEqual(db.prepare('SELECT step,slot,fresh,phone,n FROM steps ORDER BY step').all().map(r => ({ ...r })), [{ step: 'open', slot: 0, fresh: 1, phone: 1, n: 3 }, { step: 'slap', slot: 2, fresh: 1, phone: 1, n: 3 }]);
  assert.equal((await A.fetch(new Request('https://slimo.test/api/slimo/numbers'))).status, 403);
  for (let i = 0; i < 320; i++) await post({ s: [['move', 0]] }); assert.ok(db.prepare("SELECT n FROM steps WHERE step='move'").get().n <= 300, 'a flood stops counting');
});
