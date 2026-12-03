import { ShopCommand } from "./commands/ShopCommand.js";
import { ShopListCommand, ShopSearchCommand, ShopBuyCommand, ShopInfoCommand, ShopCartCommand, ShopCheckoutCommand } from "./commands/ShopCommands.js";
import { registerShopEnums } from "./commands/ShopAutocomplete.js";
import { initShopConfirmation } from "./commands/ShopConfirmation.js";
import { startMarketRecoveryJob } from "./commands/ShopPrices.js";
import { ChestShopStore } from "./ChestShopStore.js";
import { ShopRegistry } from "./ShopRegistry.js";
import { ShopService } from "./ShopService.js";
import { init as initChestShopHandler } from "./ChestShopHandler.js";
import { showShopUI } from "./ui/ShopUI.js";

export {
    ChestShopStore,
    ShopRegistry,
    ShopService,
    showShopUI,
    registerShopEnums,
    initShopConfirmation,
    startMarketRecoveryJob,
    initChestShopHandler
};

export function registerCommands(Registry) {
    Registry.register("shop", ShopCommand);
    Registry.register("shoplist", ShopListCommand);
    Registry.register("shopsearch", ShopSearchCommand);
    Registry.register("shopbuy", ShopBuyCommand);
    Registry.register("shopinfo", ShopInfoCommand);
    Registry.register("shopcart", ShopCartCommand);
    Registry.register("shopcheckout", ShopCheckoutCommand);
}
