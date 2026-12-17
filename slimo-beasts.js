'use strict';
// The 24 monsters of 6.0 and how they fight. Four per land, and each fights in a way no older one does: shields, burrowing,
// healing, exploding, pulling, blinking, flying casters and heavy bruisers. Pure rules: the browser and the Worker both
// run this file. Loads before slimo-realm.js, which adds extend() on top of its own world. Bodies: slimo-beasts-view.js.
(() => {
  const K = (land, name, size, hp, atk, speed, move, range, every, color, extra = {}) => ({ land, name, size, hp, atk, speed, move, range, every, color, ...extra });
  // shield: slaps from the front bounce off until a heavy slap breaks it. fly: hovers. Everything else is in its move.
  const list = {
    nutling: K('meadow', 'Nut Knight', .74, 1.1, 1, 4, 'bite', 2, 2, 0xb9773c, { shield: true }), owl: K('meadow', 'Hoot Mage', .66, .8, 1, 4.2, 'mortar', 12, 3.4, 0x9a7bd0, { fly: true, n: 1 }),
    druid: K('meadow', 'Moss Druid', .78, .95, .85, 3.8, 'mend', 11, 3.6, 0x6fae4a), boar: K('meadow', 'Bristle Boar', .96, 1.35, 1.1, 5, 'stampede', 8, 3.6, 0x8a5a44, { n: 2 }),
    lurker: K('hollow', 'Mud Lurker', .84, 1.1, 1.15, 4.4, 'burrow', 7, 3.4, 0x7a6a42), bloat: K('hollow', 'Bloat Toad', .74, .7, 1.5, 5.6, 'bomb', 2.6, 2, 0xb8d04a),
    gulper: K('hollow', 'Tongue Gulper', .9, 1.2, 1, 3.4, 'pull', 9, 3.2, 0x5f9a7a), heron: K('hollow', 'Marsh Heron', .8, .95, 1, 5, 'lance', 6.2, 2.9, 0x8fb0c8, { n: 3 }),
    penguin: K('lake', 'Slide Penguin', .7, .95, .95, 5.2, 'stampede', 9, 3.4, 0x2f4a6a, { n: 3 }), shaman: K('lake', 'Frost Shaman', .72, .9, .95, 3.8, 'mortar', 12, 3.6, 0x8fd8ff, { fly: true, n: 3 }),
    mammoth: K('lake', 'Little Mammoth', 1.15, 1.6, 1.15, 3, 'wave', 8, 3.6, 0x9a7058), tombguard: K('lake', 'Tomb Guard', .86, 1.35, 1.05, 3.6, 'slam', 2.5, 2.8, 0xa9b8cc, { shield: true }),
    bomber: K('ruins', 'Powder Bomber', .74, .95, 1, 4.2, 'mortar', 11, 3.5, 0xd98a3c, { n: 2 }), medic: K('ruins', 'Field Medic', .7, .95, .8, 4.4, 'mend', 11, 3.4, 0xf4ece0),
    pikeman: K('ruins', 'Pikeman', .78, 1.15, 1.2, 4, 'lance', 8, 3, 0xb0382c, { n: 1 }), wardog: K('ruins', 'War Dog', .76, 1, 1, 6.2, 'howl', 2.1, 1.9, 0x7a5648),
    blinker: K('crystals', 'Blink Cat', .66, .85, 1.15, 5, 'blink', 8, 2.8, 0xc46aff), glassknight: K('crystals', 'Glass Knight', .92, 1.3, 1.1, 3.4, 'fan', 8, 3, 0x9fe8ff, { shield: true }),
    stareye: K('crystals', 'Star Eye', .78, .95, .7, 3.2, 'stream', 12, 3.6, 0xffd86a, { fly: true }), riftworm: K('crystals', 'Rift Worm', .94, 1.15, 1.15, 4.8, 'burrow', 8, 3.2, 0x7a4fd0),
    fusecrab: K('obsidian', 'Fuse Crab', .72, .75, 1.5, 6, 'bomb', 2.6, 2, 0xff7a2c), furnace: K('obsidian', 'Walking Furnace', 1.18, 1.7, 1.15, 2.9, 'wave', 8.5, 3.5, 0x5f5a64),
    bellows: K('obsidian', 'Bellows Imp', .72, .95, .95, 4.6, 'howl', 2, 2, 0xd8683c), ashhawk: K('obsidian', 'Ash Hawk', .82, .9, 1.1, 5.8, 'leap', 9, 2.9, 0xff9a3c, { fly: true, reborn: true })
  }, ids = Object.keys(list), WANT = { mortar: 8, mend: 8, stampede: 5.5, burrow: 2, bomb: 1.6, pull: 6, lance: 4.4, wave: 4.6, blink: 4.6, stream: 8.5, howl: 1.7 }, WIND = { mortar: .8, mend: .9, stampede: .75, erupt: .7, bomb: .95, pull: .7, lance: .65, wave: .9, stream: .8, howl: .9 }, SHY = ['mortar', 'mend', 'stream'];

  function extend(Realm, { kinds, ranks, tiers }) {
    const W = globalThis.SlimoWorld, far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
    return class Beasts extends Realm {
      born(m) { super.born(m); m.under = m.reborn = false; m.rage = m.venom = m.howlAt = 0; m.guardDown = 0; m.dashes = 0; return m; }
      near(x, z, r) { return super.near(x, z, r).filter(m => !m.under); }
      // A raised shield turns light slaps from the front. The third slap, a jump attack or a skill gets through.
      strike(p, m, power, o = {}) {
        if (m.under) return 0; const k = kinds[m.kind];
        if (k.shield && o.basic && m.guardDown <= this.time && m.stun <= 0 && m.frozen <= 0 && m.hp > 0) {
          if (o.heavy) { m.guardDown = this.time + 3.2; this.say('shieldbreak', m.x, m.z, { m: m.id }); o = { ...o, stun: Math.max(o.stun || 0, .8) }; }
          else if (Math.abs(wrap(Math.atan2(p.x - m.x, p.z - m.z) - m.r)) < 1.15) { if (m.state !== 'chase') { m.state = 'chase'; m.target = p.id; } this.say('clang', m.x, m.z, { m: m.id, i: p.id }); const n = super.strike(p, m, power * .12, { ...o, push: 0, stun: 0, lift: 0 }); return n; }
        }
        return super.strike(p, m, power, o);
      }
      slay(m, by) { if (kinds[m.kind].reborn && !m.reborn && m.rank === 'normal') { m.reborn = true; m.hp = Math.round(m.maxHp * .45); m.stun = 1.5; m.wind = 0; m.kx = m.kz = 0; this.say('rebirth', m.x, m.z, { m: m.id }); return; } super.slay(m, by); }
      wound(p, amount, from, o) { return super.wound(p, from?.rage > this.time ? amount * 1.25 : amount, from, o); }
      act(m, dt, people) {
        const k = kinds[m.kind]; if (k.move === 'burrow' && m.state !== 'chase') m.under = false; if (!(k.move in WANT)) { if (m.rage > this.time) m.cool -= dt * .4; return super.act(m, dt, people); }
        if (m.under) return this.dig(m, dt, people); if (m.state !== 'chase' || m.wind > 0) return super.act(m, dt, people);
        const t = this.players.get(m.target); if (!t?.joined || !this.alive(t) || W.inTown(t.x, t.z) || far(m, m.node) > ranks[m.rank].leash || far(t, m) > ranks[m.rank].leash + 4) return super.act(m, dt, people); // Giving up and going home is the same for all.
        const d = far(t, m), face = Math.atan2(t.x - m.x, t.z - m.z), speed = m.speed * (m.rage > this.time ? 1.25 : 1); m.cool -= dt * (m.rage > this.time ? 1.4 : 1); const turn = () => { m.r += wrap(face - m.r) * Math.min(1, dt * 8); };
        if (k.move === 'burrow' && d > 3.6 && m.cool <= .6) { m.under = true; m.digs = this.time + 3; this.say('dig', m.x, m.z, { m: m.id }); return; }
        if (k.move === 'blink' && d > 2.8 && d < k.range && m.cool <= .5) { const a = (t.r || 0) + Math.PI, at = W.nearestWalkable(t.x + Math.sin(a) * 2, t.z + Math.cos(a) * 2, .8); if (Math.hypot(at.x - t.x, at.z - t.z) < 5) { this.say('blink', m.x, m.z, { m: m.id, x2: +at.x.toFixed(2), z2: +at.z.toFixed(2) }); m.x = at.x; m.z = at.z; m.r = Math.atan2(t.x - m.x, t.z - m.z); m.plan = 'bite'; m.wind = .55; this.say('warn', m.x, m.z, { r: 2.4, t: .55, m: m.id }); return; } }
        // Healers walk with the others and stay behind them.
        let goal = t; if (k.move === 'mend') { const hurt = this.hurtNear(m); if (hurt && far(hurt, m) > 5) goal = hurt; }
        const want = WANT[k.move], shy = SHY.includes(k.move), gap = far(goal, m); if (goal !== t ? gap > 4 : d > want) this.walk(m, goal.x, goal.z, speed, dt); else { turn(); if (shy && d < 5) this.walk(m, m.x * 2 - t.x, m.z * 2 - t.z, speed * .75, dt); }
        if (m.cool > 0 || d > k.range + (shy ? 0 : m.size * .5)) return; let plan = k.move;
        if (plan === 'burrow' || plan === 'blink') plan = 'bite'; if (plan === 'howl' && (m.howlAt > this.time || !this.friends(m, 9).some(o => !(o.rage > this.time)))) plan = 'bite'; if (plan === 'mend' && !this.hurtNear(m)) plan = 'shot'; if (plan === 'bite' && d > k.range + m.size * .5 && d > 2.6) return;
        m.plan = plan; m.wind = WIND[plan] ?? (plan === 'shot' ? .6 : .5); m.dashes = k.n || 1; this.telegraph(m, face);
      }
      friends(m, r) { return this.monsters.filter(o => o !== m && o.hp > 0 && o.state !== 'return' && far(o, m) < r); }
      hurtNear(m) { return this.friends(m, 11).filter(o => o.hp < o.maxHp * .92).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0]; }
      // Under the ground nothing can touch it. A ring on the floor shows where it comes up.
      dig(m, dt, people) {
        const t = this.players.get(m.target); if (m.wind > 0) { m.wind -= dt; if (m.wind <= 0) this.attack(m, t || m); return; } if (!t?.joined || !this.alive(t) || W.inTown(t.x, t.z) || far(m, m.node) > ranks[m.rank].leash + 2) { m.under = false; return super.act(m, dt, people); }
        this.walk(m, t.x, t.z, m.speed * 1.75, dt); if (far(m, t) < 1.3 || this.time > m.digs) { m.plan = 'erupt'; m.wind = WIND.erupt; m.hitR = 2.1 + m.size; this.say('warn', m.x, m.z, { r: m.hitR, t: m.wind, m: m.id }); }
      }
      lane(m, l, w, t, a = m.r) { this.say('lane', m.x, m.z, { a: +a.toFixed(2), o: 0, l, w, t, m: m.id }); }
      telegraph(m, face) {
        if (!(m.plan in WIND)) return super.telegraph(m, face); const k = kinds[m.kind];
        if (m.plan === 'stampede') { m.r = face; this.lane(m, 8.5, m.size * 1.2 + .4, m.wind, face); } else if (m.plan === 'pull') this.lane(m, k.range + 1, .7, m.wind, face); else if (m.plan === 'lance') { m.r = face; this.lane(m, k.range, .75, m.wind, face); }
        else if (m.plan === 'stream') this.lane(m, 11, .5, m.wind, face); else if (m.plan === 'bomb') this.say('fuse', m.x, m.z, { m: m.id, r: 3.3, t: m.wind }), this.say('warn', m.x, m.z, { r: 3.3, t: m.wind, m: m.id }); else if (m.plan === 'mend') this.say('chant', m.x, m.z, { m: m.id, r: 7 }); else if (m.plan === 'howl') this.say('howl', m.x, m.z, { m: m.id, r: 9 });
      }
      each(run) { for (const p of this.players.values()) if (this.alive(p)) run(p); }
      stab(m, l, w, hurt, push) { const s = Math.sin(m.r), c = Math.cos(m.r); this.each(p => { const dx = p.x - m.x, dz = p.z - m.z, along = dx * s + dz * c; if (p.air < 1.1 && along > -.4 && along < l + .5 && Math.abs(dx * c - dz * s) < w + .5) this.wound(p, m.atk * hurt, m, { push }); }); this.say('stab', m.x, m.z, { m: m.id, a: +m.r.toFixed(2), l }); }
      attack(m, t) {
        const k = kinds[m.kind], plan = m.plan; if (!(plan in WIND)) return super.attack(m, t); m.cool = k.every * (.8 + this.random() * .5); const face = Math.atan2(t.x - m.x, t.z - m.z);
        if (plan === 'mortar') { for (let i = 0; i < (k.n || 1); i++) { const at = this.lead(t, .35 + i * .25), off = i ? 2.6 : 0, a = this.random() * 6.28; this.burst(m, at.x + Math.sin(a) * off, at.z + Math.cos(a) * off, 2.2, 1 + i * .22, 1); } this.say('lob', m.x, m.z, { m: m.id, x2: +t.x.toFixed(2), z2: +t.z.toFixed(2) }); }
        else if (plan === 'mend') { let n = 0; for (const o of this.friends(m, 7).concat(m)) if (o.hp < o.maxHp && o.rank !== 'boss') { o.hp = Math.min(o.maxHp, o.hp + o.maxHp * (o.rank === 'elite' ? .08 : .2)); n++; } this.say('mended', m.x, m.z, { m: m.id, r: 7, n }); }
        else if (plan === 'howl') { m.howlAt = this.time + 11; for (const o of this.friends(m, 9).concat(m)) if (o.rank !== 'boss') o.rage = this.time + 6; this.say('raged', m.x, m.z, { m: m.id, r: 9 }); m.cool = .6; }
        else if (plan === 'stampede') { m.kx += Math.sin(m.r) * 58; m.kz += Math.cos(m.r) * 58; m.swept = new Set(); for (const w of [.06, .16, .26, .38]) this.after(w, () => this.sweep(m)); if (--m.dashes > 0) this.after(.62, () => { const q = this.players.get(m.target); if (m.hp <= 0 || m.state !== 'chase' || m.stun > 0 || m.frozen > 0 || !this.alive(q)) return; m.plan = 'stampede'; m.wind = .42; m.cool = 9; this.telegraph(m, Math.atan2(q.x - m.x, q.z - m.z)); }); }
        else if (plan === 'erupt') { m.under = false; m.vy = 5.5; m.air = .05; this.say('erupted', m.x, m.z, { r: m.hitR, m: m.id }); this.each(p => { if (p.air < .9 && far(p, m) < m.hitR + .4) this.wound(p, m.atk * 1.25, m, { push: 7, launch: 5, stun: .25 }); }); }
        else if (plan === 'bomb') { this.say('blast', m.x, m.z, { r: 3.3, m: m.id }); this.each(p => { if (p.air < 1.4 && far(p, m) < 3.7) this.wound(p, m.atk * 1.3, m, { push: 13, launch: 5, stun: .3 }); }); const by = this.players.get(m.target); for (const o of this.friends(m, 3.4)) if (by?.joined && o.rank === 'normal') super.strike(by, o, 26, { x: m.x, z: m.z, push: 9, lift: 4, stun: .3, heavy: true, el: 'Fire' }); if (m.rank === 'normal') { m.hp = 0; m.deadAt = this.time; m.state = 'dead'; m.hitBy.clear(); if (m.swarm) this.swarmLeft(m); if (m.summoned) this.monsters = this.monsters.filter(o => o !== m); } }
        else if (plan === 'pull') { const s = Math.sin(m.r), c = Math.cos(m.r), l = k.range + 1; let got = null; this.each(p => { const dx = p.x - m.x, dz = p.z - m.z, along = dx * s + dz * c; if (!got && p.air < 1.2 && along > 0 && along < l + .5 && Math.abs(dx * c - dz * s) < 1.3 && this.wound(p, m.atk * .6, m, { push: 0, stun: .25 })) got = p; }); const d = got ? far(got, m) : l; this.say('tongue', m.x, m.z, { m: m.id, a: +m.r.toFixed(2), l: +d.toFixed(2) }); if (got) { got.kx = (m.x - got.x) / d * Math.max(0, d - 2) * 8; got.kz = (m.z - got.z) / d * Math.max(0, d - 2) * 8; m.cool = .5; m.plan = 'bite'; } }
        else if (plan === 'lance') { this.stab(m, k.range, .75, k.n > 1 ? .7 : 1.25, k.n > 1 ? 3 : 11); if (--m.dashes > 0) { m.r += wrap(face - m.r) * .7; m.wind = .34; m.cool = 9; this.lane(m, k.range, .75, .34); } }
        else if (plan === 'wave') { const x = m.x, z = m.z, s = Math.sin(m.r), c = Math.cos(m.r); this.say('stomp', m.x, m.z, { m: m.id, r: 2.6 }); for (let i = 0; i < 5; i++) this.burst(m, x + s * (2 + i * 2.5), z + c * (2 + i * 2.5), 1.7 + i * .14, .35 + i * .16, 1.05); }
        else if (plan === 'stream') for (let i = 0; i < 6; i++) this.after(i * .12, () => { const q = this.players.get(m.target); if (m.hp <= 0 || m.stun > 0 || m.frozen > 0 || !q) return; m.r += wrap(Math.atan2(q.x - m.x, q.z - m.z) - m.r) * .35; this.shot(m, m.r, 14, m.atk * .8, { look: m.kind, life: 1.2 }); if (i % 2 === 0) this.say('spit', m.x, m.z, { m: m.id }); });
      }
      flags(m) { return (m.under ? 256 : 0) | (kinds[m.kind].shield && m.guardDown <= this.time && m.stun <= 0 && m.frozen <= 0 ? 512 : 0) | (m.rage > this.time || m.plan === 'bomb' && m.wind > 0 ? 1024 : 0); }
    };
  }
  globalThis.SlimoBeasts = Object.freeze({ list, ids, extend, of: land => ids.filter(id => list[id].land === land) });
})();
