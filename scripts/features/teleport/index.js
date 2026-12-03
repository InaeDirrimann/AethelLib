import { SetHomeCommand } from "./SetHomeCommand.js";
import { GoHomeCommand } from "./GoHomeCommand.js";
import { DelHomeCommand } from "./DelHomeCommand.js";
import { ListHomeCommand } from "./ListHomeCommand.js";
import { SetWarpCommand } from "./SetWarpCommand.js";
import { WarpCommand } from "./WarpCommand.js";
import { DelWarpCommand } from "./DelWarpCommand.js";
import { ListWarpCommand } from "./ListWarpCommand.js";
import { HubCommand } from "./HubCommand.js";
import { SetHubCommand } from "./SetHubCommand.js";
import { SpawnCommand } from "./SpawnCommand.js";
import { RTPCommand } from "./RTPCommand.js";
import { BackCommand } from "./BackCommand.js";
import { HomeStore } from "./HomeStore.js";
import { WarpStore } from "./WarpStore.js";
import { TeleportService } from "./TeleportService.js";

export { HomeStore, WarpStore, TeleportService };

export function registerCommands(Registry) {
    Registry.register("sethome", SetHomeCommand);
    Registry.register("home", GoHomeCommand);
    Registry.register("delhome", DelHomeCommand);
    Registry.register("listhome", ListHomeCommand);
    Registry.register("setwarp", SetWarpCommand);
    Registry.register("warp", WarpCommand);
    Registry.register("delwarp", DelWarpCommand);
    Registry.register("listwarp", ListWarpCommand);
    Registry.register("hub", HubCommand);
    Registry.register("sethub", SetHubCommand);
    Registry.register("spawn", SpawnCommand);
    Registry.register("rtp", RTPCommand);
    Registry.register("back", BackCommand);
}

export function init() {
    HomeStore.init();
    TeleportService.init();
}
