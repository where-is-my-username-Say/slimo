# Bring back the chicken

The owner's plan of 30 December 2026. One change made here: in the beginning the thief is a small figure in a black cloak, never seen to be a rat, because the owner's story keeps that for the end. Done and next: `PLAN.md`.

### SLIMO — Operation: Bring Back the Chicken

AAA Early-Game, Multiplayer & Player Retention Overhaul

Planning date: 30 December 2026 Objective: Turn Slimo from a game with impressive content that few players reach into a game that is entertaining from the first few seconds, memorable, replayable and easy to share.

The biggest issue is not that Slimo lacks content. It is that a new player does not immediately understand how much the game offers.

The stolen chicken should become Slimo's primary identity, with the Farlands, aircraft, enormous bosses and world exploration becoming progressively revealed surprises.

### PHASE 1 — Rebuild the first 15 minutes

Create a carefully designed opening experience instead of immediately dropping the player into the existing progression system.

| Time          | Player experience                          |
| ------------- | ------------------------------------------ |
| 0–10 seconds  | Interactive chicken introduction           |
| 10–30 seconds | First slap and environmental destruction   |
| 30–60 seconds | Rat steals the chicken                     |
| 1–3 minutes   | City chase                                 |
| 3–5 minutes   | Discover the lost chick                    |
| 5–10 minutes  | Cheese Machine boss                        |
| 10–15 minutes | Unlock the yard and multiplayer activities |

These are pacing targets, not mandatory timers.

### Opening cinematic

Preserve the existing cinematic quality, but integrate gameplay into the cinematic itself.

* Allow the player to control Slimo during selected moments.

* Introduce movement naturally through chasing a chicken.

* Teach slapping through an interactive object.

* Transition from cinematic camera to gameplay camera without a loading screen.

* Make skipping work immediately.

* Avoid long tutorial dialogue and instruction windows.

* Never force returning players to repeat the introduction.

### PHASE 2 — The Great Rat Chase

Turn the first mission into a playable action sequence.

### Chase sequence

* The rat steals the chicken.

* Slimo runs through the market.

* The rat knocks over barrels, vegetable stalls and wooden carts.

* Slimo slaps obstacles out of the way.

* The chase passes through narrow streets and across rooftops.

* The rat escapes through an underground entrance.

### Dynamic environmental interaction

Implement a reusable destruction system for lightweight environmental objects.

* Breakable wooden crates.

* Rolling barrels.

* Collapsible market stalls.

* Scattering fruit.

* Cloth banners.

* Flying buckets.

* Reacting NPCs.

* Small chain reactions.

Use simplified rigid-body colliders rather than expensive mesh-based collision on every object.

Destruction must consist of actual moving geometry, not merely disappearing objects and particle effects.

### Chase camera

* Smooth directional camera anticipation.

* Speed-dependent field of view.

* Slight impact shake.

* Brief cinematic framing during important jumps.

* Automatic obstacle avoidance.

* Uninterrupted player control during normal movement.

Use checkpoints instead of restarting the entire chase when a player fails.

### PHASE 3 — Make slapping Slimo's signature mechanic

The slap should be enjoyable even when the player is not completing a mission.

### Slap feedback pipeline

Input

Impact

Reaction

Responsive animation, contact detection, physics, sound and environmental reaction.

### Improve combat feedback

* Directional knockback.

* Weight-dependent object reactions.

* Subtle squash and stretch.

* Directional impact particles.

* Approximately 40–60 ms of hit-stop for powerful attacks.

* Impact sounds based on the contacted material.

* Enemy reaction animations.

* Camera feedback proportional to impact strength.

### New slap mechanics

| Mechanic     | Function                                      |
| ------------ | --------------------------------------------- |
| Normal slap  | Fast standard attack                          |
| Charged slap | Stronger directional knockback                |
| Counter slap | Timed defensive retaliation                   |
| Aerial slap  | Attacking while airborne                      |
| Ground slap  | Small area impact when landing                |
| Team slap    | Cooperative attack during specific encounters |

Introduce these gradually through gameplay instead of a large tutorial.

Slapping should also work on selected non-combat objects, giving players opportunities to create funny situations.

### PHASE 4 — First boss: The Cheese Machine

Recommended level: 5

A giant unstable machine created from stolen market equipment, wooden wheels, gears, cooking pots and cheese containers.

### Boss stages

| Stage | Behavior                                                  |
| ----- | --------------------------------------------------------- |
| 1     | Rolls around the arena, attempting to hit Slimo           |
| 2     | Throws cheese and loose mechanical pieces                 |
| 3     | Loses wheels and becomes increasingly unstable            |
| Final | Slimo delivers a finishing slap that destroys the machine |

### Modular destruction

