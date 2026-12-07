// warehouse.js — 村・不動産まわりを機能ごとに分けたファイル
import * as server from "@minecraft/server";
import { tr, trR } from "../common/bi.js";
import { itemLabel } from "../economy/item-names.js";
import { VILLAGE_RANGE_XZ } from "../common/config.js";
import { getBlockSafe } from "../common/util.js";
import { WAREHOUSE_MATS, rotPos, HOUSE_SIGNS, HOUSE_STAGES, MAT_NAMES } from "./blueprint.js";
import { LOG_TYPES, cycleOf, dayState, ensurePit, logTypeOf, pitBurst, pitDraw, siteOf, whCount, whGive, whGiveStack, whSlots, whTake, whTotalItems } from "./engine.js";
import { bellsOf, villageRecordNear, whCache, whRebuildSet, whSave } from "./store.js";
import { fieldCycle, isPlant } from "./farm.js";
import { onDuty, professionOf } from "./villager.js";
import { reportError } from "../diag/report.js";
import { isBabyV } from "./stock.js";
import { noteError } from "../diag/errors.js";
import { perfWrap } from "../diag/perf.js";

// ---------- 倉庫の自動整理 ----------
// 生産物がバラバラに入って「大発狂」になるので、名前付きの品は触らず、
// 素の品だけを種類ごとにまとめて入れ直す。総量が変わっていて、
// 前回の整理から1分以上空いたときだけ実行する。
const sortSeen = new Map();

export function sortWarehouse(dim, rec) {
    // 箱ごとに中身を数えて、その箱の中でだけ並べ直す。他の箱へは移さない
    // (箱をまたぐ出し入れは、ラージチェストの共有在庫と相性が悪いため)。
    // 名前付きの品は元のマスに残す。
    for (const c of whSlots(dim, rec)) {
        const counts = new Map();
        const namedAt = new Set();
        for (let i = 0; i < c.size; i++) {
            const item = c.getItem(i);
            if (!item) continue;
            if (item.nameTag) { namedAt.add(i); continue; }
            counts.set(item.typeId, (counts.get(item.typeId) ?? 0) + item.amount);
        }
        if (counts.size === 0) continue;
        for (let i = 0; i < c.size; i++) {
            if (!namedAt.has(i)) { try { c.setItem(i, undefined); } catch (e) { noteError("villages/warehouse:sortWarehouse:L31", e); } }
        }
        let idx = 0;
        for (const typeId of [...counts.keys()].sort()) {
            let left = counts.get(typeId);
            let max = 64;
            try { max = new server.ItemStack(typeId, 1).maxAmount || 64; } catch (e) { noteError("villages/warehouse:sortWarehouse:L37", e); }
            while (left > 0) {
                while (idx < c.size && namedAt.has(idx)) idx++;
                if (idx >= c.size) break;
                const n = Math.min(max, left);
                try { c.setItem(idx, new server.ItemStack(typeId, n)); left -= n; } catch (e) { noteError("villages/warehouse:sortWarehouse:L42", e); }
                idx++;
            }
        }
    }
}

export function maybeSortWarehouse(dim, rec) {
    const total = whTotalItems(dim, rec);
    const seen = sortSeen.get(rec.id);
    const now = server.system.currentTick;
    if (seen && seen.total === total) return;
    if (seen && now - seen.tick < 1200) return;
    sortWarehouse(dim, rec);
    sortSeen.set(rec.id, { total: whTotalItems(dim, rec), tick: now });
}

function whTakeAnyLog(dim, rec) {
    for (const t of LOG_TYPES) if (whTake(dim, rec, t, 1)) return true;
    return false;
}

// ---------- 村の掲示板 ----------
// 作者の案: 本ではなく看板を掲示板にする。倉庫のそばに立て看板を置いて
// (保護対象に含める)、見回りのたびに人口・在庫・今日の作物を書き換える。
const SIGN_TYPES = ["minecraft:oak_standing_sign", "minecraft:standing_sign"];

