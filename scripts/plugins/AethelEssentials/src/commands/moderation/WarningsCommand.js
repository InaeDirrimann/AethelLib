import { PlayerUtils } from "../../../../../utils/PlayerUtils.js";
import { WarningStore } from "../../systems/stores/WarningStore.js";

export const WarningsCommand = {
    name: "warnings",
    description: "List a player's warnings",
    usage: "/ae:warnings <player>",
    permission: "essentials.warnings",
    category: "MODERATION",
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
        const targetId = target ? target.id : PlayerUtils.getIdByName(targetName);

        if (!targetId) {
            player.sendMessage(`§c§l» §7Player '${targetName}' not found.`);
            return;
        }
        
        const warnings = WarningStore.getWarnings(targetId);
        
        if (warnings.length === 0) {
            player.sendMessage(`§a§l» §f${targetName} §7has no active warnings.`);
            return;
        }

        player.sendMessage(`§c§l=== ${targetName}'s Warnings (${warnings.length}) ===`);
        warnings.forEach((w, i) => {
            const date = new Date(w.timestamp).toLocaleDateString();
            player.sendMessage(`§e${i + 1}. §8[§7${date}§8] §f${w.reason} §8- §c${w.moderator}`);
        });
    }
};