Structure the boss model into individually detachable components.

```text
CheeseMachine
├── Chassis
├── WheelAssembly
├── Engine
├── ArmorPanels
├── CheeseLauncher
├── RatCockpit
├── DamageEffects
└── CollisionSystem
```

Each component requires:

* Correct pivot and attachment point.

* Damage state.

* Collision representation.

* Detachment animation or physics.

* Corresponding sound.

* Multiplayer synchronization.

Make the boss visually deteriorate throughout combat instead of displaying only a decreasing health bar.

### PHASE 5 — The lost chick companion

Introduce a rescued chick during the opening missions.

It becomes an emotional connection between the player and the story.

### Companion behavior

* Follows the player using navigation and obstacle avoidance.

* Sits on Slimo's head during inactivity.

* Runs away from dangerous enemies.

* Sleeps when the player remains stationary.

* Reacts differently to rain, snow and sunlight.

* Occasionally discovers hidden objects.

* Performs small random animations.

### Growth system

| Stage           | Appearance                       |
| --------------- | -------------------------------- |
| Hatchling       | Tiny and curious                 |
| Chick           | More energetic                   |
| Young chicken   | Larger and more expressive       |
| Adult companion | Unique appearance and animations |

Growth should depend on adventure milestones, not repetitive grinding.

### Technical requirements

Use a finite-state machine with following, idle, exploring, frightened, resting and returning states.

Use attachment sockets for head sitting. Maintain proper grounding and prevent the companion from falling through terrain, entering buildings through walls or becoming lost during fast travel.

### PHASE 6 — The player's yard

Convert the yard from the opening cinematic into a permanent, customizable home.

### Yard systems

* Chicken coop.

* Garden.

* Small pond.

* Trophy display.

* Storage.

* Decorative furniture.

* Rescued chicken collection.

* Friend visits.

* Customizable signs.

### Passive progression

Rescued chickens produce limited quantities of eggs while the player is away.

Calculate offline production using server timestamps:

```text
Offline time = Current server time − Last save time

Egg reward = Production rate × Capped offline duration
```

Do not simulate chickens continuously while the player is offline.

Eggs can be exchanged for decorations, companion accessories and other cosmetic items without damaging the main combat economy.

### PHASE 7 — Egg Ball

Create an original multiplayer minigame where players slap a giant egg into opposing goals.

### Modes

* 1v1

* 2v2

* 3v3

* Practice with AI opponents

### Physics

* Directional impulse from slaps.

* Angular velocity.

* Ground friction.

* Wall rebounds.

* Charged shots.

* Goal detection.

* Anti-stuck recovery.

* Server-authoritative scoring.

The egg must react to the direction, timing and strength of an attack.

Add spectator seating, team colors, match countdowns, celebrations and small cosmetic rewards.

### PHASE 8 — Chicken rescue adventures

New addition

Scatter hidden chickens throughout the existing world.

Some chickens require a small challenge to rescue.

* A chicken trapped on a rooftop.

* A chicken inside a cave.

* A chicken floating away on a barrel.

* A chicken surrounded by enemies.

* A chicken stranded on a small island.

* A chicken lost during a snowstorm.

Every rescued chicken returns to the player's yard.

This gives players a reason to explore existing locations instead of requiring entirely new maps.

### PHASE 9 — Dynamic world events

New addition

Make the world continue to feel alive outside scripted story missions.

| Event               | Player activity                         |
| ------------------- | --------------------------------------- |
| Rat invasion        | Defend the market                       |
| Runaway cart        | Stop an uncontrolled cart               |
| Chicken escape      | Catch chickens running through the city |
| Treasure discovery  | Follow environmental clues              |
| Merchant arrival    | Discover temporary cosmetic items       |
| Sudden storm        | Help NPCs recover scattered supplies    |
| Giant egg discovery | Cooperate to transport it               |

Build these using one reusable world-event manager with region requirements, spawn anchors, completion conditions and reward rules.

Events should never interrupt critical cutscenes or permanently block story progression.

### PHASE 10 — Secrets and exploration

New addition

Reward curiosity throughout the existing world.

* Secret underground rooms.

* Hidden doors.

* Rare environmental interactions.

* Abandoned camps.

* Treasure maps.

* Unusual NPC encounters.

* Hidden companion accessories.

* Collectible artifacts connected to Farlands lore.

Avoid marking every secret on the minimap. Use environmental clues, unusual sounds and NPC dialogue to make discovery meaningful.

Introduce subtle Farlands references during the early game without revealing major story events.

### PHASE 11 — Multiplayer overhaul

Remove unnecessary barriers between friends.

### Direct invitation system

```text
Player creates invitation
          ↓
Shares invitation link
          ↓
Friend opens Slimo
          ↓
Game loads the correct session
          ↓
Friend joins at a valid spawn point
```

