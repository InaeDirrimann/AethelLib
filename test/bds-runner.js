/**
 * Live Bedrock Dedicated Server (BDS 1.26.60) Automated Test Runner
 * ----------------------------------------------------------------------------
 * 1. Deploys AethelLib (BP) & AethelLib (RP) into BDS development_*_packs.
 * 2. Configures worlds/Bedrock level/world_behavior_packs.json & world_resource_packs.json.
 * 3. Ensures level.dat has the Beta APIs ('gametest') experiment bit enabled in NBT.
 * 4. Boots bedrock_server.exe, captures all [Scripting] / [ContentLog] lines,
 *    executes live headless commands via `scriptevent ae:test_cmd`, and shuts down cleanly.
 */

import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "..");
const bdsDir = path.join(repoRoot, "BDS");
const bdsExe = path.join(bdsDir, "bedrock_server.exe");

const bpDest = path.join(bdsDir, "development_behavior_packs", "AethelLib");
const rpDest = path.join(bdsDir, "development_resource_packs", "AethelLib_RP");
const worldDir = path.join(bdsDir, "worlds", "Bedrock level");
const levelDatPath = path.join(worldDir, "level.dat");

function copyRecursive(src, dest) {
    if (!fs.existsSync(src)) return;
    const stat = fs.statSync(src);
    if (stat.isDirectory()) {
        fs.mkdirSync(dest, { recursive: true });
        for (const entry of fs.readdirSync(src)) {
            copyRecursive(path.join(src, entry), path.join(dest, entry));
        }
    } else {
        fs.mkdirSync(path.dirname(dest), { recursive: true });
        fs.copyFileSync(src, dest);
    }
}

function deployPacks() {
    console.log("[BDS-Runner] Deploying Behavior Pack & Resource Pack to BDS...");
    fs.rmSync(bpDest, { recursive: true, force: true });
    fs.rmSync(rpDest, { recursive: true, force: true });

    for (const item of ["manifest.json", "pack_icon.png", "scripts", "entities", "items", "functions"]) {
        copyRecursive(path.join(repoRoot, item), path.join(bpDest, item));
    }
    copyRecursive(path.join(repoRoot, "AethelLib (RP)"), rpDest);

    fs.mkdirSync(worldDir, { recursive: true });

    const bpManifest = JSON.parse(fs.readFileSync(path.join(repoRoot, "manifest.json"), "utf8"));
    const rpManifest = JSON.parse(fs.readFileSync(path.join(repoRoot, "AethelLib (RP)", "manifest.json"), "utf8"));

    fs.writeFileSync(
        path.join(worldDir, "world_behavior_packs.json"),
        JSON.stringify([{ pack_id: bpManifest.header.uuid, version: bpManifest.header.version }], null, 2)
    );
    fs.writeFileSync(
        path.join(worldDir, "world_resource_packs.json"),
        JSON.stringify([{ pack_id: rpManifest.header.uuid, version: rpManifest.header.version }], null, 2)
    );
}

/**
 * Patches Bedrock's uncompressed little-endian NBT `level.dat` so the `experiments`
 * compound has `gametest = 1` (Beta APIs enabled).
 */
function enableBetaApisInLevelDat(filePath) {
    const buf = fs.readFileSync(filePath);
    // Check if "gametest" is already present in the NBT payload
    const gametestKey = Buffer.from("gametest", "utf8");
    const existingIdx = buf.indexOf(gametestKey);
    if (existingIdx !== -1) {
        // TAG_Byte(1) + uint16_le(8) + "gametest" + byte(1)
        const valOffset = existingIdx + gametestKey.length;
        if (buf[valOffset] === 1) {
            console.log("[BDS-Runner] level.dat already has Beta APIs (gametest=1) enabled.");
            return;
        }
        buf[valOffset] = 1;
        fs.writeFileSync(filePath, buf);
        console.log("[BDS-Runner] Updated existing gametest=1 in level.dat.");
        return;
    }

    // Find the `experiments` compound: TAG_Compound (0x0a), name length 11 (0x0b 0x00), "experiments"
    const expHeader = Buffer.from([0x0a, 0x0b, 0x00, ...Buffer.from("experiments", "utf8")]);
    const expIdx = buf.indexOf(expHeader);

    const makeByteTag = (name, val) => {
        const nameBuf = Buffer.from(name, "utf8");
        const b = Buffer.alloc(1 + 2 + nameBuf.length + 1);
        b[0] = 0x01; // TAG_Byte
        b.writeUInt16LE(nameBuf.length, 1);
        nameBuf.copy(b, 3);
        b[3 + nameBuf.length] = val;
        return b;
    };

    const injectedTags = Buffer.concat([
        makeByteTag("gametest", 1),
        makeByteTag("experiments_ever_used", 1),
        makeByteTag("saved_with_toggled_experiments", 1)
    ]);

    let newBuf;
    if (expIdx !== -1) {
        const insertPos = expIdx + expHeader.length;
        newBuf = Buffer.concat([buf.subarray(0, insertPos), injectedTags, buf.subarray(insertPos)]);
    } else {
        // Insert a new `experiments` compound right before the final root TAG_End (0x00)
        const endPos = buf.length - 1;
        const fullCompound = Buffer.concat([expHeader, injectedTags, Buffer.from([0x00])]);
        newBuf = Buffer.concat([buf.subarray(0, endPos), fullCompound, buf.subarray(endPos)]);
    }

    // Update the 8-byte Bedrock level.dat header: [version: int32_le, payloadLength: int32_le]
    newBuf.writeInt32LE(newBuf.length - 8, 4);
    fs.writeFileSync(filePath, newBuf);
    console.log("[BDS-Runner] Patched level.dat with Beta APIs (gametest=1) enabled.");
}

