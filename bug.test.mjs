// The BUG? button: what gets through, what is kept, and that nobody can read it from outside.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs'; import './slimo-bug.js';
const B = globalThis.SlimoBug, read = f => readFileSync(new URL('./' + f, import.meta.url), 'utf8'), PIC = 'data:image/jpeg;base64,' + 'A'.repeat(200);
test('only text, a small jpeg and the facts get through', () => { assert.deepEqual(B.clean({ text: ' wall is gone ', info: '{}', pic: PIC, name: 'x' }), { text: 'wall is gone', info: '{}', pic: PIC }); for (const pic of ['data:text/html;base64,AAAA', 'https://x.test/a.jpg', PIC + '"><script>', 5, 'data:image/jpeg;base64,' + 'A'.repeat(600000)]) assert.equal(B.clean({ text: 'a', pic }).pic, ''); assert.equal(B.clean(null).text, ''); assert.equal(B.clean({ text: 'a'.repeat(9000) }).text.length, 1500); });
test('it does not say who you are', () => { assert.doesNotMatch(read('slimo-bug.js'), /username|slimoAccount|email|localStorage|cookie/i); });
test('the server keeps a report, stops a flood, wants the real page and shows reports to nobody', async () => {
  const { DatabaseSync } = await import('node:sqlite'), { registerHooks } = await import('node:module'); if (!registerHooks) return;
  registerHooks({ resolve(s, c, next) { return s === 'cloudflare:workers' ? { url: 'data:text/javascript,export class DurableObject{constructor(ctx,env){this.ctx=ctx;this.env=env}}', shortCircuit: true } : next(s, c); } });
  const { SlimoAccounts } = await import('./accounts.mjs'), db = new DatabaseSync(':memory:'), sql = { exec(q, ...a) { const s = db.prepare(q), rows = /^\s*(SELECT|PRAGMA)/i.test(q) || /RETURNING/i.test(q) ? s.all(...a) : (s.run(...a), []); return { toArray: () => rows }; } }, kept = [];
  const env = { SLIMO_ORIGIN: 'https://slimo.test', BUGS: { put: async (...a) => { kept.push(a); } } }, A = new SlimoAccounts({ storage: { sql, getAlarm: async () => 1, setAlarm: async () => {} }, blockConcurrencyWhile: f => f(), waitUntil() {} }, env);
  const post = (data, origin = env.SLIMO_ORIGIN) => A.fetch(new Request('https://slimo.test/api/slimo/bug', { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: origin }, body: JSON.stringify(data) }));
  assert.equal((await post({ text: 'people fly', info: '{"v":"1"}', pic: PIC })).status, 200); const [key, value, how] = kept[0]; assert.match(key, /^bug:\d+:[0-9a-f]{6}$/); assert.equal(JSON.parse(value).text, 'people fly'); assert.ok(how.expirationTtl > 86400);
  assert.ok((await post({ text: '  ' })).status >= 400); assert.equal((await post({ text: 'x' }, 'https://bad.test')).status, 403); let last = 0; for (let i = 0; i < 9; i++) last = (await post({ text: 'again' })).status; assert.equal(last, 429); assert.ok(kept.length <= 7);
  assert.ok((await A.fetch(new Request('https://slimo.test/api/slimo/bug'))).status >= 400);
});
