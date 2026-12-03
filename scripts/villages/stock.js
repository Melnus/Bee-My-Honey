// stock.js — 村の倉庫(倉庫の建物 + 村の範囲のチェスト)の在庫と、倉庫からの引き出し
import * as server from "@minecraft/server";
import { whCache, whLoad, whSave } from "./villages.js";
import { whCount, whSlots, whTake } from "./engine.js";
import { VILLAGE_RANGE_XZ, VILLAGE_RANGE_Y } from "../common/config.js";
import { noteError } from "../diag/errors.js";

// ---------- 村の資産: 倉庫の建物の近くのチェスト ----------
// 統合後の仕様(作者, 2026-11-27): 倉庫を建てたら、村の範囲(common/config.js の VILLAGE_RANGE: 水平±80 / 高さ±40)にあるチェストも村の資産として数え、
// 中身を取引所に出せる。シュルカーボックスはプレイヤーのものかもしれないので数えない(チェスト・トラップチェスト・樽だけ)。
// 位置は走査して rec.near に覚える(読み込まれていない所は前回の値のまま)。
const NEAR_MAX = 400, NEAR_EVERY = 20 * 60 * 3;

const NEAR_TYPES = ["minecraft:chest", "minecraft:trapped_chest", "minecraft:barrel"];

let nearScanning = false;

function scanNearChests(dim, rec) {
    if (nearScanning || !rec.bell) return;
    const tick = server.system.currentTick;
    if (rec.nearTick != null && tick - rec.nearTick < NEAR_EVERY) return;
    rec.nearTick = tick;
    nearScanning = true;
    const [bx, by, bz] = rec.bell;
    let yMin = -64, yMax = 320;
    try { yMin = dim.heightRange.min; yMax = dim.heightRange.max - 1; } catch (e) { noteError("villages/stock:scanNearChests:L24", e); }
    const y0 = Math.max(yMin, by - VILLAGE_RANGE_Y), y1 = Math.min(yMax, by + VILLAGE_RANGE_Y);
    server.system.runJob((function* () {
        const found = [];
        let complete = true;
        try {
            for (let x = bx - VILLAGE_RANGE_XZ; x <= bx + VILLAGE_RANGE_XZ; x += 32) for (let z = bz - VILLAGE_RANGE_XZ; z <= bz + VILLAGE_RANGE_XZ; z += 32) {
                const x2 = Math.min(x + 31, bx + VILLAGE_RANGE_XZ), z2 = Math.min(z + 31, bz + VILLAGE_RANGE_XZ);
                try {
                    const vol = new server.BlockVolume({ x, y: y0, z }, { x: x2, y: y1, z: z2 });
                    const lst = dim.getBlocks(vol, { includeTypes: NEAR_TYPES }, false);
                    for (const p of lst.getBlockLocationIterator()) found.push([p.x, p.y, p.z]);
                } catch (e) { noteError("villages/stock:(コールバック: ?):L37", e); complete = false; } // 読み込まれていない区画は飛ばす
                yield;
            }
        } finally { nearScanning = false; }
        if (complete || found.length) {
            found.sort((a, b) => (Math.abs(a[0] - bx) + Math.abs(a[2] - bz)) - (Math.abs(b[0] - bx) + Math.abs(b[2] - bz)));
            rec.near = found.slice(0, NEAR_MAX);
            try { whSave(rec); } catch (e) { noteError("villages/stock:(コールバック: ?):L43", e); }
        }
    })());
}

// 倉庫の建物のコンテナ + 近くのチェストを1つの見え方にする(保存はしない写し)。whSlots は rec.slots を優先して使う。
function villageView(rec) {
    const base = (rec.slots && rec.slots.length ? rec.slots : rec.blocks) ?? [];
    const seen = new Set(base.map((p) => p.join(",")));
    const extra = (rec.near ?? []).filter((p) => !seen.has(p.join(",")));
    return { ...rec, slots: [...base, ...extra] };
}


export function villageStockOf(dim, rec) {
    try { scanNearChests(dim, rec); } catch (e) { noteError("villages/stock:villageStockOf:L58", e); }
    const view = villageView(rec);
    let containers = [];
    try { containers = whSlots(dim, view); } catch (e) { noteError("villages/stock:villageStockOf:L61", e); }
    if (!containers.length) return { stock: rec.stockCache ?? {}, stockDay: rec.stockDay ?? null }; // 読み込まれていない: 最後に数えた値
    const tally = {};
    for (const c of containers) { for (let i = 0; i < c.size; i++) { const it = c.getItem(i); if (it) tally[it.typeId] = (tally[it.typeId] || 0) + it.amount; } }
    const kinds = Object.keys(tally).sort((a, b) => tally[b] - tally[a]).slice(0, 64); // DP の上限対策に種類は64まで
    const stock = {}; for (const k of kinds) stock[k] = tally[k];
    let day = null; try { day = server.world.getDay(); } catch (e) { noteError("villages/stock:villageStockOf:L67", e); }
    if (JSON.stringify(stock) !== JSON.stringify(rec.stockCache ?? {})) { rec.stockCache = stock; rec.stockDay = day; try { whSave(rec); } catch (e) { noteError("villages/stock:villageStockOf:L68", e); } }
    return { stock, stockDay: rec.stockDay ?? day };
}

// 村の倉庫からの引き出し (BMH の村の出荷用)。書き込みは村側だけが行う。同じ tick の中で結果を返す。
// 結果: { ok, taken: {品: 数}, reason }  reason は "" / "no village warehouse" / "bad dimension" / "unloaded" / "insufficient"
export function takeFromVillage(villageId, items) {
    whLoad();
    const rec = whCache.get(villageId);
    if (!rec || !rec.placed) return { ok: false, taken: {}, reason: "no village warehouse" };
    let dim; try { dim = server.world.getDimension(rec.dim); } catch (e) { noteError("villages/stock:takeFromVillage:L79", e); return { ok: false, taken: {}, reason: "bad dimension" }; }
    const view = villageView(rec); // 倉庫 + 近くのチェスト(取り出しは建物のコンテナが先、あとから近くのチェスト)
    let containers = []; try { containers = whSlots(dim, view); } catch (e) { noteError("villages/stock:takeFromVillage:L80", e); }
    if (!containers.length) return { ok: false, taken: {}, reason: "unloaded" };
    const taken = {};
    for (const id in items) {
        const want = Math.floor(items[id]) || 0;
        if (want <= 0) continue;
        const n = Math.min(whCount(dim, view, id), want);
        if (n > 0 && whTake(dim, view, id, n)) taken[id] = n;
    }
    try { villageStockOf(dim, rec); } catch (e) { noteError("villages/stock:takeFromVillage:L89", e); }
    const ok = Object.keys(taken).length > 0;
    return { ok, taken, reason: ok ? "" : "insufficient" };
}


export function isBabyV(v) { try { return !!v.getComponent("minecraft:is_baby"); } catch (e) { noteError("villages/stock:isBabyV:L96", e); return false; } }
