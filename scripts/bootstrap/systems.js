// Initializes high-level game systems after the first tick.
// All systems here must be active before the first player interaction.

import { Kernel } from "../core/Kernel.js"
import { init as initCombatIntegrity, isInCombat, getCombatTime, cleanup as cleanupCombat } from "../features/combat/CombatIntegrity.js"
import { init as initKillstreaks } from "../features/combat/Killstreaks.js"
import { init as initLandProtection } from "../features/protection/ClaimService.js"
import { initTpsSampler } from "../features/general/TPSCommand.js"
import { initBanknoteCleanup } from "../features/banknote/BanknoteStore.js"
import { AuctionStore } from "../features/auction/AuctionStore.js"

let systemsInitialized = false

export const initializeSystems = () => {
    if (systemsInitialized) return
    systemsInitialized = true

    initCombatIntegrity()   // damage event filtering for combat tracking
    Kernel.register("combatIntegrity", { isInCombat, getCombatTime, cleanup: cleanupCombat })
    initKillstreaks()       // killstreak event tracking
    initLandProtection()    // claim protection listeners
    initTpsSampler()        // per-tick timestamp sampler for /tps
    initBanknoteCleanup()   // hourly cleanup of redeemed banknotes
    AuctionStore.init()     // periodic expiration settlement for auction house

    console.log("[AethelLib] Game systems online.")
}
