'use strict';
// Things only somebody finds who looks around: three hollow hills that open in three ways, three camps that somebody left, six old things from a
// far land, and a map that leads to a captain's chest. The rules, for the browser and the Worker. Where it stands: the end of slimo-world.js.
// Pictures: slimo-finds-ui.js. Bodies: sculpt/make-barrow.mjs. Nothing here is on the map of the world. Loads after slimo-happen.js, before slimo-realm.js.
globalThis.SlimoFinds = (() => {
  const W = globalThis.SlimoWorld, hyp = Math.hypot, S = Math.sin, C = Math.cos, far = (a, b) => hyp(a.x - b.x, a.z - b.z);
  // at: b0..b2 on the stone in a hill, c0..c2 in a left camp. The words say what it is, and nothing more: the big story keeps its secrets.
  const RELICS = [
    { id: 'coin', at: 'b0', name: 'A coin with a castle', text: 'Three towers, and a name that somebody filed off. No land you know pays with it.' },
    { id: 'button', at: 'c0', name: 'A black button', text: 'From a very small cloak. The thread is torn, as if the cloak was in a hurry.' },
    { id: 'globe', at: 'b1', name: 'A snow globe', text: 'A red city with golden roofs. It is snowing inside, and it never stops.' },
    { id: 'compass', at: 'c1', name: 'A stubborn compass', text: 'It does not point north. Wherever you turn it, it points over the sea.' },
    { id: 'drawing', at: 'b2', name: 'The drawing of a child', text: 'Something long and green sleeps beyond the storm. Next to it: "do not wake!!"' },
    { id: 'ticket', at: 'c2', name: 'A train ticket', text: 'One way, second class. But there are no trains here.' }], COUNT = RELICS.length, EGGS = 3;
  // What stands in the diary of whoever camped there, one page in every camp.
  const PAGES = ['Day 4. The hill by the woods hums at night. Two stones in front of it. I can only stand on one of them. I should have brought a friend. Or run faster.', 'Day 9. Up in the snow: three cold lamps before a door. Somebody cut notches into them. One. Two. Three. Whoever takes what is inside should not stay to look at it.', 'Day 15. In the red land there is a door that sleeps. It only listens when it looks at you. I knocked too early and it laughed at me for an hour.'];
  // In front of the hills, in the measures of each: a right, d away from the middle.
  const PLATES = [[-6.2, 12.6], [6.2, 12.6]], LAMPS = [[5.6, 11.4, 2], [-5.8, 11.8, 3], [-3.0, 14.6, 1]], OPEN = 100, HOLD = 5.5, KNOCK = 3, LOOK = { every: 4.6, open: 1.5 }, FALL = 9.5;
  const hill = b => W.barrows[b], post = (b, i) => hill(b).at(...(b ? LAMPS : PLATES)[i]);
  // The captain's chest: on a beach in the snow of the north, away from the harbours. Only who has read his map finds something there.
  const CHEST = (() => { let best = null, least = 1e9; for (let i = 0; i < 700; i++) { const a = 2.3 + i / 700 * 1.7, s = S(a), c = C(a); for (let d = 1.22; d > .8; d -= .006) { const x = s * W.x * d, z = c * W.z * d, w = W.sea.coast(x, z); if (w < 9) continue; if (w < 16 && W.sea.rocky(x, z) < .4 && W.isPositionWalkable(x, z, 2.2) && !(W.trade?.docks || []).some(k => hyp(k.x - x, k.z - z) < 60) && W.roadDistance(x, z) > 14 && [...W.barrows, ...W.nodes].every(q => hyp(q.x - x, q.z - z) > 12)) { const k = Math.abs(a - 3.0); if (k < least) { least = k; best = { x: +x.toFixed(2), z: +z.toFixed(2) }; } } break; } } return best || W.nearestWalkable(0, -W.z * .9, 2); })();
  const clean = raw => { if (!raw || typeof raw !== 'object') return null; const out = { r: RELICS.map((_, i) => i).filter(i => Array.isArray(raw.r) && raw.r.includes(i)), pages: [0, 1, 2].filter(i => Array.isArray(raw.pages) && raw.pages.includes(i)), map: raw.map ? 1 : 0, chest: raw.chest ? 1 : 0, acorn: raw.acorn ? 1 : 0 }; return out; }, fresh = () => clean({});
  // The eye of the third door: open or shut, for a time in seconds. Everybody sees the same because the host says it.
  const awake = t => t % LOOK.every < LOOK.open;

  function extend(Realm) {
    return class extends Realm {
      constructor(players, random) { super(players, random); this.hollow = W.barrows.map(() => ({ open: 0, p: [0, 0, 0], n: 0, fall: 0, eye: 0 })); W.barrows.forEach(b => { b.shut = true; }); }
      hollowOpen(b, p) { const h = this.hollow[b], q = hill(b); if (h.open > this.time) return; h.open = this.time + OPEN; h.n = 0; q.shut = false; this.say('hollow', q.x, q.z, { b, i: p?.id || 0 }); }
      hollowTick() {
        const ps = [...this.players.values()].filter(p => p.joined && this.alive(p)); for (let b = 0; b < this.hollow.length; b++) {
          const h = this.hollow[b], q = hill(b), in1 = ps.filter(p => q.inside(p.x, p.z, 1.6)), door = q.at(0, 7.9); if (h.open) { if (h.open < this.time && (in1.length || ps.some(p => far(p, door) < 3))) h.open = this.time + 2; if (h.open < this.time) { h.open = 0; h.p = [0, 0, 0]; q.shut = true; this.say('hollowshut', q.x, q.z, { b }); } else if (h.open < this.time + 6 && in1.length) h.open = this.time + 6; }
          else if (in1.length) this.hollowOpen(b, in1[0]); // Nobody stays locked in.
          if (h.fall && this.time > h.fall) { h.fall = 0; this.say('hollowdust', q.x, q.z, { b }); const out = W.nearestWalkable(...Object.values(q.at(0, 13)), 1); for (const p of ps) { if (q.inside(p.x, p.z, .6)) { Object.assign(p, { x: out.x + (p.id % 3 - 1), z: out.z, kx: 0, kz: 0, vx: 0, vz: 0 }); this.tell(p, { t: 'find', s: 'buried', b, x: p.x, z: p.z }); } else if (h.who?.has(p.id)) this.tell(p, { t: 'find', s: 'out', b }); } h.who = null; }
          if (h.open) continue; if (b === 0) { PLATES.forEach((_, i) => { const at = post(0, i); if (ps.some(p => far(p, at) < 1.25 && (p.air || 0) < .5)) { if (h.p[i] < this.time) this.say('hollowstep', at.x, at.z, { i }); h.p[i] = this.time + HOLD; } }); if (h.p[0] > this.time && h.p[1] > this.time) this.hollowOpen(0, ps.find(p => far(p, q) < 20)); }
        }
      }
      hollowSlap(p) {
        const at = { x: p.x + S(p.attackAim) * 1.4, z: p.z + C(p.attackAim) * 1.4 }; if (this.hollow[1] && !this.hollow[1].open) { const h = this.hollow[1], i = LAMPS.findIndex((_, i) => far(post(1, i), at) < 1.6); if (i >= 0 && !h.p[i]) { const q = post(1, i); if (LAMPS[i][2] === h.n + 1) { h.n++; h.p[i] = 1; this.say('hollowlamp', q.x, q.z, { i, n: h.n }); if (h.n === 3) this.hollowOpen(1, p); } else { h.n = 0; h.p = [0, 0, 0]; this.say('hollowno', q.x, q.z, { b: 1 }); } } }
        if (this.hollow[2] && !this.hollow[2].open) { const h = this.hollow[2], q = hill(2).at(0, 8.2); if (far(q, at) < 2.3) { if (awake(this.time)) { h.n++; this.say('hollowknock', q.x, q.z, { n: h.n }); if (h.n >= KNOCK) this.hollowOpen(2, p); } else { h.n = 0; this.say('hollowno', q.x, q.z, { b: 2 }); } } }
      }
      tick(dt, now) { super.tick(dt, now); this.hollowTick(); }
      resolve(p) { const due = p.attack && p.attack !== 'spit' && !p.struck && p.duration - p.attackTime + 1e-6 >= p.contactTime; super.resolve(p); if (due && this.alive(p)) this.hollowSlap(p); }
      // Somebody took what lay in the second hill: now it comes down.
      receive(p, m) { if (m.t !== 'find') return super.receive(p, m); const h = this.hollow[1], q = hill(1); if (m.k === 'take' && h && q.inside(p.x, p.z, 1)) { if (!h.fall) { h.fall = this.time + FALL; h.who = new Set(); this.say('hollowfall', q.x, q.z, { b: 1, t: FALL }); } h.who.add(p.id); } return true; }
      view(p) { const v = super.view(p), l = []; this.hollow.forEach((h, b) => { if (far(p, hill(b)) < 75) l.push([b, h.open ? 1 : 0, ...(b === 0 ? h.p.slice(0, 2).map(t => t > this.time ? +(t - this.time).toFixed(1) : 0) : b === 1 ? [h.p.reduce((n, q, i) => n | (q ? 1 << i : 0), 0), h.fall ? +(h.fall - this.time).toFixed(1) : 0] : [awake(this.time) ? 1 : 0, h.n])]); }); if (l.length) v.ho = l; return v; }
    };
  }
  return Object.freeze({ RELICS, COUNT, EGGS, PAGES, PLATES, LAMPS, OPEN, HOLD, KNOCK, LOOK, FALL, CHEST, post, hill, clean, fresh, awake, extend });
})();
if (typeof module === 'object') module.exports = globalThis.SlimoFinds;
