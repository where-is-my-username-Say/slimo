# Powers: the solo roguelike, rebuilt

- 29 new powers with three ranks and 12 gold fusions replace the old stat upgrades in Champion Road, the Gauntlet and Practice. Every power changes how you slap, spit, dodge, use Nova or survive. Examples: homing magma shards, chain lightning, black holes, ghost fists, lava trails, slime families, exploding slimelings, turrets and bullet time.
- Owning both halves of a fusion offers it as a gold card. Cards say what they combine with.
- Fire, ice, storm and toxic react with each other: Steam, Overload, Deep Freeze, Combust and Outbreak.
- Runs start with a pick. The Gauntlet has rerolls, and beating a boss gives a second pick and another reroll. Solo card screens have no clock.
- Enemies scale up instead of powers scaling down: five kinds of small slime, bigger and faster waves, eight elite modifiers (up to four at once), and bosses that call for help, use more attacks in later cycles and have a final phase.
- Old perks on Champion Road are refunded as points to spend on powers.
- Rules are in `slimo-powers.js`, the simulation in `slimo-run.js` and the drawing in `slimo-run-view.js`. They run only in solo fights. Friend duels and Open Meadow keep their skills, protocols and results.
- Full-screen impact frames now have at least 0.9 s between them, so fast builds do not flicker.

# Jiggle physics, impact frames, menu motion and the Owner set

- Spring-damper secondary motion (`slimo-motion.js`) on the body, every hat and its tip, laurel leaves, halo, horns and arms. It reacts to starts, stops, jumps, landings and hits, has hard limits, and hats can lift but never sink into the head.
- Impact frames last 1 to 3 drawn frames, with a 450 ms minimum gap and their own switch in Settings. Added hit-stop by weight (solo fights pause on contact), camera shove along the blow, sharp sparks and flag gusts.
- Buttons press, spring back and throw small sparks. Menus pop, slide and blur in and out (`slimo-ui-motion.js`, `slimo-ui-motion.css`). Reduce motion turns these off.
- Owner animations: idle, walk, finisher, Royal bow and Meteor. They use the existing server flag that is set when both duel clients agree that an account beat the Owner. The Worker refuses locked emotes and adds `royal` to the Meadow roster. **Deploy the Worker** for Open Meadow emotes to work. Protocols are unchanged.

# Knockouts and softer shading

- New knockouts in `slimo-knockout.js`: launch and melt, pop into mini slimes, and pancake, chosen by the finishing hit. The hat flies off and a small ghost leaves. Reduce motion shows a simple melt.
- The knockout camera stays on the loser, buttons fade out and the K.O. text sits above the action. The old staged finish moves and the black flash over knockouts are gone.
- Slime outlines use the slime's own colour, ground shadows are lighter and hard dark reflections are removed.

# New renderer

- `slimo-graphics.js` adds sky reflections, contact shadows, light shafts in every arena, glow, a colour grade per arena and edge smoothing.
- Jelly shading for slimes, stone and soil relief, animated lava, mirrored ice and glossy floors, flame shaders, a crowd of small slimes, dense wind-blown grass and leafier trees.
- Quality 0 and browsers without WebGL 2 draw the scene directly. If the frame rate stays low, adaptive mode lowers resolution first, then drops the costly passes.
- Fight rules, timing and online protocols are unchanged.

# Champion Road: solo campaign, gauntlet, arenas and rewards

- Solo play no longer needs an account. Sign-in opens only for online modes.
- Champion Road: 12 rivals in four worlds, each with its own fighting style, look and star goal. Four bosses have a special power and speed up at half health.
- Endless Gauntlet: health carries over (28% heal per wave), one skill draft per wave, a boss every fifth wave, saved best.
- Four arenas built on the Colosseum: Candy Coliseum, Frostbite Rink, Ember Pit and Midnight Court, each with a rule. All are selectable in Practice.
- XP, levels, perk points, coins, three daily quests, and a wardrobe of 12 colours, 15 hats and 7 trails. Progress is saved in the browser (`slimoSolo1`).
- Rivals use jump slams, charged spits and baits, marked with a "!" first. Practice rivals use the same AI.
- New phone-first lobby, combo counter and results screen. Solo fights can also be played upright.
- Fixed: Slap Echo or Afterparty in a Classic practice threw an error on the third slap or Nova and froze the game.
- Solo code connects through `SlimoHooks` and does nothing online. Meadow protocol 5 and duel protocol 8 are unchanged. Rebuild and deploy the Worker to update `/api/slimo/play`.
- New files: `slimo-solo.js`, `slimo-solo-ui.js`, `slimo-solo.css`, `slimo-arenas.js`, `slimo-wardrobe.js`, `solo.test.mjs`.

# Bouncy jump combat, upward spits and Suplex City counters

