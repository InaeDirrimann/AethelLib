import { PlayerUtils } from "../../../../../utils/PlayerUtils.js";
import { SeenStore } from "../../systems/stores/SeenStore.js";

export const SeenCommand = {
    name: "seen",
    description: "Check when a player was last online",
    usage: "/ae:seen <player>",
    permission: "essentials.seen",
    category: "PLAYER",
    native: false,
    params: [
        { name: "player", type: "player", optional: false }
    ],
    execute(data, player, args) {
        if (!args || !args[0]) {
            player.sendMessage(`§c§l» §7Usage: ${this.usage}`);
            return;
        }
        const { player: target } = PlayerUtils.resolveFromArgs(args);
        const targetName = target ? target.name : String(args[0]);

        if (target) {
            player.sendMessage(`§a§l» §f${target.name} §7is currently §aONLINE§7.`);
            return;
        }

        const resolvedId = PlayerUtils.getIdByName(targetName);
        if (!resolvedId) {
            player.sendMessage(`§c§l» §7Player '${targetName}' has no recorded login data.`);
            return;
        }

        const seenData = SeenStore.getPlayerData(resolvedId);
        if (!seenData || seenData.lastSeen === 0) {
            player.sendMessage(`§c§l» §7Player '${targetName}' has no recorded login data.`);
            return;
        }

        const lastSeenDate = new Date(seenData.lastSeen).toLocaleString();
        player.sendMessage(`§a§l» §f${seenData.name || targetName} §7was last seen on §e${lastSeenDate}§7.`);
    }
};
