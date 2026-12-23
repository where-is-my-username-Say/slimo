'use strict';
// Two things that belong together become one new thing with a name of its own. Which pairs, what comes out, and the riddle in the
// book of finds. How they look: slimo-recipe-armory.js. Loads before slimo-gear.js.
globalThis.SlimoRecipes = (() => {
  const Q = (id, slot, name, a, b, hint, text, extra = {}) => ({ id, slot, name, a, b, hint, text, ...extra });
  const list = [
    Q('breakfast', 'weapon', 'Full Breakfast', 'pan', 'baguette', 'What the cook wants before anybody is awake.', 'Two eggs, one loaf, no mercy.'),
    Q('buzzcutlass', 'weapon', 'Buccaneer Bee', 'cutlass', 'stinger', 'A pirate and a bee agree on one thing: it has to be sharp.', 'Yellow, black and wanted in every port.', { reach: .5 }),
    Q('sourfish', 'weapon', 'The Sour Fish', 'candycane', 'smackerel', 'Something from the sweet shop meets something from the harbour.', 'Tastes terrible. Works very well.'),
    Q('harvestmoon', 'weapon', 'Harvest Moon', 'scythe', 'waraxe', 'One cuts corn, one cuts shields. Both are round at the top.', 'Shines brightest in autumn.', { reach: .6 }),
    Q('steamfang', 'weapon', 'Steamfang', 'frostfang', 'emberbrand', 'Put the coldest fang beside the hottest brand and listen to it hiss.', 'One side burns, the other side freezes.'),
    Q('moonneedle', 'weapon', 'Moon Needle', 'katana', 'rapier', 'The thinnest blade wants a piece of the night.', 'You only see it when it is already over.', { reach: .8, crit: .14 }),
    Q('powerchord', 'weapon', 'Power Chord', 'guitar', 'chainsaw', 'Two very loud things, played at the same time.', 'It goes up to eleven. Then it cuts.'),
    Q('mountainbreaker', 'weapon', 'Mountain Breaker', 'colossus', 'warhammer', 'The giant lost his toothpick. Give him something to hit it with.', 'Leaves no mountain behind.', { reach: .8 }),
    Q('eclipse', 'weapon', 'Eclipse', 'sunsabre', 'moonslab', 'They meet in the sky once in many years.', 'Day on one side, night on the other.', { crit: .08 }),
    Q('thunderfall', 'weapon', 'Thunderfall', 'odachi', 'starblade', 'A storm so big that a star fell into it.', 'The sky does not forget where you point it.', { crit: .08, reach: .5 }),
    Q('lastevening', 'weapon', 'The Last Evening', 'voidreaver', 'dawnbreaker', 'Where the void ends, morning starts.', 'Half of it has never seen the sun.', { crit: .05 }),
    Q('worldforge', 'weapon', 'World Forge', 'worldender', 'magmahammer', 'One ends worlds. The other could make a new one.', 'Still warm from the last world.'),
    Q('sirshell', 'shield', 'Sir Shell', 'turtle', 'kite', 'A knight asks an animal to stand in front of him.', 'The turtle was made a knight. It is very proud.', { block: .11 }),
    Q('flyinghive', 'shield', 'The Flying Hive', 'wheel', 'honeycomb', 'Steer a ship that is full of bees.', 'Turn it left and they fly left.', { block: .09 }),
    Q('rainbowsun', 'shield', 'Rainbow Sun', 'aegis', 'sunguard', 'Hold a crystal up to the light.', 'Every colour there is, and one nobody has named.', { block: .15 }),
    Q('winterclock', 'shield', 'Winter Clock', 'snowflake', 'clockface', 'It is always the same time in the coldest place.', 'Five to spring.', { block: .12, haste: .05 }),
    Q('festivalcone', 'helm', 'Festival Cone', 'conehat', 'flowerband', 'Road work, but it is spring.', 'Drive slowly, there are flowers.', { greed: .1 }),
    Q('piratekinghat', 'helm', 'Pirate King’s Hat', 'tricorn', 'goldcrown', 'A captain found the thing every captain looks for.', 'He took the crown and kept the hat.', { greed: .2 }),
    Q('crystaldragon', 'helm', 'Crystal Dragon', 'crystalhelm', 'dragonhelm', 'It hatched deep under the glowing mine.', 'It breathes light instead of fire.', { might: .06, haste: .05 }),
    Q('spellknight', 'helm', 'Spell Knight', 'knighthelm', 'witchhat', 'He could not decide between the sword and the broom.', 'Visor down, hat on.', { haste: .06 }),
    Q('ironbarrel', 'armor', 'Iron Barrel', 'barrel', 'chain', 'Wear the cellar, but make it safe.', 'Empty barrels are loud. This one is not empty.', { guard: .02 }),
    Q('blacktieronin', 'armor', 'Black Tie Ronin', 'tuxedo', 'samuraiplate', 'Dinner is at eight. The duel is at nine.', 'Always overdressed, never late.', { crit: .07 }),
    Q('stardragon', 'armor', 'Dragon of the Stars', 'dragonplate', 'galaxycoat', 'Its scales are gone. You can see right through to the sky.', 'Every scale is a small night.', { might: .1 }),
    Q('greatmachine', 'armor', 'The Great Machine', 'robotsuit', 'brasssuit', 'The new one and the old one, back to back.', 'Two hundred years of screws.', { haste: .07 }),
    // The giant island.
    Q('fishsoup', 'weapon', 'Soup Of The Seven Seas', 'theladle', 'anchorblade', 'The cook and the captain argue about dinner. Both are right.', 'Stir once, sink twice.', { reach: .9, crit: .15, might: .06 }),
    Q('dutchoven', 'shield', 'The Flying Oven', 'potlidgreat', 'bowshield', 'A ship that is always warm inside, and a lid that wants to travel.', 'Bread is ready when you see land.', { block: .27 }),
    Q('crowsnest', 'helm', 'The Real Crow’s Nest', 'crowhat', 'mastcrown', 'Every mast has a place for them. Now somebody lives in it.', 'Three of them. They all want the top bunk.', { might: .10, crit: .09, life: 140 }),
    Q('bisque', 'armor', 'Crab Bisque', 'cauldronplate', 'crabplate', 'He should not have walked past the kitchen.', 'Still snaps when it is hot.', { guard: .07, might: .06, life: 260 }),
    Q('coldsting', 'weapon', 'The Cold Sting', 'whitescepter', 'royalsting', 'Two queens meet. Neither of them says hello first.', 'It hurts, and then it does not, and that is worse.', { reach: 1.2, crit: .19, might: .08 }),
    Q('tworoyals', 'shield', 'Window With Frost', 'throneback', 'hallwindow', 'Put a window into the back of a chair nobody may sit in.', 'You can see winter through it, and summer behind that.', { block: .33 }),
    Q('beestag', 'helm', 'The Hive Stag', 'staghelm', 'hivecrown', 'Something with antlers lay down in the clover and slept too long.', 'They have moved in. He does not mind.', { might: .15, crit: .08, haste: .05 }),
    Q('snowbear', 'armor', 'Snow Bear', 'saltplate', 'bearhide', 'What the bear wears when he goes to the white place.', 'Very soft. Very hard under that.', { guard: .09, might: .07, life: 420 }),
    Q('sunbrush', 'weapon', 'Painter Of Mornings', 'dawnspur', 'fireworkstaff', 'One of them wakes the sun. The other one celebrates it.', 'It paints a morning. It paints it on people.', { reach: 1.2, crit: .23, might: .10 }),
    Q('moonfan', 'shield', 'Moon With Feathers', 'tailfan', 'papermoon', 'Hang the moon where everybody can admire it.', 'It is night behind it and morning in front.', { block: .37 }),
    Q('dragoncomb', 'helm', 'The Loud Dragon', 'redcomb', 'dragonmask', 'Give the dragon a reason to shout.', 'He does not need to be woken. He needs to be stopped.', { might: .19, crit: .09, haste: .06 }),
    Q('thorngarden', 'armor', 'Garden Of No Hugs', 'cactusplate', 'koiplate', 'A fish asks a cactus how it keeps its peace.', 'Water inside. Needles outside. Very quiet.', { guard: .105, might: .08, life: 560 }),
    Q('firststorm', 'weapon', 'The First Storm', 'tuskblade', 'ageblade', 'What was here before the thunder, and what was here before that.', 'It does not swing. The sky moves.', { reach: 1.3, crit: .29, might: .13 }),
    Q('drumgate', 'shield', 'The Gate That Beats', 'firstdrum', 'templedoor', 'Knock on the oldest door with the oldest drum.', 'Something behind it knocks back.', { block: .43 }),
    Q('stormtemple', 'helm', 'Temple In The Clouds', 'cloudears', 'pyramidcrown', 'Four steps up. Then a little more up.', 'It rains on the top floor. Only there.', { might: .23, crit: .10, haste: .08 }),
    Q('sleepingjungle', 'armor', 'The Sleeping Jungle', 'jaguarhide', 'mossplate', 'The cat lay down in the moss. The moss did not mind.', 'Soft. Until it opens one eye.', { guard: .125, might: .12, life: 800 })
  ], byId = Object.fromEntries(list.map(q => [q.id, q])), key = (a, b) => [a, b].sort().join('+'), pairs = Object.fromEntries(list.map(q => [key(q.a, q.b), q]));
  // Both parents give what they have: their effect, and a place in both of their sets.
  function bases(all) {
    const out = {}; for (const q of list) { const a = all[q.a], b = all[q.b], { id, slot, name, text } = q, one = {}; for (const k of ['block', 'crit', 'haste', 'greed', 'guard', 'might', 'reach', 'reap', 'pace']) { const v = Math.max(q[k] || 0, a[k] || 0, b[k] || 0); if (v) one[k] = v; } if (q.life) one.life = q.life; const fx = [a.fx, b.fx].filter((f, i, l) => f && l.indexOf(f) === i), sets = [a.set, b.set].filter((s, i, l) => s && l.indexOf(s) === i);
      out[id] = { slot, name, tier: Math.max(a.tier, b.tier), least: 3, k: +(Math.max(a.k, b.k) * 1.16).toFixed(3), minLevel: Math.max(a.minLevel || 1, b.minLevel || 1), text, ...one, ...(fx[0] ? { fx: fx[0] } : {}), ...(fx[1] ? { fx2: fx[1] } : {}), ...(sets.length ? { both: sets } : {}), made: [q.a, q.b] }; }
    return out;
  }
  const find = (a, b) => pairs[key(a, b)] || null, of = id => list.filter(q => q.a === id || q.b === id), clean = raw => [...new Set(Array.isArray(raw) ? raw.filter(id => Object.hasOwn(byId, id)) : [])], COST = [0, 0, 400, 1200, 3500, 9000];
  return Object.freeze({ list, byId, bases, find, of, clean, cost: r => COST[r] ?? 400, LEAST: 2 });
})();