const JP_ITEM = { "minecraft:wheat": "小麦", "minecraft:potato": "ジャガイモ", "minecraft:carrot": "ニンジン", "minecraft:beetroot": "ビーツ", "minecraft:cod": "タラ", "minecraft:salmon": "サケ", "minecraft:kelp": "コンブ", "minecraft:dried_kelp": "海藻" };

export function ensureSign(dim, rec) {
    if (rec.house) return; // 建物の村は壁看板4枚が掲示板(updateBoard 側で書く)
    if (rec.sign) return;
    const anchor = (rec.slots && rec.slots[0]) || rec.blocks[0];
    if (!anchor) return;
    const [ax, ay, az] = anchor;
    for (let r = 1; r <= 3 && !rec.sign; r++) {
        for (let dx = -r; dx <= r && !rec.sign; dx++) {
            for (let dz = -r; dz <= r && !rec.sign; dz++) {
                if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue;
                for (const y of [ay, ay - 1, ay + 1]) {
                    const x = ax + dx, z = az + dz;
                    const cell = getBlockSafe(dim, { x, y, z });
                    const below = getBlockSafe(dim, { x, y: y - 1, z });
                    if (!cell || !below) continue;
                    if (!(cell.typeId === "minecraft:air" || isPlant(cell.typeId))) continue;
                    if (below.typeId === "minecraft:air" || isPlant(below.typeId) || below.typeId.includes("water") || below.typeId.includes("lava")) continue;
                    for (const type of SIGN_TYPES) {
                        try {
                            cell.setPermutation(server.BlockPermutation.resolve(type, { ground_sign_direction: 0 }));
                            rec.sign = [x, y, z];
                            rec.blocks.push([x, y, z, type]);
                            whSave(rec);
                            whRebuildSet();
                            break;
                        } catch (e) { noteError("villages/warehouse:ensureSign:L96", e); }
                    }
                    if (rec.sign) break;
                }
            }
        }
    }
}

function setSignText(b, text) {
    // 失敗を握り潰さない: 看板コンポーネントが取れない時は報告する
    // (実機で掲示板が空白のまま原因不明だったため)。
    try {
        const sign = b.getComponent("minecraft:sign");
        if (!sign || typeof sign.setText !== "function") { reportError("掲示板の看板", new Error(`看板コンポーネントがありません (${b.typeId})`)); return false; }
        if (typeof sign.getText === "function" && sign.getText() === text) return true;
        sign.setText(text);
        return true;
    } catch (e) { reportError("掲示板の書き込み", e); return false; }
}

// 掲示板の4枚目(下右)は「クエスト」の看板。その位置の看板なら、その村の記録を返す(なければ null)。
export function questSignVillage(dimId, loc) {
    for (const rec of whCache.values()) {
        if (rec.dim !== dimId || !rec.house) continue;
        const [dx, dy, dz] = rotPos(HOUSE_SIGNS[3], rec.house.rot);
        if (rec.house.ox + dx === loc.x && rec.house.oy + dy === loc.y && rec.house.oz + dz === loc.z) return rec;
    }
    return null;
}

// 診断用: 掲示板の看板4枚の「期待する位置」と「実際にある物」を返す(読むだけ。書き換えない)
export function signReport(dim, rec, player = null) {
    if (!rec.house) return [tr(player, `建物なし(旧式の看板: ${rec.sign ? rec.sign.join(",") : "なし"})`, `No building (old-style sign: ${rec.sign ? rec.sign.join(",") : "none"})`)];
    const names = [tr(player, "上左(掲示板)", "top-left (board)"), tr(player, "上右(倉庫)", "top-right (warehouse)"), tr(player, "下左(作物・漁)", "bottom-left (crops/fish)"), tr(player, "下右(クエスト)", "bottom-right (quests)")];
    const wantSign = (WAREHOUSE_MATS[rec.mat ?? "birch"] ?? WAREHOUSE_MATS.birch).sign;
    const out = [tr(player, `素材:${rec.mat ?? "birch"} 期待:${wantSign} 向き:${rec.house.rot} 段階:${rec.house.stage ?? 0}/${HOUSE_STAGES}`, `material: ${rec.mat ?? "birch"} expected: ${wantSign} rotation: ${rec.house.rot} stage: ${rec.house.stage ?? 0}/${HOUSE_STAGES}`)];
    for (let i = 0; i < 4; i++) {
        const [dx, dy, dz] = rotPos(HOUSE_SIGNS[i], rec.house.rot);
        const x = rec.house.ox + dx, y = rec.house.oy + dy, z = rec.house.oz + dz;
        const b = getBlockSafe(dim, { x, y, z });
        let comp = "-";
        try { comp = b ? (b.getComponent("minecraft:sign") ? tr(player, "看板あり", "has sign") : tr(player, "看板成分なし", "no sign component")) : tr(player, "未読込", "not loaded"); } catch (e) { comp = tr(player, "例外", "error"); }
        out.push(`${names[i]} (${x},${y},${z}) ${tr(player, "実際", "actual")}:${b ? b.typeId : tr(player, "なし", "none")} / ${comp}`);
    }
    return out;
}