### Multiplayer features

* Persistent friend list.

* Online status.

* Party invitations.

* Join friends.

* Shared adventures.

* Cooperative boss fights.

* Friend yard visits.

* Party markers.

* Quick emotes.

* Reconnection after internet interruptions.

### Synchronization

Use the existing multiplayer backend as the foundation.

* Server-authoritative rewards, damage and scoring where supported.

* Interpolation for remote character movement.

* Reliable events for important game-state changes.

* Lower-frequency updates for distant entities.

* Interest management by region.

* Checkpoint synchronization for cooperative missions.

Players at different progression levels must be able to play together without bypassing story unlock requirements.

### PHASE 12 — Cooperative activities

New addition

Multiplayer should involve more than players fighting next to each other.

### Cooperative missions

* Carry an oversized egg together.

* Rescue chickens from separate locations.

* Operate two mechanisms simultaneously.

* Defend a moving merchant cart.

* Escape a collapsing cave.

* Complete cooperative boss attack sequences.

Allow harmless comedic interactions between friends, including optional knockback, emotes and physics-based activities.

Protect players from repeated unwanted interference.

### PHASE 13 — Slimo's personality

New addition

Give Slimo more expressive character animations.

* Confused reactions.

* Excitement after rescuing chickens.

* Anger when seeing the rat.

* Exaggerated landing animations.

* Sleeping when inactive.

* Looking toward nearby interesting objects.

* Celebrating boss victories.

* Reacting to extreme weather.

* Waving at friends.

Use animation blending, additive facial expressions, procedural eye targeting and foot IK where supported by the existing rig.

Maintain consistent character proportions and preserve Slimo's original appearance.

### PHASE 14 — Progression and achievement system

Replace repetitive leveling as the only reason to continue playing.

### Adventure journal

Track:

* Bosses defeated.

* Regions discovered.

* Chickens rescued.

* Secrets discovered.

* Vehicles unlocked.

* World events completed.

* Multiplayer adventures.

* Rare collectibles.

### Achievement categories

| Category       | Examples                                 |
| -------------- | ---------------------------------------- |
| Combat         | Defeat bosses using particular abilities |
| Exploration    | Discover hidden locations                |
| Chicken rescue | Rescue rare chickens                     |
| Friendship     | Complete cooperative adventures          |
| Aviation       | Discover locations while flying          |
| World mastery  | Complete regional challenges             |

Rewards should primarily include character cosmetics, companion cosmetics, decorations, titles and emotes.

Avoid making existing players repeat completed progression.

### PHASE 15 — Boss collection and replay

New addition

Create a trophy area in the player's yard displaying miniature representations of defeated bosses.

* Beethoven.

* The nesting doll boss.

* The dragon.

* The carrier.

* The Cheese Machine.

* Future Farlands bosses.

Introduce boss replay after the original encounters are completed.

Support optional difficulty modifiers and personal completion records without changing the canonical story or awarding unlimited progression resources.

### PHASE 16 — Main menu reconstruction

Make the main menu communicate the game's identity immediately.

### SLIMO

They stole your chicken.

Slap everyone until you get it back.

Play Adventure

Play with Friends

Settings

Interface concept

### Visual direction

* Live Three.js background.

* Slimo and the chicken visible in the environment.

* Gentle character animations.

* Cinematic depth of field.

* Moving vegetation.

* Atmospheric lighting.

* Smooth menu-to-game transition.

* Responsive desktop and mobile layouts.

Avoid generic gradients, excessive glowing buttons, unnecessary panels and overcrowded menus.

### PHASE 17 — Modern HUD

Rebuild information hierarchy while keeping gameplay readable.

* Compact health bar.

* Contextual objective tracker.

* Clean skill cooldown indicators.

* Companion status when relevant.

* Party member indicators.

* Context-sensitive interaction prompts.

* Animated boss health bars.

Allow less important elements to fade away during exploration.

Provide scalable mobile controls, customizable button positions and a cinematic HUD-free mode.

### PHASE 18 — Automatic highlight recording

New addition — high priority for organic growth

Allow players to capture memorable moments directly from Slimo.

Automatically identify possible highlights:

* Boss finishing attacks.

* Powerful slaps.

* Funny physics accidents.

* Multiplayer victories.

* Unexpected environmental chain reactions.

* Aircraft maneuvers.

* Rare discoveries.

Implement a recent-event recording buffer using supported browser capture APIs or a lightweight replay system.

Provide manual export and sharing. Disable automatic recording on devices where it causes significant performance loss.

Add an optional photo mode with:

* Free camera.

* FOV adjustment.

* Depth-of-field controls.

* HUD hiding.

* Character poses.

* Screenshot export.

