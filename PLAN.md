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

# Slimo 10: the Deep (a plan, waiting for the owner's yes; written 23 December 2026)

Two aims: more people stay after the first minute, and there is a reason to come back every day. Research: Poki and CrazyGames guides, roguelite design (Hades, Archero, Survivor.io, Megabonk, Spelunky), and why Torghast in World of Warcraft was disliked.

## What was measured in the game itself
- A new player who does not press Skip watches about 95 seconds of film before the first step.
- 4.1 MB until the menu, about 13 MB with the world and its music. The portals want less than 20 MB: good.
- The page has no description and no picture for shared links, and its title still says "Circuit de Rome".
- Already built, used only in Champion Road: 29 power cards, 12 fusions, 5 reactions, 5 small enemies, 8 elite kinds (`slimo-powers.js`, `slimo-run.js`). Also 37 finished monster bodies nobody has seen (`later/models`).

## The Deep (working name)
- A stair under the city. A run is 4 floors, each 3 to 4 minutes: about 5 small rooms, then a boss. After every boss: go home with everything, or go deeper.
- Rooms are put together anew each time from a seed. Kinds: fight, elite, treasure, shop, risk shrine, quiet room, secret.
- After a room 2 or 3 doors show what waits behind them. After a fight: one card of three. Two right cards become a fusion.
- Everybody starts a run equally strong. Gear changes looks and gives one small start bonus, so a new player and a level 60 friend can play together.
- Death: the cards are gone, 60% of the shards stay. Going home: 100%.
- Shards unlock MORE CHOICE (new cards, start kits, rooms, looks), hardly any plain strength.
- Never needed for the story or for the best gear. That was the mistake of Torghast.
- Every card must change how you play. No "+5% damage" cards.

## Phases
- [ ] **Phase 1, 10.0: the first minute.** New players walk and slap within 10 seconds, cannot die for 3 minutes, first card after 60 seconds. The opening film comes after the first small boss and stays in the menu. Title, description, picture for shared links. Counting without names: how many reach minute 1, 3, 10 and come back the next day.
- [ ] **Phase 2, 10.1: floor one of the Deep.** Rooms, doors, cards, shrine, shop, one boss, going home. Alone only. This must already be fun, or the rest waits.
- [ ] **Phase 3, 10.2: all four floors.** The 37 new monsters, four bosses, elites, about 25 new cards, secret rooms.
- [ ] **Phase 4, 10.3: a reason for tomorrow.** Shards and unlocks, the Daily Deep (the same rooms for everyone, one try that counts, a list of the best), harder levels after the first win.
- [ ] **Phase 5, 10.4: together.** Up to 4 friends by one link, straight into the run, no account. Own cards for each, picking each other up, enemies grow with the group.
- [ ] **Phase 6, 10.5: cracks in the open world.** After an elite a crack may open: one room, one minute, one card for the next run.
- [ ] **Phase 7, 10.6: letting people know.** Basic Launch on CrazyGames, a 15 to 20 second video, a "save this moment" button that makes an upright clip, small events.

Measure after phases 1 to 3: 80% reach one minute, 10 minutes average, 10 to 15% come back the next day (the CrazyGames marks).
