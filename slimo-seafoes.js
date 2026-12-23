'use strict';
// The open sea has teeth: six kinds of creatures that go for big ships, and three great ones with a home of their own. Pure rules:
// the browser and the Worker both run this file. How they look: slimo-seafoes-ui.js. Loads after slimo-fleet.js, before slimo-realm.js.
globalThis.SlimoSeafoes = (() => {
  const W = globalThis.SlimoWorld, I = globalThis.SlimoIsles, F = globalThis.SlimoFleet, S = Math.sin, C = Math.cos, PI = Math.PI, clamp = (v, a, b) => v < a ? a : v > b ? b : v, far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), wrap = a => Math.atan2(S(a), C(a)), at = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
  // hp and hit: near the coast. Far out both grow. r: how big a target it is. from: how wild the sea must be before it shows itself.
  const kinds = {
    finling: { name: 'Finling', hp: 150, hit: 34, speed: 11, turn: 2.6, r: 1.1, xp: 40, from: 0, want: 5, text: 'A mouth with a tail. Never comes alone.' },
    blowtoad: { name: 'Blowtoad', hp: 80, hit: 120, speed: 4.6, turn: 1.6, r: 1.1, xp: 36, from: 0, want: 2.4, text: 'Do not let it touch the ship. Shoot it when others are close to it.' },
    crabraft: { name: 'Crab pirates', hp: 300, hit: 60, speed: 7.5, turn: 1.3, r: 1.7, xp: 85, from: .15, want: 1.8, text: 'Two crabs, one cannon, no plan.' },
    inkling: { name: 'Inkling', hp: 220, hit: 45, speed: 7, turn: 2, r: 1.4, xp: 75, from: .3, want: 2, text: 'Its ink makes the ship slow.' },
    lampjelly: { name: 'Storm lamp', hp: 260, hit: 60, speed: 3, turn: 1, r: 1.5, xp: 80, from: .4, want: 1.6, text: 'Pretty. Keep away from the ring.' },
    ramhorn: { name: 'Ramhorn', hp: 420, hit: 130, speed: 9, turn: 1.1, r: 1.8, xp: 120, from: .5, want: 1.5, text: 'It swims in a straight line. Turn, then shoot it while it is dizzy.' }
  }, ids = Object.keys(kinds), ROOM = 10;
  // The three. x and z: where it lives. need: the ship that has a fair chance.
  const lairs = [
    { id: 'kraken', name: 'The Old Kraken', title: 'It counts ships. It is at 312.', x: 420, z: -400, hp: 9500, hit: 260, level: 32, need: 'a Trader', r: 3.4, trophy: 'Kraken ring', gift: 'Cannon balls hit 10% harder' },
    { id: 'serpent', name: 'The Storm Serpent', title: 'You see the head. Then you see the rest.', x: 60, z: -640, hp: 26000, hit: 400, level: 42, need: 'a Brig', r: 2.2, trophy: 'Storm crest', gift: 'The ship sails 6% faster' },
    { id: 'ghost', name: 'The Last Captain', title: 'It sank a hundred years ago. Nobody told it.', x: 660, z: -640, hp: 48000, hit: 190, level: 50, need: 'a Galleon', r: 4.2, trophy: 'Green lantern', gift: 'The hull holds 10% more' }
  ], WAKE = 58, LEASH = 120, AGAIN = 300, SEGS = 15, GAP = 2.3, ARM = 11;
  // How wild the water is here: 0 by the beach, 1 far out.
  const danger = (x, z) => { const lane = globalThis.SlimoGiant?.laneAt(x, z); if (lane && !(lane.i < 14 || lane.i > lane.q.pts.length - 14)) return lane.q.wild; return Math.min(calm(x, z), lane ? .1 : 1); }, calm = (x, z) => !W.sea.atSea(x, z) || I.isleAt(x, z, 45) ? 0 : clamp((Math.min(-W.sea.coast(x, z), z < -700 && globalThis.SlimoGiant ? -globalThis.SlimoGiant.coast(x, z) + 10 : 1e9) - 34) / 190, 0, 1);
  const wet = (x, z, d = 6) => Math.abs(x) < I.EDGE && Math.abs(z) < I.EDGE && W.sea.atSea(x, z) && W.sea.coast(x, z) < -d && !I.isleAt(x, z, d);
  // From a point to the side of a ship. A ship is long: L forward and back, a third of that to each side.
  function side(p, x, z) { const L = F.sizes[p.ship.s].L, s = S(p.head), c = C(p.head), dx = x - p.x, dz = z - p.z, along = dx * s + dz * c, over = dx * c - dz * s; return Math.hypot(over, along - clamp(along, -L * .85, L * .85)) - L * .3; }

  function extend(Realm) {
    return class extends Realm {
      constructor(...a) { super(...a); this.foes = []; this.arms = []; this.drops3 = []; this.beasts = lairs.map((q, i) => ({ i, id: q.id, x: q.x, z: q.z, r: 0, hp: q.hp, max: q.hp, awake: false, ready: 0, t: 0, state: 'sleep', dealt: new Map() })); }
      sailors(x, z, r) { const out = []; for (const p of this.players.values()) if (p.joined && this.sailing(p) && Math.hypot(p.x - x, p.z - z) < r) out.push(p); return out; }
      // Everything a cannon can hit on the water, for aiming.
      targets(p) { const out = super.targets(p); for (const f of this.foes) if (!f.under && far(f, p) < F.RANGE + 6) out.push(f); for (const b of this.beasts) if (b.awake && !b.under && b.state !== 'die') { out.push(b); if (b.id === 'serpent') for (let i = 2; i < SEGS; i += 3) if (b.body?.[i]) out.push(b.body[i]); } for (const a of this.arms) if (a.t > .3 && a.hp > 0) out.push(a); return out.filter(m => far(m, p) < F.RANGE + 8); }
      ball(p, x, z, power) {
        super.ball(p, x, z, power); power *= 1 + this.random() * .12; for (const f of [...this.foes]) if (!f.under && Math.hypot(f.x - x, f.z - z) < 2.6 + kinds[f.kind].r) this.pierce(p, f, power);
        for (const a of this.arms) if (a.hp > 0 && a.t > .3 && Math.hypot(a.x - x, a.z - z) < 3.6) { a.hp -= power; this.mark(a.x, a.z, power, 1); if (a.hp <= 0) { a.t = Math.max(a.t, a.warn + 1.2); this.say('sfarm', a.x, a.z, { id: a.id }); this.harm(p, this.beasts[0], this.beasts[0].max * .035, a.x, a.z, true); } }
        for (const b of this.beasts) if (b.awake && !b.under && b.hp > 0) { const q = lairs[b.i]; if (Math.hypot(b.x - x, b.z - z) < 2.6 + q.r) this.harm(p, b, power * (b.open ? 1.6 : 1), x, z); else if (b.body?.some(s => Math.hypot(s.x - x, s.z - z) < 3.4)) this.harm(p, b, power * .7, x, z); }
      }
      mark(x, z, n, kind = 0) { this.say('sfhit', x, z, { n: Math.round(n), k: kind }); }
      pierce(p, f, n) { if (f.hp <= 0) return; f.hp -= n * (f.state === 'dizzy' ? 1.6 : 1); if (p) f.angry = p.id; f.hurt = this.time; this.mark(f.x, f.z, n); if (f.kind === 'blowtoad' && f.hp <= 0) { this.blow(f, p); return; } if (f.hp <= 0) this.sink(f, p); }
      sink(f, p) {
        const q = kinds[f.kind], i = this.foes.indexOf(f); if (i >= 0) this.foes.splice(i, 1); this.say('sfdead', f.x, f.z, { id: f.id, k: ids.indexOf(f.kind) }); if (!p) return; const m = 1 + f.d * 1.6;
        this.tell(p, { t: 'gain', xp: Math.round(q.xp * m * (1 + p.hero.level * .02)), kind: 'sea', rank: 'normal' }); if (this.random() < .30 + q.xp / 400) this.crate(p, f.x, f.z, this.random() < .10 + f.d * .08 ? 2 : this.random() < .5 ? 1 : 0); p.seaKills = (p.seaKills || 0) + 1;
      }
      // A crate, a barrel or a chest that floats up. slimo-seas.js pays for it when you sail over it.
      crate(p, x, z, k) { const list = p.flot ||= []; if (list.length > 9) return; const f = { id: ++this.uid, x: +x.toFixed(1), z: +z.toFixed(1), k, until: this.time + 90 }; list.push(f); this.tell(p, { t: 'flot', s: 'new', id: f.id, x: f.x, z: f.z, k }); }
      blow(f, p) { const i = this.foes.indexOf(f); if (i < 0) return; this.foes.splice(i, 1); this.say('sfboom', f.x, f.z, { id: f.id, r: 7 }); const n = kinds.blowtoad.hit * (f.fast ? 4.4 : 1 + f.d * .5); for (const s of this.sailors(f.x, f.z, 24)) if (side(s, f.x, f.z) < 5) this.hurtShip(s, n, f); if (p) this.tell(p, { t: 'gain', xp: Math.round(kinds.blowtoad.xp * (1 + f.d)), kind: 'sea', rank: 'normal' }); for (const o of [...this.foes]) if (far(o, f) < 7.5) this.pierce(p, o, 260); for (const b of this.beasts) if (p && b.awake && !b.under && far(b, f) < 8 + lairs[b.i].r) this.harm(p, b, 700, f.x, f.z); }
      spawn(kind, x, z, d, to) { const q = kinds[kind], f = { id: ++this.uid, kind, x, z, r: to ? at({ x, z }, to) : this.random() * 6.28, d, hp: Math.round(q.hp * (d > 1 ? 1.5 : 1 + 1.9 * d)), fast: d > 1, /* the Rip carries them too */ state: 'swim', t: 0, at: this.time + .8 + this.random() * 1.5, way: this.random() < .5 ? -1 : 1, v: 0, vx: 0, vz: 0, to: to?.id, born: this.time, idle: 0 }; f.max = f.hp; this.foes.push(f); return f; }
      // Sends new ones after a ship: ahead of it, so that you see them come.
      stock(p) {
        if (this.time < (p.foeAt ??= this.time + 5)) return; const d = danger(p.x, p.z), fight = this.beasts.some(b => b.awake && far(b, p) < LEASH); p.foeAt = this.time + (fight ? 14 : Math.max(1.1, 6.5 - d * 3.5)) + this.random() * (d > 1 ? .6 : 2.5); if (d <= .02 || fight && this.random() < .5) return; const here = this.foes.filter(f => far(f, p) < 70).length, room = Math.round((1 + d * (ROOM - 1)) * (fight ? .4 : 1)); if (here >= room || this.foes.length > 60) return;
        const list = ids.filter(k => kinds[k].from <= d), sum = list.reduce((n, k) => n + kinds[k].want, 0); let r = this.random() * sum, kind = list[0]; for (const k of list) if ((r -= kinds[k].want) <= 0) { kind = k; break; } const n = kind === 'finling' ? 2 + Math.round(d * 2) : kind === 'blowtoad' ? 1 + Math.round(d * 2) : 1, a = (Math.hypot(p.vx, p.vz) > 3 ? p.head : this.random() * 6.28) + (this.random() - .5) * (d > 1 ? .7 : 1.5), rip = d > 1, D = rip ? 46 + this.random() * 22 : 38 + this.random() * 10;
        for (let i = 0; i < Math.min(n, room - here); i++) { const x = p.x + S(a) * D + (this.random() - .5) * 9, z = p.z + C(a) * D + (this.random() - .5) * 9; if (wet(x, z, 10)) this.spawn(kind, x, z, d, p); }
      }
      go(f, a, v, dt, turn) { const k = turn ?? kinds[f.kind].turn; f.r += clamp(wrap(a - f.r), -k * dt, k * dt); if (f.fast) v *= 1.75; f.v += (v - f.v) * Math.min(1, dt * (f.fast ? 5 : 2.6)); f.vx = S(f.r) * f.v; f.vz = C(f.r) * f.v; const x = f.x + f.vx * dt, z = f.z + f.vz * dt; if (wet(x, z, 4)) { f.x = x; f.z = z; } else f.r += 2.4 * dt * f.way; }
      set(f, state) { f.state = state; f.t = 0; }
      // Where a ship will be in so many seconds.
      leadShip(p, t) { return { x: p.x + (p.vx || 0) * t, z: p.z + (p.vz || 0) * t }; }
      warn(x, z, r, t, k = 0) { this.say('sfwarn', x, z, { r, w: t, k }); }
      // Something falls into the sea there after a while.
      shell(x, z, r, t, n, o = {}) { this.warn(x, z, r, t, o.k || 0); this.after(t, () => { this.say('sfsplash', x, z, { r, k: o.k || 0 }); for (const p of this.sailors(x, z, r + 16)) if (side(p, x, z) < r) { this.hurtShip(p, n, { x, z }); if (o.slow) p.inked = this.time + o.slow; if (o.shock) p.gunsAt = Math.max(p.gunsAt || 0, this.time + o.shock); } }); }
      foe(f, dt) {
        const q = kinds[f.kind]; f.t += dt; let p = this.players.get(f.angry ?? f.to); if (!p || !this.sailing(p) || far(p, f) > 80) p = this.sailors(f.x, f.z, 62).sort((a, b) => far(a, f) - far(b, f))[0]; if (!p) { f.idle += dt; this.go(f, f.r + S(this.time * .7 + f.id) * .8, q.speed * .35, dt); return f.idle < 14; } f.idle = 0; f.to = p.id;
        const D = far(p, f), a = at(f, p), gap = side(p, f.x, f.z), n = q.hit * (f.fast ? 5 : 1 + f.d * .5), sped = Math.hypot(p.vx || 0, p.vz || 0), ready = this.time > f.at;
        for (const o of this.foes) if (o !== f) { const e = far(o, f); if (e < 3.4 && e > .01) { f.x += (f.x - o.x) / e * dt * 2.4; f.z += (f.z - o.z) / e * dt * 2.4; } } if (gap < .2 && f.state !== 'rush') { f.x -= S(a) * dt * 5; f.z -= C(a) * dt * 5; }
        if (f.state === 'rest' || f.state === 'dizzy') { this.go(f, a + f.way * 2.2, f.state === 'dizzy' ? .6 : q.speed * .8, dt); if (f.t > (f.state === 'dizzy' ? 3.2 : 1.7)) this.set(f, 'swim'); return true; }
        if (f.kind === 'finling') {
          if (f.state === 'swim') { this.go(f, D > 15 ? at(f, this.leadShip(p, .8)) : a + f.way * 1.25, Math.max(q.speed, D > 15 ? sped + 2.5 : sped + .5), dt); if (ready && gap < 7) this.set(f, 'warn'); } else if (f.state === 'warn') { this.go(f, a, sped, dt, 6); if (f.t > .65) { this.set(f, 'rush'); f.hitOne = false; } }
          else { this.go(f, f.t < .2 ? at(f, this.leadShip(p, .2)) : f.r, 20, dt, 7); if (!f.hitOne && gap < .9) { f.hitOne = true; this.say('sfbite', f.x, f.z, { id: f.id }); this.hurtShip(p, n, f); } if (f.t > .75 || f.hitOne) { f.way = -f.way; f.at = this.time + 1.4 + this.random() * 1.6; this.set(f, 'rest'); } }
        } else if (f.kind === 'blowtoad') {
          this.go(f, at(f, this.leadShip(p, 1)), f.state === 'warn' ? sped * .8 + 1 : Math.max(q.speed, sped * .72), dt); if (f.state === 'swim' && gap < 3.4) { this.set(f, 'warn'); this.warn(f.x, f.z, 6, 1.25, 1); } if (f.state === 'warn' && f.t > 1.25) { this.blow(f); return true; }
        } else if (f.kind === 'inkling' || f.kind === 'crabraft') {
          const ink = f.kind === 'inkling'; if (f.state === 'swim') { this.go(f, D > 27 ? at(f, this.leadShip(p, 1.5)) : D < 16 ? a + PI * .8 : a + f.way * 1.5, D > 27 ? Math.max(q.speed, sped + 1.5) : q.speed, dt); if (ready && D < 31) this.set(f, 'warn'); }
          else { this.go(f, a, 1.2, dt, 3.4); if (f.t > .85) { const T = 1.15, to = this.leadShip(p, T * (.75 + this.random() * .35)), many = ink || f.d < .7 ? 1 : 2; for (let i = 0; i < many; i++) { const x = to.x + (this.random() - .5) * (3 + i * 7), z = to.z + (this.random() - .5) * (3 + i * 7); this.say('sfshot', f.x, f.z, { id: f.id, x1: +x.toFixed(1), z1: +z.toFixed(1), w: T, k: ink ? 1 : 0 }); this.shell(x, z, ink ? 3.2 : 2.4, T, n, ink ? { slow: 3, k: 2 } : {}); } f.at = this.time + 2.8 + this.random() * 1.8; if (this.random() < .4) f.way = -f.way; this.set(f, 'rest'); } }
        } else if (f.kind === 'lampjelly') {
          this.go(f, at(f, this.leadShip(p, 2.5)), f.state === 'warn' ? 0 : Math.max(q.speed, D > 20 ? sped * .7 : q.speed), dt); if (f.state === 'swim' && ready && gap < 7) { this.set(f, 'warn'); this.warn(f.x, f.z, 9, 1.35, 3); } if (f.state === 'warn' && f.t > 1.35) { this.say('sfzap', f.x, f.z, { id: f.id, r: 9 }); for (const s of this.sailors(f.x, f.z, 26)) if (side(s, f.x, f.z) < 9) { this.hurtShip(s, n, f); s.gunsAt = Math.max(s.gunsAt || 0, this.time) + 1.2; } f.at = this.time + 3.4; this.set(f, 'swim'); }
        } else { // ramhorn
          if (f.state === 'swim') { this.go(f, D > 30 ? at(f, this.leadShip(p, 1.2)) : D < 17 ? a + PI : a + f.way * 1.4, D > 30 ? Math.max(q.speed, sped + 2) : q.speed + 2, dt, D < 17 ? 2 : undefined); if (ready && D > 15 && D < 31) this.set(f, 'warn'); }
          else if (f.state === 'warn') { if (f.t < .9) f.aim = at(f, this.leadShip(p, clamp(D / 27, 0, 1.2) + .9 - f.t)); this.go(f, f.aim, .3, dt, 5); if (!f.told && f.t > .5) { f.told = true; this.say('sflane', f.x, f.z, { a: +f.aim.toFixed(2), L: 36, w: .85, id: f.id }); } if (f.t > 1.35) { this.set(f, 'rush'); f.told = f.hitOne = false; } }
          else { this.go(f, f.aim, 27, dt, 8); f.v = Math.max(f.v, 18); if (!f.hitOne && side(p, f.x + S(f.r) * 3, f.z + C(f.r) * 3) < .8) { f.hitOne = true; this.say('sfbite', f.x + S(f.r) * 3, f.z + C(f.r) * 3, { id: f.id, big: 1 }); this.hurtShip(p, n, f); p.kx += S(f.r) * 9; p.kz += C(f.r) * 9; } if (f.t > 1.4 || f.hitOne) { f.at = this.time + 3 + this.random() * 2; this.set(f, 'dizzy'); } }
        } return true;
      }

      // -------------------------------------------------------- the three
      harm(p, b, n, x, z, quiet) { if (b.hp <= 0 || !b.awake) return; b.hp -= n; b.hurt = this.time; b.dealt.set(p.id, (b.dealt.get(p.id) || 0) + n); if (!quiet) this.mark(x, z, n, b.open ? 2 : 0); const ph = b.hp < b.max * .33 ? 3 : b.hp < b.max * .66 ? 2 : 1; if (ph > b.phase) { b.phase = ph; this.say('sfphase', b.x, b.z, { b: b.i, ph }); this.mood(b, 'roar'); } if (b.hp <= 0) this.fall(b); }
      mood(b, state) { b.state = state; b.t = 0; b.n = 0; b.open = state === 'tired'; }
      rouse(b, list) { const q = lairs[b.i]; b.awake = true; b.max = b.hp = Math.round(q.hp * (1 + .6 * (list.length - 1))); b.phase = 1; b.dealt.clear(); b.under = false; b.alone = 0; b.x = q.x; b.z = q.z; b.r = at(b, list[0]); b.body = null; b.trail = []; b.turns = 0; this.mood(b, 'rise'); this.say('sfwake', b.x, b.z, { b: b.i }); }
      rest(b) { const q = lairs[b.i]; b.awake = false; b.under = false; b.state = 'sleep'; b.x = q.x; b.z = q.z; b.hp = b.max; b.body = null; if (b.id === 'kraken') this.arms.length = 0; }
      fall(b) {
        const q = lairs[b.i]; b.hp = 0; this.mood(b, 'die'); b.ready = this.time + AGAIN; this.arms.length = 0; this.say('sffall', b.x, b.z, { b: b.i }); const sum = [...b.dealt.values()].reduce((a, n) => a + n, 0) || 1;
        for (const [id, n] of b.dealt) { const p = this.players.get(id); if (!p || n / sum < .03) continue; const first = !(p.hero.ship?.tro >> b.i & 1); this.tell(p, { t: 'gain', xp: Math.round([2600, 5200, 9000][b.i] * (first ? 1.5 : 1)), kind: 'sea', rank: 'boss' }); this.tell(p, { t: 'ship', s: 'trophy', n: b.i, first }); p.hero.ship = { ...p.hero.ship, tro: (p.hero.ship?.tro || 0) | 1 << b.i }; this.rig(p); this.after(2.2, () => { for (let i = 0; i < 5 + b.i; i++) this.crate(p, b.x + S(i * 2.4) * (4 + i), b.z + C(i * 2.4) * (4 + i), i < 1 + b.i ? 2 : 1); }); }
      }
      beast(b, dt) {
        const q = lairs[b.i]; b.t += dt; if (b.state === 'die') { if (b.t > 5) this.rest(b); return; }
        if (!b.awake) { if (this.time < b.ready) return; const list = this.sailors(q.x, q.z, WAKE); if (list.length) this.rouse(b, this.sailors(q.x, q.z, LEASH)); return; }
        const list = this.sailors(q.x, q.z, LEASH); if (!list.length) { b.alone += dt; if (b.alone > 6) { this.say('sfsleep', b.x, b.z, { b: b.i }); this.rest(b); } return; } b.alone = 0; const p = list.reduce((m, o) => far(o, b) < far(m, b) ? o : m); this[b.id](b, p, list, dt, q);
      }
      sail(b, a, v, dt, turn) { b.r += clamp(wrap(a - b.r), -turn * dt, turn * dt); b.v = (b.v || 0) + (v - (b.v || 0)) * Math.min(1, dt * 2.2); b.vx = S(b.r) * b.v; b.vz = C(b.r) * b.v; const x = b.x + b.vx * dt, z = b.z + b.vz * dt, q = lairs[b.i]; if (wet(x, z, 8) && Math.hypot(x - q.x, z - q.z) < LEASH) { b.x = x; b.z = z; } }
      pick(b, list) { let n; do n = list[Math.floor(this.random() * list.length)]; while (list.length > 1 && n === b.last); b.last = n; b.turns++; this.mood(b, n); }

      raiseArm(p, o = {}) { const L = F.sizes[p.ship.s].L, e = this.random() < .5 ? -1 : 1, T = 1.5, to = this.leadShip(p, T + .3), a = p.head + e * (PI / 2 + (this.random() - .5) * 1.2), D = L * .35 + 6 + this.random() * 2, x = o.x ?? to.x + S(a) * D, z = o.z ?? to.z + C(a) * D; if (!wet(x, z, 6)) return; const m = { id: ++this.uid, x, z, r: o.r ?? at({ x, z }, to), t: 0, warn: T, hp: 420 + this.beasts[0].max * .02, slam: false }; this.arms.push(m); this.say('sflane', x, z, { a: +m.r.toFixed(2), L: ARM, w: T, wide: 2.6, id: m.id }); }
      limbs(dt) { for (let i = this.arms.length - 1; i >= 0; i--) { const m = this.arms[i]; m.t += dt; if (!m.slam && m.hp > 0 && m.t > m.warn) { m.slam = true; this.say('sfslam', m.x, m.z, { a: +m.r.toFixed(2), L: ARM }); for (const p of this.sailors(m.x, m.z, 34)) { let near = 99; for (let d = 2; d <= ARM; d += 1.5) near = Math.min(near, side(p, m.x + S(m.r) * d, m.z + C(m.r) * d)); if (near < 1.6) { this.hurtShip(p, lairs[0].hit, m); p.inked = this.time + .8; } } } if (m.t > m.warn + 2.6) this.arms.splice(i, 1); } }
      kraken(b, p, list, dt, q) {
        const D = far(b, p), a = at(b, p), ph = b.phase; if (b.state !== 'under') { b.under = false; this.sail(b, D > 24 ? a : a + PI, Math.abs(D - 24) > 3 ? 3.4 + ph : .2, dt, 1.4); b.r = b.r + wrap(a - b.r) * Math.min(1, dt * 2); }
        if (b.state === 'rise' || b.state === 'roar') { if (b.t > 2.2) this.mood(b, 'think'); } else if (b.state === 'think' || b.state === 'tired') { if (b.t > (b.state === 'tired' ? 4 : 1.7 - ph * .35)) this.pick(b, b.turns % 5 === 4 ? ['tired'] : ['arms', 'ink', 'arms', 'under', ...(ph > 1 ? ['cage'] : [])]); }
        else if (b.state === 'arms') { const each = 1.05 - ph * .15; if (b.n < 2 + ph && b.t > b.n * each) { b.n++; this.raiseArm(list[Math.floor(this.random() * list.length)]); } if (b.t > (2 + ph) * each + 1.6) this.mood(b, 'think'); }
        else if (b.state === 'ink') { if (b.n < 1 + ph && b.t > .7 + b.n * 1.1) { b.n++; const to = this.leadShip(p, 1.3), many = 4 + ph; for (let i = 0; i < many; i++) { const e = i / many * 6.283 + b.n, R = i ? 6.5 + b.n : 0, x = to.x + S(e) * R, z = to.z + C(e) * R; this.say('sfshot', b.x, b.z, { x1: +x.toFixed(1), z1: +z.toFixed(1), w: 1.4, k: 1, b: 0 }); this.shell(x, z, 3.2, 1.4, q.hit * .35, { slow: 2.4, k: 2 }); } } if (b.t > 2 + ph * 1.1) this.mood(b, 'think'); }
        else if (b.state === 'under') { b.under = b.t > .7; if (!b.n && b.t > .8) { b.n = 1; const to = this.leadShip(p, 1.9); b.go = { x: to.x, z: to.z }; } if (b.n === 1 && b.t > 1.1) { b.n = 2; if (!wet(b.go.x, b.go.z, 8)) b.go = { x: p.x, z: p.z }; b.x = b.go.x; b.z = b.go.z; this.warn(b.x, b.z, 7.5, 1.6, 0); } if (b.t > 2.7) { b.under = false; this.say('sfburst', b.x, b.z, { r: 7.5 }); for (const s of list) if (side(s, b.x, b.z) < 6) { this.hurtShip(s, q.hit * 1.4, b); const e = at(b, s); s.kx += S(e) * 14; s.kz += C(e) * 14; } this.mood(b, 'think'); } }
        else if (b.state === 'cage') { if (!b.n) { b.n = 1; const to = this.leadShip(p, 1.2), many = 5 + ph; for (let i = 0; i < many; i++) { const e = i / many * 6.283, R = 15; this.raiseArm(p, { x: to.x + S(e) * R, z: to.z + C(e) * R, r: e + PI }); } } if (b.t > 3.6) this.mood(b, 'think'); }
      }

      serpent(b, p, list, dt, q) {
        const D = far(b, p), a = at(b, p), ph = b.phase, sped = Math.hypot(p.vx || 0, p.vz || 0), round = (R, v) => this.sail(b, a + (D > R ? 1 : 1.95) * (b.way ||= 1), D > R + 22 ? 24 : v, dt, 2.6), T = b.trail; if (!T.length || Math.hypot(T[0].x - b.x, T[0].z - b.z) > .7) { T.unshift({ x: b.x, z: b.z }); if (T.length > SEGS * GAP / .7 + 6) T.pop(); } b.body = []; for (let i = 0; i < SEGS; i++) { const k = Math.min(T.length - 1, Math.round((i + 1) * GAP / .7)); b.body.push(T[k]); }
        const v = Math.max(12 + ph, sped + 3); if (b.state === 'rise' || b.state === 'roar') { round(20, 7); if (b.t > 2.4) this.mood(b, 'think'); } else if (b.state === 'think') { round(19, v); if (b.t > 2.3 - ph * .4) this.pick(b, b.turns % 5 === 4 ? ['tired'] : ['lunge', 'bolts', 'lunge', 'coil', ...(ph > 1 ? ['bolts'] : [])]); } else if (b.state === 'tired') { this.sail(b, a + 1.5, 2.2, dt, .7); if (b.t > 4.2) this.mood(b, 'think'); }
        else if (b.state === 'lunge') { if (b.t < 1.1) { if (b.t < .8) b.aim = at(b, this.leadShip(p, clamp(D / 30, 0, 1) + 1.1 - b.t)); this.sail(b, b.aim, 1.4, dt, 6); if (!b.n && b.t > .35) { b.n = 1; } if (b.n === 1 && b.t > .8) { b.n = 2; this.say('sflane', b.x, b.z, { a: +b.aim.toFixed(2), L: 40, w: .35, wide: 3 }); } } else { b.v = Math.max(b.v, 24); this.sail(b, b.aim, 32, dt, 5); if (b.n < 3) for (const s of list) if (side(s, b.x + S(b.r) * 2, b.z + C(b.r) * 2) < 1.6) { b.n = 3; this.say('sfbite', b.x, b.z, { big: 1 }); this.hurtShip(s, q.hit, b); s.kx += S(b.r) * 10; s.kz += C(b.r) * 10; } if (b.t > 2.4) { b.way = -b.way; if (ph > 1 && !b.twice && this.random() < .6) { b.twice = true; this.mood(b, 'lunge'); } else { b.twice = false; this.mood(b, 'think'); } } } }
        else if (b.state === 'bolts') { round(24, v * .7); if (b.n < 3 + ph * 2 && b.t > .4 + b.n * .42) { b.n++; const to = this.leadShip(p, b.n % 2 ? 1.25 : .4), x = to.x + (this.random() - .5) * 7, z = to.z + (this.random() - .5) * 7; this.shell(x, z, 3.4, 1.25, q.hit * .45, { shock: .8, k: 3 }); } if (b.t > 2.4 + ph * .8) this.mood(b, 'think'); }
        else if (b.state === 'coil') { this.sail(b, a + (D > 13 ? 1.05 : 1.75) * b.way, Math.max(19, sped + 9), dt, 4.2); if (D < 19) { p.inked = this.time + .3; b.n += dt; if (b.n > 1.2) { b.n = .2; this.hurtShip(p, q.hit * .22, b, 'coil'); this.say('sfcoil', p.x, p.z, {}); } } if (b.t > 5.2 || b.t > 1 && this.time - (b.hurt || 0) < .1 && (b.broke = (b.broke || 0) + 1) > 5) { b.broke = 0; this.mood(b, 'think'); } }
      }

      ghost(b, p, list, dt, q) {
        const D = far(b, p), a = at(b, p), ph = b.phase, sped = Math.hypot(p.vx || 0, p.vz || 0), along = v => { const R = 23, e = b.way ||= 1; this.sail(b, D > R + 8 ? at(b, this.leadShip(p, 1.4)) : D < R - 6 ? a + e * 2.2 : a + e * 1.5, D > R + 8 ? Math.max(v, sped + 4) : v, dt, 1.2); };
        b.under = false; if (b.state === 'rise' || b.state === 'roar') { along(3); if (b.t > 2.6) this.mood(b, 'think'); } else if (b.state === 'tired') { this.sail(b, b.r, .6, dt, .3); if (b.t > 4.5) this.mood(b, 'think'); } else if (b.state === 'think') { along(9); if (b.t > 2.2 - ph * .4) this.pick(b, b.turns % 5 === 4 ? ['tired'] : ['volley', 'mines', 'volley', 'fade', ...(ph > 1 ? ['rain', 'ram'] : [])]); }
        else if (b.state === 'volley') { along(8); if (b.n < 1 + ph && b.t > .5 + b.n * 1.25) { b.n++; const t = 1.35, to = this.leadShip(p, b.n % 2 ? t : t * .45), many = 5 + ph, e = p.head + (b.n % 2 ? 0 : PI / 2); this.say('sfguns', b.x, b.z, {}); for (let i = 0; i < many; i++) { const o = (i - (many - 1) / 2) * 5.4, x = to.x + S(e) * o, z = to.z + C(e) * o; this.say('sfshot', b.x, b.z, { x1: +x.toFixed(1), z1: +z.toFixed(1), w: t, k: 3, b: 2 }); this.shell(x, z, 2.7, t, q.hit, { k: 4 }); } } if (b.t > 2 + ph * 1.25) this.mood(b, 'think'); }
        else if (b.state === 'mines') { along(11); if (b.n < 2 + ph && b.t > .3 + b.n * .55) { b.n++; const e = this.random() * 6.28, to = this.leadShip(p, 2.4), x = to.x + S(e) * 9, z = to.z + C(e) * 9; if (wet(x, z)) this.spawn('blowtoad', x, z, .6, p); } if (b.t > 3) this.mood(b, 'think'); }
        else if (b.state === 'fade') { b.under = b.t > .6 && b.t < 2.6; if (!b.n && b.t > 1.6) { b.n = 1; const e = a + PI + (this.random() - .5) * 1.4, to = this.leadShip(p, 1), x = to.x - S(e) * -20, z = to.z - C(e) * -20; if (wet(x, z, 10)) { b.x = x; b.z = z; b.r = p.head; } b.way = -b.way; } if (b.t > 3) this.mood(b, 'volley'); }
        else if (b.state === 'rain') { along(6); if (b.n < 12 + ph * 3 && b.t > .3 + b.n * .2) { b.n++; const R = 4 + this.random() * 15, e = b.n * 2.4, to = this.leadShip(p, .8); this.shell(to.x + S(e) * R, to.z + C(e) * R, 3, 1.3, q.hit * .7, { k: 4 }); } if (b.t > 6) this.mood(b, 'think'); }
        else if (b.state === 'ram') { if (b.t < 1.5) { if (b.t < 1.1) b.aim = at(b, this.leadShip(p, clamp(D / 24, 0, 1.2) + 1.5 - b.t)); this.sail(b, b.aim, .5, dt, 3.4); if (!b.n && b.t > 1) { b.n = 1; this.say('sflane', b.x, b.z, { a: +b.aim.toFixed(2), L: 46, w: .6, wide: 4.4 }); } } else { b.v = Math.max(b.v, 17); this.sail(b, b.aim, 25, dt, 3); if (b.n < 2) for (const s of list) if (side(s, b.x + S(b.r) * 8, b.z + C(b.r) * 8) < 2.4) { b.n = 2; this.say('sfbite', s.x, s.z, { big: 1 }); this.hurtShip(s, q.hit * 3, b); s.kx += S(b.r) * 13; s.kz += C(b.r) * 13; } if (b.t > 3.3) this.mood(b, 'tired'); } }
      }

      tick(dt, ...rest) {
        const r = super.tick(dt, ...rest); let any = false; for (const p of this.players.values()) if (p.joined && this.sailing(p)) { any = true; this.stock(p); } if (!any && !this.foes.length && !this.beasts.some(b => b.awake)) return r;
        for (const f of [...this.foes]) if (this.foes.includes(f) && this.foe(f, dt) === false) { const i = this.foes.indexOf(f); if (i >= 0) this.foes.splice(i, 1); } this.limbs(dt); for (const b of this.beasts) this.beast(b, dt); return r;
      }
      // The Blue Bath of Saffra: everybody comes out whole.
      receive(p, m) { if (m.t === 'bath') { if (this.alive(p) && W.inTown(p.x, p.z) && globalThis.SlimoGiant?.near(p.x, p.z)) { p.hp = p.maxHp; p.chill = 0; p.burnTicks = 0; } return true; } return super.receive(p, m); }
      tickHero(p, dt) { super.tickHero(p, dt); if (this.sailing(p)) { if (this.time < (p.inked || 0)) p.pace = (p.pace || 1) * .58; const lane = globalThis.SlimoGiant?.laneAt(p.x, p.z), n = lane ? lane.n + 1 : 0; if (lane && lane.q.pace !== 1 && !this.beasts.some(b => b.awake && far(b, p) < LEASH)) p.pace = (p.pace || 1) * (1 + (lane.q.pace - 1) * clamp((lane.q.wide - lane.d) / 5, 0, 1)); if (n !== (p.lane || 0)) { p.lane = n; this.tell(p, { t: 'ship', s: 'lane', n }); } } }
      view(p) {
        const v = super.view(p), f1 = n => Math.round(n * 10) / 10, f2 = n => Math.round(n * 100) / 100, st = { swim: 0, warn: 1, rush: 2, rest: 3, dizzy: 4 }; if (p.boat || this.foes.length) { const list = this.foes.filter(f => far(f, p) < 90).map(f => [f.id, ids.indexOf(f.kind), f1(f.x), f1(f.z), f2(wrap(f.r)), Math.max(1, Math.round(f.hp / f.max * 100)), st[f.state], f2(f.t)]); if (list.length) v.sf = list; }
        const big = this.beasts.filter(b => b.awake && far(b, p) < 170).map(b => [b.i, f1(b.x), f1(b.z), f2(wrap(b.r)), Math.max(0, Math.round(b.hp / b.max * 1000)), b.state, f2(b.t), b.under ? 1 : 0, b.phase]); if (big.length) v.sb = big; if (this.arms.length) { const l = this.arms.filter(a => far(a, p) < 110).map(a => [a.id, f1(a.x), f1(a.z), f2(a.r), f2(a.t), a.hp > 0 ? 1 : 0]); if (l.length) v.sa = l; } if (this.time < (p.inked || 0)) v.nk = 1; return v;
      }
    };
  }
  return Object.freeze({ kinds, ids, lairs, danger, side, extend, WAKE, LEASH, SEGS, GAP, ARM });
})();
