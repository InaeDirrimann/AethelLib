import { ClaimCommand } from "./ClaimCommand.js";
import { ClaimRadiusCommand, UnclaimCommand, ClaimTrustCommand, ClaimUntrustCommand, ClaimUICommand } from "./ClaimCommands.js";
import { ClaimStore } from "./ClaimStore.js";
import { SpatialCache } from "./SpatialCache.js";
import { init as initLandProtection } from "./ClaimService.js";
import { showClaimUI } from "./ClaimUI.js";

export { ClaimStore, SpatialCache, initLandProtection, showClaimUI };

export function registerCommands(Registry) {
    Registry.register("claim", ClaimCommand);
    Registry.register("land", ClaimCommand);
    Registry.register("claimradius", ClaimRadiusCommand);
    Registry.register("unclaim", UnclaimCommand);
    Registry.register("claimtrust", ClaimTrustCommand);
    Registry.register("claimuntrust", ClaimUntrustCommand);
    Registry.register("claimui", ClaimUICommand);
}

export function init() {
    SpatialCache.init();
    initLandProtection();
}
