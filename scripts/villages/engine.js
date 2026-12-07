// engine.js — 村・不動産まわりを機能ごとに分けたファイル
import * as server from "@minecraft/server";
import { VILLAGE_RANGE_XZ, VILLAGE_RANGE_Y } from "../common/config.js";
import { getBlockSafe, groundY } from "../common/util.js";
import { whSave } from "./store.js";
import { estCache, estLoad, estLive } from "../estates/registry.js";
import { noteError } from "../diag/errors.js";
import { perfTime } from "../diag/perf.js";

// ---------- 職業エンジン ----------
// 作者の職業仕様(2026-11-09)。生産・変換は全部「台帳とチェストの出し入れ」で
// 処理し、ブロックは動かさない。露天掘りも初回だけ地層をスキャンして記録し、
// あとは記録からのランダム生成。だから人数が増えても重くならない。
// 職業は variant で読む(上の PROF_BY_VARIANT)。村ごとの日次状態は倉庫レコード
// の ds に持つ(今日の作物2種・漁2種・斧の本数・本・食事・繁殖・掘り回数)。
export function whSlots(dim, rec) {
    // ラージチェストは2マスで1つの中身を共有する。両半分から数えると
    // 全ての品が二重に数えられてしまう(の増殖バグの原因)ため、
    // 容量が27を超えるコンテナ同士が隣り合っていたら片方だけを使う。
    const pts = (rec.slots && rec.slots.length ? rec.slots : rec.blocks) ?? [];
    const found = [];
    for (const [x, y, z] of pts) {
        const b = getBlockSafe(dim, { x, y, z });
        if (!b) continue;
        let c;
        try { c = b.getComponent("minecraft:inventory")?.container; } catch (e) { noteError("villages/engine:whSlots:L23", e); }
        if (c && !found.some((f) => f.c === c)) found.push({ x, y, z, c });
    }
    const out = [];
    const skip = new Set();
    for (let i = 0; i < found.length; i++) {
        if (skip.has(i)) continue;
        const a = found[i];
        out.push(a.c);
        if (a.c.size > 27) {
            for (let j = i + 1; j < found.length; j++) {
                const o = found[j];
                if (o.c.size > 27 && Math.abs(o.x - a.x) + Math.abs(o.y - a.y) + Math.abs(o.z - a.z) === 1) skip.add(j);
            }
        }
    }
    return out;
}

export function whGiveStack(dim, rec, stack) {
    // 渡されたスタック自体を入れる(名前や説明文などのカスタム情報を落とさない)
    let cur = stack;
    for (const c of whSlots(dim, rec)) {
        if (!cur || cur.amount <= 0) break;
        try { cur = c.addItem(cur); } catch (e) { noteError("villages/engine:whGiveStack:L48", e); continue; }
    }
    return stack.amount - (cur ? cur.amount : 0);
}

export function whGive(dim, rec, typeId, n) {
    return whGiveStack(dim, rec, new server.ItemStack(typeId, n));
}

export function whCount(dim, rec, typeId) {
    let total = 0;
    for (const c of whSlots(dim, rec)) {
        for (let i = 0; i < c.size; i++) {
            const it = c.getItem(i);
            if (it && it.typeId === typeId) total += it.amount;
        }
    }
    return total;
}

export function whTotalItems(dim, rec) {
    let total = 0;
    for (const c of whSlots(dim, rec)) {
        for (let i = 0; i < c.size; i++) {
            const it = c.getItem(i);
            if (it) total += it.amount;
        }
    }
    return total;
}

export function whTake(dim, rec, typeId, n) {
    if (whCount(dim, rec, typeId) < n) return false;
    let left = n;
    for (const c of whSlots(dim, rec)) {
        for (let i = 0; i < c.size && left > 0; i++) {
            const it = c.getItem(i);
            if (!it || it.typeId !== typeId) continue;
            const take = Math.min(it.amount, left);
            if (take === it.amount) { try { c.setItem(i, undefined); } catch (e) { noteError("villages/engine:whTake:L86", e); } }
            else { it.amount -= take; try { c.setItem(i, it); } catch (e) { noteError("villages/engine:whTake:L87", e); } }
            left -= take;
        }
        if (left <= 0) break;
    }
    return left <= 0;
}

