/**
 * Realistic in-memory stub for @minecraft/server used by node --test.
 * Enables importing and testing the REAL production modules under scripts/.
 */

function createEventSignal() {
    const listeners = new Set();
    return {
        subscribe(fn) {
            listeners.add(fn);
            return fn;
        },
        unsubscribe(fn) {
            listeners.delete(fn);
        },
        _emit(event) {
            for (const fn of [...listeners]) {
                fn(event);
            }
            return event;
        },
        _clear() {
            listeners.clear();
        }
    };
}

const dimensions = new Map();

function getOrCreateDimension(dimId = "minecraft:overworld") {
    const normalized = dimId.includes(":") ? dimId : `minecraft:${dimId}`;
    if (!dimensions.has(normalized)) {
        const blocks = new Map();
        dimensions.set(normalized, {
            id: normalized,
            _blocks: blocks,
            _spawnedItems: [],
            _spawnedEntities: [],
            _commands: [],
            runCommand(cmd) {
                this._commands.push(cmd);
                return { successCount: 1 };
            },
            async runCommandAsync(cmd) {
                this._commands.push(cmd);
                return { successCount: 1 };
            },
            getBlock(loc) {
                const key = `${Math.floor(loc.x)},${Math.floor(loc.y)},${Math.floor(loc.z)}`;
                if (blocks.has(key)) return blocks.get(key);
                return {
                    location: loc,
                    typeId: "minecraft:air",
                    isAir: true,
                    isLiquid: false,
                    getComponent() { return null; }
                };
            },
            spawnItem(itemStack, location) {
                this._spawnedItems.push({ itemStack, location });
                return { typeId: "minecraft:item", itemStack, location, isValid: true };
            },
            spawnEntity(typeId, location) {
                const ent = {
                    id: `entity-${Date.now()}-${Math.random()}`,
                    typeId,
                    location,
                    nameTag: "",
                    isValid: true,
                    _tags: new Set(),
                    addEffect() {},
                    addTag(t) { this._tags.add(t); },
                    hasTag(t) { return this._tags.has(t); },
                    remove() { this.isValid = false; }
                };
                this._spawnedEntities.push(ent);
                return ent;
            },
            spawnParticle() {},
            playSound() {},
            getEntities() { return []; }
        });
    }
    return dimensions.get(normalized);
}

let nextRunId = 1;
const activeIntervals = new Map();
const activeTimeouts = new Map();

export const system = {
    currentTick: 100,
    _immediateRun: true,
    _asyncTimeout: false,
    run(fn) {
        const id = nextRunId++;
        if (this._immediateRun && typeof fn === "function") {
            fn();
        }
        return id;
    },
    runInterval(fn, ticks = 1) {
        const id = nextRunId++;
        activeIntervals.set(id, { fn, ticks });
        return id;
    },
    runTimeout(fn, ticks = 1) {
        const id = nextRunId++;
        activeTimeouts.set(id, { fn, ticks });
        if (this._asyncTimeout && typeof fn === "function") {
            setTimeout(() => {
                if (activeTimeouts.has(id)) {
                    activeTimeouts.delete(id);
                    fn();
                }
            }, 0);
        }
        return id;
    },
    clearRun(id) {
        activeIntervals.delete(id);
        activeTimeouts.delete(id);
    },
    beforeEvents: {
        startup: createEventSignal(),
        shutdown: createEventSignal(),
        watchdogTerminate: createEventSignal()
    },
    afterEvents: {
        scriptEventReceive: createEventSignal()
    },
    _reset() {
        activeIntervals.clear();
        activeTimeouts.clear();
        this.currentTick = 100;
        this._immediateRun = true;
    }
};

