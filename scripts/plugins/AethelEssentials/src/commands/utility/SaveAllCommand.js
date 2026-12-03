import { Database } from "../../../../../core/datastore/DatabaseManager.js";
import { JournaledDb } from "../../../../../core/datastore/JournaledDatabase.js";
export const SaveAllCommand = {
    name: "save-all",
    description: "Force save all database and world data",
    usage: "/ae:save-all",
    permission: "essentials.saveall",
    category: "UTILITY",
    native: true,
    params: [],
    execute(data, player, args) {
        player.sendMessage("§e§l» §7Initiating global save sequence...");
        
        try {
            // Flush all database caches immediately
            if (typeof JournaledDb?.flush === "function") {
                JournaledDb.flush();
            }
            Database.flushAll();
            
            this.context.system.run(() => {
                try {
                    player.runCommand("save-all");
                } catch (e) {
                    console.warn(`[SaveAllCommand] Native save-all command unsupported in script context: ${e}`);
                }
            });
            
            player.sendMessage("§a§l» §7Global save complete.");
        } catch (error) {
            player.sendMessage(`§c§l» §7Save encountered an error: ${error.message}`);
        }
    }
};
