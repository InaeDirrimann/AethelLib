import { BroadcastCommand } from "./BroadcastCommand.js";
import { BroadcastResetCommand } from "./BroadcastResetCommand.js";
import { BroadcastService } from "./BroadcastService.js";
import { BroadcastStore } from "./BroadcastStore.js";

export { BroadcastCommand, BroadcastResetCommand, BroadcastService, BroadcastStore };

export function registerCommands(Registry) {
    Registry.register("broadcast", BroadcastCommand);
    Registry.register("bc66", BroadcastResetCommand);
}

export function init() {
    BroadcastService.init();
}
