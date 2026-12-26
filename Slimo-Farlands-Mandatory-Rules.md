# Mandatory game development and quality rules

**SLIMO  /  Farlands · The Empire of the Snow Elves  /  Levels 125–250**

**Standing project instructions for Claude and every contributor**  
Applies to generation, implementation, fixes, refactors, ports, optimization, content updates and later releases. Use the engineering rules throughout Slimo. Use the regional rules when work touches Farlands or the systems it shares with the original world.

> A mountain is finished when its base meets the terrain, its ridges read from the sea, its paths work in both directions, its caves agree with collision, its shadows and distant forms agree, and it survives reload, camera movement and multiplayer. A screenshot of its summit proves only the silhouette.

## How to use this document

Keep this file in the repository as a standing reference. Put the following short instruction in the existing project instruction file, such as `CLAUDE.md` or `AGENTS.md`, and preserve the other instructions already there. If the project uses a different path, change the path in the instruction. A separate chat attachment must be supplied again when a new session cannot access it.

> Read `Slimo-Farlands-Mandatory-Rules.md` before planning or coding. Apply its object, placement, gameplay, performance, persistence and verification requirements to every affected system. Use the six-region Farlands blueprint. Report actual test evidence and every unverified item. Keep these requirements through future edits.

**Scope of this handoff.** This is a specification for implementation and acceptance. The example contracts, thresholds, landmarks and tests below do not establish that a feature already exists or passed in the game. Verify the current checkout before integrating. Keep working through safe fixes and retests without waiting for routine approvals.

