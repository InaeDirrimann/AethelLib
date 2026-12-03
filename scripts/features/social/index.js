import { RankCommand } from "./ranks/rankCommand.js";
import { MuteStore } from "./MuteStore.js";
import { ChatSystem } from "./chat/ChatSystem.js";
import { RankFormatter } from "./ranks/RankFormatter.js";
import { RankStore } from "./ranks/RankStore.js";
import { RankSystem } from "./ranks/RankSystem.js";

export { RankCommand, MuteStore, ChatSystem, RankFormatter, RankStore, RankSystem };

export function registerCommands(Registry) {
    Registry.register("rank", RankCommand);
}

export function init() {
    RankSystem.init();
    ChatSystem.init();
}
