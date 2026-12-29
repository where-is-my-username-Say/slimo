'use strict';
// Solo modes: menus, Champion Road, the Endless Gauntlet, arena rules, boss
// powers, combo counter and results. Loads after slimo-game.js and talks to it
// only through SlimoHooks, which does nothing outside solo play.
(() => {
  const SOLO = globalThis.SlimoSolo, LOOK = SlimoWardrobe, ARENAS = SlimoArenas, RUN = globalThis.SlimoRun, VIEW = SlimoRunView, POW = globalThis.SlimoPowers;
  const SAVE_KEY = 'slimoSolo1';
  const STORE = globalThis.SlimoStore, opened = STORE.load(SAVE_KEY); let save = SOLO.readSave(opened.data);
  let session = null;   // Set during any solo fight.
  let selected = null;  // Rival shown on the road screen.
  let shelf = 'skin', preview = null, returnView = 'home';
  let combo = { hits: 0, damage: 0, until: 0, shown: 0 };
  let result = null;
  const rng = Math.random;
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; return n; };
  const store = () => STORE.write(SAVE_KEY, save);
  STORE.onFail = () => toast('This device is not saving your progress. Copy your save code in Settings.');
  if (opened.from === 'backup') setTimeout(() => toast('Your save file was damaged, so the last good copy was loaded.'), 1200);
  addEventListener('pagehide', store); document.addEventListener('visibilitychange', () => { if (document.hidden) store(); }); navigator.storage?.persist?.().catch(() => {}); // Asks the browser not to clear it when space runs low.
  // The game open in two tabs: the home screen takes over what the other one saved, so neither undoes the other.
  addEventListener('storage', e => { if (e.key !== SAVE_KEY || mode !== 'lobby') return; try { save = SOLO.readSave(JSON.parse(e.newValue)); } catch { return; } applyLook(); draw(); globalThis.SlimoLand?.refresh(); });
  const perkPoints = () => SOLO.perkPoints(SOLO.levelOf(save.xp).level);
  const perks = () => SOLO.fitBuild(save.build, perkPoints(), POW.ids);
  const solo = () => mode === 'bot' && session ? session : null;
  const staged = () => { const s = solo(); return s && s.kind !== 'practice' ? s : null; };
  function refreshDay() { if (save.daily.day !== SOLO.dayKey()) { save = SOLO.readSave(save); store(); } }

  // ---------------------------------------------------------------- menus
  const lobby = $('lobby');
  const views = { home: $('homeView'), road: $('roadView'), wardrobe: $('wardrobeView'), quests: $('questView'), duel: lobby.querySelector('.lobby-content') };
  function show(view, focus = true) {
    if (lobby.dataset.view === 'wardrobe' && view !== 'wardrobe') { preview = null; applyLook(); }
    lobby.dataset.view = view;
    for (const [name, node] of Object.entries(views)) node.hidden = name !== view;
    $('homeBack').hidden = view === 'home';
    lobby.scrollTop = 0;
    refreshDay(); draw();
    if (focus) (view === 'home' ? $('goRoad') : $('homeBack')).focus({ preventScroll: true });
  }
  function draw() {
    const level = SOLO.levelOf(save.xp);
    $('levelText').textContent = 'Rank ' + level.level;
    $('levelBar').style.width = level.into / level.need * 100 + '%';
    $('levelChip').setAttribute('aria-label', 'Arena rank ' + level.level + ', ' + level.into + ' of ' + level.need + ' XP');
    $('coinText').textContent = save.coins.toLocaleString('en');
    $('signInChip').hidden = !!slimoAccount?.username;
    $('signInChip').textContent = 'Sign in';
    const ready = save.daily.quests.filter(q => !q.claimed && q.at >= SOLO.questInfo(q.id).n).length;
    $('questDot').hidden = !ready; $('questDot').textContent = ready;
    const view = lobby.dataset.view;
    if (view === 'home') drawHome(); else if (view === 'road') drawRoad(); else if (view === 'wardrobe') drawWardrobe(); else if (view === 'quests') drawQuests();
  }
  function drawHome() {
    const next = SOLO.nextRival(save), face = next || SOLO.rivals.at(-1);
    $('roadNext').textContent = next ? (next.boss ? 'Boss: ' : 'Next: ') + next.name : 'Road complete. Chase every star.';
    $('roadStars').textContent = SOLO.allStars(save) + ' of ' + SOLO.rivals.length * 3 + ' stars';
    $('roadFace').innerHTML = LOOK.portrait(face.color, face.hat, { angry: !!face.boss });
    $('gauntletBest').textContent = save.best.wave ? 'Best: ' + save.best.wave + (save.best.wave === 1 ? ' wave' : ' waves') : 'How many can you beat?';
    $('namePlate').textContent = profile.name;
  }
  const starRow = bits => [1, 2, 4].map(bit => `<i class="${bits & bit ? 'on' : ''}"></i>`).join('');
  function drawRoad() {
    selected ||= (SOLO.nextRival(save) || SOLO.rivals[0]).id;
    const list = $('roadList'); list.replaceChildren();
    for (const world of SOLO.worlds) {
      const section = el('section', 'road-world'); section.dataset.arena = world.arena;
      const head = el('h3', '', world.name); head.append(el('span', '', world.rule)); section.append(head);
      const row = el('div', 'road-row');
      for (const rival of world.rivals) {
        const open = SOLO.unlocked(save, rival.id), bits = save.stars[rival.id] || 0;
        const node = el('button', 'road-node' + (rival.boss ? ' boss' : '') + (open ? '' : ' locked')); node.type = 'button';
        node.setAttribute('aria-pressed', String(rival.id === selected));
        node.setAttribute('aria-label', open ? rival.name + ', ' + SOLO.starCount(bits) + ' of 3 stars' : 'Locked rival');
        node.innerHTML = LOOK.portrait(rival.color, rival.hat, { locked: !open, angry: !!rival.boss }) + `<span class="stars">${starRow(bits)}</span>`;
        node.append(el('b', '', open ? rival.name : 'Locked'));
        node.onclick = () => { selected = rival.id; playSound('ui'); drawRoad(); };
        row.append(node);
      }
      section.append(row); list.append(section);
    }
    const pressed = list.querySelector('[aria-pressed="true"]');
    if (pressed && list.dataset.at !== selected) { list.dataset.at = selected; list.scrollTop = Math.max(0, pressed.closest('section').offsetTop - 8); }
    const rival = SOLO.rivalById[selected], open = SOLO.unlocked(save, selected), bits = save.stars[selected] || 0, arena = SOLO.arenas[rival.arena];
    $('roadPortrait').innerHTML = LOOK.portrait(rival.color, rival.hat, { locked: !open, angry: !!rival.boss });
    $('roadName').textContent = open ? rival.name : 'Locked';
    $('roadTitle').textContent = open ? rival.title : 'Beat the rival before this one first.';
    $('roadTip').textContent = open ? rival.tip : '';
    $('roadRule').textContent = arena.rule + ': ' + arena.note;
    const goals = ['Win', rival.boss ? 'Win with 40% health left' : 'Win every bout, with 30% health left', rival.goal.text];
    $('roadGoals').replaceChildren(...goals.map((text, i) => { const li = el('li', bits & 1 << i ? 'done' : '', text); return li; }));
    $('roadGoals').hidden = !open;
    $('roadFight').disabled = !open; $('roadFight').textContent = bits & 1 ? 'Fight again' : 'Fight';
    const used = buildCost(perks()), total = perkPoints();
    $('roadPerks').textContent = 'Perks ' + used + '/' + total; $('roadPerks').classList.toggle('nudge', used < total);
  }
  function drawWardrobe() {
    for (const b of document.querySelectorAll('[data-shelf]')) b.setAttribute('aria-pressed', String(b.dataset.shelf === shelf));
    const look = { ...save.look, ...preview };
    $('slimeName').value = profile.name; $('slimeName').readOnly = !!slimoAccount?.username;
    const grid = $('wardrobeGrid'), scroll = grid.scrollTop; grid.replaceChildren(); grid.classList.toggle('royal', shelf === 'royal');
    if (shelf === 'royal') { drawRoyal(grid); return; }
    for (const item of SOLO.shelves[shelf].filter(i => !i.shop || SOLO.owns(save, shelf, i.id))) {
      const owned = SOLO.owns(save, shelf, item.id), b = el('button', 'wear' + (owned ? ' owned' : '')); b.type = 'button';
      b.setAttribute('aria-pressed', String(look[shelf] === item.id));
      const img = el('img'); img.alt = ''; img.dataset.photo = shelf + ':' + item.id; const was = LOOK.taken(img.dataset.photo); if (was) img.src = was; b.append(img);
      b.append(el('b', '', item.name));
      b.append(el('span', 'price' + (!owned && !item.boss && save.coins < item.cost ? ' short' : ''), owned ? save.look[shelf] === item.id ? 'Wearing' : 'Owned' : item.boss ? 'Beat ' + SOLO.rivalById[item.boss].name : item.cost + ' coins'));
      b.onclick = () => pick(item);
      grid.append(b);
    }
    grid.scrollTop = scroll; globalThis.SlimoLand?.develop();
    const item = SOLO.shelves[shelf].find(i => i.id === look[shelf]), owned = SOLO.owns(save, shelf, item.id);
    const buy = $('wardrobeBuy');
    buy.hidden = owned; buy.disabled = !!item.boss || save.coins < item.cost;
    buy.textContent = item.boss ? 'Beat ' + SOLO.rivalById[item.boss].name + ' to unlock' : save.coins < item.cost ? 'Need ' + (item.cost - save.coins) + ' more coins' : 'Buy for ' + item.cost + ' coins';
  }
  // Read from the signed-in profile each time. The server grants it; nothing saved here can.
  function drawRoyal(grid) {
    $('wardrobeBuy').hidden = true;
    const open = SlimoMotion.mine(), owner = slimoAccount?.owner === true;
    const note = el('p', 'royal-note', owner ? 'You are the Owner. Players who beat you in a friend duel unlock this set for good.' : open ? 'You beat the Owner. This set is yours for good.' : 'Beat the Owner in a friend duel to unlock all of these for good.');
    grid.append(note);
    for (const [name, text, play] of [['Throne float', 'Idle: hovers over a glowing gold ring'], ['Royal swagger', 'Walk: a slow, proud strut with gold dust'], ['Crowned', 'Finisher: a giant crown flattens your rival'], ['Royal bow', 'Emote', 'bow'], ['Meteor', 'Emote: leap, spin and slam down', 'meteor'], ['Atomic', 'Emote: the full Atomic blast']]) {
      const row = el('div', 'royal-item' + (open ? ' open' : '')), words = el('div'); words.append(el('b', '', name), el('span', '', text)); row.append(words);
      if (open && play) { const b = el('button', '', 'Play'); b.type = 'button'; b.onclick = () => SlimoMotion.emote(0, play); row.append(b); } else row.append(el('span', 'royal-state', open ? 'Unlocked' : 'Locked'));
      grid.append(row);
    }
    if (!open) { const b = el('button', 'primary', slimoAccount?.username ? 'Start a friend duel' : 'Sign in to play online'); b.type = 'button'; b.onclick = () => slimoAccount?.username ? show('duel') : $('goOnline').click(); grid.append(b); }
  }
  function pick(item) {
    playSound('ui');
    if (SOLO.owns(save, shelf, item.id)) { save.look[shelf] = item.id; preview = null; if (shelf === 'skin' && item.id < 4) { chosen = item.id; updateSwatches(); } store(); }
    else preview = { [shelf]: item.id };
    applyLook(); drawWardrobe();
  }
  function drawQuests() {
    $('questList').replaceChildren(...save.daily.quests.map(quest => {
      const info = SOLO.questInfo(quest.id), row = el('div', 'quest' + (quest.claimed ? ' claimed' : '')), text = el('div');
      text.append(el('b', '', info.text)); const bar = el('div', 'bar'), fill = el('i'); fill.style.width = quest.at / info.n * 100 + '%'; bar.append(fill);
      text.append(bar, el('span', '', Math.floor(quest.at) + ' of ' + info.n)); row.append(text);
      const b = el('button', quest.at >= info.n && !quest.claimed ? 'primary' : '', quest.claimed ? 'Claimed' : '+' + SOLO.QUEST_COINS + ' coins'); b.type = 'button'; b.disabled = quest.claimed || quest.at < info.n;
      b.onclick = () => { if (SOLO.claimQuest(save, quest.id)) { store(); playSound('upgrade'); draw(); } };
      row.append(b); return row;
    }));
    const t = save.totals, stats = [['Wins', t.win], ['Slaps landed', t.slapHit], ['Perfect dodges', t.perfect], ['Suplexes', t.suplex], ['Spits returned', t.reflect], ['Best combo', t.bestCombo], ['Best Gauntlet', save.best.wave], ['Best score', save.best.score]];
    $('careerStats').replaceChildren(...stats.flatMap(([name, n]) => [el('dt', '', name), el('dd', '', Math.floor(n || 0).toLocaleString('en'))]));
  }
  function applyLook() {
    const look = { ...save.look, ...preview }, p = state.p[0];
    if (mode !== 'lobby' && mode !== 'bot') return;
    p.color = look.skin; p.hat = look.hat; p.trail = look.trail;
  }
  // ---------------------------------------------------------------- save codes
  const tell = s => 'Level ' + s.world.level + ', ' + s.coins.toLocaleString('en') + ' coins, ' + SOLO.allStars(s) + ' stars';
  const codeBox = $('saveCode'), codeNote = $('saveNote'); let waiting = null;
  const note = text => { codeNote.textContent = text; };
  async function copyCode() {
    store(); const code = await STORE.encode(save); codeBox.value = code; waiting = null; $('saveLoad').textContent = 'Load code'; let ok = false;
    try { await navigator.clipboard.writeText(code); ok = true; } catch { codeBox.focus(); codeBox.select(); try { ok = document.execCommand('copy'); } catch {} }
    note(ok ? 'Copied. Paste it somewhere safe, like a note or a message to yourself. (' + tell(save) + ')' : 'Select the code and copy it.');
  }
  function replace(next) { if (mode !== 'lobby') leave(); STORE.write(SAVE_KEY + '.before', save); save = next; store(); applyLook(); draw(); globalThis.SlimoLand?.refresh(); }
  // First press reads the code and says what is in it. The second one replaces your save.
  async function loadCode() {
    if (globalThis.SlimoGiftsUI?.paste(codeBox.value)) { codeBox.value = ''; note('Opening your gift…'); return; } const b = $('saveLoad');
    if (waiting) { const next = waiting; waiting = null; b.textContent = 'Load code'; replace(next); codeBox.value = ''; note('Done. You now have: ' + tell(save) + '.'); playSound('upgrade'); return; }
    if (!codeBox.value.trim()) { try { codeBox.value = await navigator.clipboard.readText(); } catch {} if (!codeBox.value.trim()) { codeBox.focus(); return note('Paste your code in the box first.'); } }
    try { waiting = SOLO.readSave(await STORE.decode(codeBox.value)); } catch (e) { return note(e.message); }
    b.textContent = 'Replace my save'; note('This code has: ' + tell(waiting) + '. It replaces what you have now: ' + tell(save) + '.');
  }
  $('saveCopy').onclick = copyCode; $('saveLoad').onclick = loadCode; codeBox.oninput = () => { waiting = null; $('saveLoad').textContent = 'Load code'; note(''); };
  globalThis.SlimoSave = { get: () => save, store, apply: applyLook, replace };
  function openGate() { $('accountGate').hidden = false; if (!slimoAccount && $('googleSlot').childElementCount === 0) void slimoBoot(); }

  // ---------------------------------------------------------------- starting fights
  function begin(next) {
    if (pending || mode !== 'lobby') return;
    session = { ...next, stats: SOLO.freshStats(), clock: 0, hazards: [], lost: 0, counted: false, rerolls: 2, bonus: 0, chain: 0 };
    void requestEnter('bot', '', next.kind === 'practice' ? practiceOptions.format : 'rogue');
  }
  const startRoad = id => begin({ kind: 'road', rival: SOLO.rivalById[id], arena: SOLO.rivalById[id].arena });
  function startGauntlet() { const seed = (rng() * 1e9) >>> 0; begin({ kind: 'gauntlet', seed, cleared: 0, carry: null, rival: SOLO.gauntletRival(1, seed), arena: SOLO.gauntletRival(1, seed).arena }); }
  function restart(next) {
    hideResult();
    session = { ...next, stats: SOLO.freshStats(), clock: 0, hazards: [], lost: 0, counted: false, rerolls: 2, bonus: 0, chain: 0 };
    combo = { hits: 0, damage: 0, until: 0, shown: 0 };
    beginPractice(session.kind === 'practice' ? practiceOptions.format : 'rogue');
  }

  // ---------------------------------------------------------------- arena rules and bosses
  const bounds = () => arenaSize();
  function spot(radius = .62) { const a = rng() * TAU, r = Math.sqrt(rng()) * radius, b = bounds(); return { x: Math.cos(a) * r * b.x * .72, z: Math.sin(a) * r * b.z }; }
  function inside(x, z) { const b = bounds(), e = Math.hypot(x / b.x, z / b.z) / .95; return e > 1 ? { x: x / e, z: z / e } : { x, z }; }
  function addHazard(h) { if (session.hazards.length < 30) session.hazards.push({ kind: 'drop', age: 0, delay: 1, radius: 2, damage: 8, color: 0xff5533, ...h }); }
  function hurt(i, h, push = 5) {
    const p = state.p[i], dx = p.x - h.x, dz = p.z - h.z, d = Math.hypot(dx, dz) || 1;
    const hit = damagePlayer(i, h.damage, dx / d, dz / d, { source: 'hazard', power: push, stun: .16, launch: h.launch || 0 });
    if (hit && h.chill) { p.chill = 1.3; p.chillAmount = .24; }
  }
  function burst(h) {
    const c = h.color;
    shockRing(h.x, .07, h.z, .5, h.radius * 1.15, c, .36, .85);
    particles(h.x, .25, h.z, h.chill ? 16 : 20, c, 4.4, h.chill ? 6.6 : 5.6, .6, 'drop'); particles(h.x, .3, h.z, 8, 0xffffff, 5.4, 3.6, .4, 'line', rng() * TAU);
    playSound(h.chill ? 'return' : 'wave', h.x, h.z);
    if (h.big) { kickCamera(.24, .013); impactDebris(h.x, h.z, 0, 1); }
  }
  function tickHazards(dt) {
    const s = session;
    for (let i = s.hazards.length - 1; i >= 0; i--) {
      const h = s.hazards[i]; h.age += dt; h.hidden = h.age < 0;
      if (h.hidden) continue;
      if (h.follow) { const p = state.p[0], at = inside(p.x + p.vx * h.follow + (rng() - .5) * 1.2, p.z + p.vz * h.follow + (rng() - .5) * 1.2); h.x = at.x; h.z = at.z; h.follow = 0; }
      if (h.kind === 'ring') {
        if (h.age < h.delay) { if (h.owner !== undefined) { h.x = state.p[1].x; h.z = state.p[1].z; } continue; }
        if (!h.started) { h.started = true; playSound('nova', h.x, h.z); kickCamera(.2, .01); }
        h.r = .8 + (h.age - h.delay) * h.speed;
        const p = state.p[0], d = Math.hypot(p.x - h.x, p.z - h.z);
        if (!h.done && Math.abs(d - h.r) < .6 && p.air < .5 && p.hp > 0) { h.done = true; hurt(0, h, 7); }
        if (h.r > 30) s.hazards.splice(i, 1);
        continue;
      }
      if (h.age < h.delay) continue;
      s.hazards.splice(i, 1); burst(h);
      for (const who of h.both ? [0, 1] : [0]) { const p = state.p[who]; if (p.hp > 0 && p.air < 1.3 && Math.hypot(p.x - h.x, p.z - h.z) < h.radius + .45 * p.size) hurt(who, h); }
      if (h.land) { const b = state.p[1]; b.x = h.x; b.z = h.z; b.vanish = false; b.inv = 0; b.kx = b.kz = 0; fighters[1].x = h.x; fighters[1].z = h.z; slimoSmoke(h.x, .7, h.z, 0xbda6ff, 20); }
    }
  }
  const powers = {
    rain(s, b, p, hot) { for (let i = 0; i < (hot ? 7 : 4); i++) addHazard({ age: -i * (hot ? .26 : .36), delay: .95, radius: 1.75, damage: 10, color: [0xd3123f, 0x7a1fd0, 0x0f7fd6, 0xe0600c][i % 4], x: p.x, z: p.z, follow: .25 + rng() * .4 }); },
    icicles(s, b, p, hot) {
      const a = Math.atan2(p.x - b.x, p.z - b.z);
      for (const off of hot ? [-.45, 0, .45] : [0]) for (let i = 0; i < 8; i++) { const r = 2.6 + i * 2.15, at = { x: b.x + Math.sin(a + off) * r, z: b.z + Math.cos(a + off) * r }; if (Math.hypot(at.x / bounds().x, at.z / bounds().z) < .98) addHazard({ ...at, age: -i * .12, delay: .78, radius: 1.3, damage: 11, color: 0x1467d8, chill: true }); }
    },
    shockwave(s, b, p, hot) { for (let i = 0; i < (hot ? 2 : 1); i++) addHazard({ kind: 'ring', age: -i * 1.05, delay: .85, speed: 10.5, r: 0, damage: 13, color: 0xfff0a0, x: b.x, z: b.z, owner: 1, launch: 3 }); },
    blink(s, b, p, hot) {
      slimoSmoke(b.x, .8, b.z, 0xa98bff, 22); playSound('dash', b.x, b.z);
      b.vanish = true; b.inv = 1.3; cancelAttack(b);
      const at = inside(p.x - Math.sin(p.r) * 1.4, p.z - Math.cos(p.r) * 1.4);
      addHazard({ ...at, delay: 1.0, radius: 2.9, damage: 15, color: 0xff4fd0, launch: 4, big: true, land: true });
      if (hot) addHazard({ kind: 'ring', age: -1.0, delay: .05, speed: 9.5, r: 0, damage: 10, color: 0xffb3f0, x: at.x, z: at.z, owner: 1 });
    }
  };
  function tickBoss(dt) {
    const s = session, b = state.p[1], p = state.p[0];
    if (!s.rival?.boss || b.hp <= 0 || p.hp <= 0 || b.st?.frozen > 0) return;
    const moves = s.rival.powers || [s.rival.boss], power = moves[s.cast % moves.length];
    for (const [at, n] of [[.75, 2], [.5, 3], [.25, 4]]) if (b.hp < b.maxHp * at && !s.calls.includes(at)) { s.calls.push(at); for (let i = 0; i < n + Math.floor((s.rival.tier || 0) * 1.5); i++) RUN.spawn(['gob', 'spitter', 'gob', 'bomber'][i % 4], b.x + Math.sin(i * 1.7) * 2.6, b.z + Math.cos(i * 1.7) * 2.6); if (at < .5) { s.last = true; callout('Final phase', b.name + ' holds nothing back', 1.6); shockRing(b.x, .1, b.z, .5, 7, 0xff3c5a, .6, .9); playSound('boom', b.x, b.z); } }
    if (!s.enraged && b.hp < b.maxHp * .5) {
      s.enraged = true; b.en = Math.max(b.en, 60); s.bossAt = Math.min(s.bossAt, s.clock + 1.2);
      callout(b.name + ' is angry!', 'Attacks are faster now', 1.7); shockRing(b.x, .1, b.z, .5, 6, 0xff5a3c, .6, .9); playSound('charged'); kickCamera(.2, .012);
    }
    if (s.clock < s.bossAt || b.stun > .1 || b.air > .1 || b.suplex || s.brain.plan) return;
    s.bossAt = s.clock + SOLO.bossPowers[power].every * (s.last ? .5 : s.enraged ? .68 : 1) * (1 - Math.min(.3, (s.rival.tier || 0) * .08)); s.cast++;
    s.casting = s.clock + (power === 'blink' ? 1.05 : .85);
    powers[power](s, b, p, s.enraged);
    const info = SOLO.bossPowers[power];
    callout(info.name, info.hint, 1.35); playSound('chargeNova', b.x, b.z);
  }
  function tickArena(dt) {
    const s = session, rule = arenaName(); s.arenaAt ??= 4.5;
    for (const p of state.p) if (p.rush > 0) p.rush = Math.max(0, p.rush - dt);
    if (rule === 'candy') {
      if (!s.gumdrop && s.clock >= s.arenaAt) s.gumdrop = spot(.8);
      if (s.gumdrop) for (const [i, p] of state.p.entries()) {
        if (p.hp <= 0 || p.air > 1.2 || Math.hypot(p.x - s.gumdrop.x, p.z - s.gumdrop.z) > 1.35) continue;
        p.hp = Math.min(p.maxHp, p.hp + 8); p.rush = 4; starburst(p.x, 1, p.z, 0xff9ac6, false); particles(p.x, .6, p.z, 16, 0xffd0e4, 4, 5, .6, 'drop'); playSound('heal', p.x, p.z);
        if (i === 0) callout('Sugar rush', '+8 health and extra speed', 1.1);
        s.gumdrop = null; s.arenaAt = s.clock + 8.5; break;
      }
    } else if (rule === 'volcano' && s.clock >= s.arenaAt) {
      s.arenaAt = s.clock + 6.4;
      for (let i = 0; i < 3; i++) addHazard({ ...spot(.95), delay: 1.45, radius: 2.15, damage: 8, color: 0xffc23c, both: true });
      for (const p of state.p) addHazard({ ...inside(p.x + (rng() - .5) * 3, p.z + (rng() - .5) * 3), delay: 1.45, radius: 2.15, damage: 8, color: 0xffc23c, both: true });
    } else if (rule === 'midnight') {
      if (!s.well || s.clock >= s.arenaAt) { s.well = spot(.75); s.arenaAt = s.clock + 13; }
      for (const p of state.p) if (p.hp > 0 && Math.hypot(p.x - s.well.x, p.z - s.well.z) < 3) p.en = Math.min(100, p.en + dt * 15);
    }
  }
  // Hands the fight to SlimoRun with this rival's friends and modifiers.
  function startRun(s, me, foe) {
    const index = SOLO.rivals.indexOf(SOLO.rivalById[s.rival?.id]), wave = Math.max(1, state.round), boss = !!s.rival?.boss;
    const idle = s.kind === 'practice' && (practiceOptions.ai !== 'active' || state.format === 'sandbox');
    const squad = s.kind === 'gauntlet' ? POW.squad(wave, boss) : s.kind === 'road' ? POW.roadSquad(index, boss) : idle ? { start: 3, cap: 3, every: 4, batch: 1, hp: 3, damage: 1, kinds: ['gob', 'gob', 'brute'], idle: true } : state.format === 'rogue' ? POW.squad(Math.min(9, wave + 1)) : undefined;
    s.elites = s.kind === 'gauntlet' ? POW.elitesFor(wave, s.seed) : s.kind === 'road' ? POW.roadElites[s.rival.id] || [] : [];
    RUN.begin({ squad, elites: s.elites, sound: VIEW.sound,
      onDeal(n, dot) { s.stats.damage += n; combo.damage += n; if (!dot) { combo.hits++; combo.until = performance.now() + 2400; } },
      onKill() { s.stats.kills = (s.stats.kills || 0) + 1; }, onSlap() { s.stats.slapHit++; }, onSpit() { s.stats.spitHit++; } });
    if (s.kind === 'gauntlet' && s.carry !== null) me.hp = Math.min(me.maxHp, Math.max(1, (s.carry + SOLO.GAUNTLET_HEAL) * me.maxHp));
    if (s.elites.length) foe.name = s.elites.map(id => POW.elites[id].name).slice(0, 2).join(' ') + ' ' + foe.name;
    drawStrip();
  }
  // Small icons for the powers you own, beside your health and in the card screen.
  const icons = new Map();
  function icon(id) {
    if (!icons.has(id)) { const c = document.createElement('canvas'); c.width = c.height = 60; const g = c.getContext('2d'); g.translate(30, 30); g.scale(.72, .72); g.lineWidth = 5.4; g.lineJoin = g.lineCap = 'round'; g.strokeStyle = '#fff'; g.stroke(new Path2D(iconPaths[POW.all[id].icon])); icons.set(id, c.toDataURL()); }
    return icons.get(id);
  }
  const hex = n => '#' + n.toString(16).padStart(6, '0');
  function chips(ranks) {
    return [...POW.fusionIds, ...POW.ids].filter(id => ranks[id]).map(id => { const it = POW.all[id], n = el('span', 'power-chip' + (it.fusion ? ' fusion' : '')); n.style.setProperty('--c', hex(it.color)); n.title = it.name; const i = document.createElement('img'); i.src = icon(id); i.alt = it.name; n.append(i); if (!it.fusion) n.append(el('b', '', 'I'.repeat(ranks[id]))); return n; });
  }
  function drawStrip() { const box = $('buildStrip'); box.replaceChildren(...chips(state.p[0].ranks)); box.hidden = !box.childElementCount; }
  function reroll() {
    const s = session, d = state.run?.draft; if (!s || !d || d.locked[0] || s.rerolls < 1 || state.phase !== 'draft') return;
    s.rerolls--; d.id = ++state.serial; d.offers[0] = POW.offer(state.p[0].ranks, (rng() * 1e9) >>> 0); playSound('upgrade'); drawDraft();
  }
  const arenaName = () => staged()?.arena || practiceOptions.arena;
  function dangerFor(who) {
    return (x, z) => {
      for (const h of session.hazards) {
        if (h.hidden || h.kind === 'ring' || who === 1 && !h.both) continue;
        const dx = x - h.x, dz = z - h.z, d = Math.hypot(dx, dz);
        if (d < h.radius + .7) return { x: dx / (d || 1) || .1, z: dz / (d || 1) };
      }
      return null;
    };
  }

  // ---------------------------------------------------------------- results
  function commit(won) {
    const s = session; if (!s || s.counted) return []; s.counted = true;
    if (s.kind === 'practice' && (practiceOptions.ai !== 'active' || state.format === 'sandbox')) return [];
    const done = [];
    for (const key of ['slapHit', 'spitHit', 'novaHit', 'slam', 'suplex', 'perfect', 'reflect', 'damage', 'trilogy']) done.push(...SOLO.addProgress(save, key, Math.round(s.stats[key])));
    if (won) done.push(...SOLO.addProgress(save, 'win'));
    if (s.kind === 'gauntlet') done.push(...SOLO.addProgress(save, 'wave', s.cleared));
    save.totals.bestCombo = Math.max(save.totals.bestCombo || 0, s.stats.combo);
    store(); return done;
  }
  function finish() {
    const s = session, me = state.p[0], healthLeft = clamp(me.hp / me.maxHp, 0, 1), winner = state.run ? state.run.winner : state.winner, won = winner === 0;
    const before = SOLO.levelOf(save.xp).level; let reward = { xp: 0, coins: 0 }, stars = 0, old = 0, record = false;
    const idle = s.kind === 'practice' && practiceOptions.ai !== 'active';
    if (s.kind === 'road') {
      old = save.stars[s.rival.id] || 0; stars = SOLO.earnStars(s.rival, { won, lostBouts: s.lost, healthLeft, stats: s.stats });
      reward = SOLO.roadReward(s.rival, old, stars, won); if (stars) save.stars[s.rival.id] = old | stars;
    } else if (s.kind === 'gauntlet') {
      const score = SOLO.waveScore(s.cleared, s.stats); reward = SOLO.gauntletReward(s.cleared); s.score = score;
      record = s.cleared > 0 && (s.cleared > save.best.wave || s.cleared === save.best.wave && score > save.best.score);
      if (record) { save.best = { wave: s.cleared, score: Math.max(score, save.best.score) }; globalThis.SlimoLegendUI?.post('gauntlet', s.cleared); }
    } else if (!idle) reward = won ? { xp: 20, coins: 8 } : { xp: 8, coins: 2 };
    reward = { xp: reward.xp * (globalThis.SlimoPace?.xp || 1), coins: reward.coins * (globalThis.SlimoPace?.coins || 1) }; const quests = commit(won); save.xp += reward.xp; save.coins += reward.coins; store();
    const after = SOLO.levelOf(save.xp);
    result = { won, at: performance.now() };
    const panel = $('soloResult'), boss = s.rival?.boss, g = s.kind === 'gauntlet' ? String(s.cleared) : SOLO.grade({ won, healthLeft, stats: s.stats });
    panel.dataset.won = won || s.kind === 'gauntlet' && s.cleared > 0;
    $('resultGrade').textContent = g; $('resultGradeLabel').textContent = s.kind === 'gauntlet' ? s.cleared === 1 ? 'wave' : 'waves' : 'grade';
    $('resultTitle').textContent = s.kind === 'gauntlet' ? record ? 'New best!' : 'Gauntlet over' : winner < 0 ? 'Draw' : won ? boss ? 'Boss splatted!' : 'You win!' : 'So close';
    $('resultSub').textContent = s.kind === 'gauntlet' ? s.rival.name + ' stopped you. Score ' + s.score.toLocaleString('en') : won ? 'You beat ' + state.p[1].name + '.' : s.rival?.tip || state.p[1].name + ' takes it.';
    const goals = $('resultGoals'); goals.hidden = s.kind !== 'road';
    if (s.kind === 'road') goals.replaceChildren(...['Win', s.rival.boss ? '40% health left' : 'Every bout, 30% health left', s.rival.goal.text].map((text, i) => el('li', (stars | old) & 1 << i ? 'done' + (old & 1 << i ? '' : ' fresh') : '', text)));
    const st = s.stats; $('resultStats').replaceChildren(...[['Damage', Math.round(st.damage)], ['Best combo', st.combo], ['Perfect dodges', st.perfect], ['Time', Math.floor(st.seconds / 60) + ':' + String(Math.floor(st.seconds % 60)).padStart(2, '0')]].flatMap(([n, v]) => [el('dt', '', n), el('dd', '', v)]));
    const extra = []; if (after.level > before) extra.push('Rank ' + after.level + '! You have a new perk point.');
    const prize = s.kind === 'road' && won && !(old & 1) && SOLO.hats.find(h => h.boss === s.rival.id); if (prize) extra.push('New hat: ' + prize.name);
    for (const q of quests) extra.push('Quest done: ' + q.text);
    $('resultReward').textContent = idle ? 'No rewards against a training dummy' : '+' + reward.xp + ' XP   +' + reward.coins + ' coins';
    $('resultExtra').replaceChildren(...extra.slice(0, 3).map(text => el('p', '', text)));
    const next = s.kind === 'road' && won ? SOLO.rivals[SOLO.rivals.indexOf(s.rival) + 1] : null, main = $('resultNext'), again = $('resultAgain');
    main.textContent = next ? 'Next: ' + next.name : s.kind === 'gauntlet' ? 'Run it again' : won ? 'Play again' : 'Try again';
    main.onclick = () => { if (next) { selected = next.id; restart({ kind: 'road', rival: next, arena: next.arena }); } else again.onclick(); };
    again.hidden = !next; again.textContent = 'Replay';
    again.onclick = () => { if (s.kind === 'gauntlet') { const seed = (rng() * 1e9) >>> 0, first = SOLO.gauntletRival(1, seed); restart({ kind: 'gauntlet', seed, cleared: 0, carry: null, rival: first, arena: first.arena }); } else restart({ kind: s.kind, rival: s.rival, arena: s.arena }); };
    panel.hidden = false; document.body.classList.add('results');
    playSound(after.level > before || stars & 2 ? 'upgrade' : 'ui'); main.focus({ preventScroll: true });
  }
  function announceElites() { const list = session.elites || []; if (list.length) callout(list.map(id => POW.elites[id].name).join(', '), POW.elites[list[0]].text, 2); }
  function frameResult() {
    // Slide the picture over so your slime stays visible beside the card.
    const tall = innerHeight > innerWidth;
    camera.setViewOffset(innerWidth, innerHeight, tall ? 0 : innerWidth * .27, tall ? innerHeight * .22 : 0, innerWidth, innerHeight);
  }
  function hideResult() { if (result) camera.clearViewOffset(); result = null; $('soloResult').hidden = true; document.body.classList.remove('results'); }

  // ---------------------------------------------------------------- per-frame display
  function drawCombo(now) {
    const box = $('comboMeter'), live = combo.hits > 1 && now < combo.until && state.phase === 'fight' && !!solo();
    box.hidden = !live; if (!live) { if (now >= combo.until) combo.hits = combo.damage = 0; return; }
    if (combo.shown !== combo.hits) { combo.shown = combo.hits; $('comboHits').textContent = combo.hits; $('comboDamage').textContent = Math.round(combo.damage) + ' damage'; box.dataset.heat = combo.hits >= 10 ? 3 : combo.hits >= 6 ? 2 : 1; box.classList.remove('bump'); void box.offsetWidth; box.classList.add('bump'); }
    box.style.setProperty('--left', clamp((combo.until - now) / 2400, 0, 1));
  }

  globalThis.SlimoHooks = {
    arena: () => mode === 'bot' ? arenaName() : null,
    environment(name) { ARENAS.reset(); ARENAS.apply(name); },
    traction: () => mode === 'bot' && arenaName() === 'frost' ? .58 : 0,
    plainStage: () => !!staged(),
    bouts: () => { const s = staged(); return s ? s.kind === 'road' ? s.rival.boss ? 1 : 3 : 9999 : 0; },
    seconds: () => { const s = staged(); return s ? s.rival.boss ? 120 : s.kind === 'road' ? 75 : 90 : 0; },
    loadout: () => { const s = staged(); return s ? s.kind === 'road' ? perks() : {} : null; },
    rivalBuild: () => staged()?.rival.ranks || null,
    // How hard this rival hits you, and how hard your build hits them. Small enemies set their own damage.
    might: (i, source) => mode !== 'bot' ? 1 : i === 1 ? source === 'hazard' ? 1 : RUN.might() : source === 'mob' ? 1 : staged()?.rival.might || 1,
    pace: (i, kind) => mode === 'bot' && RUN.world ? RUN.pace(i, kind) : 1,
    perks, perkPoints,
    savePerks(build) { if (build) { save.build = { ...build }; store(); } if (lobby.dataset.view === 'road') { drawRoad(); $('roadPerks').focus({ preventScroll: true }); } },
    label: () => { const s = staged(); return s ? s.kind === 'gauntlet' ? 'Wave ' + state.round : s.rival.boss ? 'Boss fight' : 'Bout ' + state.round + (state.round > 3 ? '' : ' of 3') : ''; },
    countdown: () => { const s = staged(); return s ? s.rival.name + (s.kind === 'road' && state.round === 1 ? ' · ' + s.rival.title : '') : ''; },
    hideScore: index => staged() && (session.kind === 'gauntlet' || !!session.rival.boss),
    stage() {
      if (mode !== 'bot') return null; const s = staged();
      if (s?.kind === 'road' && !save.totals.win && state.round === 1) return { name: 'First fight', note: coarse ? 'Move with the left stick. Tap Slap three times for a combo.' : 'WASD to move. Press J three times for a combo.', color: 0xd5f58a };
      if (s?.rival.boss && state.round % 5 < 2) { const power = SOLO.bossPowers[s.rival.boss]; return { name: power.name, note: s.rival.tip, color: 0xff8a5c }; }
      const rule = SOLO.arenas[arenaName()]; return rule.rule && (s || state.format !== 'rogue') ? { name: rule.rule, note: rule.note, color: 0xd5f58a } : null;
    },
    hushWord() { if (mode !== 'bot' || !RUN.world) return false; const now = performance.now(); if (now - (combo.word || 0) < 380) return true; combo.word = now; return false; },
    zoom: () => mode === 'bot' && RUN.world?.squad.cap ? 1.15 + Math.max(0, state.p[0].size - 1.2) * 3.4 : 0, // Room to see the crowd.
    ownsResult: () => mode === 'bot',
    draft(draft) {
      if (mode !== 'bot') return; const s = staged();
      draft.offers[0] = POW.offer(state.p[0].ranks, (state.run.seed ^ Math.imul(draft.id, 0x9e3779b1)) >>> 0); draft.locked[0] = !draft.offers[0].length;
      if (s && (s.kind === 'gauntlet' || !state.round || s.bonusNow)) draft.locked[1] = true;
      draft.deadline += 1e9; draft.remaining += 1e9; // Nobody is waiting, so there is no clock.
    },
    draftAgain() { const s = staged(); if (!s?.bonus) { if (s) s.bonusNow = false; return false; } s.bonus--; s.bonusNow = true; return true; },
    dressCard(card, key) {
      const it = POW.all[key]; if (!it) return; card.classList.add('power-card'); card.classList.toggle('fusion', !!it.fusion); card.dataset.tag = it.tag;
      const hint = POW.hint(key, state.p[0].ranks), meta = card.querySelector('.draft-meta'), r = state.p[0].ranks[key] || 0;
      meta.textContent = it.fusion ? 'Fusion' : (r ? 'Upgrade to ' + 'I'.repeat(r + 1) : 'New') + ' · ' + (it.tag === it.group ? it.group : it.tag);
      if (hint) card.insertBefore(el('span', 'draft-hint', hint), card.querySelector('kbd'));
    },
    drawDraft(draft) {
      const s = mode === 'bot' && session, strip = $('draftBuild'), button = $('draftReroll'); $('draftPanel').classList.toggle('powers', !!s); button.hidden = !s; if (!s) { strip.replaceChildren(); return; }
      button.textContent = 'Reroll (' + s.rerolls + ')'; button.disabled = s.rerolls < 1 || draft.locked[0];
      if (strip.dataset.at !== String(draft.id)) { strip.dataset.at = draft.id; strip.replaceChildren(...chips(state.p[0].ranks)); }
    },
    book: () => mode === 'bot' ? { groups: [...POW.groups, 'Fusion'], list: g => [...POW.ids, ...POW.fusionIds].filter(id => POW.all[id].group === g) } : null,
    shelf(context) {
      const online = context === 'practice' ? groups.map(g => 'Online ' + g) : [];
      return { groups: [...POW.groups, ...(context === 'practice' ? ['Fusion'] : []), ...online], all: [...POW.ids, ...POW.fusionIds],
        list: g => g.startsWith('Online ') ? skillIds.filter(id => skills[id].group === g.slice(7)) : [...POW.ids, ...POW.fusionIds].filter(id => POW.all[id].group === g),
        presets: context === 'practice' ? Object.entries(POW.kits).map(([id, k]) => [id, k.name]) : [], kits: Object.fromEntries(Object.entries(POW.kits).map(([id, k]) => [id, k.ranks])) };
    },
    draftText() {
      const s = staged(); if (!s) return null;
      if (s.kind === 'gauntlet') { const next = SOLO.gauntletRival(state.round + 1, s.seed); return { label: !state.round ? 'Your first power' : s.bonusNow ? 'Boss bonus: pick again' : 'Wave ' + state.round + ' cleared', next: 'Next: ' + [...POW.elitesFor(state.round + 1, s.seed).map(id => POW.elites[id].name), next.name].join(' ') + (next.boss ? ' (boss)' : '') + ' in the ' + SOLO.arenas[next.arena].name + (state.round ? '. You heal ' + Math.round(SOLO.GAUNTLET_HEAL * 100) + '%.' : '.'), hideRival: true }; }
      if (!state.round) return { label: 'Pick a power', next: 'Vs ' + s.rival.name + ' · ' + s.rival.title, hideRival: true };
      return { label: 'After bout ' + state.round, next: 'Vs ' + s.rival.name + ' · ' + state.score[0] + '–' + state.score[1] + ' · First to 2' };
    },
    entered(type) {
      if (type !== 'bot') session = null;
      else if (!session) session = { kind: 'practice', rival: null, stats: SOLO.freshStats(), clock: 0, hazards: [], lost: 0, counted: false, rerolls: 2, bonus: 0, chain: 0 };
      returnView = type !== 'bot' ? globalThis.SlimoLand?.starting ? 'home' : 'duel' : session.kind === 'road' ? 'road' : 'home';
      document.body.classList.toggle('solo-play', type === 'bot'); hideResult();
    },
    left() { commit(false); session = null; hideResult(); $('comboMeter').hidden = true; ARENAS.drawRules(null, 0); RUN.end(); $('buildStrip').hidden = true; document.body.classList.remove('solo-play', 'boss-fight'); show(returnView, false); },
    lobby() { state.p[1].active = false; applyLook(); },
    account() { draw(); },
    signIn: openGate,
    swatch(color) { save.look.skin = color; preview = null; store(); applyLook(); },
    roundStart() {
      if (mode !== 'bot' || !session) return;
      const s = session, me = state.p[0], foe = state.p[1];
      Object.assign(me, { hat: save.look.hat, trail: save.look.trail, color: save.look.skin, name: profile.name });
      Object.assign(s, { hazards: [], gumdrop: null, well: null, arenaAt: s.clock + 4.5, bossAt: s.clock + 4, casting: 0, enraged: false, last: false, cast: 0, calls: [], brain: SOLO.newBrain() });
      inputs[1].slapHeld = false;
      if (s.kind === 'practice') { startRun(s, me, foe); if (foe.color === me.color) foe.color = (me.color + 1) % 4; document.body.classList.remove('boss-fight'); return; }
      if (s.kind === 'gauntlet') {
        s.rival = SOLO.gauntletRival(state.round, s.seed); s.arena = s.rival.arena;
        foe.ranks = { ...s.rival.ranks };
      }
      const r = s.rival;
      foe.maxHp = foe.hp = Math.round(r.hp * (s.kind === 'road' ? POW.roadHealth(SOLO.rivals.indexOf(SOLO.rivalById[r.id]), r.boss) : 1)) + skillValue(foe, 'colossus', 'hp');
      Object.assign(foe, { name: r.name, color: r.color, hat: r.hat, size: r.size + skillValue(foe, 'colossus', 'size'), boss: !!r.boss, trail: 'none', vanish: false });
      document.body.classList.toggle('boss-fight', !!r.boss); $('practiceAdjust').hidden = true;
      startRun(s, me, foe);
      if (!s.opened && (s.kind === 'gauntlet' || save.totals.win)) { s.opened = true; state.round = 0; startDraft(); } // Every run starts with a pick.
    },
    boutOver() {
      const s = staged(); if (!s) return false;
      const over = winner => { state.run.winner = winner; state.winner = winner; state.phase = 'over'; };
      if (s.kind === 'gauntlet') {
        if (state.winner !== 0) { over(1); return true; }
        s.cleared = state.round; s.carry = state.p[0].hp / state.p[0].maxHp; if (s.rival.boss) { s.bonus++; s.rerolls++; } startDraft(); return true;
      }
      const [a, b] = state.score, need = s.rival.boss ? 1 : 2; s.lost = b;
      if (a >= need || b >= need) over(a >= need ? 0 : 1);
      else if (s.rival.boss) { state.round++; startRound(); } // A double knockout replays the boss.
      else startDraft();
      return true;
    },
    event(fx) {
      if (mode !== 'bot' || !session) return;
      RUN.onEvent(fx); if (fx.type === 'start') { RUN.start(); announceElites(); }
      const st = session.stats;
      if (fx.type === 'hit') {
        if (fx.i === 1) {
          if (fx.source === 'hazard') return;
          st.damage += fx.damage; combo.hits++; combo.damage += fx.damage; combo.until = performance.now() + 2400; session.chain = performance.now() < (session.chainUntil || 0) ? session.chain + 1 : 1; session.chainUntil = performance.now() + 2400; st.combo = Math.max(st.combo, session.chain);
          if (fx.source === 'slap') { st.slapHit++; if (fx.chain === 3) st.trilogy++; if (fx.counter) st.counter++; }
          else if (fx.source === 'spit' || fx.source === 'fire') st.spitHit++; else if (fx.source === 'nova') st.novaHit++; else if (fx.source === 'airSlam') st.slam++; else if (fx.source === 'suplex') st.suplex++;
        } else { st.taken += fx.damage; session.chainUntil = 0; if (fx.source !== 'mob') { combo.hits = combo.damage = 0; combo.until = 0; } }
      } else if (fx.type === 'burn') { if (fx.i === 1) st.damage += fx.damage; else st.taken += fx.damage; }
      else if (fx.type === 'perfect' && fx.i === 0) st.perfect++; else if (fx.type === 'return' && fx.i === 0) st.reflect++; else if (fx.type === 'nova' && fx.i === 0) st.novaUsed++;
    },
    tick(dt) { if (mode !== 'bot' || !session) return; session.clock += dt; session.stats.seconds += dt; tickArena(dt); tickBoss(dt); tickHazards(dt); RUN.tick(dt); },
    think(dt) {
      const s = session; if (!s) return; s.brain ||= SOLO.newBrain();
      const me = state.p[1], foe = RUN.bait() || state.p[0], input = inputs[1]; // A Goo Double draws its attacks.
      if (s.clock < s.casting) { input.x = input.z = 0; input.slapHeld = false; return; }
      let objective = botObjective(me);
      if (!objective && s.gumdrop && me.hp < me.maxHp * .8 && Math.hypot(me.x - s.gumdrop.x, me.z - s.gumdrop.z) < 8) { const dx = s.gumdrop.x - me.x, dz = s.gumdrop.z - me.z, d = Math.hypot(dx, dz) || 1; objective = { x: dx / d, z: dz / d }; }
      const threat = state.bullets.some(q => q.owner === 0 && !q.dodged && segmentCircle(q.x, q.z, q.x + q.vx * .155, q.z + q.vz * .155, me.x, me.z, 1.25) < Infinity);
      SOLO.think(s.brain, staged()?.rival.style || SOLO.practiceStyles[practiceOptions.difficulty], me, foe, input,
        { dt, rng, objective, threat, blocked: hasCover(me.x, me.z, foe.x, foe.z, .24), danger: dangerFor(1) });
      if (s.brain.flash) { s.brain.flash = 0; word({ x: me.x, z: me.z, height: me.air + (me.size - 1) * 2, id: 2 }, '!', '#ffd257'); playSound('tick', me.x, me.z); }
    },
    look(m, p, time) {
      if (p.look && m !== fighters[0]) return; // Friends are dressed by SlimoLand.dressRoom.
      const duel = mode === 'host' || mode === 'guest', mine = m === fighters[0], look0 = duel || !mine ? null : globalThis.SlimoLand?.shopping ? SlimoLand.look() : { ...save.look, ...preview }; let look = look0;
      const worn = mine && globalThis.SlimoBag?.outfit() || null; if (look && worn?.helm) look = { ...look, hat: 'none', hair: 'none' };
      if (look && (mode === 'public' || worn?.helm)) p = { ...p, hat: look.hat, trail: look.trail };
      LOOK.wear(m, duel && ['halo', 'horns'].includes(p.hat) ? { hat: '' } : p, time); LOOK.trail(m, p, time); LOOK.dress(m, look, time, p); if (look && m.crown) m.crown.visible = look.hat === 'crown'; if (worn) SlimoArmory.wear(m, worn, m.jelly); else if (m.armory) SlimoArmory.drop(m);
      if (p.vanish) m.root.visible = m.shadow.visible = false;
    },
    frame(dt, time) {
      const now = performance.now(); ARENAS.animate(time); ARENAS.drawRules(solo(), time); drawCombo(now); VIEW.frame(Math.min(dt, .05) * (hitFreeze > 0 && !settings.reduced ? .2 : 1));
      if (mode === 'bot' && session && state.phase === 'over' && !result) finish();
      if (result) frameResult();
    }
  };

  // ---------------------------------------------------------------- wiring
  $('goRoad').onclick = () => { selected = (SOLO.nextRival(save) || SOLO.rivalById[selected] || SOLO.rivals[0]).id; $('roadList').dataset.at = ''; show('road'); };
  $('goGauntlet').onclick = startGauntlet;
  $('goOnline').onclick = () => show('duel');
  $('goWardrobe').onclick = () => show('wardrobe');
  $('goQuests').onclick = () => show('quests');
  $('homeBack').onclick = () => { playSound('back'); show('home'); };
  $('homeSettings').onclick = () => $('openSet').click(); $('homeReload').onclick = () => { store(); $('homeReload').disabled = true; location.reload(); }; // The save is written first.
  $('signInChip').onclick = openGate;
  $('gateSolo').onclick = () => { $('accountGate').hidden = true; $('homeBack').hidden ? $('goRoad').focus() : $('homeBack').focus(); };
  $('roadFight').onclick = () => startRoad(selected);
  $('roadPerks').onclick = () => openBuild('road');
  $('resultHome').onclick = () => leave();
  $('draftReroll').onclick = reroll;
  $('wardrobeBuy').onclick = () => { if (preview && SOLO.buy(save, shelf, preview[shelf])) { preview = null; store(); playSound('upgrade'); applyLook(); draw(); } };
  for (const b of document.querySelectorAll('[data-shelf]')) b.onclick = () => { shelf = b.dataset.shelf; preview = null; applyLook(); playSound('ui'); drawWardrobe(); $('wardrobeGrid').scrollTop = 0; };
  $('slimeName').onchange = () => { if (slimoAccount?.username) return; profile.name = $('slimeName').value.trim().slice(0, 16) || 'Jade'; $('playerName').value = $('slimeName').value = profile.name; writeStore('slimeRomeProfile', profile); };
  $('playerName').addEventListener('change', () => { if (!slimoAccount?.username) { profile.name = $('playerName').value.trim().slice(0, 16) || 'Jade'; writeStore('slimeRomeProfile', profile); } });
  addEventListener('keydown', event => { if (event.key === 'Escape' && mode === 'lobby' && !activeOverlay && lobby.dataset.view !== 'home') { if (!$('accountGate').hidden) $('accountGate').hidden = true; else show('home'); } });

  if (save.look.skin < 4) { chosen = save.look.skin; updateSwatches(); }
  prepareLobby();
  activeEnvironment = '';
  show(inviteCode ? 'duel' : 'home', false);
  if (inviteCode && !slimoAccount?.username) openGate();
  // Small surface for automated tests.
  globalThis.SlimoSoloTest = { get save() { return save; }, set save(v) { save = v; draw(); }, get session() { return session; }, startRoad, startGauntlet, show, reroll };
})();
