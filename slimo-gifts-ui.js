'use strict';
// The gift box. Only the owner's account gets the button, and the server checks the account again for every gift.
// Every player who is signed in gets waiting gifts by themselves, in the menu or in the middle of the game. Loads after slimo-legend-ui.js.
globalThis.SlimoGiftsUI = (() => {
  const X = globalThis.SlimoGifts, GEAR = globalThis.SlimoGear, FLEET = globalThis.SlimoFleet, SAVE = globalThis.SlimoSave, KEEP = 'slimoGiftOpen', U = { to: '', k: 'coins', b: '', r: 4, u: 0, busy: false, players: [], wait: 0, sent: [] };
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; return n; }, button = (cls, text, run) => { const b = el('button', cls, text); b.type = 'button'; b.onclick = run; return b; }, num = n => Number(n || 0).toLocaleString('en');
  const items = GEAR.baseIds.map(id => ({ id, q: GEAR.bases[id], low: GEAR.bases[id].name.toLowerCase() })).sort((a, b) => b.q.minLevel - a.q.minLevel || a.q.name.localeCompare(b.q.name));
  const panel = el('div', 'overlay'); panel.id = 'giftOverlay'; panel.hidden = true; const box = el('section', 'modal wide'); box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-labelledby', 'giftTitle'); panel.append(box); document.body.append(panel);
  const title = el('h2', '', 'Gift a player'); title.id = 'giftTitle'; const who = el('div', 'gift-who'), find = el('input'), people = el('div', 'gift-people'), kinds = el('div', 'gift-kinds'), what = el('div', 'gift-what'), note = el('p', 'save-text'), past = el('div', 'gift-past'), go = button('primary', 'Send gift', send), acts = el('div', 'modal-actions'), shut = button('', 'Close', () => closeOverlay()), link = button('', 'Make a gift link', makeLink), linkBox = el('input'); linkBox.readOnly = true; linkBox.hidden = true; linkBox.setAttribute('aria-label', 'Gift link'); linkBox.onclick = () => linkBox.select();
  find.placeholder = 'Search a player name'; find.maxLength = 16; find.autocomplete = 'off'; find.autocapitalize = 'off'; find.spellcheck = false; find.setAttribute('aria-label', 'Player name'); note.setAttribute('role', 'status'); note.setAttribute('aria-live', 'polite'); who.append(el('h3', '', 'Who'), find, people); acts.append(shut, link, go); box.append(title, who, el('h3', '', 'What'), kinds, what, note, linkBox, acts, past);
  let typing = 0; find.oninput = () => { U.to = ''; clearTimeout(typing); typing = setTimeout(search, 250); draw(); };
  async function search() { const q = find.value.trim().toLowerCase(); try { const a = await slimoApi('admin/players?q=' + encodeURIComponent(q.replace(/[^a-z0-9_]/g, ''))); if (q !== find.value.trim().toLowerCase()) return; U.players = a.players; U.sent = a.sent; } catch (e) { note.textContent = e.message; } draw(); }
  const field = (label, input) => { const l = el('label', 'gift-field'); l.append(el('span', '', label), input); return l; };
  // The form below the kinds is only made again when another kind is picked, so typing is never interrupted.
  let amount = null, look = null, list = null, ship = null;
  function form() {
    what.replaceChildren(); amount = look = list = ship = null; if (X.MOST[U.k]) {
      amount = el('input'); amount.type = 'text'; amount.inputMode = 'numeric'; amount.value = { coins: '2,000,000', cores: '50', levels: '10' }[U.k]; amount.oninput = () => { const v = read(); amount.value = v ? num(v) : ''; draw(); }; what.append(field('How much (up to ' + num(X.MOST[U.k]) + ')', amount)); const quick = el('div', 'gift-kinds'); for (const n of { coins: [10000, 100000, 1000000, 2000000, 10000000], cores: [5, 25, 100, 500], levels: [1, 5, 10, 50] }[U.k]) quick.append(button('', n >= 1e6 ? n / 1e6 + 'M' : n >= 1e4 ? n / 1e3 + 'k' : num(n), () => { amount.value = num(n); draw(); })); what.append(quick);
    } else if (U.k === 'ship') { ship = el('select'); FLEET.sizes.forEach((s, i) => { if (!i) return; const o = el('option', '', s.name); o.value = i; ship.append(o); }); ship.value = FLEET.sizes.length - 1; ship.onchange = draw; what.append(field('Which ship', ship)); }
    else {
      look = el('input'); look.placeholder = 'Search ' + items.length + ' items'; look.autocomplete = 'off'; look.spellcheck = false; look.setAttribute('aria-label', 'Item name'); list = el('div', 'gift-items'); look.oninput = goods; const rar = el('select'); GEAR.rarities.forEach((q, i) => { const o = el('option', '', q.name); o.value = i; rar.append(o); }); rar.value = U.r; rar.onchange = () => { U.r = +rar.value; goods(); draw(); }; const up = el('select'); for (let i = 0; i <= GEAR.MAX_UP; i++) { const o = el('option', '', '+' + i); o.value = i; up.append(o); } up.value = U.u; up.onchange = () => { U.u = +up.value; draw(); }; const two = el('div', 'gift-two'); two.append(field('Rarity', rar), field('Upgrades', up)); what.append(look, list, two); goods();
    }
  }
  function goods() { const q = look.value.trim().toLowerCase(), found = items.filter(i => !q || i.low.includes(q) || (GEAR.slots[i.q.slot] || '').toLowerCase().includes(q)).slice(0, 24); list.replaceChildren(); if (!found.length) list.append(el('p', 'save-text', 'No item has that name.')); for (const i of found) { const b = button('gift-item' + (U.b === i.id ? ' on' : ''), '', () => { U.b = i.id; for (const n of list.children) n.classList.toggle('on', n === b); draw(); }), t = el('span'); t.append(el('b', '', i.q.name), el('i', '', GEAR.slots[i.q.slot] + ' · Lv. ' + i.q.minLevel)); b.append(globalThis.SlimoBag.picture({ b: i.id, r: Math.max(U.r, i.q.least) }), t); list.append(b); } }
  const read = () => Number((amount?.value || '').replace(/[^0-9]/g, '')) || 0;
  const made = () => U.k === 'item' ? U.b ? X.clean({ k: 'item', item: X.item(U.b, U.r, U.u) }) : null : U.k === 'ship' ? X.clean({ k: 'ship', s: +ship?.value }) : X.clean({ k: U.k, n: read() });
  function draw() {
    people.replaceChildren(); for (const p of U.players) { const b = button(U.to === p.name ? 'on' : '', '', () => { U.to = p.name; draw(); }); b.append(el('b', '', p.name), el('i', '', (p.on ? 'Online now · ' : 'Not signed in now · ') + (p.level ? 'Lv. ' + p.level + ' · ' + num(p.coins) + ' gold' : 'no save yet'))); people.append(b); } if (!U.players.length) people.append(el('p', 'save-text', find.value ? 'Nobody has that name.' : 'Players who signed in show up here.'));
    kinds.replaceChildren(...Object.entries(X.KINDS).map(([k, t]) => { const b = button(U.k === k ? 'on' : '', t, () => { if (U.k === k) return; U.k = k; form(); draw(); }); b.setAttribute('aria-pressed', String(U.k === k)); return b; }));
    const g = made(); go.disabled = U.busy || !U.to || !g; link.disabled = U.busy || !g; setText(go, U.to && g ? 'Send ' + X.name(g) + ' to ' + U.to : 'Send gift');
    past.replaceChildren(); if (U.sent.length) { past.append(el('h3', '', 'Last gifts')); for (const q of U.sent) { const g = X.clean(q.gift), row = el('div', 'gift-row'); row.append(el('span', '', q.to + ': ' + (g ? X.name(g) : '?')), el('i', '', q.taken ? 'Received' : 'Waiting')); past.append(row); } }
  }
  async function send() { const g = made(); if (!g || !U.to || U.busy) return; U.busy = true; draw(); try { await slimoApi('admin/gift', { username: U.to, gift: g }); { const at = U.players.find(q => q.name === U.to); note.textContent = X.name(g) + (at?.on ? ' is on the way to ' + U.to + '.' : ' is waiting for ' + U.to + '. It arrives when ' + U.to + ' signs in.'); } playSound('coin'); await search(); void collect(true); } catch (e) { note.textContent = e.message; } U.busy = false; draw(); }
  // A link for somebody who is not signed in, or has no account at all. Whoever opens it first gets the gift.
  async function makeLink() {
    const g = made(); if (!g || U.busy) return; U.busy = true; draw(); try { const { code } = await slimoApi('admin/gift', { link: true, gift: g }), url = 'https://slimo-ten.vercel.app/?gift=' + code; linkBox.value = url; linkBox.hidden = false; let copied = false; try { await navigator.clipboard.writeText(url); copied = true; } catch {} note.textContent = 'Gift link for ' + X.name(g) + (copied ? ' copied. ' : ' made. ') + 'Send it to one player: it works once.'; if (navigator.share && document.body.clientWidth < 1000) navigator.share({ title: 'A gift in Slimo', text: 'I sent you ' + X.name(g) + ' in Slimo!', url }).catch(() => {}); await search(); } catch (e) { note.textContent = e.message; } U.busy = false; draw();
  }
  function open() { if (!slimoAccount?.owner) return; note.textContent = ''; if (!what.childElementCount) form(); draw(); openOverlay('giftOverlay'); void search(); }

  // ------------------------------------------------------------ what somebody gave you
  function give(g) {
    const s = SAVE.get(), LAND = globalThis.SlimoLand; let news = X.name(g); if (g.k === 'item') globalThis.SlimoBag.found(g.item); else { const fresh = X.apply(s, g); if (!fresh) { s.coins += FLEET.sizes[g.s].price || 0; news = num(FLEET.sizes[g.s].price || 0) + ' gold, because you have that ship'; } SAVE.store(); LAND?.refresh?.(); LAND?.tellHero?.(); }
    if (mode !== 'lobby') callout('A gift!', news, 3); toast('A gift from the maker of Slimo: ' + news + '.'); setTimeout(() => playSound('chestopen'), 60);
  }
  // Taken from the server first, written down here, then put into the save: so it is never lost and never comes twice.
  function finish() { let left = null; try { left = JSON.parse(localStorage.getItem(KEEP) || 'null'); } catch {} if (!left) return; try { localStorage.removeItem(KEEP); } catch {} if (left.user === slimoAccount?.username) { const g = X.clean(left.gift); if (g) give(g); } }
  async function collect(force = false) {
    const LEG = globalThis.SlimoLegendUI; if (U.taking || !slimoAccount?.username || LEG?.C.state !== 'ok' || globalThis.SlimoCinema?.on || !force && !U.wait) return; U.taking = true;
    try { finish(); const { gifts } = await slimoApi('gifts'); for (const id of gifts) { const { gift } = await slimoApi('gifts/take', { id }); try { localStorage.setItem(KEEP, JSON.stringify({ user: slimoAccount.username, gift })); } catch {} const g = X.clean(gift); try { localStorage.removeItem(KEEP); } catch {} if (g) give(g); } U.wait = 0; if (gifts.length) void LEG.cloud(); } catch { /* the next round asks again */ } finally { U.taking = false; }
  }
  // A gift link: kept until it has worked. With an account it waits until your save is settled, so choosing a save cannot lose it.
  const CODE = 'slimoGiftCode', codeIn = text => String(text || '').match(/[?&]gift=([a-f0-9]{20})(?![a-f0-9])/)?.[1] || '', wait = c => { try { localStorage.setItem(CODE, c); } catch { U.code = c; } }, mine = () => { try { return localStorage.getItem(CODE) || U.code || ''; } catch { return U.code || ''; } }, forget = () => { U.code = ''; try { localStorage.removeItem(CODE); } catch {} };
  { const c = codeIn(location.search); if (c) { wait(c); try { history.replaceState(null, '', location.pathname + location.hash); } catch {} } } let born = performance.now();
  async function redeem() {
    const code = mine(); if (!code || U.taking || document.hidden || globalThis.SlimoCinema?.on || performance.now() - born < 5000 || slimoAccount?.username && globalThis.SlimoLegendUI?.C.state !== 'ok') return; U.taking = true;
    try { const { gift } = await slimoApi('gifts/open', { code }); forget(); const g = X.clean(gift); if (g) give(g); } catch (e) { if (/already opened|not a gift link/.test(e.message)) { forget(); toast(e.message); } } finally { U.taking = false; }
  }
  setInterval(redeem, 2500); const paste = text => { const c = codeIn(text); if (!c) return false; wait(c); born = -1e9; void redeem(); return true; };
  // The list of friends is asked for every five seconds and says how many gifts are waiting.
  const waiting = n => { U.wait = n | 0; if (U.wait) void collect(); };
  const entries = [button('screen-btn gift-open', '', open), button('gift-open', 'Gift a player', open)]; entries[0].title = 'Gift a player'; entries[0].setAttribute('aria-label', 'Gift a player'); entries[0].innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 11h16v9H4zM3 7.500h18V11H3zM12 7.500V20M12 7.500C9 7.500 7 6.300 7.600 4.700 8.300 3 11.300 4 12 7.500c.7-3.500 3.700-4.500 4.400-2.800C17 6.300 15 7.500 12 7.500"/></svg>'; $('homeSettings').before(entries[0]); document.querySelector('#setOverlay .modal-actions').prepend(entries[1]);
  const account = p => { for (const b of entries) b.hidden = !p?.owner; if (!p?.owner && !panel.hidden) closeOverlay(); }; account(typeof slimoAccount === 'undefined' ? null : slimoAccount);
  return { open, account, waiting, collect, give, paste, U, X };
})();
