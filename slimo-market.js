'use strict';
// The big trade between the two cities: prices that move, orders that are not like the others, what you are called as a trader and what
// that is worth, caravans you send out, and the letters from Saffra. Pure rules: the browser and the Worker both run this file.
// Orders and the cart: slimo-trade.js. Pictures and pages: slimo-market-ui.js. Loads before slimo-trade.js.
globalThis.SlimoMarket = (() => {
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, hash = s => { let n = 2166136261; for (const c of s) n = Math.imul(n ^ c.charCodeAt(0), 16777619); return n >>> 0; }, unit = s => { let n = hash(s); n = Math.imul(n ^ n >>> 15, 2246822519); return ((n ^ n >>> 13) >>> 0) / 4294967296; };
  // ------------------------------------------------------------ prices
  // Every thing has its own slow wave and a small quick one, and each time one thing is wanted by everybody. 1 is the usual price.
  function price(good, slot) { const a = unit(good + 'a') * 6.283, b = unit(good + 'b') * 6.283, w = .10 + unit(good + 'w') * .16; return clamp(1 + .24 * Math.sin(slot * w + a) + .11 * Math.sin(slot * w * 3.7 + b) + (unit(good + slot) - .5) * .08, .68, 1.38); }
  const wanted = (slot, goods) => goods[Math.floor(unit('wanted' + slot) * goods.length)], WANTED = 1.4;
  // ------------------------------------------------------------ orders that are not like the others
  // times: what they pay more. Everything else about them is told to the cart (slimo-trade.js).
  const rare = {
    express: { name: 'Express', times: 1.8, text: 'Before the time is up, or it pays like any other.', color: 0x6fd0ff },
    glass: { name: 'Breaks easily', times: 2.1, text: 'What falls is broken. Slowly round the corners.', color: 0xd8b8ff },
    heavy: { name: 'Very heavy', times: 2.0, text: 'One piece. It has its own opinion about hills.', color: 0xffb070, goods: [['piano', 'The mayor’s piano', 0x4a2c24], ['statue', 'A statue of somebody', 0xd8d4c8], ['bigcake', 'A cake with five floors', 0xffb8d0]] },
    guarded: { name: 'Everybody wants it', times: 2.5, text: 'Robbers know about it. They always know.', color: 0xffd45c, goods: [['chest', 'A chest without a key', 0xe8b040], ['egg', 'Somebody’s egg', 0x9fe0c8]] }
  }, rareGoods = Object.values(rare).flatMap(q => q.goods || []);
  // ------------------------------------------------------------ what they call you
  const ranks = [
    { name: 'Box Carrier', need: 0 }, { name: 'Errand Slime', need: 18, gain: 'Special orders on the boards' }, { name: 'Porter', need: 55, gain: 'Your first caravan' }, { name: 'Cart Puller', need: 120, gain: 'One more order on every board' }, { name: 'Road Merchant', need: 230, gain: 'A second caravan' },
    { name: 'Harbour Merchant', need: 400, gain: 'Special orders come twice as often' }, { name: 'Two-City Trader', need: 700, gain: 'A third caravan' }, { name: 'Master Of Caravans', need: 1200, gain: 'Caravans lose half as much' }, { name: 'Friend Of The Lamps', need: 2000, gain: 'A fourth caravan' }, { name: 'Keeper Of The Scales', need: 3500, gain: 'Everything pays a third more' }
  ], RAISE = .03, rankOf = pts => { let r = 0; while (r + 1 < ranks.length && pts >= ranks[r + 1].need) r++; return r; }, bonus = r => r >= 9 ? .34 : r * RAISE, caravans = r => [2, 4, 6, 8].filter(n => r >= n).length;
  // One trip: packages, and more for a long way, for pulling it yourself and for the special ones.
  const points = q => Math.max(1, Math.round(q.n * (.7 + Math.min(2.2, (q.long || 0) / 420)) * (q.double ? 1.4 : 1) * (q.rare ? 2 : 1) * (q.whole ? 1.1 : 1) * (q.n > 8 ? Math.sqrt(8 / q.n) * 1.15 : 1)));
  // ------------------------------------------------------------ caravans
  const trips = [{ id: 'short', name: 'Round the corner', time: 20, n: 6, loss: .10 }, { id: 'long', name: 'Two days there and back', time: 120, n: 16, loss: .16 }, { id: 'far', name: 'To where the map ends', time: 480, n: 34, loss: .22 }];
  const wage = (t, level, guard) => Math.round(t.n * (5 + level * 1.5) * (guard ? 1.45 : 1) / 5) * 5, worth = level => 13 + level * 3.9;
  // What comes home. Decided when it leaves, so nobody can wait for better luck: seed is the time it left.
  function home(c, r = 0) { const t = trips.find(q => q.id === c.t) || trips[0], loss = t.loss * (c.guard ? .3 : 1) * (r >= 7 ? .5 : 1), out = { n: 0, of: t.n, coins: 0, gift: 0, note: '' }; for (let i = 0; i < t.n; i++) if (unit(c.at + ':' + i) > loss) out.n++; out.coins = Math.round(out.n * worth(c.level) * price(c.good, c.slot) * (1 + bonus(r))); out.gift = unit(c.at + 'g') < [.08, .3, .75][trips.indexOf(t)] ? 1 : 0; out.note = notes[Math.floor(unit(c.at + 'n') * notes.length)]; return out; }
  const notes = ['A bridge was closed. We carried the cart over. Then the bridge was open.', 'Met a bear. He was nice. He is fatter now.', 'We took the short way. It was not the short way.', 'It rained soup. Do not ask.', 'Somebody sang the whole time. Nobody says who.', 'Two wheels came off. Not at the same time, which was worse.', 'We were robbed by somebody very polite.', 'Found your hat. Then lost it again. Sorry about the hat.', 'All well. Too well. We are worried.', 'We slept in a tree. The tree walked. We are late.'];
  // ------------------------------------------------------------ the letters. One for every step up. They are the story of the second city.
  const letters = [
    { from: 'The Trading House', title: 'Welcome', text: 'Dear Box Carrier. You have two hands, or something like hands. That is all we need. Pull slowly round the corners. Welcome to the trade.' },
    { from: 'Zafira, Saffra', title: 'From very far away', text: 'I keep the trading post in a city you do not know. A box of yours came to me by mistake. It was packed well. Nobody packs well any more. Who are you?' },
    { from: 'Zafira, Saffra', title: 'About the lamps', text: 'You asked why we are called the city of lamps. We light one for every ship that has not come home. There are four thousand lamps. We are very bright at night. It is not as nice as it sounds.' },
    { from: 'Zafira, Saffra', title: 'The old road', text: 'My grandmother said our two cities were one road once, with water in the middle. Every morning a ship left here, and every morning one left there, and in the middle they waved. Then one morning nobody waved back.' },
    { from: 'Zafira, Saffra', title: 'What the rat bought', text: 'I looked in the old books. The last customer from your side bought all the sails we had. He paid in cheese. He was small and he had a tail. Do you know anybody like that?' },
    { from: 'The Harbour Master', title: 'I found it', text: 'Under the third board of my pier there is a bell. It has the sign of Saffra on it. I think it was rung when a ship came in. I have cleaned it. I did not ring it. It did not feel right to ring it alone.' },
    { from: 'Zafira, Saffra', title: 'You came', text: 'I put out one lamp today. You will not believe how loud people can be over one lamp. The baker cried. The baker never cries, it is bad for the bread.' },
    { from: 'Zafira, Saffra', title: 'Two hundred', text: 'Two hundred lamps are out. The street of the potters is dark at night, and children come to see the stars from there. They had never seen so many. They ask who switched them on.' },
    { from: 'Zafira, Saffra', title: 'The middle', text: 'Yesterday our ship and your ship met in the middle. Somebody waved. Then somebody waved back. The captain wrote it in his book three times, so that it stays true.' },
    { from: 'Both cities', title: 'The last lamp', text: 'We left one lamp burning. Not for a ship that is lost. For the one that is coming. It is at the end of the pier, and the bell from your side hangs next to it. You ring it. You have carried everything else.' }
  ];
  const clean = raw => { const n = (v, max = 1e7) => Math.floor(clamp(Number(v) || 0, 0, max)); return { pts: n(raw?.pts ?? Math.round(n(raw?.packs) * 1.1)), rare: n(raw?.rare), sent: n(raw?.sent), read: n(raw?.read, letters.length), cv: (Array.isArray(raw?.cv) ? raw.cv : []).slice(0, 4).filter(c => c && trips.some(t => t.id === c.t) && Number.isFinite(c.at)).map(c => ({ t: c.t, good: String(c.good).slice(0, 14), at: Math.floor(c.at), level: n(c.level, 90) || 1, guard: c.guard ? 1 : 0, slot: n(c.slot, 1e9) })) }; };
  return Object.freeze({ price, wanted, WANTED, rare, rareGoods, ranks, rankOf, bonus, caravans, points, trips, wage, worth, home, letters, clean, unit });
})();
