import { Kernel } from "../../../core/Kernel.js";
import { ShopRegistry } from "../ShopRegistry.js"
import { Lang } from "../../../ui-kit/Lang.js"
import { UIUtils } from "../../../ui-kit/UIUtils.js"
import { showShopUI } from "./ShopUI.js"
import { showSellConfirmation } from "./ShopTransaction.js"

/*
 * SHOP_INVENTORY_LIQUIDATION_UI
 */

export async function showInventorySellUI(player) {
    const inv = player.getComponent(Kernel.EntityComponentTypes.Inventory)?.container // inv?.
    if (!inv) {
        player.sendMessage("\u00A7c\u00A7l» \u00A77Cannot access inventory.");
        return;
    }
    const tradableItems = []
    const shopItems = await ShopRegistry.getAllAssets()

    for (let i = 0; i < inv.size; i++) {
        const item = inv.getItem(i)
        if (!item) continue
        const shopItem = shopItems.find(si => si.id === item.typeId && Number(si.sell) > 0)
        if (shopItem) {
            tradableItems.push({ ...shopItem, amount: item.amount })
        }
    }

    const form = new Kernel.ActionFormData()
        .title(Lang.GOLD + "LIQUIDATION")
        .body(`\u00A77Found ${tradableItems.length} tradable asset types in storage.`)

    tradableItems.forEach(item => {
        form.button(`\u00A7f\u00A7l${item.name.toUpperCase()} \u00A77x${item.amount}\n\u00A7cValue: $${item.sell * item.amount}`, Lang.getTexture(item.id))
    })
    form.button("\u00A7c\u00A7l[BACK]", "textures/ui/refresh")

    const res = await UIUtils.showForm(player, form)
    if (res.canceled || res.selection === tradableItems.length) {
        Kernel.system.run(() => showShopUI(player))
        return
    }

    const selected = tradableItems[res.selection]
    Kernel.system.run(() => showSellConfirmation(player, selected))
}
