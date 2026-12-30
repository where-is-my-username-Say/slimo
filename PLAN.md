# Slimo 8: the plan (approved by the owner on 22 December 2026)

Read this before every phase. Tick a phase when it is live. Do not change the plan without asking the owner.

- [x] **Phase 1, 8.0:** boss fights (Triple Counter, new attacks, a rhythm for each boss), checkpoints
- [x] **Phase 2, 8.1:** level cap 60, 5 upgrades for each skill, trees Titan, Tempest and Legend
- [x] **Phase 3, 8.2:** ocean, boat, sea wind, Index, 7 Sunken Desert
- [x] **Phase 4, 8.3:** 8 Coral Deep, 9 Candy Canyon
- [x] **Phase 5, 8.4:** 10 Haunted Carnival, 11 Clockwork City
- [x] **Phase 6, 8.5:** 12 Skylands
- [x] **Phase 7, 8.6:** 13 the castle, all story films, improve the city and the Old Mine

## How to work (the owner's words)
- Take as much time as needed. Make every detail good. Never make sets, enemies or effects simple because it is faster.
- Look at every enemy, set, skill and film from several angles before it goes live, redo what is not good enough, play it through, check for bugs and lag.
- Publish each phase to main when it is tested, without asking. Tell the owner the version. Nothing here can be tested on a real phone: say so.
- Keep the walk as it is (the small quick bounce). The interface stays calm, not shiny.

- There is one world: your own, or a friend's by code (same Wi-Fi or anywhere). The online Open Meadow was removed on 22 December 2026 at the owner's wish; what it had (raid bosses) is in the world now.

## Story
1. **Opening film, longer.** The happy city at night. A strange beep... beep... beep, then the explosion, and everyone loses their mind. No rat and no cooking scene in it: nobody may know who did it.
2. **During the game** the villain is only a huge, plain dark shadow. No glowing eyes, no colours in it.
3. **The last room.** After the two bosses there is NO fight with the rat. A film: the camera stays on the player walking in. A squish. The slime looks down and sees it has stepped on a rat and killed it by mistake.
4. **The diary.** The player opens the rat's book, the camera zooms into the page and everything is seen through the rat's eyes: a normal rat walks and digs deep under the ground, finds a weird emerald and eats it. He loses his feelings, as every slime did later, but not his thinking: he can think, only angrily, and wants to survive. He goes home and sleeps. At night a terrible headache, he hits his head everywhere. He turns a little purple and throws the emerald up. It beeps like a bomb. He runs. It explodes and turns everyone into what they are now.
5. Then the chicken, then the two endings the game already has (home, stay).
- Why he stole the chicken: he was hungry, unless the owner writes a reason.

## World
- The six lands of today are ONE big island with beaches, cliffs and an ocean round it. The water looks beautiful through cheap tricks, like the trees: rolling waves, foam on the shore, clear shallows, sun sparkle. Simple but believable physics: the boat rides the waves.
- **Boat:** the boss of land 6 also drops a key. It opens a house with the boat inside. The boat can be equipped anywhere, any time. From a cliff you slide down with it.
- **Wind:** the small arrows of air stay as they are on land. At sea there are more of them, plain strokes of air without arrow heads, and they blow to the next island. **Storm (done in 8.2.1):** lost, or on the way to an island whose turn has not come: high waves, lightning, and the sea carries you to the right island against your will.
- **Each new land is its own big island** with rocky mountains, cliffs, one main boss and a few smaller bosses, ocean between them all. Every land has its own danger, quests, secrets and loot, and is harder than the one before.
  - 7 Sunken Desert, level 25: quicksand, sandstorms, a buried pyramid, races on sand. Boss: Sand Worm.
  - 8 Coral Deep, level 30: under water between air bubbles, pearls, sunken ships. Boss: Lantern Fish.
  - 9 Candy Canyon, level 35: sticky floors, bouncy jelly, rare ingredients for the bakery. Boss: Gummy Giant.
  - 10 Haunted Carnival, level 40: carnival games with prizes, a mirror maze. Boss: Ringmaster.
  - 11 Clockwork City, level 46: moving platforms, lasers, lever puzzles. Boss: Clock Titan.
  - 12 Skylands, level 52: climb a mountain by parkour, then jump from cloud to cloud above the clouds to the boss. Beating it opens the last land. Boss: Storm Bird.
- **13 The castle**, level 58, on its own island, reached from the top of Skylands. Two bosses at once with huge damage and bleeding: every attack must be dodged, it should be hard. A checkpoint close by. Then the last room. Done in 8.6.
- Only the island you are near is loaded, so the bigger world does not lag.

## Fighting
- **Triple Counter.** The boss attacks, time becomes slow, three attacks come. Each must be countered with a slap at the right moment. All three: the boss is stunned and takes a huge hit. Any miss: you lose 20, 30 or 40 % of your health, by boss, once. With friends only you and the boss slow down.
- Every boss, old and new, has its own rhythm, fake-outs and new attacks, not just more health.
- A checkpoint close to every boss.

## Enemies, sets, Index
- 8 new enemies on each island, 48 in all, each with its own body and attacks.
- Each drops its own 6-piece set (boots are the new, sixth slot). Easy to get: a new piece every few kills of that enemy, no repeats until the set is complete.
- Every set has a good effect and is designed one by one. ALL bosses, old and new, have sets that look especially beautiful.
- **Index** button: every enemy, its set and the pieces you miss. Undiscovered ones are black with an Arabic question mark. The enemies of today are in it too.

## Levels and skills
- Level cap 60 (was 36). Every level makes you stronger.
- 5 upgrades for each skill instead of 3.
- Blade + Heart open **Titan**. Storm + Slime open **Tempest**. Titan + Tempest open the last tree, **Legend**.
- Every new skill has its own effects and its own player animation.