const CROP_KINDS = ["minecraft:wheat", "minecraft:potato", "minecraft:carrot", "minecraft:beetroot"];

const FISH_KINDS = ["minecraft:cod", "minecraft:salmon", "minecraft:kelp", "minecraft:dried_kelp"];

export const LOG_TYPES = ["minecraft:oak_log", "minecraft:spruce_log", "minecraft:birch_log", "minecraft:jungle_log", "minecraft:acacia_log", "minecraft:dark_oak_log", "minecraft:mangrove_log", "minecraft:cherry_log", "minecraft:pale_oak_log"];

function pick2(arr) {
    const a = [...arr];
    const out = [];
    while (out.length < 2) out.push(a.splice(Math.floor(Math.random() * a.length), 1)[0]);
    return out;
}

export function dayState(rec) {
    let day = 0;
    try { day = server.world.getDay(); } catch (e) { noteError("villages/engine:dayState:L110", e); }
    if (!rec.ds || rec.ds.day !== day) {
        rec.ds = { day, crops: pick2(CROP_KINDS), fish: pick2(FISH_KINDS), axes: 0, book: false, fed: false, bred: false, fletch: false, bursts: {}, farmChains: {} };
        whSave(rec);
    }
    return rec.ds;
}

// ---------- 村の現場スキャン ----------
// 生産は「現場がある村」でだけ起きる。鐘の周囲を1日1回走査して、職業ブロック・
// 耕地・水辺・立木の有無と位置を記録する(生産ゲートと演出マーカーの両方が使う)。
const JOB_BLOCK_OF = { farmer: "minecraft:composter", fisher: "minecraft:barrel", shepherd: "minecraft:loom", fletcher: "minecraft:fletching_table", librarian: "minecraft:lectern", cartographer: "minecraft:cartography_table", cleric: "minecraft:brewing_stand", armorer: "minecraft:blast_furnace", weaponsmith: "minecraft:grindstone", toolsmith: "minecraft:smithing_table", butcher: "minecraft:smoker", leatherworker: "minecraft:cauldron", mason: "minecraft:stonecutter" };

// 不動産価格のベース (ブロック数 ≒ 手作業換算の金属量。暫定値、BMH 側の調整待ち)
const PRICE_BASE = { farmer: 170, fisher: 120, shepherd: 125, fletcher: 130, librarian: 160, cartographer: 130, cleric: 150, armorer: 181, weaponsmith: 170, toolsmith: 170, butcher: 140, leatherworker: 150, mason: 250 };

