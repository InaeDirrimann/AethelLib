import { Kernel } from "../../../core/Kernel.js";
import { PlayerUtils } from "../../../utils/PlayerUtils.js";
import { RankFormatter } from "../../social/ranks/RankFormatter.js";

const activeDummies = new Map(); // lowerName -> { entity, playerObj, ownerId }
const entityToDummy = new Map(); // entityId -> dummyPlayer
let hitListenerBound = false;

function ensureHitListener() {
    if (hitListenerBound) return;
    hitListenerBound = true;
    Kernel.world.afterEvents.entityHitEntity.subscribe((ev) => {
        const hit = ev.hitEntity;
        if (!hit) return;
        const dummy = entityToDummy.get(hit.id);
        if (!dummy || !dummy.isValid) return;

        const formatted = RankFormatter.formatChatMessage(dummy, "This is a test");
        Kernel.world.sendMessage(formatted);
    });
}

export const DummyCommand = {
    name: "dummy",
    aliases: [],
    description: "Spawn or remove a fake dummy player for command/DB debugging",
    usage: "/ae:dummy <spawn|remove|list> [name]",
    permission: "essentials.admin",
    category: "Admin",
    parameters: [
        { name: "action", type: "string", optional: false },
        { name: "name", type: "string", optional: true }
    ],

    execute(_data, player, args) {
        const action = String(args[0] || "").toLowerCase();
        const rawName = String(args[1] || "DummyBot").trim();
        const lowerName = rawName.toLowerCase();

        if (action === "list") {
            if (activeDummies.size === 0) {
                player.sendMessage("\u00A7e\u00A7l» \u00A77No active dummy players.");
                return;
            }
            const names = Array.from(activeDummies.values()).map(d => d.playerObj.name).join(", ");
            player.sendMessage(`\u00A7a\u00A7l» \u00A77Active dummies (${activeDummies.size}): \u00A7e${names}`);
            return;
        }

        if (action === "remove" || action === "despawn" || action === "kill") {
            const entry = activeDummies.get(lowerName);
            if (!entry) {
                player.sendMessage(`\u00A7c\u00A7l» \u00A77No dummy named '${rawName}' found.`);
                return;
            }
            PlayerUtils.unregisterMock(entry.playerObj);
            if (entry.entity?.id) entityToDummy.delete(entry.entity.id);
            try {
                if (entry.entity?.isValid) entry.entity.remove();
            } catch (err) {
                console.warn(`[DummyCommand] Failed removing dummy entity: ${err}`);
            }
            activeDummies.delete(lowerName);
            player.sendMessage(`\u00A7a\u00A7l» \u00A7fRemoved dummy player \u00A7e${entry.playerObj.name}\u00A7f.`);
            return;
        }

        if (action !== "spawn") {
            player.sendMessage(`\u00A7c\u00A7l» \u00A77Usage: ${this.usage}`);
            return;
        }

        if (activeDummies.has(lowerName)) {
            player.sendMessage(`\u00A7c\u00A7l» \u00A77Dummy '${rawName}' already exists.`);
            return;
        }

        const dummyId = `dummy-${lowerName}`;
        let entity = null;
        try {
            entity = player.dimension.spawnEntity("minecraft:armor_stand", player.location);
            entity.nameTag = `\u00A7e[DUMMY] \u00A7f${rawName}`;
        } catch (err) {
            console.warn(`[DummyCommand] Could not spawn visual entity for dummy: ${err}`);
        }

        const db = Kernel.get("database");
        if (db) {
            db.set(`playername:${lowerName}`, dummyId);
            db.set(`player:${dummyId}:name`, rawName);
        }

        const tags = new Set();
        let _nameTag = rawName;
        const dummyPlayer = {
            id: dummyId,
            name: rawName,
            get nameTag() {
                return _nameTag;
            },
            set nameTag(val) {
                _nameTag = val;
                if (entity?.isValid) {
                    entity.nameTag = val;
                }
            },
            typeId: "minecraft:player",
            get isValid() {
                return activeDummies.has(lowerName);
            },
            get location() {
                return entity?.isValid ? entity.location : { ...player.location };
            },
            get dimension() {
                return entity?.isValid ? entity.dimension : player.dimension;
            },
            onScreenDisplay: {
                setActionBar(msg) {
                    if (player.isValid) player.sendMessage(`\u00A78[Dummy:${rawName} ActionBar] \u00A7f${msg}`);
                },
                setTitle(msg) {
                    if (player.isValid) player.sendMessage(`\u00A78[Dummy:${rawName} Title] \u00A7f${msg}`);
                }
            },
            sendMessage(msg) {
                if (player.isValid) {
                    player.sendMessage(`\u00A78[Dummy:${rawName}] \u00A7f${msg}`);
                }
            },
            playSound() {},
            runCommand(cmd) {
                if (player.isValid) {
                    player.sendMessage(`\u00A78[Dummy:${rawName} Cmd] \u00A77/${cmd}`);
                }
                return { successCount: 1 };
            },
            teleport(loc, opts) {
                if (entity?.isValid) {
                    entity.teleport(loc, opts);
                }
            },
            tryTeleport(loc, opts) {
                this.teleport(loc, opts);
                return true;
            },
            getDynamicProperty(k) {
                return db ? db.get(`dummyprop:${dummyId}:${k}`) : undefined;
            },
            setDynamicProperty(k, v) {
                if (!db) return;
                if (v === undefined) db.delete(`dummyprop:${dummyId}:${k}`);
                else db.set(`dummyprop:${dummyId}:${k}`, v);
            },
            hasTag(t) { return tags.has(t); },
            addTag(t) { tags.add(t); return true; },
            removeTag(t) { return tags.delete(t); },
            getTags() { return Array.from(tags); },
            getComponent() { return undefined; }
        };

        ensureHitListener();
        PlayerUtils.registerMock(dummyPlayer);
        if (entity?.id) entityToDummy.set(entity.id, dummyPlayer);
        activeDummies.set(lowerName, { entity, playerObj: dummyPlayer, ownerId: player.id });
        player.sendMessage(`\u00A7a\u00A7l» \u00A7fSpawned dummy player \u00A7e${rawName} \u00A77(ID: ${dummyId}). Hit them to test rank chat!`);
    }
};
