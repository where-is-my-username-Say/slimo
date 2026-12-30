# Weapon scopes (owner's plan, 31 December 2026)
### SLIMO — AAA Weapon Scope System

Objective: Create three distinct aiming systems for the RPG, pistol and railgun in Farlands. Each weapon must have its own optical design, aiming behavior, animations and visual feedback instead of sharing a generic zoom overlay.

### 1\. RPG — Explosive targeting scope

Proposed RPG reticle design

* 2.5× optical zoom.

* Wide circular lens with slightly tinted glass.

* Dynamic estimated impact marker based on the game's projectile simulation.

* Optional target distance display.

* Heavy aiming movement and noticeable weapon inertia.

* Optical displacement when firing.

* Temporary smoke obstruction after launch.

* Clearly visible scope housing in first person.

* Smooth transition into and out of aiming over 350–450 ms.

The RPG should feel heavy, mechanical and powerful.

### 2\. Pistol — Reflex sight

Proposed pistol reflex sight

* 1× magnification.

* Floating illuminated red dot.

* Transparent lens with subtle reflections.

* Extremely responsive aiming transition of 120–180 ms.

* Minimal visual obstruction.

* Independent slide, weapon and camera animations.

* Subtle breathing and movement sway.

* Fast recovery following each shot.

* No full-screen black scope overlay.

The red dot must appear projected through the sight rather than painted onto the glass.

### 3\. Railgun — Advanced electronic scope

Proposed railgun electronic targeting interface

* Adjustable 4×, 8× and 12× zoom.

* Futuristic cyan electronic reticle.

* Live charge percentage and energy indicators.

* Target distance and shield information from existing game entities.

* Animated charging rings surrounding the crosshair.

* Optional thermal vision upgrade.

* Brief optical distortion during discharge.

* Subtle electromagnetic interference animation.

* Electronic startup animation when activating the scope.

* Smooth magnification adjustment without sudden camera jumps.

The scope should feel like advanced Farlands experimental technology.

### 4\. Three.js implementation

Use a shared modular architecture for all three weapons.

```text
WeaponScopeSystem
├── ScopeController
├── ScopeCamera
├── OpticalLensMaterial
├── ReticleRenderer
├── WeaponSwayController
├── RecoilController
├── ADSAnimator
├── RPGScope
├── PistolReflexSight
└── RailgunDigitalScope
```

### Real optical rendering

* Use `THREE.PerspectiveCamera` as a secondary optical camera for magnified scopes.

* Render the magnified scene into a `WebGLRenderTarget`.

* Display that render target inside the physical scope lens.

* Use the weapon's scope attachment transform for optical alignment.

* Apply subtle lens distortion, edge darkening and reflections through shaders.

* Keep peripheral vision at normal magnification.

* Implement eye relief and scope shadow when the camera becomes misaligned with the optic.

* Use animated position and quaternion interpolation for ADS transitions.

Do not simply reduce the entire player's camera FOV and place a black PNG over the screen.

### 5\. Weapon differentiation

| Feature         | RPG              | Pistol       | Railgun          |
| --------------- | ---------------- | ------------ | ---------------- |
| Magnification   | 2.5×             | 1×           | 4–12×            |
| ADS speed       | Slow             | Very fast    | Medium           |
| Sight type      | Optical          | Reflex       | Electronic       |
| Movement sway   | Heavy            | Light        | Moderate         |
| Reticle         | Mechanical green | Red dot      | Digital cyan     |
| Special feature | Impact preview   | Rapid aiming | Charge indicator |

### 6\. Graphics optimization

| Setting    | Scope render resolution |
| ---------- | ----------------------- |
| Ultra      | 1536²                   |
| High       | 1024²                   |
| Medium     | 768²                    |
| Low/Mobile | 512²                    |

* Render secondary cameras only while aiming.

* Exclude first-person weapon meshes from the secondary camera.

* Reuse render targets instead of continually allocating them.

* Preserve world lighting, fog, weather and shadows inside the magnified view.

* Use lightweight 1× reflex rendering for the pistol.

* Dynamically reduce scope resolution when GPU performance drops.

Target smooth performance on the GTX 1060 6GB at 1080p.

### 7\. Non-negotiable requirements

* Scopes must remain physically attached to their weapons.

* Reticles must align with the actual in-game aiming direction.

* No floating optics, clipping or disconnected animations.

* No stretched scenes during zoom transitions.

* Movement, jumping, crouching and firing must remain synchronized with ADS.

* Snow, darkness, fog and bright sunlight must affect scope visibility appropriately.

* Support mouse, touchscreen and existing Slimo controls.

* Preserve existing weapon models and combat mechanics.

Design assumption: These optics are original Farlands weapon designs. The proposed magnifications, colors and animation timings are starting values to be tuned against Slimo's existing weapon models and combat balance.
