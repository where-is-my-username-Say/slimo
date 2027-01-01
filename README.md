# Slimo

Live updated game: **https://slimo-ten.vercel.app/api/slimo/play**. Reload this address on both phones before creating a fresh friend-duel invitation. The original Vercel root may still contain older frontend files.

The existing Cloudflare `slimo-meadow` Worker serves accounts, online saves, an authenticated friend-duel relay, and a matching browser client through Vercel's existing API rewrite. Recorded audio is included as MP3 files beside `index.html`. The slime model and basic slap/spit/dodge/Nova parameters are retained.

## Solo modes

Champion Road, the Endless Gauntlet and Practice run in the browser without an account. `slimo-solo.js` holds the rivals, rewards and AI as plain data and functions; change a rival's `hp`, `might` (how hard it hits) or `style` there. `slimo-arenas.js` holds the arena themes, `slimo-wardrobe.js` the hats and trails, and `slimo-solo-ui.js` the menus, arena rules and boss powers. `slimo-powers.js` lists every solo power, fusion, elite modifier and enemy wave with its numbers; `slimo-run.js` runs them and `slimo-run-view.js` draws them. `slimo-bubbles.js` is the skill picker: the state machine, layout, bubble shader and absorb animation.

## Atomic cinematic and flat layout

`slimo-atomic.js` preserves the uploaded charge, implosion, detonation and aftermath, at three times its original size. A violet particle aura follows the caster after the cinematic and lasts until they leave, including through rounds and rematches. It replaces the old ring effect and remains editable through `ATOMIC_CONFIG`. Meadow authorizes casts and enforces the cooldown on the server, then broadcasts to the room. Friend duels relay requests to the host, which checks permission and cooldown and broadcasts the cast. The procedural visuals render on each player’s device. Atomic remains cosmetic and does not change damage or the slime model.

No subfolders are needed in this release. Three.js, PeerJS, MP3s, checks and tests are all beside `index.html`; paths and npm commands match this layout. Do not upload `node_modules`, local credentials or old duplicate copies of the game.

## Jump attacks and bouncy animation

Jump (F or the Jump button) reaches three times the previous height, with full horizontal movement in the air. Tap Slap while airborne to dive, or hold Slap for up to 1.05 seconds and release to slam harder (12–28 base damage). The brief charge hover grants no invulnerability. Spits now aim vertically and use swept 3D collisions, so they can interrupt airborne charges.

A defender who faces and slaps an incoming diver within the early 160 ms of the slap, or dodges within the perfect-dodge window, reverses the attack into a 0.65-second Suplex City throw for 22 base damage. Late counters fail. All damage remains confined to the ring in Meadow. Normal/hard practice rivals recognize incoming dives.

The existing slime model uses procedural takeoff anticipation, volume-preserving stretch, charge compression, a diving pose, springy landing recovery, and a grab/flip pose for suplexes. Reduced motion suppresses exaggerated deformation and flips. The same aerial simulation runs in practice, on the duel host, and on the Meadow server. New protocol versions carry actual airborne heights, charging state and upward projectile velocity; reload both phones together.

## Dodge upgrades and reliable Atomic

Slipstream cooldown ranks are 0.78 / 0.62 / 0.46 seconds. Ghost Dodge grants 60 / 120 / 180 ms extra invulnerability and 20 / 40 / 60 ms extra perfect-dodge time. Revenge Recipe adds 5 / 9 / 14 counter damage with 2.4 / 2.8 / 3.2 seconds to respond. Base dodge, slime model and basic attacks retain their existing parameters. Meadow now honors extra invulnerability after the movement portion ends.

Atomic cast state survives transient events and round cleanup. Host snapshots carry both duel slots’ active casts/auras. Meadow roster state lets late joiners see existing auras, and a small two-second state refresh recovers missed casts. The server still enforces permission and the 20-second cooldown. Leaving clears the aura; a departing guest never removes the host’s aura.

## Latest lighting and network changes

The flat triangular sun-ray meshes are removed. `slimo-sunlight.js` integrates sunlight through the actual directional shadow map, stopping at scene depth. Trees cast shadows into the scattering pass. The sky's sun direction matches the light, and the shadow region follows the player through the expanded map. A quarter-resolution, depth-aware composite limits work and light bleeding around foreground objects. Low quality, reduced motion and devices without depth textures use ordinary directional lighting directly.

Meadow simulation remains at 20 Hz. Active play receives up to 20 state updates per second; a completely idle room receives five, including an immediate initial snapshot. Each client receives actors/projectiles within 80 m, with its own player and projectiles retained. The visible-player radius is 47 m. Unchanged stationary input becomes a 180 ms heartbeat; movement retains the existing input cadence, and actions send immediately. Idle prediction history is cleared to avoid replaying old idle frames. Queue limits suppress stale movement packets and prevent a congested fast channel from growing a larger JSON-input backlog.

A Middle East placement hint is applied to the regional Meadow object. It is a best-effort hint, not a guarantee of a specific server city or ping. The displayed ping remains measured round-trip time; this update does not replace it with an edge-only or estimated number.

## Roguelike spells

All eight spells are regular roguelike skill-card choices with three upgrade ranks. They have internal cooldowns and **no separate spell bar or mana UI**. Choose them alongside existing skills; their card descriptions show their trigger:

| Existing move | Upgrade effects |
| --- | --- |
| Dodge | Earthwake Wall, Mending Spring |
| Slap | Ember Fault, Storm Coil |
| Spit | Pebble Barrage, Starfall |
| Nova | Frost Bloom, Gale Vortex |

Earthwake rises into temporary collision cover. Other spells have telegraphs, moving rocks, eruptions, lightning, frost or healing effects. The host simulates their damage and sends their state to the guest. Practice can equip these skills for its roguelike mode. Meadow builds contain the original passive skills; direct Meadow spell casts are rejected.

## The world

One open world replaces the old Meadow. Tap **Enter the world** to play alone with no account and no connection. **Invite** gives a 5-letter code; a friend types it on the home screen and joins the same world over WebRTC. Open Meadow runs the same world on the Worker for signed-in players.

- `slimo-world.js` is the map. Every building, wall, rock, tree, lamp, pond and shopkeeper is stamped into an occupancy grid before anything is drawn. `isPositionWalkable(x, z, clearance)` and `nearestWalkable` guard every spawn. The same data drives drawing (`slimo-meadow-map.js`), collision, the grass and the map screen, so nothing can overlap or be a ghost.
- `slimo-auto.js` holds the four auto skills: when they open, what they cost, what is in them (`auto.test.mjs`).
- `slimo-realm.js` is the rule book: a skill tree with 4 branches of 7 nodes (16 active skills and 12 passives), 11 combo finishers, 72 monsters in 6 lands (eleven kinds and a boss each; 24 of them in `slimo-beasts.js`, drawn by `slimo-beasts-view.js`; listed in `roster`; boss attacks in `moves`), bosses with three phases, relics, loot and levelling. It never touches the page. Damage is `max(1, round(power * combo - defence * 0.65))`, within 8%. One hit can take at most a quarter of a normal monster, a fifteenth of an elite and a 45th of a boss.
- `slimo-gear.js` holds every sword, shield, helmet, armour and charm: numbers, rarities, drops and prices, with checks for items from saves or the network. The browser and the Worker both use it. `slimo-armory.js` builds them in 3D and swings the sword. `slimo-bag.js` and `slimo-bag.css` are the inventory.
- `slimo-lands.js` draws the six lands round the town: ground, enemy bases, boss arenas, scenery, river, fires and smoke. `slimo-city.js` builds the houses, gardens, walls, gates and citizens of Slimo City from the lists in `slimo-world.js`. `slimo-trees.js` draws every tree, the light beams and petals. `slimo-shadows.js` keeps the shadows of things that stand still.
- `slimo-realm-net.js` hosts a world: it steps on its own 50 ms timer, apart from drawing, and seats up to 8 players. `worker.js` uses the same `Realm` class. `server.js` is what Cloudflare starts; it loads `worker.js` and `accounts.mjs` only when needed.
- `slimo-world.js` places everything; `slimo-places.js`, `slimo-lands.js`, `slimo-trees.js` and `slimo-flora.js` draw it. `slimo-weather.js` makes clouds, rain, puddles and wet stone from the clock.
- `slimo-acting.js` is how slimes, monsters and citizens move: pure functions of time, tested by `acting.test.mjs`. `slimo-photo.js` and `slimo-photo.css` are photo mode and the postcards, which are kept as `card…` numbers in `save.totals`.
- `slimo-hide.js` finds what stands behind houses, roofs, the city walls, the hills and the mountains of the western sea, so it is not drawn (`hide.test.mjs`: lines from the eye into thousands of hidden boxes all have to hit something). `slimo-cull.js` asks it, and the picture itself, for every mesh of the main camera; it also cuts wide batches into fields (`fields`, `pieces`). `SlimoCull.on = false` switches it off, `SlimoCull.why(mesh)` tells what is known about a mesh. Mark a mesh with `userData.still = true` instead of `frustumCulled = false` when it stands still. `slimo-quiet.js` skips writes to the page that change nothing and remembers the size of the window. `slimo-pace.js` keeps the frame rate up: it draws the world smaller when a phone is too slow, and the last step in `slimo-graphics.js` makes it sharp again (`pace.test.mjs`). In `slimo-meadow-map.js` everything solid is one material, `M.all`, so a house is one draw call.
- `slimo-townhouse.js` builds the tall town houses and the eighteen shops on their ground floors: windows, balconies, roofs, awnings, goods and signs.
- `slimo-islanders.js` are the people who live on the seven islands: who, where, what they do and say (`islanders.test.mjs`).
- `slimo-townlife.js` is the daily life of the townsfolk, tested by `townlife.test.mjs`.
- `slimo-bakery.js` is all food, drinks and the cupcake. `slimo-hud.css` is what is on the screen in the world. `quests.test.mjs` tests both and every quest.
- `slimo-land.js` is the player's side: levels, skill bar, shops, keepers and friend codes. `slimo-land-view.js` draws monsters and effects.
- `slimo-ascend.js` holds the trees Titan, Tempest and Legend and ranks 4 and 5 of the older skills, tested by `ascend.test.mjs`. `slimo-ascend-ui.js` draws them and moves the body.
- `slimo-ocean.js`: how the open sea looks: the tile of small waves and foam, and the shader of the water.
- The sea and the new islands: `slimo-isles.js` (places and rules), `slimo-isle-shape.js` (ground), `slimo-isle-things.js` (what stands there), `slimo-sea.js` (water, boat, wind, loading), `slimo-seas.js` (monsters and dangers), `slimo-seas-view.js` (their looks), `slimo-isle-sets.js` and `slimo-isle-armory.js` (sets of six and boots), `slimo-coral*.js`, `slimo-candy*.js`, `slimo-carnival*.js`, `slimo-clock*.js` and `slimo-sky*.js` (rules, things, looks and set shapes of the islands 8 to 11), `slimo-sea-ui.js` (boat, chart, Index).
- `app/` is the Android app: `boot.html` (its first page), `slimo-app.js` (back button, updating itself), `build-files.mjs` (makes `app-files.json`, run it with every version), `build-apk.py` (packs and signs `Slimo.apk`), `shell/` (the Android part). `app.test.mjs` tests it.
- `PLAN.md` is the plan for everything up to 8.6. `slimo-boss.js` holds the rules of the boss fights (the Triple Counter, a rhythm and attacks for each boss, checkpoints), tested by `boss.test.mjs`. `slimo-boss-ui.js` and `slimo-boss.css` draw them.
- The Dark Isle: `slimo-dark.js` (rules), `slimo-dark-things.js`, `slimo-dark-view.js`, `slimo-dark-armory.js`; the last films in `slimo-diary.js`. The upgrade tree: `slimo-tree-ui.js`, `slimo-tree.css`. The Old Mine: `slimo-mine.js`. What hangs and flies in the city: `slimo-city-dress.js`. `balance.test.mjs` keeps the fights fair at every level.
- `slimo-gait.js`: how each monster walks, hops, flies or rolls (`gait.test.mjs`). The player's own walk is in `slimo-acting.js`.
- `slimo-air.js`: one rule for distance everywhere: how the air swallows sea, islands, people and rain, and the colour it does it with. Loaded before all shaders.
- `slimo-wake.js`: the waves a ship makes, as rings that spread from where the hull was. It draws a map of heights that `slimo-ocean.js` lifts its sheet by.
- `slimo-boat.js`: the boat, its sail, and the waves it leaves in the water (`slimo-sea.js` reads them). Steering is `steer` in `slimo-isles.js`.
- `slimo-bossland.js` - the twelve boss places: floors, walls, gates and the big thing behind the boss. What is solid there is `bossrim` in `slimo-world.js` and `slimo-isles.js`.
- `slimo-beach.js` The coast of the big island: granite, palms, bushes, straw huts, the jungle mountain. The outline itself is in `slimo-isles.js` (`join`).
- `slimo-market.js` - prices that move, special orders, trader ranks, caravans, the letters. Rules only. `slimo-market-ui.js` - the pages for them on every order board, the post of Saffra, special cargo.
- `slimo-crew-ui.js` - your crew at the rail with rods when you tell them to fish.
- `slimo-yard-ui.js`, `slimo-yard.css` - the page of the shipyard: the ship that floats and turns, the row of ships, what she can do.
- `slimo-deckhands.js` - the people on ships: finds free planks between masts, barrels and cannons, and keeps them on the deck while the ship rolls.
- `slimo-world-relay.js` - runs on Cloudflare: hands packets between a world and the friends in it, so it also works on mobile data. Browser side: `slimo-realm-net.js`.
- `slimo-garage.js` - the garages at the piers with their rolling doors, the ramp in the side of every ship, and packages that are sold one by one.
- `slimo-wagon.js` - the big wagon with crates in three layers, more wagons behind it.
- `slimo-trade.js` - orders, the cart and its packages, robbers, pay. Rules only. `slimo-trade-ui.js` - the trading house, the harbour, the depots, their workers, the boards and everything you see while you carry an order. Where they stand is in `slimo-world.js` (`trade`).
- `slimo-wilds.js` - what every attack on the giant island is built from (things that fly, roll, circle, puddles, breath, sweeps, walls of water). The lands put their monsters together from it: `slimo-spice-wreck.js`, `slimo-salt-honey.js`, `slimo-canyon-bamboo.js`, `slimo-thunder-temple.js`. `slimo-wilds-view.js`, `slimo-canyon-bamboo-view.js`, `slimo-thunder-temple-view.js` - how all of that looks. `slimo-wilds-moves.js`, `slimo-canyon-bamboo-moves.js`, `slimo-thunder-temple-moves.js` - how the bodies move. `slimo-wilds-sets.js`, `slimo-wilds-armory.js`, `slimo-salt-honey-armory.js`, `slimo-canyon-bamboo-armory.js`, `slimo-thunder-temple-armory.js` - what they carry and its shapes. `slimo-wilds-things.js`, `slimo-salt-honey-things.js`, `slimo-canyon-bamboo-things.js`, `slimo-thunder-temple-things.js` - camps, arenas and places with a name. Bodies: `sculpt/make-spice.mjs`, `sculpt/make-wreck.mjs`, `sculpt/make-salt.mjs`, `sculpt/make-honey.mjs`, `sculpt/make-canyon.mjs`, `sculpt/make-bamboo.mjs`, `sculpt/make-thunder.mjs`, `sculpt/make-temple.mjs`.
- `slimo-saffra-house.js` - the tall houses of Saffra and the fronts, goods and names of its shops. Loads after `slimo-giant-things.js`.
- `slimo-screen.js` - the full screen button, installing the game as an app, and the card for iPhones. With `manifest.webmanifest`, `sw.js` (keeps every file of the newest version on the device) and `icon-*.png`. Loads after `slimo-pc.js`.
- `slimo-giant.js` - the giant island in the north: coast, lands, roads, the plan of Saffra, the three ways over the sea, what stands where. Loads before `slimo-isles.js`. `slimo-giant-things.js` - how all of it looks. `slimo-saffra-ui.js` - people, boats, keepers and the film of the city; bodies in `sculpt/make-saffra.mjs`.
- `slimo-mixer.js` - a slider for every kind of sound; rain, sea and thunder (`sculpt/make-weather-sounds.py`).
- `slimo-gfx.js` - every graphics setting and what Auto means.
- `slimo-cheese.js`, `slimo-cheese-ui.js`, `slimo-cheese-moves.js` - the Cheese Machine, first big boss: rules, pictures, movement. Body: `sculpt/make-cheese.mjs`.
- `slimo-chick.js`, `slimo-chick-ui.js`, `slimo-chick-moves.js` - Pip, the lost chick who walks with you: what is saved and how she thinks, pictures and finds, movement. Bodies: `sculpt/make-chick.mjs`.
- `slimo-party.js`, `slimo-party.css` - friends: who is online, join, invite, who is with you in the world, call.
- `slimo-compass.js` - the compass at the top. `slimo-see.js` - how see-through skills are.
- `ARCHITECTURE.md` - how the parts fit together, on one page.
- `slimo-warlords.js`, `slimo-warlords-moves.js`, `slimo-warlords-ui.js` - the eight commanders of these camps: rules, movement, looks and sounds. Bodies: `sculpt/make-warlords.mjs`.
- `slimo-winterfront.js`, `slimo-winterfront-ui.js` - the eight army camps for levels 185 to 250: place, garrison, pay and pictures. Bodies: `sculpt/make-tundra.mjs`, `sculpt/make-frost.mjs`.
- `slimo-teleport.js`, `slimo-teleport-ui.js`, `slimo-teleport.css` - teleport to places and friends, and beginning in the Farlands.
- `slimo-bigslap.js`, `slimo-bigslap-ui.js` - winding up for a big slap, the slap together, and what enemies are made of (sound of a hit).
- `slimo-bug.js` - the BUG? button: a picture with the buttons on it, a text, sent to `/api/slimo/bug`. The reports lie in the storage `slimo-bugs` of the Cloudflare account (keys `bug:time:id`), 90 days.
- `slimo-count.js` - counts how far people get, without names; `numbers.html` shows the sums to the owner.
- `slimo-moments.js` - great moments as clips or pictures; `slimo-quiet.js` - the screen that rests, the clean screen and friends' health.
- `slimo-deeds.js`, `slimo-deeds-ui.js` - the journal with deeds and titles, small bosses in the yard, and meeting a boss again.
- `slimo-soul.js` - what a slime feels and when it shows it; the poses are in `slimo-acting.js`.
- `slimo-eggball.js`, `slimo-eggball-ui.js` - Egg Ball: the match with its physics and bots, the field, the score. Bodies: `sculpt/make-eggball.mjs`.
- `slimo-finds.js`, `slimo-finds-ui.js`, `slimo-finds-moves.js` - secrets: hollow hills, left camps, old things, the captain's chest. Bodies: `sculpt/make-barrow.mjs`.
- `slimo-happen.js`, `slimo-happen-ui.js`, `slimo-happen-moves.js` - things that happen in the world by themselves, the travelling merchant and hats for Pip. Bodies: `sculpt/make-happen.mjs`.
- `slimo-coop.js`, `slimo-coop-ui.js`, `slimo-coop-moves.js` - your yard with coop, garden and trophies, and the twelve lost chickens. Bodies: `sculpt/make-coop.mjs`.
- `slimo-chase.js` - the beginning you play: the yard inside the first film, the thief and his chase through the city, the drawing of loose things. `slimo-smash.js` - how loose things fall, roll and break (rules, no browser needed). Bodies: `sculpt/make-chase.mjs`.
- `slimo-front.js`, `slimo-front.css` - the main menu, your chicken on the beach behind it, invitations by link (`#w=CODE`). `share.jpg` is the picture of the link.
- `slimo-day.js` - the hours of a day: colours of sky, light and clouds, where sun and moon stand.
- `slimo-planet.js` - from the ground into space: the round planet, its air and the stars. `planet-map.jpg` is the real map from above.
- `slimo-jet-sound.js` - how a jet sounds from where you stand: delay, Doppler, sides, the boom. Layers: `sculpt/make-jet-sounds.py`.
- `slimo-jet-air.js` - what the air does with a jet: vapour, trails, cone, hot air, clouds, spray, rough air.
- `slimo-hangar-ui.js` - the hangar: parts and weapons for the jet.
- `slimo-jet.js` - the prize for the last boss: a jet of this game's own design. How it flies, where it may land, and that nothing up there bites. `slimo-jet-ui.js` steers it, hangs the camera behind it, draws it and makes its sound. Body: `sculpt/make-jet.mjs`.
- `slimo-clouds.js` - the sky: clouds with volume in layers, lit by a short ray to the sun, drawn small and laid over the picture; also their shadows on the ground. Its noise is `clouds.bin`, made by `sculpt/make-clouds.c`.
- `slimo-skim.js` - what a jet does to the sea: pressed and torn water when it flies low, sheets of spray when it touches, rings when it stands on its fire, a column when it falls in. The white on the water is in `slimo-boat.js` (`skim`, `patch`), the waves are `slimo-wake.js`.
- `slimo-acts.js` - acting by real people for the films: takes from the CMU motion capture library (free for every use) carried over to Beethoven and Dracula, hips, hands, elbows, knees and feet, with blends between takes.
- `slimo-farroad.js` - the road to the Farlands: rules of the fight over the western sea (two jets, two warships, the big carrier), pure. `slimo-farroad-ui.js` draws and sounds it, `slimo-farroad-films.js` holds its three films. Bodies: `sculpt/make-navy.mjs`. Songs: `music-boss-road.mp3`, `music-boss-carrier.mp3`. `slimo-fjord.js` holds the mountains out there as one map of heights: rules, picture and paper map all read it.
- `slimo-tale.js` - the tale of the road to the Farlands: how far you are, pure rules. `slimo-tale-films.js` is the film of the last percent, `slimo-snow-cast.js` the two men in the command room with their own shader and light, `slimo-tsar.js` the big cloud, `slimo-ruins.js` sinks the old island for whoever has seen it, `slimo-chart.js` the harbour officer, the navigator and the ships in Saffra afterwards.
- Movement of the two men: the data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217. Bodies start from MakeHuman (CC0), voices from ElevenLabs.
- `slimo-dracula.js` - Count Dracula, a joke: where he sits, his close-up, his coin. Body: `sculpt/make-dracula.mjs`.
- `slimo-capital.js` - Veliky Morozgrad, the capital in the Farlands: streets, canal, bridges, about 900 houses, market, terrace, palace, and where you can walk (rules only; laid into the land by `slimo-farzone.js`). `slimo-capital-view.js` draws it with the kit of `slimo-farzone-view.js`; every sector of houses has a light copy for far away. People: `moroz` in `slimo-islanders.js`.
- `farlands-map.webp` - the map of the Farlands: the owner's drawing without its frame and lettering, made by `sculpt/farlands/chart.py`, laid west of the storm on the one big map (`slimo-atlas.js`: `land9`, `clouds`, `puffs`); fog covers the west until the story opens it.
- `slimo-santa.js` - the film of the first flight, and how its people move. Bodies: `sculpt/make-santa.mjs`. The owner of the game has the jet from the start. His voice (`santa-*.mp3`) is a recording the owner chose: "Ho ho ho" - Santa voice (Roomy), by Joshua Chivers; its licence is his to check.
- `slimo-film-sound.js` - the sound of a film: six roads (voice, room, foley, engine, blast, music), every sound on the clock of the film, standing somewhere, with distance, Doppler, echo and what is in the way; the rest steps back for a voice; `stop()` ends all. What plays when stands in `slimo-tale-films.js`. Recordings: `film-*.mp3`, made by `sculpt/make-film-sounds.py` and `sculpt/make-film-score.py` (ESC-50 clips marked CC0, Kenney, fastmotion, VCSL, FluidR3).
- `slimo-shock.js` - where you stand when the front of the blast arrives: grass, cloths, a hut, glass, tins, paper, each with its own moment, and the blow to the lens.
- `slimo-farlands.js` + `farlands.bin` - the ground, ways, bridges, places and countries of the Farlands, traced from the owner's map by `sculpt/farlands` (trace, layers, heights, export). Data and questions only. Checked by `farlands.test.mjs`.
- `slimo-farzone.js` - the Farlands as a place in the world (west of x = -9000): how high, where you can walk, ways, bridges with names of their own, houses, trees, checkpoints, the journey there and back with one number each, what is saved. Shared by page, realm and account server. Checked by `farzone.test.mjs` with the real rules of walking, flying and sailing.
- `slimo-lake.js` - the frozen lake of the Farlands: town, holes to fish in, ship, ice cathedral, tower, lanterns, the race. Rules only, laid into the land by `slimo-farzone.js` (`lake.test.mjs`). `slimo-lake-view.js` draws it. Its fish are the place `baikal` in `slimo-fishing.js`.
- `slimo-mall-view.js` - the two shopping halls of the capital: front, glass roof, dome, forty shops and every kind of goods (`GOODS`). Where they stand and what is solid: `MALL`, `MALLS`, `mall()` in `slimo-capital.js`. What the keepers sell: `SELL` in `slimo-farzone-ui.js`.
- `slimo-train.js` - the train of the Farlands: timetable from the clock, cars on the rails, seats, who waits for it, picture, smoke, sound. Getting on and off is in `slimo-farzone.js` (`trainOn`). `clock.shift` moves it to another moment for pictures.
- `slimo-car.js` - how the boat drives on tires: grip, steering, brakes, ground. Rules only, page and world call the same `step`.
- `slimo-tires.js` - tires for the little boat: the workshop in the capital, its page, the wheels. What they cost and where they may drive: `TIRES`, `drive` in `slimo-farzone.js`.
- `slimo-lid.js` - the strange clouds over the mountains on the way to the Farlands. The rule is `lid`, `press` and `back` in `slimo-farroad.js`.
- `slimo-s400.js` - the air defence of the Farlands: radar lock, rockets, the free way for the jet, the batteries. Where they stand and what they guard: `SITES`, `guarded` in `slimo-farzone.js`.
- `slimo-crowd.js` - the crowd of the capital and how it steps aside. `slimo-finery.js` - flowers, cords, banners, benches, figures of the capital (what is solid is told by `build` in `slimo-capital.js`).
- `slimo-citadel.js` - fence, tanks and shells of the palace (rules); `slimo-citadel-view.js` - how they look, the star and the lights. The palace itself: `palace` in `slimo-capital-view.js`.
- `slimo-wares.js` - how the goods look that only the shops of the capital sell (which shop, name and price: `ONLY` in `slimo-solo.js`, food: `shop` in `slimo-bakery.js`; keepers: `SELL` in `slimo-farzone-ui.js`).
- `slimo-fair.js` - snowball range, parcels, snowman, fireworks: rules and places; `slimo-fair-ui.js` - how they look and are played.
- `slimo-scope.js` - the sights on the three weapons: optics, second lens, marks, first person pose, aim button.
- `slimo-farhand.js` holds the Arsenal, the skill page behind all the trees: three weapons you hold, each with four skills that lie on your buttons while it is out (`farhand.test.mjs`). `slimo-farhand-ui.js` draws the weapons, the weapon button and the page. `slimo-farhand-fx.js` draws every weapon skill. `slimo-gunlight.js` is the light they are made of: beams, lightning, fire, rings and sparks in one draw call, and things made of golden light. (`slimo-arsenal.js` is something else: models of older swords.)
- `slimo-skillshow.js` draws the looks of the older skills: meteors, lightning, tornadoes, the falling mountain, ice, tentacles, clocks and stars (`skillshow.test.mjs`).
- `slimo-skillwild.js` draws the second half of them: the stone fist, golden knights, shadow hands, roses, the flower with jaws, the shark and the great tree.
- `slimo-farboss.js`: the bosses of the Farlands, rules only: where they stand, their health, their attacks, the shells of Domna. `farboss.test.mjs` tests it.
- `slimo-farboss-moves.js`: how they move. Bodies: `sculpt/make-domna.mjs`, `sculpt/make-vodyan.mjs`, `sculpt/make-leshak.mjs`.
- `slimo-farboss-ui.js`: what their attacks look like, the breaking shell, the smoke, the song, and the casting yard around Domna and the frozen pond of Vodyan, the clearing of Leshak.
- `slimo-speedtest.js`: the speed test in the options, names the slow part.
- `slimo-zimovey.js`: the last boss, rules only: when he does what, where it hits, the three phases, flying, the cold round him (COLD), one blow (KILL). `zimovey.test.mjs` tests him.
- `slimo-wyrm.js`: how the dragon moves: the key poses of all he does, weight, feet, tail, neck, wings. No picture, no page. Body: `sculpt/make-zimovey.mjs`.
- `slimo-wyrm-ui.js`: what comes out of him (breath, ice, snow), his flight on the screen, his death, the field in front of the Frozen Crown and its spires.
- `slimo-painted.js` - painted ground squares, made on the card at the start: snow, wood floor, tundra, rock, way, ice, cobbles.
- `slimo-worldmap.js` - the picture of the map: `relief()` tells height and colour of any place, tiles, shaders, fog of war (`field`, `been`). `slimo-atlas.js` - its page: camera, names, marks, card.
- `slimo-orbit.js` - space: the way round the globe, the lights over the places, coming down. `slimo-earth.js` the 48 empty places (rules, one recipe for all), `slimo-earth-view.js` how they look (ground, trees, far trees as pictures of themselves, animals).
- `slimo-thunderhead.js` - the great storm in the west as a shape for the cloud drawing in `slimo-clouds.js`. `slimo-lid.js` and the wall in `slimo-farroad-ui.js` are what the lowest quality sees instead.
- `slimo-farlife.js` - life in the Farlands: streets, passers-by, guards, patrols, your disguise, suspicion and alarm, jets overhead. Rules first, picture below. `slimo-frost-moves.js` - how the Snow Elves move, bodies in `sculpt/make-frost.mjs`. The enemies of an alarm come from `slimo-farzone.js` (`faralarm`).
- `slimo-taiga.js` - the woods of the Farlands: painted trees near you, light ones far away, three lists of fields.
- `slimo-farzone-view.js` - how it looks: ground in tiles, snow, woods, port, marsh post, ironworks, station, bridges, wall and skyline of the capital, smoke, snowfall, depth of the water for the sea.
- `slimo-farzone-ui.js` - fetching the ground, the dark moment on the way, names of places, goals, signs, the map (M), wind.
- `Slimo-Farlands-Mandatory-Rules.md` - the rules of the owner for all work, and the blueprint of the Farlands. `CLAUDE.md` points to it.
- `slimo-maestro.js` - the last boss: a realistic man at a piano, alone on an island in the far south. His fight runs on the beat of his song: patterns, the rhythm bonus, when he starts and stops. `slimo-maestro-moves.js` moves him, `slimo-maestro-ui.js` draws the stage and what falls from above and plays the song in step with the fight (`music-boss-maestro.mp3`, three parts of 32 bars, a recording of its own of Beethoven's Symphony No. 5 with the FluidR3 sounds, MIT). His body: `sculpt/make-maestro.mjs`.
- `slimo-tall.js` - the last island, far in the east: four steps, three ramps, cliffs, what stands where, and the rules of the wave. Loads before `slimo-isles.js`. `slimo-tall-lands.js` - its monsters and bosses, `slimo-tall-moves.js` - how they move, `slimo-tall-things.js` - rocks, waterfalls, plants, camps and arenas, `slimo-tall-armory.js` - its four sets, `slimo-bigwave.js` - the wave you see and hear. Bodies: `sculpt/make-tall.mjs`.
- `slimo-paths.js`, `slimo-paths-ui.js` - the four trees Shadow, Winter, Wild and Tide: rules, and how they look.
- `three-r128.min.js` - three.js r128 with changes that draw the same picture with less work: `sculpt/make-three.py` lists and makes them (the untouched file is in `vendor/`).
- `slimo-howto.js` - the guides with pictures. `sculpt/make-guides.py` packs their pictures into `guides.bin`.
- The owner listened to every sound on 27 December 2026 and marked 76 as bad. What he asked for: `sculpt/sound-real.py` (the takes in `sounds.bin`), `sculpt/make-real-files.py` (rain, sea, thunder, jet, bomb), `sculpt/make-voices.py` (tavern), `sculpt/cut-voices.py` (general, commander, harbour radio, all of Dracula: voices designed with ElevenLabs on the owner's free plan, so non-commercial use with credit, which stands in the audio credits). They come after, and win over, `make-weather-sounds.py`, `make-jet-sounds.py` and `make-film-sounds.py`. `sculpt/sound-library.py` finds the recordings, all CC0: Freesound clips by qubodup, TiesWijnen, brzozowsky, Henrythetrain, roboroo, Sojan and others (list: DevWolf11/Overbuilt, pull request 58), clips of ESC-50 marked CC0, OpenGameArt (zuujis-cc0), rubberduck's packs and Warfork (lavenderdotpet/CC0-Public-Domain-Sounds), Kenney.
- `slimo-sounds.js` - plays the takes in `sounds.bin`, which `sculpt/make-sounds.py` mixes from public domain recordings (`sculpt/sound-sources.py` finds them) and struck notes. `slimo-audio-synth.js` is only the stand-in until that file is loaded.
- `slimo-gifts.js` - what the owner may give to a player; the browser and `accounts.mjs` both use it. `slimo-gifts-ui.js` - the gift box, and what happens when a gift arrives.
- `slimo-seafoes.js` - the creatures that hunt big ships and the three great ones: the Old Kraken, the Storm Serpent, the Last Captain. Rules only. `slimo-seafoes-ui.js` draws them, the marks on the water and the boss bar; `slimo-seafoes-moves.js` moves them; bodies in `sculpt/make-seafoes.mjs`.
- `slimo-storm.js` - the storm at sea: the clock of its song, and how rain, waves, lightning and camera follow it.
- `slimo-firm.js` - solid parts of rocks and ruins, measured by a robot, not by hand. Loads before `slimo-world.js`.
- `slimo-atlas.js` - the map: one sheet from the whole sea down to a single house, painted from the real ground in finer and finer tiles; places, picking one, travelling.
- `slimo-games.js` - the fifteen island games: places, rules, stars, the mad day. Rules only, robots play them in `games.test.mjs`. `slimo-games-ui.js` - the giants, the hosts, everything that moves, the card, friendship with an island. `slimo-games.css` - its look.
- `slimo-fishing.js` - fishing: places, fish, tricks, rods, bait, the fight, levels, how many fish your ship holds. Rules only. `slimo-fishing-ui.js` - the places, all fish, the rod, the fight on the screen, the fish book, the market stall. The cart that takes them there is in `slimo-trade.js`. `slimo-fishing.css` - its look.
- `slimo-guns.js` - cannons you merge: kinds, steps, what each does, what the sea gives. Rules only. `slimo-guns-ui.js` - how they look and the table in the shipyard.
- `slimo-fleet.js` - your own ship: four sizes, five parts to improve, cannons, damage and the wreck. Rules only. `slimo-fleet-ui.js` - the shipyard, the ship under you, cannon fire, walking on deck and the page where you buy ships.
- `slimo-recipes.js` - the pairs of swords, shields, helmets and armour that merge into something new, with a riddle for each. Rules only.
- `slimo-recipe-armory.js` - the shapes of the 24 merged things. `slimo-merge-ui.js` - the Merge page at the blacksmith, the book of finds and the reveal.
- `slimo-ship.js` - builds every ship in the game, from the fishing boat to the galleon: hull, decks, masts, sails, cannons, cargo.
- `slimo-sealife.js` - the eight ships that trade between the islands and where they sail. Rules only.
- `slimo-sealife-ui.js` - draws them and their crews, the dolphins, the whale, turtles, gulls, flying fish and the crates that drift by.
- `slimo-roadlife.js` - who travels on the six safe roads, where they rest, and what happens when two of them meet. Rules only.
- `slimo-roadlife-ui.js` - draws them, their carts, the lanterns and the rest stops. `cart()` and `haul()` are also for the cart you pull yourself.
- `slimo-look.js` - the colour themes of the menus, from Tracky: swaps plates, words and brass in every style.
- `slimo-glass.css` - the look of the whole interface: fonts, colours, frames, the first screen. Loaded last.
- `slimo-home.js` - where your slime sits behind the main menu, and in what light.
- `slimo-rivers.js`: the river in the woods and the lava of the Forge Wastes, their beds, banks, stones and foam.
- `slimo-rocks.js`: mountains, buttes, basalt and crystal cliffs. Each one has a shape of its own, made from where it stands.
- `slimo-isle-grass.js`: where grass grows on the islands, how high and in which colour.
- `slimo-fire.js`: every flame in the world, one draw call.
- `slimo-treasure.js`: treasure maps. Where a treasure lies, how the map is drawn, digging it up, what is in the chest.
- `slimo-town-moves.js`: how shopkeepers and citizens move, and how they take a slap. The shopkeepers' bodies are in `sculpt/make-town.mjs`, the twenty citizens in `sculpt/make-folk.mjs` (workshop: `sculpt/folk.mjs`), who does what is in `slimo-city.js`.
- `slimo-film-moves.js`: how the cast and the sets of the films move: the chicken, the rat, flames, a palm. Bodies: `sculpt/make-films.mjs`.
- `slimo-models.js`, `slimo-moves.js`: draws the sculpted monsters in `models/` and moves their bones (`models.test.mjs`). `sculpt/` makes those files: `node sculpt/build.mjs [kind]`. A monster without a file uses its simple body in `slimo-land-view.js`.
- `slimo-legend.js` holds the rules of 4.0: hit streak, mutations, boss souls, pets, cursed totems, the raid, bounties, errands, and what a cloud save or a score may contain. Its `extend()` adds them on top of the world class in `slimo-realm.js`. `slimo-legend-ui.js` and `slimo-legend.css` draw all of it. `legend.test.mjs` tests it. Saves and scores are stored by `accounts.mjs` (`/api/slimo/save`, `/api/slimo/score`, `/api/slimo/boards`).
- `slimo-secrets.js` holds the rules of shrines, cracked walls and runaway chests, `slimo-secrets-ui.js` draws them. `slimo-nature.js` is wind, insects, dust and birds. `slimo-soundscape.js` makes the sound of the world and bends the pitch. `slimo-talk.js` draws speech bubbles. `slimo-sunlight.js` makes the sun rays and the time of day. `check-sunlight-gl.py` tests the older ray shaders only.
- `slimo-hints.js`: small tips for new players. They never stop the game and are gone once you did the thing.
- `slimo-guide.js` finds the way round buildings and through the gates, and draws the arrows. `slimo-save.js` writes the save, keeps a good copy beside it and makes the save codes.
- If the host of a friend world disappears, the next friend opens a new world under the same code and the others join it (`recover` in `slimo-land.js`). If nobody answers, you go on in your own Slimo City.
- Coins, level, skills, relics and clothes are saved in `localStorage` under `slimoSolo1`, with the arena progress.

Town is safe. Players can hurt each other only inside the gold ring.

## Deploy and develop

Use Node.js 24 or newer. Install pinned dependencies with `npm ci`.

```sh
npm run build:live-client
npm run check
npm test
```

`npm run dev` uses Python 3 to serve the static frontend at `http://127.0.0.1:8765`. Account and multiplayer APIs require the configured deployment. `npm run deploy:worker` first rebuilds `slimo-live-client.generated.js`, then deploys with the pinned Wrangler. Do not edit the generated client by hand.

Deploy to the existing Worker/account and retain its secrets and Durable Object namespaces. The configuration retains the v1 migration for `GameRoom`/`SlimoAccounts` and v2 for `DuelRelay`. Meadow protocol is **9**, so the site and the Worker have to be updated together; friend-duel protocol is **8**. Google Identity Services must authorize `https://slimo-ten.vercel.app`; set the Google client ID and Owner email in Cloudflare configuration. Existing credentials were preserved by this update.

All game assets, libraries, build commands and tests now live in this one folder. See `DEPLOY-FROM-PHONE.md` for uploads and server deployment. `npm run verify:worker` checks the configured Worker's public protocol versions.

## Validation limits

327 automated tests pass. Both sunlight shader programs compiled and linked with Mesa OpenGL ES. A rendered depth/shadow test produced scattering for visible light, none for blocked light, and less scattering when foreground depth shortened the ray. Optional reproduction on Linux with Mesa/EGL:

```sh
node export-sunlight-shaders.mjs /tmp/slimo-shaders.json
python3 check-sunlight-gl.py /tmp/slimo-shaders.json
```

This cinematic release is deployed to the existing Worker. All 17 versioned browser assets were read back and their hashes checked; the deployed Atomic source matches this package. All seven Atomic shader programs compiled and linked with Mesa OpenGL ES. Full browser/device rendering and signed-in two-player performance are not verified by these tests. No measured phone FPS gain or lower Oman ping is claimed.
