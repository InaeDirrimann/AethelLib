/**
 * Claim UI — View and manage land claims
 */

import { Kernel } from "../../core/Kernel.js"
import { UIUtils } from "../../ui-kit/UIUtils.js"
import { PERMISSIONS } from "./ClaimService.js"
import { SpatialCache } from "./SpatialCache.js"
import { PlayerUtils } from "../../utils/PlayerUtils.js"

const PERMISSION_PRESETS = [
    { label: "Build & Interact (All)", value: PERMISSIONS.BUILD | PERMISSIONS.CONTAINERS | PERMISSIONS.SWITCH },
    { label: "Containers & Switch", value: PERMISSIONS.CONTAINERS | PERMISSIONS.SWITCH },
    { label: "Build Only", value: PERMISSIONS.BUILD },
    { label: "Switch / Doors Only", value: PERMISSIONS.SWITCH }
]

/**
 * Show claim management UI
 * @param {import("@minecraft/server").Player} player
 */
export async function showClaimUI(player) {
    const ClaimStore = Kernel.get("claimStore")
    const claims = ClaimStore ? ClaimStore.getPlayerClaims(player.id) : []

    const form = new Kernel.ActionFormData()
        .title("\u00A7b\u00A7lYour Claims")
        .body(claims.length > 0
            ? `\u00A77You have \u00A7e${claims.length}\u00A77 claim(s).\n\u00A77Select a claim to manage trusted players or unclaim.`
            : "\u00A77You have no claims.\n\u00A77Stand in a chunk and use \u00A7e/ae:claim create\u00A77 to claim it.")

    form.button("\u00A7cBACK", "textures/ui/refresh")

    for (const claim of claims) {
        form.button(`\u00A7b${claim.chunkKey}\n\u00A77Trusted: ${Object.keys(claim.trusted || {}).length}`)
    }

    const response = await UIUtils.showForm(player, form)
    if (response.canceled) return

    if (response.selection === 0) {
        const { showMainGUI } = await import("../../ui-kit/MainGUI.js")
        await showMainGUI(player)
        return
    }

    const selectedClaim = claims[response.selection - 1]
    if (selectedClaim) {
        await showClaimDetailUI(player, selectedClaim)
    }
}

async function showClaimDetailUI(player, claim) {
    const ClaimStore = Kernel.get("claimStore")
    const freshClaim = ClaimStore?.getClaim(claim.chunkKey)
    if (!freshClaim) {
        player.sendMessage("\u00A7c\u00A7l» \u00A77This claim no longer exists.")
        return showClaimUI(player)
    }

    const trustedIds = Object.keys(freshClaim.trusted || {})
    const trustedNames = trustedIds.map(id => PlayerUtils.getNameById(id) || id)

    const form = new Kernel.ActionFormData()
        .title(`\u00A7b\u00A7lClaim: ${claim.chunkKey}`)
        .body(
            `\u00A77Chunk: \u00A7f${claim.chunkKey}\n` +
            `\u00A77Trusted Players (${trustedNames.length}): \u00A7e${trustedNames.length > 0 ? trustedNames.join(", ") : "None"}`
        )
        .button("\u00A7a\u00A7lTrust Player\n\u00A78Grant chunk access to a player", "textures/ui/plus")
        .button("\u00A7e\u00A7lUntrust Player\n\u00A78Revoke player access", "textures/ui/minus")
        .button("\u00A74\u00A7lUnclaim Chunk\n\u00A78Release this land claim", "textures/ui/cancel")
        .button("\u00A7cBACK", "textures/ui/refresh")

    const res = await UIUtils.showForm(player, form)
    if (res.canceled) return

    switch (res.selection) {
        case 0:
            return showTrustPlayerUI(player, { ...freshClaim, chunkKey: claim.chunkKey })
        case 1:
            return showUntrustPlayerUI(player, { ...freshClaim, chunkKey: claim.chunkKey })
        case 2:
            return showUnclaimConfirmUI(player, { ...freshClaim, chunkKey: claim.chunkKey })
        case 3:
            return showClaimUI(player)
    }
}

