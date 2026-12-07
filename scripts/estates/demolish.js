// estates/demolish.js — 建物を更地に戻す(旧 common/tools.js)。不動産(estate)の解体と、その共通部品。
import * as server from "@minecraft/server";
import { getBlockSafe } from "../common/util.js";
import { CUSTOMS } from "./customs.js";
import { estDestroy } from "./registry.js";
import { askYesNo } from "../common/forms.js";
import { runsForMine, occupantsOf, annihilateRun } from "./dungeon.js";
import { whRebuildSet } from "../villages/store.js";
import { shared } from "../common/state.js";
import { noteError } from "../diag/errors.js";
import { tr, customName } from "../common/bi.js";

export function* demolishGen(dim, e) {
    let n = 0;
    for (let y = e.oy + e.h - 1; y >= e.oy - (e.depth || 0); y--) {
        for (let x = e.ox; x < e.ox + e.w; x++) for (let z = e.oz; z < e.oz + e.d; z++) {
            const b = getBlockSafe(dim, { x, y, z });
            if (b) {
                try { if (b.isWaterlogged) b.setWaterlogged(false); } catch (e) { noteError("estates/demolish:demolishGen:L119", e); }
                try { b.setType("minecraft:air"); } catch (e) { noteError("estates/demolish:demolishGen:L120", e); }
            }
            if (++n % 512 === 0) yield;
        }
    }
}

export const demolishPrompts = new Set();
 // 確認の窓が二重に開くのを防ぐ
export async function confirmDemolish(player, e) {
    if (demolishPrompts.has(player.id)) return;
    demolishPrompts.add(player.id);
    try { await confirmDemolishInner(player, e); } finally { demolishPrompts.delete(player.id); }
}

async function confirmDemolishInner(player, e) {
    const msg = (m) => { try { player.sendMessage(m); } catch (e) { noteError("estates/demolish:msg:L136", e); } };
    const entry = CUSTOMS.find((c) => c.id === e.customId);
    const name = entry ? customName(player, entry) : e.customId;
    const dim = server.world.getDimension(e.dim);
    const mineShape = { dim: e.dim, ox: e.ox, oy: e.oy, oz: e.oz };
    if (e.customId === "custom:mine" && runsForMine(mineShape).some((r) => occupantsOf(r).length > 0)) {
        msg(tr(player, "§e[BMH 鉱山]§r 地下に人がいるため壊せません", "§e[BMH Mine]§r Cannot demolish it while people are underground"));
        return;
    }
    const ok = await askYesNo(player, tr(player, "建物を壊す", "Demolish building"), e.customId === "custom:datacenter" ? tr(player, `「${name}」は規模が大きいため、建物全体を全面的に消します。よろしいですか？`, `"${name}" is large, so the whole building will be wiped out. Proceed?`) : tr(player, `「${name}」を更地に戻します。よろしいですか？`, `"${name}" will be cleared back to bare land. Proceed?`));
    if (ok !== true) return;
    if (e.customId === "custom:mine") for (const r of runsForMine(mineShape)) { try { annihilateRun(r); } catch (e) { noteError("estates/demolish:confirmDemolishInner:L147", e); } }
    shared.activeJobs++;
    const state = { done: false };
    server.system.runJob((function* () { yield* demolishGen(dim, e); state.done = true; })());
    const iv = server.system.runInterval(() => {
        if (!state.done) return;
        server.system.clearRun(iv);
        shared.activeJobs--;
        try {
            const items = dim.getEntities({ type: "minecraft:item", location: { x: e.ox + e.w / 2, y: e.oy + e.h / 2, z: e.oz + e.d / 2 }, maxDistance: Math.max(e.w, e.d) });
            for (const it of items) {
                const l = it.location;
                if (l.x >= e.ox && l.x < e.ox + e.w && l.z >= e.oz && l.z < e.oz + e.d && l.y >= e.oy - (e.depth || 0) - 1 && l.y < e.oy + e.h) { try { it.remove(); } catch (e) { noteError("estates/demolish:(コールバック: runInterval):L159", e); } }
            }
        } catch (e) { noteError("estates/demolish:(コールバック: runInterval):L161", e); }
        estDestroy(e); // 登録は消さず【破棄】にする
        whRebuildSet();
        msg(tr(player, `§e[BMH]§r 「${name}」を更地に戻しました (登録は【破棄】として残します)`, `§e[BMH]§r "${name}" was cleared (its record stays as [Discarded])`));
    }, 10);
}
