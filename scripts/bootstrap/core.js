import { Kernel } from "../core/Kernel.js"
import { RankSystem } from "../features/social/ranks/RankSystem.js"
import { ChatSystem } from "../features/social/chat/ChatSystem.js"
import { BanManager } from "../features/admin/BanManager.js"
import { Database } from "../core/datastore/DatabaseManager.js"
import { JournaledDb } from "../core/datastore/JournaledDatabase.js"
import { EconomyStore } from "../features/economy/EconomyStore.js"
import { PlayerStore } from "../core/store/PlayerStore.js"
import { WorldStore } from "../core/store/WorldStore.js"
import { RankStore } from "../features/social/ranks/RankStore.js"
import { StoreKeys } from "../core/store/StoreKeys.js"
import { MessageStore } from "../core/store/MessageStore.js"
import { PermissionManagerInstance } from "../core/permissions/PermissionManager.js"
import { RankFormatter } from "../features/social/ranks/RankFormatter.js"
import { MuteStore } from "../features/social/MuteStore.js"
import { SignalBus } from "../core/signalbus/SignalBus.js"
import { HomeStore } from "../features/teleport/HomeStore.js"
import { WarpStore } from "../features/teleport/WarpStore.js"
import { ChestShopStore } from "../features/shop/ChestShopStore.js"
import { PlaceholderProvider } from "../features/placeholders/PlaceholderProvider.js"
import { ClaimStore } from "../features/protection/ClaimStore.js"
import { FloatingTextStore } from "../features/floatingtext/FloatingTextStore.js"
import { TPAStore } from "../features/tpa/TpaStore.js"
import { TpaHandshake } from "../features/tpa/TpaHandshake.js"
import { TpaService } from "../features/tpa/TpaService.js"
import { TeleportService } from "../features/teleport/TeleportService.js"
import { initPlayerCache } from "../utils/PlayerUtils.js"
import { ShopRegistry } from "../features/shop/ShopRegistry.js"
import { MasterDispatcher } from "../core/events/MasterDispatcher.js"
import { SpatialCache } from "../features/protection/SpatialCache.js"
import { SettingsStore } from "../core/store/SettingsStore.js"
import { CommandHandler } from "../core/commands/CommandHandler.js"
import { CleanupServiceInstance } from "../core/services/CleanupService.js"
import { LogStore } from "../features/general/LogStore.js"
import { initShopConfirmation } from "../features/shop/commands/ShopConfirmation.js"
import { init as initGodMode } from "../features/admin/commands/GodCommand.js"
import { UIUtils } from "../ui-kit/UIUtils.js"
import { CacheManager } from "../core/cache/CacheManager.js"


let isInitialized = false

/**
 * Registers all core services with Kernel and runs their init() methods.
 * Called during Stage 2 (inside the first system.run tick) from main.js.
 */
export function init() {
    if (isInitialized) return
    
    isInitialized = true

    // Data layer
    Kernel.register("database",    Database)
    Kernel.register("playerStore", PlayerStore)
    Kernel.register("worldStore",  WorldStore)
    Kernel.register("rankStore",   RankStore)
    Kernel.register("keys",        StoreKeys)
    Kernel.register("settings",    SettingsStore)

    // Economy
    Kernel.register("economy",     EconomyStore)
    Kernel.register("shopStore",   ShopRegistry)
    Kernel.register("chestShopStore", ChestShopStore)

    // Social & Permissions
    Kernel.register("ranks",       RankSystem)
    Kernel.register("chat",        ChatSystem)
    Kernel.register("banManager",  BanManager)
    Kernel.register("permissions", PermissionManagerInstance)
    Kernel.register("formatter",   RankFormatter)
    Kernel.register("muteStore",   MuteStore)
    Kernel.register("messageStore", MessageStore)

    // Teleportation
    Kernel.register("homeStore",   HomeStore)
    Kernel.register("warpStore",   WarpStore)
    Kernel.register("tpaStore",    TPAStore)
    Kernel.register("tpaHandshake", TpaHandshake)
    Kernel.register("tpaService",  TpaService)
    Kernel.register("teleportService", TeleportService)

    // Utility
    Kernel.register("signalBus",   SignalBus)
    Kernel.register("placeholders", PlaceholderProvider)
    Kernel.register("claimStore",  ClaimStore)
    Kernel.register("floatingTextStore", FloatingTextStore)
    Kernel.register("cleanupService", CleanupServiceInstance)
    Kernel.register("logStore", LogStore)

    // Start event-driven subsystems
    CacheManager.init()
    Database.initialize()
    JournaledDb.init()
    PlayerStore.init()
    HomeStore.init()
    MasterDispatcher.init()
    SpatialCache.init()
    initPlayerCache()          // player name cache + GC interval
    initShopConfirmation()     // Y/N chat confirmation for shop transactions
    initGodMode()              // entityHurt cancellation for god mode players
    UIUtils.init()              // playerLeave cleanup for UI mutex locks
    TpaService.init()
    TeleportService.init()
    RankSystem.init()
    ChatSystem.init()
    BanManager.init()
    CommandHandler.init()
    CleanupServiceInstance.init()

    console.log("[AethelLib] Core services ready. Total: " + Kernel.size);
}