// 建物の検出・分類: 職業ブロックとベッドのアンカーを近接クラスタ (水平6・垂直4、連鎖あり) にまとめ、
// 職業あり = 施設、ベッドのみ = 民家 とする。どちらも無い村ジャンルのものは設置物として登録しない。
function clusterBuildings(jobPts, bedPts) {
    const anchors = [];
    for (const [job, x, y, z] of jobPts) anchors.push({ job, x, y, z });
    for (const [x, y, z] of bedPts) anchors.push({ bed: true, x, y, z });
    const parent = anchors.map((_, i) => i);
    const find = (i) => (parent[i] === i ? i : (parent[i] = find(parent[i])));
    for (let i = 0; i < anchors.length; i++) for (let j = i + 1; j < anchors.length; j++) {
        const a = anchors[i], b = anchors[j];
        if (Math.abs(a.x - b.x) <= 6 && Math.abs(a.z - b.z) <= 6 && Math.abs(a.y - b.y) <= 4) { const ri = find(i), rj = find(j); if (ri !== rj) parent[ri] = rj; }
    }
    const groups = new Map();
    anchors.forEach((a, i) => { const r = find(i); if (!groups.has(r)) groups.set(r, []); groups.get(r).push(a); });
    const out = [];
    for (const g of groups.values()) {
        const jobs = [...new Set(g.filter((a) => a.job).map((a) => a.job))];
        const beds = g.filter((a) => a.bed).length;
        const at = g.reduce((m, a) => (a.y < m.y || (a.y === m.y && (a.x < m.x || (a.x === m.x && a.z < m.z))) ? a : m), g[0]);
        if (jobs.length) {
            const base = Math.max(...jobs.map((j) => PRICE_BASE[j] ?? 150)) + 30 * (jobs.length - 1);
            out.push({ k: "f", jobs, at: [at.x, at.y, at.z], base, price: base });
        } else if (beds) {
            const base = 100 + 40 * (beds - 1);
            out.push({ k: "h", beds, at: [at.x, at.y, at.z], base, price: base });
        }
    }
    out.sort((a, b) => a.at[0] - b.at[0] || a.at[2] - b.at[2]);
    return out;
}

// 拠点プレミアム: 重要拠点 (ゲート・港・職業ブロック関連の建物・会社建物) に近いほど
// 不動産価格が上がる。土地が無限なマイクラでは土地代の代わりになる分 (2026-11-25 の価格モデル)。
// 距離の段は暫定 (BMH 側の調整待ち)。港と会社建物は /で拠点に加わる。
const HUB_TIERS = [[8, 1.0], [16, 0.6], [24, 0.3], [40, 0.1]];
 // [水平距離の上限, ベースへの加算率]
function applyHubPremium(blds, gatePts, dimId) {
    const hubs = [];
    for (const [x, , z] of gatePts) hubs.push([x, z]);
    for (const b of blds) if (b.k === "f") hubs.push([b.at[0], b.at[2]]);
    try { estLoad(); for (const e of estCache.values()) if (e.dim === dimId && estLive(e)) hubs.push([e.ox, e.oz]); } catch (e) { noteError("villages/engine:applyHubPremium:L166", e); }
    for (const b of blds) {
        let best = Infinity;
        for (const [hx, hz] of hubs) {
            if (b.k === "f" && hx === b.at[0] && hz === b.at[2]) continue; // 自分自身は拠点として数えない
            const d = Math.hypot(hx - b.at[0], hz - b.at[2]);
            if (d < best) best = d;
        }
        let rate = 0;
        for (const [lim, r] of HUB_TIERS) if (best <= lim) { rate = r; break; }
        b.price = Math.round(b.base * (1 + rate));
    }
}

// ---------- セル評価: 40x40x40 単位の資産計算 ----------
// 建物 (ストラクチャ) 依存の選定をやめ、鐘を原点に敷いた 40^3 のセルごとに
// 中身を点数化する (作者の設計: 重要パーツ/機能ブロック/二次利用資源を
// ひっくるめた計算式)。自作の建物でも中身で点が付く。重みは暫定。
const CELL = 40;

const CELL_PARTS = { "minecraft:bell": 100, "minecraft:bed": 10, "minecraft:portal": 5 };

const CELL_FUNC_EXTRA = { "minecraft:chest": 5, "minecraft:trapped_chest": 5, "minecraft:barrel": 5, "minecraft:furnace": 10, "minecraft:lit_furnace": 10, "minecraft:anvil": 10, "minecraft:chipped_anvil": 10, "minecraft:damaged_anvil": 10, "minecraft:enchanting_table": 10 };

const CELL_JOB_PT = 20;
 // 職業ブロック1つ
const CELL_RES = { "minecraft:iron_block": 30, "minecraft:gold_block": 50, "minecraft:diamond_block": 100, "minecraft:emerald_block": 80, "minecraft:netherite_block": 300, "minecraft:lapis_block": 20, "minecraft:copper_block": 10, "minecraft:redstone_block": 10, "minecraft:coal_block": 5, "minecraft:quartz_block": 5, "minecraft:hay_block": 3, "minecraft:farmland": 2, "minecraft:wheat": 3, "minecraft:carrots": 3, "minecraft:potatoes": 3, "minecraft:beetroot": 3 };

