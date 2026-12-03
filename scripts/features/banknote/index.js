import { WithdrawCommand } from "./WithdrawCommand.js";
import { BanknoteHandler } from "./BanknoteHandler.js";
import { BanknoteStore, initBanknoteCleanup } from "./BanknoteStore.js";

export { WithdrawCommand, BanknoteHandler, BanknoteStore, initBanknoteCleanup };

export function registerCommands(Registry) {
    Registry.register("withdraw", WithdrawCommand);
}

export function init() {
    initBanknoteCleanup();
    BanknoteHandler.init();
}
