import { Kernel } from "../../../../core/Kernel.js";
import { RankSystem } from "../RankSystem.js";
import { Lang } from "../../../../ui-kit/Lang.js";
import { FormBuilder } from "../../../../ui-kit/FormBuilder.js";
import { ColorUtils } from "../../../../utils/ColorUtils.js";

export class RankCreateForm {
    static async showCreateRank(player, backCallback) {
        const ranks = RankSystem.getAllRanks();
        const otherRankKeys = Object.keys(ranks);
        const options = ["None (Default)", ...otherRankKeys];

        let tag = "";
        let name = "";
        let colorName = "§7";
        let colorText = "§f";
        let order = 0;
        let hideRanks = false;
        let parentIndex = 0;

        const state = { hideRanks: false };
        new FormBuilder("§6§lCREATE RANK")
            .addTextAction("Rank Tag (Unique ID, alphanumeric only):", "e.g. vip", "", (v) => tag = v?.trim())
            .addTextAction("Display Name:", "e.g. VIP", "", (v) => name = v?.trim())
            .addTextAction("Display/Name Color:", "e.g. §b, &6, or S1", "§7", (v) => colorName = v?.trim())
            .addTextAction("Chat Message Color:", "e.g. §f, &a, or Sa", "§f", (v) => colorText = v?.trim())
            .addTextAction("Order:", "e.g. 10", "0", (v) => order = parseInt(v) || 0)
            .addToggle("Hide Rank", "hideRanks", false)
            .addDropdownAction("Inherit Permissions From Parent Rank:", options, 0, (v) => parentIndex = v)
            .showAndApply(player, state, backCallback, async () => {
                hideRanks = Boolean(state.hideRanks);
                if (!tag) {
                    player.sendMessage("§cInvalid Rank Tag.");
                    return false;
                }
                if (!/^[a-zA-Z0-9_]+$/.test(tag)) {
                    player.sendMessage("§cInvalid Rank Tag: Only alphanumeric characters and underscores are allowed.");
                    return false;
                }
                if (RankSystem.getRank(tag)) {
                    player.sendMessage("§cFailed to create rank: Tag already exists.");
                    return false;
                }

                const parentRank = parentIndex === 0 ? null : otherRankKeys[parentIndex - 1];

                const newRank = {
                    name: (name ? name.replace(/^\[+|\]+$/g, "") : tag).trim(),
                    colorName: ColorUtils.normalizeColorCode(colorName, "§7"),
                    colorText: ColorUtils.normalizeColorCode(colorText, "§f"),
                    order: order,
                    hideRanks: hideRanks,
                    permissions: {},
                    inherits: parentRank
                };

                if (RankSystem.createRank(tag, newRank)) {
                    player.sendMessage(`§aSuccessfully created rank: ${tag}`);
                    const { RankActionMenu } = await import("./RankActionMenu.js");
                    Kernel.system.runTimeout(() => RankActionMenu.showRankActions(player, tag, backCallback), 5);
                    return false;
                } else {
                    player.sendMessage("§cFailed to create rank.");
                }
            });
    }
}