| Start here | Use it for |
|---|---|
| [01 · Working rules](#01-working-rules) | Scope, risks, exceptions and required evidence |
| [02 · Map authority](#02-map-authority) | Scale, axes, levels, visual interpretation and area checks |
| [03 · Placement register](#03-placement-register) | Traceable starting positions for terrain, roads and landmarks |
| [04 · Regional construction](#04-regional-construction) | All six regions, their landmarks and playtests |
| [05 · Slimo integration](#05-slimo-integration) | World boundaries, elevation, networking and save compatibility |
| [06 · Object contract](#06-object-contract) | Shared factories, ownership, transforms and collision |
| [07 · Foundations and traversal](#07-foundations-and-traversal) | Mountains, trees, settlements, bridges, railway, water and ice |
| [08 · Art and presentation](#08-art-and-presentation) | Visual identity, materials, animation, audio and cameras |
| [09 · Playable progression](#09-playable-progression) | Routes, encounters, XP, checkpoints and multiplayer |
| [10 · Streaming and budgets](#10-streaming-and-budgets) | Android, desktop, loading, memory and teardown |
| [11 · Automated validation](#11-automated-validation) | Failure codes, repairs, negative tests and reports |
| [12 · Reference checks](#12-reference-checks) | Small executable JavaScript example and regression fixtures |
| [13 · Verification and completion](#13-verification-and-completion) | Build order, test routes, evidence and release decision |
| [14 · Reference notes](#14-reference-notes) | Source locations and assumptions to recheck |

## 01 Working rules

### Before editing

Work as a senior game developer, technical artist, level designer, physics engineer and QA engineer. For each requested feature, answer the questions below in the implementation plan or change record. Keep the record proportional to the change. A one-line material correction still needs a before-and-after comparison in the relevant lighting.

1. **Purpose.** What does the player see, reach, touch, ride, enter, fight, collect or hear? What should remain inaccessible?
2. **Place.** Which region, map, floor, chunk, route, environmental state and neighboring objects are involved? Is this a visible landmark from another region?
3. **Dependencies.** Identify terrain, collision, support, navigation, renderer, assets, shaders, sounds, camera, UI, saves, replication, app package and fallback dependencies. Locate their actual owners in the checkout.
4. **Failure cases.** Predict at least one spatial failure, one gameplay failure and one lifecycle failure for any new world feature. Include a failure that becomes visible only from behind, below, in flight or after reloading.
5. **Contact.** Specify the outcome of walking, sprinting, jumping, dashing, sliding, falling, shooting, attacking, driving, flying or forcing the camera against the object wherever those actions are possible.
6. **Authority.** Decide which state belongs to the simulation, which belongs to the player and which is purely cosmetic. Identify who may award progress and who restores it.
7. **Lifecycle.** Define first load, near and far detail, rebuild, interruption, cancellation, death, skip, reconnect and disposal. Identify the last valid state if loading fails.
8. **Acceptance.** Name a measurable success condition and a deliberately broken test case. Capture the old behavior before changing any shared system.

### Rules that survive every change

- Inspect existing code, assets and tests first. Extend working systems. Preserve the original islands, combat, account data, multiplayer, routes, player equipment and control schemes.
- Every generated object needs an owner, stable identity or stable instance key, coordinate space, support policy, collision policy, visual policy, streaming policy and cleanup path.
- Build all required parts together. A visible bridge requires a traversable deck, believable supports, reachable approaches and a safe unloading rule. A locked door needs a state owner, blocking geometry, prompt, animation and persistence.
- A missing detail in a prompt is a reason to apply ordinary engineering requirements. It does not authorize inventing story outcomes, changing monetization, deleting content, resetting saves or replacing the engine.
- Reject silent fallbacks that hide failures. Examples include placing everything at the origin, swallowing an asset exception, disabling collision, making a material double-sided to hide broken winding, or lowering quality until a bug disappears.
- Test intentional exceptions. A hanging icicle needs a valid ceiling, a floating crystal needs a declared motion envelope, a ship needs a water reference, and a decorative distant mountain needs a clear boundary between scenery and playable land.
- Fix the generator, source asset, rule or shared query that caused the defect. Regenerate affected outputs. Keep a regression test that fails with the original defect.
- Never report a build, a visual inspection, an interaction, a performance number or a multiplayer result that was not actually checked.

### Decision labels

| Label | Meaning |
|---|---|
| **Map requirement** | Preserve the supplied geography, names, relative locations and printed level ranges. |
| **Engineering requirement** | Implement the behavior and test the outcome using the project’s actual systems. |
| **Proposed default** | A specific design choice to start work where the map is silent. Reconcile it with existing gameplay and record adjustments. |
| **Observed in source** | A reference point found during preparation. Verify it against the actual revision being edited. |
| **Unverified** | Evidence is missing. State the consequence, remaining test and reason. |

### Exception record

For any object that intentionally violates a normal rule, store a narrow exception keyed to its stable ID, the exact check, the affected state, the reason, the permitted range and a test. Review the exception when its asset, terrain or route changes. An exception for airborne snow particles cannot exempt a neighboring building. A bridge span may overhang open air while its two bearings and the deck joins still receive full checks.

## 02 Map authority

### Resolve the reference before generating

The supplied illustration is titled **Farlands: The Empire of the Snow Elves**. The original attachment is `15840.jpg`, also stored in WebP form. The visible map is 1,536 × 864 pixels. Keep an unchanged copy available to the implementer. The placement register below lets development continue when the image is unavailable.

**This six-region map replaces the earlier thirteen-region concept.** Use Veliky Morozgrad as the central capital. The Frozen Crown is in the northeast. Belyi Coast & Frostglen Marshes is in the southwest. Preserve the westbound approach from the original world. Resolve the arrival through travel design rather than rotating the continent.

Do not import earlier region names, place a second capital, put the final landmark in the northwest or add a giant eastern starter city. Keep the earlier commander and general story compatible. The map does not identify the location of the command room, the commander's identity, the general's fate or a final boss. Leave those decisions open unless the current story resolves them.

| Map requirement | Implementation |
|---|---|
| Country | Farlands, the Empire of the Snow Elves |
| Plan dimensions | 6,750 units east–west × 6,000 units north–south |
| Total projected area | 40,500,000 square world units |
| Approximate land target | 72%, or 29,160,000 square world units |
| Water allowance at target | 11,340,000 square units split between sea and inland water according to the traced shape |
| Original main map comparison | 5,400 × 5,400 = 29,160,000 square units including the original sea. The separate journey through the storm is a connector. |
| Local coordinates | X from 0 to 6,750, Z from 0 to 6,000, Y upward |
| Orientation adopted here | Northwest origin. East increases X. South increases Z. North is −Z. This choice resolves inconsistent decorative tick marks. |
| Center | X 3,375 and Z 3,000. The capital surrounds this area. |
| World units | Keep Slimo’s unit convention. Do not assume a game unit is one real meter or change displayed vehicle speeds. |

### Authoritative progression

| ID | Exact region name | Map label | Levels assigned to the new region for XP planning | Primary visual anchor |
|---|---|---|---|---|
| R1 | Belyi Coast & Frostglen Marshes | 125–140 | 125–139 | Southwest port, green marsh and branching channels |
| R2 | Siber-Elven Taiga & Uralis Ironworks | 140–165 | 140–164 | Southern spruce forest, rail junction and works |
| R3 | Veliky Morozgrad | 165–185 | 165–184 | Central fortified ring, canals and gold domes |
| R4 | Lake Baikal-Svet & Boreas Tundra | 185–210 | 185–209 | Eastern blue ice, western shore towers and tundra forts |
| R5 | The Chernobog Ridge & Frost-Spire Peaks | 210–230 | 210–229 | Northwest massif, blue ice shelf, mines and fortress |
| R6 | The Abyss of the Eternal Blizzard | 230–250 | 230–250 | Northeast chasm, standing crystals and The Frozen Crown |

The printed ranges share boundary levels. Keep those labels on the atlas. For a single recommended destination at 140, 165, 185, 210 or 230, choose the incoming region once its story prerequisites are satisfied. Keep the outgoing quest and rewards available. Physical region lookup uses the player’s position and layer. A level 250 player standing in Belyi remains in Belyi.

### Trace in world space

1. Use the map interior approximately bounded by image pixels `u = 59…1476` and `v = 54…814`. Exclude the outer frame. Mask the legend, title, letters, compass and cartouche. If another export is cropped or scaled, recalibrate against the interior corners first.
2. Seed the trace using `X = (u − 59) × 6750 / 1417` and `Z = (v − 54) × 6000 / 760`. The inverse is `u = 59 + X × 1417 / 6750` and `v = 54 + Z × 760 / 6000`. Do not clamp bad inputs into valid terrain.
3. The drawing compresses the north–south direction and uses raised illustrations. Trace the bases of towers and mountain feet. A tall spire's tip can be far above its footprint in the illustration. Reconstruct circles, street widths and square towers in world units.
4. Digitize coastlines, mainland holes, marshes, lake, rivers, ridgelines, cliff faces, biome masks, city perimeter, roads, rails, crossings, ports and landmarks as separate named layers. Mark obscured areas as inferred. Keep raw tracing and fitted splines separately.
5. Generate the actual atlas from the same data as gameplay. Draw fresh ticks at consistent intervals and a correctly scaled bar. The printed border repeats values and extends beyond the title bounds. The title dimensions and compass govern.
6. Compare an orthographic terrain capture to the traced overlay in both directions. Check coastline bends, the delta, lake orientation, rail junctions, the fortress ring, the plateau edge and the Crown. Record the largest deviations and explain intentional adjustments.

### Count the area honestly

Calculate the horizontal union of dry terrain within the map frame, subtracting inland water and holes exactly once. Snow on rock counts as land. Frozen lake surfaces retain a water footprint. Bridges, roofs, caves underneath other terrain, floating sea ice, distant scenery and decks contribute no extra land. Measure the mainland and smaller islands separately. Also report reachable land separately so a vertical wall cannot stand in for exploration.

Use polygon area with holes where possible. Cross-check with equal-area raster samples at two resolutions, including fractional cells at the edges. A proposed review threshold is 71–73% land with less than 0.25 percentage point difference between sampling resolutions. If the trace disagrees, record both results. Refine uncertain shorelines and mask classifications first. Preserve the major silhouette and routes. A material conflict between the supplied geography and size target must remain visible in the report.

## 03 Placement register

**Survey seeds, version 1.** The table contains 39 hand-read image locations and their calculated local coordinates. IDs and functions are proposed implementation handles. Only the regional names, major features and relative layout are authoritative. Round numbers are provided to make the trace reproducible. They are not surveyed heights, production spawn points or proof of support.

| ID | Feature | Pixel u, v | Approximate X, Z | First placement check |
|---|---|---|---|---|
| B01 | Southwest port | 316, 651 | 1224, 4713 | First playable landing, quay and road start |
| B02 | West fishing harbor | 270, 507 | 1005, 3576 | Coastal loop and visible navigation mark |
| B03 | Frostglen channels | 426, 641 | 1748, 4634 | Marsh crossing and branching water |
| B04 | South port | 531, 753 | 2248, 5518 | Return berth near the southern wetland road |
| B05 | Western forest islet | 276, 385 | 1034, 2613 | Optional water destination or explicit scenery |
| U01 | Western works | 524, 559 | 2215, 3987 | Mill court and service yard |
| U02 | Uralis rail junction | 561, 536 | 2391, 3805 | Freight station and chimney cluster |
| U03 | Southern works | 587, 603 | 2515, 4334 | Secondary chimney and sidings |
| U04 | Taiga settlement | 680, 571 | 2958, 4082 | Low buildings beside the river |
| U05 | Delta crossing | 751, 686 | 3296, 4989 | Bridge over branching southern river |
| U06 | Eastern mill | 846, 657 | 3749, 4761 | Works beyond the channel |
| U07 | Southeastern harbor | 977, 725 | 4373, 5297 | Port and inland route beside the hills |
| M01 | Palace core | 768, 452 | 3377, 3142 | Gold dome group and inner court |
| M02 | Southwest gate | 690, 488 | 3006, 3426 | Capital arrival from ironworks |
| M03 | Southeast gate | 852, 489 | 3778, 3434 | Rail exit toward lake |
| M04 | Northeast gate | 846, 389 | 3749, 2645 | Northbound track into foothills |
| M05 | West gate | 663, 432 | 2877, 2984 | River crossing and western road |
| M06 | South river bridge | 708, 534 | 3092, 3789 | Return loop below the walls |
| M07 | Northern lodge | 922, 296 | 4111, 1911 | Upper road and foothill relay |
| L01 | Domed shore building | 958, 451 | 4282, 3134 | Lake overlook and west shore access |
| L02 | Central lake formation | 1044, 467 | 4692, 3261 | Ice outcrop surrounded by lake |
| L03 | South shore tower | 1051, 562 | 4725, 4011 | Rail terminus or station after survey |
| L04 | Eastern coastal fort | 1253, 579 | 5688, 4145 | Fortified tundra court |
| L05 | Southeast fort | 1135, 690 | 5126, 5021 | Optional southern defense outpost |
| L06 | Northeast lake outlet area | 1106, 378 | 4987, 2558 | Stream crossing and mountain foot |
| C01 | Ridge fortress | 551, 373 | 2344, 2518 | Foot of the ascent west of the capital |
| C02 | High mining settlement | 602, 321 | 2587, 2108 | Elevated works and trail bend |
| C03 | Frost-Spire ice complex | 533, 235 | 2258, 1429 | Blue mass below the tallest peak |
| C04 | Principal mountain base | 490, 207 | 2053, 1208 | Crest alignment from the capital |
| C05 | Western glacier lip | 410, 334 | 1672, 2211 | Cliff, vertical ice and low basin |
| C06 | Northwest ruins | 284, 202 | 1072, 1168 | Remote coastal spur |
| C07 | Eastern ridge pass | 696, 271 | 3034, 1713 | Traverse toward northern valley |
| A01 | Western plateau ruins | 999, 210 | 4478, 1232 | Rock shelf on far side of abyss |
| A02 | Violet crystal | 1039, 194 | 4668, 1105 | Upper plateau navigation cue |
| A03 | Southern crystal | 1098, 290 | 4949, 1863 | Approach above central peaks |
| A04 | Ruin and tower group | 1138, 276 | 5140, 1753 | Lower plateau shelter candidate |
| A05 | Eastern violet crystal | 1219, 276 | 5526, 1753 | Marker on lower shelf |
| A06 | Eastern blue crystal | 1288, 258 | 5854, 1611 | Cold edge and optional spur |
| A07 | The Frozen Crown | 1230, 177 | 5578, 971 | Northeastern ice citadel footprint |

### Convert each seed into a usable place

- Preserve the original sample, fitted position, reason for movement and source revision. Separate the landmark center, icon pivot, door, interaction spot, spawn, camera, safe exit and docking socket.
- For a port, sample the real coastline. Place the building inland, the quay across the land–water boundary and the berth far enough out for the hull. Never snap all three to the nearest dry point.
- For M01, find the common center of the walls and canals before fitting the palace. Match gate angles to the bridges, then fit the roads. For A07, locate the foundation at the foot of the ice spires and reserve an approach below it.
- The main ridgeline runs through the northwest, wraps behind the central valleys, and forms a barrier below the northeastern plateau. The lake is east of the capital. A branching delta drains south. The northwest and northeast have different terrain silhouettes.
- Trace the rail by its ties and the roads by their uninterrupted tan surface. Treat close crossings as separate until an actual junction is designed. The icon legend distinguishes capitals, fortresses, train stations, dungeons, raid areas, ports, mines and points of interest. If a symbol is unclear, record the interpretation as provisional.
- Before committing an anchor, run the local terrain, clearance, path, visibility and persistence checks. Recalculate affected road tangents, rails, water masks, collision, markers, minimap tiles and navigation links after moving it.

### Resolve the approach to the southwest

The existing route travels west. The new map places its low-level arrival in the southwest and high-level tundra on the east. Both facts must hold.

**Proposed arrival.** At the open end of the existing flight corridor, stream the regional approach. Show the new coastline to the west. Guide the player along the southern sea, around the river delta and toward B01. Use a safe offshore approach for an aircraft and a valid dismount or landing transfer appropriate to the current vehicle. Preserve ship travel where supported. A cinematic may compress travel once the destination is ready. The player must know how the journey ended.

**Failure recovery.** If the arrival is interrupted, resume at the last valid old-world checkpoint or the committed B01 arrival. Keep the vehicle recoverable. Never spawn in R4 just because the right map edge is closest. Do not place a level 125 traveler into a high-level encounter or force a second carrier fight.

## 04 Regional construction

The geography and level bands come from the image. The encounter ideas and route solutions below are proposed ways to make that geography playable. Preserve already approved quests. Do not turn these examples into permanent story changes without confirming the current branch.

### R1 · Belyi Coast & Frostglen Marshes · 125–140

**What the player should recognize.** A sheltered western coast, scattered snowy islets, timber jetties, a grey-green wetland threaded with water and a second village at the southern shore. Behind the marsh, spruce closes around the rising railway. The first sight of the capital can be a reflection of a gold dome beyond the trees.

**Build from the water inward.** Sculpt shallow shelves, tidal rock, deeper channels, low islands and marsh hummocks. Define navigable depth, shallow wading, mud, safe ice and open water with the same masks used by the atlas and movement. Keep the grass subdued olive and ochre under thin snow. Use dark wet edges, short reeds, driftwood, boats tied to posts and small ice fragments trapped in the lee of piers.

**Anchor and connect.** Piles pass through water to the bed. Decks remain level above the expected wave envelope. A gangway may hinge. Its contact point follows the boat while its shore end stays fixed. Reserve the hull sweep and boarding capsule before adding fishing nets, rope coils, cargo, lanterns or stacked timber. Use stepping boards over saturated ground. Support each board run at the ends and turns.

**Play route.** Move from B01 to the marsh fork. Let the player follow a raised causeway toward U01 or a side loop through B02 and B04. Make any first objective readable from land. A shoreline rescue or ferry task can teach the difference between walkable ice and water without demanding a purchased vehicle.

**Reject the build if** a player appears in water, a hull clips the bed, the gangway leaves a jump-sized gap, reeds hide the only approach, a marsh channel is painted across solid walkable land, or the port becomes unavailable after returning from the capital.

**Required test.** Dock from both directions, disembark at the extreme tide or wave states available, return with the smallest supported vessel, save on shore and reload. Walk both routes with atmospheric effects disabled and with maximum snow.

### R2 · Siber-Elven Taiga & Uralis Ironworks · 140–165

**Composition.** Build a deep southern forest interrupted by workshops, rail sidings, timber depots and a large river system. The Uralis cluster stands southwest of the ring city. Further works and the southern port lie beyond the delta. Leave long forest sightlines interrupted by clear cuts, birch stands and cut banks. Avoid a uniform grid of cone-shaped trees.

**Construction.** Reserve track curves, chimney courts, roads and the floodplain first. Lay ballast and sleepers on a fitted bed. Fit tree and stump roots to mineral ground underneath snow. Keep canopies outside the full train and camera envelopes. Exclude foliage from switch points, foot crossings, doors, ore platforms and encounter telegraphs. Give stacks a masonry base, maintenance platforms and a visible flue opening. Emit smoke from the opening with the local wind.

**Play route.** Use the west coast line through U01 and U02 to M02 as the industrial spine. Give foot travelers a separate service path with visible crossing points. U03 and U04 form an optional supply loop. U05 connects the delta to U06 and U07. A switchyard puzzle may change an accessible route. Keep a walkable fallback if the train is unavailable.

**Reject the build if** a sleeper floats, rails change gauge at a seam, trees generate inside the right of way, an overhead crane intersects the train, smoke originates inside a roof, or a player on a platform loses collision when the lead carriage unloads.

**Required test.** Stand near the junction as a train passes, inspect the bridge from the riverbed, cross while a nearby chunk streams, change quality and reload at a switch. If trains are scenery only, do not show boarding prompts or require one for progression.

### R3 · Veliky Morozgrad · 165–185

**Recognizable plan.** The ring city is the map's visual center. Fit a large, approximately round fortified perimeter with pale stone towers, several real gateways, a ring of dense copper and terracotta roofs, blue inner waterways, concentric streets and a raised white palace with gold onion domes. The skyline should step upward from walls to the central dome. Preserve breathing room around the outer walls.

**Build in this order.**

1. Fit a common city center and reserve a dry plateau. Shape the river outside the western and southern walls. Separate the inner canal from the river until an inlet, culvert or lock is defined.
2. Place M02–M05 at the actual route bearings. Reserve exterior approaches, gate throats, bridge openings, rail clearances, entry plazas and inner radial streets.
3. Trace outer and inner ring roads. Connect them at least twice on different sides. Bridge each canal crossing physically. The palace needs a continuous pedestrian approach.
4. Divide the wedges into irregular blocks aligned with streets. Face shop entries toward a real sidewalk. Keep corner sightlines clear. Add courtyards and lanes with usable exits. Mark decorative locked entrances consistently.
5. Fit the perimeter walls to a shared height profile. Seat every tower on a plinth. Connect wall ends inside the tower mass. Keep the gates hollow through render, collision, navigation and camera queries.
6. Assemble the palace from load-bearing walls, galleries, drums, domes and finials. Support each drum on a visible base. Position details from parent sockets. Keep the signature gold domes at distant detail levels.
7. Assign service areas for trade, repair, quest handoff, checkpoint and onward travel using existing systems. Give NPCs standing space and route clearance before dressing the streets.
8. Add life through chimney smoke, lit windows, covered stalls, snow buildup in sheltered corners, shoveled steps, wheel tracks, footsteps under arches and bells heard across the water.

**Camera and performance.** Avoid rendering the entire interior behind every wall. Group blocks by district and visibility. Test a high approach, a low gate entry, a full orbit at street height and a backward exit. A distant skyline can use simplified buildings, but the nearest accessible gate must retain its opening and location.

**Required test.** Starting outside M02, reach the market, palace court, canal edge and M03 without jumps or teleporting. Repeat from M05 toward M04. Stand under an arch, back the camera into a wall, look up beneath a bridge, cross with a companion, then reload in the square. Check that the roofline seen from the lake matches the actual city.

### R4 · Lake Baikal-Svet & Boreas Tundra · 185–210

**Composition.** Place a long irregular cyan-blue frozen lake east of the city. Preserve its narrow northern arm, western domed shore building, exposed ice formation, rail line below the southern bank, pale eastern tundra and separate coastal forts. Use flat wind-polished snow and low rocks to contrast with the dark forest.

**Surface contract.** Paint depth under ice through color gradients, bubbles and subsurface fractures. Use distinct visual shapes and sound cues for solid ice, weak ice, open leads and land. Only implement breaking ice if the shared simulation owns its state and recovery. If no such mechanic exists, retain stable ground and use clearly decorative cracks. The shore collision must meet the actual ice surface.

**Play route.** Link M03 to the southern station near L03. Provide a walkable shore loop through L01. A faster lake crossing can pass L02. Keep one shore path independent of any breakable surface. A watchtower can reveal a route into Boreas. Reuse the southern transport line for the return to the capital.

**Required test.** Cross the shoreline diagonally, stop, dash, turn sharply, get knocked back and reconnect. Compare normal and low graphics with reflections disabled. Attempt to board a boat where ice covers water. Verify that the correct surface wins and that players cannot walk on a hidden ocean plane below the ice. If ice breaks, test two actors entering the same patch in one tick and a late joiner arriving afterward.

### R5 · The Chernobog Ridge & Frost-Spire Peaks · 210–230

**Composition.** The high country belongs in the northwest. Construct a branching range with a dominant white summit, sharp dark strata, saddles between secondary peaks, hanging snow, glacier tongues, an exposed blue wall and a sparse chain of mine buildings. Preserve at least one view from the west coast and another from the capital where the same summit can be identified.

**Construction.** Begin with a continuous elevation field. Carve broad valley floors, then ridge spines, saddles and drainage channels. Fit passes and mine entrances before adding cliff meshes. Expose rock on steep faces and collect snow on ledges. Continue cliff toes into a talus apron. A second ridge should interrupt repeated triangular silhouettes. A cave mouth requires a real opening, navigable tunnel or staged entrance, ceiling, inner light transition and exit.

**Play route.** The geography requires a return west from R4. Use a confirmed route via the capital, then M05, C01, C02 and C03. Open a higher traverse toward C07 only once its footpath or transport works. Include safe resting ledges and visible turn markers before blind switchbacks. A mine shortcut needs a return route even after a reload inside the mine.

**Required test.** Walk, dash, jump and backtrack on every critical switchback. Inspect from the ocean, summit, base, inside a mine and directly below each overhang. Fly along the skyline at maximum supported speed. Force a detail transition while standing on a ridge. A disconnected snow cap, visible light under the massif or invisible wall across the pass is a release blocker.

### R6 · The Abyss of the Eternal Blizzard · 230–250

**Composition.** Make the northeast read as broken polar terrain. Build high, separated ice shelves, a deep diagonal chasm, a few dark ruins, violet and cyan crystals and the vertical silhouette of The Frozen Crown. Keep the negative space of the abyss visible. The Crown should rise from many interlocked spires rooted in a broad icy base.

**Route.** Connect the high pass to the northern valley by a tested ground or transport link. Reach the safe approach below A03 and A04 before the major crossing. The map leaves the precise crossing ambiguous. A proposed solution is a ruined ice causeway restored from the near bank, with an emergency return path. Place its bridgeheads on real surfaces and prove the before, during and after states. Avoid suggesting that the drawing already contains this bridge.

**Whiteout.** Fog, wind and snow should reveal the region in pulses. Keep the next beacon visible, audible or directionally indicated across the usable leg of the route. Retain a value or shape difference between spires of different functions. Do not make progression depend on seeing a transparent particle or distinguishing two colors.

**Final approach.** Use A01 and A02 as a far-side relay, A05 and A06 as exploration markers, then a deliberate ascent into A07. Reserve a level 250 encounter space, narrow entrance, camera perimeter, safe retry location and exit. The marker for the Crown identifies a destination. The identity of its occupant remains a story decision.

**Required test.** Complete the path with low particles, maximum whiteout and reduced camera motion. Interrupt a crossing mid-transition. Rejoin from the far bank. Test fall recovery, current-quest ownership, a simultaneous final hit, skip, replay and return after a cleared encounter. Confirm the passage to Farlands itself stays open when a local blizzard starts.

## 05 Slimo integration

### Inspect these seams before changing world bounds

These observations come from the project source sampled for this brief. Check the branch, entry points, current package scripts, client, room host, Worker and packaged Android build before editing. Follow a real request from input to movement to save to render.

| Existing area | What the inspected code does | Required Farlands work |
|---|---|---|
| `slimo-giant.js`, `slimo-isles.js`, `slimo-sea.js` | The giant definition supplies `FAR = 2700`. Island bounds and the sea depth lookup use that edge. | Keep the original 5,400-unit square and its depth lookup stable. Add a map-aware area and depth provider. Avoid rescaling every existing island. |
| `slimo-world.js` | Uses an occupancy grid near home, island queries elsewhere, obstacle lookups and `isPositionWalkable`. Its nearest-point fallback can return `(0, 18.5)`. | Route Farlands queries through indexed regional data. Reject a fallback into the original world. Test every respawn and summon path. |
| `slimo-firm.js` | Contains generated solid-object data built around the existing map. | Locate its generator or add a map-scoped equivalent. Do not edit a generated list as the permanent fix. Preserve real circulation routes. |
| `slimo-hills.js` | Most gameplay is planar. Terrain height is applied during presentation. `at`, `rise`, `lift` and the frame origin have different roles. | Make walkability, slopes, support, layers and hazards explicit in shared rules. Apply the final visual elevation once. Test shaders, shadows, culling and follower attachments together. |
| `slimo-jet.js`, `slimo-farroad.js` | The flight corridor runs west, with `STORM = −8650` and a road end near `−8900`. Movement and received positions are clamped. | Create a deliberate travel handoff while still inside a valid route. Update both local and network checks. Extending only the camera or floor cannot create a usable region. |
| `slimo-farroad-ui.js`, `slimo-tale.js` | The inspected landing callback opens the route and records road milestone 9. The story also has its own open step 5. | Trace how both values are written and migrated in the current build. Keep the original completion event and its once-only reward. Use one authoritative eligibility helper. |
| `slimo-atlas.js` | Has bounds, discovery state, cached tiles, marker hit testing and a separately revealed western passage. | Include map and revision in cache keys. Rebuild focus, pan, zoom, discovery, return links, marker selection and edge behavior. |
| `slimo-realm.js`, `slimo-gear.js` | The sampled level ceiling is already 250. Some equipment tables end at a tier associated with 125. | Audit reward formulas, allowed templates, shops, crafting, saved gear and encounter scaling through 250. Treat level, gear tier and story milestone as distinct values. |
| `slimo-realm-net.js`, `slimo-save.js`, account and Worker loaders | The host owns room state. Saves and network messages pass through multiple serializers and cleaners. | Verify round trips through every active path. A field that exists only in the renderer will disappear on reconnect. |

**The most important integration risk.** In this build two actors at the same X/Z can appear to stand at very different heights while a planar test still considers them neighbors. A raycast against decorative snow cannot change simulation rules. Until a layer-aware interaction test exists, keep different traversable floors separated in plan or use explicit interior transitions. Never leave a tunnel and a bridge walkable at identical X/Z with one shared height and collision mask.

### World spaces and transfer

Use the project's existing world identity if one exists. A proposed representation is `{ mapId, layerId, x, z, supportId, altitudeMode }` with vertical state as needed by the controller. Normalize all incoming fields. Keep the original world and the Farlands local rectangle separate. An internal region ID is a content classification and does not replace the map ID.

| Space | Rule |
|---|---|
| Authoring | Store landmarks, masks, sockets and paths in stable map-local units. Document pivot, up axis and export scale. |
| Simulation | Decide which surface, floor and obstacle a player occupies. Resolve projected movement, permitted vertical travel, triggers and interactions here. |
| Rendering | Convert simulation state to scene transforms with the active height origin. If the terrain shader already lifts a mesh, do not also add the terrain height to its root. |
| Atlas | Map the authored coordinates to the selected panel through one invertible transform. Test round trips, pan, zoom and portrait rotation. |
| Network and save | Transmit map and floor with the pose or travel event. Never persist camera-relative coordinates, a GPU instance index or a transient chunk origin. |

If the game already uses a suitable continuous world offset, preserve it and document forward and inverse transforms. For example, a local east edge at `X = 6750` can align with a chosen western seam using `globalX = seamX + X − 6750`. This example is a coordinate transform only. It grants no route access and does not resolve flight limits. Pick one approach, then test its inverse at all four corners, the center and both sides of the seam.

**Safe transfer protocol**

1. Check the accepted story state, current vehicle, valid direction and destination. A visible chart, a defeated carrier and an opened passage are different milestones. Preserve previously earned access.
2. Create a travel operation ID. Keep the last good position, vehicle ownership, party membership, destination and stage. Repeated requests for the same transfer must have the same outcome.
3. Load minimum authoritative terrain, crossing masks, destination collision, a clear arrival radius and essential asset references. A distant skyline on its own cannot authorize a spawn.
4. Validate the arrival with the right movement profile. Confirm the closest exit is reachable. Reserve the spot so two clients cannot occupy the same cramped landing.
5. Commit the destination and checkpoint through the existing authority. Switch the camera, audio, atlas and input once. Remove old callbacks and release old chunks only when their remaining residents permit it.
6. If the load fails, restore the prior safe state and show a retry. If interrupted after commit, resume at the committed destination. Handle the same result after an application restart. Never pay the storm reward again to repair a spawn.

### Module boundaries

Prefer the smallest changes consistent with the existing load order and packaging. The following are proposed responsibilities. Reuse equivalent modules already present.

| Responsibility | Inputs and outputs |
|---|---|
| Geography data | Read-only region definitions, anchors, coast polygons, height controls, roads, rail splines, water bodies, support sockets and layer links. No browser dependencies. |
| Shared rules | Deterministic queries for ground, support, slope, movement, trigger eligibility, progression, collision, recovery and traversal. Usable in headless tests. |
| Generation | Validates descriptors, computes placements, reserves space and outputs stable spatial records. Keep expensive art work out of host simulation. |
| Presentation | Builds meshes, materials, instances, animation, ambient sound, lights, particles, LODs and atlas decoration from the records. |
| Validation | Consumes the actual runtime records, generated collision, asset registry and movement adapter. Emits human-readable and machine-readable results. |
| Application wiring | Loads shared modules before callers, registers map providers, updates the offline asset list, invalidates changed caches and mounts optional debug overlays in development. |

## 06 Object contract

### One record for every generated object class

Require a typed schema or equivalent runtime checks. Validate inputs before allocating meshes. Store repeated visual-only instances as compact arrays when appropriate. One record per blade of grass is unnecessary. The cluster owns the scatter rules, exclusion zones, transforms and cleanup.

| Required field group | Values to capture and verify |
|---|---|
| Identity | Stable ID, parent or owning batch, map, region, layer, generator version, source asset, seed or stable variant. |
| Purpose | Structural, traversable, blocking, interactive, vehicle, enemy, trigger, decoration, atmosphere or distant scenery. Multiple roles are allowed. |
| Transform | Explicit units, local pivot, parent, finite translation, valid rotation, positive scale, intended forward axis and post-transform bounds. |
| Footprint | Oriented footprint, support contacts, permitted foundation depth, top clearance, exclusion envelope and neighboring connectors. |
| Support | Terrain, bed, wall socket, roof socket, bridge bearings, buoyancy, rail path, suspension or declared free motion. |
| Motion | Static, kinematic, dynamic or cosmetic. Include gravity policy, limits, resting state, reset behavior and authoritative owner. |
| Collision | Shape, layer, blocking flags, walkable surfaces, trigger extents, material response, projectile mask, camera mask, damage regions and permitted overlaps. |
| Appearance | Material slots, texture maps, UV scale, normals, tint range, snow response, exposure, shadow behavior, fallback and distance model. |
| Interaction | Entry and exit positions, usable sides, facing, line of sight, input prompt, hold time, cancellation, cooldown, reward key and persistence. |
| Connectivity | Parent sockets, edge endpoints, navigation neighbors, allowed movement profiles, transition conditions and route clearance. |
| Lifetime | Owning chunk, cross-chunk references, activation radius, pooling, resource handles, event subscriptions, pending loads and disposal owner. |
| Tests | Expected checks, explicit exceptions, test fixtures, critical camera views and performance class. |

### Motion and collision policy

| Kind | Stable behavior | Required interaction |
|---|---|---|
| Static | Transform is fixed relative to a verified stationary parent. Exclude from dynamic integration. Register a fixed collider or equivalent world obstacle when solid. | Mountains, buildings, walls, roots and abutments must never sag, drift or fall. |
| Kinematic | An authoritative curve, hinge, route or state machine drives movement. Sweep the occupied volume. | A closing gate senses obstruction. A moving platform transfers its displacement to riders. |
| Dynamic | Use a supported simulation body or the existing gameplay motion system with gravity, damping, bounds, contact, lifetime and recovery rules. | Falling debris that can hurt a player must be simulated by the authority. Test rest, tunneling and pooled reuse. |
| Cosmetic | Local visual effects may simulate wind, flutter or snow. Their state cannot grant support or deal damage. | Disable gameplay collision explicitly. Keep silhouettes outside mandatory aiming and camera paths. |
| Water-supported | Reference water surface and hull contacts, use the project's wave and buoyancy convention, constrain pitch and roll where intended. | Boarding uses the moving deck or a verified fixed transition, never the seabed. |

In Three.js, setting `matrixAutoUpdate = false` only changes transform maintenance. A fixed world object needs a valid transform, stable hierarchy, explicit absence of unintended dynamics, and the correct gameplay collision data. Do not invent an engine property named `Anchored`. If a physics backend is present, use that backend's static body type. If Slimo uses custom collision, register the equivalent static shapes in its shared spatial queries.

### Central factory requirements

All generator paths must use the shared placement and registration rules. Keep the project’s naming conventions. The following API names describe required behavior.

| Factory | Automatic defaults | Reject or require explicit design |
|---|---|---|
| `createStaticObject` | Validate inputs, support and footprint, reserve volume, register static collision and visibility ownership. | Unknown support, dynamic parent, degenerate transform or solid object without collision. |
| `createMountain` | Integrate the height field and cliff shells, shape toe and crest, classify paths, validate seams and create distant forms. | Floating base, obstructed pass, cave filled by terrain or unrelated cone meshes. |
| `createBuilding` | Fit foundation and sockets, reserve door and steps, derive wall and roof shapes, register occupancy and camera blockers. | Buried door, disconnected stair, fake open interior, unsupported roof or blocked public entrance. |
| `createTree` | Fit trunk base to actual soil, choose a stable variant, reject exclusion zones, register trunk policy, wind pivot and instance bounds. | Root above soil, whole trunk wobble, random variation that changes shared obstruction. |
| `createRoad` | Fit the centerline and both shoulders, solve grade and drainage, reserve junctions and preserve path width. | Water crossing without a crossing type, abrupt height step, no turn clearance or lane into a wall. |
| `createBridge` | Define both bearings, deck profile, supports, approach links, clearance and collision per layer. | Missing bearing, unseated pier, hidden wall at either end or inaccessible lower path. |
| `createInteractiveObject` | Register visible model, trigger, usable side, interaction filter, prompt, state owner and teardown. | Trigger through a wall, repeated payout, missing exit state or prompt without a valid action. |
| `createRailSegment` | Preserve gauge, centerline tangents, grade, swept clearance, station snaps and track graph. | Misaligned switch, gap in the rail graph, sharp tangent reversal or missing end stop. |
| `createWaterBody` and `createIceSurface` | Share shoreline, bed, depth, phase, surface response and entry/exit policies. | Two simultaneously walkable solid surfaces at the same point without a layer, boat access through intact ice or invisible water damage. |
| `createPortal` and `createCheckpoint` | Verify valid source, destination, layer, control restoration, eligibility, return and recovery. | Unloaded destination, invalid fallback, mismatched map, repeated award or spawn inside a hazard. |

### Registration transaction

1. Normalize the descriptor and reject duplicate IDs, missing data and non-finite transforms. Resolve required resources by stable key.
2. Choose a deterministic variant and apply the full parent transform to its real support footprint. Verify against the final terrain revision.
3. Reserve solid space, roads, doors, camera corridors, navigation connections and expected movement volume in a temporary transaction. Resolve intended contacts by part and state.
4. Produce the gameplay records first. Validate paths and collision. Create a view or a safe fallback from the same placement data. Keep asset and simulation ownership separate.
5. Publish only a coherent revision. On failure unwind reservations, listeners and acquired assets in reverse order. A failed rebuild must leave the old valid revision usable.
6. Return a handle with a stable ID, diagnostics, owned resources, activation state and an idempotent teardown. A second disposal or late callback must not affect a new object reusing that slot.

For a visual-only exception, require a declaration such as `role = decoration`, `motion = cosmetic`, `blocksMovement = false`, `collision = none`, `support = socket` and a resolvable parent socket. Missing fields must never silently convert a blocking object into decoration.

## 07 Foundations and traversal

### Establish controller tolerances

Read the actual movement profile for the player, the smallest and largest relevant NPC, the mount, vehicle, train, boarding state and camera. Use a horizontal clearance radius `r`, standing height `h`, reliable step height `s`, safe ground grade, turning radius and maximum distance traveled per simulation step. Obtain values through the current code and controlled movement tests. The default clearance in one placement function is not proof of a character's full collision dimensions.

The following are proposed starting checks in world units. Calibrate with real movement, animated feet, terrain resolution and camera behavior. Preserve stricter existing limits. Record the calibrated profile in the validation configuration.

| Quantity | Proposed check |
|---|---|
| Numeric comparison | Use a small shared floating-point tolerance for comparisons. Keep it separate from a visible gap tolerance. Compare in local coordinates. |
| Required support gap | At most `min(0.03, 0.03 × r)` above the intended support, including footings after final transforms. A value of zero is valid. |
| Continuous walk seam | Vertical difference at most `min(0.05, 0.25 × s)`. A controller with no step allowance requires a continuous surface. |
| Horizontal connector error | At most `min(0.025, 0.025 × r)` in plan. A joining edge must also be traversable under a swept test. |
| Clear width | For a single traveler start at `2 × r + 2 × sideMargin`, with `sideMargin = max(0.12, 0.15 × r)`. For opposing traffic fit both profiles plus separation. |
| Headroom | Begin at `h + max(0.15, 0.10 × h)`. Include the tallest legal riding or carrying configuration. |
| Route sampling | Start at intervals no greater than `min(r / 2, terrainCell / 2)`. Refine at edges, supports, slope changes and corners. Sweep between samples. |
| Slope | Keep the intended walking slope below the measured reliable controller limit. Include both longitudinal and cross slopes. Test uphill, downhill and sideways. |
| Foundation penetration | Define the minimum and maximum permitted depth by support type and material. A required embedded footing must extend below the bearing surface even if a generic contact test would pass. |

### Fit the whole footprint

1. Determine the intended supporting structure. Ground, stone pier, building roof, ice shelf and moving deck can exist at the same X/Z. Query the correct map, layer and support ID.
2. Evaluate the final footprint after rotation, scale, parent transforms and pivot offsets. Include corners, edge midpoints, interior cells, all load-bearing contacts, thresholds, steps, support rails and every terrain vertex or break line where practical.
3. For polygonal terrain, intersect the support footprint with the underlying triangles. Evaluate heights at clipped vertices, edge intersections and discontinuities. For procedural terrain, refine where gradients or error bounds demand it. If coverage cannot be established, report incomplete coverage. Four corner samples cannot certify the interior.
4. Query bedrock or actual soil before adding cosmetic snow. Ignore the object being tested, its children, decorative caps, water where solid support is required and unloaded data. Validate each returned normal, layer and surface classification.
5. Keep the finish floor and structural footing separate. A level upper floor can use variable-depth walls, piles, a stepped plinth or a fitted retaining wall. For a beam, test its bearings. Do not require the open span to touch the valley.
6. At contact `i` compute `gapᵢ = supportBottomYᵢ − surfaceYᵢ`. Positive means air. Negative means penetration. Store maximum gap, maximum depth, failing positions, footprint coverage and the selected solution.
7. A single rigid vertical adjustment `d` is feasible only when all allowed intervals intersect. For permitted contact gap range `[loᵢ, hiᵢ]`, require `max(loᵢ − gapᵢ) ≤ d ≤ min(hiᵢ − gapᵢ)`. If a solution exists, choose the allowed value closest to zero. Apply only if the object permits correction and all dependent clearances remain valid.
8. After any change, update world matrices, occupied volumes, interaction sockets, render bounds and collision transforms. Rerun the footprint, neighbors, lighting, camera and path checks. A second pass must produce no further corrections.

**Worked example.** A small loose prop has gaps of 0.10, 0.11 and 0.12 with a permitted range of −0.04 to 0.02. The shared correction interval is −0.14 to −0.10. A shift of −0.10 fits all three. A guardhouse with gaps of 0.02, 0.09 and 0.62 has no shared solution for that range. Design a stepped base. Sinking the entire building would place the door underground.

### Mountains and cliff meshes

**Failure case to prevent.** A mountain has a plausible silhouette but its pivot is at the center, the visual base ends above terrain on the seaward side, the original flat walkable mask remains active, and the distant mesh drops into place on the next chunk load.

**Required construction sequence**

1. Reserve the footprint, summit, ridge running direction, saddles, trail corridor, mine entrances and shore contacts in one world-space plan. Identify visible backsides from a boat or aircraft.
2. Generate low-frequency mass first. Shape ridges with directed profiles, then carve valley floors and saddles. Preserve a continuous boundary with adjacent tiles. Place rock detail after the mass and routes have passed validation.
3. For a height-field mountain, the terrain itself supports the mountain. Validate boundary continuity and reachable ground. For attached cliff meshes, define a closed base contact loop or named anchored sockets. Test the real lower hull. A mountain does not need a fictional rigid body when it is part of terrain.
4. Where cliffs extend below the surrounding terrain, control burial by type. Hide cut edges beneath rock or scree. Keep decorative skirts out of the walkable and projectile geometry. Repair through-holes and visible gaps at their source.
5. Classify walkable bands, slide surfaces, cliff blockers and rescue planes. Keep the summit or plateau reachable only by a real route where required. Include flight clearance and landing restrictions in the same surface model.
6. For a cave, cut the terrain opening or create an explicit portal. Provide a threshold that joins the exterior track, an interior floor and ceiling, side walls, blocker removal, a route back and a safe save location. Check both views through the opening.
7. Match collision to the gameplay silhouette. Preserve important ledges and genuine gaps. Merge redundant detail into simple shapes away from contact. Do not wrap a concave mountain range with one box or convex hull.
8. Validate identical edge samples and transition triangles at every neighboring level of detail. Recompute normals with neighbor data. Confirm the CPU surface and the displaced shader agree at feet, cliff edges, projectiles and shadow casters.
9. Test a full orbit at low altitude, a view from below the foot, a distant horizon, a telephoto view across the glacier and a maximum-speed flyby. Turn off fog and snow for the geometry inspection. Repeat under final weather.

### Buildings, docks, rocks and trees

| Asset | Required placement and connection | Specific rejection |
|---|---|---|
| Stone house | Level floor, stepped base where needed, fitted entrance stairs, wall corners, supported roof, drainage edge and snow shelf. | Exposed bottom, window halfway below terrain, steps with a missing riser or a door opening into a blocker. |
| Timber hut | Horizontal sill on stones or short posts, flush porch, readable front, chimney through roof with flashing. | Ground intersects the floor, door swing crosses the railing or chimney floats above the ridge. |
| City tower or dome | Seat walls on foundation, drum on supporting roof, dome on drum, finial in socket. Use stable pivots and shared radial axes. | Detached decorative ring, tower cap drifting with distance or missing shadow under a balcony. |
| Wall and gate | End caps seat into tower sockets. Keep gate opening continuous through every collider and navigation layer. | Thin wall crossed at speed, center blocked after opening, gate closes around player or camera sees through wall. |
| Pier | Deck on stringers and piles, piles on bed, ladders touching usable water, clear boarding and turning envelope. | Entire dock floating on the sea material, ladder ending in air or boat colliding with a decorative rope. |
| Boulder | Buried lower profile, slope-appropriate orientation, surface contact around visible base. | One contact point on a steep slope leaving an implausible cantilever, or collision several body widths wider than rock. |
| Large pine | Soil-supported trunk, root flare, crown clearance and wind anchored at the base. | Trunk pivots from center, tree on a rail, spruce growing on open ice or collision attached to moving branches. |
| Grass, reeds and snow scatter | Bounded seeded instances with footprint exclusion and correct habitat classification. | Reeds on dry roofs, grass through paving or one physics object per decorative blade. |

### Roads, trails and junctions

- Reserve route widths before placing props. Sample the centerline, both wheel tracks, edges and outer shoulder after final terrain edits. Compute grade with horizontal traveled distance, never the parameter of the curve.
- Fit a roadbed with stable tangents, gradual grade changes, local drainage and retaining edges. Avoid a flat ribbon hovering over a curved slope. Use mesh joins with shared boundary vertices or a controlled join patch.
- At intersections, union the drivable or walkable surfaces before applying decals. Match road height, surface material and navigation. Check the whole turning envelope, including wide vehicles and the camera behind them.
- Resolve junctions against walls, gates and rails. A trail ending at a mine needs a usable entrance. A scenic dead end needs a safe turn or return. Reject a route that clips the edge of a cliff after its centerline passes.
- Keep snow displacement, tire tracks and decals visually attached in motion. If snow changes the traversable height, movement and AI must receive the same change.

### Bridges, tunnels and rail

- Define two surveyed bearings with landing surfaces, approach direction, grade, usable width and layer. Connect both sides with supported spans, piers or believable suspension. Anchor the bottom of a pier to the bed. Test the highest expected water level against the deck soffit.
- Construct the deck's collision from its usable top. Include guardrails where they block movement and allow gaps only where intentional. Use separate support shapes below. A river, boat or tunnel beneath the span must keep its own clearance and layer.
- Compare approach and deck at left, center and right on both ends. Sweep diagonally over each seam in both directions. Test a character standing still while the adjoining chunk unloads.
- Track gauge and sleeper spacing must be measured by arc length. Use a stable transported side vector on curves. Sweep the full train body, bogies and overhangs through curves, switches, station canopies and tunnels.
- An operational train needs station alignment, consistent speed, door state, boarding checks, platform recovery and ownership across chunks. If moving platforms are unsupported, deliver a reliable station transfer or mark the train as scenery in the implementation report.
- Keep a single owner for a cross-chunk bridge or railway switch. Other chunks may hold references. Do not build duplicate copies with overlapping collision at a boundary.

### Collision and interaction matrix

| Query | Geometry to use | Evidence |
|---|---|---|
| Player and NPC movement | Walkable surface, blocker shapes dilated for actual clearance, slope and step rules, swept movement where speed demands it. | Both directions at ordinary and maximum movement, including knockback. |
| Combat hurt and hit | Damage volumes bound to attack phase or target sockets, with layer checks and valid reach. | Slow-motion overlay showing onset, contact, recovery and misses immediately outside. |
| Projectile and targeting | Solid occluders, opening geometry, shields, water and target policy. | Shoot through an open gate, against a closed gate, under a bridge and past a cliff lip. |
| Interaction | Usable-side volume, distance, facing, line of sight, phase, authority and prompt visibility. | Disabled through walls, successful at threshold, canceled safely on movement, death and unload. |
| Camera | Camera collision against meaningful blockers with a near-plane margin and controlled recovery. | Tight gate, inside corner, wall behind player, tree canopy, bridge below and sky above. |
| Vehicles | Hull, deck, vertical clearance, approach corridor and vehicle-specific turn sweep. | Vessel at pier, train in curve, aircraft near crest and landing footprint. |
| Debug render rays | Explicit target layers and visible surface sides. Include intentional backface probes. | Compare hits against the gameplay query. Isolate mismatches from shader-only displacement or one-sided faces. |

Object bounds are a broad-phase filter. Confirm a suspected overlap with a shape-appropriate test before flagging it. A bounding box around an arch will overlap the player as they pass through its opening. A solid collision box filling that arch is a real defect.

## 08 Art and presentation

### Preserve the map's visual identity at three distances

| Distance | Readability target | Visual proof |
|---|---|---|
| Across regions | Gold domes centered in the plain, dark western ridge, low southern forest, broken northeastern shelf and a blue lake to the east. | Clear-weather high view and distant view from the approach. Preserve order, silhouette and horizon. |
| On the road | Gate, station, mine, bridge, tower and harbor identifiable by shape. Routes legible under snow. | Move toward each junction without an active quest marker. Identify the next destination before arriving. |
| At arm's length | Foundations, trim, snow depth, door handles, rope anchors, rail connections and footsteps agree with the player's size. | Inspect from waist height, ground level, behind, below and beside the object. Test in motion. |

**Snow Elf visual language.** Establish a reusable library of carved timber frames, steep roofs, pale masonry, blue-green enamel, gold onion domes, pointed leaf motifs, painted shutters, narrow arched windows, ironwork and warm amber lamps. Reserve the largest domes and richest gold for Morozgrad. Industrial buildings should share the civilization's joinery while showing soot, utility and heavy construction. Ruins should reuse older variants of recognizable forms.

**Human and Snow Elf scale.** Use a standing rig, the playable slime at its largest supported appearance and the largest legitimate mount as scale references. Check doorknobs, stair rise, handrails, benches, saddles, windows and platform heights against actual poses. Size interiors for the camera and permitted movement. Avoid scaling an entire building solely to fix one doorway.

### Asset quality checklist

- **Topology.** Reject unintended open edges, zero-area triangles, invalid indices, inverted faces, missing normals, accidental duplicates, unintended overlaps, broken skin weights and severe texture stretching. Intentional open cards need a declared viewing policy.
- **Materials.** Assign meaningful roughness, metal and surface response. Snow should retain blue shadow detail and an irregular sunlit surface. Gold should reflect its surroundings. Keep frosted glass, polished lake ice, rough crystals and open sea visually distinct.
- **Texture handling.** Use the renderer's established color pipeline. Treat base color and authored color emissive textures as color inputs. Treat normals, height, roughness, metalness and occlusion as data. Validate UVs, tangents where needed, wrap, mip behavior, anisotropy and scale. Avoid repeated stripes on long cliffs.
- **Snow accumulation.** Favor horizontal and sheltered surfaces. Expose windward rock, undersides and active rails. Place snow caps against the actual roof geometry. Run the same relevant displacement in depth and shadow passes. Avoid a second shell flickering against the original mesh.
- **Lighting.** Preserve shape in noon sun, blue hour, warm windows, night and blizzard. Inspect under neutral light too. Contact shadows cannot cover a foundation gap. Check detached shadows, acne, leaking through ceilings, sudden shadow-distance changes and lights left active after unload.
- **Ice and water.** Prevent duplicate coplanar surfaces. Choose a depth and transparency strategy that preserves the shore and underwater silhouette. Supply an opaque or cheaper fallback that still tells a player where they can move. Test camera entry near the waterline.
- **Distant detail.** Preserve major openings, crest heights, shoreline, projecting platforms, tower count at important angles and landmark color. Test transitions while approaching and retreating. Replace missing assets with visible diagnostics in development and a purposeful safe fallback when packaged.

### Characters, animation and story continuity

Preserve Slimo's established character proportions. For the known general retain the recognizable silver hair, pointed ears, winter hat, fur, uniform and medals where the current assets support them. Keep the commander's face, rank and identity concealed until the story authorizes disclosure. Do not use an empty black face as the main subject of a close-up. Frame a silhouette, hands, shoulder or listener reaction.

- A standing character plants feet on the selected support. A character stepping onto a moving deck transfers to its frame of reference. Verify hands on handrails, levers and props. Do not let procedural breathing move the planted root.
- Keep animation, contact, damage, invulnerability, audio and subtitles on coordinated timestamps. Reset transient state on cuts. A skip must produce the same persistent result as ordinary completion. A replay must not pay rewards.
- At dialogue distance verify the gaze target, blink timing, facial readability, mask silhouette and hand poses. Inspect both portrait and landscape. Check a muted take for readable intention.
- During combat reserve the full attack sweep, knockback distance, camera clearance, AI escape route and readable telegraph. A scenic pillar can be valid cover if its collision and targeting agree.
- Use animation clips and controlled blends for deliberate acting. Wind, breathing and secondary motion should enhance poses. Check snow contact, cloth intersections, hair passing through hats and weapon grips in extreme poses.

### Sound and weather

| Region | Key sounds | Interaction cue |
|---|---|---|
| R1 | Timber flex, water against piles, distant harbor bell, gusts across reeds | Gangway contact and safe boarding |
| R2 | Muted forest steps, rhythmic distant machinery, rail vibration | Station, crossing and switch state |
| R3 | Street voices, bells, canal water and quieter arches | Service point, opening gate and indoor transition |
| R4 | Wind over ice, deep shifting ice and broken shore fragments | Audible and visible surface change before risky ground |
| R5 | Wind changing across passes, loose stone and cavern reflections | Exposed trail, safe ledge and tunnel threshold |
| R6 | Deep wind bed, local shelter, crystal resonance and short clear intervals | Next beacon, crossing availability and retreat direction |

Use independent dialogue, ambience and effects routes. Check the actual game mixer and available audio context. A muted effect channel must not disable speech. Decode critical cues before use, give simultaneous cues distinct IDs, preserve captions and stop owned nodes on skip or teardown. Avoid starting a second scene clock or Web Audio context per chunk.

Tie wind direction to trees, banners, smoke, blowing snow and surface streaks. Shelter effects beneath roofs and underground. Blend local transitions to prevent popping at boundaries. The persistent western passage and the regional R6 blizzard are different states. Low effects, reduced flash and reduced motion must preserve navigation, attack warnings and progress.

### Cameras and field of view

Sweep a camera volume from the tracked target to the desired camera position. Check near-plane corners in tight spaces. Resolve a new obstruction quickly, ease back out when clear and reset smoothing on a hard teleport. Do not transfer camera displacement to the player. Verify first entry from a bright snowfield into a mine, an orbit around a pillar and a retreat through a gate while fighting.

At least inspect 16:9 desktop, 20:9 mobile landscape and 9:16 portrait at a representative short and long view. Rotate during a transition. Keep objective markers, interaction prompts, boss telegraphs and subtitles inside the safe area. Verify the compass and atlas pointer after the aspect change.

## 09 Playable progression

### Build a route graph and then walk it

The following is a proposed minimum connectivity plan. Each segment needs a real path or a specified transfer. A line drawn on the atlas cannot substitute for a working connection. Preserve additional roads seen in the illustration.

| Leg | Suggested anchors | Required evidence |
|---|---|---|
| Original world to R1 | Cleared west passage → southern approach → B01 | Source and destination commits, valid landing, clear checkpoint and return. |
| R1 to R2 | B01 → B03 → U01 → U02 | Raised marsh route remains passable without boarding a train. |
| R2 to R3 | U02 → M02 → M01 | Inspect the rail junction, river crossing, gate and inner canal route with the actual controller. |
| R3 to R4 | M01 → M03 → L03 → L01 | Shoreline and optional lake route work. Keep a land route if ice can fail. |
| R4 to R5 | L01 → M03 → M05 → C01 → C02 → C03 | The map deliberately returns through the capital. A signposted shortcut can reduce repetition after discovery. |
| R5 to R6 | C03 → C07 → northern valley → A03 → A04 → approved crossing → A01 | At least one validated route reaches the far side after the intended unlock. Preserve a checkpoint on both sides. |
| Finale | A01 → A02 → A07 | No unmarked fall through ice, safe retry and permanent return route. |
| Optional loops | B02 and B04, U03–U07, L04–L05, C05–C06, A05–A06 | Classify each branch as returnable, deliberate one-way transfer or scenic. A scenic landmark carries no required reward. |

Evaluate each route for a player with only the abilities guaranteed by that point. Test both directions unless the route is deliberately one-way. For each one-way route, test the onward exit, an interrupted transition and a post-commit return. For a party, wait or regroup at a usable staging area with enough clear space for all eligible participants.

### Map progression, XP and loot

- Treat 125 as the beginning of the new campaign and 250 as its upper progression target. Preserve the existing route entitlement. Do not add six hidden hard level locks or reset an overleveled player's progress.
- Keep regional recommendations distinct from physical boundaries, discovery, chapter prerequisites, encounter selection and reward ownership. Test a level below each boundary, the exact boundary and the next level.
- Offer a recognizable entry task, traversal challenge, regional discovery, significant encounter and exit cue in each region. Reuse existing quest and equipment systems. A world boss must have a readable approach, a reset condition and a tested escape.
- Reward regional identity through materials and progression that connect to existing recipes, inventory limits, economy and save validation. Never reuse an older tier index until the generated item level and permitted templates have been checked.
- Test the weakest reasonable build, a typical build and an optimized build, solo and in a mixed-level party. Compare time to defeat, time to recover, telegraph duration, unavoidable damage, reward rate and travel overhead. Check that an advanced party member does not make entry enemies impossible for a newcomer.

**Planning calculation using the inspected `SlimoRealm.xpFor` function.** The numbers below assume its argument is the current level and a fresh XP bar. Recheck the award call site and any bonuses in the implementation branch. Each row sums the costs from its starting level up to but excluding the destination. The final encounter at 250 requires no cost for a fictitious level 251.

| Region | Transition | Cost of first level | XP for transition | Cumulative from 125 |
|---|---|---|---|---|
| R1 | 125 → 140 | 24,872 | 436,080 | 436,080 |
| R2 | 140 → 165 | 33,872 | 1,026,800 | 1,462,880 |
| R3 | 165 → 185 | 48,872 | 1,091,440 | 2,554,320 |
| R4 | 185 → 210 | 60,872 | 1,701,800 | 4,256,120 |
| R5 | 210 → 230 | 75,872 | 1,631,440 | 5,887,560 |
| R6 | 230 → 250 | 87,872 | 1,871,440 | 7,759,000 |

Reproduce the calculation with the project function when balancing content. For each leg, total mandatory XP, expected encounter XP, optional XP and repeatable XP separately. Record the assumptions behind each total. Model entering at the exact start level with zero banked XP, completing only required content and then completing a typical mix. Identify every gap before adding rewards. Award one-time discoveries once even with reconnects. Avoid forcing players to repeat the same route solely to fill a hidden gap.

### Combat, physical space and safe entry

1. Reserve the largest intended encounter footprint before placing props. Inflate it for melee reach, dodge distance, knockback and the camera. Keep the entry and retreat paths clear.
2. Spawn above the correct physical support with stable grounding and headroom. Reject water, active traps, a moving gate, immediate line of fire, occupied sockets and unfinished chunks. Check current and expected near-future occupancy.
3. Sample the playable perimeter with searches from the entrance and the recovery point. Detect isolated boss spawns, targets behind noninteractive walls and unreachable rewards.
4. Bind hits to the correct map, phase, floor, team and attack window. A target under a rail bridge should not receive a melee hit from above unless the move explicitly crosses that separation and has a valid path.
5. On defeat or retreat, release combat blockers without deleting unrelated enemies or rewards. Restore the camera, input, weather ownership, effects and safe checkpoint. Grant completion exactly once.

### Persistence and multiplayer

| State | Ownership and replication | Required failure test |
|---|---|---|
| Static terrain, supports and rail graph | Same immutable revision and seed for all participants. Exchange a version or content fingerprint through existing compatibility mechanisms. | Different chunk order and graphical settings produce matching collision and route data. |
| Per-player discovery and chapter | Preserve each player's legitimate save and prior unlocks. The host validates actions involving shared entities. | One player knows the route, another has only seen the old cinematic. No cross-unlock or erased progress. |
| Gates, moving train, destructible ice and shared boss | Active simulation authority orders changes by version and tick. Send state and a recovery snapshot to late joiners. | Two players operate the same object within one frame. Conflicting requests resolve once. |
| Loot and completion | Record durable event identity per eligible recipient. Commit the award and claim record together through the established persistence mechanism. | Duplicate packet, reconnect after acceptance and replay produce no duplicate reward. |
| Player travel | Map, local position, support, vehicle, checkpoint, transfer ID and committed stage travel together. | Disconnect before and after destination commit. Restore exactly one viable location. |
| Visual effects | Local, seeded when continuity matters. Derive warning state from the gameplay event. | A low-end client can still identify every hazard and opening. |

**Migration.** Extend the existing save schema deliberately. Older saves without Farlands fields retain their original world. Handle fields filtered by hero cleanup, local storage, account persistence, network messages and app export/import. Preserve unknown unrelated valid fields according to current project policy. A replay should never mutate campaign discovery, currency, XP, inventory, city state or route access.

**Recovery order.** Try the saved valid pose, the saved support’s corrected socket, the nearest reachable safe point on the same layer, the regional checkpoint and finally the committed B01 recovery point for an eligible Farlands resident. Preserve the original-world recovery policy for original-world residents. If data is missing, keep the known-good save available. Do not replace it with an empty world.

**Party behavior.** Keep remote hosts, browser rooms, current LAN or peer support and any active Worker paths compatible. Validate eligibility individually at a region change. Handle host departure using the project's existing recovery behavior. A cosmetic phase difference must not make one client see an open walkable bridge while the authority sees a locked one. Use separate instances or a coherent shared rule for incompatible geometry.

## 10 Streaming and budgets

### Build a deterministic pipeline

| Order | Produce | Gate before moving on |
|---|---|---|
| 1 | Map identity, revision, seed, bounds, landmark IDs and region policies | Unique IDs, valid coordinates, level coverage and dependency order |
| 2 | Shoreline, bathymetry, water masks, ridges, valleys and basic elevation | Valid polygons, acceptable area, water connectivity and border continuity |
| 3 | Protected routes, city plateau, gate throats, tunnels, bridgeheads and arenas | Verified endpoint fit and feasible travel grades |
| 4 | Roads, rail, foundations, decks, ice, walls and collision | Required contacts, traversable seams, clearances and layer ownership |
| 5 | Landmarks, services, NPC anchors, encounter links and respawns | Every required objective reachable and recoverable for the right progression state |
| 6 | Trees, rocks, decoration, settlement detail and snow | Exclusion zones preserved and no floating parts or broken sockets |
| 7 | Distant forms, lights, weather, sound, atlas tiles and discovery states | Matched silhouettes and readable fallback behavior |
| 8 | Streaming transitions, release packaging and runtime QA | Stable IDs, cache revision, memory recovery and real route evidence |

Use independent deterministic random streams keyed by world seed, map revision, region, generator and stable object key. Do not let the number of particles change which trees block a path. Sort ambiguous decisions by stable IDs. Save only durable changes and necessary state. Keep raw browser objects, GPU resources and live references out of saved records.

### Chunk implementation

A proposed initial grid uses 256-unit chunks. The rectangle needs 27 columns by 24 rows, or 648 chunks. The final column is 94 units wide and the final row 112 units deep. Crop them to the actual boundary. Test points just before, exactly on and just after every type of edge.

- Choose one convention for ownership. For the closed local extent, validate bounds first, then assign `cx = min(26, floor(x / 256))` and `cz = min(23, floor(z / 256))`. Reject out-of-range values before computing the index. Shared edge vertices are replicated samples of one canonical field.
- Keep a cheap global index of landmarks, support links, routes and occupied bounds. Query detailed local chunks by demand. Avoid allocating a continent-sized dense per-object or per-frame search structure.
- Sample an overlap band for normals, path clearance, foliage and contact checks. The band must cover the largest relevant influence radius or use a global index for longer links. Only the owning chunk creates the actual entity.
- Store separate states for metadata, terrain, collision, minimum view, detailed view and resident objects. Load collision before admitting players. Keep support present until no actor, projectile, pending transition or cross-chunk reference needs it.
- Use cancellation tokens or generation counters. Reject results belonging to old world revisions. A late material download cannot overwrite the new region. Release its acquired resources.
- Stream farther in front of aircraft than walkers. Choose the lead distance from peak speed × measured high-percentile readiness time, plus braking or transition distance, plus a margin. Recalculate it under constrained bandwidth and slow storage.
- If upcoming collision is unavailable, hold at a valid boundary or keep the last safe state with visible loading feedback. Never let the camera enter unloaded ground at full speed.
- Hysteresis must prevent near-boundary thrashing. Activate at the nearer threshold and retire beyond a farther threshold. Keep meaningful landmarks visible as simplified distant silhouettes.

### Rendering and quality tiers

| Feature | Desktop high | Mobile or reduced | Must stay identical |
|---|---|---|---|
| Forest | Clustered instancing, close branches, selected shadow casters | Smaller visible instance clusters, lower branch detail, baked distant stands | Trunk collision, exclusion zones and navigation |
| City | District culling, detailed near facades and shadowed major structures | Combined blocks, shared roof materials, cheaper windows and simplified skyline | Gate openings, streets, canal boundaries and services |
| Ice and ocean | Selected reflection or refraction effects where supported | Fresnel tint, environment reflection, baked cracks and depth color | Traversable masks, current phase and hazards |
| Snowstorm | Local particles, depth fade, layered fog and wind | Smaller pool, lower update cost, restrained fog and camera effects | Warning timing, route cues and safe zones |
| Mountains | Detailed close meshes, continuous far terrain and transition stitching | Larger distant cells and reduced small rubble | Cliff blockers, routes, caves and solid support |
| Light and shadow | Prioritize nearby characters, architecture and hero silhouettes | Shorter shadow range, baked ambient contact and emissive windows | Readability of hazards and usable doors |

Batch by spatial cell, material and shadow behavior. Rebuild instance bounds when transforms change. When modifying instance matrices or colors, flag the updated buffers for upload. Preserve the association between instance slot and stable object ID when compacting. A single continent-wide batch defeats local visibility culling. Keep dynamic objects independent of merged static geometry.

### Measure before setting a release budget

Target the user's GTX 1060 6 GB with an i5-9400F at 1080p and POCO X6 Pro on Android when those devices are available. Log actual hardware, software version, canvas size, pixel ratio, refresh rate and thermal conditions. A desktop browser with a narrow viewport verifies layout only. Report untested devices precisely.

**Proposed starting budgets.** Existing project budgets take priority when more appropriate. Treat these as measured optimization triggers that require investigation and recorded disposition, never as performance claims.

| Metric | Desktop starting target | Mobile starting target | How to measure |
|---|---|---|---|
| Presentation rate | 60 FPS, 16.7 ms per frame | Stable 30 FPS, 33.3 ms per frame, with a 60 FPS mode if sustained | Record frame intervals, median, p95, p99 and worst stalls. Profile CPU and GPU independently where available. |
| Draw calls per complete frame | Review above 550 | Review above 240 | Sum the full frame including shadow, water, reflection and postprocessing passes. Record the most expensive region and camera. |
| Submitted triangles | Review above 1.5 million | Review above 500,000 | Include all passes. Also test overdraw, shader time, transparency and bandwidth. |
| Main-thread generation work | Start at 2 ms per frame | Start at 3 ms per frame | Slice or defer nonessential work. Profile first entry, flight and cold loading separately. |
| Resources after teardown | No unexplained upward trend | Same | Compare retained owners after warmup and five identical unload/reload cycles. |
| Long session | Revisit every region | At least one sustained thermal run | Repeat the same route at the beginning and end. Compare stalls, visual quality, audio and memory. |

For repeatability, capture a 15-second warmup and a 60-second measured traversal at the capital gate, forest railway, ice lake and Crown whiteout. Run each at least three times on the same build and compare with a previously recorded baseline where available. Measure cold-start stalls separately from warmed travel. Record missed frames even when average FPS looks good.

If the renderer resets its counters per pass, collect them explicitly or temporarily manage `renderer.info.autoReset` for the measured frame, restoring the original setting afterward. Record CPU timings and renderer statistics separately. Object counts alone cannot establish GPU memory, and an FPS average cannot rule out stalls.

### Teardown checklist

1. Stop producers first. Cancel timers, frame hooks, animation updates, loaders where cancellable, path jobs, particle spawners and region audio. Invalidate pending callbacks with a generation check.
2. Remove subscriptions to input, camera, gameplay, networking, UI and settings. Unregister triggers, spatial references, navigation links, object IDs and collision after the last dependent actor transfers.
3. Detach render objects from their parents. Release owned buffers, geometry, materials, textures, render targets, custom effects and unused skeleton resources through the correct ownership policy. Shared materials and textures remain alive until the final owner releases them.
4. Stop and disconnect owned audio nodes. Release object URLs, decoded local asset handles, pooled temporary arrays and obsolete worker messages. Never close a shared game audio context or dispose the entire renderer for a regional unload.
5. Clear references from map tiles, debugging tools, selection sets and instance lookups. Reset pooled velocities, animation progress, owner, collision masks, visibility, callbacks and reward state before reuse.
6. Compare live owners, heap where available, listener count, geometry, texture, program, audio and active body counts after each cycle. An engine cache may maintain a stable floor. Investigate monotonic growth by exact owner and allocation path.

## 11 Automated validation

### Integrate the checks into generation

Use the same descriptors and runtime queries as the game. The generator should run fast local checks after each affected batch and a full deterministic world scan after a regeneration. Run heavy geometry sweeps, route scenarios, browser captures and performance tests in their appropriate environments. Never run a full-continent scan on every frame.

A check returns **PASS**, **FAIL**, **UNVERIFIED** or **N/A**. A repair is an action followed by a rerun, never an automatic pass. Record sample coverage and why any check is inapplicable. Missing data for a required query is a failure of readiness. A missing test device is an unverified platform result.

| ID | What to detect | Test method and failed example |
|---|---|---|
| VAL-01 | Non-finite or invalid transforms | Recursively validate numeric fields, bounds, quaternion length, invertible scales and parent cycles. Inject `NaN` into a nested pivot. |
| VAL-02 | Missing anchors, unsupported static objects or drift | Resolve support chains to a valid world root, pin or motion source. Compare stable transforms before and after movement, reload and origin shifts in the same space. Remove a roof socket. |
| VAL-03 | Floating or overburied geometry | Run complete support sampling and record signed worst gaps and rim coverage. Lift the seaward edge of a cliff by a known offset. |
| VAL-04 | Missing or impossible foundation | Evaluate structural load points, height spread, depth intervals and plinth continuity. Delete one pier while leaving the visual deck intact. |
| VAL-05 | Wrong physics or gravity | Compare role to actual integration mode, parent motion, gravity, constraints and rest state. Give a tower a dynamic falling parent. |
| VAL-06 | Missing or incorrect collision | Compare blocking, walkable and hit policies to registered shapes. Sweep meaningful surfaces from both directions. Remove the middle deck shape. |
| VAL-07 | Unintended intersection | Query a spatial index with inflated bounds, then use oriented shapes or exact mesh tests for candidates. Plant a trunk through a switch or doorway. |
| VAL-08 | Disconnected geometry and seams | Pair endpoint IDs, compare positions, normals, tangents and adjoining traversal. Separate a rail endpoint or a terrain border. |
| VAL-09 | Invalid mesh and material | Check attribute lengths, vertex values, index ranges, groups, expected material slots, bounds, winding and shader compilation. Remove one material from a multi-part palace. |
| VAL-10 | Missing textures, assets and dependencies | Resolve manifest keys, filenames with case, loaders, imports and packed URLs. Decode essential assets. Deliberately block one texture and test its fallback. |
| VAL-11 | Broken references and duplicate ownership | Resolve IDs across chunks, triggers, quest graph, support sockets, rewards, map links and travel endpoints. Duplicate a bridge owner or remove its far endpoint. |
| VAL-12 | Unreachable required locations | Search the state-aware graph, then replay with actual movement shapes. Close the only valid capital gate while leaving its icon visible. |
| VAL-13 | Invalid spawns and soft locks | Validate foot support, clearance, slope, hazard, nearby threat, exit path, current floor and retry. Put a spawn on the underside of a bridge. |
| VAL-14 | Incorrect surface type | Compare rendered class, movement, navigation and atlas for shore, ice and elevated surfaces. Mark one ice cell as open water only on the host. |
| VAL-15 | Camera and occlusion failures | Sweep near-plane corners and compare selected view captures. Move a wall behind the combat camera or remove the cave ceiling. |
| VAL-16 | LOD or streaming mismatch | Force nearest, middle and far versions, then alternate arrivals and cancellations. Unload a neighbor while standing on its bridge. |
| VAL-17 | Deterministic divergence | Compare sorted spatial records and route state over identical seeds, reversed loading order and quality tiers. Let a cosmetic random draw alter a solid tree. |
| VAL-18 | Network and save mismatch | Round-trip real serializers and migrations, reconnect on layers and replay events. Delete a map ID, duplicate an award or return a stale transfer. |
| VAL-19 | Excessive draw calls or frame stalls | Count complete frames at fixed cameras, compare profiles, log p95 and p99. Disable city batching in an isolated fixture. |
| VAL-20 | Leaks and stale callbacks | Repeat transfers, count owners and retained resources after settling, then complete an obsolete request. Intentionally leave a listener attached. |
| VAL-21 | Invisible or inaccessible interactions | Probe from legal and blocked sides with line-of-sight, phase and prompt checks. Put a service NPC inside an unopenable room. |
| VAL-22 | Incorrect story or progression | Verify boundary levels, prerequisites, earlier saves, overleveled entry, unchanged old campaigns and one-time rewards. Replay the opening event twice. |
| VAL-23 | Map mismatch | Compare region names, area, direction, anchors, trace overlay and landmark order. Swap the two northern regions or invert the Z axis. |
| VAL-24 | Packaging or degraded-mode failure | Run a fresh browser load, an installed update, offline startup where supported, low settings and context recreation. Omit one required file from a test package. |

### Avoid false passes

- **Sampling.** Log how many expected records, support groups, chunks and fixtures were actually tested. Zero required samples is a failure. Unknown, out-of-bounds and loading are different query results from empty.
- **Connectivity.** Represent each state as at least map, layer, area, mobility mode and relevant unlocks. Include edges only when a valid interaction or traversal is possible from that state. A key behind its own locked gate is unreachable even if the destination exists.
- **Geometry.** Exclude the object under test and decorative shells from support queries. Check the correct contact class. A high bridge cannot support an object intended for rock below it.
- **Collision.** Compare the real runtime collider to the rendered outline at critical paths. Probe surface-to-collider for missing solids and collider-to-surface for invisible walls. Add swept movement and recorded camera views to establish gameplay behavior.
- **Visual inspection.** Keep fixed-camera references with known seed, exposure, time, weather and pose. Mask moving particles narrowly. Review changed images and video manually. A successful render or zero console errors cannot establish visual quality.
- **Test the validator.** Each category needs a deliberately defective sample that must fail with the expected ID, a corrected sample that passes and an intentional exception that remains valid. Use isolated fixtures. Never corrupt a user's real save or production world to test failure handling.

### Automatic corrections

| Safe only under the stated conditions | Must remain a reported issue until resolved |
|---|---|
| Normalize an otherwise valid nonzero quaternion that represents the same rotation. | Guessing axes, units or location for a non-finite transform. |
| Lower a loose cosmetic prop within its explicit snap limit when all required contacts agree and no path changes. | Moving a hand-placed landmark, steep building, mountain, checkpoint or bridge to the nearest convenient ground. |
| Regenerate outdated bounds or update a known instance buffer after a transform change. | Disabling culling across the entire world to hide incorrect bounds. |
| Recompute a deterministic shared border from its authored source on both sides. | Covering real terrain holes with an invisible plane or filling a tunnel with rock. |
| Remove an uncommitted duplicate scatter candidate if its stable owner is proven. | Deleting a placed object, a saved entity, a quest key, a loot instance or another player's state. |
| Rebuild known manifests from their source and check that every file resolves. | Replacing missing required art with silent blank materials or changing an unlock to bypass missing content. |

Make repairs on a staged copy. Keep the original record, applied delta, new record and affected tests. Reject the change if it invalidates another object, route or saved state. Limit automatic attempts per object and detect oscillation. An unknown fix remains visible and must not stop unrelated validation.

### Diagnostic record

The following is a **fictional failing fixture** showing the required specificity. It is not a result from the running game.

```json
{
  "check": "VAL-03",
  "status": "FAIL",
  "severity": "blocker",
  "build": "fixture-only",
  "mapId": "farlands",
  "region": "R5",
  "anchor": "C03",
  "objectId": "fixture.cliff.west.07",
  "layer": "surface",
  "seed": 31415,
  "chunk": [8, 5],
  "point": [2258, 83.42, 1428],
  "expectedSupport": "bedrock",
  "observedGap": 0.62,
  "maxGap": 0.02,
  "samplesChecked": 48,
  "samplesExpected": 48,
  "state": "near detail after neighbor reload",
  "automaticRepair": false,
  "reason": "A rigid correction would bury the mine threshold.",
  "nextCheck": "Rebuild the local rock apron and rerun the mine entry sweep."
}
```

Provide a development overlay with switches for map, region, chunk, world position, floor, normal, support points, penetration, colliders, hitboxes, camera sweep, active AI routes, rail envelopes, terrain seams, water classification, LOD, frame times and live owner counts. A selected issue should show expected and actual values and a reproducible camera location. Keep debug geometry and shortcuts out of normal release play.

## 12 Reference checks

This section is a small, self-contained test harness for the proposed contracts. Copy the single JavaScript block into `farlands-contract.test.mjs` and run `node --test farlands-contract.test.mjs`. It uses Node built-ins. The tests exercise sample data. They do not load Slimo or replace the full checks in section 11.

During integration, export the underlying helpers from the actual shared module and import them in the tests. Feed them contacts from the real surface sampler, progression from the real save adapter and routes from the actual generated graph. Keep heavy test fixtures outside the browser bundle.

```js
import { test } from "node:test";
import assert from "node:assert/strict";

const W = 6750, D = 6000, SIDE = 256;
const starts = [125, 140, 165, 185, 210, 230];
const finite = Number.isFinite;

function regionForLevel(level) {
  if (!Number.isInteger(level) || level < 125 || level > 250) return null;
  let i = 0;
  while (i + 1 < starts.length && starts[i + 1] <= level) i++;
  return "R" + (i + 1);
}

function chunkFor(x, z) {
  if (![x, z].every(finite) || x < 0 || x > W || z < 0 || z > D) {
    throw new RangeError("VAL-01 outside Farlands");
  }
  return [
    Math.min(Math.ceil(W / SIDE) - 1, Math.floor(x / SIDE)),
    Math.min(Math.ceil(D / SIDE) - 1, Math.floor(z / SIDE))
  ];
}

function tracePoint(u, v) {
  if (![u, v].every(finite) || u < 59 || u > 1476 || v < 54 || v > 814) {
    throw new RangeError("VAL-23 outside trace rectangle");
  }
  return [(u - 59) * W / 1417, (v - 54) * D / 760];
}

// A required contact is sampled on an identified support before this call.
// The object-specific sampler must cover all required edges and the interior.
// The returned interval is diagnostic. This function never mutates the world.
function supportWindow(expected, samples) {
  if (!Array.isArray(expected) || !Array.isArray(samples) ||
      expected.length === 0 || expected.length !== samples.length) {
    throw new Error("VAL-04 incomplete footprint");
  }
  const byId = new Map();
  for (const c of expected) {
    if (!c || typeof c.id !== "string" || !c.id.trim() || byId.has(c.id) ||
        typeof c.surface !== "string" || !c.surface.trim() ||
        !finite(c.lo) || !finite(c.hi) || c.lo > c.hi) {
      throw new Error("VAL-04 invalid contact policy");
    }
    byId.set(c.id, c);
  }
  let low = -Infinity, high = Infinity;
  const faults = [];
  for (const p of samples) {
    const c = byId.get(p?.id);
    if (!c || p.ready !== true || p.surface !== c.surface) {
      throw new Error("VAL-02 unknown, duplicate or wrong support");
    }
    if (!finite(p.bottomY) || !finite(p.surfaceY)) {
      throw new Error("VAL-01 invalid support height");
    }
    const gap = p.bottomY - p.surfaceY;
    const a = c.lo - gap, b = c.hi - gap;
    if (![gap, a, b].every(finite)) throw new Error("VAL-01 overflow");
    byId.delete(p.id);
    low = Math.max(low, a);
    high = Math.min(high, b);
    if (gap < c.lo - 1e-8 || gap > c.hi + 1e-8) {
      faults.push({ id: p.id, gap });
    }
  }
  if (byId.size) throw new Error("VAL-04 skipped support");
  const feasible = low <= high + 1e-8;
  const delta = feasible ? Math.min(high, Math.max(low, 0)) : null;
  return { low, high, delta, feasible, faults };
}

// A directed graph for one fixed mobility and unlock state.
// Every vertex key includes map and layer in a real implementation.
// Rebuild the edges when abilities, keys, ice or transport change.
function reachable(nodes, edges, start, allowed) {
  const adj = new Map(nodes.map(k => [k, []]));
  if (adj.size !== nodes.length || !adj.has(start)) {
    throw new Error("VAL-11 duplicate node or missing start");
  }
  for (const e of edges) {
    if (!adj.has(e.from) || !adj.has(e.to)) {
      throw new Error("VAL-11 missing endpoint");
    }
    if (e.open === true && allowed(e) === true) adj.get(e.from).push(e.to);
  }
  const queue = [start], seen = new Set(queue);
  for (let i = 0; i < queue.length; i++) {
    for (const n of adj.get(queue[i])) {
      if (!seen.has(n)) {
        seen.add(n);
        queue.push(n);
      }
    }
  }
  return seen;
}

test("VAL-22 exact handoffs and complete progression", () => {
  const counts = {};
  for (let level = 125; level <= 250; level++) {
    const region = regionForLevel(level);
    counts[region] = (counts[region] ?? 0) + 1;
  }
  assert.deepEqual(counts, { R1:15, R2:25, R3:20, R4:25, R5:20, R6:21 });
  starts.forEach((level, i) => {
    assert.equal(regionForLevel(level), "R" + (i + 1));
    if (i) assert.equal(regionForLevel(level - 1), "R" + i);
  });
  for (const bad of [124, 251, 140.5, NaN, "140"]) {
    assert.equal(regionForLevel(bad), null);
  }
});

test("VAL-23 orientation and area", () => {
  assert.deepEqual(tracePoint(59,54), [0,0]);
  assert.deepEqual(tracePoint(1476,814), [6750,6000]);
  assert.deepEqual(tracePoint(767.5,434), [3375,3000]);
  assert.equal(W * D * 72 / 100, 5400 ** 2);
  assert.throws(() => tracePoint(58,55), /VAL-23/);
});

test("VAL-01 chunk edges, final partial cells and invalid numbers", () => {
  assert.deepEqual(chunkFor(0,0), [0,0]);
  assert.deepEqual(chunkFor(255.999,255.999), [0,0]);
  assert.deepEqual(chunkFor(256,256), [1,1]);
  assert.deepEqual(chunkFor(6750,6000), [26,23]);
  for (const p of [[NaN,0], [0,Infinity], [-1,0], [6751,0], [0,6001]]) {
    assert.throws(() => chunkFor(...p), /VAL-01/);
  }
});

const pads = ["A","B","C"].map(id =>
  ({ id, surface:"rock", lo:-0.04, hi:0.02 }));
const readPads = gaps => gaps.map((gap, i) => ({
  id:pads[i].id, ready:true, surface:"rock", bottomY:20 + gap, surfaceY:20
}));

test("VAL-03 a loose prop has a feasible correction and passes on retest", () => {
  const samples = readPads([0.10,0.11,0.12]);
  const r = supportWindow(pads, samples);
  assert.equal(r.faults.length, 3);
  assert.ok(r.feasible && Math.abs(r.delta + 0.10) < 1e-8);
  const moved = samples.map(p => ({ ...p, bottomY:p.bottomY + r.delta }));
  const after = supportWindow(pads, moved);
  assert.equal(after.faults.length, 0);
  assert.ok(Math.abs(after.delta) < 1e-8);
});

test("VAL-04 a steep building needs another foundation", () => {
  const r = supportWindow(pads, readPads([0.02,0.09,0.62]));
  assert.equal(r.feasible, false);
  assert.equal(r.delta, null);
});

test("VAL-02 a bridge checks its bearings and deliberately spans open air", () => {
  const bearings = pads.slice(0,2);
  const samples = readPads([0,0]);
  assert.deepEqual(supportWindow(bearings,samples).faults, []);
  assert.throws(() => supportWindow(bearings, []), /VAL-04/);
  assert.throws(() => supportWindow(bearings,[samples[0],samples[0]]), /VAL-02/);
  for (const change of [{surface:"water"}, {ready:false}]) {
    assert.throws(() => supportWindow(bearings,
      [samples[0], {...samples[1], ...change}]), /VAL-02/);
  }
  assert.throws(() => supportWindow(bearings,
    [samples[0], {...samples[1], surfaceY:NaN}]), /VAL-01/);
});

test("VAL-12 a locked crossing cannot grant access or imply a return", () => {
  const nodes = ["A04","A01","A07"];
  const edges = [
    { from:"A04", to:"A01", open:true, need:"crossing" },
    { from:"A01", to:"A07", open:true }
  ];
  const walk = (from, keys) =>
    reachable(nodes, edges, from, edge => !edge.need || keys.has(edge.need));
  assert.equal(walk("A04", new Set()).has("A07"), false);
  const keys = new Set(["crossing"]);
  assert.equal(walk("A04", keys).has("A07"), true);
  assert.equal(walk("A07", keys).has("A04"), false);
  edges.push({from:"A07", to:"A04", open:true});
  assert.equal(walk("A07", keys).has("A04"), true);
  edges.push({from:"A07", to:"missing", open:true});
  assert.throws(() => walk("A07", keys), /VAL-11/);
});
```

**Limits of this example.** A valid numeric interval cannot guarantee structural correctness. A graph cannot demonstrate actual movement. The harness assumes that the sampler selected the correct support, contact coverage and layer. It checks a fixed unlock state. Use the production character controller, changing quest state, world data, integrated assets and captured images for the remaining evidence.

## 13 Verification and completion

### Delivery order for a full Farlands implementation

Complete each dependency before placing content that relies on it. For a small fix, run the affected checks and shared regressions. This sequence is an engineering order. It does not require the player to finish every side activity.

| Stage | Working result | Evidence needed to move forward |
|---|---|---|
| A · Baseline | Current original-world build, actual player dimensions, travel method, relevant save fixture and performance trace | Revision, working commands, preexisting failures, captures from the original map |
| B · World data | All six regions, trace layers, coastline, landmark records, height provider, orientation, surface classifications and validation entry point | Overlay, area calculation, region and corner tests, boundary samples and missing-dependency report |
| C · First playable route | Prior world → B01 → B03 → U02 → M02, plus safe return | Full uninterrupted recording with grounded movement, collision, region load, save and reload |
| D · Capital and lake | Working inner city, palace approach, service access, rail, ice and shore return | Gate, canal, city camera, room join and frozen lake tests |
| E · Ridge and abyss | Western mountain route, mine or deliberate interior transfer, northern approach and Crown | Mountain contact report, low and high flybys, whiteout route, failure recovery and final return |
| F · Complete content | All branches, encounters, signs, interactions, audio, region progression and map markers | Rewards, XP route, skipped cinematics, complete branch matrix, no unreachable required content |
| G · Packaging and regression | Desktop, mobile, multiplayer and applicable offline builds | Full automated report, actual gameplay evidence, performance profiles, remaining unverified cases and revision manifest |

When a test fails, reduce it to a reproducible fixture, repair the source, regenerate affected outputs, rerun the specific check and then rerun connected checks. A change to the bridge profile also changes vehicle clearance, route viability, shadows and camera behavior. A change to collision also affects AI, projectiles, spawns and network reconciliation.

### Permanent self-review checklist

Before asking anyone to review the change, perform this review yourself.

- [ ] Read the final diff and inspect generated dependencies, imports, registration order, asset paths, feature guards and unused code.
- [ ] Inspect every new object's transform, support path, scale, pivot, collision and intended motion. Compare visual and physical geometry.
- [ ] Verify interaction, cancellation, camera, shadows, material response, frontend prompts and sound at the relevant distances.
- [ ] Check the underside and back of any accessible building, bridge, mountain, gate, wall, shoreline and tunnel opening.
- [ ] Ensure no route, checkpoint, shop, quest character, resource, boss, treasure or vehicle is stranded by terrain generation.
- [ ] Test first load, repeat load, rapid departure and return, changed quality, death, reload and a failed asset fetch.
- [ ] Test earlier saves, shared systems, concurrent interactions, late join, reconnect and ownership where applicable.
- [ ] Compare resource counts, timing, level-of-detail transitions, cache freshness and cross-chunk behavior.
- [ ] Verify normal and reduced-effects presentations. Confirm playability with sound muted, marker text visible and input method changed.
- [ ] Repair defects, rerun relevant tests and keep an honest list of blocked or incomplete checks.

### Minimum regression routes

| ID | Reproduction | Pass condition |
|---|---|---|
| QA-01 | Load a pre-Farlands save, a chart-only save, a route-open save and a level 250 save. | Each retains story, inventory and world. Only eligible states enter. Prior completion stays valid. |
| QA-02 | Complete the carrier sequence, interrupt the landing, finish it once, replay it and reconnect. | Normal progression and reward occur once. No invisible route wall or duplicate payment. |
| QA-03 | Approach Farlands at maximum permitted speed with an uncached destination and throttle loading. | No void, unhandled rejection, origin teleport, missing collider or high-level ambush. |
| QA-04 | Dock at B01, walk to the marsh fork, backtrack and reload on a boardwalk. | Same support, dry exit, correct input and reachable vessel. |
| QA-05 | Follow both sides of a marsh channel near a chunk edge, then cross diagonally under movement boost. | No water on land, missing ground, invisible collision or route seam. |
| QA-06 | Traverse the Uralis railway as pedestrian and rider where supported. Change detail while passing a station. | Track, platform, camera and blocking agree. No duplicated train or disappearing support. |
| QA-07 | Approach each public city gate, enter, turn, back away and test its closed state if applicable. | Opening is genuine. Interaction and camera behave consistently from both sides. |
| QA-08 | Walk M02 to M01 to M03, then travel M05 to M04. Visit a service, cross a canal and return. | No inaccessible service, missing stairs, wall clipping or irreversible camera obstruction. |
| QA-09 | Stand on a bridge while another actor moves underneath. Attack, target and move both actors. | Correct layer and visibility. No accidental cross-floor hit or support transfer. |
| QA-10 | Take both the lake shore and ice route. Disable reflections, cross an ice edge and test recovery. | Every hazard remains legible and consistent with the actual simulation. |
| QA-11 | Inspect C03 and the exposed western face from sea, rear, base, summit and aircraft. Force each LOD. | No exposed open shell, unsupported glacier, moving mountain, shadow separation or collision mismatch. |
| QA-12 | Enter a mine, disconnect, restore and leave. Test a gate or item above the same X/Z. | Correct surface, route, audio environment and interaction filters after recovery. |
| QA-13 | Reach the abyss before and after any crossing unlock, join from the far side and reload during the transition. | State stays coherent, valid return remains available, no early objective completion. |
| QA-14 | Reach the Crown in a whiteout at minimum settings. Repeat with reduced motion and the game muted. | A recognizable route, readable telegraphs, no required sound-only or particle-only cue. |
| QA-15 | Defeat the final encounter, die or disconnect during the reward transition, reconnect and replay. | No duplicate or missing legitimate award, valid checkpoint and outbound route. |
| QA-16 | Load the same region using different chunk orders and graphics tiers on two clients. | Authoritative terrain, object IDs, support shapes, route graph and eligible interactions agree. |
| QA-17 | Block a texture, model, audio file and required terrain file in separate test runs. Restore each. | Cosmetic failures degrade visibly and recover. Missing required collision prevents unsafe entry. |
| QA-18 | Perform five original-world to Farlands round trips. Trigger a delayed old load after the fifth return. | No stale state, scene overwrite, runaway listeners, increasing retained resources or ghost sounds. |
| QA-19 | Play the original islands, an existing boss, the Bazaar service area, local multiplayer and unaffected major modes. | Original progress, controls, rewards, joins and travel retain their baseline behavior. |
| QA-20 | Install or update the packaged client using the real app files. Test cache invalidation, restart and supported offline use. | Correct version, no stale mixed map data, no missing required local files and clear recovery when networking is required. |

### Evidence capture plan

For each changed landmark, capture a reference orientation, an opposite or underside view, a player-height view and a moving traversal. Show the working interaction, not just the approach. For a camera-dependent issue include a short continuous recording through the exact failure. In a development pass, capture an overlay showing collision and contact points, then repeat without it.

| Shot | Frame | Specific question |
|---|---|---|
| V01 | Full north-up orthographic map with trace overlay | Are the six regions, capital, lake, coastline, railway, southern delta and Crown in the right places? |
| V02 | Water-level arrival facing B01 | Do pilings reach the bed and does the deck touch a usable gangway? |
| V03 | Low view along the U02 running rail | Can the camera see daylight between ground, ballast and sleepers? |
| V04 | M02 gate from the exterior, inside the arch and inner plaza | Is the arch open through its full depth and does its shadow align? |
| V05 | Morozgrad from L01 at dusk | Does the gold skyline match the city visited on foot? |
| V06 | Lake edge looking along a shallow tangent | Are open water, solid ice and snow distinguishable without reflections? |
| V07 | C03 looking up from the glacier toe with fog off | Does the mountain actually meet the ice and surrounding rock? |
| V08 | C01 through C07 in a single continuous flyby | Does a silhouette jump, detach, disappear or open at a streaming boundary? |
| V09 | A04 across the abyss before and after crossing activation | Do render, gate, footing, checkpoint and route all change together? |
| V10 | The Frozen Crown from the final shelter, then at its base | Can the player recognize and reach the same spires at both distances? |

### Build and test commands

The referenced package exposed the following commands. Read the current package and any checkout instructions first. Run from a full working copy. Preserve unrelated work. Use the actual project generator for changed source assets before rebuilding the client.

```sh
npm run build:live-client
npm run build:app-files
npm run check
npm test
```

A new test file matching the project's `*.test.mjs` pattern belongs in the discovered runner path. Verify that the test count includes it. Add the Farlands world validator to the existing development or CI path and record its actual invoked name. If a command is missing or fails, identify why, repair the issue within scope and run independent checks. Do not report a test command as passed just because it was listed here.

Inspect browser console errors, shader logs, network failures, cold asset resolution, the installed app manifest, service-worker cache version and mismatched client/server versions. Test an actual browser launch and movement after the build. A successful package build does not establish that the route or the game works.

### Definition of done

A feature is complete only when all applicable rows have evidence. A justified exclusion needs a written reason. A known unintended failure or required unverified behavior prevents a full completion claim. Keep work that has passed available as a partial result with its limits clearly recorded.

| Gate | Evidence required |
|---|---|
| Visually complete | Reference-matched views, correct materials, seams, lighting, motion, scale and distant silhouettes. |
| Functionally complete | Actual player route, interactions, cancellation, alternate state, exit and recovery all work. |
| Physically consistent | Correct support, stability, gravity policy, collision, projectile behavior, hitboxes and layer handling. |
| Properly integrated | Shared rules, atlas, controls, audio, prior-world regression, save migration, multiplayer and packaging checked where affected. |
| Optimized | Recorded target profiles, budgets evaluated, streaming stable and resources released. |
| Tested | Actual command results, fixture coverage, render inspection, gameplay evidence, negative tests and reruns after fixes. |
| Free of known unintended behavior | No open unintended defect in the delivered scope. No test disabled, omitted or reclassified just to pass the gate. |

### Required handoff record

Use one record per change or coherent group. Keep evidence paths relative to the project and redact private account details from captures.

```text
Feature and affected regions
Source revision and build
What changed and why
Map anchors, dependencies and changed assumptions
Object roles, support, collision, ownership and lifecycle
Verified commands and actual pass / fail counts
Generated objects / expected objects / coverage
Gameplay routes and exact states exercised
Visual evidence and camera positions
Platform, quality, resolution and measured performance
Multiplayer and persistence evidence
Defects found, root causes, fixes and regression results
Unverified checks, reason, impact and next test
Remaining known defects
Decision   COMPLETE / PARTIAL / BLOCKED
```

## 14 Reference notes

- **Primary visual reference.** The user-supplied Farlands regional blueprint titled *Farlands: The Empire of the Snow Elves*. The coordinates in section 03 are estimates from the artwork. The conflicting decorative ticks have no authority over simulation.
- **Original-world context.** The Road to Farlands story handoff establishes the prior approach, the city aftermath, the investigation and the cleared sea passage. The supplied map now defines the land beyond that earlier stopping point.
- **Project reference.** [Slimo source snapshot at a54fdfb](https://github.com/where-is-my-username-Say/slimo/tree/a54fdfbb7ee107b50c4e51f6932dc939cdeabd01) and [the deployed game](https://slimo-ten.vercel.app/) were used to locate integration points. Source observations combine project files and deployed scripts. Verify their versions in the target checkout. The project may have changed.
- **World and rendering.** Inspect [world queries](https://github.com/where-is-my-username-Say/slimo/blob/a54fdfbb7ee107b50c4e51f6932dc939cdeabd01/slimo-world.js), [terrain presentation](https://github.com/where-is-my-username-Say/slimo/blob/a54fdfbb7ee107b50c4e51f6932dc939cdeabd01/slimo-hills.js) and [atlas](https://github.com/where-is-my-username-Say/slimo/blob/a54fdfbb7ee107b50c4e51f6932dc939cdeabd01/slimo-atlas.js).
- **Campaign and progression.** Inspect [approach rules](https://github.com/where-is-my-username-Say/slimo/blob/a54fdfbb7ee107b50c4e51f6932dc939cdeabd01/slimo-farroad.js), [route handling](https://github.com/where-is-my-username-Say/slimo/blob/a54fdfbb7ee107b50c4e51f6932dc939cdeabd01/slimo-farroad-ui.js), [shared realm rules](https://github.com/where-is-my-username-Say/slimo/blob/a54fdfbb7ee107b50c4e51f6932dc939cdeabd01/slimo-realm.js) and [gear rules](https://github.com/where-is-my-username-Say/slimo/blob/a54fdfbb7ee107b50c4e51f6932dc939cdeabd01/slimo-gear.js).
- **Engine references.** Check the installed Three.js revision against [Object3D](https://threejs.org/docs/pages/Object3D.html), [BufferGeometry](https://threejs.org/docs/pages/BufferGeometry.html), [InstancedMesh](https://threejs.org/docs/pages/InstancedMesh.html), [Raycaster](https://threejs.org/docs/pages/Raycaster.html) and [WebGLRenderer](https://threejs.org/docs/pages/WebGLRenderer.html). Preserve any project-specific renderer integration.

**Final instruction to the implementer.** Before declaring the next feature finished, put the player where the feature is most likely to fail. Stand below the bridge. Approach the cliff from the sea. Reload halfway through the pass. Bring a second player. Fix what those tests expose, and provide the evidence alongside the result.
