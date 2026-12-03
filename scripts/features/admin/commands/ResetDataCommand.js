import { Kernel } from "../../../core/Kernel.js"
import { UIUtils } from "../../../ui-kit/UIUtils.js"
import { SettingsStore } from "../../../core/store/SettingsStore.js"

// ----------------------------------------------------------------------------
// | object: ResetDataCommand                                                 |
// | powerful administrative tool for wiping persistent data tiers.           |
// | supports granular resets (e.g. just homes) or total system purges.       |
// ----------------------------------------------------------------------------
export const ResetDataCommand = {
    // internal name.
    name: "resetdata",
    // human-readable description.
    description: "Reset server data and databases",
    // syntax guide.
    usage: "/ae:resetdata",
    // required permission level (high authority).
    permission: "essentials.admin.resetdata",
    // organization category.
    category: "Admin",

    // ----------------------------------------------------------------------------
    // | method: execute                                                          |
    // | launches the selection UI for the admin.                                 |
    // ----------------------------------------------------------------------------
    async execute(_data, player, _args) {
        // list of available purge categories.
        const categories = [
            "ALL DATA", 
            "MONEY DATA", 
            "HOME DATA", 
            "WARP DATA", 
            "BAN DATA", 
            "SETTING DATA", 
            "SHOP DATA", 
            "SELL DATA", 
            "RANK DATA", 
            "FLOATINGTEXT DATA"
        ]

        // build the selection form.
        const form = new Kernel.ModalFormData()
            .title("\u00A7c\u00A7lRESET DATA")
            .dropdown("Choose data that you want to reset :", categories)

        // show the form and wait for a response.
        const res = await UIUtils.showForm(player, form)
        
        // handle cancellation.
        if (res.canceled) {
            return player.sendMessage("\u00A7c\u00A7l» \u00A77Reset data canceled.")
        }

        // resolve the selected category string.
        const selection = categories[res.formValues[0]]
        // trigger the physical purge sequence.
        await this.performReset(player, selection)
    },

    // ----------------------------------------------------------------------------
    // | method: performReset                                                     |
    // | routing logic to the specific sub-system purge functions.                |
    // ----------------------------------------------------------------------------
    async performReset(player, category) {
        try {
            let successCount = 0
            let errorCount = 0

            // internal helper to run an async reset function and track its outcome.
            const runReset = async (fn) => {
                const success = await fn()
                if (success) successCount++
                else errorCount++
            }

            // switch board for the different data tiers.
            switch (category) {
                case "ALL DATA":
                    await runReset(resetMoney)
                    await runReset(resetHomes)
                    await runReset(resetWarps)
                    await runReset(resetBans)
                    await runReset(resetSellPrices)
                    await runReset(resetShop)
                    await runReset(resetRanks)
                    await runReset(resetFloatingText)
                    break

                case "MONEY DATA":
                    await runReset(resetMoney)
                    break

                case "HOME DATA":
                    await runReset(resetHomes)
                    break

                case "WARP DATA":
                    await runReset(resetWarps)
                    break

                case "BAN DATA":
                    await runReset(resetBans)
                    break

                case "SETTING DATA":
                    // direct interaction with the settings store to revert to defaults.
                    SettingsStore.updateAll(SettingsStore.DEFAULT_SETTINGS)
                    successCount++
                    break

                case "SHOP DATA":
                    await runReset(resetShop)
                    break

                case "SELL DATA":
                    await runReset(resetSellPrices)
                    break

                case "RANK DATA":
                    await runReset(resetRanks)
                    break

                case "FLOATINGTEXT DATA":
                    await runReset(resetFloatingText)
                    break
            }

            // notify the admin of the results.
            if (errorCount === 0) {
                player.sendMessage(`\u00A7a\u00A7l» \u00A7fData for \u00A7e${category}\u00A7f has been reset.`);
            } else {
                player.sendMessage(`\u00A7e\u00A7l» \u00A77Reset complete with some errors.`);
            }

        } catch (error) {
            // catch any catastrophic failures in the reset pipeline.
            player.sendMessage(`\u00A7c\u00A7l» \u00A77Failed to reset data: ${error.message}`);
        }
    }
}

