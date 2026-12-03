import { TPACommand } from "./TPACommand.js";
import { TPAHereCommand } from "./TPAHereCommand.js";
import { TPAcceptCommand } from "./TPAcceptCommand.js";
import { TPACancelCommand } from "./TPACancelCommand.js";
import { TPAdenyCommand } from "./TPAdenyCommand.js";
import { TPASettingCommand } from "./TPASettingCommand.js";
import { BlockCommand } from "./BlockCommand.js";
import { UnblockCommand } from "./UnblockCommand.js";
import { TPAStore } from "./TpaStore.js";
import { TpaHandshake } from "./TpaHandshake.js";
import { TpaService } from "./TpaService.js";

export { TPAStore, TpaHandshake, TpaService };

export function registerCommands(Registry) {
    Registry.register("tpa", TPACommand);
    Registry.register("tpahere", TPAHereCommand);
    Registry.register("tpaccept", TPAcceptCommand);
    Registry.register("tpacancel", TPACancelCommand);
    Registry.register("tpadeny", TPAdenyCommand);
    Registry.register("tpasetting", TPASettingCommand);
    Registry.register("block", BlockCommand);
    Registry.register("unblock", UnblockCommand);
}

export function init() {
    TpaService.init();
}