const enItem = (id) => { try { return itemLabel(id, "en"); } catch (e) { return String(id).replace("minecraft:", ""); } };

export function updateBoard(dim, rec, villagers) {
    const ds = dayState(rec);
    if (rec.house) {
        // 建物の壁看板4枚を掲示板にする。読む順は blueprint の
        // HOUSE_SIGNS(上左・上右・下左・下右)。4枚目はクエスト用の枠として
        // 空けてある(クエスト自体は BMH 側の仕組み)。
        const texts = [
            trR(rec, `村の掲示板\n人口 ${villagers.length}人`, `Village Board\nPop. ${villagers.length}`),
            trR(rec, `倉庫\n${whTotalItems(dim, rec)} 個`, `Warehouse\n${whTotalItems(dim, rec)} items`),
            trR(rec, `作物 ${JP_ITEM[ds.crops[0]]}・${JP_ITEM[ds.crops[1]]}\n漁 ${JP_ITEM[ds.fish[0]]}・${JP_ITEM[ds.fish[1]]}`, `Crops ${enItem(ds.crops[0])}, ${enItem(ds.crops[1])}\nFish ${enItem(ds.fish[0])}, ${enItem(ds.fish[1])}`),
            trR(rec, "クエスト\n（タップで開く）", "Quests\n(tap to open)")
        ];
        // 看板の型チェックが原型の birch のまま残っていて、
        // トウヒ/アカシア/砂岩(オーク看板)の村では掲示板が書けなかった。
        const wantSign = (WAREHOUSE_MATS[rec.mat ?? "birch"] ?? WAREHOUSE_MATS.birch).sign;
        let written = 0;
        const found = [];
        for (let i = 0; i < 4; i++) {
            const [dx, dy, dz] = rotPos(HOUSE_SIGNS[i], rec.house.rot);
            const b = getBlockSafe(dim, { x: rec.house.ox + dx, y: rec.house.oy + dy, z: rec.house.oz + dz });
            found.push(b ? b.typeId : "なし");
            // 素材の看板型が合わない時も、壁看板なら書く (型違いで全空白にしない)
            if (!b || (b.typeId !== wantSign && !b.typeId.endsWith("_wall_sign"))) continue;
            if (setSignText(b, texts[i])) written++;
        }
        if (written === 0 && (rec.house.stage ?? 0) >= HOUSE_STAGES) reportError("掲示板", new Error(`看板に書けませんでした (素材:${rec.mat ?? "birch"} 期待:${wantSign} 実際:${found.join(" / ")})`));
        return;
    }
    if (!rec.sign) return;
    const b = getBlockSafe(dim, { x: rec.sign[0], y: rec.sign[1], z: rec.sign[2] });
    if (!b) return;
    const text = trR(rec, ["村の掲示板", `人口 ${villagers.length}人`, `作物 ${JP_ITEM[ds.crops[0]]}・${JP_ITEM[ds.crops[1]]}`, `漁 ${JP_ITEM[ds.fish[0]]}・${JP_ITEM[ds.fish[1]]}`], ["Village Board", `Pop. ${villagers.length}`, `Crops ${enItem(ds.crops[0])}, ${enItem(ds.crops[1])}`, `Fish ${enItem(ds.fish[0])}, ${enItem(ds.fish[1])}`]).join("\n");
    setSignText(b, text);
}

