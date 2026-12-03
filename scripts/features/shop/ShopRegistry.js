import { Kernel } from "../../core/Kernel.js";
import { MINECRAFT_ITEMS } from "../../data/minecraft-items.js";
import { getBasePrice } from "./commands/ShopPrices.js";
import { SellStore } from "../sell/SellStore.js";

/**
 * INDUSTRIAL_ASSET_POINTER_REGISTRY
 * ----------------------------------------------------------------------------
 * Stores only pointers (categories/metadata). 
 * Full item definitions are pulled from the Database only when queried.
 *
 * PHILOSOPHY: Why load 500 items into RAM when the player can only 
 * see 10? Lazy-loading ensures the engine remains zero-latency.
 */
export const ShopRegistry = {
    _categories: null, // VOLATILE_CACHE

    /**
     * Initializes the category manifest from the persistent store.
     */
    _loadCategories() {
        if (this._categories) return this._categories;
        
        const Database = Kernel.get("database");
        const stored = Database ? Database.get("shop:categories") : null;
        
        if (stored) {
            this._categories = new Map(Object.entries(stored));
        } else {
            // BOOTSTRAP_DEFAULTS
            this._categories = new Map([
                ["BUILDING", { icon: "textures/blocks/stone", priority: 1 }],
                ["MATERIALS", { icon: "textures/items/iron_ingot", priority: 2 }],
                ["EQUIPMENT", { icon: "textures/items/diamond_sword", priority: 3 }],
                ["CONSUMABLES", { icon: "textures/items/apple", priority: 4 }],
                ["BLOCKS", { icon: "textures/blocks/dirt", priority: 5 }],
                ["MISC", { icon: "textures/items/bucket", priority: 6 }]
            ]);
            this._saveCategories();
        }
        return this._categories;
    },

    _saveCategories() {
        const Database = Kernel.get("database");
        if (!Database) return;
        const obj = Object.fromEntries(this._categories);
        Database.set("shop:categories", obj);
    },

    /**
     * Adds a new category to the industrial manifest.
     */
    addCategory(id, icon = "textures/items/bucket", priority = 99) {
        this._loadCategories();
        this._categories.set(id.toUpperCase(), { icon, priority });
        this._saveCategories();
    },

    /**
     * Removes a category from the industrial manifest.
     */
    removeCategory(id) {
        this._loadCategories();
        const upperId = id.toUpperCase();
        if (this._categories.has(upperId)) {
            this._categories.delete(upperId);
            this._saveCategories();

            // Clean up all sharded assets and prices in the category
            const Database = Kernel.get("database");
            if (Database) {
                const collectionName = `shop:assets:${upperId}`;
                const indexKey = `${collectionName}:index`;
                const itemIds = Database.get(indexKey) || [];
                itemIds.forEach(itemId => {
                    Database.deleteSharded(collectionName, itemId);
                    Database.delete(`shop:price:${itemId}`);
                });
                Database.delete(indexKey);
            }
            return true;
        }
        return false;
    },

    /**
     * Registers an asset via a light pointer directly into the database.
     * @param {string} category 
     * @param {string} itemId 
     * @param {object} metadata { price: number, name?: string }
     */
    registerAsset(category, itemId, metadata) {
        const Database = Kernel.get("database");
        Database.setSharded(`shop:assets:${category}`, itemId, {
            ...metadata,
            itemId: itemId
        });
        
        // Global price lookup for transactional efficiency
        Database.set(`shop:price:${itemId}`, metadata.price);
    },

    /**
     * O(1) Lookup: Only get the category's assets when the UI is opened.
     * Merges admin-registered assets with MINECRAFT_ITEMS catalog for unified GUI/CLI pricing.
     * @param {string} category 
     * @returns {Promise<Array>}
     */
    async getAssetsByCategory(category) {
        const Database = Kernel.get("database");
        const upperCat = String(category || "").toUpperCase();
        const customAssets = (Database ? Database.getSharded(`shop:assets:${upperCat}`) : []) || [];
        const byId = new Map();

        const catMap = {
            BUILDING: ["building"],
            MATERIALS: ["materials"],
            EQUIPMENT: ["weapons", "armor", "tools"],
            CONSUMABLES: ["food", "potions"],
            BLOCKS: ["nature"],
            MISC: ["misc", "redstone", "functional"]
        };
        const targetCats = catMap[upperCat] || [upperCat.toLowerCase()];

        for (const [id, meta] of Object.entries(MINECRAFT_ITEMS)) {
            if (meta.category === "admin") continue;
            const itemCat = (meta.category || "misc").toLowerCase();
            if (!targetCats.includes(itemCat)) continue;
            const buyPrice = getBasePrice(id);
            const sellPrice = SellStore.getSellPrice(id);
            byId.set(id, {
                id,
                itemId: id,
                name: meta.name,
                category: upperCat,
                price: buyPrice,
                buy: buyPrice,
                sell: sellPrice,
                priority: 99
            });
        }

        for (const asset of customAssets) {
            const id = asset.itemId || asset.id;
            if (!id) continue;
            const buyPrice = Number(asset.buy ?? asset.price ?? getBasePrice(id));
            const sellPrice = Number(asset.sell ?? Math.floor(buyPrice * 0.5));
            byId.set(id, {
                ...asset,
                id,
                itemId: id,
                name: asset.name || MINECRAFT_ITEMS[id]?.name || id,
                category: upperCat,
                price: buyPrice,
                buy: buyPrice,
                sell: sellPrice
            });
        }

        return Array.from(byId.values());
    },

    /**
     * Returns all unified shop assets across all categories + MINECRAFT_ITEMS.
     * @returns {Promise<Array>}
     */
    async getAllAssets() {
        const categories = this.getCategories();
        const byId = new Map();
        for (const cat of categories) {
            const items = await this.getAssetsByCategory(cat.id);
            for (const item of items) {
                if (!byId.has(item.id)) byId.set(item.id, item);
            }
        }
        for (const [id, meta] of Object.entries(MINECRAFT_ITEMS)) {
            if (meta.category === "admin" || byId.has(id)) continue;
            const buyPrice = getBasePrice(id);
            const sellPrice = SellStore.getSellPrice(id);
            byId.set(id, {
                id,
                itemId: id,
                name: meta.name,
                category: (meta.category || "MISC").toUpperCase(),
                price: buyPrice,
                buy: buyPrice,
                sell: sellPrice,
                priority: 99
            });
        }
        return Array.from(byId.values());
    },

    /**
     * Returns all registered categories.
     */
    getCategories() {
        this._loadCategories();
        return Array.from(this._categories.entries())
            .sort((a, b) => a[1].priority - b[1].priority)
            .map(([id, data]) => ({ id, ...data }));
    }
}
