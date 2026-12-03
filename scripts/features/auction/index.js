import { AuctionCommand } from "./AuctionCommand.js";
import { AuctionStore } from "./AuctionStore.js";
import { AuctionService } from "./AuctionService.js";
import { showAuctionUI } from "./AuctionUI.js";

export { AuctionCommand, AuctionStore, AuctionService, showAuctionUI };

export function registerCommands(Registry) {
    Registry.register("auction", AuctionCommand);
}

export function init() {
    AuctionStore.init();
}
