import { Kernel } from "../../../core/Kernel.js"
import { CleanupServiceInstance } from "../../../core/services/CleanupService.js"

/** @typedef {import("@minecraft/server").Player} Player */

let initialized = false
const chatCooldowns = new Map()

/**
 * Manages chat events, formatting, and mutes.
 */
export const ChatSystem = {
    /**
     * Initialize chat listeners
     */
    init: () => {
        if (initialized) return
        initialized = true

        CleanupServiceInstance.registerCleanupHandler("chat", (playerId) => {
            chatCooldowns.delete(playerId)
        })

        // @ts-ignore
        Kernel.world.beforeEvents.chatSend.subscribe((ev) => {
            const player = ev.sender
            const message = ev.message
            
            // 🛡️ IGNORE COMMANDS IMMEDIATELY
            const SettingsStore = Kernel.get("settings")
            const customPrefix = SettingsStore?.get("commandPrefix") || "-"
            if (message.startsWith("/") || message.startsWith(customPrefix)) {
                return
            }
            
            const MuteStore = Kernel.get("muteStore")
            const PermissionManager = Kernel.get("permissions")
            const RankFormatter = Kernel.get("formatter")

            // Check if player is muted via the SUPREME_STORE
            if (MuteStore?.isMuted(player)) {
                ev.cancel = true
                Kernel.system.run(() => {
                    const muteData = MuteStore.getMuteData(player)
                    if (muteData && muteData.duration > 0) {
                        const remaining = Math.ceil((muteData.duration - (Date.now() - muteData.startTime)) / 1000 / 60)
                        player.sendMessage(`\u00A7cYou are muted. Remaining: \u00A7e${remaining}m`)
                    } else {
                        player.sendMessage("\u00A7cYou are permanently muted.")
                    }
                })
                return
            }

            // Check chat cooldown (numeric cooldown.chat in seconds; 0 or negative = no cooldown)
            const rawCd = PermissionManager ? PermissionManager.getPermission(player, "cooldown.chat") : 2
            const cooldownSec = typeof rawCd === "number" ? Math.max(0, rawCd) : (rawCd === true ? 0 : 2)
            const cooldownTime = cooldownSec * 1000
            
            if (cooldownTime > 0) {
                const lastChat = chatCooldowns.get(player.id) || 0
                const now = Date.now()

                if (now - lastChat < cooldownTime) {
                    ev.cancel = true
                    const remaining = Math.ceil((cooldownTime - (now - lastChat)) / 1000)
                    player.sendMessage(`\u00A7c\u00A7l» \u00A77Slow down! Wait \u00A7e${remaining}s \u00A77before chatting again.`)
                    return
                }


                chatCooldowns.set(player.id, now)
            }

            // Format chat with ranks
            const formattedMessage = RankFormatter ? RankFormatter.formatChatMessage(player, message) : `${player.name}: ${message}`

            // Cancel original and send formatted
            ev.cancel = true

            // Use system.run to avoid issues with event cancellation
            Kernel.system.run(() => {
                for (const p of Kernel.world.getAllPlayers()) {
                    p.sendMessage(formattedMessage)
                }
            })
        })
    },

    /**
     * Mute a player (Proxy to Store)
     */
    mutePlayer: (player, durationMs = 0) => {
        const MuteStore = Kernel.get("muteStore")
        return MuteStore.mute(player, durationMs)
    },

    /**
     * Unmute a player (Proxy to Store)
     */
    unmutePlayer: (player) => {
        const MuteStore = Kernel.get("muteStore")
        return MuteStore.unmute(player)
    },

    /**
     * Check if player is muted (Proxy to Store)
     */
    isMuted: (player) => {
        const MuteStore = Kernel.get("muteStore")
        return MuteStore.isMuted(player)
    }
}


