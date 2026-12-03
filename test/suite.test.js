/**
 * AethelLib Real Integration & Regression Test Suite
 * ----------------------------------------------------------------------------
 * Imports and tests REAL production modules from ../scripts/ using the ESM
 * loader hook (./test/loader.js -> ./test/mock-bedrock.js).
 * Zero inline replica functions allowed.
 */

import { describe, it, before, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { world, system, ItemStack } from "@minecraft/server";

import { Kernel } from "../scripts/core/Kernel.js";
import { Database } from "../scripts/core/datastore/DatabaseManager.js";
import { JournaledDb } from "../scripts/core/datastore/JournaledDatabase.js";
import { WorldStore } from "../scripts/core/store/WorldStore.js";
import { PlayerStore } from "../scripts/core/store/PlayerStore.js";
import { StoreKeys } from "../scripts/core/store/StoreKeys.js";
import { SettingsStore } from "../scripts/core/store/SettingsStore.js";
import { EconomyStore } from "../scripts/features/economy/EconomyStore.js";
import { ClaimStore } from "../scripts/features/protection/ClaimStore.js";
import { ChestShopStore } from "../scripts/features/shop/ChestShopStore.js";
import { handleBuy } from "../scripts/features/shop/ChestShopHandler.js";
import { AuctionStore } from "../scripts/features/auction/AuctionStore.js";
import { AuctionService } from "../scripts/features/auction/AuctionService.js";
import { CommandHandler } from "../scripts/core/commands/CommandHandler.js";
import { CommandRegistry } from "../scripts/core/commands/CommandRegistry.js";
import { PermissionManagerInstance } from "../scripts/core/permissions/PermissionManager.js";
import { SpatialCache } from "../scripts/features/protection/SpatialCache.js";
import { createClaim, PERMISSIONS } from "../scripts/features/protection/ClaimService.js";
import { ClaimCommand } from "../scripts/features/protection/ClaimCommand.js";
import { init as initCombatIntegrity, isInCombat, getCombatTime, cleanup as cleanupCombat } from "../scripts/features/combat/CombatIntegrity.js";
import { getKillstreak, init as initKillstreaks } from "../scripts/features/combat/Killstreaks.js";
import { TeleportService } from "../scripts/features/teleport/TeleportService.js";
import { BroadcastStore } from "../scripts/features/broadcasts/BroadcastStore.js";
import { TpaHandshake } from "../scripts/features/tpa/TpaHandshake.js";
import { TPAStore } from "../scripts/features/tpa/TpaStore.js";
import { ShopRegistry } from "../scripts/features/shop/ShopRegistry.js";
import { BanManager } from "../scripts/features/admin/BanManager.js";
import { PlayerUtils } from "../scripts/utils/PlayerUtils.js";

function createMockPlayer(id, name, options = {}) {
    const props = new Map();
    const tags = new Set(options.tags || []);
    const messages = [];
    const slots = new Array(options.inventorySize || 36).fill(null);
    let emptySlotsCount = options.emptySlotsCount ?? 36;

    const container = {
        size: slots.length,
        get emptySlotsCount() {
            return emptySlotsCount;
        },
        set emptySlotsCount(v) {
            emptySlotsCount = v;
        },
        getItem(i) {
            return slots[i] || undefined;
        },
        setItem(i, item) {
            slots[i] = item || null;
        },
        addItem(item) {
            if (options.onAddItem) {
                return options.onAddItem(item, slots);
            }
            for (let i = 0; i < slots.length; i++) {
                if (!slots[i]) {
                    slots[i] = item.clone ? item.clone() : item;
                    return undefined;
                }
            }
            return item;
        },
        clearAll() {
            slots.fill(null);
        }
    };

    const equipment = new Map();
    const equippable = {
        getEquipment(slot) {
            return equipment.get(slot);
        },
        setEquipment(slot, item) {
            if (!item) equipment.delete(slot);
            else equipment.set(slot, item);
        }
    };

    const player = {
        id,
        name,
        nameTag: name,
        typeId: "minecraft:player",
        isValid: true,
        location: options.location || { x: 0, y: 64, z: 0 },
        dimension: world.getDimension(options.dimension || "minecraft:overworld"),
        selectedSlotIndex: 0,
        isSneaking: false,
        _messages: messages,
        _slots: slots,
        _equipment: equipment,
        onScreenDisplay: {
            setActionBar() {},
            setTitle() {}
        },
        sendMessage(msg) {
            messages.push(msg);
        },
        playSound() {},
        runCommand() {
            return { successCount: 1 };
        },
        teleport(loc, opts) {
            this.location = { ...loc };
            if (opts?.dimension) this.dimension = opts.dimension;
        },
        tryTeleport(loc, opts) {
            this.teleport(loc, opts);
            return true;
        },
        getDynamicProperty(k) {
            return props.get(k);
        },
        setDynamicProperty(k, v) {
            if (v === undefined) props.delete(k);
            else props.set(k, v);
        },
        hasTag(t) {
            return tags.has(t);
        },
        addTag(t) {
            tags.add(t);
        },
        removeTag(t) {
            tags.delete(t);
        },
        getTags() {
            return [...tags];
        },
        getComponent(compId) {
            if (compId === "minecraft:inventory") return { container };
            if (compId === "minecraft:equippable") return equippable;
            return null;
        }
    };

    return player;
}

describe("AethelLib Real Module Verification Suite", () => {
    before(() => {
        Database.initialize();
        JournaledDb.init();
        Kernel.register("database", JournaledDb);
        Kernel.register("worldStore", WorldStore);
        Kernel.register("playerStore", PlayerStore);
        Kernel.register("keys", StoreKeys);
        Kernel.register("settings", SettingsStore);
        Kernel.register("economy", EconomyStore);
        Kernel.register("claimStore", ClaimStore);
        Kernel.register("chestShopStore", ChestShopStore);
        Kernel.register("auctionStore", AuctionStore);
        Kernel.register("auctionService", AuctionService);
        Kernel.register("commandRegistry", CommandRegistry);
        Kernel.register("permissions", PermissionManagerInstance);
        Kernel.register("spatialCache", SpatialCache);
        Kernel.register("combatIntegrity", { isInCombat, getCombatTime });
        Kernel.register("teleportService", TeleportService);
        Kernel.register("tpaHandshake", TpaHandshake);
        Kernel.register("tpaStore", TPAStore);
        Kernel.register("shopStore", ShopRegistry);
        Kernel.register("banManager", BanManager);
    });

    beforeEach(() => {
        PlayerUtils.clearMocks();
        world._players.length = 0;
        world._messages.length = 0;
    });

    describe("Phase 1: Data Integrity, Persistence & Economy Exploits", () => {
        it("validates comma-delimited chunk and coordinate keys in DatabaseManager and persists ClaimStore + ChestShopStore to disk", () => {
            assert.equal(Database.set("claim:minecraft:overworld:10,-5", { test: 1 }), true);
            assert.equal(Database.set("chestshop:minecraft:overworld:6,-13", { test: 2 }), true);
            assert.equal(Database.set("invalid key with spaces", { test: 3 }), false);

            const claimer = createMockPlayer("p-claim-1", "ClaimOwner");
            const chunkKey = ClaimStore.locationToChunkKey({ x: 160, y: 64, z: -80 }, "minecraft:overworld");
            assert.equal(chunkKey, "minecraft:overworld:10,-5");

            ClaimStore.setClaim(chunkKey, {
                ownerId: claimer.id,
                ownerName: claimer.name,
                trusted: {},
                flags: 0
            });

            const shopCreated = ChestShopStore.createShop({
                ownerId: claimer.id,
                ownerName: claimer.name,
                type: "buy",
                itemId: "minecraft:diamond",
                quantity: 5,
                price: 50,
                dimensionId: "minecraft:overworld",
                chestLocation: { x: 100, y: 64, z: -200 },
                signLocation: { x: 100, y: 64, z: -199 }
            });
            assert.equal(shopCreated, true);

            JournaledDb.flush();
            Database.flushAll();

            // Verify raw dynamic properties actually persisted to world._props
            const rawClaim = world.getDynamicProperty(`claim:${chunkKey}`);
            const shopChunkKey = ChestShopStore.locationToChunkKey({ x: 100, y: 64, z: -199 }, "minecraft:overworld");
            const rawShop = world.getDynamicProperty(`chestshop:${shopChunkKey}`);
            assert.ok(rawClaim, "Claim key with comma must be written to world DynamicProperties");
            assert.ok(rawShop, "ChestShop chunk key with comma must be written to world DynamicProperties");
        });

        it("invalidates JournaledDb journal when setSharded or deleteSharded is called", () => {
            JournaledDb.set("sharded_col:item:item1", { old: true });
            assert.equal(JournaledDb.journal.has("sharded_col:item:item1"), true);

            JournaledDb.setSharded("sharded_col", "item1", { sharded: "fresh_value" });
            assert.equal(JournaledDb.journal.has("sharded_col:item:item1"), false);
            assert.deepEqual(JournaledDb.getSharded("sharded_col", "item1"), { sharded: "fresh_value" });

            JournaledDb.set("sharded_col:item:item1", { stale: true });
            JournaledDb.deleteSharded("sharded_col", "item1");
            assert.equal(JournaledDb.journal.has("sharded_col:item:item1"), false);
            assert.equal(JournaledDb.getSharded("sharded_col", "item1"), null);
        });

        it("prevents ChestShop partial-inventory overflow money duplication and shop.quantity corruption", async () => {
            const seller = createMockPlayer("seller-1", "ShopSeller");
            const buyer = createMockPlayer("buyer-1", "ShopBuyer", {
                emptySlotsCount: 1,
                // Simulate inventory that can only fit 3 items out of 10
                onAddItem(item) {
                    return new ItemStack(item.typeId, 7);
                }
            });
            world._players.push(seller, buyer);
            PlayerUtils.registerMock(seller);
            PlayerUtils.registerMock(buyer);

            await EconomyStore.setBalance(seller, 0);
            await EconomyStore.setBalance(buyer, 100);

            const chestSlots = [new ItemStack("minecraft:diamond", 10)];
            const chestContainer = {
                size: 1,
                getItem(i) { return chestSlots[i]; },
                setItem(i, item) { chestSlots[i] = item || null; }
            };

            const shop = {
                ownerId: seller.id,
                ownerName: seller.name,
                type: "buy",
                itemId: "minecraft:diamond",
                quantity: 10,
                price: 10, // $10 per diamond ($100 total for 10)
                chestLocation: { x: 10, y: 64, z: 10 },
                dimensionId: "minecraft:overworld"
            };

            await handleBuy(buyer, shop, chestContainer);

            // 3 items delivered ($30):
            // 1. shop.quantity MUST remain 10 (never mutated to 3!)
            assert.equal(shop.quantity, 10, "shop.quantity must not be mutated on partial delivery");
            // 2. Buyer charged strictly $30 ($100 - $30 = $70 remaining)
            assert.equal(EconomyStore.getBalance(buyer), 70, "Buyer must be refunded for undelivered items");
            // 3. Seller paid strictly $30 (NOT $100!)
            assert.equal(EconomyStore.getBalance(seller), 30, "Seller must only receive payment for delivered items");
            // 4. Chest lost strictly 3 diamonds (7 remaining in chest)
            assert.equal(chestSlots[0].amount, 7, "Chest must retain undelivered items");
        });

        it("awaits AuctionStore.buyNow in AuctionService.buyNow and returns item + refunds bidder on cancelAuction", async () => {
            const seller = createMockPlayer("auc-seller", "AucSeller");
            const bidder = createMockPlayer("auc-bidder", "AucBidder");
            world._players.push(seller, bidder);
            PlayerUtils.registerMock(seller);
            PlayerUtils.registerMock(bidder);

            await EconomyStore.setBalance(seller, 0);
            await EconomyStore.setBalance(bidder, 500);

            const auction = AuctionStore.createAuction(
                seller.id,
                seller.name,
                "minecraft:netherite_ingot",
                "Netherite Ingot",
                2,
                100,
                1000,
                24
            );
            assert.ok(auction?.id, "Auction should be created");

            // Place a bid of $200 from bidder via AuctionService.placeBid
            const bidPlaced = await AuctionService.placeBid(bidder, auction, 200);
            assert.equal(bidPlaced, true);
            assert.equal(EconomyStore.getBalance(bidder), 300);

            // Cancel auction via AuctionStore.cancelAuction
            const cancelResult = await AuctionStore.cancelAuction(auction.id, seller);
            assert.equal(cancelResult.success, true);

            // Active bidder must be refunded $200 -> back to $500
            assert.equal(EconomyStore.getBalance(bidder), 500, "Active bidder must be refunded when seller cancels auction");
            // Seller must receive the item back in inventory
            assert.equal(seller._slots[0]?.typeId, "minecraft:netherite_ingot");
            assert.equal(seller._slots[0]?.amount, 2);
            // Auction must be removed
            assert.equal(AuctionStore.getAuctions().find(a => a.id === auction.id), undefined);

            // Also verify AuctionService.buyNow awaits AuctionStore.buyNow and returns boolean
            const auction2 = AuctionStore.createAuction(
                seller.id,
                seller.name,
                "minecraft:emerald",
                "Emerald",
                1,
                50,
                150,
                24
            );
            const purchaseResult = await AuctionService.buyNow(bidder, auction2);
            assert.equal(typeof purchaseResult, "boolean");
            assert.equal(purchaseResult, true);
            assert.equal(EconomyStore.getBalance(bidder), 350);
            assert.equal(EconomyStore.getBalance(seller), 150);
        });
    });

    describe("Phase 2: Command Pipeline, Claims, Combat & Teleport Wiring", () => {
        it("tokenizes native:false arguments with quotes and cancels chatSend for '-' prefix commands", () => {
            const tokens = CommandHandler._tokenizeArgs('PlayerOne " griefing spawn area " 60');
            assert.deepEqual(tokens, ["PlayerOne", " griefing spawn area ", "60"]);

            CommandRegistry.register(ClaimCommand);
            const sender = createMockPlayer("cmd-sender", "CmdSender", { tags: ["admin"] });
            const chatEvent = {
                sender,
                message: "-claim",
                cancel: false
            };

            CommandHandler._handleChatCommand(chatEvent);
            assert.equal(chatEvent.cancel, true, "Custom '-' prefix commands must set event.cancel = true");
        });

        it("maps ClaimCommand 'containers' permission to bit 2 (CONTAINERS) and invalidates SpatialCache for all players in chunk", () => {
            const owner = createMockPlayer("claim-owner", "OwnerPlayer", {
                location: { x: 32, y: 64, z: 32 },
                tags: ["admin"]
            });
            const bystander = createMockPlayer("claim-bystander", "BystanderPlayer", {
                location: { x: 34, y: 64, z: 34 }
            });
            world._players.push(owner, bystander);
            PlayerUtils.registerMock(owner);
            PlayerUtils.registerMock(bystander);

            const chunkKey = ClaimStore.locationToChunkKey({ x: 32, y: 64, z: 32 }, "minecraft:overworld");
            ClaimStore.removeClaim(chunkKey);

            // Prime SpatialCache for bystander before claim exists (wilderness = full build perms = 63)
            SpatialCache.playerChunkStates.set(bystander.id, {
                chunkKey,
                permissions: 63
            });
            assert.equal(SpatialCache.canBuild(bystander, bystander.location), true);

            // Owner claims the chunk
            const claimed = createClaim(owner, owner.location, 0);
            assert.equal(claimed, true);

            // Bystander's spatial cache entry for that chunk MUST have been invalidated
            assert.equal(SpatialCache.playerChunkStates.has(bystander.id), false, "SpatialCache must invalidate all players cached in the claimed chunk");
            assert.equal(SpatialCache.canBuild(bystander, bystander.location), false, "Bystander must immediately lose build permission after chunk is claimed");

            // Verify ClaimCommand trust with "containers" sets bit 2 (PERMISSIONS.CONTAINERS), not 8
            ClaimCommand.execute(null, owner, ["trust", bystander.name, "containers"]);
            const updatedClaim = ClaimStore.getClaim(chunkKey);
            assert.equal(updatedClaim.trusted[bystander.id], PERMISSIONS.CONTAINERS);
            assert.equal(updatedClaim.trusted[bystander.id], 2);
        });

        it("enforces combat-tag checks in TeleportService via Kernel 'combatIntegrity' and resets victim killstreak on death", () => {
            initCombatIntegrity();
            initKillstreaks();

            const fighterA = createMockPlayer("fighter-a", "FighterA");
            const fighterB = createMockPlayer("fighter-b", "FighterB");
            world._players.push(fighterA, fighterB);

            world.afterEvents.entityHurt._emit({
                hurtEntity: fighterA,
                damageSource: { damagingEntity: fighterB }
            });
            assert.equal(Boolean(TeleportService._isInCombat(fighterA)), true, "TeleportService._isInCombat must detect active combat tags");

            // Advance system.currentTick past COMBAT_DURATION (200 ticks) and cleanup
            system.currentTick += 250;
            cleanupCombat();
            assert.equal(Boolean(TeleportService._isInCombat(fighterA)), false);

            // Simulate FighterA getting 2 kills, then dying to FighterB
            world.afterEvents.entityDie._emit({
                deadEntity: fighterB,
                damageSource: { damagingEntity: fighterA }
            });
            world.afterEvents.entityDie._emit({
                deadEntity: fighterB,
                damageSource: { damagingEntity: fighterA }
            });
            assert.equal(getKillstreak(fighterA.id), 2);

            // Now FighterA dies to FighterB -> FighterA's streak must reset to 0
            world.afterEvents.entityDie._emit({
                deadEntity: fighterA,
                damageSource: { damagingEntity: fighterB }
            });
            assert.equal(getKillstreak(fighterA.id), 0, "Victim killstreak must reset to 0 on PvP death");
            assert.equal(getKillstreak(fighterB.id), 1);
        });

        it("cancels active TPA requests for a player in TPAStore.cancelAllRequestsForPlayer", () => {
            TpaHandshake.createRequest("tpa-sender-1", "SenderOne", "tpa-target-1", "TargetOne", "tpa");
            assert.ok(TpaHandshake.getLatestRequestFor("tpa-target-1"));

            TPAStore.cancelAllRequestsForPlayer("tpa-sender-1");
            assert.equal(TpaHandshake.getLatestRequestFor("tpa-target-1"), null);
        });
    });

    describe("Phase 3: Unified Shop Catalog & BroadcastStore Deep-Clone Safety", () => {
        it("exposes unified item catalog with buy/sell prices via ShopRegistry.getAllAssets()", async () => {
            const assets = await ShopRegistry.getAllAssets();
            assert.ok(Array.isArray(assets) && assets.length > 0, "ShopRegistry.getAllAssets() must return non-empty catalog");
            const sample = assets[0];
            assert.equal(typeof sample.itemId, "string");
            assert.equal(typeof sample.buy, "number");
            assert.equal(typeof sample.sell, "number");
        });

        it("returns a mutable clone from BroadcastStore.getDefaultConfig() without mutating frozen state", () => {
            const cfg1 = BroadcastStore.getDefaultConfig();
            cfg1.interval = 999999;
            cfg1.pools.common.push("Mutated message");

            const cfg2 = BroadcastStore.getDefaultConfig();
            assert.notEqual(cfg2.interval, 999999);
            assert.equal(cfg2.pools.common.includes("Mutated message"), false);
        });

        it("boots full scripts/main.js entry point cleanly without early-execution or module-root errors", async () => {
            await assert.doesNotReject(async () => {
                await import("../scripts/main.js");
            });
        });

        it("validates 100% of MINECRAFT_ITEMS against @minecraft/vanilla-data@1.26.60 MinecraftItemTypes", async () => {
            const vanillaData = await import("@minecraft/vanilla-data");
            const { MINECRAFT_ITEMS } = await import("../scripts/data/minecraft-items.js");
            const validItemIds = new Set(Object.values(vanillaData.MinecraftItemTypes));
            const invalidIds = Object.keys(MINECRAFT_ITEMS).filter(id => !validItemIds.has(id));
            assert.deepEqual(invalidIds, [], `All MINECRAFT_ITEMS keys must exist in @minecraft/vanilla-data@1.26.60 MinecraftItemTypes`);
        });
    });

    describe("Phase 4: UI Refactor Verification (26.60 API, Navigation & Validation)", () => {
        beforeEach(() => {
            system._asyncTimeout = true;
        });
        afterEach(() => {
            system._reset();
            system._asyncTimeout = false;
        });

        it("FormBuilder.showAndApply awaits async onSave returning false without firing backCallback and omits undefined dropdown options", async () => {
            const uiStub = await import("./stubs/mc-server-ui.js");
            const { FormBuilder } = await import("../scripts/ui-kit/FormBuilder.js");

            uiStub.clearShownForms();
            uiStub.setFormResponseQueue([{ canceled: false, formValues: ["vip", 1] }]);

            const player = createMockPlayer("fb-tester", "FormTester");
            let backFired = false;
            let saveCompleted = false;

            const builder = new FormBuilder("Test Form")
                .addTextField("Tag", "vip", "tag", "")
                .addDropdownAction("Parent", ["none", "member"], undefined, () => {});

            const target = {};
            const saved = await builder.showAndApply(
                player,
                target,
                () => { backFired = true; },
                async () => {
                    await Promise.resolve();
                    saveCompleted = true;
                    return false;
                }
            );

            assert.equal(saved, true);
            assert.equal(saveCompleted, true);
            assert.equal(backFired, false, "backCallback must NOT fire when async onSave returns false");

            const shown = uiStub.getShownForms();
            assert.equal(shown.length, 1);
            const dropdownField = shown[0]._fields[1];
            assert.equal(dropdownField.dropdownOptions, undefined, "dropdownOptions must be omitted when default is undefined");
        });

        it("RankDeleteMenu.confirmDeleteRank deletes on button1 (selection 0) and cancels on button2 (selection 1)", async () => {
            const uiStub = await import("./stubs/mc-server-ui.js");
            const { RankSystem } = await import("../scripts/features/social/ranks/RankSystem.js");
            const { RankDeleteMenu } = await import("../scripts/features/social/ranks/ui/RankDeleteMenu.js");

            const admin = createMockPlayer("rank-admin", "RankAdmin");
            RankSystem.createRank("temp_test_rank", { name: "Temp", order: 5, permissions: {} });
            assert.ok(RankSystem.getRank("temp_test_rank"));

            // Clicking button2 ("No, Cancel" -> selection 1) must NOT delete
            uiStub.setFormResponseQueue([{ canceled: false, selection: 1 }]);
            await RankDeleteMenu.confirmDeleteRank(admin, "temp_test_rank", null);
            assert.ok(RankSystem.getRank("temp_test_rank"), "selection 1 (No, Cancel) must preserve rank");

            // Clicking button1 ("Yes, Delete" -> selection 0) MUST delete
            uiStub.setFormResponseQueue([{ canceled: false, selection: 0 }]);
            await RankDeleteMenu.confirmDeleteRank(admin, "temp_test_rank", null);
            assert.equal(RankSystem.getRank("temp_test_rank"), undefined, "selection 0 (Yes, Delete) must delete rank");
        });

        it("AuctionActionUI validates create/bid inputs and uses selection 1 for Buy Now confirmation", async () => {
            const uiStub = await import("./stubs/mc-server-ui.js");
            const { showCreateUI, showAuctionDetailUI } = await import("../scripts/features/auction/AuctionActionUI.js");

            const seller = createMockPlayer("auc-ui-seller", "AucUISeller", { money: 1000 });
            const buyer = createMockPlayer("auc-ui-buyer", "AucUIBuyer", { money: 1000 });
            seller._slots[0] = { typeId: "minecraft:diamond", amount: 1 };
            seller._equippable = {
                getEquipment: () => seller._slots[0],
                setEquipment: (_slot, item) => { seller._slots[0] = item; }
            };

            // Invalid start price (negative) must abort without consuming item
            uiStub.setFormResponseQueue([{ canceled: false, formValues: ["-50", "100", 24] }]);
            await showCreateUI(seller);
            assert.equal(seller._slots[0]?.typeId, "minecraft:diamond", "Invalid start price must not consume held item");

            // Buy Now < Start Bid must abort without consuming item
            uiStub.setFormResponseQueue([{ canceled: false, formValues: ["500", "100", 24] }]);
            await showCreateUI(seller);
            assert.equal(seller._slots[0]?.typeId, "minecraft:diamond", "Buy Now < Start Bid must not consume held item");

            // Valid auction for Buy Now test
            const auction = AuctionStore.createAuction(seller.id, seller.name, "minecraft:emerald", "Emerald", 1, 50, 200, 24);

            // Selection 1 (Buy Now) in detail -> selection 0 (Cancel) in MessageFormData must NOT purchase
            uiStub.setFormResponseQueue([
                { canceled: false, selection: 1 },
                { canceled: false, selection: 0 }
            ]);
            await showAuctionDetailUI(buyer, auction);
            await new Promise(r => setTimeout(r, 25));
            assert.equal(EconomyStore.getBalance(buyer), 1000, "Cancel (selection 0) must not charge buyer");

            // Selection 1 (Buy Now) in detail -> selection 1 (Buy Now) in MessageFormData MUST purchase
            uiStub.setFormResponseQueue([
                { canceled: false, selection: 1 },
                { canceled: false, selection: 1 }
            ]);
            await showAuctionDetailUI(buyer, auction);
            await new Promise(r => setTimeout(r, 25));
            assert.equal(EconomyStore.getBalance(buyer), 800, "Buy Now (selection 1) must charge buyer");
        });

        it("AdminSettingsMenu preserves array types for bannedItems, hostileMobs, and superAdminTags on save", async () => {
            const uiStub = await import("./stubs/mc-server-ui.js");
            const { SettingsStore } = await import("../scripts/core/store/SettingsStore.js");
            const { showServerSettings } = await import("../scripts/features/admin/ui/settings/AdminSettingsMenu.js");

            const admin = createMockPlayer("settings-admin", "SettingsAdmin", { tags: ["Admin"] });
            const PM = Kernel.get("permissions");
            PM.invalidatePlayerCache(admin.id);

            SettingsStore.set("bannedItems", ["minecraft:tnt"]);
            SettingsStore.set("hostileMobs", ["minecraft:creeper"]);
            SettingsStore.set("superAdminTags", ["Admin"]);

            // Pick Core Configuration (selection 0), then submit CoreSettingsSchema
            const current = SettingsStore.getAll();
            uiStub.setFormResponseQueue([
                { canceled: false, selection: 0 },
                {
                    canceled: false,
                    formValues: [
                        current.currencySymbol || "$",
                        String(current.startingBalance ?? 100),
                        String(current.maxMoney ?? 1000000),
                        current.chatFormat || "{rank} {name}: {message}",
                        current.commandPrefix || "-"
                    ]
                }
            ]);

            await showServerSettings(admin);
            const after = SettingsStore.getAll();
            assert.ok(Array.isArray(after.bannedItems), "bannedItems must remain an array after saving CoreSettingsSchema");
            assert.ok(Array.isArray(after.hostileMobs), "hostileMobs must remain an array after saving CoreSettingsSchema");
            assert.ok(Array.isArray(after.superAdminTags), "superAdminTags must remain an array after saving CoreSettingsSchema");
            assert.deepEqual(after.bannedItems, ["minecraft:tnt"]);
        });

        it("InvSeeUI preserves backCallback across submenus (Hotbar -> Back -> Main -> Back)", async () => {
            const uiStub = await import("./stubs/mc-server-ui.js");
            const { showInventoryUI } = await import("../scripts/features/admin/ui/InvSeeUI.js");

            const viewer = createMockPlayer("inv-viewer", "InvViewer");
            const target = createMockPlayer("inv-target", "InvTarget");
            target.dimension = { id: "minecraft:overworld" };
            const emptySlot = { getItem: () => null, setItem: () => {}, amount: 0 };
            target._container = {
                size: 36,
                getItem: () => null,
                getSlot: () => emptySlot
            };
            target._equippable = {
                getEquipment: () => null,
                setEquipment: () => {}
            };
            const origGetComp = target.getComponent.bind(target);
            target.getComponent = (id) => {
                if (id === "minecraft:inventory") return { container: target._container };
                if (id === "minecraft:equippable") return target._equippable;
                return origGetComp(id);
            };

            let backCalled = false;
            // 1. Pick Hotbar (selection 1) -> 2. Pick Back in Hotbar (selection 9) -> 3. Pick Back in InvSee main (selection 6)
            uiStub.setFormResponseQueue([
                { canceled: false, selection: 1 },
                { canceled: false, selection: 9 },
                { canceled: false, selection: 6 }
            ]);

            await showInventoryUI(viewer, target, () => { backCalled = true; });
            assert.equal(backCalled, true, "backCallback must be preserved after returning from Hotbar submenu");
        });
    });
});
