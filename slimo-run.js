'use strict';
// Runs every solo power, fusion, element, small enemy and elite modifier.
// Loads after slimo-game.js and is driven by SlimoHooks in slimo-solo-ui.js, so
// it does nothing in online fights. Drawing lives in slimo-run-view.js.
globalThis.SlimoRun = (() => {
  const POW = globalThis.SlimoPowers, rng = Math.random;
  Object.assign(skills, POW.all); // Cards, the book and the build screen look powers up here. skillIds stays the online list.
  const SHOT_CAP = 110, ZONE_CAP = 40, POP_CAP = 14;
  let R = null;
  const none = () => {};
  const view = { bolt: none, boom: none, number: none, shout: none, ring: none };
  const me = () => state.p[0], rival = () => state.p[1];
  const has = id => me().ranks?.[id] || 0;
  const L = id => { const r = has(id); return r ? POW.all[id].levels[r - 1] : null; };
  const rolls = () => { const t = L('twice'); return t && rng() < t.chance ? 2 : 1; };
  const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  const st = t => t.st ||= { burn: 0, burnT: 0, chill: 0, chillT: 0, shock: 0, tox: 0, toxT: 0, frozen: 0, safe: 0, react: 0, clock: 0, num: 0, numT: 0, color: 0 };
  const isRival = t => t === state.p[1];
  const open = t => t.hp > 0 && (!isRival(t) || t.active && !t.vanish);
  const rivalIn = () => open(rival());
  function foes() { const list = R.mobs.filter(m => m.hp > 0); if (rivalIn()) list.unshift(rival()); return list; }
  function nearest(x, z, range = 99, skip = null) { let best = null, at = range; for (const t of foes()) { if (t === skip || Array.isArray(skip) && skip.includes(t)) continue; const d = Math.hypot(t.x - x, t.z - z); if (d < at) { at = d; best = t; } } return best; }
  function inside(o, margin = .9) { const b = arenaSize(), e = Math.hypot(o.x / (b.x - margin), o.z / (b.z - margin)); if (e > 1) { o.x /= e; o.z /= e; return true; } return false; }

  // ---------------------------------------------------------------- damage
  function might() {
    let m = 1; const g = L('glass'); if (g) m *= 1 + g.damage;
    if (has('lord') && L('vampire')) m *= 1 + R.shield / L('vampire').shield;
    return m;
  }
  function dealt(n, t, dot, pop) {
    R.onDeal(n, dot);
    const v = L('vampire'), p = me();
    if (v && p.hp > 0) { const heal = n * v.steal, room = p.maxHp - p.hp; p.hp = Math.min(p.maxHp, p.hp + heal); if (heal > room) R.shield = Math.min(v.shield, R.shield + heal - Math.max(0, room)); }
    const hive = L('hive');
    if (hive) { R.hive += pop ? n * .12 : n; let k = 0; while (R.hive >= hive.per && k++ < 4) { R.hive -= hive.per; hatch(t.x + rng() - .5, t.z + rng() - .5); } R.hive = Math.min(R.hive, hive.per); }
    const o = L('overdrive'); if (o && !dot) { R.drive = Math.min(o.cap, R.drive + o.step); R.driveT = 2.2; }
  }
  function count(t, n, color) { const s = st(t); s.num += n; if (color) s.color = color; }
  // One path for every power. o: el, stacks, nx, nz, push, lift, stun, dot, raw.
  function hit(t, damage, o = {}) {
    if (!open(t) || R.over) return false;
    const big = isRival(t), s = st(t);
    if (big && (t.inv > 0 && !o.dot || t.suplex)) return false;
    let n = damage * (o.raw ? 1 : might());
    if (s.frozen > 0 && !o.dot && !o.cold) n += shatter(t);
    if (big) {
      if (R.shell > 0) { const eaten = Math.min(R.shell, n); R.shell -= eaten; n -= eaten; view.number(t, eaten, 0xffe0ba, true); if (R.shell <= 0) crack(); }
      t.hp = Math.max(0, t.hp - n); t.lastDamage = o.el === 'Fire' ? 'fire' : o.push > 8 ? 'nova' : 'spit';
      if (!R.shell && (o.push || o.lift)) { const k = t.boss ? .45 : 1; t.kx += (o.nx || 0) * o.push * k; t.kz += (o.nz || 0) * o.push * k; if (o.lift && t.air <= 0) { AIR.cancel(t); t.vy = Math.max(t.vy, o.lift * k); t.air = Math.max(t.air, .04); } }
      if (!o.dot) { t.hit = Math.max(t.hit, .16); if (o.stun && !R.shell) t.stun = Math.max(t.stun, o.stun * (t.boss ? .4 : 1)); }
    } else {
      n = Math.min(n, t.maxHp * (o.dot ? .2 : .26)); // Nothing dies in one blow, however strong your build is.
      t.hp -= n; t.flash = o.dot ? Math.max(t.flash, .25) : 1;
      if (o.push) { const k = 1.1 / (t.size + .5); t.vx += (o.nx || 0) * o.push * k; t.vz += (o.nz || 0) * o.push * k; }
      if (o.lift) t.vy = Math.max(t.vy, o.lift * .9); if (o.stun || o.push > 4) { t.stun = Math.max(t.stun, o.stun || .2); t.wind = 0; }
    }
    count(t, n, o.el ? POW.elements[o.el] : 0);
    dealt(n, t, o.dot, o.pop);
    if (o.el && t.hp > 0) apply(t, o.el, o.stacks || 1);
    if (!big && t.hp <= 0) die(t, o);
    return true;
  }
  function burst(x, z, radius, damage, o = {}) {
    view.boom(x, z, radius, o.color || POW.elements[o.el] || 0xffe0a0, o.small);
    for (const t of foes()) { if (t === o.skip) continue; const dx = t.x - x, dz = t.z - z, d = Math.hypot(dx, dz); if (d > radius + .6 * t.size) continue; hit(t, damage * (o.flat ? 1 : 1 - .35 * d / (radius + .6)), { push: 7, ...o, nx: dx / (d || 1), nz: dz / (d || 1) }); }
  }
  // A slap, spit or Nova touched something: add what the build puts on every hit.
  function onHit(t, slap = false) {
    const g = slap && L('glacier'), toxic = L('plague');
    if (g && t.hp > 0) { const s = st(t); if (s.frozen <= 0) { apply(t, 'Ice', 1); s.need = (s.need || 0) + 1; if (s.need >= g.need) { s.need = 0; freeze(t, g.time); } } }
    if (toxic && t.hp > 0) apply(t, 'Toxic', toxic.stacks * rolls());
  }

  // ---------------------------------------------------------------- elements
  function apply(t, el, n = 1) {
    const s = st(t);
    if (el === 'Fire') { s.burn = Math.min(26, Math.max(s.burn * .9, 5) + n); s.burnT = 2.6; }
    else if (el === 'Ice') { s.chill = Math.min(9, s.chill + n); s.chillT = 2.4; }
    else if (el === 'Storm') s.shock = 2;
    else if (el === 'Toxic') { s.tox += n; s.toxT = 6; }
    if (s.react > 0) return;
    for (const [other, on] of [['Fire', s.burnT > 0], ['Ice', s.chillT > 0 || s.frozen > 0], ['Storm', s.shock > 0], ['Toxic', s.tox > 0]]) if (other !== el && on && POW.reactionFor(el, other)) { react(t, el, other); break; }
  }
  function react(t, a, b) {
    const s = st(t), key = [a, b].sort().join('+'), info = POW.reactions[key]; s.react = .75; R.reacted++;
    view.shout(t, info.name, info.color);
    if (key === 'Fire+Ice') { const n = 15 + s.chill * 4; s.chill = s.chillT = s.burnT = 0; burst(t.x, t.z, 2.9, n, { color: info.color }); }
    else if (key === 'Fire+Storm') { s.shock = 0; burst(t.x, t.z, 3.2, 20, { color: info.color, lift: 5, push: 10 }); }
    else if (key === 'Ice+Storm') { s.shock = 0; freeze(t, 1); for (const o of foes()) if (o !== t && dist(o, t) < 4) { st(o).react = .4; apply(o, 'Ice', 2); } view.ring(t.x, t.z, 4, info.color); }
    else if (key === 'Fire+Toxic') { const n = 8 + s.tox * 2.2; if (!has('bonfire')) s.tox = Math.floor(s.tox / 2); burst(t.x, t.z, 2.9, Math.min(160, n), { color: info.color }); for (const o of foes()) if (o !== t && dist(o, t) < 3.4) { st(o).react = .3; apply(o, 'Fire', 2); } }
    else if (key === 'Storm+Toxic') { s.shock = 0; const near = foes().filter(o => o !== t && dist(o, t) < 8).sort((p, q) => dist(p, t) - dist(q, t)).slice(0, 4); for (const o of near) { const q = st(o); q.tox = Math.max(q.tox, s.tox); q.toxT = 6; view.bolt(t, o, info.color); } hit(t, 6 + s.tox, { dot: true }); }
  }
  function freeze(t, time) {
    const s = st(t); if (s.safe > 0) return;
    s.frozen = Math.max(s.frozen, time * (isRival(t) && t.boss ? .6 : 1)); s.chillT = Math.max(s.chillT, time); t.wind = 0;
    if (isRival(t)) { cancelAttack(t); s.safe = s.frozen + (t.boss ? 4.5 : 2.6); }
    view.ring(t.x, t.z, 1.6 * t.size, 0xc8f6ff); R.sound('freeze', t);
  }
  function shatter(t) {
    const s = st(t), g = L('glacier'), n = (g?.shatter || 18); s.frozen = 0; s.need = 0; view.shout(t, 'SHATTER!', 0xd5f9ff); view.boom(t.x, t.z, 2, 0xc8f6ff, true);
    if (has('glacier') === 3) ring(t.x, t.z, 8, { damage: 8, el: 'Ice', color: 0xb9f3ff, last: t });
    if (has('zero')) for (const o of foes()) if (o !== t && dist(o, t) < 5) freeze(o, 1.2);
    return n * might();
  }
  function tickStatus(t, dt) {
    const s = t.st; if (!s) return;
    for (const k of ['burnT', 'chillT', 'shock', 'toxT', 'safe', 'react']) if (s[k] > 0) s[k] = Math.max(0, s[k] - dt);
    if (s.frozen > 0) s.frozen = Math.max(0, s.frozen - dt);
    if (!s.burnT) s.burn = 0; if (!s.chillT) s.chill = 0; if (!s.toxT) s.tox = 0;
    s.clock += dt;
    if (s.clock >= .4) {
      s.clock -= .4; const tick = L('plague')?.tick || 1.1, cold = s.chillT > 0 ? 1.6 : 1;
      if (s.burnT > 0) hit(t, s.burn * .4, { dot: true });
      if (s.tox > 0 && t.hp > 0) { hit(t, s.tox * tick * .4 * cold, { dot: true }); if (has('bonfire') && s.burnT > 0 && s.react <= 0 && t.hp > 0) react(t, 'Fire', 'Toxic'); }
    }
    s.numT -= dt; if (s.num >= 1 && s.numT <= 0) { view.number(t, s.num, s.color); s.num = 0; s.color = 0; s.numT = .26; }
  }
  function die(m, o = {}) {
    if (m.dead) return; m.dead = true; const s = m.st; if (s?.num) { view.number(m, s.num, s.color); s.num = 0; }
    R.kills++; view.pop(m); R.sound('pop', m); R.onKill(m);
    const split = L('molten'), poison = s?.tox || 0;
    if (split && (s?.burnT > 0 || o.el === 'Fire')) later(.09, () => burst(m.x, m.z, 2.7 + m.size, split.blast, { el: 'Fire', color: 0xff8a3c }));
    if (poison && has('plague')) for (const t of foes()) if (dist(t, m) < 5) { const q = st(t); q.tox += Math.ceil(poison * .6); q.toxT = 6; view.bolt(m, t, 0xa8e03c); }
    if (m.kind === 'bomber') later(.12, () => boomAt(m.x, m.z, 2.3, m.damage, m));
  }

  // ---------------------------------------------------------------- things in the air
  const later = (delay, run) => { if (R.later.length < 90) R.later.push({ t: delay, run }); };
  function shoot(x, z, heading, o) {
    if (R.shots.length >= SHOT_CAP) return null;
    const s = { x, z, y: o.y ?? .85, vx: Math.sin(heading) * o.speed, vz: Math.cos(heading) * o.speed, speed: o.speed, life: 1.6, damage: 5, turn: 3, size: .2, color: 0xffffff, pin: 0, gain: 0, gen: 0, type: 'shard', last: null, lastT: 0, age: 0, ...o };
    R.shots.push(s); return s;
  }
  function copy(s, heading, o = {}) { const { vx, vz, ...rest } = s; return shoot(s.x, s.z, heading, { ...rest, age: 0, ...o }); }
  function ring(x, z, n, o) { const at = rng() * TAU; for (let i = 0; i < n; i++) shoot(x, z, at + i / n * TAU, { speed: 15, turn: 1.5, lastT: .25, life: .8, size: .17, ...o }); }
  // Spit landed: this is where Molten Split and Black Hole start.
  function impact(x, z, from = {}) {
    const m = L('molten');
    if (m) for (let k = rolls(); k > 0; k--) { const at = rng() * TAU; for (let i = 0; i < m.shards; i++) shoot(x, z, at + i / m.shards * TAU, { speed: 13 + rng() * 4, turn: 7, life: 1.25, damage: m.damage, el: 'Fire', color: 0xff5a14, size: .19, last: from.target || null, lastT: .28, kind: 'magma' }); }
    if (from.hole) hole(x, z);
  }
  function hole(x, z) { const h = L('hole'); if (!h) return; for (let k = rolls(); k > 0; k--) zone({ kind: 'hole', x: x + (k - 1) * 2, z, r: h.radius, life: 1.5, damage: h.damage, color: 0x9a5cff }); R.sound('hole', { x, z }); if (has('horizon')) for (let i = 0; i < 4; i++) strike(x + (rng() - .5) * 3, z + (rng() - .5) * 3, .9 + i * .16, 2.4, 30); }
  function bounce(s, wall) {
    s.pin--; s.damage *= 1 + s.gain; s.life = Math.max(s.life, 1.1); s.size = Math.min(.5, s.size * 1.07);
    const t = nearest(s.x, s.z, 16, s.last), turnTo = t ? Math.atan2(t.x - s.x, t.z - s.z) : wall ? Math.atan2(-s.x, -s.z) + (rng() - .5) : rng() * TAU;
    s.vx = Math.sin(turnTo) * s.speed; s.vz = Math.cos(turnTo) * s.speed; R.sound('ping', s); view.ring(s.x, s.z, .9, 0xe5b0ff, s.y);
    if (has('hydra') && s.pin > 0) copy(s, turnTo + .6, { pin: s.pin >> 1, damage: s.damage * .7 });
  }
  function tickShots(dt) {
    const list = foes(), b = arenaSize();
    for (let i = R.shots.length - 1; i >= 0; i--) {
      const s = R.shots[i]; s.age += dt; s.life -= dt; s.lastT -= dt; 
      if (s.turn) {
        let best = null, at = 15; for (const t of list) { if (t.hp <= 0 || s.last === t && (s.lastT > 0 || s.pierce)) continue; const d = dist(t, s); if (d < at) { at = d; best = t; } }
        if (best) { const h = Math.atan2(s.vx, s.vz), w = clamp(angleDiff(h, Math.atan2(best.x - s.x, best.z - s.z)), -s.turn * dt, s.turn * dt); s.vx = Math.sin(h + w) * s.speed; s.vz = Math.cos(h + w) * s.speed; s.y += (.75 * best.size + (best.air || 0) - s.y) * Math.min(1, dt * 7); }
      }
      s.x += s.vx * dt; s.z += s.vz * dt;
      let gone = s.life <= 0;
      for (const t of list) {
        if (t.hp <= 0 || s.last === t && s.lastT > 0) continue;
        const reach = (isRival(t) ? .95 : .8) * t.size + .25 + s.size; if (Math.hypot(t.x - s.x, t.z - s.z) > reach || Math.abs((t.air || 0) + .7 * t.size - s.y) > 1.5) continue;
        const v = Math.hypot(s.vx, s.vz) || 1;
        if (!hit(t, s.damage, { el: s.el, nx: s.vx / v, nz: s.vz / v, push: s.push ?? (s.type === 'glob' ? 3.4 : 1.2), stun: s.stun })) { if (isRival(t)) { s.last = t; s.lastT = .3; } continue; }
        s.last = t; s.lastT = s.pierce ? .5 : .3;
        if (s.type === 'glob') { onHit(t); impact(s.x, s.z, { target: t }); R.sound('splat', s); }
        if (s.type === 'fist') { onHit(t, true); if (has('thousand')) chain(t, L('thunder') || { jumps: 3, damage: 7 }, .6); R.sound('slap', s); }
        if (s.kind === 'magma' && has('volcano') && s.gen < 2) { for (let k = 0; k < 2; k++) copy(s, rng() * TAU, { speed: 14, gen: s.gen + 1, life: .9, damage: s.damage * .75, size: s.size * .85, lastT: .25 }); }
        if (s.pierce) continue;
        if (s.pin > 0) { bounce(s); continue; }
        gone = true; break;
      }
      const edge = Math.hypot(s.x / b.x, s.z / b.z);
      if (!gone && edge > 1) { if (s.pin > 0) { s.x /= edge * 1.02; s.z /= edge * 1.02; s.last = null; bounce(s, true); } else { gone = true; if (s.type === 'glob') impact(s.x / edge * .97, s.z / edge * .97); } }
      if (!gone && s.type === 'glob') for (const o of runCover()) if (Math.hypot(s.x - o.x, s.z - o.z) < o.r + .2) { if (s.pin > 0) { s.last = null; const d = Math.hypot(s.x - o.x, s.z - o.z) || 1; s.x = o.x + (s.x - o.x) / d * (o.r + .35); s.z = o.z + (s.z - o.z) / d * (o.r + .35); bounce(s, true); } else { gone = true; impact(s.x, s.z); } break; }
      if (gone) { const k = R.shots.indexOf(s); if (k >= 0) R.shots.splice(k, 1); view.spark(s); }
    }
  }
  function zone(z) { if (R.zones.length >= ZONE_CAP) R.zones.shift(); R.zones.push({ age: 0, clock: 0, ...z, full: z.life }); }
  function tickZones(dt) {
    const p = me();
    for (let i = R.zones.length - 1; i >= 0; i--) {
      const z = R.zones[i]; z.age += dt; z.life -= dt; z.clock += dt;
      if (z.kind === 'hole') {
        for (const t of foes()) { const dx = z.x - t.x, dz = z.z - t.z, d = Math.hypot(dx, dz) || 1; if (d > z.r) continue; const pull = (isRival(t) ? t.boss ? 7 : 17 : 26) * dt * Math.min(1, d); if (isRival(t)) { if (!R.shell) { t.kx += dx / d * pull * 2.6; t.kz += dz / d * pull * 2.6; } } else { t.vx += dx / d * pull * 2; t.vz += dz / d * pull * 2; t.stun = Math.max(t.stun, .1); } }
      } else if (z.clock >= .3) {
        z.clock -= .3;
        if (z.side) { if (p.hp > 0 && p.air < .6 && dist(p, z) < z.r + .3) damagePlayer(0, z.dps * .3, 0, 0, { source: 'mob', power: 0, stun: 0 }); }
        else for (const t of foes()) if ((t.air || 0) < .8 && dist(t, z) < z.r + .4 * t.size) hit(t, z.dps * .3, { el: z.el, push: 0, dot: !z.el });
      }
      if (z.life <= 0) { R.zones.splice(i, 1); if (z.kind === 'hole') burst(z.x, z.z, z.r * .75, z.damage, { color: 0xb58cff, lift: 5, push: 9 }); }
    }
  }
  // Something that lands after a short fall: meteors, rock spikes, enemy lightning.
  function strike(x, z, delay, r, damage, o = {}) { if (R.strikes.length < 46) R.strikes.push({ x, z, t: delay, full: delay, r, damage, kind: 'meteor', el: 'Fire', color: 0xff9a3c, ...o }); }
  function tickStrikes(dt) {
    for (let i = R.strikes.length - 1; i >= 0; i--) {
      const s = R.strikes[i]; s.t -= dt; if (s.seek && s.t > .3) { if (!s.target || s.target.hp <= 0) s.target = nearest(s.x, s.z); if (s.target) { s.x += (s.target.x - s.x) * Math.min(1, dt * 4); s.z += (s.target.z - s.z) * Math.min(1, dt * 4); } }
      if (s.t > 0) continue; R.strikes.splice(i, 1);
      if (s.side) { view.boom(s.x, s.z, s.r, s.color); const p = me(); if (p.hp > 0 && p.air < 1.3 && dist(p, s) < s.r + .4 * p.size) damagePlayer(0, s.damage, (p.x - s.x) || .1, p.z - s.z, { source: 'mob', power: 1, stun: .12 }); R.sound('bolt', s); }
      else { burst(s.x, s.z, s.r, s.damage, { el: s.el, color: s.color, lift: s.lift, push: s.push ?? 5, small: s.kind === 'spike' }); R.sound(s.kind === 'spike' ? 'spike' : 'meteor', s); if (s.kind === 'spike') view.spike(s); }
    }
  }
  function spikes(x, z, heading, n, damage) { for (let i = 0; i < n; i++) { const d = 2 + i * 1.65; strike(x + Math.sin(heading) * d, z + Math.cos(heading) * d, .04 + i * .055, 1.25, damage, { kind: 'spike', el: null, color: 0xe7b183, lift: 6.5, push: 3 }); } }
  function chain(from, q, scale = 1) {
    let at = from, y = from.hp ? .8 * (from.size || 1) : 1; const seen = [];
    for (let j = 0; j <= q.jumps; j++) {
      let t = nearest(at.x, at.z, j ? 7.5 : 8.5, j || from.hp && from !== me() ? [at, ...seen] : seen);
      if (!t && q.jumps >= 8 && seen.length && j < 4) t = seen[0].hp > 0 ? seen[0] : null; // Rank III may come back round.
      if (!t) break; view.bolt(at, t, 0x9fe0ff); hit(t, q.damage * scale, { el: 'Storm', push: 1.5, stun: .05 });
      if (has('zero') && t.hp > 0 && rng() < .35) freeze(t, .8); seen.push(t); at = t;
    }
    if (seen.length) R.sound('bolt', from); return seen.length;
  }

  // ---------------------------------------------------------------- your side: family, slimelings, turrets
  function hatch(x, z, o = {}) { const q = L('hive') || { damage: 16 }; if (R.allies.filter(a => a.kind === 'pop').length >= POP_CAP) return; R.allies.push({ kind: 'pop', x, z, y: .2, vy: 4.5, size: .32, speed: 8.2, life: 5, damage: o.damage || q.damage, hp: 1, yaw: rng() * TAU, age: 0, flash: 0 }); }
  const pals = () => R.allies.filter(a => a.kind === 'pal');
  // The first element you own, so the family carries your build.
  const brew = () => { const list = []; if (has('molten') || has('lava') || has('comet') > 1) list.push('Fire'); if (has('glacier')) list.push('Ice'); if (has('thunder') || has('storm')) list.push('Storm'); if (has('plague')) list.push('Toxic'); return list; };
  function tickAllies(dt) {
    const p = me(), b = L('brood');
    if (b) { const want = b.count * (has('endless') ? 2 : 1); R.palT -= dt; if (pals().length < want && R.palT <= 0) { R.palT = R.born ? 2.6 : .05; const a = rng() * TAU, big = has('kaiju') ? 1.25 : 1; R.allies.push({ kind: 'pal', x: p.x + Math.sin(a) * 1.6, z: p.z + Math.cos(a) * 1.6, y: .1, vy: 5, size: .46 * big, speed: 6.6, hp: b.hp, maxHp: b.hp, damage: b.damage * big, yaw: a, age: 0, bite: .4, flash: 0, slot: rng() * TAU }); if (pals().length >= want) R.born = true; } }
    const brewed = brew();
    for (let i = R.allies.length - 1; i >= 0; i--) {
      const a = R.allies[i]; a.age += dt; a.flash = Math.max(0, a.flash - dt * 5); a.y = Math.max(0, a.y + a.vy * dt); a.vy -= 20 * dt; if (a.y <= 0) a.vy = 0;
      if (a.kind === 'turret') {
        a.life -= dt; a.shot -= dt; const t = nearest(a.x, a.z, 17); if (t) a.yaw = Math.atan2(t.x - a.x, t.z - a.z);
        if (t && a.shot <= 0) { a.shot = a.every; a.flash = .6; for (let k = rolls(); k > 0; k--) shoot(a.x + Math.sin(a.yaw) * .6, a.z + Math.cos(a.yaw) * .6, a.yaw + (k - 1) * .2, { speed: 22, damage: a.damage, type: a.smart ? 'glob' : 'shard', color: 0x8ff0cf, size: .2, turn: 2.5, pin: a.smart ? L('pinball')?.bounces || 0 : 0, gain: .2, y: 1 }); R.sound('spit', a); }
        if (a.life <= 0) { view.puff(a); R.allies.splice(i, 1); } continue;
      }
      const t = nearest(a.x, a.z, a.kind === 'pop' ? 40 : 14); let gx = 0, gz = 0;
      if (t) { gx = t.x - a.x; gz = t.z - a.z; } else if (a.kind === 'pal') { a.slot += dt * .5; gx = p.x + Math.sin(a.slot) * 2.2 - a.x; gz = p.z + Math.cos(a.slot) * 2.2 - a.z; if (Math.hypot(gx, gz) < .4) gx = gz = 0; }
      const d = Math.hypot(gx, gz) || 1; if (gx || gz) { a.yaw = Math.atan2(gx, gz); const v = a.speed * Math.min(1, d); a.x += gx / d * v * dt; a.z += gz / d * v * dt; if (a.y <= 0) a.vy = a.kind === 'pop' ? 4.2 : 3.6; }
      inside(a);
      if (a.kind === 'pop') { a.life -= dt; if (a.life <= 0 || t && d < .75 + .7 * t.size) { R.allies.splice(i, 1); burst(a.x, a.z, 2.1, a.damage, { color: 0xd9f25c, push: 5, small: true, pop: true, el: brewed[Math.floor(rng() * brewed.length)] }); R.sound('pop', a); if (has('endless') && rng() < .42) later(.15, () => hatch(a.x, a.z)); } continue; }
      a.bite -= dt; if (t && a.bite <= 0 && d < .8 + .85 * t.size) { a.bite = .85; a.vy = 4; hit(t, a.damage, { el: brewed.length ? brewed[Math.floor(rng() * brewed.length)] : null, nx: gx / d, nz: gz / d, push: 2.4 }); onHit(t); R.sound('bite', a); }
      for (const o of R.allies) if (o !== a && o.kind === 'pal') { const dx = a.x - o.x, dz = a.z - o.z, q = Math.hypot(dx, dz); if (q < .9 && q > .001) { a.x += dx / q * dt * 3; a.z += dz / q * dt * 3; } }
      if (a.hp <= 0) { view.puff(a); R.allies.splice(i, 1); R.palT = Math.max(R.palT, 3.5); }
    }
  }
  function tickDecoy(dt) { const d = R.decoy; if (!d) return; d.t -= dt; if (d.t > 0) return; R.decoy = null; burst(d.x, d.z, 3.4, d.damage, { color: 0x8bf4be, lift: 4, push: 9, el: brew()[0] }); R.sound('boom', d); if (has('decoy') === 3) for (let i = 0; i < 3; i++) hatch(d.x + rng() - .5, d.z + rng() - .5, { damage: 18 }); }

  // ---------------------------------------------------------------- their side
  function spawn(kind, x, z, o = {}) {
    if (R.mobs.length >= 18) return null; const k = POW.mobs[kind];
    if (x === undefined) { const b = arenaSize(), p = me(); for (let n = 0; n < 6; n++) { const a = rng() * TAU; x = Math.sin(a) * b.x * .86; z = Math.cos(a) * b.z * .86; if (Math.hypot(x - p.x, z - p.z) > 6) break; } }
    const hp = k.hp * R.squad.hp * (o.hp || 1), m = { kind, x, z, y: 0, air: 0, vx: 0, vz: 0, vy: 4, yaw: 0, size: k.size * (o.size || 1), hp, maxHp: hp, speed: k.speed * (.9 + rng() * .2), damage: k.damage * R.squad.damage, color: k.color, wait: .9 + rng() * 1.4, wind: 0, stun: 0, flash: 0, age: -.45, side: rng() < .5 ? -1 : 1, idle: !!o.idle };
    R.mobs.push(m); view.arrive(m); return m;
  }
  // Bombs and dying bombers hurt everyone, so herd them into each other.
  function boomAt(x, z, r, damage, skip) { burst(x, z, r, damage * 1.6, { color: 0xff8a3c, raw: true, skip }); const p = me(); if (p.hp > 0 && p.air < 1.5 && Math.hypot(p.x - x, p.z - z) < r + .4 * p.size) { const d = Math.hypot(p.x - x, p.z - z) || 1; damagePlayer(0, damage, (p.x - x) / d, (p.z - z) / d, { source: 'mob', power: 8, stun: .18 }); } R.sound('boom', { x, z }); }
  function prey(m) { if (R.decoy) return R.decoy; let best = me(), at = best.hp > 0 ? dist(m, best) : 99; for (const a of R.allies) if (a.kind === 'pal') { const d = dist(m, a) * 1.15; if (d < at) { at = d; best = a; } } return best; }
  function bite(m, t, n, reach, push = 3) {
    if (t === me()) { const dx = t.x - m.x, dz = t.z - m.z, d = Math.hypot(dx, dz) || 1; if (d < reach + .5 * t.size && t.air < 1.1) damagePlayer(0, n, dx / d, dz / d, { source: 'mob', power: push, stun: push > 6 ? .22 : .07 }); }
    else if (t.kind === 'pal' && dist(m, t) < reach + .5) { t.hp -= n * 1.6; t.flash = 1; }
  }
  function tickMobs(dt) {
    const p = me(); let biting = R.mobs.filter(m => m.wind > 0 && m.kind === 'gob').length;
    for (let i = R.mobs.length - 1; i >= 0; i--) {
      const m = R.mobs[i]; m.age += dt; m.flash = Math.max(0, m.flash - dt * 5);
      if (m.hp <= 0) { die(m); R.mobs.splice(i, 1); continue; }
      if (m.age < 0) continue;
      const s = m.st, cold = s?.frozen > 0, pace = (cold ? 0 : R.slow > 0 ? L('bullet')?.rate || .35 : 1) * (s?.chillT > 0 ? .62 : 1), step = dt * pace;
      m.x += m.vx * dt; m.z += m.vz * dt; const drag = Math.exp(-dt * (m.air > 0 ? 2 : 7)); m.vx *= drag; m.vz *= drag;
      m.vy -= 20 * dt; m.air = Math.max(0, m.air + m.vy * dt); if (m.air <= 0) m.vy = Math.max(0, m.vy); m.y = m.air;
      const k = POW.mobs[m.kind]; m.stun = Math.max(0, m.stun - dt);
      if (!cold && m.stun <= 0 && !m.idle && p.hp > 0) {
        const t = m.kind === 'healer' && rivalIn() ? rival() : prey(m), dx = t.x - m.x, dz = t.z - m.z, d = Math.hypot(dx, dz) || 1; m.yaw += angleDiff(m.yaw, Math.atan2(dx, dz)) * Math.min(1, step * 9); m.wait -= step;
        if (m.wind > 0) {
          m.wind -= step;
          if (m.wind <= 0) {
            m.wait = k.every * (.8 + rng() * .5);
            if (m.kind === 'gob') { m.vx += Math.sin(m.yaw) * 7; m.vz += Math.cos(m.yaw) * 7; m.vy = 3.4; bite(m, t, m.damage, 1.75); }
            else if (m.kind === 'spitter') { const lead = t === p ? .22 : 0, a = Math.atan2(t.x + (t.vx || 0) * lead - m.x, t.z + (t.vz || 0) * lead - m.z); R.darts.push({ x: m.x, z: m.z, y: .6, vx: Math.sin(a) * 11.5, vz: Math.cos(a) * 11.5, life: 2, damage: m.damage, color: 0x7ad0ff }); R.sound('spit', m); }
            else if (m.kind === 'bomber') { m.hp = 0; }
            else if (m.kind === 'brute') { view.boom(m.x, m.z, 2.7, 0xffc08a); bite(m, t, m.damage, 2.6, 10); for (const a of R.allies) if (a.kind === 'pal' && dist(a, m) < 2.8) a.hp -= m.damage; R.sound('boom', m); }
          }
        } else {
          const near = m.kind === 'spitter' ? 7.5 : m.kind === 'healer' ? 4.5 : k.range * .8, go = d > near ? 1 : m.kind === 'spitter' && d < 5 ? -1 : 0, orbit = m.kind === 'spitter' || m.kind === 'gob' && biting >= 3 ? .8 : .18;
          const v = m.speed * pace * (go < 0 ? .8 : 1); m.x += (dx / d * go - dz / d * m.side * orbit) * v * dt; m.z += (dz / d * go + dx / d * m.side * orbit) * v * dt; if (m.air <= 0 && (go || orbit > .5)) m.vy = 3.2 + m.size;
          if (m.wait <= 0 && d < k.range + .5 * (t.size || 1) && m.kind !== 'healer' && (m.kind !== 'gob' || biting < 3)) { m.wind = { gob: .42, spitter: .5, bomber: .75, brute: .95 }[m.kind]; m.windFull = m.wind; if (m.kind === 'gob') biting++; if (m.kind === 'brute' || m.kind === 'bomber') view.warn(m.x, m.z, m.kind === 'brute' ? 2.6 : 2.3, m.wind); }
          if (m.kind === 'healer' && t === rival() && d < 7 && t.hp > 0 && t.hp < t.maxHp) { t.hp = Math.min(t.maxHp, t.hp + t.maxHp * .022 * step); m.beam = .1; }
        }
      }
      for (const o of R.mobs) if (o !== m && o.hp > 0) { const dx = m.x - o.x, dz = m.z - o.z, q = Math.hypot(dx, dz), min = (m.size + o.size) * .85; if (q < min && q > .001) { m.x += dx / q * (min - q) * .3; m.z += dz / q * (min - q) * .3; } }
      const gap = dist(m, p), min = .75 * m.size + .7 * p.size; if (gap < min && gap > .001 && p.air < .9 && p.dashTime <= 0) { m.x += (m.x - p.x) / gap * (min - gap); m.z += (m.z - p.z) / gap * (min - gap); }
      for (const o of runCover()) { const dx = m.x - o.x, dz = m.z - o.z, q = Math.hypot(dx, dz), r = o.r + .7 * m.size; if (q < r && q > .001) { m.x = o.x + dx / q * r; m.z = o.z + dz / q * r; } }
      inside(m);
    }
    const slow = R.slow > 0 ? L('bullet')?.rate || .35 : 1;
    for (let i = R.darts.length - 1; i >= 0; i--) {
      const q = R.darts[i]; q.life -= dt * slow; q.x += q.vx * dt * slow; q.z += q.vz * dt * slow; let gone = q.life <= 0 || Math.hypot(q.x / arenaSize().x, q.z / arenaSize().z) > 1.02;
      if (!gone && p.hp > 0 && p.air < 1.2 && dist(p, q) < .85 * p.size) { const v = Math.hypot(q.vx, q.vz); if (damagePlayer(0, q.damage, q.vx / v, q.vz / v, { source: 'mob', power: 2.5, stun: .06 }) || p.inv <= 0) gone = true; }
      if (!gone) for (const a of R.allies) if (a.kind === 'pal' && dist(a, q) < .6) { a.hp -= q.damage; a.flash = 1; gone = true; break; }
      if (!gone && runCover().some(o => Math.hypot(q.x - o.x, q.z - o.z) < o.r)) gone = true;
      if (gone) R.darts.splice(i, 1);
    }
  }
  function tickSquad(dt) {
    const q = R.squad; if (!q.cap || !rivalIn()) return; R.reinforce -= dt; if (R.reinforce > 0) return; R.reinforce = q.every;
    for (let i = 0; i < q.batch && R.mobs.length < q.cap; i++) spawn(q.kinds[Math.floor(rng() * q.kinds.length)], undefined, undefined, { idle: q.idle });
  }
  function crack() { R.shell = 0; const b = rival(); view.shout(b, 'SHELL BROKEN!', 0xffe0ba); view.boom(b.x, b.z, 2.6, 0xffe0ba); b.stun = Math.max(b.stun, .9); cancelAttack(b); R.sound('boom', b); }
  function tickElites(dt) {
    const b = rival(), p = me(); if (!rivalIn() || p.hp <= 0) return; const cold = b.st?.frozen > 0; R.eliteT += dt * (cold ? 0 : 1);
    const beat = (every, at = 0) => Math.floor((R.eliteT + at) / every) > Math.floor((R.eliteT - dt + at) / every) && !cold;
    const grow = Math.min(2.2, R.squad.damage || 1);
    if (R.elites.includes('volatile') && beat(2.5)) R.bombs.push({ x: b.x, z: b.z, t: 1.5, r: 2.5, damage: 9 * grow });
    if (R.elites.includes('stormy') && beat(3.4, 1)) for (let i = 0; i < 3; i++) strike(p.x + p.vx * .3 * i + (rng() - .5) * 2.4, p.z + p.vz * .3 * i + (rng() - .5) * 2.4, .95 + i * .22, 1.5, 8 * grow, { side: 1, kind: 'bolt', color: 0x9fe0ff });
    if (R.elites.includes('toxic') && beat(.55) && Math.hypot(b.vx, b.vz) > 1) zone({ kind: 'gas', x: b.x, z: b.z, r: 1.3, life: 3.2, dps: 9 * grow, side: 1, color: 0x9fd02c });
    if (R.elites.includes('magnetic')) { if (beat(5.2, 2)) { R.pull = 1.1; view.shout(b, 'PULL!', 0xb58cff); } if (R.pull > 0) { R.pull -= dt; const dx = b.x - p.x, dz = b.z - p.z, d = Math.hypot(dx, dz) || 1; if (p.dashTime <= 0 && d > 2.4) { p.x += dx / d * 5.2 * dt; p.z += dz / d * 5.2 * dt; } } }
    if (R.elites.includes('splitting')) for (const at of [.66, .33]) if (b.hp < b.maxHp * at && !R.split.includes(at)) { R.split.push(at); view.shout(b, 'SPLIT!', 0xb4f06a); for (let i = 0; i < 3; i++) spawn('gob', b.x + Math.sin(i * 2.1) * 1.4, b.z + Math.cos(i * 2.1) * 1.4); }
    for (let i = R.bombs.length - 1; i >= 0; i--) { const q = R.bombs[i]; q.t -= dt; if (q.t <= 0) { R.bombs.splice(i, 1); boomAt(q.x, q.z, q.r, q.damage, b); } }
  }

  // ---------------------------------------------------------------- your moves
  function swing(q) {
    const p = me(), third = q.combo === 3, move = moves.slap[q.combo - 1], spin = L('cyclone'), big = has('kaiju') === 3 ? 1.5 : 0, reach = move.reach + big + (p.size - 1) * .7 + (spin ? .4 : 0);
    const arc = spin ? 9 : 1.1; let landed = false;
    for (const t of foes()) {
      const dx = t.x - p.x, dz = t.z - p.z, d = Math.hypot(dx, dz) || 1, off = Math.abs(angleDiff(q.angle, Math.atan2(dx, dz)));
      if (off > arc || d > reach + .5 * t.size || (t.air || 0) > 1.9) continue;
      if (isRival(t)) { // The base game handles a normal slap. This adds the wider ones.
        if (off <= (third ? 1.04 : .91) && d <= move.reach + (t.size - 1) * .76 || hasCover(p.x, p.z, t.x, t.z)) continue;
        if (damagePlayer(1, move.damage, dx / d, dz / d, { source: 'slap', power: q.heavy ? 12 : move.shove, stun: move.stun, launch: q.heavy ? 4.8 : 0, chain: q.combo })) landed = true;
      } else { if (hit(t, move.damage, { nx: dx / d, nz: dz / d, push: q.heavy ? 13 : 8, lift: q.heavy ? 5 : 2, stun: .3 })) { landed = true; onHit(t, true); } }
    }
    if (landed) { p.comboLanded = true; if (p.combo < 2) p.chain = .79; R.onSlap(); }
    for (let k = rolls(); k > 0; k--) {
      const th = L('thunder'); if (th) later(k > 1 ? .14 : 0, () => chain(me(), th));
      const ph = L('phantom'); if (ph) for (let i = 0; i < ph.hands; i++) { const a = R.spin * 1.4 + i / ph.hands * TAU, h = { x: p.x + Math.sin(a) * 1.5, z: p.z + Math.cos(a) * 1.5 }, list = foes().sort((m, n) => dist(m, p) - dist(n, p)), t = list[i % Math.max(1, Math.min(list.length, ph.hands))]; if (t) shoot(h.x, h.z, Math.atan2(t.x - h.x, t.z - h.z), { speed: 24, turn: 16, life: .8, damage: ph.damage * (third ? 1.6 : 1), type: 'fist', color: 0xdfacff, size: .34, push: 4, last: null }); }
      if (spin) for (let i = 0; i < spin.blades; i++) shoot(p.x, p.z, q.angle + i / spin.blades * TAU, { speed: 17, turn: 2.2, life: .85, damage: spin.damage, pierce: true, color: 0xb8ffec, size: .3, kind: 'blade', push: 3 });
      const qk = L('quake'); if (qk && third) for (const off of qk.rows ? [-.5, 0, .5] : [0]) spikes(p.x, p.z, q.angle + off + (k - 1) * .25, qk.spikes, qk.damage);
      if (third && R.moons) { const m = L('moons'); for (let i = 0; i < R.moons; i++) { const a = R.spin * 2.6 + i / R.moons * TAU; shoot(p.x + Math.sin(a) * 2.2, p.z + Math.cos(a) * 2.2, a + 1.2, { speed: 21, turn: 8, life: 1.3, damage: (m?.damage || 6) * 1.8, color: 0x6cc4f5, size: .3, type: 'glob', pin: L('pinball')?.bounces || 0, gain: L('pinball')?.gain || 0 }); } R.moons = 0; }
    }
  }
  function spat(q) {
    const p = me(), pin = L('pinball'), g = L('gatling'), h = L('hole'), m = L('moons'); R.spits++;
    const mine = state.bullets.filter(b => b.owner === 0 && !b.run); for (const b of mine) { b.run = { pin: pin?.bounces || 0, gain: pin?.gain || 0, hit: new Set(), hole: !!h && R.spits % h.every === 0 }; if (b.run.hole) b.scale = Math.max(b.scale || 1, 1.5); }
    if (g) for (let k = rolls(); k > 0; k--) for (let i = 0; i < g.extra; i++) { const side = i % 2 ? -1 : 1, step = Math.ceil((i + 1) / 2); shoot(q.x, q.z, q.angle + side * step * .13 + (k - 1) * .06, { speed: 26 - step, turn: 2.2, life: 1.2, damage: g.damage, type: 'glob', color: palette[p.color]?.light || 0xffffff, size: .25, pin: pin?.bounces || 0, gain: pin?.gain || 0 }); }
    if (m) R.moons = Math.min(m.max, R.moons + 1);
  }
  // The first glob of each spit is a normal bullet. Follow it so it can hit small enemies, bounce and burst.
  function tickGlobs() {
    const b = arenaSize(), live = new Set(state.bullets);
    for (const q of R.track) if (!live.has(q)) { R.track.delete(q); if (q.run.used || q.owner !== 0) continue; const r = rival(), near = open(r) && dist(q, r) < 2.4; impact(q.x, q.z, { hole: q.run.hole, target: near ? r : null }); if (near && q.run.pin > 0) { const s = shoot(q.x, q.z, rng() * TAU, { speed: 26, turn: 4, life: 1.2, damage: q.damage, type: 'glob', color: palette[me().color]?.light || 0xffffff, size: .27, pin: q.run.pin, gain: q.run.gain, last: r, lastT: .35 }); if (s) bounce(s); } }
    for (let i = state.bullets.length - 1; i >= 0; i--) {
      const q = state.bullets[i]; if (q.owner !== 0) { if (R.slow > 0 && q.owner === 1) { const back = (1 - (L('bullet')?.rate || .35)) * STEP; q.x -= q.vx * back; q.z -= q.vz * back; q.life += back; } continue; }
      q.run ||= { pin: 0, gain: 0, hit: new Set(), hole: false }; R.track.add(q);
      for (const m of R.mobs) {
        if (m.hp <= 0 || q.run.hit.has(m) || Math.hypot(m.x - q.x, m.z - q.z) > .8 * m.size + .45 * (q.scale || 1) || Math.abs(m.air + .6 * m.size - (q.y ?? .83)) > 1.5) continue;
        q.run.hit.add(m); const v = Math.hypot(q.vx, q.vz) || 1; hit(m, q.damage || 11, { nx: q.vx / v, nz: q.vz / v, push: 7, stun: .2 }); onHit(m); R.onSpit(); R.sound('splat', m);
        if (q.charged) { impact(q.x, q.z, { target: m }); continue; }
        if (q.run.pin > 0) { impact(q.x, q.z, { target: m }); q.run.pin--; q.damage *= 1 + q.run.gain; const t = nearest(q.x, q.z, 18, m), a = t ? Math.atan2(t.x - q.x, t.z - q.z) : rng() * TAU; q.vx = Math.sin(a) * v; q.vz = Math.cos(a) * v; q.life = 1.3; q.run.hit = new Set([m]); break; }
        q.run.used = true; R.track.delete(q); impact(q.x, q.z, { hole: q.run.hole, target: m }); state.bullets.splice(i, 1); event('splat', q.x, q.z, { color: q.color }); break;
      }
      const edge = Math.hypot(q.x / b.x, q.z / b.z); if (edge > .95 && q.run.pin > 0 && q.vx * q.x + q.vz * q.z > 0) { q.run.pin--; q.damage *= 1 + q.run.gain; const t = nearest(q.x, q.z, 60), v = Math.hypot(q.vx, q.vz), a = t ? Math.atan2(t.x - q.x, t.z - q.z) : Math.atan2(-q.x, -q.z); q.vx = Math.sin(a) * v; q.vz = Math.cos(a) * v; q.life = 1.3; q.run.hit.clear(); view.ring(q.x, q.z, 1, 0xe5b0ff); R.sound('ping', q); }
    }
  }
  function nova(x, z, radius, damage, first) {
    for (const t of foes()) { const dx = t.x - x, dz = t.z - z, d = Math.hypot(dx, dz) || 1; if (d > radius + .5 * t.size || first && isRival(t)) continue; hit(t, damage, { nx: dx / d, nz: dz / d, push: 13, lift: 5.5, stun: .4 }); onHit(t); }
  }
  function tickMoves(dt) {
    const p = me(); R.spin += dt; R.slow = Math.max(0, R.slow - dt);
    if (R.driveT > 0) R.driveT -= dt; else R.drive = Math.max(0, R.drive - dt * .6);
    if (has('timelord') && R.slow > 0) { R.drive = L('overdrive')?.cap || 0; R.driveT = .5; p.en = Math.min(100, p.en + dt * 24); }
    const re = L('reactor'); if (re && p.en < 100) p.en = Math.min(100, p.en + re.charge * dt);
    // Dodge powers follow the dash while it lasts.
    const d = R.dash;
    if (d) {
      const on = p.dashTime > 0 && p.hp > 0, lava = L('lava'), cut = L('slice');
      if (lava && Math.hypot(p.x - d.lx, p.z - d.lz) > .95) { d.lx = p.x; d.lz = p.z; zone({ kind: 'lava', x: p.x, z: p.z, r: 1.05, life: lava.life, dps: lava.dps, el: 'Fire', color: 0xff5a1e }); }
      if (cut) for (const t of foes()) {
        if (d.hit.has(t) || dist(t, p) > .95 * p.size + .85 * t.size || (t.air || 0) > 1.6) continue; d.hit.add(t); const n = cut.damage * rolls();
        hit(t, n, { push: 3, stun: .25, nx: d.nx, nz: d.nz }); onHit(t); view.slash(t, d.nx, d.nz); R.sound('slice', t); p.dash = 0; d.free = true;
        if (has('slice') === 3) later(.28, () => { if (t.hp > 0) { hit(t, n * .7, { push: 1 }); view.slash(t, d.nz, -d.nx); } });
        if (has('meteorbody')) burst(t.x, t.z, 3, L('comet')?.damage || 14, { el: 'Fire', color: 0xffae5c, push: 8 });
        if (isRival(t)) { const far = .98 * (p.size + t.size); p.x = t.x + d.nx * far; p.z = t.z + d.nz * far; contain(p); } // Pass straight through.
      }
      if (!on) { R.dash = null; const c = L('comet'); if (c && p.hp > 0) { burst(p.x, p.z, c.radius, c.damage, { color: 0xffae5c, push: 10, lift: 3.5, el: has('comet') > 1 ? 'Fire' : null }); R.sound('boom', p); if (rolls() > 1) later(.2, () => burst(p.x, p.z, c.radius, c.damage, { color: 0xffae5c, push: 8 })); } if (d.free) p.dash = 0; if (has('meteorbody')) p.dash = Math.min(p.dash, .12); }
    }
    const m = L('moons'); if (m && R.moons < m.max) { R.moonT += dt; if (R.moonT > 3.5) { R.moonT = 0; R.moons++; } }
    if (m && R.moons) { const rad = 1.5 + p.size * .85; for (let i = 0; i < R.moons; i++) { const a = R.spin * 2.6 + i / R.moons * TAU, x = p.x + Math.sin(a) * rad, z = p.z + Math.cos(a) * rad; for (const t of foes()) { const s = st(t); if ((s.moon || 0) > R.t || Math.hypot(t.x - x, t.z - z) > .85 * t.size + .35 || (t.air || 0) > 1.6) continue; s.moon = R.t + .3; hit(t, m.damage, { nx: (t.x - p.x) / 2, nz: (t.z - p.z) / 2, push: 2 }); onHit(t); R.sound('ping', t); } } }
    if (has('tesla') && R.moons) { R.tesla -= dt; if (R.tesla <= 0) { R.tesla = .45; for (let i = 0; i < Math.min(4, R.moons); i++) { const a = R.spin * 2.6 + i / R.moons * TAU, at = { x: p.x + Math.sin(a) * 2.3, z: p.z + Math.cos(a) * 2.3 }, t = nearest(at.x, at.z, 5.5); if (t) { view.bolt(at, t, 0xa9d2ff); hit(t, 10, { el: 'Storm' }); } } } }
    const cloud = L('storm');
    if (cloud) { R.cloudT -= dt; if (R.cloudT <= 0) { const t = nearest(p.x, p.z, 12); if (t) { R.cloudT = cloud.every; for (let k = rolls(); k > 0; k--) { view.bolt({ x: p.x, z: p.z, y: 4.2 + p.size }, t, 0xb9ccff, true); hit(t, cloud.damage, { el: 'Storm', stun: .08 }); } if (has('zero')) freeze(t, .9); R.sound('bolt', t); } } }
  }
  function land(slam) {
    const k = L('kaiju'), p = me(); if (!k || p.hp <= 0) return; if (R.landT > R.t) return; R.landT = R.t + .25;
    for (let i = rolls(); i > 0; i--) later((i - 1) * .18, () => { burst(p.x, p.z, 3.2 + p.size, k.damage * (slam ? 1.5 : 1), { color: 0xffc98a, lift: 6, push: 7 }); if (has('king')) for (let a = 0; a < 6; a++) spikes(p.x, p.z, a / 6 * TAU, 4, 14); });
    kickCamera(.24, .012); R.sound('boom', p);
  }

  // ---------------------------------------------------------------- hooks
  const idleSquad = { start: 0, cap: 0, every: 99, batch: 0, hp: 1, damage: 1, kinds: ['gob'] };
  function begin({ squad = idleSquad, elites = [], onDeal = none, onKill = none, onSlap = none, onSpit = none, sound = none } = {}) {
    R = { t: 0, mobs: [], allies: [], shots: [], zones: [], strikes: [], darts: [], bombs: [], later: [], track: new Set(), moons: L('moons')?.max || 0, moonT: 0, spits: 0, spin: 0, drive: 0, driveT: 0, slow: 0, dash: null, decoy: null, shield: 0, shell: 0, shellFull: 0, hive: 0, kills: 0, reacted: 0, palT: .1, born: false, cloudT: 1, tesla: 0, landT: 0, eliteT: 0, pull: 0, split: [], reinforce: squad.every, over: false, rose: false, squad, elites, onDeal, onKill, onSlap, onSpit, sound };
    const p = me(), b = rival(), k = L('kaiju'), g = L('glass');
    if (k) p.size += k.size; p.maxHp = Math.round((p.maxHp + (k?.hp || 0)) * (1 + (g?.hp || 0))); p.hp = p.maxHp;
    if (elites.includes('armored')) R.shell = R.shellFull = b.maxHp * .35;
    view.reset(); return R;
  }
  function start() { for (let i = 0; i < R.squad.start; i++) spawn(R.squad.kinds[i % R.squad.kinds.length], undefined, undefined, { idle: R.squad.idle }); }
  function tick(dt) {
    if (!R || R.over) return; const p = me(), b = rival(); R.t += dt;
    for (let i = R.later.length - 1; i >= 0; i--) { const q = R.later[i]; q.t -= dt; if (q.t <= 0) { R.later.splice(i, 1); q.run(); } }
    tickMoves(dt); tickGlobs(); tickShots(dt); tickZones(dt); tickStrikes(dt); tickAllies(dt); tickDecoy(dt); tickMobs(dt); tickElites(dt); tickSquad(dt);
    for (const t of foes()) tickStatus(t, dt);
    const ph = L('phoenix');
    if (p.hp <= 0 && ph && !R.rose) { R.rose = true; p.hp = p.maxHp * ph.hp; p.inv = 1.6; p.stun = 0; p.burnTicks = 0; p.lastDamage = ''; callout('Phoenix!', 'Back from the ashes', 1.6); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; zone({ kind: 'lava', x: p.x + Math.sin(a) * 3, z: p.z + Math.cos(a) * 3, r: 1.1, life: 4, dps: 14, el: 'Fire', color: 0xffa02c }); } burst(p.x, p.z, 5.5, ph.damage, { el: 'Fire', color: 0xffb03c, push: 14, lift: 6 }); R.sound('boom', p); kickCamera(.4, .02); }
    if (b.hp <= 0) finish();
  }
  function finish() { R.over = true; R.darts.length = R.bombs.length = R.later.length = 0; for (const m of R.mobs) { m.hp = 0; m.dead = true; view.pop(m); } R.mobs.length = 0; }
  function onEvent(q) {
    if (!R) return; const p = me();
    if (q.type === 'ko') { if (q.i === 1) finish(); else { R.over = true; R.darts.length = 0; } return; }
    if (R.over) return;
    if (q.type === 'hit' && q.i === 1) {
      const b = rival(); if (R.shell > 0) { const eaten = Math.min(R.shell, q.damage); R.shell -= eaten; b.hp = Math.min(b.maxHp, b.hp + eaten); b.kx *= .2; b.kz *= .2; b.stun = Math.min(b.stun, .05); if (R.shell <= 0) crack(); }
      dealt(q.damage, b, false); if (b.st?.frozen > 0) { const n = shatter(b); b.hp = Math.max(0, b.hp - n); count(b, n, 0xc8f6ff); dealt(n, b, true); } if (q.source !== 'hazard') onHit(b, q.source === 'slap');
    } else if (q.type === 'hit' && q.i === 0) {
      if (R.shield > 0) { const eaten = Math.min(R.shield, q.damage); R.shield -= eaten; p.hp = Math.min(p.maxHp, p.hp + eaten); }
      if (has('kaiju')) { p.kx *= .15; p.kz *= .15; p.vy = Math.min(p.vy, 1); p.stun *= .5; }
      const u = L('urchin'); if (u) ring(p.x, p.z, u.spikes * rolls(), { damage: u.damage, color: 0xffe3b0, turn: has('urchin') === 3 ? 7 : .4, speed: 18, kind: 'quill', size: .18 });
      if (R.elites.includes('vampiric') && q.source !== 'mob' && rival().hp > 0) { const b = rival(); b.hp = Math.min(b.maxHp, b.hp + q.damage * 1.2); view.ring(b.x, b.z, 2, 0xff5b78); }
    }
    if (q.i !== 0) return;
    if (q.type === 'slap') swing(q);
    else if (q.type === 'spit') spat(q);
    else if (q.type === 'dash') {
      const nx = Math.sin(q.angle), nz = Math.cos(q.angle); R.dash = { hit: new Set(), lx: p.x, lz: p.z, nx, nz }; if (has('lava')) zone({ kind: 'lava', x: p.x, z: p.z, r: 1.05, life: L('lava').life, dps: L('lava').dps, el: 'Fire', color: 0xff5a1e });
      if (has('comet') === 3) burst(p.x, p.z, 3.4, 18, { color: 0xffae5c, push: 8, el: 'Fire' }); const d = L('decoy'); if (d) R.decoy = { x: p.x, z: p.z, t: d.fuse, full: d.fuse, damage: d.damage, yaw: p.r, size: p.size, hp: 1, vx: 0, vz: 0 };
    } else if (q.type === 'nova') {
      nova(p.x, p.z, q.radius, 26, true); const re = L('reactor'), m = L('meteors');
      if (re) for (let i = 1; i <= re.pulses * rolls(); i++) later(i * .42, () => { const r = 6.6 + i * .8; view.boom(me().x, me().z, r, 0xffd383); nova(me().x, me().z, r, 26); R.sound('nova', me()); });
      if (m) for (let i = 0, n = m.count * rolls(); i < n; i++) { const b = arenaSize(), a = rng() * TAU, r = Math.sqrt(rng()) * .75; strike(Math.sin(a) * r * b.x, Math.cos(a) * r * b.z, .75 + i * .15, 2.3, m.damage, { seek: true }); }
    } else if (q.type === 'perfect') {
      const b = L('bullet'), u = has('urchin') > 1 && L('urchin'); if (b) { R.slow = b.time; callout('Bullet time', 'Everyone else is slow', 1); R.sound('slow', p); } if (u) ring(p.x, p.z, u.spikes, { damage: u.damage, color: 0xffe3b0, turn: 2, speed: 18, kind: 'quill', size: .18 });
    } else if (q.type === 'jump') {
      const t = L('turret'); if (t) { const list = R.allies.filter(a => a.kind === 'turret'); if (list.length >= t.max) { view.puff(list[0]); R.allies.splice(R.allies.indexOf(list[0]), 1); } R.allies.push({ kind: 'turret', x: p.x, z: p.z, y: 0, vy: 3, size: .62, yaw: p.r, life: t.life, damage: t.damage, every: has('turret') === 3 ? .42 : .62, shot: .3, smart: has('turret') > 1, hp: 1, age: 0, flash: 0 }); }
    } else if (q.type === 'airSlam') { for (const m of foes()) if (!isRival(m) && dist(m, q) < (q.radius || 3) + .5) hit(m, 12 + Math.round((q.charge || 0) * 16), { nx: m.x - q.x, nz: m.z - q.z, push: 6, lift: 5, stun: .4 }); land(true); }
    else if (q.type === 'land') land(false);
  }
  // Speeds: 0 is you, 1 is the rival. kind is 'move' or 'attack'.
  function pace(i, kind) {
    if (!R || R.over) return 1; if (i === 0) return kind === 'attack' ? 1 + R.drive : 1;
    const s = rival().st; return (s?.frozen > 0 ? .02 : R.slow > 0 ? L('bullet')?.rate || .35 : 1) * (s?.chillT > 0 ? .75 : 1) * (R.elites.includes('frenzied') ? 1.22 : 1);
  }
  const bait = () => R?.decoy && !R.over ? Object.assign(Object.create(me()), { x: R.decoy.x, z: R.decoy.z, attack: '', airMove: 0, air: 0 }) : null;
  return { POW, view, begin, start, tick, onEvent, pace, might: () => R && !R.over ? might() : 1, bait, spawn, hit, burst, chain, apply, freeze, hatch, impact, hole, strike, zone, foes, get world() { return R; }, end() { R = null; view.reset(); } };
})();
