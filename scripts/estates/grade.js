import { tr } from "../common/bi.js";
// grade.js — 村・不動産まわりを機能ごとに分けたファイル
import * as server from "@minecraft/server";
import { getBlockSafe } from "../common/util.js";
import { permToData } from "../common/util.js";
import { structCache, structRegLoad, structDestroy } from "./structs.js";
import { findOriginBone } from "./origin.js";
import { reportError } from "../diag/report.js";
import { estCache, estDestroy, estLive, estLoad } from "./registry.js";
import { gauge } from "./mine.js";
import { whRebuildSet } from "../villages/store.js";
import { shared } from "../common/state.js";
import { noteError } from "../diag/errors.js";
import { prefOn } from "../common/prefs.js";


// ---------- 整地 (Village Library v055 の移植) ----------
// 骨ブロックを北西の角・地面の高さとして 40x40x40 を空にし、床 (原点の1つ下) を
// 石は石のまま、それ以外は土に均す。範囲内の鉱石と原木は回収して近くのチェストへ
// (無ければ北西の角に置く)。範囲に重なる登録済みの制作物は先に登録を消す。
// お金の門は BMH 側 (整地 = 時間を買う)。整地は実行と結果の公開 (rvb:last_grade) だけ。
// 整地の取り消しは無い (でブラシのアンドゥを廃止したため)。
const GRADE_SIZE = 40;

const GRADE_HARVEST = {
    "minecraft:coal_ore": ["minecraft:coal", 1], "minecraft:deepslate_coal_ore": ["minecraft:coal", 1],
    "minecraft:iron_ore": ["minecraft:raw_iron", 1], "minecraft:deepslate_iron_ore": ["minecraft:raw_iron", 1],
    "minecraft:gold_ore": ["minecraft:raw_gold", 1], "minecraft:deepslate_gold_ore": ["minecraft:raw_gold", 1],
    "minecraft:nether_gold_ore": ["minecraft:gold_nugget", 2],
    "minecraft:copper_ore": ["minecraft:raw_copper", 2], "minecraft:deepslate_copper_ore": ["minecraft:raw_copper", 2],
    "minecraft:diamond_ore": ["minecraft:diamond", 1], "minecraft:deepslate_diamond_ore": ["minecraft:diamond", 1],
    "minecraft:emerald_ore": ["minecraft:emerald", 1], "minecraft:deepslate_emerald_ore": ["minecraft:emerald", 1],
    "minecraft:lapis_ore": ["minecraft:lapis_lazuli", 4], "minecraft:deepslate_lapis_ore": ["minecraft:lapis_lazuli", 4],
    "minecraft:redstone_ore": ["minecraft:redstone", 4], "minecraft:deepslate_redstone_ore": ["minecraft:redstone", 4],
    "minecraft:nether_quartz_ore": ["minecraft:quartz", 1],
    "minecraft:ancient_debris": ["minecraft:ancient_debris", 1],
};

