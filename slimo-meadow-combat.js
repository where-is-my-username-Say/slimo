import './slimo-isles.js'; import './slimo-world.js';
import './slimo-air-combat.js';
import './slimo-combat-core.js';
// Module doorway for the Worker and the tests. The code itself is in slimo-combat-core.js.
export const { MeadowCombat, segmentCircle } = globalThis.SlimoCombatCore;
