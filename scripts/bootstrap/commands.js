import { Kernel } from "../core/Kernel.js";
import { registerCommands as registerAdminCommands } from "../features/admin/index.js";
import { registerCommands as registerAuctionCommands } from "../features/auction/index.js";
import { registerCommands as registerBanknoteCommands } from "../features/banknote/index.js";
import { registerCommands as registerBroadcastCommands } from "../features/broadcasts/index.js";
import { registerCommands as registerCombatCommands } from "../features/combat/index.js";
import { registerCommands as registerEconomyCommands } from "../features/economy/index.js";
import { registerCommands as registerFloatingTextCommands } from "../features/floatingtext/index.js";
import { registerCommands as registerGeneralCommands } from "../features/general/index.js";
import { registerCommands as registerProtectionCommands } from "../features/protection/index.js";
import { registerCommands as registerSellCommands } from "../features/sell/index.js";
import { registerCommands as registerShopCommands } from "../features/shop/index.js";
import { registerCommands as registerSocialCommands } from "../features/social/index.js";
import { registerCommands as registerTeleportCommands } from "../features/teleport/index.js";
import { registerCommands as registerTpaCommands } from "../features/tpa/index.js";

const FEATURE_REGISTRARS = [
    ["teleport", registerTeleportCommands],
    ["tpa", registerTpaCommands],
    ["economy", registerEconomyCommands],
    ["shop", registerShopCommands],
    ["sell", registerSellCommands],
    ["auction", registerAuctionCommands],
    ["banknote", registerBanknoteCommands],
    ["admin", registerAdminCommands],
    ["broadcasts", registerBroadcastCommands],
    ["floatingtext", registerFloatingTextCommands],
    ["general", registerGeneralCommands],
    ["social", registerSocialCommands],
    ["protection", registerProtectionCommands],
    ["combat", registerCombatCommands]
];

let initialized = false;

export function init() {
    if (initialized) return;
    initialized = true;

    const CommandRegistry = Kernel.get("commandRegistry");
    const CommandManager = Kernel.get("commandManager");

    if (!CommandRegistry || !CommandManager) {
        console.error("[CommandBootstrap] FATAL: Service locator failed to resolve command-nexus.");
        return;
    }

    for (const [name, registerFn] of FEATURE_REGISTRARS) {
        try {
            registerFn(CommandRegistry);
        } catch (e) {
            console.error(`[CommandBootstrap] CRITICAL_REGISTRY_CRASH [${name}]:`, e);
        }
    }

    CommandManager.refreshAliases();
    console.log("[AethelLib] COMMAND_BOOTSTRAP_COMPLETE | Vectors Loaded: " + CommandRegistry.getAll().length);
}
