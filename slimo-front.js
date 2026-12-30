'use strict';
// The front door: what the main menu says and offers, the chicken beside your slime, and invitations by link.
// A link ends in #w=CODE. Who opens it stands in that friend's world as soon as they tap once. Loads after slimo-land.js.
globalThis.SlimoFront = (() => {
  const $ = id => document.getElementById(id), LAND = globalThis.SlimoLand, NET = globalThis.SlimoRealmNet, HOME = 'https://slimo-ten.vercel.app/', clean = s => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  // ------------------------------------------------------------ links
  const linkOf = code => { const own = /^https?:$/.test(location.protocol) && /\./.test(location.hostname) && !/^[\d.]+$/.test(location.hostname); return (own ? location.origin + '/' : HOME) + '#w=' + clean(code); }; // From the app too, a friend gets an address that opens in any browser.
  const codeIn = text => { const m = /[#&?]w=([A-Za-z0-9]{4,8})\b/.exec(String(text || '')); return m ? clean(m[1]) : ''; };
  let guest = codeIn(location.hash);
  function forget() { guest = ''; if (codeIn(location.hash)) history.replaceState(null, '', location.pathname + location.search); drawHome(); }
  async function send() { const url = linkOf(NET.code), text = 'Come and play Slimo with me!'; if (navigator.share && matchMedia('(pointer:coarse)').matches) { try { await navigator.share({ title: 'Slimo', text, url }); return; } catch (e) { if (e.name === 'AbortError') return; } } try { await navigator.clipboard.writeText(url); toast('Link copied. Send it to your friend.'); } catch { toast(url); } }
  // Opens the world if it is not open yet, then hands the link on. Asked for in the menu, it waits until you stand in your world.
  let wanted = false; async function invite() { if (mode !== 'public' || !NET.room) { wanted = true; $('goWorld').click(); return; } try { if (!NET.code) await NET.invite(); await send(); } catch (e) { toast(e.message); } }
  // ------------------------------------------------------------ the menu
  const more = on => { $('homeView').classList.toggle('more', on); $('goMore').setAttribute('aria-expanded', String(on)); }, friends = on => { $('homeView').classList.toggle('friends', on); $('goFriends').setAttribute('aria-expanded', String(on)); if (on) more(false); };
  function drawHome() { const h = globalThis.SlimoSave.get().world, fresh = !h.kills; $('homeHook').hidden = !fresh && !guest; $('homeHook').firstElementChild.textContent = guest ? 'A friend is waiting for you.' : 'They stole your chicken.'; $('homeHook').lastElementChild.textContent = guest ? 'Tap once and you stand next to them.' : 'Slap everyone until you get it back.'; $('goWorld').firstElementChild.textContent = guest ? 'Join your friend' : fresh ? 'Play' : 'Continue'; $('goWorld').querySelector('span').textContent = guest ? 'World ' + guest : fresh ? 'Free, nothing to install' : ''; $('worldStatus').hidden = !!guest || fresh; }
  $('goMore').onclick = () => { playSound('ui'); friends(false); more(!$('homeView').classList.contains('more')); }; $('goFriends').onclick = () => { playSound('ui'); friends(!$('homeView').classList.contains('friends')); };
  $('friendInvite').onclick = () => { friends(false); void invite(); }; $('inviteCopy').onclick = () => void send();
  { const go = $('goWorld').onclick, form = $('joinWorldForm').onsubmit; $('goWorld').onclick = e => { if (!guest) return go(e); $('worldCode').value = guest; forget(); form(new Event('submit')); }; $('joinWorldForm').onsubmit = e => { const c = codeIn($('worldCode').value); if (c) $('worldCode').value = c; form(e); }; $('worldCode').removeAttribute('maxlength'); }
  addEventListener('hashchange', () => { const c = codeIn(location.hash); if (!c) return; guest = c; if (mode === 'lobby') drawHome(); else toast('Go to the main menu to join your friend.'); });
  // ------------------------------------------------------------ your chicken on the beach
  let time = 0, look = 0; function scene(dt) {
    const M = globalThis.SlimoModels, H = globalThis.SlimoHome.spot; if (!M?.has('star-hen')) return; M.begin(); if (!M.ready('star-hen')) { M.want('star-hen'); return; } time += settings.reduced ? 0 : Math.min(.1, dt);
    const S = Math.sin(H.turn), C = Math.cos(H.turn), at = (x, z) => [H.x + x * C + z * S, H.z + z * C - x * S], q = time % 11, bell = (a, b) => q > a && q < b ? Math.sin((q - a) / (b - a) * Math.PI) : 0, step = q > 6.2 && q < 7.4 ? (q - 6.2) / 1.2 : q >= 7.4 && q < 9.4 ? 1 : q >= 9.4 && q < 10.6 ? 1 - (q - 9.4) / 1.2 : 0, going = q > 6.2 && q < 7.4 || q > 9.4 && q < 10.6, up = camera.aspect < 1, side = up ? 1 : -1, [x, z] = up ? at(1.02 + step * .22, 1.35 + step * .2) : at(-1.78 - step * .55, .55 + step * .3); look += ((q > 3.8 && q < 5.6 ? -side : 0) - look) * Math.min(1, dt * 5);
    M.draw('star-hen', { x, y: 0, z, yaw: H.turn - .45 * side + (going ? (q < 8 ? 1.1 : -1.5) * side : 0), s: .92, tall: 1, wide: 1 }, M.calm({ t: time, id: 1, g: going ? 1 : 0, p: time * 9, nod: Math.max(bell(1.2, 1.7), bell(1.8, 2.3), bell(7.8, 8.4), bell(8.5, 9.0)) * 1.05, look, tilt: bell(3.9, 5.5) * .3, beak: bell(5.0, 5.3) }), { house: scene0(), camera, near: true });
  }
  const scene0 = () => fighters[0].root.parent;
  // Once a frame, wherever you are.
  function frame() { if (wanted && mode === 'public' && NET.room && publicRoom.id && !globalThis.SlimoCinema?.on && !LAND.busy) { wanted = false; void invite(); } }
  drawHome(); return Object.freeze({ linkOf, codeIn, scene, frame, invite, drawHome, get guest() { return guest; } });
})();