const CELL_LOG_PT = 1, CELL_LOG_CAP = 100, CELL_FARM_CAP = 200;

function scoreCells(dim, bx, by, bz, yLo, yHi) {
    const types = [...Object.keys(CELL_PARTS), ...Object.keys(CELL_FUNC_EXTRA), ...Object.values(JOB_BLOCK_OF), ...Object.keys(CELL_RES), ...LOG_TYPES];
    const jobSet = new Set(Object.values(JOB_BLOCK_OF));
    const cells = new Map();
    const cellOf = (x, y, z) => {
        const cx = Math.floor((x - bx) / CELL), cy = Math.floor((y - by) / CELL), cz = Math.floor((z - bz) / CELL);
        const k = cx + "," + cy + "," + cz;
        let c = cells.get(k);
        if (!c) { c = { c: [cx, cy, cz], s: 0, bell: 0, bed: 0, gate: 0, job: 0, func: 0, resp: 0, _logs: 0, _farm: 0 }; cells.set(k, c); }
        return c;
    };
    try {
        const found = dim.getBlocks(new server.BlockVolume({ x: bx - VILLAGE_RANGE_XZ, y: yLo, z: bz - VILLAGE_RANGE_XZ }, { x: bx + VILLAGE_RANGE_XZ, y: yHi, z: bz + VILLAGE_RANGE_XZ }), { includeTypes: types }, true);
        let hits = 0;
        for (const loc of found.getBlockLocationIterator()) {
            if (++hits > 30000) break;
            const b = getBlockSafe(dim, loc);
            if (!b) continue;
            const t = b.typeId;
            const c = cellOf(loc.x, loc.y, loc.z);
            if (t === "minecraft:bell") { c.bell++; c.s += CELL_PARTS[t]; }
            else if (t === "minecraft:bed") { c.bed++; c.s += CELL_PARTS[t]; }
            else if (t === "minecraft:portal") { c.gate++; c.s += CELL_PARTS[t]; }
            else if (jobSet.has(t)) { c.job++; c.func++; c.s += CELL_JOB_PT; }
            else if (t in CELL_FUNC_EXTRA) { c.func++; c.s += CELL_FUNC_EXTRA[t]; }
            else if (t === "minecraft:farmland") { if (c._farm < CELL_FARM_CAP) { c._farm++; c.resp += CELL_RES[t]; c.s += CELL_RES[t]; } }
            else if (LOG_TYPES.includes(t)) { if (c._logs < CELL_LOG_CAP) { c._logs++; c.resp += CELL_LOG_PT; c.s += CELL_LOG_PT; } }
            else if (t in CELL_RES) { c.resp += CELL_RES[t]; c.s += CELL_RES[t]; }
        }
    } catch (e) { noteError("villages/engine:scoreCells:L225", e); }
    const list = [...cells.values()].filter((c) => c.s > 0);
    for (const c of list) { delete c._logs; delete c._farm; }
    list.sort((a, b2) => b2.s - a.s);
    return list;
}

// 村の走査範囲 (水平)。でバニラの POI 認識範囲に合わせて 48 にしたが、
// 作者の設計判断で 80 にした: 村同士は 100 マス離すのがセオリー
// なので村の領域は 80 程度あってもよい。またシミュレーション距離の最小は
// 4 チャンクで、読み込まれるのはプレイヤーから約 64〜80 マスまで。
// 80 を超えると未読込チャンクを走査して静かに取りこぼすだけになる。

