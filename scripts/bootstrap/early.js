/**
 * Early-boot bootstrap logic
 * Registers core registries and managers without pulling in heavy system dependencies.
 * This prevents circular dependency loops during Phase 0.
 */

import { Kernel } from "../core/Kernel.js"
import { CommandRegistry } from "../core/commands/CommandRegistry.js"
import { CommandManager } from "../core/commands/CommandManager.js"
import { registerShopEnums } from "../features/shop/commands/ShopAutocomplete.js"

// NOTE: System.runInterval/runTimeout are intentionally NOT wrapped -
// no-op forwarding adds a dead call layer on every scheduled callback (hot path).

export function init() {
    // Register registry and manager early to catch startup events
    Kernel.register("commandRegistry", CommandRegistry)
    Kernel.register("commandManager",  CommandManager)
    
    // Initialize CommandManager to subscribe to startup events
    CommandManager.init()
    
    // Register custom shop autocomplete enums before command node bindings
    registerShopEnums()
    
    console.warn(" ");
    console.warn("\u00A7b      __ _____   _   _          _ _     _ _    ");
    console.warn("\u00A7b     / /| ____| | |_| |__   ___| | |   (_) |__ ");
    console.warn("\u00A7b    / / |  _|   | __| '_ \\ / _ \\ | |   | | '_ \\");
    console.warn("\u00A7b   / /__| |___  | |_| | | |  __/ | |___| | |_) |");
    console.warn("\u00A7b  /_/   |_____|  \\__|_| |_|\\___|_|_____|_|_.__/");
    console.warn("\u00A7e      \u00A7l\u2605 1,000 CurseForge Downloads! \u2605");
    console.warn(" ");
    console.warn("[Kernel] Phase 0 Early-Boot Handshake Complete.");
}
