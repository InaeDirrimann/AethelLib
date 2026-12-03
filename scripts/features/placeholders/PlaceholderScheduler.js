import { Kernel } from "../../core/Kernel.js"

/**
 * Proximity-based Active Projection Engine for Floating Texts.
 * Spawns entities only when players are in range; culls them when they leave.
 * Resolves placeholder context based on the closest player.
 */

const RANGE = 32
const RANGE_SQ = RANGE * RANGE 
import { activeProjections } from "../floatingtext/FloatingTextService.js"
let lastUpdateTime = Date.now()

export function init() {
    Kernel.system.runInterval(() => {
        updateFloatingTexts()
    }, 20)
}

function updateFloatingTexts() {
    // 1. Passive TPS Tracking (Zero-overhead delta measurement)
    const now = Date.now()
    const delta = now - lastUpdateTime
    lastUpdateTime = now
    
    const calculatedTPS = Math.min(20, 20 * (1000 / Math.max(delta, 1)))
    const PlaceholderProvider = Kernel.get("placeholders")
    if (PlaceholderProvider) {
        PlaceholderProvider.setTPS(calculatedTPS)
    }

    const players = Kernel.world.getAllPlayers()
    const FloatingTextStore = Kernel.get("floatingTextStore")
    if (!FloatingTextStore) return

    const entries = FloatingTextStore.getAll()

    // 2. Active Proximity Scanning
    for (const entry of entries) {
        const targetDimId = entry.dimension || "minecraft:overworld"
        let dim
        try {
            dim = Kernel.world.getDimension(targetDimId)
        } catch (err) {
            console.warn(`[PlaceholderScheduler] Invalid dimension '${targetDimId}' for floating text ${entry.id}: ${err}`)
            continue
        }

        let closestPlayer = null
        let minDistanceSq = RANGE_SQ

        // Find the absolute closest player within distance threshold in the same dimension
        for (let i = 0; i < players.length; i++) {
            const player = players[i]
            if (player.dimension?.id && dim?.id && player.dimension.id !== dim.id) continue
            const loc = player.location
            const dx = loc.x - entry.x
            const dy = loc.y - entry.y
            const dz = loc.z - entry.z
            const distSq = dx * dx + dy * dy + dz * dz

            if (distSq <= minDistanceSq) {
                minDistanceSq = distSq
                closestPlayer = player
            }
        }

        let entity = activeProjections.get(entry.id)

        if (closestPlayer) {
            try {
                // Spawn if missing or invalid
                if (!entity || !entity.isValid) {
                    try {
                        entity = dim.spawnEntity(/** @type {any} */ ("ael:floating_text"), { x: entry.x, y: entry.y, z: entry.z })
                    } catch {
                        entity = dim.spawnEntity("minecraft:armor_stand", { x: entry.x, y: entry.y, z: entry.z })
                        try {
                            entity.addEffect("invisibility", 20000000, { showParticles: false })
                            entity.addTag("ae:floating_text")
                        } catch (effectErr) {
                            console.warn(`[PlaceholderScheduler] Failed to configure fallback armor_stand for ${entry.id}: ${effectErr}`)
                        }
                    }
                    activeProjections.set(entry.id, entity)
                }

                // Resolve and manifest dynamic placeholders with closest player's context
                const resolved = PlaceholderProvider ? PlaceholderProvider.resolve(entry.text, closestPlayer) : entry.text
                if (entity.nameTag !== resolved) {
                    entity.nameTag = resolved
                }

                // Ambient particle effect
                dim.spawnParticle("minecraft:basic_portal_particle", { x: entry.x, y: entry.y + 0.5, z: entry.z })
            } catch (error) {
                console.error(`Failed to project floating text ${entry.id}: ${error}`)
                activeProjections.delete(entry.id)
            }
        } else {
            // Cull if all players walked away
            if (entity) {
                try {
                    if (entity.isValid) {
                        entity.remove()
                    }
                } catch (e) {
                    console.warn(`[PlaceholderScheduler] Failed to cull floating text ${entry.id}: ${e}`)
                }
                activeProjections.delete(entry.id)
            }
        }
    }

    // 3. GC: Fast O(1) set-matching cleanup for deleted texts
    const entryIds = new Set(entries.map(e => e.id))
    for (const [entryId, entity] of activeProjections.entries()) {
        if (!entryIds.has(entryId)) {
            try {
                if (entity && entity.isValid) {
                    entity.remove()
                }
            } catch (e) {
                console.warn(`[PlaceholderScheduler] Failed to remove deleted floating text ${entryId}: ${e}`)
            }
            activeProjections.delete(entryId)
        }
    }
}