- Triple jump height with full-speed air movement.
- Tap Slap in the air to dive; hold then release for a stronger, vulnerable charged slam.
- Actual 3D spit trajectories and swept collision can interrupt airborne charges.
- Perfect dodge or a facing, early slap counters a diver with a grab, flip and suplex slam.
- Shared simulation for practice, friend duels and the Meadow Worker; damage only in the ring.
- Procedural anticipation, squash/stretch, landing springs, impact feedback and reduced-motion support.
- Meadow 5 / duel 8 carry full height, charge and projectile velocity with matching client/server.
- 115 tests pass, including actual Worker input, 3D hits, charges and counter timing.

# Stronger dodge + triple-size Atomic with a session aura

- Strengthened all three dodge-upgrade ranks and aligned browser/Worker values.
- Fixed Meadow invulnerability being cut short when dash movement ends.
- Enlarged the entire Atomic cinematic to 3x and added a persistent violet aura.
- Kept Atomic state through rounds/rematches; clear it only on leaving/removing a caster.
- Resynchronized missed casts through host keyframes and Meadow session state.
- 101 tests pass, covering late joins, missed events, recasts, cleanup and actual upgraded protection.

# Exact cinematic Atomic + flat upload package

- Replaced the previous Atomic effect with the exact uploaded `slimo-atomic.js`.
- Kept server permission/cooldown enforcement and multiplayer cast broadcasting.
- Flattened bundled libraries, build tools and tests; updated all loading/import/npm paths.
- Included all audio and a rebuilt, matching Worker-hosted frontend.
- Slime model and basic fight behavior retained.

# Current Slimo release

Published to the existing `slimo-meadow` Worker on 18 November 2026 (Asia/Muscat). Updated browser entry: https://slimo-ten.vercel.app/api/slimo/play.

## Lighting

- Remove the decorative triangular beam mesh and its visibility controls.
- Integrate single-scattering sunlight using scene depth and the existing packed directional shadow map. Foreground depth stops the ray march; shadow samples block light. Use 12 samples on medium and 20 on high, a quarter-resolution target and depth-aware upsampling. Encode low-intensity light to preserve precision in the color target.
- Match the sky sun to the directional light, keep the sky centered on the camera, and move the shadow region with the player. Enable shadows on nearby instanced forest/solid landmark geometry. Reduce the old uniform haze slightly to balance the added scattering.
- Retain direct-light fallback for low quality, reduced motion and unsupported depth textures. Release old targets on resize and restore renderer state after each pass.

## Network

- Keep 20 Hz Meadow simulation and active snapshots. Send five snapshots per second when everyone is idle, while always sending a first snapshot immediately and reacting to gameplay events.
- Copy only player/projectile rows within 80 m into each recipient's snapshot, always retaining the local player and owned projectiles. Preserve protocol, byte layouts and per-client input ACKs. Remove models whose poses leave the interest set.
- Send unchanged stationary input as a 180 ms heartbeat, retaining normal movement cadence and immediate action sends. Avoid idle input replay in prediction.
- Bound input queues and reliable-input fallback so congestion cannot keep adding larger input packets behind delayed motion. Lower state queue thresholds where the runtime exposes buffered byte counts.
- Preserve measured room RTT. The existing Middle East location hint remains best effort. Latency from the user's network has not been measured after this release.

## Included previous repairs

- Authenticated room-scoped friend-duel relay, post-rotation join authorization, host confirmation before guest welcome, retryable invitations and safe guest replacement.
- Eight roguelike spell upgrades in the regular draft, with three ranks, existing move triggers, host simulation and visual effects. No independent spell HUD or mana bar.
- Four-times-larger Meadow, new landmarks/map navigation, safe-zone feedback and ring-only damage.
- Earlier audio fallbacks, optional synthesized cues, music retry/crossfade repair, mobile input/focus fixes and cached rendering/HUD work.

## Evidence

- `npm run check`: syntax, 198 unique HTML IDs, 14 ordered scripts and 18 audio files.
- `npm test`: 87 passing tests covering audio, controls, Worker/browser packets, idle and active cadence, spatial interest, queue limits, relay authorization/replacement, roguelike drafts/spells, map construction and effect/resource cleanup.
- Both sunlight shaders compile/link in Mesa OpenGL ES. Controlled rendering gives RGB-sum 45 for lit scattering, 0 for a blocked shadow map and 6 with closer foreground depth. This validates shader behavior, not phone appearance or frame rate.
- Wrangler dry-run bundles the Worker with all three existing Durable Object bindings.
- Production upload succeeded; read-back confirms all 15 asset hashes, removal of the beam mesh, integration of the volumetric renderer and network helpers, unchanged protocols (Meadow 4 / duel 7), and preserved account/Meadow/duel namespaces and secrets.
- The local browser could not launch in this environment. Real-device visuals and authenticated multi-phone performance remain to be checked.

Graphify was consulted during the earlier repair in `genghis-s-workspace` for `where-is-my-username-Say/slimo`. Its promoted graph was at `2c7501d625f9ce54370a3e2a8f9178dcb1fbb1cd`, older than these changes; it is not evidence that this release has been indexed. The current source and deployment read-back are authoritative for this update.