// ---------- 不在中の生産の概算振り込み ----------
export function catchUpProduction(dim, rec, villagers, days) {
    const ds = dayState(rec);
    const site = siteOf(dim, rec);
    const counts = {};
    for (const v of villagers) {
        if (isBabyV(v)) continue;
        const pr = professionOf(v);
        if (pr) counts[pr] = (counts[pr] ?? 0) + 1;
    }
    const PER = 16; // 30秒周期 x 仕事時間 ≒ 1日16回分
    const add = (id, n) => { const m = Math.floor(n); if (id && m > 0) whGive(dim, rec, id, m); };
    if (counts.farmer && site.field.length) for (let i = 0; i < counts.farmer * days; i++) add(ds.crops[i % 2], PER);
    if (counts.fisher && site.water) for (let i = 0; i < counts.fisher * days; i++) add(ds.fish[i % 2], PER);
    if (counts.shepherd && site.jobs.shepherd) { const n = counts.shepherd * days * PER; add("minecraft:white_wool", Math.ceil(n / 3)); add("minecraft:mutton", n / 3); add("minecraft:string", n / 3); }
    if (counts.fletcher && site.logType) add(site.logType, counts.fletcher * days * PER);
    if (counts.leatherworker && site.jobs.leatherworker) add("minecraft:leather", counts.leatherworker * days * PER);
    if (counts.butcher && site.jobs.butcher) { const n = counts.butcher * days * PER; add("minecraft:beef", n / 4); add("minecraft:mutton", n / 4); add("minecraft:cooked_beef", n / 4); add("minecraft:cooked_mutton", n / 4); }
    if (counts.cartographer && site.jobs.cartographer) { const n = counts.cartographer * days * PER; add("minecraft:feather", n / 2); add("minecraft:sugar_cane", n / 2); }
    if (counts.mason) { ensurePit(dim, rec); const draws = Math.min(30 * days * counts.mason, 630); for (let i = 0; i < draws; i++) add(pitDraw(rec), 1); }
}

// ---------- 矢師の夜間変換 ----------
// 原木の1/3を矢にする(原木1本→矢4本)。夕方ルーチンのうち生産分だけを残した
export function fletcherConversion(dim, rec, tod) {
    const ds = dayState(rec);
    if (!ds.fletch && tod >= 12000 && tod <= 13500) {
        ds.fletch = true;
        whSave(rec);
        const lt = logTypeOf(dim, rec);
        const take = lt ? Math.floor(whCount(dim, rec, lt) / 3) : 0;
        if (take > 0 && whTake(dim, rec, lt, take)) whGive(dim, rec, "minecraft:arrow", take * 4);
    }
}

// ---------- 倉庫デバッグコマンド ----------
export function whDebugRec(player) {
    const rec = villageRecordNear(player.dimension, player.location, 48);
    if (!rec) player.sendMessage(tr(player, "§e[BMH 倉庫]§r 近くに登録済みの村(倉庫)がありません", "§e[BMH Warehouse]§r No registered village (warehouse) nearby"));
    return rec;
}

export function whList(player) {
    const rec = whDebugRec(player);
    if (!rec) return;
    const counts = new Map();
    for (const c of whSlots(player.dimension, rec)) {
        for (let i = 0; i < c.size; i++) {
            const item = c.getItem(i);
            if (!item) continue;
            const key = item.typeId + (item.nameTag ? ` 「${item.nameTag}」` : "");
            counts.set(key, (counts.get(key) ?? 0) + item.amount);
        }
    }
    if (counts.size === 0) { player.sendMessage(tr(player, "§e[BMH 倉庫]§r 空です", "§e[BMH Warehouse]§r Empty")); return; }
    const rows = [...counts.entries()].sort((a, b) => b[1] - a[1]);
    player.sendMessage(tr(player, `§e[BMH 倉庫]§r 中身 ${rows.length}種 / 合計 ${whTotalItems(player.dimension, rec)}`, `§e[BMH Warehouse]§r Contents: ${rows.length} kinds / total ${whTotalItems(player.dimension, rec)}`));
    for (const [k, n] of rows.slice(0, 20)) player.sendMessage(`  ${k.replace("minecraft:", "")} x${n}`);
    if (rows.length > 20) player.sendMessage(tr(player, `  ...ほか ${rows.length - 20}種`, `  ...and ${rows.length - 20} more kinds`));
}

