import { AdminPanelCommand } from "./commands/AdminPanelMain.js";
import { KickCommand } from "./commands/KickCommand.js";
import { BanCommand } from "./commands/BanCommand.js";
import { GamemodeCommand } from "./commands/GamemodeCommand.js";
import { EconomyCommand } from "./commands/EconomyCommand.js";
import { MuteCommand } from "./commands/MuteCommand.js";
import { UnmuteCommand } from "./commands/UnmuteCommand.js";
import { UnbanCommand } from "./commands/UnbanCommand.js";
import { TempbanCommand } from "./commands/TempbanCommand.js";
import { InvSeeCommand } from "./commands/InvSeeCommand.js";
import { ResetDataCommand } from "./commands/ResetDataCommand.js";
import { AdminReportCommand } from "./commands/AdminReportCommand.js";
import { ShopAdminCommands } from "./commands/ShopAdminCommands.js";
import { AuditCommand } from "./commands/AuditCommand.js";
import { LogCommand } from "./commands/LogCommand.js";
import { HealCommand } from "./commands/HealCommand.js";
import { FeedCommand } from "./commands/FeedCommand.js";
import { FlyCommand } from "./commands/FlyCommand.js";
import { GodCommand, init as initGodMode } from "./commands/GodCommand.js";
import { ClearInventoryCommand } from "./commands/ClearInventoryCommand.js";
import { RankAdminCommand } from "./commands/RankAdminCommand.js";
import { SystemOnCommand } from "./commands/SystemOnCommand.js";
import { SystemDisCommand } from "./commands/SystemDisCommand.js";
import { PluginReloadCommand } from "./commands/PluginReloadCommand.js";
import { PermListCommand } from "./commands/PermListCommand.js";
import { DummyCommand } from "./commands/DummyCommand.js";
import { BanManager } from "./BanManager.js";

export { BanManager, initGodMode };

export function registerCommands(Registry) {
    Registry.register("adminpanel", AdminPanelCommand);
    Registry.register("akick", KickCommand);
    Registry.register("ban", BanCommand);
    Registry.register("agm", GamemodeCommand);

    const gmShortcutParams = [{ name: "player", type: "player", optional: true }];
    Registry.register("gmc", { ...GamemodeCommand, name: "gmc", aliases: [], description: "Switch to creative mode", params: gmShortcutParams, execute: (d, p, a) => GamemodeCommand.execute(d, p, [a[0] || p, "creative"]) });
    Registry.register("gms", { ...GamemodeCommand, name: "gms", aliases: [], description: "Switch to survival mode", params: gmShortcutParams, execute: (d, p, a) => GamemodeCommand.execute(d, p, [a[0] || p, "survival"]) });
    Registry.register("gmsp", { ...GamemodeCommand, name: "gmsp", aliases: [], description: "Switch to spectator mode", params: gmShortcutParams, execute: (d, p, a) => GamemodeCommand.execute(d, p, [a[0] || p, "spectator"]) });
    Registry.register("gma", { ...GamemodeCommand, name: "gma", aliases: [], description: "Switch to adventure mode", params: gmShortcutParams, execute: (d, p, a) => GamemodeCommand.execute(d, p, [a[0] || p, "adventure"]) });

    Registry.register("economy", EconomyCommand);
    Registry.register("mute", MuteCommand);
    Registry.register("unmute", UnmuteCommand);
    Registry.register("unban", UnbanCommand);
    Registry.register("tempban", TempbanCommand);
    Registry.register("invsee", InvSeeCommand);
    Registry.register("resetdata", ResetDataCommand);
    Registry.register("reports", AdminReportCommand);
    Registry.register("audit", AuditCommand);
    Registry.register("log", LogCommand);
    Registry.register("aheal", HealCommand);
    Registry.register("afeed", FeedCommand);
    Registry.register("afly", FlyCommand);
    Registry.register("agod", GodCommand);
    Registry.register("aclear", ClearInventoryCommand);
    Registry.register("rankadmin", RankAdminCommand);
    Registry.register("systemon", SystemOnCommand);
    Registry.register("systemdis", SystemDisCommand);
    Registry.register("pluginreload", PluginReloadCommand);
    Registry.register("permlist", PermListCommand);
    Registry.register("dummy", DummyCommand);

    ShopAdminCommands.forEach(cmd => Registry.register(cmd.name, cmd));
}

export function init() {
    BanManager.init();
    initGodMode();
}
