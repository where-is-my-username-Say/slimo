'use strict';
// Counting without names: how many people get how far in their first minutes, so that the start of the game can be made better.
// A visit sends each step once: which step, roughly after how long, phone or computer, new or not. No name, no number of a
// player, nothing kept on the device, no address stored. Sums per day are all there is. Off in Options, and for browsers that ask not to be followed.
// Both sides run the rules at the top. The server's part: accounts.mjs (/api/slimo/count). The owner's page: numbers.html.
globalThis.SlimoCount = (() => {
  const STEPS = [['open', 'Opened the game'], ['loaded', 'Loading finished'], ['world', 'Went into the world'], ['film', 'First film began'], ['skip', 'Skipped the film'], ['move', 'First steps'], ['slap', 'First slap'],
    ['chase', 'Chase of the thief began'], ['caught', 'Chase finished'], ['death', 'Was beaten'], ['boss', 'Stood before a boss'], ['bossdown', 'Beat a boss'], ['yard', 'Has a yard'], ['invite', 'Invited a friend'], ['friend', 'A friend was there'],
    ['min3', 'Played 3 minutes'], ['min10', 'Played 10 minutes'], ['min30', 'Played 30 minutes'], ['min60', 'Played an hour']];
  const ids = STEPS.map(s => s[0]), SOON = [10, 30, 60, 180, 600, 1800, 3600], slot = s => { const i = SOON.findIndex(n => s <= n); return i < 0 ? SOON.length : i; };
  // What arrives is only trusted as far as it is one of the words above. Anything else is thrown away.
  function clean(raw) {
    const seen = new Set(), list = []; for (const q of Array.isArray(raw?.s) ? raw.s.slice(0, 40) : []) if (Array.isArray(q) && ids.includes(q[0]) && !seen.has(q[0]) && Number.isInteger(q[1]) && q[1] >= 0 && q[1] <= SOON.length) { seen.add(q[0]); list.push([q[0], q[1]]); }
    return { fresh: raw?.n === 1 ? 1 : 0, phone: raw?.p === 1 ? 1 : 0, list };
  }
  // The slot in the middle: half were faster.
  function middle(slots) { const all = slots.reduce((a, b) => a + b, 0); if (!all) return -1; let sum = 0; for (let i = 0; i < slots.length; i++) { sum += slots[i]; if (sum * 2 >= all) return i; } return slots.length - 1; }
  const rules = { STEPS, ids, SOON, slot, clean, middle };
  if (typeof document === 'undefined' || typeof mode === 'undefined') return Object.freeze(rules);

  const NET = () => globalThis.SlimoRealmNet, done = new Set(); let wait = [], fresh = null, stood = null, played = 0, was = 0, last = 0;
  const may = () => settings.count !== false && navigator.doNotTrack !== '1' && !navigator.globalPrivacyControl && location.protocol === 'https:' && location.hostname !== 'appassets.androidplatform.net';
  function step(id) { if (done.has(id) || !ids.includes(id)) return; done.add(id); wait.push([id, slot(performance.now() / 1000)]); }
  function send() { if (!wait.length || !may()) return; const s = wait; wait = []; try { navigator.sendBeacon('/api/slimo/count', new Blob([JSON.stringify({ n: fresh ? 1 : 0, p: coarse ? 1 : 0, s })], { type: 'application/json' })); } catch {} }
  function look() {
    const now = performance.now(), h = SlimoSave.get()?.world; if (fresh === null && h) fresh = !(h.kills > 0) && !(h.level > 1) && !(h.story?.seen?.length);
    if (mode !== 'lobby' || document.readyState === 'complete' && now > 1500) step('loaded');
    if (mode === 'public' && publicRoom.id) {
      step('world'); const p = state.p[0], F = globalThis.SlimoCinema?.on; if (F) step('film'); else { stood ||= [p.x, p.z]; if (Math.hypot(p.x - stood[0], p.z - stood[1]) > 1.5) step('move'); }
      if (globalThis.SlimoChase?.state) { step('chase'); if (SlimoChase.state.over) step('caught'); }
      if (p.hp <= 0) step('death'); if (h?.yard) step('yard'); if (Object.values(h?.bosses || {}).some(n => n > 0)) step('bossdown'); if (NET()?.room?.players?.size > 1 || globalThis.SlimoLand?.G?.kind === 'friend') step('friend');
      if (NET()?.code) step('invite');
      for (const m of globalThis.SlimoLandView?.all?.() || []) if (m.rank === 'boss' && Math.hypot(m.x - p.x, m.z - p.z) < 16) step('boss');
      if (was && !document.hidden) played += Math.min(5, (now - was) / 1000); for (const n of [3, 10, 30, 60]) if (played > n * 60) step('min' + n);
    }
    was = now; if (wait.length && now - last > 60000) { last = now; send(); }
  }
  step('open'); setInterval(() => { try { look(); } catch {} }, 1000);
  document.addEventListener('click', e => { if (globalThis.SlimoCinema?.on && e.target?.textContent === 'Skip') step('skip'); }, true);
  addEventListener('visibilitychange', () => { if (document.hidden) send(); }); addEventListener('pagehide', send);
  return Object.freeze({ ...rules, step, send, get waiting() { return wait; } });
})();
