import { Kernel } from "../../../core/Kernel.js"
import { PlayerUtils } from "../../../utils/PlayerUtils.js"

// ----------------------------------------------------------------------------
// | object: UnmuteCommand                                                    |
// | restores a player's chat privileges.                                     |
// | native C++ validation. direct execution without resolution boilerplates!  |
// ----------------------------------------------------------------------------
export const UnmuteCommand = {
    name: "unmute",
    description: "Unmute a player's chat",
    usage: "/ae:unmute <player>",
    permission: "essentials.admin.mute",
    category: "admin",
    
    // NATIVE SCHEMA DEFINITION
    params: [
        { name: "player", type: Kernel.CustomCommandParamType.PlayerSelector, optional: false }
    ],

    async execute(_data, player, args) {
        const rawTarget = args[0];

        if (!rawTarget) {
            player.sendMessage("\u00A7c\u00A7l» \u00A77Usage: /ae:unmute <player>")
            return
        }

        const MuteStore = Kernel.get("muteStore");
        if (!MuteStore) {
            player.sendMessage("\u00A7c\u00A7l» \u00A77Mute system is offline.");
            return;
        }

        const target = PlayerUtils.findPlayer(rawTarget);
        const targetId = target ? target.id : PlayerUtils.getIdByName(String(rawTarget));
        const targetName = target ? target.name : String(rawTarget);

        if (!targetId) {
            player.sendMessage(`\u00A7c\u00A7l» \u00A77Player '${targetName}' not found.`);
            return;
        }

        try {
            const success = await MuteStore.unmute(targetId)
            if (success) {
                player.sendMessage(`\u00A7a\u00A7l» \u00A7fSuccessfully unmuted \u00A7e${targetName}\u00A7f.`)
                if (target) {
                    target.sendMessage("\u00A7a\u00A7l» \u00A7fYou have been unmuted by an admin.")
                }
            } else {
                player.sendMessage("\u00A7c\u00A7l» \u00A77Failed to unmute player (not muted?).")
            }
        } catch (error) {
            player.sendMessage(`\u00A7cError unmuting player: ${error.message}`)
        }
    }
}
