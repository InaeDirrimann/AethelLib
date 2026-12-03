import { MoneyCommand } from "./MoneyCommand.js";
import { PayCommand } from "./PayCommand.js";
import { TopMoneyCommand } from "./TopMoneyCommand.js";
import { EconomyStore } from "./EconomyStore.js";
import { init as initScoreboardMirror } from "./ScoreboardMirror.js";
import { showEconomyMenu } from "./EconomyUI.js";

export { MoneyCommand, PayCommand, TopMoneyCommand, EconomyStore, showEconomyMenu, initScoreboardMirror };

export function registerCommands(Registry) {
    Registry.register("money", MoneyCommand);
    Registry.register("pay", PayCommand);
    Registry.register("topmoney", TopMoneyCommand);
}

export function init() {
    initScoreboardMirror();
}