// ----------------------------------------------------------------------------
// | sub-system purge functions                                               |
// | specific logic for wiping each database key.                             |
// ----------------------------------------------------------------------------

async function resetMoney() {
    try {
        const WorldStore = Kernel.get("worldStore")
        const PlayerStore = Kernel.get("playerStore")
        if (!WorldStore || !PlayerStore) return false
        const playerUuids = WorldStore.get("ae:player_index") || []
        for (const uuid of playerUuids) {
            PlayerStore.delete(uuid, "money")
        }
        WorldStore.delete("ae:economy_data")
        return true
    } catch (error) {
        console.error(`[ResetData] resetMoney failed: ${error}`)
        return false
    }
}

async function resetHomes() {
    try {
        const WorldStore = Kernel.get("worldStore")
        const PlayerStore = Kernel.get("playerStore")
        if (!WorldStore || !PlayerStore) return false
        const playerUuids = WorldStore.get("ae:player_index") || []
        for (const uuid of playerUuids) {
            const homeList = PlayerStore.get(uuid, "homeList") || {}
            for (const name of Object.keys(homeList)) {
                PlayerStore.delete(uuid, `home:${name}`)
            }
            PlayerStore.delete(uuid, "homeList")
        }
        WorldStore.delete("ae:homes_data")
        return true
    } catch (error) {
        console.error(`[ResetData] resetHomes failed: ${error}`)
        return false
    }
}

async function resetWarps() {
    try {
        const WorldStore = Kernel.get("worldStore")
        if (!WorldStore) return false
        WorldStore.delete("warp:list")
        WorldStore.delete("ae:warps")
        WorldStore.delete("ae:warp:list")
        return true
    } catch (error) {
        console.error(`[ResetData] resetWarps failed: ${error}`)
        return false
    }
}

async function resetBans() {
    try {
        const BanManager = Kernel.get("banManager")
        if (BanManager && typeof BanManager.clearAllBans === "function") {
            return BanManager.clearAllBans()
        }
        const WorldStore = Kernel.get("worldStore")
        if (!WorldStore) return false
        WorldStore.delete("ae:bans")
        return true
    } catch (error) {
        console.error(`[ResetData] resetBans failed: ${error}`)
        return false
    }
}

async function resetSellPrices() {
    try {
        const WorldStore = Kernel.get("worldStore")
        if (!WorldStore) return false
        WorldStore.delete("ae:sellPrices")
        WorldStore.delete("ae:sell_prices")
        return true
    } catch (error) {
        console.error(`[ResetData] resetSellPrices failed: ${error}`)
        return false
    }
}

async function resetShop() {
    try {
        const WorldStore = Kernel.get("worldStore")
        if (!WorldStore) return false
        WorldStore.delete("ae:shopData")
        WorldStore.delete("ae:shop_data")
        WorldStore.delete("ae:shop_items")
        WorldStore.delete("shop:categories")
        return true
    } catch (error) {
        console.error(`[ResetData] resetShop failed: ${error}`)
        return false
    }
}

async function resetRanks() {
    try {
        const WorldStore = Kernel.get("worldStore")
        if (!WorldStore) return false
        const rankList = WorldStore.get("rank:list") || []
        for (const tag of rankList) {
            WorldStore.delete(`rank:def:${tag}`)
        }
        WorldStore.delete("rank:list")
        WorldStore.delete("ae:rank:list")
        return true
    } catch (error) {
        console.error(`[ResetData] resetRanks failed: ${error}`)
        return false
    }
}

async function resetFloatingText() {
    try {
        const FloatingTextStore = Kernel.get("floatingTextStore")
        if (FloatingTextStore && typeof FloatingTextStore.clear === "function") {
            return FloatingTextStore.clear()
        }
        const WorldStore = Kernel.get("worldStore")
        if (!WorldStore) return false
        WorldStore.delete("ae:floatingtexts")
        return true
    } catch (error) {
        console.error(`[ResetData] resetFloatingText failed: ${error}`)
        return false
    }
}
