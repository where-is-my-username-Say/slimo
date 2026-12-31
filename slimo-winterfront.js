'use strict';
// The winter front: eight camps of the Snow Elf army in the far Farlands, for levels 185 to 250. Two forts on the Boreas tundra, three on the ridge, three at the abyss.
// Who has the level can teleport to one and walk through its gate. The garrison fights; when few are left a horn calls the general on his war bear out of the
// long tent. Beaten, a camp pays experience, gear and coins, the first time most, and after a while the army takes it back. Rules only (winterfront.test.mjs).
// slimo-farzone.js puts the camps into the land, slimo-winterfront-ui.js draws them. Loads after slimo-lake.js.
globalThis.SlimoWinter = (() => {
  const S = Math.sin, C = Math.cos, PI = Math.PI, TAU = PI * 2, hyp = Math.hypot, R = 25, GAP = 3.6, AWAY = 47, WAKE = 58, AGAIN = 40;
  // id, name, level, where, which way its main gate looks, how it is laid out
  const POSTS = [
    ['W1', 'Fort Boreas South', 185, 5126, 5021, PI], ['W2', 'Fort Boreas North', 195, 5688, 4168, PI], ['W3', 'Wolf Ridge', 205, 2576, 2092, PI / 2], ['W4', 'Frost-Spire Pass', 214, 2258, 1429, 0],
    ['W5', 'Snowblind Camp', 222, 3017, 1678, 0], ['W6', 'Abyss Watch', 230, 4985, 1961, 0], ['W7', 'Blizzard Gate', 238, 5494, 1800, 0], ['W8', 'The Last Wall', 245, 5852, 1586, 0]
  ].map(([id, name, level, x, z, yaw], i) => ({ id, i, name, level, x, z, yaw, tier: 0, gate: { x: x + S(yaw) * AWAY, z: z + C(yaw) * AWAY } }));
  const tiers = POSTS.map((q, i) => ({ hp: Math.round(330000 * 1.09 ** i / 1000) * 1000, def: 610 + i * 38, atk: 4250 + i * 250, elite: 3.5, big: 3.7, cap: 228 + i * 7, xp: Math.round(6500 * 1.135 ** i / 50) * 50, coins: [570 + i * 45, 760 + i * 60] }));
  const SPAN = POSTS.map(q => q.level - 5);
  const kinds = M => ({ 'frost-wolf': M('Front Wolf', .80, .85, 1.1, 6.6, 'leap', 9, 2.4, 0xdfe8f2), 'frost-shield': M('Shield Bearer', .90, 1.6, 1.1, 3.5, 'slam', 2.7, 2.8, 0x8b2a36), 'frost-bear': M('War Bear', 1.45, 1.9, 1.25, 4.4, 'charge', 10, 3, 0xd0d8e2) });
  // How far the woods stay back. Minus: no tree here.
  const clear = (X, Z) => { let d = 1e9; for (const q of POSTS) { if (Math.abs(X - q.x) > 90 || Math.abs(Z - q.z) > 90) continue; const t = Math.max(0, Math.min(AWAY + 6, (X - q.x) * S(q.yaw) + (Z - q.z) * C(q.yaw))); d = Math.min(d, hyp(X - q.x, Z - q.z) - R - 6, hyp(X - q.x - S(q.yaw) * t, Z - q.z - C(q.yaw) * t) - 7); } return d; };
  const at = (q, a, b) => [q.x + a * C(q.yaw) + b * S(q.yaw), q.z + b * C(q.yaw) - a * S(q.yaw)]; // a to the right, b out of the main gate
  const owns = h => h?.fl?.wf || 0, open = (h, i) => !!POSTS[i] && (h?.level || 1) >= POSTS[i].level, byId = id => POSTS.find(q => q.id === id);
  // What you should beat next: the first camp you may enter and never beat, else the hardest one you may enter.
  const next = h => { const l = POSTS.filter(q => open(h, q.i)); return l.find(q => !(owns(h) >> q.i & 1)) || ((h?.level || 1) < 250 ? l.at(-1) : null) || null; };

  // ------------------------------------------------------------ what stands there
  function build({ thing, box, post, pad }) {
    for (const q of POSTS) {
      const id = q.id.toLowerCase(), put = (n, kind, a, b, yaw, o = {}) => { const [x, z] = at(q, a, b); thing(id + '.' + n, kind, x, z, q.yaw + yaw, { n: q.i, ...o }); return [x, z]; }, solid = (n, a, b, yaw, hw, hd, h) => { const [x, z] = at(q, a, b); box(id + '.' + n, x, z, q.yaw + yaw, hw, hd, h); }, pole = (n, a, b, r, h) => { const [x, z] = at(q, a, b); post(id + '.' + n, x, z, r, h); };
      pad(q.x, q.z, 0, R + 2, R + 2, 12); { const [x, z] = at(q, 0, R + 11); pad(x, z, q.yaw, 6, 9, 9); }
      // The ring of the wall: 16 pieces, four of them open (the main gate, the back, both sides).
      const N = 16, half = R * Math.tan(PI / N); for (let k = 0; k < N; k++) { const a = k / N * TAU, u = S(a) * R, v = C(a) * R; if (k % 4 === 0) { const main = k === 0; put('gate' + k, 'wargate', u, v, a, { half, gap: GAP, main }); for (const e of [-1, 1]) { const w = (half - GAP) / 2, o = e * (GAP + w); solid('gate' + k + e, u + C(a) * o, v - S(a) * o, a, w, .55, 5); } } else { put('wall' + k, 'warwall', u, v, a, { half, seed: q.i * 20 + k }); solid('wall' + k, u, v, a, half, .55, 5); } }
      for (const [k, e] of [[0, -1], [1, 1]]) { const a = e * .56, u = S(a) * (R - 3.2), v = C(a) * (R - 3.2); put('tower' + k, 'wartower', u, v, a, { h: 8.4 }); solid('tower' + k, u, v, a, 1.55, 1.55, 14); }
      put('tent', 'wartent', 0, -14, 0, { w: 9, d: 11 }); solid('tent', 0, -13.9, 0, 4.7, 5.9, 5);
      for (const [k, a, b, y] of [[0, -14.5, -4, .9], [1, 14.5, -4, -.9], [2, -13.5, 7, 1.9], [3, 13.5, 7, -1.9]]) { put('hut' + k, 'warhut', a, b, y); pole('hut' + k, a, b, 2.3, 2.7); }
      put('fire', 'warfire', 0, 2, 0, {}); pole('fire', 0, 2, 1.25, 2); for (const [k, a, b] of [[0, -8.2, R - 1.4], [1, 8.2, R - 1.4], [2, -6.4, -8.6], [3, 6.4, -8.6]]) { put('basket' + k, 'warbasket', a, b, 0); pole('basket' + k, a, b, .45, 3); }
      for (const e of [-1, 1]) { put('gun' + e, 'wargun', e * 17, 13.2, e * .75, {}); { const [x, z] = at(q, e * 17, 13.2); box(id + '.gun' + e, x, z, q.yaw + e * .75, .9, 1.7, 2); } put('crate' + e, 'warcrates', e * 9.5, -17.5, e * .4, {}); pole('crate' + e, e * 9.5, -17.5, 1.7, 2.4); put('flag' + e, 'warflag', e * 5.6, R + 3.2, 0, { h: 7.4 }); pole('flag' + e, e * 5.6, R + 3.2, .3, 7); }
      { const [x, z] = at(q, 4.4, AWAY - 5); thing(id + '.sign', 'sign', x, z, q.yaw, { text: [q.name, 'Level ' + q.level] }); post(id + '.sign', x, z, .4, 4); }
    }
  }
  const place = Object.fromEntries(POSTS.map(q => [q.id, [q.name, Math.round(q.gate.x), Math.round(q.gate.z)]]));

  // ------------------------------------------------------------ the garrison
  // kind, how many are elite, right and out: where they stand
  const FIRST = [['frost-soldier', 0, -7, 9], ['frost-soldier', 0, 7, 9], ['frost-soldier', 0, -10, -8], ['frost-soldier', 0, 10, -8], ['frost-shield', 0, -3.4, 18], ['frost-shield', 0, 3.4, 18], ['frost-shield', 0, 0, -6], ['frost-wolf', 0, -9, 1], ['frost-wolf', 0, 9, 1], ['frost-wolf', 0, 4, 31], ['frost-officer', 1, 0, 10]], LAST = [['frost-bear', 1, 0, -5.5], ['frost-officer', 1, -4, -6], ['frost-wolf', 0, 4, -6], ['frost-wolf', 0, -5, -6]];
  function extend(Base, { tiers: all, xpFor }) {
    const F = () => globalThis.SlimoFarzone;
    return class extends Base {
      constructor(...a) { super(...a); this.front = POSTS.map(() => ({ s: 0, left: 0, back: 0 })); }
      over(m) { return m.post !== undefined ? 0 : super.over(m); } // Their strength is told by the camp.
      warriors(q, list) { const w = F(); for (const [kind, elite, a, b] of list) { const [X, Zz] = at(q, a, b), g = w.world(X, Zz), m = { id: ++this.uid, summoned: -12, post: q.i, kind, node: { zone: 'crown', tier: q.tier, rank: elite ? 'elite' : 'normal', x: g.x, z: g.z } }; this.born(m); m.r = q.yaw; this.monsters.push(m); this.say('mborn', m.x, m.z, { m: m.id }); this.front[q.i].left++; } }
      tickMonsters(dt) {
        const w = F(); if (w?.on && this.time > (this.frontAt || 0)) {
          this.frontAt = this.time + .5; const men = [...this.players.values()].filter(p => p.joined && !p.jet && w.zone(p.x)); if (men.length || this.front.some(f => f.s)) for (const q of POSTS) {
            const f = this.front[q.i], g = w.world(q.x, q.z), near = men.some(p => hyp(p.x - g.x, p.z - g.z) < WAKE), here = this.monsters.filter(m => m.post === q.i && m.hp > 0).length;
            if (f.s && here < f.left) { f.s = 0; f.left = 0; this.monsters = this.monsters.filter(m => m.post !== q.i); } // Everybody left: the camp goes back to sleep.
            if (!f.s && near && this.time >= f.back) { f.s = 1; f.left = 0; this.warriors(q, FIRST); }
          }
        }
        super.tickMonsters(dt);
      }
      slay(m, by) {
        const q = m.post !== undefined && POSTS[m.post], who = q ? [...m.hitBy.keys()] : null; super.slay(m, by); if (!q) return; const f = this.front[q.i]; f.left--; f.who ||= new Set(); for (const id of who) f.who.add(id);
        if (f.s === 1 && f.left <= 3) { f.s = 2; const g = F().world(q.x, q.z); this.say('winterhorn', g.x, g.z, { n: q.i }); this.warriors(q, LAST); } else if (f.s === 2 && f.left <= 0) this.frontWon(q, f);
      }
      frontWon(q, f) {
        const g = F().world(q.x, q.z), t = all[q.tier]; f.s = 0; f.left = 0; f.back = this.time + AGAIN; this.say('winterwon', g.x, g.z, { n: q.i });
        for (const id of f.who) { const p = this.players.get(id); if (!p?.joined || hyp(p.x - g.x, p.z - g.z) > 80) continue; const l = p.hero.fl, first = !!l && !(l.wf >> q.i & 1), xp = Math.round(xpFor(Math.min(249, Math.max(q.level, Math.min(p.hero.level, q.level + 20)))) * (first ? 1 : .3)); if (l) { l.wf = (l.wf || 0) | 1 << q.i; l.wn = Math.min(99999, (l.wn || 0) + 1); this.farTell(p); }
          this.tell(p, { t: 'gain', xp }); this.drop(p, g.x, g.z + 3, t.coins[1] * (first ? 40 : 12), 'boss'); for (let i = 0; i < (first ? 3 : 1); i++) this.giveGear(p, { x: g.x, z: g.z + 3, zone: 'crown' }, q.tier, 'boss', first ? 4 : 3); this.tell(p, { t: 'winter', n: q.i, first, xp }); }
        f.who = null;
      }
    };
  }
  return Object.freeze({ POSTS, R, WAKE, AGAIN, FIRST, LAST, tiers, SPAN, kinds, clear, at, open, owns, byId, next, build, place, extend });
})();