function runBdsSession({ stopOnStart = false, runTests = false, timeoutMs = 45000 }) {
    return new Promise((resolve, reject) => {
        const proc = spawn(bdsExe, [], {
            cwd: bdsDir,
            stdio: ["pipe", "pipe", "pipe"]
        });

        const logs = [];
        let started = false;
        let testsSent = false;
        let stopping = false;

        const timer = setTimeout(() => {
            if (!stopping) {
                console.warn("[BDS-Runner] Session timeout reached; sending stop...");
                stopping = true;
                try { proc.stdin.write("stop\r\n"); } catch {}
                setTimeout(() => {
                    try { proc.kill(); } catch {}
                }, 5000);
            }
        }, timeoutMs);

        const onData = (chunk) => {
            const text = chunk.toString("utf8");
            for (const rawLine of text.split(/\r?\n/)) {
                const line = rawLine.trim();
                if (!line) continue;
                logs.push(line);
                console.log(`[BDS] ${line}`);

                if (!started && line.includes("Server started.")) {
                    started = true;
                    if (stopOnStart) {
                        stopping = true;
                        setTimeout(() => {
                            proc.stdin.write("stop\r\n");
                        }, 500);
                    } else if (runTests && !testsSent) {
                        testsSent = true;
                        setTimeout(() => {
                            const testCmds = [
                                "scriptevent ae:test_cmd info",
                                "scriptevent ae:test_cmd help",
                                "scriptevent ae:test_cmd money",
                                "scriptevent ae:test_cmd shopsearch diamond",
                                "scriptevent ae:test_cmd bounties"
                            ];
                            let delay = 0;
                            for (const cmd of testCmds) {
                                setTimeout(() => {
                                    console.log(`[BDS-Runner] >>> ${cmd}`);
                                    proc.stdin.write(`${cmd}\r\n`);
                                }, delay);
                                delay += 600;
                            }
                            setTimeout(() => {
                                stopping = true;
                                console.log("[BDS-Runner] >>> stop");
                                proc.stdin.write("stop\r\n");
                            }, delay + 1500);
                        }, 1500);
                    }
                }
            }
        };

        proc.stdout.on("data", onData);
        proc.stderr.on("data", onData);
        proc.on("error", (err) => {
            clearTimeout(timer);
            reject(err);
        });
        proc.on("close", (code) => {
            clearTimeout(timer);
            resolve({ code, logs, started });
        });
    });
}

async function main() {
    deployPacks();

    if (!fs.existsSync(levelDatPath)) {
        console.log("[BDS-Runner] Initializing world to generate level.dat...");
        await runBdsSession({ stopOnStart: true, timeoutMs: 30000 });
    }

    if (fs.existsSync(levelDatPath)) {
        enableBetaApisInLevelDat(levelDatPath);
    }

    console.log("[BDS-Runner] Launching live BDS 1.26.60 verification session...");
    const result = await runBdsSession({ runTests: true, timeoutMs: 45000 });

    const bootComplete = result.logs.some(l => l.includes("[AethelLib] Boot complete."));
    const nativeRegistrySync = result.logs.some(l => l.includes("[CommandManager] Native C++ Command Registry sync complete"));
    const testSimulations = result.logs.filter(l => l.includes("[TestRunner] Simulation finished.")).length;
    const scriptErrors = result.logs.filter(l =>
        l.includes("[Scripting][error]") ||
        l.includes("SyntaxError") ||
        l.includes("ReferenceError") ||
        l.includes("FAILED_INJECTION")
    );

    console.log("\n=== LIVE BDS 1.26.60 VERIFICATION SUMMARY ===");
    console.log(`Server Started:                 ${result.started}`);
    console.log(`Native C++ Command Registry:    ${nativeRegistrySync}`);
    console.log(`AethelLib Boot Complete:        ${bootComplete}`);
    console.log(`Headless Command Simulations:   ${testSimulations}/5`);
    console.log(`Scripting / Injection Errors:   ${scriptErrors.length}`);
    for (const err of scriptErrors) {
        console.error(`  ERROR: ${err}`);
    }

    if (!result.started || !bootComplete || !nativeRegistrySync || scriptErrors.length > 0) {
        process.exit(1);
    }
}

main().catch((err) => {
    console.error("[BDS-Runner] Fatal error:", err);
    process.exit(1);
});
