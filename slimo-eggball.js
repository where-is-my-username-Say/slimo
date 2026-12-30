'use strict';
// Egg Ball: two goals, one giant egg, and slaps. The match itself: how the egg flies, rolls and bounces, what a slap does to it, how the others play who
// are not people, and who won. The world of the host runs it (extend), so everybody sees the same egg. The field: W.pitch in slimo-world.js.
// Pictures: slimo-eggball-ui.js. Bodies: sculpt/make-eggball.mjs. Loads after slimo-finds.js, before slimo-realm.js.
globalThis.SlimoEggball = (() => {
  const W = globalThis.SlimoWorld, P = W.pitch, S = Math.sin, C = Math.cos, hyp = Math.hypot, cl = (v, a, b) => v < a ? a : v > b ? b : v, turn = (a, b) => Math.atan2(S(b - a), C(b - a)), f2 = n => Math.round(n * 100) / 100;
  // R: radius of the egg. All places are measured from the middle of the field, x to the east, z to the south. Team 0 (blue) plays to plus z.
  const R = 1.15, GOAL = { w: P.goal, h: 3.1, deep: 2.0 }, BODY = .85, RULES = { time: 150, to: 5, count: 3, wait: 15, cheer: 3.2, over: 7 }, SIZES = [1, 2, 3], EGGS = { won: 3, drew: 2, lost: 1 };
  const clean = raw => raw && typeof raw === 'object' ? Object.fromEntries(['won', 'played', 'goals'].map(k => [k, Number.isFinite(raw[k]) ? Math.floor(cl(raw[k], 0, 1e6)) : 0])) : null;
  const START = [[0, -7], [-5, -12], [5, -12]], NAMES = ['Dotty', 'Bolt', 'Nugget', 'Pudding', 'Waffle', 'Beans'], LEVELS = { easy: { v: 5.2, err: .42, wait: .85, see: .55 }, normal: { v: 6.3, err: .22, wait: .6, see: .3 }, hard: { v: 7.2, err: .10, wait: .42, see: .12 } };
  const home = (team, i) => { const [x, z] = START[i % 3]; return team ? { x: -x, z: -z } : { x, z }; };

  class Match {
    // size: how many on each side. level: how good the others are.
    constructor(size = 1, level = 'normal', rnd = Math.random) { Object.assign(this, { size: cl(size, 1, 3), level: LEVELS[level] ? level : 'normal', rnd, phase: 'wait', t: RULES.wait, left: RULES.time, score: [0, 0], egg: null, who: [], ev: [], last: 0, golden: false }); this.put(); }
    put() { this.egg = { x: 0, y: R + 2.6, z: 0, vx: 0, vy: 0, vz: 0, still: 0, by: 0, team: -1 }; }
    say(k, o = {}) { this.ev.push({ k, ...o }); }
    get teams() { return [0, 1].map(t => this.who.filter(q => q.team === t)); }
    // Somebody comes in. A person takes the place of a bot when there is no other.
    join(id, name = '') { if (this.phase === 'over' || this.who.some(q => q.id === id)) return false; const [a, b] = this.teams, people = l => l.filter(q => !q.bot).length, team = people(a) <= people(b) ? 0 : 1; if (people(this.teams[team]) >= this.size) return false; const bot = this.teams[team].find(q => q.bot); if (bot && this.teams[team].length >= this.size) this.who.splice(this.who.indexOf(bot), 1); const i = this.teams[team].length, at = home(team, i); this.who.push({ id, name, team, i, bot: false, x: at.x, z: at.z, yaw: team ? Math.PI : 0, hit: 0, goals: 0 }); return true; }
    leave(id) { const i = this.who.findIndex(q => q.id === id); if (i < 0) return; const [q] = this.who.splice(i, 1); if (this.phase !== 'over') this.addBot(q.team, q.x, q.z); }
    addBot(team, x, z) { const i = this.teams[team].length, at = home(team, i), n = this.bots = (this.bots || 0) + 1; this.who.push({ id: -n, name: NAMES[(n - 1) % 6], team, i, bot: true, look: (n - 1) % 6, x: x ?? at.x, z: z ?? at.z, yaw: team ? Math.PI : 0, vx: 0, vz: 0, hit: 0, wait: 0, goals: 0, err: 0, think: 0 }); }
    fill() { for (const t of [0, 1]) while (this.teams[t].length < this.size) this.addBot(t); }
    kickoff() { this.put(); this.phase = 'count'; this.t = RULES.count; for (const t of [0, 1]) this.teams[t].forEach((q, i) => { const at = home(t, i); q.x = at.x; q.z = at.z; q.yaw = t ? Math.PI : 0; q.back = true; q.vx = q.vz = 0; }); this.say('count'); }
    // A slap: the egg flies where the hand goes. It is stronger when you run into it, when you dash, and when the egg comes towards you.
    slap(q, aim, o = {}) {
      const e = this.egg, dx = e.x - q.x, dz = e.z - q.z, d = hyp(dx, dz); if (this.phase !== 'play' || d > R + 2.35 || e.y > R + 2.6 || Math.abs(turn(aim, Math.atan2(dx, dz))) > 1.25 && d > R + .9) return 0;
      const s = S(aim), c = C(aim), run = cl(((o.vx || 0) * s + (o.vz || 0) * c) / 8, 0, 1), meets = cl(-(e.vx * s + e.vz * c) / 14, 0, 1), air = e.y > R + .5 ? 1 : 0, power = 9.5 + run * 4 + meets * 5 + (o.dash ? 5 : 0) + air * 1.5; e.vx = e.vx * .15 + s * power; e.vz = e.vz * .15 + c * power; e.vy = Math.max(e.vy, 0) * .3 + 2.6 + power * .13 + (o.up ? 3.4 : 0); e.by = q.id; e.team = q.team; e.still = 0; q.hit = .32; this.say('hit', { x: e.x, z: e.z, id: q.id, p: f2(power / 25), v: meets > .35 ? 1 : 0 }); return power;
    }
    physics(dt) {
      const e = this.egg; for (let n = 0; n < 2; n++) { const h = dt / 2; e.vy -= 19 * h; e.x += e.vx * h; e.y += e.vy * h; e.z += e.vz * h; const ground = e.y < R; if (ground) { e.y = R; if (e.vy < -2.4) { e.vy *= -.52; const k = .94; e.vx *= k; e.vz *= k; if (e.vy > 1.6) this.say('bounce', { x: e.x, z: e.z }); } else e.vy = 0; } const drag = Math.exp(-h * (e.y > R + .02 ? .12 : .62)); e.vx *= drag; e.vz *= drag;
        // The long sides, then the ends: a goal is open up to its bar.
        if (Math.abs(e.x) > P.w - R && Math.abs(e.z) < P.l) { const s = Math.sign(e.x); e.x = s * (P.w - R); if (e.vx * s > 0) { if (e.vx * s > 2) this.say('wall', { x: e.x, z: e.z }); e.vx *= -.72; } }
        if (Math.abs(e.z) > P.l - R) { const s = Math.sign(e.z), open = Math.abs(e.x) < GOAL.w - R * .55 && e.y < GOAL.h; if (open || Math.abs(e.z) > P.l + .2) { if (Math.abs(e.z) > P.l + R * .35 && !this.done) { this.done = true; this.goal(s > 0 ? 0 : 1); } if (Math.abs(e.x) > GOAL.w - R) { e.x = Math.sign(e.x) * (GOAL.w - R); e.vx *= -.4; } if (Math.abs(e.z) > P.l + GOAL.deep - R * .3) { e.z = s * (P.l + GOAL.deep - R * .3); if (e.vz * s > 0) e.vz *= -.25; } }
          else { const post = Math.abs(Math.abs(e.x) - GOAL.w) < R && e.y < GOAL.h + 1; e.z = s * (P.l - R); if (e.vz * s > 0) { this.say(post ? 'post' : 'wall', { x: e.x, z: e.z }); e.vz *= -.72; if (post) e.vx += Math.sign(Math.abs(e.x) - GOAL.w) * Math.sign(e.x) * 2.5; } } }
      }
      // Bodies: the egg rolls off you, and you can push it slowly.
      for (const q of this.who) { const dx = e.x - q.x, dz = e.z - q.z, d = hyp(dx, dz) || .01, gap = R + BODY - d; if (gap <= 0 || e.y > R + 1.7 || q.up > 1.2) continue; const nx = dx / d, nz = dz / d, into = (e.vx - (q.vx || 0)) * nx + (e.vz - (q.vz || 0)) * nz; e.x += nx * gap; e.z += nz * gap; if (into < 0) { e.vx -= into * nx * 1.35; e.vz -= into * nz * 1.35; e.still = 0; } }
      e.x = cl(e.x, -P.w + R, P.w - R); if (!Number.isFinite(e.x + e.y + e.z + e.vx + e.vy + e.vz)) this.put();
      // Stuck somewhere: it is thrown in again from the middle.
      e.still = hyp(e.vx, e.vz) < .5 ? e.still + dt : 0; if (e.still > 9) { this.put(); this.say('again'); }
    }
    goal(team) { const e = this.egg, by = this.who.find(q => q.id === e.by); this.score[team]++; if (by && by.team === team) by.goals++; this.say('goal', { team, id: e.by, own: by && by.team !== team ? 1 : 0, x: e.x, z: e.z }); this.phase = 'cheer'; this.t = RULES.cheer; }
    // The others. The one of a team who is nearest goes for the egg, from behind it; the rest stays between the egg and the own goal.
    brain(dt) {
      const e = this.egg, L = LEVELS[this.level], crowd = this.size - 1; for (const t of [0, 1]) {
        const way = t ? -1 : 1, all = this.teams[t], first = [...all].sort((a, b) => hyp(a.x - e.x, a.z - e.z) + (a.z - e.z) * way * .6 - hyp(b.x - e.x, b.z - e.z) - (b.z - e.z) * way * .6)[0]; for (const q of all) {
          if (!q.bot) continue; q.hit = Math.max(0, q.hit - dt); q.wait = Math.max(0, q.wait - dt); q.think -= dt; if (q.think < 0) { q.think = L.see; q.err = (this.rnd() - .5) * 2 * L.err; q.aimX = (this.rnd() - .5) * GOAL.w * 1.1; q.seen = { x: e.x + e.vx * .28, z: e.z + e.vz * .28 }; } if (this.phase !== 'play') { q.vx = q.vz = 0; q.yaw += turn(q.yaw, Math.atan2(e.x - q.x, e.z - q.z)) * Math.min(1, dt * 6); continue; }
          const b = q.seen || e, gx = q.aimX || 0, gz = way * (P.l + 1), aim = Math.atan2(gx - e.x, gz - e.z); let tx, tz, keeper = false; if (q === first || all.length === 1) { const s = S(aim), c = C(aim); tx = b.x - s * 1.75; tz = b.z - c * 1.75; const wrong = (q.z - e.z) * way > -.6 && hyp(q.x - e.x, q.z - e.z) < 5; if (wrong) { const side = q.x > e.x ? 1 : -1; tx = e.x + side * 2.9; tz = e.z - way * 2.4; } } else { /* one looks after the goal and is not too quick there, the other waits in front of theirs for a pass */ const rest = all.filter(o => o !== first), back = rest.length > 1 ? [...rest].sort((a, c) => (a.z - c.z) * way)[0] === q : e.z * way < 0; if (back) { tx = b.x * .30 + q.err * 4; tz = -way * (P.l - 3.4); keeper = true; } else { tx = -cl(b.x, -4, 4) * .8 + (q.aimX || 0); tz = way * (P.l - 6.5); } }
          tx = cl(tx, -P.w + 1, P.w - 1); tz = cl(tz, -P.l + 1, P.l - 1); const dx = tx - q.x, dz = tz - q.z, d = hyp(dx, dz), v = d > .25 ? L.v * (keeper ? .62 : 1) * Math.min(1, d / 1.1) : 0; let vx = v * dx / (d || 1), vz = v * dz / (d || 1); for (const o of this.who) if (o !== q) { const ax = q.x - o.x, az = q.z - o.z, r = hyp(ax, az) || .01; if (r < 2) { vx += ax / r * (2 - r) * 3; vz += az / r * (2 - r) * 3; } } const k = Math.min(1, dt * 8); q.vx += (vx - q.vx) * k; q.vz += (vz - q.vz) * k; q.x = cl(q.x + q.vx * dt, -P.w + .7, P.w - .7); q.z = cl(q.z + q.vz * dt, -P.l + .7, P.l - .7); const to = Math.atan2(e.x - q.x, e.z - q.z), near = hyp(e.x - q.x, e.z - q.z); q.yaw += turn(q.yaw, near < 4 ? to : Math.atan2(q.vx, q.vz)) * Math.min(1, dt * 9);
          if (!q.wait && near < R + 1.7 && e.y < R + 2) { const danger = (e.z + way * P.l) * way < 9; if (Math.abs(turn(to, aim)) < (danger ? 1.2 : .75)) { this.slap(q, aim * 0 + to + cl(turn(to, aim), -.6, .6) + q.err * (keeper ? 2.6 : 1), { vx: q.vx, vz: q.vz, up: all.length > 1 && !keeper && this.rnd() < .35 }); q.wait = L.wait + this.rnd() * .3 + (keeper ? .5 : 0) + crowd * .25; q.yaw = to; } }
        }
      }
    }
    // people: id -> { x, z, vx, vz, up } from the world, measured from the middle of the field.
    step(dt, people = new Map()) {
      for (const q of this.who) if (!q.bot) { const p = people.get(q.id); if (p && !q.back) Object.assign(q, p); q.hit = Math.max(0, q.hit - dt); }
      this.t -= dt; if (this.phase === 'wait') { const n = this.who.filter(q => !q.bot).length; if (this.t <= 0 || n >= this.size * 2) { this.fill(); this.score = [0, 0]; this.left = RULES.time; this.kickoff(); } return; }
      if (this.phase === 'over') return; this.brain(dt); if (this.phase === 'count') { if (this.t <= 0) { this.phase = 'play'; this.done = false; this.say('go'); } return; }
      this.physics(dt); if (this.phase === 'cheer') { if (this.t > 0) return; if (Math.max(...this.score) >= RULES.to || this.golden) return this.end(); this.kickoff(); return; }
      this.left -= dt; if (this.left <= 0) { this.left = 0; if (this.score[0] === this.score[1] && !this.golden) { this.golden = true; this.left = 45; this.say('golden'); } else this.end(); }
    }
    end() { this.phase = 'over'; this.t = RULES.over; const w = this.score[0] === this.score[1] ? -1 : this.score[0] > this.score[1] ? 0 : 1; this.say('over', { team: w }); }
    result(id) { const q = this.who.find(q => q.id === id); return !q ? '' : this.score[0] === this.score[1] ? 'drew' : (this.score[0] > this.score[1] ? 0 : 1) === q.team ? 'won' : 'lost'; }
  }

  // ------------------------------------------------------------ in the world of the host
  const PHASES = ['wait', 'count', 'play', 'cheer', 'over'], here = p => ({ x: p.x - P.x, z: p.z - P.z, vx: p.vx || 0, vz: p.vz || 0, up: p.air || 0 });
  function extend(Realm) {
    return class extends Realm {
      constructor(players, random) { super(players, random); this.ball = null; this.ballQuiet = 0; }
      ballIn(p) { return !!this.ball && this.ball.who.some(q => q.id === p.id); }
      ballStart(p, size, level) { if (this.ball || !this.alive(p) || !P.near(p.x, p.z, 9)) return false; this.ball = new Match(size, level, this.random); this.ball.join(p.id, p.name); for (const q of this.players.values()) if (q.joined) this.tell(q, { t: 'ball', s: 'wait', i: p.id, name: p.name, size: this.ball.size }); return true; }
      ballTick(dt) {
        if (this.time > this.ballQuiet) { this.ballQuiet = this.time + .5; for (const m of this.monsters) if (P.near(m.x, m.z, 7) && m.hp > 0) { if (m.summoned || m.swarm) { m.hp = 0; continue; } const x = m.x - P.x, z = m.z - P.z, far = W.nearestWalkable(P.x + (Math.abs(x) > Math.abs(z) * .6 ? Math.sign(x || 1) * 21 : x), P.z + (Math.abs(x) > Math.abs(z) * .6 ? z : Math.sign(z || 1) * 29), 1); m.x = far.x; m.z = far.z; m.state = 'return'; m.target = 0; } }
        const b = this.ball; if (!b) return; const map = new Map(); for (const q of [...b.who]) if (!q.bot) { const p = this.players.get(q.id); if (!p?.joined || !this.alive(p) || !P.near(p.x, p.z, 7)) { b.leave(q.id); if (p?.joined) this.tell(p, { t: 'ball', s: 'left' }); continue; } map.set(q.id, here(p)); }
        if (b.who.every(q => q.bot)) { this.ball = null; return; } b.step(dt, map);
        for (const q of b.who) if (!q.bot) { const p = this.players.get(q.id); if (!p) continue; if (q.back) { q.back = false; Object.assign(p, { x: P.x + q.x, z: P.z + q.z, vx: 0, vz: 0, kx: 0, kz: 0, r: q.yaw, aim: q.yaw, attack: '' }); this.tell(p, { t: 'ball', s: 'back', x: f2(p.x), z: f2(p.z), yaw: q.yaw }); } p.inv = Math.max(p.inv || 0, .3); if (b.phase === 'count') { p.x = P.x + q.x; p.z = P.z + q.z; p.vx = p.vz = 0; } else if (b.phase !== 'wait') { p.x = cl(p.x, P.x - P.w + .8, P.x + P.w - .8); p.z = cl(p.z, P.z - P.l + .8, P.z + P.l - .8); } }
        for (const e of b.ev.splice(0)) this.say('ball' + e.k, P.x + (e.x || 0), P.z + (e.z || 0), { ...e, k: undefined, x: undefined, z: undefined });
        if (b.phase === 'over' && !b.paid) { b.paid = true; for (const q of b.who) if (!q.bot) { const p = this.players.get(q.id), r = b.result(q.id); if (p) this.tell(p, { t: 'ball', s: 'over', r, eggs: EGGS[r], a: b.score[0], b: b.score[1], team: q.team, goals: q.goals }); } } if (b.phase === 'over' && b.t <= 0) this.ball = null;
      }
      tick(dt, now) { super.tick(dt, now); this.ballTick(dt); }
      resolve(p) { const due = p.attack && p.attack !== 'spit' && !p.struck && p.duration - p.attackTime + 1e-6 >= p.contactTime, dash = p.attack === 'dash' || p.dashTime > 0; super.resolve(p); if (!due || !this.ball) return; const q = this.ball.who.find(q => q.id === p.id); if (q) this.ball.slap({ ...q, ...here(p) }, p.attackAim, { vx: p.vx, vz: p.vz, dash, up: (p.air || 0) > .3 }) && (q.hit = .3); }
      // On the field there are only hands: no skills, no weapons.
      useSkill(p, id, m) { return this.ballIn(p) ? { ok: false, why: 'Only slaps on the field.' } : super.useSkill(p, id, m); }
      farMay(p) { return !this.ballIn(p) && super.farMay(p); }
      receive(p, m) { if (m.t !== 'ball') return super.receive(p, m); if (m.k === 'start') this.ballStart(p, Number(m.size) || 1, String(m.level)); if (m.k === 'join' && this.ball && this.alive(p) && P.near(p.x, p.z, 9)) { if (this.ball.join(p.id, p.name)) { const q = this.ball.who.at(-1); Object.assign(p, { x: P.x + q.x, z: P.z + q.z }); this.tell(p, { t: 'ball', s: 'back', x: f2(p.x), z: f2(p.z), yaw: q.yaw }); } } if (m.k === 'leave' && this.ball) { this.ball.leave(p.id); const out = W.nearestWalkable(P.x + 13, P.z, 1); Object.assign(p, { x: out.x, z: out.z }); this.tell(p, { t: 'ball', s: 'left', x: f2(out.x), z: f2(out.z) }); } return true; }
      view(p) { const v = super.view(p), b = this.ball; if (b && Math.abs(p.x - P.x) < 80 && Math.abs(p.z - P.z) < 80) { const e = b.egg; v.eb = [PHASES.indexOf(b.phase), +Math.max(0, b.phase === 'play' ? b.left : b.t).toFixed(1), b.score[0], b.score[1], b.size, b.golden ? 1 : 0, [f2(e.x), f2(e.y), f2(e.z), f2(e.vx), f2(e.vy), f2(e.vz)], b.who.map(q => q.bot ? [q.id, q.team, f2(q.x), f2(q.z), f2(q.yaw), q.hit > 0 ? 1 : 0, q.look] : [q.id, q.team])]; } return v; }
    };
  }
  return Object.freeze({ clean, R, GOAL, RULES, SIZES, EGGS, LEVELS, NAMES, PHASES, Match, home, extend });
})();
if (typeof module === 'object') module.exports = globalThis.SlimoEggball;
