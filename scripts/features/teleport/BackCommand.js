import { Kernel } from "../../core/Kernel.js";
import { RankSystem } from "../social/ranks/RankSystem.js"
import { isInCombat as isPlayerInCombat } from "../combat/CombatIntegrity.js"

// ----------------------------------------------------------------------------
// | variable: cooldowns                                                      |
// | in-memory registry of player IDs and their last execution tick.          |
// | used to throttle command usage and prevent spam.                         |
// ----------------------------------------------------------------------------
const cooldowns = new Map()

// ----------------------------------------------------------------------------
// | object: BackCommand                                                      |
// | command definition for returning to a previous spatial coordinate.        |
// | commonly used after death or accidental teleportation.                   |
// ----------------------------------------------------------------------------
export const BackCommand = {
    // internal name.
    name: "back",
    // human-readable description.
    description: "Return to your previous location",
    // syntax guide.
    usage: "/ae:back",
    // required permission node.
    permission: "essentials.back",
    // command category.
    category: "GENERAL",
    parameters: [],

    // ----------------------------------------------------------------------------
    // | method: execute                                                          |
    // | the spatial migration pipeline. handles cooldown checks, combat safety,   |
    // | and executes the actual dimension jump.                                  |
    // ----------------------------------------------------------------------------
    async execute(_data, player, _args) {
        // step 1: cooldown validation.
        const cd = (RankSystem.getPermission(player, "back.cooldown") ?? 5) * 20
        const last = cooldowns.get(player.id) ?? 0
        if (Kernel.system.currentTick - last < cd) {
            const remaining = Math.ceil((cd - (Kernel.system.currentTick - last)) / 20)
            player.sendMessage(`\u00A7c\u00A7l» \u00A77Please wait \u00A7e${remaining}s \u00A77before using this again.`);
            return
        }

        // step 2: resolve the previous location BEFORE committing cooldown.
        const lastLocation = getLastLocation(player)
        if (!lastLocation) {
            player.sendMessage("\u00A7c\u00A7l» \u00A77No previous location found.");
            return
        }

        // step 3: combat integrity probe.
        if (isInCombat(player)) {
            player.sendMessage("\u00A7c\u00A7l» \u00A77You cannot teleport while in combat!");
            return
        }

        const teleportService = Kernel.get("teleportService")
        if (!teleportService) {
            player.sendMessage("\u00A7c\u00A7l» \u00A77Teleport service is unavailable.");
            return
        }

        cooldowns.set(player.id, Kernel.system.currentTick)

        const waitTime = RankSystem.getPermission(player, "teleport.wait") ?? 0
        const success = await teleportService.teleportWithWait(
            player,
            { x: lastLocation.x + 0.5, y: lastLocation.y, z: lastLocation.z + 0.5 },
            lastLocation.dimension,
            waitTime
        )
        if (success) {
            player.sendMessage("\u00A7a\u00A7l» \u00A7fTeleported back to your previous location.");
        }
    }
}

// ----------------------------------------------------------------------------
// | function: getLastLocation                                               |
// | fetches the spatial snapshot from the TeleportService.                  |
// ----------------------------------------------------------------------------
function getLastLocation(player) {
    try {
        const teleportService = Kernel.get("teleportService")
        if (!teleportService) return null
        
        const lastPos = teleportService.getLastPosition(player.id)
        if (!lastPos || !lastPos.location) return null
        
        return {
            x: lastPos.location.x,
            y: lastPos.location.y,
            z: lastPos.location.z,
            dimension: lastPos.dimensionId
        }
    } catch (error) {
        console.error(`[BackCommand] MANIFEST_LOAD_FAILURE: ${error}`)
        return null
    }
}

// ----------------------------------------------------------------------------
// | function: isInCombat                                                     |
// | interfaces with the combat integrity Kernel.system to check threat status.      |
// ----------------------------------------------------------------------------
function isInCombat(player) {
    return isPlayerInCombat(player.id)
}