Do not automatically publish player recordings.

### PHASE 19 — Link sharing and discovery

Fix how Slimo appears when shared.

### Required page metadata

* Proper page title.

* Slimo favicon.

* Open Graph description.

* Open Graph preview image.

* Social sharing cards.

* Mobile-compatible landing page.

* Valid invitation URLs.

Remove every remaining reference to Circuit de Rome from public-facing metadata.

The preview image should feature Slimo, the stolen chicken and the rat using actual game assets or screenshots.

### PHASE 20 — Anonymous gameplay analytics

Implement a minimal analytics system to understand where onboarding fails.

Track events such as:

```text
game_opened
loading_completed
intro_started
intro_skipped
first_movement
first_slap
rat_chase_started
rat_chase_completed
first_death
first_boss_started
first_boss_completed
yard_unlocked
friend_invited
friend_joined
session_ended
```

Do not collect unnecessary personal information.

### Recommended performance indicators

| Metric                       | Initial design target          |
| ---------------------------- | ------------------------------ |
| First playable action        | Under 10 seconds after loading |
| First successful slap        | Under 30 seconds               |
| First major mission          | Within 3 minutes               |
| First boss opportunity       | Within 10 minutes              |
| Friend joining               | One invitation link            |
| Mandatory repeated tutorials | Zero                           |

Use actual player data to refine these targets.

### PHASE 21 — Technical architecture

Integrate all features into the current Slimo project. Do not create a separate game.

Suggested architecture, adapted to existing modules:

```text
Slimo
├── ExistingWorld
├── StorySystem
├── CombatSystem
├── OnboardingSystem
├── RatChaseSystem
├── EncounterSystem
├── CompanionSystem
├── ChickenRescueSystem
├── PlayerYardSystem
├── WorldEventSystem
├── AchievementSystem
├── MultiplayerPartySystem
├── MiniGameSystem
├── ReplaySystem
├── AnalyticsSystem
├── SaveSystem
└── RenderingSystem
```

### Engineering requirements

* Centralized game state.

* Versioned save migrations.

* Reusable entity components.

* Data-driven mission definitions.

* Stable entity IDs.

* Deterministic reward handling.

* Proper event listener disposal.

* Asset loading and memory management.

* Compatibility with existing cloud saves.

* No duplicate implementations of current systems.

New systems must integrate with the actual existing code rather than introducing disconnected demonstrations.

### PHASE 22 — Graphics and performance

Maintain Slimo's maximum visual quality while increasing the number of interactive entities.

### Desktop target

Based on your existing PC:

* GTX 1060 6GB.

* Intel i5-9400F.

* 16GB RAM.

* 1080p.

* High preset targeting 60 FPS, subject to profiling.

### Optimization requirements

* Instanced rendering for repeated props.

* LOD models for crowds and distant objects.

* Object pooling for destructible debris.

* Spatial partitioning.

* Frustum and distance culling.

* Simplified distant animations.

* Limited simultaneous dynamic shadow casters.

* Compressed textures.

* Asynchronous asset loading.

* Sleep inactive physics bodies.

* Reduce simulation frequency for distant NPCs.

* Dispose of unused Three.js resources.

Preserve cinematic lighting, realistic shadows, atmosphere, vegetation, ocean rendering and existing visual quality.

### Implementation priority

P0 — First impression

Interactive introduction, first slap, metadata, main menu

P1 — Early adventure

Rat chase, Cheese Machine, lost chick

P2 — Multiplayer

Invite links, parties, synchronization

P3 — Retention

Yard, rescue adventures, world events

P4 — Replayability

Egg Ball, cooperative missions, boss replays

P5 — Organic growth

Highlights, photo mode, sharing

### Non-negotiable instructions for Claude

* Do not rebuild Slimo from scratch.

* Do not reset existing player progress.

* Do not relocate the Farlands, existing bosses or endgame content.

* Do not replace existing high-quality assets with primitive models.

* Do not introduce floating objects, incorrect pivots, missing colliders or disconnected animations.

* Complete and integrate each phase before moving to the next.

* Do not create placeholder menus or nonfunctional buttons.

* Preserve desktop and mobile compatibility.

* Audit commercial-use rights for all existing voices, music and third-party assets before monetization.

* Prioritize quality and actual functionality over the number of newly added features.

### My recommendation

Slimo should not become another generic simulator or RPG. Its strongest potential is the contrast between a ridiculous adventure about a stolen chicken and an unexpectedly enormous world containing kingdoms, aircraft, warships, space exploration and powerful bosses.

Keep that contrast. It is what makes Slimo memorable.

The plan is based on Claude's supplied review and the established Slimo design. Exact integration points, current code and achievable performance still need to be verified against the repository before implementation.
 