function scanSiteRaw(dim, rec) {
    let day = 0;
    try { day = server.world.getDay(); } catch (e) { noteError("villages/engine:scanSite:L241", e); }
    const site = { day, jobs: {}, field: [], water: null, logs: [], logType: null };
    const jobPts = []; // 建物検出のアンカー (職業ブロックの位置)
    const [bx, by, bz] = rec.bell;
    const tally = {};
    const yLo = Math.max(-64, by - VILLAGE_RANGE_Y), yHi = by + VILLAGE_RANGE_Y; // 上下も1セル分見る (鐘が塔や丘の上にあると、-12/+24 では段差の下の家を数え漏らす)
    // 走査は3つに分ける。水を同じ上限で数えると、湖や海のそばでは
    // 職業ブロックに届く前に上限を食い切ってしまうため。
    // (a) 職業ブロックだけ: 疎らなので広め(±80)に探す
    try {
        const found = dim.getBlocks(new server.BlockVolume({ x: bx - VILLAGE_RANGE_XZ, y: yLo, z: bz - VILLAGE_RANGE_XZ }, { x: bx + VILLAGE_RANGE_XZ, y: yHi, z: bz + VILLAGE_RANGE_XZ }), { includeTypes: Object.values(JOB_BLOCK_OF) }, true);
        let hits = 0;
        for (const loc of found.getBlockLocationIterator()) {
            if (++hits > 2000) break;
            const b = getBlockSafe(dim, loc);
            if (!b) continue;
            for (const k in JOB_BLOCK_OF) if (JOB_BLOCK_OF[k] === b.typeId) { site.jobs[k] = true; if (jobPts.length < 256) jobPts.push([k, loc.x, loc.y, loc.z]); break; }
        }
    } catch (e) { noteError("villages/engine:scanSite:L259", e); }
    // (b) 耕地と立木: 演出の行き先も兼ねるので近さ優先(±24)
    try {
        const found = dim.getBlocks(new server.BlockVolume({ x: bx - 24, y: yLo, z: bz - 24 }, { x: bx + 24, y: yHi, z: bz + 24 }), { includeTypes: ["minecraft:farmland", ...LOG_TYPES] }, true);
        let hits = 0;
        for (const loc of found.getBlockLocationIterator()) {
            if (++hits > 6000) break;
            const b = getBlockSafe(dim, loc);
            if (!b) continue;
            const t = b.typeId;
            if (t === "minecraft:farmland") { if (site.field.length < 48) site.field.push([loc.x, loc.y, loc.z]); }
            else if (LOG_TYPES.includes(t)) { tally[t] = (tally[t] ?? 0) + 1; if (site.logs.length < 12) site.logs.push([loc.x, loc.y, loc.z]); }
        }
    } catch (e) { noteError("villages/engine:scanSite:L272", e); }
    // (c) 水辺: 1つ見つかればよいので上限は小さく
    try {
        const found = dim.getBlocks(new server.BlockVolume({ x: bx - 24, y: yLo, z: bz - 24 }, { x: bx + 24, y: yHi, z: bz + 24 }), { includeTypes: ["minecraft:water"] }, true);
        let hits = 0;
        for (const loc of found.getBlockLocationIterator()) {
            if (++hits > 300) break;
            const b = getBlockSafe(dim, loc);
            if (b && b.typeId === "minecraft:water") { site.water = [loc.x, loc.y, loc.z]; break; }
        }
    } catch (e) { noteError("villages/engine:scanSite:L282", e); }
    // (d) ベッド: 民家の検出キー。2マスで1つなので隣接セルを寄せてアンカーにする
    const bedPts = [];
    try {
        const foundBeds = dim.getBlocks(new server.BlockVolume({ x: bx - VILLAGE_RANGE_XZ, y: yLo, z: bz - VILLAGE_RANGE_XZ }, { x: bx + VILLAGE_RANGE_XZ, y: yHi, z: bz + VILLAGE_RANGE_XZ }), { includeTypes: ["minecraft:bed"] }, true);
        const cells = [];
        let bhits = 0;
        for (const loc of foundBeds.getBlockLocationIterator()) {
            if (++bhits > 600) break;
            const b = getBlockSafe(dim, loc);
            if (b && b.typeId === "minecraft:bed") cells.push([loc.x, loc.y, loc.z]);
        }
        const usedB = new Array(cells.length).fill(false);
        for (let i = 0; i < cells.length; i++) {
            if (usedB[i]) continue;
            usedB[i] = true;
            const c = cells[i];
            for (let j = i + 1; j < cells.length; j++) {
                if (usedB[j]) continue;
                const o = cells[j];
                if (Math.abs(o[0] - c[0]) + Math.abs(o[1] - c[1]) + Math.abs(o[2] - c[2]) === 1) usedB[j] = true;
            }
            bedPts.push(c);
        }
    } catch (e) { noteError("villages/engine:scanSite:L306", e); }
    site.blds = clusterBuildings(jobPts, bedPts);
    // 村の台帳: 人頭税の土台。ベッド総数と職業ブロックの職業別個数を
    // 数えて公開する (建物の推定とは別に、数そのものが意味を持つ)。
    {
        const jobs = {};
        for (const [k] of jobPts) jobs[k] = (jobs[k] ?? 0) + 1;
        site.census = { beds: bedPts.length, jobs };
    }
    // セル評価 (40^3): 村の資産 = 点のあるセルの合計
    {
        const cells = scoreCells(dim, bx, by, bz, yLo, yHi);
        site.assets = cells.reduce((sum, c) => sum + c.s, 0);
        site.cells = cells.slice(0, 64);
    }
    // (e) ゲート (ネザーポータル) を拠点として拾い、拠点プレミアムを価格に反映する
    const gatePts = [];
    try {
        const foundGates = dim.getBlocks(new server.BlockVolume({ x: bx - VILLAGE_RANGE_XZ, y: yLo, z: bz - VILLAGE_RANGE_XZ }, { x: bx + VILLAGE_RANGE_XZ, y: yHi, z: bz + VILLAGE_RANGE_XZ }), { includeTypes: ["minecraft:portal"] }, true);
        const cells = [];
        let ghits = 0;
        for (const loc of foundGates.getBlockLocationIterator()) {
            if (++ghits > 300) break;
            const b = getBlockSafe(dim, loc);
            if (b && b.typeId === "minecraft:portal") cells.push([loc.x, loc.y, loc.z]);
        }
        const usedG = new Array(cells.length).fill(false);
        for (let i = 0; i < cells.length; i++) {
            if (usedG[i]) continue;
            usedG[i] = true;
            const c = cells[i];
            for (let j = i + 1; j < cells.length; j++) {
                if (usedG[j]) continue;
                const o = cells[j];
                if (Math.abs(o[0] - c[0]) + Math.abs(o[1] - c[1]) + Math.abs(o[2] - c[2]) === 1) usedG[j] = true;
            }
            gatePts.push(c);
        }
    } catch (e) { noteError("villages/engine:scanSite:L344", e); }
    applyHubPremium(site.blds, gatePts, dim.id);
    let best = null, bestN = 0;
    for (const k in tally) if (tally[k] > bestN) { bestN = tally[k]; best = k; }
    site.logType = best;
    rec.site = site;
    whSave(rec);
    return site;
}

