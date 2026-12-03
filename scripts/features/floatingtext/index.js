import { FloatingTextCommand } from "./FloatingTextCommand.js";
import { FloatingTextStore } from "./FloatingTextStore.js";
import { init as initFloatingTextService } from "./FloatingTextService.js";

export { FloatingTextCommand, FloatingTextStore, initFloatingTextService };

export function registerCommands(Registry) {
    Registry.register("ft", FloatingTextCommand);
}

export function init() {
    initFloatingTextService();
}
