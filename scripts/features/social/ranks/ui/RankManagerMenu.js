import { Kernel } from "../../../../core/Kernel.js";
import { UIUtils } from "../../../../ui-kit/UIUtils.js";
import { RankSystem, refreshPlayerNametag } from "../RankSystem.js";

export class RankManagerMenu {
    static async showRankList(player, backCallback = null) {
        const ranks = RankSystem.getAllRanks();
        const form = new Kernel.ActionFormData()
            .title("§6§lRANK MANAGER")
            .body("§7Select a rank to edit, create a new rank, or assign ranks to players.");

        const rankKeys = Object.keys(ranks).filter(tag => ranks[tag] !== undefined);
        for (const tag of rankKeys) {
            const data = ranks[tag];
            form.button(`${data.colorName || "§7"}${data.name || tag} §8(${tag})\n§7Order: ${data.order || 0}`, "textures/ui/op");
        }
        form.button("§a§l+ CREATE NEW RANK", "textures/ui/plus");
        form.button("§b§lASSIGN / REMOVE PLAYER RANK", "textures/items/diamond_helmet");
        form.button("§cBACK", "textures/ui/refresh");

        const res = await UIUtils.showForm(player, form);
        if (res.canceled) return;

        if (res.selection === rankKeys.length) {
            const { RankCreateForm } = await import("./RankCreateForm.js");
            Kernel.system.runTimeout(() => {
                RankCreateForm.showCreateRank(player, () => this.showRankList(player, backCallback));
            }, 5);
        } else if (res.selection === rankKeys.length + 1) {
            Kernel.system.runTimeout(() => {
                this.showAssignPlayerPicker(player, backCallback);
            }, 5);
        } else if (res.selection === rankKeys.length + 2) {
            if (backCallback) {
                Kernel.system.runTimeout(backCallback, 5);
            } else {
                const { showMainMenu } = await import("../../../../ui-kit/MainGUI.js");
                Kernel.system.runTimeout(() => showMainMenu(player), 5);
            }
        } else {
            const tag = rankKeys[res.selection];
            const { RankActionMenu } = await import("./RankActionMenu.js");
            Kernel.system.runTimeout(() => {
                RankActionMenu.showRankActions(player, tag, backCallback);
            }, 5);
        }
    }

    static async showAssignPlayerPicker(player, backCallback = null) {
        const players = Kernel.world.getAllPlayers().filter(p => p.isValid);
        const form = new Kernel.ActionFormData()
            .title("§b§lASSIGN PLAYER RANK")
            .body(players.length > 0 ? "§7Select an online player:" : "§cNo players online.");

        for (const p of players) {
            form.button(`§f${p.name}\n§a[ONLINE]`, "textures/items/totem");
        }
        form.button("§cBACK", "textures/ui/refresh");

        const res = await UIUtils.showForm(player, form);
        if (res.canceled || res.selection === players.length) {
            return this.showRankList(player, backCallback);
        }

        const target = players[res.selection];
        if (!target || !target.isValid) {
            player.sendMessage("§cTarget player is no longer online.");
            return this.showAssignPlayerPicker(player, backCallback);
        }

        return this.showAssignRankToPlayer(player, target, backCallback);
    }

    static async showAssignRankToPlayer(player, target, backCallback = null) {
        if (!target || !target.isValid) {
            player.sendMessage("§cTarget player went offline.");
            return this.showAssignPlayerPicker(player, backCallback);
        }

        const ranks = RankSystem.getAllRanks() || {};
        const rankKeys = Object.keys(ranks).filter(tag => ranks[tag] !== undefined);
        const playerTags = target.getTags();
        const activeRanks = rankKeys.filter(tag => playerTags.includes(tag));

        const form = new Kernel.ActionFormData()
            .title(`§b§lRANKS: ${target.name}`)
            .body(`§7Active Ranks: §e${activeRanks.join(", ") || "none"}\n§7Click a rank to toggle (Add/Remove):`);

        for (const tag of rankKeys) {
            const data = ranks[tag];
            const hasRank = playerTags.includes(tag);
            const status = hasRank ? "§a[ACTIVE - Click to Remove]" : "§7[Click to Give]";
            form.button(`${data.colorName || "§7"}${data.name || tag} §8(${tag})\n${status}`, "textures/items/name_tag");
        }
        form.button("§cBACK", "textures/ui/refresh");

        const res = await UIUtils.showForm(player, form);
        if (res.canceled || res.selection === rankKeys.length) {
            return this.showAssignPlayerPicker(player, backCallback);
        }

        const rankTag = rankKeys[res.selection];
        const hasRank = target.hasTag(rankTag);
        if (hasRank) {
            target.removeTag(rankTag);
            player.sendMessage(`§a§l» §fRemoved rank §e${rankTag}§f from §b${target.name}§f.`);
        } else {
            target.addTag(rankTag);
            player.sendMessage(`§a§l» §fGave rank §e${rankTag}§f to §b${target.name}§f.`);
        }

        const PM = Kernel.get("permissions");
        if (PM && typeof PM.invalidatePlayerCache === "function") {
            PM.invalidatePlayerCache(target.id);
        }
        refreshPlayerNametag(target);

        return this.showAssignRankToPlayer(player, target, backCallback);
    }
}