function* gradeGen(dim, o, tally, cells, prog) {
    let n = 0;
    for (let x = 0; x < GRADE_SIZE; x++) for (let z = 0; z < GRADE_SIZE; z++) {
        for (let y = GRADE_SIZE - 1; y >= 0; y--) {
            const pos = { x: o.x + x, y: o.y + y, z: o.z + z };
            const b = getBlockSafe(dim, pos);
            if (!b || b.isAir) continue;
            const t = b.typeId;
            const hv = GRADE_HARVEST[t];
            if (hv) tally[hv[0]] = (tally[hv[0]] || 0) + hv[1];
            else if (t.endsWith("_log") || t.endsWith("_wood") || t.endsWith("_stem") || t.endsWith("_hyphae")) tally[t] = (tally[t] || 0) + 1;
            if (cells) cells.push([pos.x, pos.y, pos.z, permToData(b.permutation)]);
            try { if (b.isWaterlogged) b.setWaterlogged(false); } catch (e) { noteError("estates/grade:gradeGen:L46", e); }
            try { b.setType("minecraft:air"); } catch (e) { noteError("estates/grade:gradeGen:L48", e); tally.__failed = (tally.__failed || 0) + 1; }
        }
        const fb = getBlockSafe(dim, { x: o.x + x, y: o.y - 1, z: o.z + z });
        // 底は全面を敷く: 空気のマスも土で埋める (ライブラリの元仕様。ここを空けると
        // 自然地形の凹みがそのまま穴ぼこになる — で実機の指摘を受けて修正)
        if (fb && fb.typeId !== "minecraft:bedrock" && fb.typeId !== "minecraft:stone" && fb.typeId !== "minecraft:dirt") {
            if (cells) cells.push([o.x + x, o.y - 1, o.z + z, permToData(fb.permutation)]);
            try { fb.setType("minecraft:dirt"); } catch (e) { noteError("estates/grade:gradeGen:L54", e); }
        }
        if (++n % 40 === 0) { if (prog) prog.done += 1640; yield; }
    }
    // 最後に、流れ込んだ液体を掃除する (ライブラリの元仕様の 4 手目)
    for (let x = 0; x < GRADE_SIZE; x++) for (let z = 0; z < GRADE_SIZE; z++) {
        for (let y = GRADE_SIZE - 1; y >= 0; y--) {
            const b = getBlockSafe(dim, { x: o.x + x, y: o.y + y, z: o.z + z });
            if (!b) continue;
            const t = b.typeId;
            if (t === "minecraft:water" || t === "minecraft:flowing_water" || t === "minecraft:lava" || t === "minecraft:flowing_lava") {
                try { b.setType("minecraft:air"); } catch (e) { noteError("estates/grade:gradeGen:L65", e); }
            }
        }
        if (++n % 40 === 0) { if (prog) prog.done += 1600; yield; }
    }
}

