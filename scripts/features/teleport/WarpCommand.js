import { WarpStore } from "./WarpStore.js"
import { Kernel } from "../../core/Kernel.js"
import { showWarpUI } from "./WarpUI.js"
import { showMainGUI } from "../../ui-kit/MainGUI.js"

const warpCooldowns = new Map()

// ----------------------------------------------------------------------------
// | object: WarpCommand                                                      |
// | command definition for traveling to public server anchors.                |
// | interfaces with the WarpStore to resolve global coordinate data.          |
// ----------------------------------------------------------------------------
export const WarpCommand = {
    // internal name.
    name: "warp",
    // human-readable description.
    description: "Teleport to a global warp point",
    // syntax guide.
    usage: "/ae:warp <waypoint_identifier>",
    // required permission node.
    permission: "essentials.warp",
    // command category.
    category: "TELEPORTATION",
    // native parameter definitions.
    parameters: [
        { name: "warpName", type: "string", optional: true }
    ],

    // ----------------------------------------------------------------------------
    // | method: execute                                                          |
    // | the spatial migration vector. resolves the warp metadata and triggers     |
    // | the teleport service.                                                    |
    // ----------------------------------------------------------------------------
    async execute(_data, player, args) {
        // syntax check.
        let name = args[0]
        if (name !== undefined && name !== null) {
            name = String(name)
        }
        if (!name) {
            Kernel.system.run(() => showWarpUI(player, showMainGUI))
            return
        }

        // step 1: resolve the warp record from global storage.
        const warp = await WarpStore.getWarp(name)
        // resolve the teleport service from the kernel.
        const teleportService = Kernel.get("teleportService")
        if (!teleportService) {
            player.sendMessage("\u00A7c\u00A7l» \u00A77Teleport service is unavailable.");
            return
        }

        // check if the record exists.
        if (!warp) {
            player.sendMessage(`\u00A7c\u00A7l» \u00A77Warp point '${name}' not found.`);
            return
        }

        const PermissionManager = Kernel.get("permissions")
        const cdSeconds = PermissionManager ? (PermissionManager.getPermission(player, "warp.cooldown") ?? 0) : 0
        const cdTicks = cdSeconds * 20
        const lastTick = warpCooldowns.get(player.id) ?? 0
        if (cdTicks > 0 && (Kernel.system.currentTick - lastTick) < cdTicks) {
            const waitLeft = Math.ceil((cdTicks - (Kernel.system.currentTick - lastTick)) / 20)
            player.sendMessage(`\u00A7c\u00A7l» \u00A77Warp on cooldown. Wait \u00A7e${waitLeft}s\u00A77.`);
            return
        }

        const waitTime = PermissionManager ? (PermissionManager.getPermission(player, "teleport.wait") ?? 0) : 0
        warpCooldowns.set(player.id, Kernel.system.currentTick)

        const ok = await teleportService.teleportWithWait(
            player,
            { x: warp.x + 0.5, y: warp.y, z: warp.z + 0.5 },
            warp.dimension,
            waitTime
        )
        if (ok) {
            player.sendMessage(`\u00A7a\u00A7l» \u00A7fTeleported to warp \u00A7e${name}\u00A7f.`);
        }
    }
}
