import { Kernel } from "../../../core/Kernel.js"

// ----------------------------------------------------------------------------
// | object: UnbanCommand                                                     |
// | command definition for removing a player from the global blacklist.        |
// | searches the persistent database for matching names and purges them.      |
// ----------------------------------------------------------------------------
export const UnbanCommand = {
    // internal name.
    name: "unban",
    // human-readable description.
    description: "Remove a player from the ban list",
    // syntax guide.
    usage: "/ae:unban <player_identifier>",
    // required permission node.
    permission: "essentials.admin.ban",
    // command category.
    category: "Admin",
    
    // native parameter definitions.
    parameters: [
        { name: "playerName", type: "string", optional: true }
    ],

    // ----------------------------------------------------------------------------
    // | method: execute                                                          |
    // | processes the unban request.                                             |
    // ----------------------------------------------------------------------------
    execute(_data, player, args) {
        // syntax check.
        if (args.length < 1) {
            player.sendMessage("\u00A7c\u00A7l» \u00A77Usage: /ae:unban <playerName>");
            player.sendMessage("\u00A7e\u00A7l» \u00A7fTip: \u00A77Use the exact name the player was banned under.");
            return
        }

        // input normalization.
        const playerName = args[0]
        
        try {
            const BanManager = Kernel.get("banManager")
            const WorldStore = Kernel.get("worldStore")
            let removed = false

            if (BanManager && typeof BanManager.removeBanByName === "function") {
                removed = BanManager.removeBanByName(playerName)
            } else if (WorldStore) {
                const bans = WorldStore.get("ae:bans") || []
                const banIndex = bans.findIndex(ban => ban.playerName && ban.playerName.toLowerCase() === playerName.toLowerCase())
                if (banIndex !== -1) {
                    bans.splice(banIndex, 1)
                    WorldStore.set("ae:bans", bans)
                    removed = true
                }
            }

            if (!removed) {
                player.sendMessage(`\u00A7c\u00A7l» \u00A77No ban record found for '${playerName}'.`);
                return
            }

            // confirm to the admin.
            player.sendMessage(`\u00A7a\u00A7l» \u00A7fPlayer '${playerName}' has been unbanned.`);

            // step 2: notification broadcast.
            // build an announcement message.
            const unbanMessage = `\u00A76\u00A7l[\u00A7eUNBAN\u00A76\u00A7l] \u00A7r${playerName} \u00A77was unbanned by \u00A7e${player.name}`;

            // alert other staff members about the unban.
            const PermissionManager = Kernel.get("permissions")
            Kernel.world.getAllPlayers().forEach(p => {
                if (PermissionManager?.hasPermission(p, "essentials.admin.notify") || p.id === player.id) {
                    p.sendMessage(unbanMessage)
                }
            })
            
        } catch (error) {
            // log any crashes during the data manipulation.
            console.error(`[UnbanCommand] DE-REGISTRATION_CRASH for ${playerName}: ${error}`)
            player.sendMessage("\u00A7c\u00A7l» \u00A77Failed to unban player.");
        }
    }
}
