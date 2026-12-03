import { Kernel } from "../../../core/Kernel.js";
import { EconomyStore } from "../../economy/EconomyStore.js"
import { ShopRegistry } from "../ShopRegistry.js"
import { ShopService } from "../ShopService.js"
import { Lang } from "../../../ui-kit/Lang.js"
import { UIUtils } from "../../../ui-kit/UIUtils.js"
import { showShopUI } from "./ShopUI.js"

/*
 * SHOP_TRANSACTION_ENGINE
 */

export async function showBuyConfirmation(player, item) {
    const balance = await EconomyStore.getBalance(player)
    
    const form = new Kernel.ModalFormData()
        .title("\u00A76Buy: " + item.name.toUpperCase())
        .slider(`\u00A77Select Quantity\n\u00A78Unit Price: \u00A7a$${item.buy}\n\u00A78Balance: \u00A7a$${balance.toLocaleString()}`, 1, 64, { valueStep: 1, defaultValue: 1 })
        .toggle("Confirm Purchase", { defaultValue: false })

    
    const res = await UIUtils.showForm(player, form)
    if (res.canceled) return

    const [amount, confirm] = res.formValues
    if (!confirm) return

    const success = await ShopService.buy(player, item, amount)
    if (success) {
        Kernel.system.run(() => showShopUI(player))
    }
}

export async function showSellConfirmation(player, item) {
    const form = new Kernel.ModalFormData()
        .title("\u00A76Sell: " + item.name.toUpperCase())
        .slider(`\u00A77Select Quantity\n\u00A78Unit Value: \u00A7c$${item.sell}`, 1, 64, { valueStep: 1, defaultValue: 1 })
        .toggle("Confirm Sale", { defaultValue: false })

    
    const res = await UIUtils.showForm(player, form)
    if (res.canceled) return

    const [amount, confirm] = res.formValues
    if (!confirm) return

    const success = await ShopService.sell(player, item, amount)
    if (success) {
        Kernel.system.run(() => showShopUI(player))
    }
}

export async function handleQuickSell(player) {
    const equippable = player.getComponent(Kernel.EntityComponentTypes.Equippable)
    const slot = Kernel.EquipmentSlot?.Mainhand || "Mainhand"
    const mainhand = equippable?.getEquipment ? equippable.getEquipment(slot) : null

    if (!mainhand) {
        player.sendMessage("\u00A7c\u00A7l» \u00A77Your main hand is empty.")
        return
    }


    const catalog = await ShopRegistry.getAllAssets()
    const shopItem = catalog.find(i => i.id === mainhand.typeId && Number(i.sell) > 0)
    if (!shopItem) {
        player.sendMessage("\u00A7c\u00A7l» \u00A77This item cannot be sold here.")
        return
    }


    Kernel.system.run(() => showSellConfirmation(player, shopItem))
}