// 村の周りの現場(畑・水・職業ブロック・ベッド・門)を数え直す。1日1回、村ごとに走る重い処理なので bmh:perf で測る。
export function scanSite(dim, rec) { return perfTime("villages.scanSite", () => scanSiteRaw(dim, rec)); }

export function siteOf(dim, rec) {
    let day = 0;
    try { day = server.world.getDay(); } catch (e) { noteError("villages/engine:siteOf:L356", e); }
    if (!rec.site || rec.site.day !== day) return scanSite(dim, rec);
    return rec.site;
}

export function logTypeOf(dim, rec) {
    return siteOf(dim, rec).logType;
}

const PIT_MAP = {
    "minecraft:stone": "minecraft:cobblestone",
    "minecraft:deepslate": "minecraft:cobblestone",
    "minecraft:coal_ore": "minecraft:coal",
    "minecraft:deepslate_coal_ore": "minecraft:coal",
    "minecraft:iron_ore": "minecraft:raw_iron",
    "minecraft:deepslate_iron_ore": "minecraft:raw_iron",
    "minecraft:copper_ore": "minecraft:raw_copper",
    "minecraft:deepslate_copper_ore": "minecraft:raw_copper",
    "minecraft:gravel": "minecraft:gravel"
};

export function ensurePit(dim, rec) {
    if (rec.pit) return rec.pit;
    const [bx, by, bz] = rec.bell;
    let center = null;
    for (let r = 3; r <= 10 && !center; r++) {
        for (let dx = -r; dx <= r && !center; dx++) {
            for (let dz = -r; dz <= r && !center; dz++) {
                if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue;
                const cx = bx + dx, cz = bz + dz;
                let ok = true;
                for (let x = cx - 3; x <= cx + 3 && ok; x++) {
                    for (let z = cz - 3; z <= cz + 3 && ok; z++) {
                        const gy = groundY(dim, x, z, by + 8, 10, 14);
                        const top = getBlockSafe(dim, { x, y: gy - 1, z });
                        if (!top || (top.typeId !== "minecraft:dirt" && top.typeId !== "minecraft:grass_block" && top.typeId !== "minecraft:grass")) ok = false;
                    }
                }
                if (ok) center = [cx, by, cz];
            }
        }
    }
    const tally = {};
    if (center) {
        try {
            const found = dim.getBlocks(new server.BlockVolume({ x: center[0] - 3, y: 16, z: center[2] - 3 }, { x: center[0] + 3, y: 64, z: center[2] + 3 }), { includeTypes: Object.keys(PIT_MAP) }, true);
            let hits = 0;
            for (const loc of found.getBlockLocationIterator()) {
                if (++hits > 4000) break;
                const b = getBlockSafe(dim, loc);
                if (b && PIT_MAP[b.typeId]) tally[PIT_MAP[b.typeId]] = (tally[PIT_MAP[b.typeId]] ?? 0) + 1;
            }
        } catch (e) { noteError("villages/engine:ensurePit:L408", e); }
    }
    let total = 0;
    for (const k in tally) total += tally[k];
    rec.pit = { center: center ?? [bx + 4, by, bz + 4], tally: total > 0 ? tally : { "minecraft:cobblestone": 70, "minecraft:coal": 15, "minecraft:raw_iron": 10, "minecraft:raw_copper": 5 } };
    whSave(rec);
    return rec.pit;
}

export function pitDraw(rec) {
    const t = rec.pit.tally;
    let sum = 0;
    for (const k in t) sum += t[k];
    let r = Math.random() * Math.max(1, sum);
    for (const k in t) {
        r -= t[k];
        if (r <= 0) return k === "minecraft:gravel" && Math.random() < 0.25 ? "minecraft:flint" : k;
    }
    return "minecraft:cobblestone";
}

const pitLastBurst = new Map();

export function pitBurst(dim, rec, v) {
    const ds = dayState(rec);
    const used = ds.bursts[v.id] ?? 0;
    if (used >= 3) return false;
    const now = server.system.currentTick;
    if ((pitLastBurst.get(v.id) ?? -1e9) + 4000 > now) return false;
    ensurePit(dim, rec);
    for (let i = 0; i < 10; i++) whGive(dim, rec, pitDraw(rec), 1);
    ds.bursts[v.id] = used + 1;
    whSave(rec);
    pitLastBurst.set(v.id, now);
    return true;
}

const profCycle = new Map();

export function cycleOf(v, arr) {
    const i = profCycle.get(v.id) ?? 0;
    profCycle.set(v.id, i + 1);
    return arr[i % arr.length];
}