export function whAdd(player, args) {
    const rec = whDebugRec(player);
    if (!rec) return;
    const [idRaw, nRaw] = args;
    const typeId = idRaw ? (idRaw.includes(":") ? idRaw : `minecraft:${idRaw}`) : null;
    const n = parseInt(nRaw, 10);
    if (!typeId || !Number.isFinite(n) || n <= 0) { player.sendMessage(tr(player, "§e[BMH 倉庫]§r 使い方: /scriptevent bmh:wh_add <アイテムID> <個数>", "§e[BMH Warehouse]§r Usage: /scriptevent bmh:wh_add <item id> <count>")); return; }
    let max = 64;
    try { max = new server.ItemStack(typeId, 1).maxAmount || 64; } catch (e) { noteError("villages/warehouse:whAdd:L222", e); player.sendMessage(tr(player, `§e[BMH 倉庫]§r アイテムが見つかりません: ${typeId}`, `§e[BMH Warehouse]§r Item not found: ${typeId}`)); return; }
    let left = n, added = 0;
    while (left > 0) {
        const done = whGiveStack(player.dimension, rec, new server.ItemStack(typeId, Math.min(max, left)));
        if (done <= 0) break;
        added += done;
        left -= done;
    }
    player.sendMessage(tr(player, `§e[BMH 倉庫]§r ${typeId.replace("minecraft:", "")} を ${added} 個入れました${added < n ? "(倉庫が満杯です)" : ""}`, `§e[BMH Warehouse]§r Added ${added} x ${typeId.replace("minecraft:", "")}${added < n ? " (the warehouse is full)" : ""}`));
}

export function whTakeCmd(player, args) {
    const rec = whDebugRec(player);
    if (!rec) return;
    const [idRaw, nRaw] = args;
    const typeId = idRaw ? (idRaw.includes(":") ? idRaw : `minecraft:${idRaw}`) : null;
    const n = parseInt(nRaw, 10);
    if (!typeId || !Number.isFinite(n) || n <= 0) { player.sendMessage(tr(player, "§e[BMH 倉庫]§r 使い方: /scriptevent bmh:wh_take <アイテムID> <個数>", "§e[BMH Warehouse]§r Usage: /scriptevent bmh:wh_take <item id> <count>")); return; }
    const had = whCount(player.dimension, rec, typeId);
    if (!whTake(player.dimension, rec, typeId, n)) { player.sendMessage(tr(player, `§e[BMH 倉庫]§r 在庫が足りません(${typeId.replace("minecraft:", "")} の在庫 ${had})`, `§e[BMH Warehouse]§r Not enough stock (${typeId.replace("minecraft:", "")}: ${had} in stock)`)); return; }
    player.sendMessage(tr(player, `§e[BMH 倉庫]§r ${typeId.replace("minecraft:", "")} を ${n} 個取り出しました(残り ${had - n})`, `§e[BMH Warehouse]§r Took ${n} x ${typeId.replace("minecraft:", "")} (${had - n} left)`));
}

export function whClear(player) {
    const rec = whDebugRec(player);
    if (!rec) return;
    let removed = 0;
    for (const c of whSlots(player.dimension, rec)) {
        for (let i = 0; i < c.size; i++) {
            const item = c.getItem(i);
            if (item && !item.nameTag) { removed += item.amount; try { c.setItem(i, undefined); } catch (e) { noteError("villages/warehouse:whClear:L251", e); } }
        }
    }
    player.sendMessage(tr(player, `§e[BMH 倉庫]§r ${removed} 個を空にしました(名前付きの品は残してあります)`, `§e[BMH Warehouse]§r Emptied ${removed} items (named items were kept)`));
}