async function showTrustPlayerUI(player, claim) {
    const onlineOthers = Kernel.world.getAllPlayers().filter(p => p.isValid && p.id !== player.id)
    if (onlineOthers.length === 0) {
        player.sendMessage("\u00A7c\u00A7l» \u00A77No other players are currently online to trust.")
        return showClaimDetailUI(player, claim)
    }

    const playerNames = onlineOthers.map(p => p.name)
    const permLabels = PERMISSION_PRESETS.map(p => p.label)

    const form = new Kernel.ModalFormData()
        .title(`\u00A7aTrust Player: ${claim.chunkKey}`)
        .dropdown("Select Player:", playerNames, { defaultValueIndex: 0 })
        .dropdown("Permission Level:", permLabels, { defaultValueIndex: 0 })

    const res = await UIUtils.showForm(player, form)
    if (res.canceled) return showClaimDetailUI(player, claim)

    const target = onlineOthers[res.formValues[0]]
    const preset = PERMISSION_PRESETS[res.formValues[1]] || PERMISSION_PRESETS[0]
    if (!target) return showClaimDetailUI(player, claim)

    const ClaimStore = Kernel.get("claimStore")
    if (ClaimStore) {
        ClaimStore.addTrusted(claim.chunkKey, player.id, target.id, preset.value)
        SpatialCache.invalidateChunk(claim.chunkKey)
        SpatialCache.invalidate(target.id)
        player.sendMessage(`\u00A7a\u00A7l» \u00A7fTrusted \u00A7e${target.name} \u00A7fon \u00A7b${claim.chunkKey} \u00A77(${preset.label}).`)
    }
    return showClaimDetailUI(player, claim)
}

async function showUntrustPlayerUI(player, claim) {
    const trustedIds = Object.keys(claim.trusted || {})
    if (trustedIds.length === 0) {
        player.sendMessage("\u00A7c\u00A7l» \u00A77No trusted players on this claim.")
        return showClaimDetailUI(player, claim)
    }

    const form = new Kernel.ActionFormData()
        .title(`\u00A7eUntrust Player: ${claim.chunkKey}`)
        .body("\u00A77Select a player to remove from this claim:")

    for (const id of trustedIds) {
        const name = PlayerUtils.getNameById(id) || id
        form.button(`\u00A7e${name}\n\u00A78Click to untrust`, "textures/items/totem")
    }
    form.button("\u00A7cBACK", "textures/ui/refresh")

    const res = await UIUtils.showForm(player, form)
    if (res.canceled || res.selection === trustedIds.length) {
        return showClaimDetailUI(player, claim)
    }

    const targetId = trustedIds[res.selection]
    const targetName = PlayerUtils.getNameById(targetId) || targetId
    const ClaimStore = Kernel.get("claimStore")
    if (ClaimStore) {
        ClaimStore.removeTrusted(claim.chunkKey, targetId)
        SpatialCache.invalidateChunk(claim.chunkKey)
        SpatialCache.invalidate(targetId)
        player.sendMessage(`\u00A7a\u00A7l» \u00A7fRemoved \u00A7e${targetName} \u00A7ffrom \u00A7b${claim.chunkKey}\u00A7f.`)
    }
    return showClaimDetailUI(player, claim)
}

async function showUnclaimConfirmUI(player, claim) {
    const confirm = new Kernel.MessageFormData()
        .title("\u00A74Unclaim Chunk?")
        .body(`\u00A77Are you sure you want to unclaim \u00A7b${claim.chunkKey}\u00A77?\n\u00A7cAnyone will be able to build here.`)
        .button1("\u00A7cYes, Unclaim")
        .button2("\u00A7aNo, Keep Claim")

    const res = await UIUtils.showForm(player, confirm)
    if (res.canceled || res.selection !== 0) {
        return showClaimDetailUI(player, claim)
    }

    const ClaimStore = Kernel.get("claimStore")
    if (ClaimStore) {
        ClaimStore.removeClaim(claim.chunkKey)
        SpatialCache.invalidateChunk(claim.chunkKey)
        SpatialCache.invalidate(player.id)
        player.sendMessage(`\u00A7a\u00A7l» \u00A7fUnclaimed \u00A7b${claim.chunkKey}\u00A7f.`)
    }
    return showClaimUI(player)
}