export const world = {
    _props: new Map(),
    _players: [],
    _messages: [],
    getDynamicProperty(key) {
        return this._props.get(key);
    },
    setDynamicProperty(key, value) {
        if (value === undefined) {
            this._props.delete(key);
        } else {
            this._props.set(key, value);
        }
    },
    getDynamicPropertyIds() {
        return [...this._props.keys()];
    },
    clearDynamicProperties() {
        this._props.clear();
    },
    getAllPlayers() {
        return [...this._players];
    },
    getPlayers() {
        return [...this._players];
    },
    getDimension(id = "minecraft:overworld") {
        return getOrCreateDimension(id);
    },
    sendMessage(msg) {
        this._messages.push(msg);
    },
    scoreboard: {
        _objectives: new Map(),
        getObjective(id) { return this._objectives.get(id) ?? null; },
        addObjective(id, displayName = id) {
            const obj = { id, displayName, getScore: () => 0, setScore: () => {} };
            this._objectives.set(id, obj);
            return obj;
        },
        getObjectives() { return [...this._objectives.values()]; }
    },
    beforeEvents: {
        chatSend: createEventSignal(),
        itemUse: createEventSignal(),
        playerBreakBlock: createEventSignal(),
        playerPlaceBlock: createEventSignal(),
        playerInteractWithBlock: createEventSignal(),
        playerInteractWithEntity: createEventSignal(),
        entityHurt: createEventSignal(),
        explosion: createEventSignal()
    },
    afterEvents: {
        worldInitialize: createEventSignal(),
        playerSpawn: createEventSignal(),
        playerJoin: createEventSignal(),
        playerLeave: createEventSignal(),
        playerDimensionChange: createEventSignal(),
        playerBreakBlock: createEventSignal(),
        playerPlaceBlock: createEventSignal(),
        itemUse: createEventSignal(),
        chatSend: createEventSignal(),
        entitySpawn: createEventSignal(),
        entityDie: createEventSignal(),
        entityHitEntity: createEventSignal(),
        entityHealthChanged: createEventSignal(),
        entityHurt: createEventSignal(),
        pistonActivate: createEventSignal(),
        buttonPush: createEventSignal(),
        leverAction: createEventSignal()
    },
    _reset() {
        this._props.clear();
        this._players.length = 0;
        this._messages.length = 0;
        dimensions.clear();
    }
};

export class ItemStack {
    constructor(typeId, amount = 1) {
        this.typeId = typeId;
        this.amount = amount;
        this.maxAmount = 64;
        this.nameTag = undefined;
        this._lore = [];
        this._props = new Map();
        this._components = new Map();
    }
    getLore() {
        return [...this._lore];
    }
    setLore(lines = []) {
        this._lore = [...lines];
    }
    getDynamicProperty(key) {
        return this._props.get(key);
    }
    setDynamicProperty(key, val) {
        if (val === undefined) this._props.delete(key);
        else this._props.set(key, val);
    }
    getDynamicPropertyIds() {
        return [...this._props.keys()];
    }
    getComponent(id) {
        return this._components.get(id) ?? null;
    }
    clone() {
        const copy = new ItemStack(this.typeId, this.amount);
        copy.maxAmount = this.maxAmount;
        copy.nameTag = this.nameTag;
        copy._lore = [...this._lore];
        copy._props = new Map(this._props);
        copy._components = new Map(this._components);
        return copy;
    }
}

export class MolangVariableMap {
    setVector3() { return this; }
    setFloat() { return this; }
    setColorRGB() { return this; }
    setSpeedAndDirection() { return this; }
}

export const EntityComponentTypes = {
    Inventory: "minecraft:inventory",
    Equippable: "minecraft:equippable",
    Health: "minecraft:health"
};

export const BlockComponentTypes = {
    Inventory: "minecraft:inventory",
    Sign: "minecraft:sign"
};

export const EquipmentSlot = {
    Head: "Head",
    Chest: "Chest",
    Legs: "Legs",
    Feet: "Feet",
    Offhand: "Offhand",
    Mainhand: "Mainhand"
};

export const SignSide = {
    Front: "Front",
    Back: "Back"
};

export const CustomCommandStatus = {
    Success: 0,
    Failure: 1
};

export const CustomCommandParamType = {
    Boolean: 0,
    Integer: 1,
    Float: 2,
    String: 3,
    EntitySelector: 4,
    PlayerSelector: 5,
    Location: 6,
    BlockType: 7,
    ItemType: 8,
    Enum: 9,
    EntityType: 10
};

export const CommandPermissionLevel = {
    Any: 0,
    GameDirectors: 1,
    Admin: 2,
    Host: 3,
    Owner: 4
};

export const GameMode = {
    survival: "survival",
    creative: "creative",
    adventure: "adventure",
    spectator: "spectator",
    Survival: "survival",
    Creative: "creative",
    Adventure: "adventure",
    Spectator: "spectator"
};

export const InputPermissionCategory = {
    Camera: 1,
    Movement: 2
};

export class System {}
export class World {}
export class Player {}
export class Entity {}
