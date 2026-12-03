import { CalculateCommand } from "./CalculateCommand.js";
import { CelebrateCommand } from "./CelebrateCommand.js";
import { HelpCommand } from "./HelpCommand.js";
import { TPSCommand, initTpsSampler } from "./TPSCommand.js";
import { PlayerListCommand } from "./PlayerListCommand.js";
import { MessageCommand, ReplyCommand } from "./MessageCommand.js";
import { InfoCommand } from "./InfoCommand.js";
import { ReportCommand } from "./ReportCommand.js";
import { CreditCommand } from "./CreditCommand.js";
import { MenuCommand } from "./MenuCommand.js";
import { WhoisCommand } from "./WhoisCommand.js";
import { LogStore } from "./LogStore.js";
import { ReportStore } from "./ReportStore.js";
import { init as initCompassHandler } from "./CompassHandler.js";

export { LogStore, ReportStore, initTpsSampler, initCompassHandler };

export function registerCommands(Registry) {
    Registry.register("help", HelpCommand);
    Registry.register("tps", TPSCommand);
    Registry.register("playerlist", PlayerListCommand);
    Registry.register("msg", MessageCommand);
    Registry.register("tell", MessageCommand);
    Registry.register("w", MessageCommand);
    Registry.register("reply", ReplyCommand);
    Registry.register("r", ReplyCommand);
    Registry.register("calculate", CalculateCommand);
    Registry.register("calc", CalculateCommand);
    Registry.register("info", InfoCommand);
    Registry.register("report", ReportCommand);
    Registry.register("credit", CreditCommand);
    Registry.register("menu", MenuCommand);
    Registry.register("gui", MenuCommand);
    Registry.register("celebrate", CelebrateCommand);
    Registry.register("inspect", WhoisCommand);
    Registry.register("whois", WhoisCommand);
}
