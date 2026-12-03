import { CombatStatusCommand } from "./CombatStatusCommand.js";
import { init as initCombatIntegrity, isInCombat, getCombatTime, cleanup as cleanupCombat } from "./CombatIntegrity.js";
import { init as initKillstreaks } from "./Killstreaks.js";

export { CombatStatusCommand, isInCombat, getCombatTime, cleanupCombat };

export function registerCommands(Registry) {
    Registry.register("combat", CombatStatusCommand);
}

export function init() {
    initCombatIntegrity();
    initKillstreaks();
}
