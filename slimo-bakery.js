'use strict';
// What Mama Bun sells. Food and drinks last ten minutes, one of each at a time, and add up. A cupcake waits in your pocket
// and picks you up when you fall. Rules only: the browser, the save and the world all read this. Loads before slimo-solo.js.
globalThis.SlimoBakery = (() => {
  // life, might, coins, xp, crit, haste, guard and pace are shares. regen: share of your health a second. zap: Nova energy a second. reach: metres.
  const food = {
    bun: { name: 'Honey Bun', text: '+25% health', life: .25, art: 'bun', c: '#e9a94f' }, pie: { name: 'Spicy Pie', text: '+15% damage', might: .15, art: 'pie', c: '#ff6b4a' }, cookie: { name: 'Lucky Cookie', text: '+30% coins', coins: .3, art: 'cookie', c: '#d99a56' },
    pretzel: { name: 'Hard Pretzel', text: 'Take 20% less damage', guard: .2, art: 'pretzel', c: '#b5703a' }, tart: { name: 'Brainy Tart', text: '+30% XP', xp: .3, art: 'tart', c: '#8fd0ff' }, donut: { name: 'Critical Donut', text: '+15% critical hits', crit: .15, art: 'donut', c: '#ff94bf' },
    muffin: { name: 'Magnet Muffin', text: 'Coins and gear fly to you from far away', reach: 11, art: 'muffin', c: '#c39bff' }, feast: { name: 'Royal Cake', text: '+15% health, damage, coins and XP', life: .15, might: .15, coins: .15, xp: .15, cost: 3, art: 'cake', c: '#ffd257' }
  }, drink = {
    juice: { name: 'Berry Juice', text: 'Heals you a little all the time', regen: .012, art: 'cup', c: '#e0527a' }, cocoa: { name: 'Hot Cocoa', text: 'Skills recharge 20% faster', haste: .2, art: 'mug', c: '#9a6240' }, fizz: { name: 'Lemon Fizz', text: 'Nova fills up by itself', zap: 2.4, art: 'cup', c: '#ffe04a' }, coffee: { name: 'Turbo Coffee', text: 'Move 14% faster', pace: .14, art: 'mug', c: '#5f3b28' }
  }, CAKES = 3, TIME = 600;
  const list = kind => kind === 'drink' ? drink : kind === 'meal' ? food : {}, is = (kind, id) => typeof id === 'string' && Object.hasOwn(list(kind), id), find = id => is('meal', id) ? food[id] : is('drink', id) ? drink[id] : null;
  const taste = (hero, what) => (is('meal', hero.meal) ? food[hero.meal][what] || 0 : 0) + (is('drink', hero.drink) ? drink[hero.drink][what] || 0 : 0);
  const base = level => Math.round((30 + level * 14) / 10) * 10, cost = (id, level) => Math.round(base(level) * (find(id)?.cost || 1) * (is('drink', id) ? .8 : 1) / 10) * 10, cakeCost = level => base(level) * 2, day = ms => Math.floor(ms / 864e5);
  // Small drawings, in the same thick ink as the rest.
  const INK = 'stroke="#17303a" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"', ART = {
    bun: c => `<path d="M5 28C3 12 14 7 24 7S45 12 43 28C43 38 5 38 5 28Z" fill="${c}" ${INK}/><path d="M15 15C20 20 20 26 17 31M27 12C32 18 32 26 29 33" fill="none" stroke="#fff2c8" stroke-width="3.6" stroke-linecap="round"/>`,
    pie: c => `<path d="M6 23H42L37 39H11Z" fill="#d99a56" ${INK}/><path d="M4 23C6 9 42 9 44 23Z" fill="${c}" ${INK}/><path d="M12 21L22 13M20 22L31 13M29 22L37 16" stroke="#ffe2a8" stroke-width="3.4" stroke-linecap="round"/>`,
    cookie: c => `<path d="M40 14C35 16 33 12 34 7C16 1 4 14 6 26C8 44 34 47 42 30C43 24 43 18 40 14Z" fill="${c}" ${INK}/><g fill="#5f3b28"><circle cx="18" cy="17" r="3.2"/><circle cx="30" cy="22" r="3.2"/><circle cx="16" cy="30" r="3.2"/><circle cx="27" cy="34" r="3.2"/></g>`,
    pretzel: c => `<path d="M12 39C4 22 8 9 17 9C26 9 27 22 24 27C21 22 22 9 31 9S44 22 36 39M12 39L30 24M36 39L18 24" fill="none" stroke="#17303a" stroke-width="10.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 39C4 22 8 9 17 9C26 9 27 22 24 27C21 22 22 9 31 9S44 22 36 39M12 39L30 24M36 39L18 24" fill="none" stroke="${c}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>`,
    tart: c => `<path d="M7 24H41L36 38H12Z" fill="#e6b469" ${INK}/><path d="M5 24C8 14 40 14 43 24Z" fill="#fff2d8" ${INK}/><g fill="${c}" ${INK}><circle cx="16" cy="15" r="6"/><circle cx="32" cy="15" r="6"/><circle cx="24" cy="10" r="6"/></g>`,
    donut: c => `<circle cx="24" cy="24" r="18.5" fill="#e6b469" ${INK}/><path d="M24 7C35 7 41 15 41 23C39 29 36 25 33 30C30 35 26 31 23 34C18 36 16 30 12 30C8 28 6 24 7 20C9 12 16 7 24 7Z" fill="${c}"/><circle cx="24" cy="23" r="6" fill="#24606a" ${INK}/><path d="M14 16L17 14M31 13L34 15M33 24L36 23M14 25L16 27" stroke="#fff" stroke-width="3" stroke-linecap="round"/>`,
    muffin: c => `<path d="M11 25H37L33 41H15Z" fill="#ffd257" ${INK}/><path d="M8 26C2 16 14 14 15 10C18 3 31 3 33 10C35 14 46 16 40 26Z" fill="${c}" ${INK}/><path d="M19 28L20 39M28 28L27 39" stroke="#17303a" stroke-width="2"/><circle cx="20" cy="15" r="2.4" fill="#fff"/><circle cx="29" cy="19" r="2.4" fill="#fff"/>`,
    cake: c => `<path d="M6 26H42V41H6Z" fill="#fff2d8" ${INK}/><path d="M12 14H36V26H12Z" fill="#ff94bf" ${INK}/><path d="M6 27C10 34 14 26 18 31C22 36 27 26 31 31C35 35 39 28 42 27" fill="${c}" ${INK}/><path d="M16 14L15 5L20 9L24 3L28 9L33 5L32 14Z" fill="${c}" ${INK}/>`,
    cup: c => `<path d="M11 14H37L33 42H15Z" fill="#eefaff" ${INK}/><path d="M13.500 23H34.500L32 39.500H16Z" fill="${c}"/><path d="M27 14L32 3L38 5" fill="none" ${INK}/><circle cx="21" cy="30" r="2" fill="#fff"/><circle cx="27" cy="26" r="1.700" fill="#fff"/>`,
    mug: c => `<path d="M35 20C46 18 46 34 34 33" fill="none" ${INK} stroke-width="4"/><path d="M8 16H36V34C36 43 8 43 8 34Z" fill="#ff7a6b" ${INK}/><ellipse cx="22" cy="17" rx="14" ry="4.600" fill="${c}" ${INK}/><path d="M17 10C15 7 19 6 17 3M26 10C24 7 28 6 26 3" fill="none" stroke="#fff" stroke-width="2.600" stroke-linecap="round"/>`,
    cupcake: () => `<path d="M12 26H36L32 42H16Z" fill="#57b8ff" ${INK}/><path d="M9 27C5 19 14 18 16 15C17 9 31 9 32 15C34 18 43 19 39 27Z" fill="#fff" ${INK}/><circle cx="24" cy="7" r="4.500" fill="#ff5a5a" ${INK}/><path d="M24 24C18 21 20 17 24 19C28 17 30 21 24 24Z" fill="#ff5a5a"/>`
  }, picture = id => { const q = find(id), a = id === 'cupcake' ? ART.cupcake() : q ? ART[q.art](q.c) : ''; return 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 48 48">' + a + '</svg>'); };
  return Object.freeze({ food, drink, is, find, taste, cost, cakeCost, day, picture, CAKES, TIME });
})();