## Working notes for phases 3 to 7 (how the bigger world is built)
- One coordinate space. The old map is the main island (ellipse 300 x 288). Since 8.6 the islands lie scattered, some near, some far (owner's wish): 7 desert (-572, -96), 8 coral (-742, 470), 9 candy (-138, 648), 10 carnival (336, 500), 11 clockwork (764, 690), 12 sky (612, -222), 13 dark (-690, -740) with the castle. The world is 1800 m wide.
- `slimo-isles.js` holds the islands as data and the rules of the sea (who may be where, boat, wind). `W.zones` stays the six lands; `W.isles` are the new ones; `W.land(id)` finds either.
- Heights: `hillMap` covers the whole world. Outside land it holds the level of the sea, so everything at sea floats; the sea bed is baked into the ground mesh instead.
- Positions on the wire are in steps of 1/32 m, so 1000 m from the middle is the limit.
- Tier 6 and up are the new islands. Roster, sets and bosses of an island come from its own files.
- How to add an island: data in `slimo-isles.js` (`list` and a `furnish` recipe), its ground in `slimo-isle-shape.js`, things in `slimo-isle-things.js`, colours in `skin` of `slimo-sea.js`, monsters, boss, `trials` and `scripts` in `slimo-seas.js`, bodies and effects in `slimo-seas-view.js`, sets in `slimo-isle-sets.js` with shapes in `slimo-isle-armory.js`, `TONE` and `blow()` in `slimo-boss-ui.js`, a tune in `slimo-music.js`, air in `slimo-sunlight.js`.
- Since 8.3 an island after the desert has its own four files: rules (`slimo-coral.js`, loaded before `slimo-seas.js` and listed there in `LANDS`), things, view and armory. `worker.js`, `accounts.mjs`, every test and `index.html` load the rules too.
- Ids of set pieces must not exist in `slimo-gear.js` already: the newer one silently wins. Each boss and monster is tested against a hero who stands still: an attack that never hits is a bug.
- Drawing budget: about 0.5 million triangles in a frame. `maker()` gives small parts fewer corners, `sorted()` puts big parts first so far blocks draw only those, still things cast into the kept shadow picture (`SlimoShadows.add`), and an island is built over many frames (`raise`).
- Shader noise: never hash with `fract` of big products or `sin`. Phone chips round it differently on both sides of a square and it shows as blocks. Use the `mod 289` hash of `slimo-sea.js`. `h1(i*1.0000002+...)` in place of `h1(i+...)` shows the fault on a desktop.
- Story bits: 13 is the boat, 14 and up the island bosses in the order of the list.
- The castle bosses have their sets since 8.6 (`slimo-isle-sets.js`, shapes in `slimo-dark-armory.js`). The two in the hall are rules in `slimo-dark.js`; a hit there is one cut (`CUT`).
- Since 8.4: `hero.fair` keeps the medals of the carnival (bits 0 to 5), 128 all gold, 256 the cage in Clockwork City. The page moves you on belts and plates with `SlimoIsles.carry`. A boss move must never have the name of a skill: both are methods of the same class (tested).
- **Android app, since 8.4.1:** after every version run `node app/build-files.mjs` (tested). The app compares `app-files.json` and fetches what changed. `Slimo.apk` only has to be packed again when `app/boot.html`, `app/slimo-app.js` or the shell need it from the first start, with `python3 app/build-apk.py KEY.pem`. The key is NOT in the repository; the owner has it (slimo-app-key.pem).
- **Balance, since 8.6** (owner: it got easier and easier after level 4 to 7): `balance.test.mjs` lets a robot fight at many levels. Keep to it: a normal monster about 3 s, an elite 5 to 14 s, a boss 33 s at the start and 2 to 4 minutes late; four normals cost up to half your health.
- The skill tree is drawn by `slimo-tree-ui.js` and `slimo-tree.css` (last stylesheet). Its look is the owner's wish (like the upgrade tree of Pets Go) and is the one place that may glow.
- `SlimoHills.clip` moves the near plane of the camera to the inside of the castle wall. The Old Mine (`slimo-mine.js`) is set down last in `slimo-world.js`, so nothing else moves for it.
- **Server, since 8.6.1:** Cloudflare builds `main` by itself (Workers Builds, `npm run deploy:worker`). It starts `server.js`, which must never import the world: a server gets one second to start. `worker.js` and `accounts.mjs` are loaded when needed. After raising `protocol` in `slimo-world.js`, raise it in `server.js` too (tested).
- After every push check two things: `app-version.json` on the site, and `/health` of the server (its `protocol` must be the one in `slimo-world.js`). If Cloudflare did not build, start the trigger "Deploy main" by hand.

# Slimo 9: new bodies, new walk (approved by the owner on 23 December 2026: "start all the phases go one by one but don't stop")

- [x] **Phase 1, 9.0: the walk.** The player's slime keeps its small quick bounce (the owner asked for that once) but leans, squashes on landing, swings its arms, tilts in turns, settles when it stops; a setting brings the old one back. Every enemy gets a walk of its type: two legs, four legs, hop, fly, slither, roll, stomp.
- [x] **Phase 2, 9.1: old land bosses.** Shadow Brigand (thin fast thief, hood, long scarf, two curved knives), Sewer Abomination (tall, many eyes, pipes and trash inside), Necromancer (floating skeleton, torn robe, skulls round him), Renegade Commander (big general, real armour, cape, war flag), Corrupted Mage (half crystal, floating spell book), Ironclad Warlord (huge walking furnace in armour, fire inside), Colossal Slime (see-through, swallowed things inside).
- [x] **Phase 3, 9.2: castle and islands.** Remake Knight of the Door, Lost Elf, Strongest Knight with real bodies, legs, armour. Polish Butcher and the six island bosses: faces, movement.
- [x] **Phase 4, 9.3: 15 enemies.** Puffball, Thornback, Canyon Golem, Cursed Idol, Mummy, Frost Yeti, Drill Mole, Golden Slime, Bandit, Bandit Archer, Sludge, Cultist, Runaway Chest, Frost Shaman, Tomb Guard.
- [x] **Phase 5, 9.4: 15 enemies.** Prism, Geode, Lava Imp, Obsidian Brute, Magma Hound, Renegade, Shield Guard, Apprentice, Haunted Armour, Forge Smith, Powder Bomber, Field Medic, Pikeman, War Dog, Bellows Imp.
- [x] **Phase 6, 9.5: the rest.** Small fixes for about 25 more (legs, faces, hands), new Index pictures, lag check.

Rules: known from its shadow alone; own idle, walk, attack, hurt and death; bosses also an entrance and a tired pose. Attacks keep timing and damage. Each is looked at from several sides and in a real fight, and adds no lag.

# Slimo 9.6: boat, shore and people

- [x] **Phase 7, 9.6: boat, shore and the people of the city.** New boat that sails bends with you seated in it, real waves behind it, the lost question, storm in the rain, clipping fixed, 18 new townsfolk.

# Slimo 9.7: the people in the street, and the films

- [x] **Phase 7, 9.7: citizens and films remade.** Twenty new citizens with their own shape, walk and way to take a slap; the errand people too. All seven films with a sculpted chicken, rat, yard, fire, feast, palm, cage and crown, the new citizens as crowds, a new opening and better acting.
- [x] **Phase 7, 9.7.1: a walk round the world.** Camera, roads, smoke, snow, dry grass, the wreck and the temple floor.
- [x] **Phase 7, 9.8: the boss places.** Twelve arenas bigger (22 to 26 m instead of 14 to 19) and remade: floor, wall, gate and a landmark for each.
- [x] **Phase 7, 9.8.1: homes for the small bosses.** All 21 have a round floor, posts and a landmark of their own.
- [x] **Phase 7, 9.9: a new look for the interface.** Glass panels, new fonts, the main menu over the sea at dusk, and the skill map on one light canvas so phones no longer run out of memory.
- [x] **Phase 7, 9.9.1: mountains and ice.** Every mountain cut anew with ridges, ledges and snow; the frozen lake is no longer blinding.
- [x] **Phase 7, 9.9.2: camps and small things.** Real tents in the monster camps, calmer buttons in duels.
- [x] **Phase 7, 9.9.3: puddles and lighter arenas.** Medium graphics no longer shows noise in puddles; the boss places cost a phone less.
- [x] **Phase 7, 9.9.4: your slime is back in the inventory.** Camera in tight places, bigger menu on computers.
- [x] **Phase 7, 9.9.5: the chocolate falls.** They run over a giant layer cake now.
- [x] **Phase 7, 9.9.6: camera in the boss places.** The wall behind you melts away instead of pushing the camera into you.
- [x] **Phase 7, 9.9.7: the whole map on phones.** The top of the map is no longer cut off; messages stay out of the way.
- [x] **Phase 7, 9.9.8: small phones.** The menu and the skill map fit on very small screens.
- [x] **Phase 7, 9.10.0: the coast of the big island.** Capes, bays, wide beaches, a sandbar with an islet, a green mountain, clear shallow water.

# Slimo 10: the living sea and the giant island (approved by the owner on 23 December 2026: "you can start right now")

The owner's words: the game is about 5% finished. It is not to be launched anywhere. The aim is a game that is fun to play, not a famous one. He loves the soundtracks and merging swords and armour. (The older plan "the Deep" is put aside; it may come back as caves under the new city.)

## What the owner asked for
- A more active sea and a more active world. Some paths have no enemies at all; slimes walk there, go back and forth, do random things and trade.
- After all small islands: a new island with DOUBLE the space of the first one (the owner, 23 December: "double the space"). 8 different bosses, 65 more monsters, and a second city with people, in a completely different theme.
- The two cities trade. You take orders, load packages, sail them over and are paid well.
- A really big shipyard with many workers. The small boat becomes a real ship: bigger, more packages, stronger hull, cannons.
- Three sea routes. Fast: about 20 seconds, so many creatures that a weak ship breaks, and then you die. Medium: medium monsters. Long: only a few small ones you beat by spitting from the ship.
- Damage at sea destroys packages. You are paid for what survived.
- At the port: hand the packages over, or pull a wooden horse cart yourself to the trading post in the city for double pay. Workers unload it, one comes and pays you.

## How to work on Slimo 10 (the owner, 23 December, 16:48)
- One big thing, such as a ship, gets at least 5 minutes of design alone, better 10 to 15: several looks at it, make it as beautiful as possible, then make it light so it does not lag.
- The giant island gets an hour: first its design, then what goes into every empty place, then the theme of the monsters and what each place must have, and the rest of the time new, detailed monsters. Not ugly, no bad walking.
- Films may be long: there is a Skip button. The camera is already good. What is bad: the models, the rat, the movements, the places; the slimes of the story are still the old slimes. Remake them much better. As few bugs as possible.

## Added by Claude (the owner may strike these)
- The ship is never lost for good. A wreck costs the cargo, the walk back and a repair.
- A fully upgraded ship with a good captain CAN win the fast route. It is the goal of the shipyard.
- Not only packages: fragile glass, ice that melts, a live animal, a secret box. Each is carried differently.
- Recipe merging: two certain weapons or armours become a new named one that looks like both. Ship cannons can be merged too.
- Each route, the new city and each new boss gets its own music in the style the owner likes.
- The new island lies on a sea of its own, because the present sea is full (1.9 km wide is the limit of the network format). The three routes are the way between the two.

## Left out or later
- Launch, portals, adverts, player counting, the Deep.
- Ships of other players fighting each other.

## Phases. Each one is finished, tested and live before the next
- [x] **Phase 10.1, 10.0.0: a living world.** Safe roads without enemies, travelling slimes, carts, traders who meet and swap goods, small random events.
- [x] **Phase 10.2, 10.1.0: a living sea.** Trade ships, fishing boats, dolphins, whales, gulls, jumping fish, floating crates, weather that changes sailing.
- [x] **Phase 10.2b, 10.1.1: the films again.** New bodies for the rat and the slimes of the story, new movements, better places. Length and camera stay.
- [x] **Phase 10.3, 10.2.0: recipe merging** for swords and armour, with a book of what was found.
- [x] **Phase 10.4, 10.3.0: orders and the cart.** Order board, loading, pulling the cart, workers, pay, first between the city and the small islands, so it is fun before the new island exists.
- [x] **Phase 10.5, 10.4.0: the shipyard and the real ship.** Four sizes, hull, hold, sails, cannons; walking on deck; damage you can see.
- [x] **Phase 10.6, 10.5.0: the sea bites.** Six sea monsters and three sea bosses with trophies. (The three routes themselves come with the giant island in 10.6, because they lead there.)
- [x] **Phase 10.7, 10.6.0: the giant island.** Twice the space of the first one, nine lands on one coast, the city of Saffra with its harbour, canals, market and people, and three ways over the sea. The eight lands are open to walk through; their masters move in from 10.7 on.
- [x] **Phase 10.7b, 10.6.1: they bite again.** Land monsters had stopped attacking because the sea monsters used the same names inside the rules. Fixed, with a test that keeps it from coming back.
- [x] **Phase 10.8, 10.7.0: the Spice Terraces and Wreck Bay.** Sixteen new monsters and two bosses with bodies, attacks and movement of their own, six sets, four recipes, two camps, two arenas, ten places with a name, two tunes. Levels now go up to 90.
- [x] **Phase 10.9, 10.8.0: the White Mirror and the Honey Hills.** Sixteen monsters, the White Queen and the Hive Queen, six sets, four recipes, camps, arenas, places with a name, two tunes.
- [x] **Phase 10.10, 10.9.0: Echo Canyon and the Lantern Grove.** The same way.
- [x] **Phase 10.11, 10.10.0: the Thunder Plains and the Green Temple.** The same way (8 bosses and 65 monsters in all).
- [x] **Phase 10.12, 10.11.0: the whole trade.** Prices that move, rare orders, ranks as a trader, the story of the second city.
- [x] **Phase 10.13, 10.12.0: cannons you merge.** Five kinds, seven steps, a table in the shipyard, drops at sea.
- [x] **Phase 10.14, 10.13.0: shores, bridges and the storm song.** You can walk to the water and land on every beach, real floors on bridges and piers, no holes in the ground, level arenas; song, rain, waves, lightning and camera of a storm are one.
- [x] **Phase 10.15, 10.14.0: a new storm song, a storm on the glass, a free magma shore.** Rocks and ruins on nine lands are solid.
- [x] **Phase 10.16, 10.15.0: a new song for Slimo City, four minutes of storm.** Nothing is drawn on the screen in a storm any more.
- [x] **Phase 10.17, 10.15.1: the beaches of the first island.** The page used the old round coast, the server the new one, and the slime was thrown to and fro. Both use one coast now.
- [x] **Phase 10.18, 10.15.2: the camera on steep shores.** It comes nearer and looks at you.
- [x] **Phase 10.19, 10.16.0: a piano at sea, market day in the city.** Two new songs.
- [x] **Phase 10.20, 10.17.0: fishing.** 18 places with 74 fish and a trick each, rods, bait, levels that give skill points. Fish go into the ship, then on a cart to the fish market.
- [x] **Phase 10.21, 10.17.1: fish pay fusion cores.** Common ones a third, fine 1, rare 3, legends 12.
- [x] **Phase 10.22, 10.18.0: a game on every island.** Built on research, not on guesses. People stay when they can choose, get better and are known (Ryan, Rigby, Przybylski 2006): three goals to pick from, three stars, a host who remembers you. Odd things in the landscape draw the most explorers and a fixed goal makes them stop exploring (Gomez-Maureira 2021): fifteen giants, goals without an arrow. A task that has already begun is finished more often (Nunes, Dreze 2006): finding an island is the first of five. Promised rewards can spoil the fun of a thing (Deci, Koestner, Ryan 1999): presents come after the game, as a surprise. Never: lost streaks, things you miss for ever, paying.
- [x] **Phase 10.23, 10.19.0: real ships, real piers, a wide sea.** Ships four times as long, hulls you cannot go through, a pier at every island, your ship stays where you leave it, three times the water between islands, houses on foundations, sea monsters that fit the ships.
- [x] **Phase 10.24, 10.20.0: one map.** The whole world on one sheet you drag and pinch, from the widest sea to a single house; the closer, the more it shows. The world waits while it is open. Tap a place to travel or to be shown the way.
- [x] **Phase 10.25, 10.21.0: a rod in your hand.** The rod is a thing you take out wherever there is water. Hold Cast, let go, the float flies to where you look; a full bar is a perfect cast. No signs any more. From a ship you stand at the rail. The tag for talking and entering is small and near the thumb.
- [x] **Phase 10.26, 10.22.0: a tall city full of shops.** Houses of three to five floors with bays, balconies and dormers, eighteen shops with keepers, people who queue, buy and carry it home, an upper floor for the market shops, the clock tower on top of it all.
- [x] **Phase 10.27, 10.23.0: ink and brass.** One look for every button, panel and bar: dark plates with cut corners, ivory words, brass for what matters, a new heading letter, and a quieter screen while you play.
- [x] **Phase 10.28, 10.24.0: faster.** One material for everything solid (a third fewer draw calls in the city), nothing is drawn behind houses, and a smaller picture that is made sharp again when a phone cannot keep up.
- [x] **Phase 10.29, 10.25.0: people on the islands.** Every village, bazaar, midway and landing has its own people who work, talk, carry, run from monsters and sleep at night; the shops of the city are busier.
- [x] **Phase 10.30, 10.26.0: buy at every counter.** The eighteen street shops sell to you too, each from a shelf that fits it, and the map shows them when you zoom into the city.
- [x] **Phase 10.31, 10.27.0: people at the harbour and on the beaches.** Dockers, fishers and bathers on the big island, by the same rules as on the seven islands.
- [x] **Phase 10.32, 10.28.0: Saffra grows up.** Tall houses wall to wall, 34 shops on their ground floors with sellers and customers, a board with trade requests at every port, and a calm sea: creatures only in the three ways to the giant island.
- [x] **Phase 10.33, 10.29.0: the first minutes, and the slap chain.** One film instead of two, no screen to read before you can move, the first joke after ten seconds, monsters right outside the gate, a boss only when you are ready, and a chain of slaps with the watch behind you.
- [x] **Phase 10.34, 10.30.0: treasure maps.** A drawn piece of the real world with a red cross on it, out of bottles, chests and elites. Find the place, slap the ground, a chest jumps out. Every fifth map is a golden one.
- [x] **Phase 10.35, 10.31.0: new rivers.** The river in the woods and the lava: a bed you look into, real banks, stones, a current, and a mouth in the sea.
- [x] **Phase 10.36, 10.32.0: the world, remade like the rivers.** Mountains and cliffs of real rock, grass on eight islands, leafy trees on the islands, one kind of living fire, the crystal rifts, the swamp, caramel, rock spikes.
- [x] **Phase 10.37, 10.33.0: new players find their way.** No tutorial. Arrows to the first fight, small tips that never stop the game, a short How to play in the menu.
- [x] **Phase 11.1, 10.34.0: the sea and how ships move.** Sharp ocean, ships with weight, rudder by size, wakes, crashes break cargo, mouse in the shipyard, boarding with an order.
- [x] **Phase 11.1b, 10.35.0: real waves.** Gerstner waves, an FFT sea for the small ones, ships and rocks mirrored in the water, a floor that bends under the ripples.
- [x] **Phase 11.2, 10.36.0: cargo and money.** 10k+ from the brig, 20k+ from the galleon, 1k to 6k for the sloop. Harder monsters money after the ship, real wagons, pay by distance, goods are loaded into the ship first, fusion cores from fishing.
- [x] **Phase 11.3, 10.37.0: huge.** Ships 1.5x bigger, three new big ones, huge docks, fishing from the deck, the crew fishes.
- [x] **Phase 11.5, 10.38.1: last touches at sea.** Spray without white glare, dry boats, decks without cracks.
- [x] **Phase 11.4, 10.38.0: the new shipyard menu.**
- [x] **Phase 11.6, 10.39.0: one sea and one sky.** Ship waves that really move the water, one air for sky, sea and islands, fine rain, a storm sea with broken water, a camera that follows the mouse at once.
- [x] **Phase 11.7, 10.40.0: a new song for the city.** Rolling piano, horns and choir, family of the magma and sea songs.
- [x] **Phase 11.8, 10.41.0: garages at the piers.** Cargo waits behind a rolling door, you pull it into the ship over a ramp in its side, and into the garage of the other port, where it is sold package by package.
- [x] **Phase 11.9, 10.42.0: a new song for the calm sea.** Slow, wide and quiet: piano, cello, far voices.
- [x] **Phase 11.10, 10.42.1: crews stand on the deck.** Free places on every ship, no floating, no sinking, no walking through masts.
- [x] **Phase 11.11, 10.42.2: playing with friends works on every network.** The way goes over our own server; the world of the host no longer stands still.
- [x] **Phase 11.12, 10.43.0: the whole game is kept on the device, less work for phones.** Chrome keeps every file (sw.js), the app fetches updates by itself; no useless writes to the page, islands are built in small steps.
- [x] **Phase 11.13, 10.43.1: Travel on the map keeps working, a lighter far world on phones.**
- [x] **Phase 11.14, 10.44.0: online saves that work.** The server keeps ships, fish, trade, games and maps too; signing in asks which save goes on.
- [x] **Phase 11.15, 10.45.0: a real deck and a real anchor.** Solid things, stairs, jumping and dodging on board; the windlass lowers the anchor, and only then you and the crew fish.
- [x] **Phase 11.16, 10.46.0: everybody on board.** Slapping and skills on deck; other players come along freely, or steer with the captain's yes.
- [x] **Phase 11.17, 10.47.0: auto skills.** Four places at level 20, 40, 60 and 80, three points each; the chosen skill is used by itself while you fight.
- [x] **Phase 11.18, 10.47.1: auto skills only from the skills on your buttons.** The button carries a small mark.
- [x] **Phase 11.19, 10.48.0: every boss has its own song.** The same drums and the same shaker everywhere; the tune, the key and the instruments belong to the place.
- [x] **Phase 11.20, 10.48.1: the Saffra film plays once.** What you have already seen stays in the save.
- [x] **Phase 11.21, 10.49.0: the Tallest Island.** Far in the east: four steps, levels 90 to 120, and a wave that breaks every ship but the biggest.
- [x] **Phase 11.22, 10.50.0: new sounds and the gift box.** Every sound made new from real recordings, and gifts from the owner to any player.
- [x] **Phase 11.23, 10.50.1: gift links.** A gift for somebody who is not signed in, and who is online.
- [x] **Phase 11.24, 10.50.2: gifts by level and set.** The gift box finds things by level and set, and gives whole sets.
- [x] **Phase 11.25, 10.50.3: a reload button.** In the top row of the main menu.
- [x] **Phase 11.26, 10.50.4: friends connect straight to each other.** Joining a friend no longer sends every step through a far server.
- [x] **Phase 11.27, 10.51.0: four new skill trees, guides with pictures, a new tsunami.** Double XP and an easier start until level 20, carrying opens at level 3.
- [x] **Phase 11.28, 10.51.1: faster, same picture.** Soft shadows by the graphics chip, less work for every draw, the world is made faster at the start.
- [x] **Phase 11.29, 10.51.2: your whole health is shown.** The bar stopped at 1600, the number at 6500.
- [x] **Phase 11.30, 10.52.0: the last boss, Beethoven.** A realistic man at a piano, alone on an island in the far south, 250 million health, any time. Everything he does falls on the beat of his Fifth. Level cap 250.
- [x] **Phase 11.31, 10.53.0: the jet.** Beat Beethoven and you own a realistic stealth jet of our own design. It rises on its own fire, flies over the whole map and lands on any firm ground.
- [x] **Phase 11.32, 10.53.1: the jet made real: metal, cockpit, missiles that lock on, gun, flares, its own sounds**
- [x] **Phase 11.33, 10.53.2: a leaner jet**
- [x] **Phase 11.34, 10.54.0: the film of the first flight: a shadow, a missile, and Santa. The owner has the jet at once**
- [x] **Phase 11.35, 10.54.1: the health of big bosses is exact on the screen**
- [x] **Phase 11.36, 10.54.2: Beethoven has 100 million health and level 125, and so have his things**
- [x] **Phase 11.37, 10.55.0: the jet flies with the mouse, a painted skin and small parts, Santa moves better and has a real voice**
- [x] **Phase 11.38, 10.55.1: every film is in the list of story films**
- [x] **Phase 11.39, 10.55.2: the jet is still yours after a refresh**
- [x] **Phase 11.40, 10.56.0: the jet again: true wings, satin paint, few lines, neutral light, baked depth, a real afterburner; missiles take 50 million**
- [x] **Phase 11.41, 10.57.0: a real sky: clouds with volume in layers, lit from inside, with shadows, that you fly through and above**
- [x] **Phase 11.42, 10.58.0: Dracula, a slim fast jet that hovers, better clouds.**
- [x] **Phase 11.43, 10.59.0: from the ground into space, the hangar, a jet that breaks, real jet sounds.**
- [x] **Phase 11.44, 10.60.0: real hours of the day, sound sliders, many graphics settings, fixes from the bug list.**
- [x] **Phase 11.45, 10.61.0: the road to the Farlands. Mountains in the western sea, two jets, two warships, the Night Carrier, who drives it, and the storm opens. The Farlands themselves: talk first.**
- [x] **Phase 11.46, 10.61.1: no marks on the glass during a film.**
- [x] **Phase 11.47, 10.62.0: The road to the Farlands.** The film of the last percent with two real men and the biggest bomb, the broken and radioactive city, the rescue to Saffra, the sea in the west on the chart.
- [x] **Phase 11.48, 10.63.0: Real mountains, a real carrier, and the island is gone.** The rescue is out of the tale.
- [x] **Phase 11.49, 10.64.0: The bomber, and the sea under a jet.**
- [x] **Phase 11.50, 10.65.0: Real actors.** Rule from here on: no complex human acting out of formulas, only recorded takes (slimo-acts.js); every shot is made and looked at on its own; the camera never moves to hide weak acting.
- [x] **Phase 11.51, 10.66.0: Heard and felt.** The film of the last percent has a real sound: 28 recordings and the owner's shockwave on six roads, a score of its own (95 s, silence before the light), placed, with distance and Doppler, everything unpacked before the film. The front of the blast: bent air, rags of mist, torn water, a lookout on the cliff of the Clockwork City where grass, cloths, tins, glass and paper are hit each at their own moment, one blow to the lens. `Slimo-Farlands-Mandatory-Rules.md` is now law; it replaces 'do not design the Farlands' (its map: six regions, 6750 x 6000). Next: the other films on the same desk, real recordings for the salute, the boss fight and old films; then Farlands stage A and B of the rules (needs the picture 15840.jpg for tracing). Not checked: real phone, real loudspeakers.
- [x] **Phase 11.52, 10.67.0: Farlands stage C, the way you can really walk.** Belyi Coast, Frostglen Marshes, Uralis Ironworks and station, the big bridge, the south west gate of Morozgrad. In by jet through the open storm or by ship, on foot from place to place, saved, with friends, and home again. The city behind the gate, the lake, the mountains and the Crown come later (stages D to G).
  - Handoff: rules in `slimo-farzone.js`, picture in `slimo-farzone-view.js`, screen in `slimo-farzone-ui.js`, checks in `farzone.test.mjs` (15). World x = map X - 15750, z = map Z - 3000. One way in and out has one number (`fl.op`). Saved in `world.fl`. The gate is shut on purpose. Trains stand still. No enemies there yet.
  - Measured, one picture with all passes: high 332-384 draws and 1.1-1.5 million triangles (the old town: 558 and 2.0 million). Not measured: a real phone, a real graphics card.
  - Open question for the owner: 66.0 % of the map is land, 72 % was wanted. 72 % means a strip of 120 m of new coast all round. Nothing was changed.
- [x] **Phase 11.53, 10.68.0: thick forests in the Farlands, as on the owner's map.** How thick the woods stand is read from the drawing (`sculpt/farlands/woods.py`). Four sizes of tree by distance, cut into eight slices so that nothing behind you is drawn. Branches before the camera let you see yourself. 53 more houses round the port, the ironworks, the station and the gate. Stones, stumps, young firs. The lakes are frozen. The owner wants no more recorded walks as a check: pictures only.
- [x] **Phase 11.54, 10.69.0: the owner's sound check.** He heard all 192 sounds and marked 78 bad; each of them and six more are made again, most from one clean real recording: rain, thunder, open sea, leaves, frogs, the whole jet and its weapons, war ship guns, the bomb film, slaps, hits, slime movement, coins, level up. New voices: the general, Santa, four lines of Dracula. People talk in the tavern. Not checked by ear: nobody but the owner can say if they are good. He hears them on the sound page (round 2).
- [x] **Phase 11.55, 10.69.1: Santa has the voice the owner sent.** In his second round he marked 79 of the 84 new sounds good. Bad were only the three of Santa: all three are now his own recording, mouth and captions on its clock. Not heard again by him yet: `film-snap` and `film-debris` (first crack and falling things of the bomb).
- [x] **Phase 11.56, 10.70.0: sea in the colours of the hour, a free middle, clean cliffs, a real storm wall, everything three times as fast.** The sea mirrors the lit clouds and the evening (`slimo-ocean.js`: uLit, uShade, uWarm). Raid, jet numbers and news left the middle (`slimo-glass.css`, last block). Tall far things are never hidden by cloud (`slimo-clouds.js`, `far`). The storm in the west is three layers of rolling cloud, 1,500 m high, with rain curtains and bolts (`slimo-farroad-ui.js`, `wall`). Coins and experience x3 (`SlimoPace`, `slimo-giant.js`). No fusion cores, fusing costs coins; merging is gone (merged things people own stay, `slimo-merge-ui.js` is not opened any more). After the bomb Boss Anvil works in the bazaar of Saffra. Seen in pictures; not measured: speed on a real phone.
- [x] **Phase 11.57, 10.71.0: new voices for the general, the harbour radio and Dracula.** ElevenLabs, takes chosen by the owner, cut by `sculpt/cut-voices.py`; films and captions follow the new lengths. Open: how it sounds by ear is the owner's to judge.
- [x] **Phase 11.58, 10.72.0: the commander's new voice.** ElevenLabs, take chosen by the owner; captions follow the new lengths.
- [x] **Phase 11.59, 10.75.0: the capital of the Farlands, and the owner's drawing as the map (stage D).** Between 27 and 29 December another tool published 10.73 to 10.74.5 straight to Vercel, never to this repository; the owner called it bad and asked for all of it to be made again. This version is built on 10.72.0 and replaces it: its fjord, sky, clouds, sea, trees, jet handling, map and Farlands view are gone (last kept there: deployment dpl_EE93szeLpucVYWMjdoSPQvi23Qwu). Done here: map, capital R3 with four open gates, ring streets, canal with nine bridges, market, palace court, people. Checked: every avenue and ring walked by test, gate to gate on foot by the real rules, pictures by day and night, triangles below the old town. Open: inside of the palace, enemies and quests of level 165, a real phone, the lake (stage E), mountains (F), the Crown (G), the jet and sky wishes of the owner to the other tool, if he names them.
- [x] **Phase 11.60, 10.76.0: one big map, with fog in the west.** The owner: the left side of the map is always fog and is only discovered after the last quests; all maps are one map. The Farlands lie on the main map west of the storm (their own map screen is gone). Before the navigator draws the way (tale 4): all fog. After it: the way to the storm. When the storm is open (road 9): the Farlands. Everything else in the west stays fog.
- [x] **Phase 11.61, 10.76.1: drawn clouds instead of blurred fog on the map.** The owner found the first fog bad. Inked clouds along the rim, calm fog with few clouds inside, a black storm of the same kind.
- [x] **Phase 11.62, 10.77.0: wild mountains on the way to the Farlands.** The range is made by a small erosion program (`sculpt/fjord/f.c`): rivers cut the slopes, ragged coasts, dead-end fjords, over the whole height of the map. About 14 km of canyon with three lakes, a low ceiling between the walls, enemy jets on the lakes only, after a crash you begin again at the last bend. Test: a robot jet flies the whole way slow and fast without a touch. Open: feel and speed on a real phone.
- [x] **Phase 11.63, 10.78.0: only what is seen is drawn.** Exact culling by the picture (`slimo-cull.js`), a skyline of all houses, walls, hills and mountains (`slimo-hide.js`), light bodies for far buoys and forts, wide batches cut into fields, smoke and small helpers reused. Proof: the same moment drawn with and without it, compared point by point, 218 views in the city, on the islands, in the Farlands and in the canyon, low, medium and high; different only where a rock wall was wrongly missing before, and one point at a seam. Triangles 13 to 32 % fewer in most places on land, no gain in the Skylands, about 70 % fewer in the canyon; draw calls about 20 % fewer in the city, some more in the desert and the Skylands. Not done on purpose: baked sunlight, because the sun moves; still shadows are already kept from frame to frame. Open: frame rate on a real phone.
- [x] **Phase 11.64, 10.79.0: the woods of the Farlands made again.** The owner: trees load badly from the jet and are not in the game's style. Now the painted trees of the old islands (snow spruce, white spruce, golden larch, frosted birch), every tree at one place for ever, light bodies in the same colours far away, size and density from the distance in the shader (`slimo-taiga.js`, `taiga.test.mjs`). Branches near the camera clear away. Open: speed on a real phone.
- [x] **Phase 11.65, 10.80.0: the Farlands live.** The owner: fighter jets always go over the place, an army that is your enemy, people among whom you sneak as if you were one of them, people walking everywhere. Seven new Snow Elves (`sculpt/make-frost.mjs`, `slimo-frost-moves.js`), passers-by on all streets and ways, guards and patrols, your coat with hat and mask, suspicion, alarm with real enemies, civilians who run, formations with trails and sound (`slimo-farlife.js`, `farlife.test.mjs`). Open: huge shopping halls, the train that drives, vehicles of the army, balance of the fight with a real hero, sound by ear, speed on a real phone.
- [x] **Phase 11.66, 10.81.0: two huge shopping halls.** The owner: huge shopping places. At the market of Veliky Morozgrad stand the Winter Passage and the Frost Rows: 115 long, 51 deep, an arcade, towers, a nave under glass with a dome and a great fir, forty shops of twenty kinds with keepers, shelves and goods, every counter sells (the stock of the shops at home). People stroll through them, buy and chat. Rules in `slimo-capital.js` (MALLS), picture in `slimo-mall-view.js`, `mall.test.mjs` fills the floor and reaches every counter. The lens now stops at walls everywhere in the Farlands. Proof: 196 views with and without culling, no point different. Open: speed on a real phone; about 1.2 million triangles on the market side on High; the upper floor is only to look at.
- [x] **Phase 11.67, 10.82.0: the train drives, and you ride it.** From Belyi Port over Uralis Station and the big bridge to the south-west gate and back, about seven minutes a round, by the clock, so everybody sees the same (`slimo-train.js`, `train.test.mjs`). Two open wagons with eight seats: get on where it stands, get off anywhere. It brushes you off the rails and hurts nobody, passers-by wait for it. Smoke from the engine in front, steam and wheels as sound. Also: the front of the engine was open, and the clock of the host counts for the train. Next: a boat with tires from a workshop in the capital, then S-400 that shoot down the jet over the land. Open: the sound by ear, friends on the train on real devices, the bars at the crossing do not close.
- [x] **Phase 11.68, 10.83.0: the boat gets tires.** A workshop beside the south-west gate of the capital (`YARD` in `slimo-capital.js`) puts four wheels under the little boat: it drives on land, over ice, through the streets, and swims with the wheels folded up. Upgrades: engine (four steps), winter chains (two). Rules in `slimo-farzone.js` (`TIRES`, `drive`), wheels, workshop and page in `slimo-tires.js`, `tires.test.mjs`: a robot drives from the port to the market, and eight boats drive about by chance and never end up in a wall, a tree or a bridge. Repaired on the way: the lens in the Farlands was pushed to the water while you sat in a boat; who fell into the sea there without a boat woke up in the old world. Open: feel on a real phone, prices, no sound of an engine yet.
- [x] **Phase 11.69, 10.84.0: nobody skips the mountains.** They were air for whoever had beaten the last ship, and the ceiling only pushed the nose down softly. Now rock is hard for everybody, a crash puts you back a little before it on the way, and strange clouds (`slimo-lid.js`) lie over the whole range, 150 high over the gorges and 340 over the lakes, and stand like a wall on both sides. They pull down whoever is higher (`lid`, `press` in `slimo-farroad.js`). With the old ceiling there was a short cut of 6.6 km, now the canyon is the only way (about 9 km cut close, 14 km along its middle). `farroad.test.mjs`: 50 flights from both sides and from 300 to 14,000 high never get over it. Open: how hard it feels with a finger on a real phone.
- [x] **Phase 11.70, 10.85.0: S-400.** Nine batteries (two launchers, a radar, guards) stand in clearings and guard the whole land. Who flies over it is locked on within about four seconds, then rockets come that do not miss, unless you are out over the sea again before; you wake up at Belyi Port. Free for the jet: the east coast, the southern sea and the west coast with the port, the sign on the screen leads along it. Inland: the train, a boat on tires, or on foot. `SITES`, `guarded` in `slimo-farzone.js`, `slimo-s400.js`, `s400.test.mjs`: shot down from every side and at every speed, away if you turn back in time, never shot on the way of the signs. Open: whether four seconds feel right on a phone.
- [x] **Phase 11.71, 10.86.0: the planet, the great storm, a natural range.** Above 65 km the jet flies round the globe (`slimo-orbit.js`); 48 empty places made once by one recipe, the same for everybody (`slimo-earth.js`, picture `slimo-earth-view.js`), with animals. The storm wall and the clouds on the mountains are drawn with volume by the sky itself (`slimo-thunderhead.js`). The range was carved anew by `sculpt/fjord` with a natural outline; the way through is the same. Not checked: speed on a real phone and PC, friends landing together on an empty place, a boat there.
- [x] **Phase 11.72, 10.87.0: the new map.** `slimo-worldmap.js` draws the whole world from its real heights: quadtree tiles (128 dots, eight steps from 32 m to 25 cm), light and hollows, floor of the sea with shelves, coast where the land really meets the water, crowns of trees, roofs, ways, fog of war as a field of distances that drifts and dissolves. The Farlands lie there at their true size. `slimo-atlas.js` keeps the camera, names (never two on one another, never of a place not found) and the calm frame. What you travel through in the west is kept in the save (`fog`). Seen from straight above, so light and height come from the shader and a small shift, not from a tilted camera. The mark in the jet no longer jumps to the wrong side when its goal is far away. Not checked: speed on his phone and PC.
- [x] **Phase 11.73, 10.88.0: painted ground for the Farlands.** `slimo-painted.js` paints seven squares once on the card (snow, wood floor, tundra, rock, trodden way, ice, cobbles); `slimo-farzone-view.js` lays them on the land twice, turned, so that nothing repeats. Not checked: speed on his phone.
- [x] **Phase 11.74, 10.89.0: a full capital.** `slimo-crowd.js`: more than a thousand people with ways of their own by the clock, close together at the star, the court, the gates and the halls, skaters on the canal; near ones are bodies, far ones pictures of themselves; whoever stands in your way steps aside before you are there. `slimo-finery.js`: flowers in bowls, beds and window boxes, cords with lamps and flags, banners, figures, benches, snowmen. Not checked: speed on his phone.
- [x] **Phase 11.75, 10.90.0: the view from high up, and 190 km.** No straight side on the storm from above (its top spreads unevenly, above 14 to 22 km `range9` in `slimo-planet.js` takes over), a dark sea, wheels of cloud with their own shadow, ozone in the air, ACES curve. The storm's lid ended the climb at 50 to 60 km near the range: now it only counts below 16 km (`SKY`, `HEAVE` in `slimo-farroad.js`), whoever dives onto it is carried up again. Top: 190 km. Not checked: speed on his phone.
- [x] **Phase 11.76, 10.91.0: the S-400 hunts you.** The rocket has weight: it rises, tips over, burns 6.5 s, steers for where you will be, can turn only so hard and sees you a moment late. Flown by test pilots: straight on you are always hit; a hard turn at about 500 m makes the first one miss two times out of three, more follow. Trail that stays, a mark for where it is, hold it (or X) to look back, flares blind it for .75 s. Rock of the Farlands without tiles, the sea goes on to the horizon from the jet (`SlimoSeaEdge`). Open: a faint straight line in the shallow sea near the main island when you fly low. Not checked: sound, speed on his phone.
- [x] **Phase 11.77, 10.92.0: the palace.** Blue and gold walls, seven great domes each with its own pattern, a star window, long banners, two kings of stone, a star that turns on the great tower, lights that sweep the sky at night. A fence across the court; behind it twelve tanks (`slimo-citadel.js`): 2.6 s to turn back, then a shell every 1.5 s, marked on the ground for .95 s, 10,000 health whatever you wear. More guards. Tested: outside of the fence nobody shoots, with 9,200 one shell kills, with 11,800 you live through one, whoever keeps running is missed. Not checked: sound, speed on his phone.
- [x] **Phase 11.78, 10.93.0: every shop is special.** Twenty kinds of shops in the two halls, each with its own goods that nobody else has: 61 things to wear (`slimo-wares.js`) and 31 things to eat and drink. Every keeper has his own words. In a shop the coat comes off, and what you bought here is worn over it. The far people of the crowd were drawn half as wide as they are (three.js gives `cameraPosition` only to some materials): fixed, and their clothes are calmer. Not checked: prices against what somebody really has at that level.
- [x] **Phase 11.79, 10.94.0: things to do in the capital.** `slimo-fair.js`: a snowball range in the court (45 s, grannies cost points), five parcels to five doors against the clock, a snowman you roll yourself (it stays until you leave the page), fireworks for 500 coins, and every night five minutes apart fireworks over the palace, the same for all. Three paid rounds a day of each, then a quarter. Robots play all of it. Open: more to do, streets with street music (needs real recordings), doors that open. Not checked: how hard it feels for a person, sound.
- [x] **Phase 11.80, 10.95.0: how the Snow Elves walk (his list of 29 Dec 22:18).** `feel`, `stride`, `foot`, `legs` in `slimo-frost-moves.js`. Gait: a foot stands for 62% of its round, heel first, toes last; from 1.7 m/s on it becomes a run with a moment in the air. Foot locking: the step is driven by the way he really goes, measured slide under 9% of the speed, also sideways and when pushed. Stride warping: longer steps the faster he goes. Counter rotation of hips and shoulders, quiet head. Overlapping action: coat and hair follow later. Additive lean: into speeding up, stopping, turning. Motion warping: the last steps to a counter get shorter and he turns while he arrives. Dodge: strollers and patrols now also see where you will pass, up to 1.1 s ahead. Open: feet do not feel stairs (no IK on slopes). Not checked: feel on his phone.
- [x] **Phase 11.81, 10.96.0: calm space, travel to the Farlands.** Above 65 km the ground no longer races: the pace starts with the one you had and grows with the height (`orbit.test.mjs`). The map takes you to every place of the Farlands where you have been. The games of the capital save under `hero.town`, they had written over the medals of the carnival in `hero.fair`.
- [x] **Phase 11.82, 10.97.0: the Arsenal.** A page of its own in the skill menu that opens with the last skill of all eleven trees: 15 skills that reach far. A gun (hand cannon, rifle, minigun) and a rocket launcher take the place of the slap while you hold them, four strange arrows, a sniper shot, falling pianos, a beam from orbit, a piece of the moon, an air strike. Rockets, bombs and pianos break the tanks of the palace; they shoot back, and a new one stands there after 150 s.
- [x] **Phase 11.83, 10.98.0: the first boss of the Farlands.** Domna, Mother Furnace, stands in her casting yard beside the Uralis Ironworks: level 160, 60 million health. A furnace in the shape of a doll with two more dolls in it: at two thirds and at one third of her health the shell breaks, and what comes out is smaller, faster and hotter; no blow goes through two shells. Seven attacks (the ladle, the open door, the spin, the little dolls, the steam press, the ore train with one wagon missing, the coal out of the chimneys) and one test. She wakes when you come near, puts herself together again when everybody runs away, and comes back 90 seconds after she was beaten. Two rare pieces of gear for everybody who helped, once per win. A skull on the map. Checked by tests and in pictures: every attack, both kinds of shell, the end, the map. Not checked: her sounds and her song by ear, frames per second on a phone, a fight with friends online. Next: a swamp lord in the marshes, a forest giant in the taiga.
- [x] **Phase 11.84, 10.99.0: Vodyan, Lord of the Marsh.** The second boss of the Farlands: a toad as big as a house with a rowing boat on his back, on a frozen pond in the Frostglen Marshes, level 140, 38 million health. Seven attacks: the anchor on its chain pulls you back to him, jumps with a wave through the ice, a dive under the ice (a crack shows where he swims, then he breaks through), spears of reed, the big mouth, lost lights out of his lamp, and a fall from high up. One test. Prize, reset and return as with Domna. Checked by tests and in pictures. Not checked: sounds and song by ear, frames per second on a phone, a fight with friends online. Next: a forest giant in the taiga.
- [ ] **Phase 12.5, his list of 29 Dec 22:33 (in this order):** the goal mark in the jet does not shake; the ground of the Farlands repainted; the capital full: hundreds of people at the crowded places, flowers, decorations, streets and houses that are alive, every shop sells its own things; the palace special to look at and guarded hard, with tanks that kill with one shot whoever has less than 10,000 health; many things to do around you.
- [ ] **Phase 13: people of the Farlands who really walk** (his list of 29 Dec): gait, foot locking, counter rotation, overlapping action, additive lean, stride warping, motion warping; they step aside before somebody who runs or dodges into them.
- [ ] **Asked on 29 December 2026, 19:46, in this order after the tires and the S-400:**
  - **The planet.** The owner: a generated world like the full Earth, other places generated, islands where nobody lives or now and then animals, random trees, one generation for ever, the same world for every player. There must be a point in going to space: today you go up and cannot move, the whole world is just off.
  - **Ground of the new land (a later phase, not now).** Many ground textures of the Farlands look bad: look at every kind of ground from near and far and paint it again in the style of the game.
- [x] **Farlands stage B: the ground (27 Dec, not in the game yet).** 6750 x 6000 from the owner's picture 15840.jpg: coast, rivers, delta, marsh, lake, mountains, glacier field, abyss, city plain, 39 places, roads and rails as drawn; foot paths, city streets, the crossing over the abyss (A04 to A01) and the shore behind the big peak, the title and the legend are inferred (`drawn:false`). 10 checks pass. Open: the title says 72 % land, the picture gives 66.0 % dry, 69.5 % with lake and rivers; kept as drawn. Bridges are data only (ends and heights). Next, stage C: draw it in the game's own light, B01 with quay, arrival by jet and ship, walk B01-B03-U02-M02, save, second player.
- [ ] **Next: more than 60 frames on 120 Hz phones.** Chrome on Android holds a page at 60 since version 145. A worker with a canvas of its own is not held back.

# The plan of 26 December: Dracula, the jet, the road to the Farlands (the player's own words, in order)
- [ ] **A1 Dracula, only as a joke.** On the first island, in the main city, he sits there as a homeless man. You can give him 1 coin. Go past him and it gets close: the camera goes to his face, with a sound. In many places he turns up: in the Skylands he sits in the place of the boss's egg, with a sound when you come close. At Beethoven the only ones who sit in the seats and watch are Dracula and seagulls.
- [ ] **A2 Seagulls** must never vanish or appear while the camera sees them.
- [ ] **A3** In the jet you must not see your own slime under it.
- [ ] **B The jet can break, and can be made better:** upgrades, new weapons.
- [ ] **C The road to the Farlands.** Only by jet. Not an island: the sea before the Farlands, modern, warships and carriers. You fly between mountains, through huge places. On the way 2 jets attack you out of nowhere, then 2 warships shoot at you: dodge, use the flares at the right moment, make them reload, and while they reload shoot their guns, which fall off one by one. Then the boss, a huge aircraft carrier, fought from the jet, the same way. When it is beaten you land on it and see who drives it: Dracula. He does not fight, he only drives, he can not be hurt. The storm behind the boss slowly goes away and opens the way.
- The Farlands themselves are not designed yet: stop when the storm is open, then talk about them.

## The Road to Farlands: story (brief of 2026-12-26, answers of the owner)
Full brief kept outside the repository: /home/claude/brief/road-to-farlands.md. Order:
- [ ] **S1. The last percent.** Beethoven is stopped at 1,000,000 of 100,000,000 HP (every road of damage), the fight slows, turns grey, black. Central Command in the Farlands (deep voice, general, no face), Su-57 leaves, black, back in the same second of the duel, the jet passes 3 to 4 metres over both, boom, the bomb falls on Slimo City, flash, aftermath. The fight then counts as won once.
- [ ] **S2. The broken city.** Basin in the square, broken arch, market, breach in the wall, one pier left, shelter, no tower. Ground, collision, water, map, shops (moved to the harbour), safe places.
- [ ] **S3. The rescue.** Three groups (market, wall, shelter), found / aboard / safe, on your own ship, sail to Saffra (Bazaar), they step ashore.
- [ ] **S4. The investigation.** Harbour recording, navigator, "Investigate Farlands" opens the sea on the map up to the storm, then the sea fight that exists, then the storm opens.
Answers: (1) The city does not stay broken forever: it is rebuilt in a later story that is not to be talked about yet. Until then it stays broken for whoever has come this far. (2) The carrier is fought with the jet. (3) Dracula stays: he is homeless and looks for work. (4) Whoever has already beaten Beethoven has to beat him again to start this story.
Do not design the Farlands.

**State of S1 (26 Dec, 20:35, not released, `SlimoTale.S.open=false`):** the two men are now snow elves of their own: `slimo-snow-cast.js` (own scene, shader, lights, shadow, depth of field; loaded in the film's `start`, freed in `stop`), `models/snow-general.bin`, `models/snow-commander.bin` (gzip inside), `snow-*.webp`. General: ushanka, fur collar, greatcoat, long white hair, pointed ears, loose white winter mask (no lips visible), salute. Commander: black, face never visible. Built in /home/claude/human (`export.py`), pictures with `../lab/snow.mjs` and `../lab/tale.mjs`. Voices are new mixes of Kokoro voices. Left for S1: harbour and blast shot, name line under the black bar, take `tale-general/voice` out of `sculpt/make-tale.mjs`, REELS, README, script counts, models test, early loading during the fight, a real phone. Then S2, S3, S4.