export function gradeRequest(player, message) {
    const msg = (m) => { if (player) { try { player.sendMessage(m); } catch (e) { noteError("estates/grade:msg:L73", e); } } };
    const done = (o) => { try { server.world.setDynamicProperty("rvb:last_grade", JSON.stringify(o)); } catch (e) { noteError("estates/grade:done:L74", e); } };
    let dim = player ? player.dimension : null;
    let at = null;
    const raw = (message || "").trim();
    if (raw.startsWith("{")) {
        try {
            const req = JSON.parse(raw);
            if (Array.isArray(req.at)) at = req.at;
            if (req.dim) dim = server.world.getDimension(req.dim);
        } catch (e) { noteError("estates/grade:gradeRequest:L83", e); }
    }
    if (!dim) { done({ ok: false, reason: "no dimension" }); return; }
    let o;
    if (at) o = { x: at[0], y: at[1], z: at[2] };
    else if (player) {
        const bone = findOriginBone(dim, player.location);
        if (!bone) { msg(tr(player, "§e[BMH 整地]§r 近くに骨ブロック (原点) がありません", "§e[BMH Levelling]§r No bone block (origin) nearby")); done({ ok: false, reason: "no bone block" }); return; }
        o = bone;
    } else { done({ ok: false, reason: "at is required" }); return; }
    // 範囲内の人とモブを外へ押し出す
    try {
        const ents = dim.getEntities({ location: { x: o.x + 20, y: o.y + 20, z: o.z + 20 }, maxDistance: 34 });
        for (const e of ents) {
            const l = e.location;
            if (l.x >= o.x && l.x < o.x + GRADE_SIZE && l.y >= o.y && l.y < o.y + GRADE_SIZE && l.z >= o.z && l.z < o.z + GRADE_SIZE) {
                try { e.teleport({ x: o.x - 2.5, y: o.y + 1, z: l.z }); } catch (e) { noteError("estates/grade:gradeRequest:L99", e); }
            }
        }
    } catch (e) { noteError("estates/grade:gradeRequest:L102", e); }
    // 重なる登録済みの制作物は先に【破棄】にする (保護も解ける。登録は消さない)
    estLoad();
    for (const e of [...estCache.values()]) {
        if (e.dim !== dim.id || !estLive(e)) continue;
        if (e.ox < o.x + GRADE_SIZE && e.ox + e.w > o.x && e.oz < o.z + GRADE_SIZE && e.oz + e.d > o.z && e.oy + e.h > o.y - 1 && e.oy - (e.depth || 0) < o.y + GRADE_SIZE) estDestroy(e);
    }
    structRegLoad();
    for (const s of [...structCache]) {
        if (s.dim !== dim.id || s.status === "destroyed") continue;
        if (s.ox < o.x + GRADE_SIZE && s.ox + s.w > o.x && s.oz < o.z + GRADE_SIZE && s.oz + s.d > o.z && s.oy + s.h > o.y - 1 && s.oy < o.y + GRADE_SIZE) structDestroy(s);
    }
    const tally = {};
    const state = { done: false };
    shared.activeJobs++;
    try { dim.runCommand(`tickingarea add ${o.x} ${o.y - 1} ${o.z} ${o.x + GRADE_SIZE - 1} ${o.y + GRADE_SIZE - 1} ${o.z + GRADE_SIZE - 1} rvb_grade false`); } catch (e) { noteError("estates/grade:gradeRequest:L117", e); }
    const prog = { done: 0, total: 129600 };
    server.system.runJob((function* () { yield* gradeGen(dim, o, tally, null, prog); state.done = true; })());
    const iv = server.system.runInterval(() => {
        if (!state.done) {
            if (player) { const pct = Math.max(0, Math.min(100, Math.floor(prog.done * 100 / prog.total))); try { if (prefOn(player, "progress")) player.onScreenDisplay.setActionBar(tr(player, `§e「整地」をしています… ${gauge(pct)} ${pct}%`, `§eLevelling the ground... ${gauge(pct)} ${pct}%`)); } catch (e) { noteError("estates/grade:(コールバック: runInterval):L122", e); } }
            return;
        }
        if (player) { try { player.onScreenDisplay.setActionBar(""); } catch (e) { noteError("estates/grade:(コールバック: runInterval):L125", e); } }
        server.system.clearRun(iv);
        whRebuildSet();
        // 回収物を近くのチェストへ (無ければ北西の角にチェストを置く)
        let chest = null;
        outer:
        for (let dx = -8; dx <= GRADE_SIZE + 8; dx++) for (let dz = -8; dz <= GRADE_SIZE + 8; dz++) {
            if (dx >= 0 && dx < GRADE_SIZE && dz >= 0 && dz < GRADE_SIZE) continue;
            for (let dy = -2; dy <= 4; dy++) {
                const b = getBlockSafe(dim, { x: o.x + dx, y: o.y + dy, z: o.z + dz });
                if (b && (b.typeId === "minecraft:chest" || b.typeId === "minecraft:trapped_chest")) { chest = b; break outer; }
            }
        }
        if (!chest) {
            const cb = getBlockSafe(dim, { x: o.x, y: o.y, z: o.z });
            if (cb) { try { cb.setType("minecraft:chest"); chest = cb; } catch (e) { noteError("estates/grade:(コールバック: runInterval):L140", e); } }
        }
        let delivered = 0;
        if (chest) {
            let inv;
            try { inv = chest.getComponent("minecraft:inventory")?.container; } catch (e) { noteError("estates/grade:(コールバック: runInterval):L145", e); }
            if (inv) {
                for (const id in tally) {
                    let rest = tally[id];
                    try {
                        const left = inv.addItem(new server.ItemStack(id, rest));
                        rest = left ? left.amount : 0;
                    } catch (e) { noteError("estates/grade:(コールバック: runInterval):L152", e); }
                    delivered += tally[id] - rest;
                    if (rest > 0) { try { dim.spawnItem(new server.ItemStack(id, rest), chest.location); } catch (e) { noteError("estates/grade:(コールバック: runInterval):L154", e); } }
                }
            }
        }
        const failedCells = tally.__failed || 0;
        delete tally.__failed;
        if (failedCells > 0) reportError("整地", new Error(`${failedCells} セルの消去に失敗しました`));
        shared.activeJobs--;
        try { dim.runCommand("tickingarea remove rvb_grade"); } catch (e) { noteError("estates/grade:(コールバック: runInterval):L162", e); }
        done({ ok: true, at: [o.x, o.y, o.z], harvest: tally, failedCells });
        msg(tr(player, `§e[BMH 整地]§r 整地が終わりました (回収 ${delivered} 個をチェストへ)`, `§e[BMH Levelling]§r Levelling finished (${delivered} items collected into the chest)`));
    }, 10);
}