export function reportVillage(player) {
    const rec = villageRecordNear(player.dimension, player.location, 48);
    if (!rec) { player.sendMessage(tr(player, "§e[BMH 村]§r 近くに登録済みの村(倉庫)がありません", "§e[BMH Village]§r No registered village (warehouse) nearby")); return; }
    const bellLoc = { x: rec.bell[0], y: rec.bell[1], z: rec.bell[2] };
    let villagers = [];
    const seenR = new Set();
    for (const b of bellsOf(rec)) {
        let vs = [];
        try { vs = player.dimension.getEntities({ type: "minecraft:villager_v2", location: { x: b[0], y: b[1], z: b[2] }, maxDistance: 48 }); } catch (e) { noteError("villages/warehouse:reportVillage:L265", e); }
        for (const v of vs) if (!seenR.has(v.id)) { seenR.add(v.id); villagers.push(v); }
    }
    const adults = villagers.filter((v) => !isBabyV(v)).length;
    const ds = dayState(rec);
    const short = (id) => id.replace("minecraft:", "");
    const MAT_EN = { birch: "birch", spruce: "spruce", acacia: "acacia", sandstone: "sandstone" };
    const whKind = tr(player, (rec.house ? `自作・建物 ${rec.house.stage}/${HOUSE_STAGES}段階 素材:${MAT_NAMES[rec.mat ?? "birch"]}` : rec.placed ? "自作" : "既存") + (rec.dormant ? " 休止中" : ""),
        (rec.house ? `built / building stage ${rec.house.stage}/${HOUSE_STAGES}, material: ${MAT_EN[rec.mat ?? "birch"]}` : rec.placed ? "built" : "existing") + (rec.dormant ? " (dormant)" : ""));
    player.sendMessage(tr(player, `§e[BMH 村]§r 鐘 ${bellsOf(rec).length}つ / 人数 ${villagers.length}(大人 ${adults}) / 倉庫 ${whKind} ${(rec.slots ?? rec.blocks).length}マス 保護中 / 品数 ${whTotalItems(player.dimension, rec)}`, `§e[BMH Village]§r Bells ${bellsOf(rec).length} / villagers ${villagers.length} (adults ${adults}) / warehouse ${whKind}, ${(rec.slots ?? rec.blocks).length} blocks protected / items ${whTotalItems(player.dimension, rec)}`));
    player.sendMessage(tr(player, `§e[BMH 村]§r 今日の作物 ${ds.crops.map(short).join("・")} / 漁 ${ds.fish.map(short).join("・")} / 斧 ${ds.axes}/5 / 露天掘り ${rec.pit ? "記録あり" : "未記録"}`, `§e[BMH Village]§r Today's crops ${ds.crops.map(short).join(", ")} / fish ${ds.fish.map(short).join(", ")} / axes ${ds.axes}/5 / open pit ${rec.pit ? "recorded" : "not recorded"}`));
    const blds = siteOf(player.dimension, rec).blds ?? [];
    const fN = blds.filter((b) => b.k === "f").length;
    player.sendMessage(tr(player, `§e[BMH 村]§r 建物 ${blds.length}件 (施設 ${fN} / 民家 ${blds.length - fN}) 不動産価格ベース合計 ${blds.reduce((sum, b) => sum + (b.price || 0), 0)}`, `§e[BMH Village]§r Buildings ${blds.length} (facilities ${fN} / houses ${blds.length - fN}), real-estate base price total ${blds.reduce((sum, b) => sum + (b.price || 0), 0)}`));
    { const st = siteOf(player.dimension, rec); player.sendMessage(tr(player, `§e[BMH 村]§r 資産評価 (40^3セル) ${(st.cells ?? []).length}セル / 合計 ${st.assets ?? 0}点`, `§e[BMH Village]§r Asset valuation (40^3 cells) ${(st.cells ?? []).length} cells / total ${st.assets ?? 0} points`)); } // 
    // 不足の表示: 変換材料と欠員の職業
    const dim = player.dimension;
    const needs = [];
    const profs = new Set(villagers.filter((v) => !isBabyV(v)).map((v) => professionOf(v)));
    if (profs.has("librarian") && (whCount(dim, rec, "minecraft:sugar_cane") < 3 || whCount(dim, rec, "minecraft:leather") < 1)) needs.push(tr(player, "司書の材料(サトウキビ3/革1)", "librarian materials (3 sugar cane / 1 leather)"));
    if (profs.has("toolsmith") && (whCount(dim, rec, "minecraft:coal") < 1 || LOG_TYPES.every((t) => whCount(dim, rec, t) === 0))) needs.push(tr(player, "道具鍛冶の材料(石炭/原木)", "toolsmith materials (coal / logs)"));
    if (profs.has("weaponsmith") && ds.axes < 5 && whCount(dim, rec, "minecraft:iron_ingot") < 3) needs.push(tr(player, "武器鍛冶の材料(鉄3)", "weaponsmith materials (3 iron)"));
    player.sendMessage(needs.length ? tr(player, `§e[BMH 村]§r 不足: ${needs.join(" / ")}`, `§e[BMH Village]§r Missing: ${needs.join(" / ")}`) : tr(player, "§e[BMH 村]§r 不足: なし", "§e[BMH Village]§r Missing: none"));
    const PROF_JP = { farmer: "農民", fisher: "漁師", shepherd: "羊使い", fletcher: "矢師", librarian: "司書", cartographer: "地図職人", cleric: "聖職者", armorer: "鎧鍛冶", weaponsmith: "武器鍛冶", toolsmith: "道具鍛冶", butcher: "肉屋", leatherworker: "革細工", mason: "石工" };
    const missing = Object.keys(PROF_JP).filter((x) => !profs.has(x)).map((x) => tr(player, PROF_JP[x], x));
    if (missing.length) player.sendMessage(tr(player, `§e[BMH 村]§r いない職業: ${missing.join("・")}`, `§e[BMH Village]§r Missing professions: ${missing.join(", ")}`))
}

// このファイルの起動時の処理(購読・定期処理)。main.js が決まった順に呼ぶ。
export function init_warehouse() {

server.system.runInterval(perfWrap("warehouse.tick", () => {
    const prodDone = new Set(); // 
    const siteCache = new Map();
    for (const p of server.world.getPlayers()) {
        let villagers = [];
        try { villagers = p.dimension.getEntities({ type: "minecraft:villager_v2", location: p.location, maxDistance: 48 }); } catch (e) { noteError("villages/warehouse:(コールバック: runInterval):L299", e); }
        for (const v of villagers) {
            if (prodDone.has(v.id)) continue; // 2人の範囲にいる村人を二重に処理しない
            if (!onDuty(v)) continue; // 持ち場モードをやめ、仕事時間+在職で判定
            const rec = villageRecordNear(v.dimension, v.location, VILLAGE_RANGE_XZ); // 走査範囲と揃える
            if (!rec) continue;
            if (rec.detectOnly) continue; // 倉庫がまだ無い村では生産物を預けられない
            prodDone.add(v.id);
            const dim = v.dimension;
            const ds = dayState(rec);
            let site = siteCache.get(rec.id); // 現場がある職だけ生産する
            if (!site) { site = siteOf(dim, rec); siteCache.set(rec.id, site); }
            switch (professionOf(v)) {
                case "farmer":
                    fieldCycle(dim, rec, site, v, ds); // 実ブロックを育てて刈る
                    break;
                case "fisher":
                    if (site.water) whGive(dim, rec, ds.fish[Math.floor(Math.random() * 2)], 2);
                    break;
                case "shepherd":
                    if (site.jobs.shepherd) whGive(dim, rec, cycleOf(v, ["minecraft:white_wool", "minecraft:mutton", "minecraft:string"]), 1);
                    break;
                case "fletcher": {
                    const lt86 = logTypeOf(dim, rec); // 立木が無い村では null(=生産しない)
                    if (lt86) whGive(dim, rec, lt86, 2);
                    break;
                }
                case "leatherworker":
                    if (site.jobs.leatherworker) whGive(dim, rec, "minecraft:leather", 1);
                    break;
                case "butcher": {
                    if (!site.jobs.butcher) break;
                    const raw = Math.random() < 0.5 ? "minecraft:beef" : "minecraft:mutton";
                    whGive(dim, rec, raw, 3);
                    if (whTake(dim, rec, raw, 1)) whGive(dim, rec, raw === "minecraft:beef" ? "minecraft:cooked_beef" : "minecraft:cooked_mutton", 1);
                    break;
                }
                case "librarian": {
                    if (!site.jobs.librarian) break;
                    const cane = whCount(dim, rec, "minecraft:sugar_cane");
                    if (cane >= 3 && whCount(dim, rec, "minecraft:leather") >= 1) {
                        whTake(dim, rec, "minecraft:sugar_cane", 3);
                        whTake(dim, rec, "minecraft:leather", 1);
                        whGive(dim, rec, "minecraft:book", 1);
                    } else if (cane >= 3) {
                        whTake(dim, rec, "minecraft:sugar_cane", 3);
                        whGive(dim, rec, "minecraft:paper", 3);
                    }
                    break;
                }
                case "cartographer": {
                    if (!site.jobs.cartographer) break;
                    whGive(dim, rec, cycleOf(v, ["minecraft:feather", "minecraft:sugar_cane"]), 1);
                    let items = [];
                    try { items = dim.getEntities({ type: "minecraft:item", location: { x: rec.bell[0], y: rec.bell[1], z: rec.bell[2] }, maxDistance: 20 }); } catch (e) { noteError("villages/warehouse:(コールバック: runInterval):L353", e); }
                    let swept = 0;
                    for (const e of items) {
                        if (swept >= 8) break;
                        let st;
                        try { st = e.getComponent("minecraft:item")?.itemStack; } catch (e) { noteError("villages/warehouse:(コールバック: runInterval):L358", e); }
                        if (!st) continue;
                        if (whGive(dim, rec, st.typeId, st.amount) === st.amount) { try { e.remove(); } catch (e) { noteError("villages/warehouse:(コールバック: runInterval):L360", e); } swept++; }
                    }
                    break;
                }
                case "armorer": {
                    let done = !site.jobs.armorer; // 溶鉱炉が無ければ精錬しない(掘りには参加する)
                    if (!done) {
                        for (const [raw, ing] of [["minecraft:raw_iron", "minecraft:iron_ingot"], ["minecraft:raw_copper", "minecraft:copper_ingot"]]) {
                            if (whTake(dim, rec, raw, 1)) { whGive(dim, rec, ing, 1); done = true; break; }
                        }
                    }
                    if (!done) pitBurst(dim, rec, v);
                    break;
                }
                case "toolsmith": {
                    if (site.jobs.toolsmith && whCount(dim, rec, "minecraft:coal") >= 1 && LOG_TYPES.some((t) => whCount(dim, rec, t) >= 1)) {
                        whTake(dim, rec, "minecraft:coal", 1);
                        whTakeAnyLog(dim, rec);
                        const item = cycleOf(v, ["minecraft:shield", "minecraft:torch", "minecraft:iron_pickaxe", "minecraft:iron_shovel"]);
                        whGive(dim, rec, item, item === "minecraft:torch" ? 4 : 1);
                    } else pitBurst(dim, rec, v);
                    break;
                }
                case "weaponsmith": {
                    if (site.jobs.weaponsmith && ds.axes < 5 && whTake(dim, rec, "minecraft:iron_ingot", 3)) {
                        whGive(dim, rec, "minecraft:iron_axe", 1);
                        ds.axes++;
                        whSave(rec);
                    } else pitBurst(dim, rec, v);
                    break;
                }
                case "mason":
                    pitBurst(dim, rec, v);
                    break;
            }
        }
    }
}), 600);
}
