import { tr } from "../common/bi.js";
import { getLang } from "../i18n/lang.js";
import { ActionFormData } from "@minecraft/server-ui";
// villages.js — 村・不動産まわりを機能ごとに分けたファイル
import { shared } from "../common/state.js";
import { inRoad } from "../estates/plots.js";
import * as server from "@minecraft/server";
import { valid, getBlockSafe, groundY } from "../common/util.js";
import { resolveHouseBlocks, rotPos, rotStates, houseDims, WAREHOUSE_MATS, HOUSE_STAGES } from "./blueprint.js";
import { CUSTOMS, rotateCustomEntry } from "../estates/customs.js";
import { isBabyV } from "./stock.js";
import { scanSite, siteOf, whGive, whGiveStack, whSlots, whTotalItems } from "./engine.js";
import { estCache, estLoad, estLive, showFormRetry } from "../estates/estates.js";
import { estateVolumeAt } from "../common/tools.js";
import { refreshVillages } from "./index.js";
import { reportError } from "../common/base.js";
import { catchUpProduction, ensureSign, fletcherConversion, maybeSortWarehouse, updateBoard } from "./warehouse.js";
import { noteError } from "../diag/errors.js";


// ---------- 職業とバニラ日課の基礎 ----------
// 職業は variant で読む。バニラ日課の復元は bmh:fix(旧版で日課グループを
// 失った個体の修復)だけに残し、常駐の付け替えは 0.1.0 で廃止した。
function isWorkTime() {
    let t = 0;
    try { t = server.world.getTimeOfDay(); } catch (e) { noteError("villages/villages:isWorkTime:L21", e); return false; }
    return t < 8000 || (t >= 10000 && t < 12000);
}

const PROF_BY_VARIANT = { 0: "unskilled", 1: "farmer", 2: "fisher", 3: "shepherd", 4: "fletcher", 5: "librarian", 6: "cartographer", 7: "cleric", 8: "armorer", 9: "weaponsmith", 10: "toolsmith", 11: "butcher", 12: "leatherworker", 13: "mason", 14: "nitwit" };

export function professionOf(v) {
    try { return PROF_BY_VARIANT[v.getComponent("minecraft:variant")?.value] ?? null; } catch (e) { noteError("villages/villages:professionOf:L28", e); return null; }
}

const WORK_EVENT = { farmer: "minecraft:schedule_work_farmer", fisher: "minecraft:schedule_work_fisher", librarian: "minecraft:schedule_work_librarian" };

function vanillaScheduleEvent(prof, tod) {
    if (tod >= 12000) return "minecraft:schedule_bed_villager";
    if (tod >= 11000) return "minecraft:schedule_home_villager";
    if (tod >= 8000 && tod < 10000) return "minecraft:schedule_gather_villager";
    if (prof === "unskilled" || prof === "nitwit") return "minecraft:schedule_wander_villager";
    return WORK_EVENT[prof] ?? "minecraft:schedule_work_pro_villager";
}

export function restoreVanillaSchedule(v) {
    if (!valid(v) || isBabyV(v)) return;
    let tod = 0;
    try { tod = server.world.getTimeOfDay(); } catch (e) { noteError("villages/villages:restoreVanillaSchedule:L44", e); return; }
    try { v.triggerEvent(vanillaScheduleEvent(professionOf(v), tod)); } catch (e) { noteError("villages/villages:restoreVanillaSchedule:L44", e); }
}

// 生産の対象: 仕事時間・大人・職業持ち・寝ていない
export function onDuty(v) {
    if (isBabyV(v) || !isWorkTime()) return false;
    try { if (v.isSleeping === true) return false; } catch (e) { noteError("villages/villages:onDuty:L50", e); }
    const pr = professionOf(v);
    return !!pr && pr !== "unskilled" && pr !== "nitwit";
}

function findBellNear(dim, c, radius = 24) {
    const cx = Math.floor(c.x), cy = Math.floor(c.y), cz = Math.floor(c.z);
    for (let r = 0; r <= radius; r++) {
        for (let dx = -r; dx <= r; dx++) {
            for (let dz = -r; dz <= r; dz++) {
                if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue;
                const x = cx + dx, z = cz + dz;
                for (let y = cy + 10; y >= cy - 10; y--) {
                    const b = getBlockSafe(dim, { x, y, z });
                    if (b && b.typeId === "minecraft:bell") return { x, y, z };
                }
            }
        }
    }
    return null;
}

// ---------- 農民の畑サイクル ----------
// 農民はコンポスター前に立ち、近辺の作物の成長を少しずつ上げ、最大になったら
// 連鎖で全部刈り取り(倉庫へ)、耕地に元の作物か今日の作物を成長0で植え直す。
// 連鎖は1日3回まで/農民。やることはブロックの成長状態の読み書きだけで軽い。
const CROP_BLOCKS = { "minecraft:wheat": "minecraft:wheat", "minecraft:carrots": "minecraft:carrot", "minecraft:potatoes": "minecraft:potato", "minecraft:beetroot": "minecraft:beetroot" };

const CROP_FOR_ITEM = { "minecraft:wheat": "minecraft:wheat", "minecraft:potato": "minecraft:potatoes", "minecraft:carrot": "minecraft:carrots", "minecraft:beetroot": "minecraft:beetroot" };

function setCrop(dim, x, y, z, type, growth) {
    const b = getBlockSafe(dim, { x, y, z });
    if (!b) return;
    try { b.setPermutation(server.BlockPermutation.resolve(type, { growth })); } catch (e) { noteError("villages/villages:setCrop:L83", e); }
}

export function fieldCycle(dim, rec, site, v, ds) {
    if (!site.field.length) return;
    const vl = v.location;
    const pts = site.field
        .map((f) => ({ x: f[0], y: f[1], z: f[2], d: Math.hypot(f[0] - vl.x, f[1] - vl.y, f[2] - vl.z) }))
        .filter((f) => f.d <= 24).sort((a, b) => a.d - b.d).slice(0, 16);
    if (!pts.length) return;
    const planted = [], empties = [];
    for (const f of pts) {
        const b = getBlockSafe(dim, { x: f.x, y: f.y + 1, z: f.z });
        if (!b) continue;
        const t = b.typeId;
        if (CROP_BLOCKS[t]) {
            let g = 0;
            try { g = b.permutation.getState("growth") ?? 0; } catch (e) { noteError("villages/villages:fieldCycle:L100", e); }
            planted.push({ ...f, type: t, g });
        } else if (t === "minecraft:air") empties.push(f);
    }
    // 成長を1段上げる
    let bumped = null;
    for (const c of planted) {
        if (c.g < 7) { setCrop(dim, c.x, c.y + 1, c.z, c.type, c.g + 1); c.g += 1; if (!bumped) bumped = c; }
    }
    if (bumped) { try { dim.spawnParticle("minecraft:villager_happy", { x: bumped.x + 0.5, y: bumped.y + 1.6, z: bumped.z + 0.5 }); } catch (e) { noteError("villages/villages:fieldCycle:L109", e); } }
    const chains = ds.farmChains[v.id] ?? 0;
    const mature = planted.filter((c) => c.g >= 7);
    if (mature.length && chains < 3) {
        // 連鎖: 最大の作物を全部刈って倉庫へ、同じ作物を成長0で植え直す
        for (const c of mature) {
            whGive(dim, rec, CROP_BLOCKS[c.type], 2);
            setCrop(dim, c.x, c.y + 1, c.z, c.type, 0);
        }
        try { dim.spawnParticle("minecraft:villager_happy", { x: mature[0].x + 0.5, y: mature[0].y + 1.6, z: mature[0].z + 0.5 }); } catch (e) { noteError("villages/villages:fieldCycle:L118", e); }
        // 空いてる耕地には今日の作物を植える
        for (const f of empties.slice(0, 8)) setCrop(dim, f.x, f.y + 1, f.z, CROP_FOR_ITEM[ds.crops[Math.floor(Math.random() * 2)]], 0);
        ds.farmChains[v.id] = chains + 1;
        whSave(rec);
    } else if (!planted.length && empties.length) {
        // 畑が空からの始まり: 今日の作物を少し植える
        for (const f of empties.slice(0, 4)) setCrop(dim, f.x, f.y + 1, f.z, CROP_FOR_ITEM[ds.crops[Math.floor(Math.random() * 2)]], 0);
    }
}

// ---------- 村の持続: 倉庫・保護・人口フロア ----------
// 作者の設計: 村のチェストを倉庫にし、職業ごとの生産物を入れる。無ければ鐘の
// 横の空き地(2x2)にラージチェストを背中合わせ3段x2で自作する。保護の方式は
// BMH の core-guard と同じ: 台帳はワールド動的プロパティ、破壊は beforeEvents
// でキャンセル、爆発は対象だけ破壊リストから除外、消えたら見回りで復元。
// 村人が全滅してもレコードは消さず休止にする。初回に置いた
// 倉庫を記憶し続け、村人が戻ればそのまま再開する。消してしまうと、残った
// チェストが再登録時に「地面」として読まれて上に積み増しされる事故になる。
// 人口フロア: 村の人数が10人以下なら夕方にパンを配り、繁殖を促す(繁殖そのもの
// はエンジン側: 食料の拾得+空きベッドが条件)。ゴーレムは村の近くに出たら消す
// (傭兵が代わりを務めるため。ドロップなし)。
const WH_IDS_KEY = "rvb:wh_ids";

export const whCache = new Map();
 // id -> record
const whProtected = new Set();
 // "dimId|x,y,z"
// 台座の段階(stage:"base")の建物は、箱いっぱい(建物の全範囲)を保護する: 壊す・置く・爆発をはじく。完成後は従来どおり建物のブロックだけ。
let baseBoxes = [];
export function baseBoxList() { return baseBoxes; }
export function inBaseBox(dimId, x, y, z) {
    for (const b of baseBoxes) if (b.dim === dimId && x >= b.x0 && x <= b.x1 && y >= b.y0 && y <= b.y1 && z >= b.z0 && z <= b.z1) return true;
    return false;
}
let whLoaded = false;

let whSeq = 1;

function whKey(dimId, x, y, z) { return `${dimId}|${x},${y},${z}`; }

// 建物の中にあっても保護しない「育てて収穫する植物」。畑(農地・土・泥)は保護のまま、その上の作物だけ壊して収穫できる。
export const HARVESTABLE_CROPS = new Set([
  "minecraft:wheat", "minecraft:carrots", "minecraft:potatoes", "minecraft:beetroot",
  "minecraft:melon_stem", "minecraft:pumpkin_stem", "minecraft:reeds", "minecraft:bamboo", "minecraft:bamboo_sapling",
  "minecraft:nether_wart", "minecraft:sweet_berry_bush", "minecraft:cocoa", "minecraft:red_mushroom", "minecraft:brown_mushroom",
  "minecraft:torchflower_crop", "minecraft:pitcher_crop", "minecraft:wildflowers"
]);

export function whRebuildSet() {
    whProtected.clear();
    baseBoxes = [];
    for (const rec of whCache.values()) {
        for (const [x, y, z] of rec.blocks) whProtected.add(whKey(rec.dim, x, y, z));
        if (rec.house) for (const hb of housePlacedBlocks(rec)) whProtected.add(whKey(rec.dim, hb.x, hb.y, hb.z));
        for (const [x, y, z] of rec.found ?? []) whProtected.add(whKey(rec.dim, x, y, z));
        for (const [x, y, z] of rec.pad ?? []) whProtected.add(whKey(rec.dim, x, y, z));
    }
    estLoad();
    for (const e of estCache.values()) {
        if (!estLive(e)) continue; // 破棄された建物は保護しない
        const entry = CUSTOMS.find((c) => c.id === e.customId);
        if (!entry) continue;
        const rc = rotateCustomEntry(entry, e.rot);
        const depth = rc.depth || 0;
        if (e.stage === "base") { // 台座の段階: 台座の上の空間も含め、建物の全範囲を箱で保護する
            baseBoxes.push({ id: e.id, dim: e.dim, x0: e.ox, x1: e.ox + rc.w - 1, y0: e.oy, y1: e.oy + Math.max(1, rc.layers.length - depth) - 1, z0: e.oz, z1: e.oz + rc.d - 1, w: rc.w, d: rc.d });
            continue;
        }
        for (let ly = 0; ly < rc.layers.length; ly++) {
            const rows = rc.layers[ly];
            for (let z = 0; z < rows.length; z++) for (let x = 0; x < rows[z].length; x++) {
                if (rows[z][x] !== "." && !HARVESTABLE_CROPS.has(rc.palette[rows[z][x]]?.[0])) whProtected.add(whKey(e.dim, e.ox + x, e.oy - depth + ly, e.oz + z));
            }
        }
    }
}

// 保存された台帳を読み直す(外から台帳が書き換わったとき用)。
export function whReset() {
    whCache.clear(); whProtected.clear(); whLoaded = false; padGivenCache = null; whSeq = 1;
}

export function whLoad() {
    if (whLoaded) return;
    whLoaded = true;
    try {
        const ids = JSON.parse(server.world.getDynamicProperty(WH_IDS_KEY) ?? "[]");
        for (const id of ids) {
            const raw = server.world.getDynamicProperty(`rvb:wh:${id}`);
            if (!raw) continue;
            const rec = JSON.parse(raw);
            whCache.set(rec.id, rec);
            const n = parseInt(String(rec.id).replace("wh", ""), 10);
            if (Number.isFinite(n) && n >= whSeq) whSeq = n + 1;
        }
    } catch (e) { noteError("villages/villages:whLoad:L188", e); }
    whRebuildSet();
}

export function whSave(rec) {
    try {
        server.world.setDynamicProperty(`rvb:wh:${rec.id}`, JSON.stringify(rec));
        server.world.setDynamicProperty(WH_IDS_KEY, JSON.stringify([...whCache.keys()]));
    } catch (e) { noteError("villages/villages:whSave:L196", e); }
}

function whDelete(rec) {
    whCache.delete(rec.id);
    try {
        server.world.setDynamicProperty(`rvb:wh:${rec.id}`, undefined);
        server.world.setDynamicProperty(WH_IDS_KEY, JSON.stringify([...whCache.keys()]));
    } catch (e) { noteError("villages/villages:whDelete:L204", e); }
    whRebuildSet();
}

export function villageRecordNear(dim, loc, maxDist) {
    whLoad();
    for (const rec of whCache.values()) {
        if (rec.dim !== dim.id) continue;
        for (const b of bellsOf(rec)) {
            if (Math.hypot(b[0] - loc.x, b[1] - loc.y, b[2] - loc.z) <= maxDist) return rec;
        }
    }
    return null;
}

// ---------- 村の統合 ----------
// 鐘が複数ある大きな村(合体した村)は1つの村として扱う。鐘同士が
// MERGE_RANGE 以内なら同じ村。倉庫は1つに寄せ、負けた側の物資は勝ち側へ移す。
const MERGE_RANGE = 64;

export function bellsOf(rec) { return rec.bells ?? [rec.bell]; }

export function moveAllItems(dim, from, to) {
    for (const c of whSlots(dim, from)) {
        for (let i = 0; i < c.size; i++) {
            const item = c.getItem(i);
            if (!item) continue;
            const moved = whGiveStack(dim, to, item);
            if (moved >= item.amount) { try { c.setItem(i, undefined); } catch (e) { noteError("villages/villages:moveAllItems:L232", e); } }
        }
    }
}

function mergePass() {
    whLoad();
    const records = [...whCache.values()];
    for (let i = 0; i < records.length; i++) {
        for (let j = i + 1; j < records.length; j++) {
            const a = records[i], b = records[j];
            if (!a || !b || a.dim !== b.dim) continue;
            let near = false;
            for (const ba of bellsOf(a)) for (const bb of bellsOf(b)) {
                if (Math.hypot(ba[0] - bb[0], ba[1] - bb[1], ba[2] - bb[2]) <= MERGE_RANGE) near = true;
            }
            if (!near) continue;
            let dim;
            try { dim = server.world.getDimension(a.dim); } catch (e) { noteError("villages/villages:mergePass:L251", e); continue; }
            const winner = whTotalItems(dim, a) >= whTotalItems(dim, b) ? a : b;
            const loser = winner === a ? b : a;
            moveAllItems(dim, loser, winner);
            winner.bells = [...bellsOf(winner), ...bellsOf(loser).filter((lb) => !bellsOf(winner).some((wb) => wb[0] === lb[0] && wb[1] === lb[1] && wb[2] === lb[2]))];
            if (!winner.ds && loser.ds) winner.ds = loser.ds;
            whSave(winner);
            whDelete(loser);
            records[j] = null;
        }
    }
}

// 0.1.11 で関数を削除した際、この定義も巻き込んで消してしまい、
// columnGround を使う探索(土台・道・建設地)が ReferenceError で全部止まっていた。
// 巡回側の try/catch が例外を握るため、無反応に見える事故だった。0110 から復元。
const PLANT_IDS = new Set(["minecraft:short_grass", "minecraft:tall_grass", "minecraft:tallgrass", "minecraft:fern", "minecraft:large_fern", "minecraft:double_plant", "minecraft:doubleplant", "minecraft:sunflower", "minecraft:lilac", "minecraft:rose_bush", "minecraft:peony", "minecraft:pitcher_plant", "minecraft:torchflower", "minecraft:pink_petals", "minecraft:wildflowers", "minecraft:dead_bush", "minecraft:dandelion", "minecraft:poppy", "minecraft:allium", "minecraft:azure_bluet", "minecraft:oxeye_daisy", "minecraft:cornflower", "minecraft:lily_of_the_valley", "minecraft:wither_rose", "minecraft:open_eyeblossom", "minecraft:closed_eyeblossom", "minecraft:leaf_litter", "minecraft:firefly_bush", "minecraft:bush", "minecraft:short_dry_grass", "minecraft:tall_dry_grass", "minecraft:cactus_flower"]);

export function isPlant(typeId) {
    return PLANT_IDS.has(typeId) || typeId.endsWith("_flower") || typeId.endsWith("_tulip") || typeId.endsWith("_orchid");
}

function columnGround(dim, x, z, yTop, yBottom) {
    // 空気と植物を除いた一番上のブロック=その柱の地面
    for (let y = yTop; y >= yBottom; y--) {
        const b = getBlockSafe(dim, { x, y, z });
        if (!b) return null;
        if (b.typeId === "minecraft:air" || isPlant(b.typeId)) continue;
        return { y, typeId: b.typeId };
    }
    return null;
}

export function worldDay() { try { return server.world.getDay(); } catch (e) { noteError("villages/villages:worldDay:L284", e); return 0; } }

function houseBlocksLocal(rec) {
    return resolveHouseBlocks(rec && rec.mat ? rec.mat : "birch");
}

function housePlacedBlocks(rec, onlyStage = null) {
    const h = rec.house;
    if (!h) return [];
    const out = [];
    for (const b of houseBlocksLocal(rec)) {
        if (onlyStage === null ? b.g > h.stage : b.g !== onlyStage) continue;
        const [dx, dy, dz] = rotPos(b.p, h.rot);
        out.push({ x: h.ox + dx, y: h.oy + dy, z: h.oz + dz, t: b.t, s: rotStates(b.s, h.rot) });
    }
    return out;
}

export function placeHouseStage(dim, rec, g) {
    for (const hb of housePlacedBlocks(rec, g)) {
        const b = getBlockSafe(dim, hb);
        if (!b) continue;
        try { b.setPermutation(server.BlockPermutation.resolve(hb.t, hb.s)); }
        catch { try { b.setType(hb.t); } catch (e) { noteError("villages/villages:placeHouseStage:L306", e); } }
        if (hb.t === "minecraft:chest") {
            if (!rec.blocks.some((r) => r[0] === hb.x && r[1] === hb.y && r[2] === hb.z)) rec.blocks.push([hb.x, hb.y, hb.z, "minecraft:chest"]);
            if (!rec.slots.some((r) => r[0] === hb.x && r[1] === hb.y && r[2] === hb.z)) rec.slots.push([hb.x, hb.y, hb.z]);
        }
    }
    rec.house.stage = g;
}

const NATURAL_TOP = new Set(["minecraft:grass_block", "minecraft:dirt", "minecraft:coarse_dirt", "minecraft:grass_path", "minecraft:sand", "minecraft:red_sand", "minecraft:gravel", "minecraft:podzol", "minecraft:mycelium", "minecraft:rooted_dirt", "minecraft:mud", "minecraft:snow_block", "minecraft:stone", "minecraft:andesite", "minecraft:diorite", "minecraft:granite", "minecraft:deepslate", "minecraft:tuff", "minecraft:calcite", "minecraft:sandstone", "minecraft:red_sandstone"]);

const NATURAL_CUT = new Set([...NATURAL_TOP, "minecraft:grass_path"]);

function columnInfo(dim, x, z, baseY) {
    // その柱の一番上の固いブロック(空気・植物・雪の層は読み飛ばす)。
    // 基礎より上を切り取る範囲が自然ブロックだけかも確かめる。
    let top = null;
    for (let y = baseY + 6; y >= baseY - 5; y--) {
        const b = getBlockSafe(dim, { x, y, z });
        if (!b) return null;
        const t = b.typeId;
        if (t === "minecraft:air" || isPlant(t) || t === "minecraft:snow_layer") continue;
        top = { y, typeId: t };
        break;
    }
    if (!top) return null;
    for (let y = baseY; y <= top.y; y++) {
        const b = getBlockSafe(dim, { x, y, z });
        if (!b || !NATURAL_CUT.has(b.typeId)) return null;
    }
    return top;
}

function checkHouseArea(dim, ax, az, baseY, bell) {
    if (bell.x >= ax && bell.x < ax + 6 && bell.z >= az && bell.z < az + 6) return null;
    let effort = 0;
    for (let x = ax; x < ax + 6; x++) {
        for (let z = az; z < az + 6; z++) {
            const top = columnInfo(dim, x, z, baseY);
            if (!top || !NATURAL_TOP.has(top.typeId)) return null;
            const d = top.y - (baseY - 1);
            if (d > 2 || d < -3) return null;
            effort += Math.abs(d);
        }
    }
    return { effort };
}

const PATH_TYPES = new Set(["minecraft:grass_path", "minecraft:sandstone", "minecraft:smooth_sandstone", "minecraft:sandstone_slab", "minecraft:smooth_sandstone_slab"]);
 // 砂漠の村の道は滑らかな砂岩 
function findPathCells(dim, bell) {
    // 鐘の周りの道を種に、道だけを辿る(段差1まで)。BFS の順=鐘に近い順。
    const cells = [];
    const seen = new Set();
    const queue = [];
    const key = (x, z) => `${x},${z}`;
    for (let x = bell.x - 6; x <= bell.x + 6; x++) {
        for (let z = bell.z - 6; z <= bell.z + 6; z++) {
            const g = columnGround(dim, x, z, bell.y + 6, bell.y - 8);
            if (g && PATH_TYPES.has(g.typeId) && !seen.has(key(x, z))) {
                seen.add(key(x, z));
                queue.push({ x, y: g.y, z });
            }
        }
    }
    while (queue.length && cells.length < 900) {
        const c = queue.shift();
        cells.push(c);
        for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            const nx = c.x + dx, nz = c.z + dz;
            if (seen.has(key(nx, nz))) continue;
            if (Math.max(Math.abs(nx - bell.x), Math.abs(nz - bell.z)) > 44) continue;
            const g = columnGround(dim, nx, nz, c.y + 3, c.y - 3);
            if (!g || !PATH_TYPES.has(g.typeId) || Math.abs(g.y - c.y) > 1) continue;
            seen.add(key(nx, nz));
            queue.push({ x: nx, y: g.y, z: nz });
        }
    }
    return cells;
}

const ROT_FOR_FRONT = { "0,1": 0, "-1,0": 1, "0,-1": 2, "1,0": 3 };
 // 正面(+z)が向く先 -> 回転
function findHouseSite(dim, bell) {
    const cells = findPathCells(dim, bell);
    if (!cells.length) return null;
    // 立地の条件: (1) 6x6 の中に道セルを含めない(道幅3の
    // 真ん中に建てない。道からどいた土の上に建てる) (2) 鐘に近すぎない
    // (鐘と敷地の間に最低3マスの空きを空ける)。
    const pathSet = new Set(cells.map((c) => `${c.x},${c.z}`));
    const siteFree = (ax, az) => {
        for (let x = ax; x < ax + 6; x++) for (let z = az; z < az + 6; z++) if (pathSet.has(`${x},${z}`)) return false;
        const dx = bell.x < ax ? ax - bell.x : bell.x >= ax + 6 ? bell.x - (ax + 5) : 0;
        const dz = bell.z < az ? az - bell.z : bell.z >= az + 6 ? bell.z - (az + 5) : 0;
        return Math.max(dx, dz) >= 4;
    };
    let best = null;
    const tried = new Set();
    let evaluated = 0;
    for (let ci = 0; ci < Math.min(cells.length, 200) && evaluated < 120; ci++) {
        const c = cells[ci];
        for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            for (const off of [0, -1, 1]) {
                const px = -dz, pz = dx;
                const ax = c.x + dx + px * (off - 2);
                const az = c.z + dz + pz * (off - 2);
                const baseY = c.y + 1;
                const tk = `${ax},${baseY},${az}`;
                if (tried.has(tk)) continue;
                tried.add(tk);
                if (!siteFree(ax, az)) continue;
                evaluated++;
                const v = checkHouseArea(dim, ax, az, baseY, bell);
                if (!v) continue;
                const score = v.effort + ci * 1.5;
                if (!best || score < best.score) {
                    const rot = ROT_FOR_FRONT[`${-dx},${-dz}`];
                    const [bw, bd] = houseDims(rot);
                    best = { score, ax, az, baseY, rot, ox: ax + Math.floor((6 - bw) / 2), oz: az + Math.floor((6 - bd) / 2) };
                    if (score <= 4) return best;
                }
            }
        }
    }
    return best;
}

function levelHouseArea(dim, ax, az, baseY) {
    // 6x6 を道の高さ(baseY-1 が表面)に土で均す。変えた表面を基礎として返す。
    const found = [];
    for (let x = ax; x < ax + 6; x++) {
        for (let z = az; z < az + 6; z++) {
            const top = columnInfo(dim, x, z, baseY);
            if (!top) continue;
            if (top.typeId === "minecraft:grass_path" && top.y === baseY - 1) continue; // 道そのものは残す
            const setDirt = (y) => { const b = getBlockSafe(dim, { x, y, z }); if (b) { try { b.setType("minecraft:dirt"); } catch (e) { noteError("villages/villages:setDirt:L441", e); } } };
            if (top.y > baseY - 1) {
                for (let y = top.y; y >= baseY; y--) {
                    const b = getBlockSafe(dim, { x, y, z });
                    if (b && NATURAL_CUT.has(b.typeId)) { try { b.setType("minecraft:air"); } catch (e) { noteError("villages/villages:levelHouseArea:L445", e); } }
                }
                setDirt(baseY - 1);
                found.push([x, baseY - 1, z]);
            } else if (top.y === baseY - 1) {
                if (top.typeId !== "minecraft:dirt") { setDirt(baseY - 1); found.push([x, baseY - 1, z]); }
            } else {
                for (let y = top.y + 1; y <= baseY - 1; y++) setDirt(y);
                found.push([x, baseY - 1, z]);
            }
        }
    }
    return found;
}

// 村の素材を鐘のバイオームで決める。getBiome は BMH が実機で
// 使っている安定版 API(undefined を返すことがあるのでブロック推定で補う)。
// 平原系=シラカバ(原型)、タイガ/雪/氷/海/浜=トウヒ、サバンナ=アカシア、砂漠=砂岩。
function detectVillageMat(dim, bell) {
    try {
        const id = dim.getBiome({ x: bell.x, y: bell.y, z: bell.z })?.id ?? "";
        if (id) {
            if (id.includes("desert")) return "sandstone";
            if (id.includes("savanna")) return "acacia";
            if (id.includes("taiga") || id.includes("snow") || id.includes("ice") || id.includes("frozen") || id.includes("ocean") || id.includes("beach")) return "spruce";
            return "birch";
        }
    } catch (e) { noteError("villages/villages:detectVillageMat:L472", e); }
    let sand = 0, snowOrWater = 0;
    for (let dx = -6; dx <= 6; dx += 2) for (let dz = -6; dz <= 6; dz += 2) {
        const gy = groundY(dim, bell.x + dx, bell.z + dz, bell.y + 2, 4, 6);
        if (gy === null) continue;
        const top = getBlockSafe(dim, { x: bell.x + dx, y: gy - 1, z: bell.z + dz });
        if (!top) continue;
        if (top.typeId === "minecraft:sand" || top.typeId === "minecraft:sandstone" || top.typeId === "minecraft:red_sand") sand++;
        else if (top.typeId.includes("snow") || top.typeId.includes("ice") || top.typeId.includes("water")) snowOrWater++;
    }
    if (sand >= 4) return "sandstone";
    if (snowOrWater >= 4) return "spruce";
    return "birch";
}

// 指定の土台: 骨ブロックは自然の村の表面には絶対に
// 現れないので、6x6 のパッドとして敷かれていたら「ここに建てていい」という
// プレイヤーの指定として扱う。海中都市のような人工の床の拠点でも建てられる
// ようにするための経路で、自動探索より優先する。整地はしない(パッドが基礎)。
const PAD_BLOCK = "minecraft:bone_block";

function findBonePad(dim, bell) {
    const cells = new Map(); // "x,z" -> 骨ブロックの高さ
    for (let x = bell.x - 16; x <= bell.x + 16; x++) {
        for (let z = bell.z - 16; z <= bell.z + 16; z++) {
            const g = columnGround(dim, x, z, bell.y + 4, bell.y - 6);
            if (g && g.typeId === PAD_BLOCK) cells.set(`${x},${z}`, g.y);
        }
    }
    if (!cells.size) return null;
    let best = null;
    for (const [k, y] of cells) {
        const [cx, cz] = k.split(",").map(Number);
        let ok = true;
        for (let x = cx; x < cx + 6 && ok; x++) for (let z = cz; z < cz + 6 && ok; z++) {
            if (cells.get(`${x},${z}`) !== y || whProtected.has(whKey(dim.id, x, y, z))) ok = false;
        }
        if (!ok) continue;
        // 上の空間(6x6x6)が空気・水・植物だけか(海中なら水で埋まっていてよい)
        for (let x = cx; x < cx + 6 && ok; x++) for (let z = cz; z < cz + 6 && ok; z++) {
            for (let yy = y + 1; yy <= y + 6 && ok; yy++) {
                const b = getBlockSafe(dim, { x, y: yy, z });
                if (!b) { ok = false; break; }
                const t = b.typeId;
                if (!(t === "minecraft:air" || t.includes("water") || isPlant(t))) ok = false;
            }
        }
        if (!ok) continue;
        const d = Math.hypot(cx + 2.5 - bell.x, cz + 2.5 - bell.z);
        if (!best || d < best.d) best = { ax: cx, az: cz, y, d };
    }
    return best;
}

// 指定土台は目印なので、倉庫が建ったら骨のままにせず
// 村の壁材(丸石枠の素材)に変える。サバンナなら剥皮アカシア、砂漠なら砂岩。
function padWallPermutation(rec) {
    const t = (WAREHOUSE_MATS[rec.mat ?? "birch"] ?? WAREHOUSE_MATS.birch).cobble;
    try {
        return t.endsWith("_log") ? server.BlockPermutation.resolve(t, { pillar_axis: "y" }) : server.BlockPermutation.resolve(t);
    } catch (e) { noteError("villages/villages:padWallPermutation:L533", e); return null; }
}

export function convertPad(dim, rec) {
    if (!rec.pad?.length || rec.padDone) return;
    const perm = padWallPermutation(rec);
    if (!perm) return;
    for (const [x, y, z] of rec.pad) {
        const b = getBlockSafe(dim, { x, y, z });
        if (b && b.typeId === PAD_BLOCK) { try { b.setPermutation(perm); } catch (e) { noteError("villages/villages:convertPad:L541", e); } }
    }
    rec.padDone = true;
}

// 6x6 の土台(骨ブロック)の上に、倉庫の建物の第一段階を建てる。正面は鐘の方向へ向ける。
function buildHouseOnPad(dim, bell, pad) {
    // 正面は鐘の方向へ向ける
    const dxToBell = bell.x - (pad.ax + 2.5), dzToBell = bell.z - (pad.az + 2.5);
    const fx = Math.abs(dxToBell) >= Math.abs(dzToBell) ? Math.sign(dxToBell) : 0;
    const fz = fx === 0 ? Math.sign(dzToBell) : 0;
    const rot = ROT_FOR_FRONT[`${fx},${fz}`] ?? 0;
    const [bw, bd] = houseDims(rot);
    const tmp = { house: { ox: pad.ax + Math.ceil((6 - bw) / 2), oy: pad.y + 1, oz: pad.az + Math.ceil((6 - bd) / 2), rot, stage: 0, day: worldDay() }, blocks: [], slots: [], found: [], pad: [], mat: detectVillageMat(dim, bell) };
    for (let x = pad.ax; x < pad.ax + 6; x++) for (let z = pad.az; z < pad.az + 6; z++) tmp.pad.push([x, pad.y, z]);
    placeHouseStage(dim, tmp, 1);
    return tmp;
}

export function buildHouse(dim, bell) {
    const pad = findBonePad(dim, bell);
    if (pad) return buildHouseOnPad(dim, bell, pad);
    const site = findHouseSite(dim, bell);
    if (!site) return null;
    const tmp = { house: { ox: site.ox, oy: site.baseY, oz: site.oz, rot: site.rot, stage: 0, day: worldDay() }, blocks: [], slots: [], found: [], mat: detectVillageMat(dim, bell) };
    tmp.found = levelHouseArea(dim, site.ax, site.az, site.baseY);
    placeHouseStage(dim, tmp, 1);
    return tmp;
}

const whEnsureTried = new Map();
 // playerId -> tick
const whUpgradeTried = new Set();
 // 発見チェスト村の自作倉庫への格上げを試した記録
function ensureVillage(player) {
    whLoad();
    const now = server.system.currentTick;
    if ((whEnsureTried.get(player.id) ?? -1e9) + 600 > now) return;
    whEnsureTried.set(player.id, now);
    if (villageRecordNear(player.dimension, player.location, 40)) return;
    const bell = findBellNear(player.dimension, player.location, 24);
    if (!bell) return;
    tryRegisterBell(player.dimension, bell, player, false);
}

// 建てる場所が無い村向けに、骨ブロック(土台の材料)を
// 渡した鐘の記録。鐘ごとに1回だけ渡す(無限に渡さない)。ワールドに残す。
let padGivenCache = null;

function padGivenLoad() {
    if (padGivenCache) return padGivenCache;
    padGivenCache = new Set();
    try {
        const raw = server.world.getDynamicProperty("rvb:pad_given");
        if (typeof raw === "string" && raw) for (const k of JSON.parse(raw)) padGivenCache.add(k);
    } catch (e) { noteError("villages/villages:padGivenLoad:L593", e); }
    return padGivenCache;
}

function givePadBlocks(player, bell) {
    const key = `${bell.x},${bell.y},${bell.z}`;
    const given = padGivenLoad();
    if (given.has(key)) return false;
    given.add(key);
    try { server.world.setDynamicProperty("rvb:pad_given", JSON.stringify([...given])); } catch (e) { noteError("villages/villages:givePadBlocks:L602", e); }
    let rest = 36;
    try {
        const inv = player.getComponent("minecraft:inventory")?.container;
        if (inv) {
            const leftover = inv.addItem(new server.ItemStack(PAD_BLOCK, rest));
            rest = leftover?.amount ?? 0;
        }
    } catch (e) { noteError("villages/villages:givePadBlocks:L610", e); }
    if (rest > 0) { try { player.dimension.spawnItem(new server.ItemStack(PAD_BLOCK, rest), player.location); } catch (e) { noteError("villages/villages:givePadBlocks:L611", e); } }
    return true;
}

// 建てた倉庫の建物(第一段階)を、村のレコードに登録する。検知だけの村(lightRec)なら格上げし、無ければ新しく作る。
// 容器のスロットは、日ごとに段階が進むたび(placeHouseStage)に増える。
// 村の登録時に、看板などに使う言語を選ばせる。看板は村の全員が同じものを見るので、人ごとには変えられない。
// まず登録した人の言語を入れておき(選ぶ前でも看板は書ける)、画面で日本語か英語かを選んでもらう。
function askVillageLang(player, rec) {
    if (!rec) return;
    if (rec.lang !== "ja" && rec.lang !== "en") { try { rec.lang = player ? getLang(player) : "ja"; whSave(rec); } catch (e) { noteError("villages/villages:askVillageLang:init", e); } }
    if (!player || rec.langAsked) return;
    rec.langAsked = true; whSave(rec);
    (async () => {
        try {
            const f = new ActionFormData().title(tr(player, "村の言語", "Village language")).body(tr(player,
                "この村の看板(掲示板など)に書く言語を選んでください。看板は村の全員が同じものを見るので、人ごとには変えられません。メニューやメッセージは、それぞれの人の言語で出ます。",
                "Choose the language for this village's signs (the village board and so on). Everyone sees the same sign, so it cannot differ per person. Menus and messages still follow each player's own language."));
            f.button("日本語"); f.button("English");
            const r = await showFormRetry(player, f);
            if (!r || r.canceled || r.selection === undefined) return;
            rec.lang = r.selection === 0 ? "ja" : "en"; whSave(rec);
            player.sendMessage(tr(player, `§a[BMH 村]§r 看板の言語を${rec.lang === "ja" ? "日本語" : "英語"}にしました。看板は次の更新で書き換わります`, `§a[BMH Village]§r Sign language set to ${rec.lang === "ja" ? "Japanese" : "English"}. Signs update on the next refresh`));
        } catch (e) { noteError("villages/villages:askVillageLang", e); }
    })();
}

function attachHouse(dim, bell, house, lightRec, player) {
    const msgText = house.pad?.length ? "§e[BMH 村]§r 用意された土台に倉庫の建物を建て始めました(全5段階・1日1段階、保護つき)" : "§e[BMH 村]§r 倉庫の建物を建て始めました(全5段階・1日1段階、保護つき)";
    let rec = lightRec;
    if (rec) {
        rec.blocks = house.blocks; rec.slots = house.slots; rec.placed = true; rec.house = house.house;
        rec.found = house.found; rec.pad = house.pad; rec.mat = house.mat;
        delete rec.detectOnly;
    } else {
        rec = { id: `wh${whSeq++}`, dim: dim.id, bell: [bell.x, bell.y, bell.z], blocks: house.blocks, slots: house.slots, placed: true, house: house.house, found: house.found, pad: house.pad, mat: house.mat, lastFeedDay: -1 };
        whCache.set(rec.id, rec);
    }
    whSave(rec);
    whRebuildSet();
    askVillageLang(player, rec);
    try { player?.sendMessage(msgText); } catch (e) { noteError("villages/villages:attachHouse", e); }
    return rec;
}

// 骨ブロックのメニューから、村の倉庫を建てる(第一段階)。骨ブロックを中心に 6x6 の土台を敷き、鐘と同期して、
// 従来の倉庫の建築と同じ登録(村のレコードの house / pad と、容器スロット)をする。村人の人数の条件はない(自分で建てる操作のため)。
// 戻り値: { ok, reason } reason: no_bell | exists | blocked | no_room | failed
export function buildWarehouseFromBone(player, bone) {
    whLoad();
    const dim = player.dimension;
    const say = (m) => { try { player.sendMessage(m); } catch (e) { noteError("villages/villages:buildWarehouseFromBone:msg", e); } };
    const bell = findBellNear(dim, bone, 24);
    if (!bell) { say(tr(player, "§c[BMH 村]§r 鐘の近く(24m以内)でなければ、村の倉庫は建てられません", "§c[BMH Village]§r A village warehouse can only be built within 24 m of a bell")); return { ok: false, reason: "no_bell" }; }
    let lightRec = null;
    for (const rec of whCache.values()) {
        if (rec.dim !== dim.id) continue;
        if (!bellsOf(rec).some((b) => Math.hypot(b[0] - bell.x, b[1] - bell.y, b[2] - bell.z) <= MERGE_RANGE)) continue;
        if (rec.detectOnly) { lightRec = rec; continue; }
        say(tr(player, "§e[BMH 村]§r この村には、すでに倉庫があります", "§e[BMH Village]§r This village already has a warehouse")); return { ok: false, reason: "exists" };
    }
    const ax = bone.x - 2, az = bone.z - 2, y = bone.y;
    for (let x = ax; x < ax + 6; x++) for (let z = az; z < az + 6; z++) {
        if (whProtected.has(whKey(dim.id, x, y, z))) { say(tr(player, "§c[BMH 村]§r 保護された建物と重なるため、ここには建てられません", "§c[BMH Village]§r It overlaps a protected building, so you cannot build here")); return { ok: false, reason: "blocked" }; }
        for (let yy = y + 1; yy <= y + 6; yy++) {
            const b = getBlockSafe(dim, { x, y: yy, z });
            const t = b?.typeId;
            if (!t || !(t === "minecraft:air" || t.includes("water") || isPlant(t))) { say(tr(player, "§c[BMH 村]§r 上の空間(6x6x6)に、ブロックがあります。片付けてください", "§c[BMH Village]§r There are blocks in the space above (6x6x6). Please clear them")); return { ok: false, reason: "no_room" }; }
        }
    }
    const pad = [];
    for (let x = ax; x < ax + 6; x++) for (let z = az; z < az + 6; z++) {
        const b = getBlockSafe(dim, { x, y, z });
        if (b && b.typeId !== PAD_BLOCK) { try { b.setType(PAD_BLOCK); } catch (e) { noteError("villages/villages:buildWarehouseFromBone:pad", e); } }
        pad.push([x, y, z]);
    }
    const house = buildHouseOnPad(dim, bell, { ax, az, y });
    if (!house) { say(tr(player, "§c[BMH 村]§r 倉庫を建てられませんでした", "§c[BMH Village]§r The warehouse could not be built")); return { ok: false, reason: "failed" }; }
    attachHouse(dim, bell, house, lightRec, player);
    return { ok: true, reason: "" };
}

// 鐘1つに対する登録処理。巡回(自動)と、骨ブロックから倉庫を建てる時(buildWarehouseFromBone)から呼ばれる。
// verbose=true の時は、失敗理由をその場でメッセージで返す。
// 戻り値: 登録・統合など何か処理したら true。
function tryRegisterBell(dim, bell, player, verbose, contract = false) {
    // 村人の数は先に数える。契約(鐘にインク)では、統合・鐘の追加より前に人数の関門を通す。
    let nearVillagers = 0;
    try { nearVillagers = dim.getEntities({ type: "minecraft:villager_v2", location: { x: bell.x, y: bell.y, z: bell.z }, maxDistance: 32 }).length; } catch (e) { noteError("villages/villages:tryRegisterBell:L646", e); }
    const noVillagerGate = contract && nearVillagers < 2;
    // 検知は鐘が錨 (作者の指定): 倉庫の登録ゲート (村人2人) とは別に、
    // 鐘だけでも「検知のみ」の村として登録し、建物の検出と公開を始める。
    // 村人が揃えば同じレコードが倉庫つきの村へ格上げされる。
    let lightRec = null;
    for (const rec of whCache.values()) {
        if (rec.dim !== dim.id) continue;
        if (!bellsOf(rec).some((b) => Math.hypot(b[0] - bell.x, b[1] - bell.y, b[2] - bell.z) <= MERGE_RANGE)) continue;
        if (rec.detectOnly) { lightRec = rec; break; }
        if (contract && bellsOf(rec).some((b) => b[0] === bell.x && b[1] === bell.y && b[2] === bell.z)) {
            try { player?.sendMessage(tr(player, "§e[BMH 村]§r この鐘の村は、すでに契約済みです", "§e[BMH Village]§r The village of this bell is already under contract")); } catch (e) { noteError("villages/villages:tryRegisterBell:already", e); }
            return false;
        }
        if (noVillagerGate) {
            try { player?.sendMessage(tr(player, `§c[BMH 村]§r 村人が${nearVillagers}人しかいないため、契約できません(鐘の周り32m以内に2人以上必要です)`, `§c[BMH Village]§r Only ${nearVillagers} villager(s) nearby, so the contract cannot be signed (2 or more within 32 m of the bell are needed)`)); } catch (e) { noteError("villages/villages:tryRegisterBell:gate-merge", e); }
            return false;
        }
        if (!bellsOf(rec).some((b) => b[0] === bell.x && b[1] === bell.y && b[2] === bell.z)) {
            rec.bells = [...bellsOf(rec), [bell.x, bell.y, bell.z]];
            whSave(rec);
            try { player.sendMessage(tr(player, `§a[BMH]§r この鐘は近くの村と同じ村として扱います（鐘 ${rec.bells.length}つ・倉庫は1つ）`, `§a[BMH]§r This bell is treated as part of the nearby village (${rec.bells.length} bells, one warehouse)`)); } catch (e) { noteError("villages/villages:tryRegisterBell:L631", e); }
        }
        return true;
    }
    if (lightRec && !noVillagerGate && !bellsOf(lightRec).some((b) => b[0] === bell.x && b[1] === bell.y && b[2] === bell.z)) {
        lightRec.bells = [...bellsOf(lightRec), [bell.x, bell.y, bell.z]];
        whSave(lightRec);
    }
    // 新規登録のゲート: 鐘の周りに村人が複数(2人以上)
    // いなければ、まだ村として扱わない。鐘だけ置いた場所(村作りの途中や
    // 実験)で勝手に倉庫を建てないため。既存レコードの村は対象外。
    // bell は findBellNear が返す {x,y,z} の素のオブジェクトで
    // location プロパティを持たない。0.1.4 で bell.location を渡していたため
    // 例外で常に0人になり、新規登録が全部止まっていた。
    // 契約(鐘にインクを使う)でないときは、検知だけの村として登録する。倉庫は建てない。
    if (!contract) {
        if (!lightRec) {
            const rec = { id: `wh${whSeq++}`, dim: dim.id, bell: [bell.x, bell.y, bell.z], bells: [[bell.x, bell.y, bell.z]], blocks: [], slots: 0, placed: false, detectOnly: true, lastFeedDay: -1 };
            whCache.set(rec.id, rec);
            whSave(rec);
            whRebuildSet();
            try { scanSite(dim, rec); } catch (e) { reportError("鐘の検知スキャン", e); }
            refreshVillages();
            try { player?.sendMessage(tr(player, "§a[BMH 村]§r 鐘を検知しました。この場所を村として建物の検知を始めます。鐘にインクを使って契約すると、村の倉庫が建ちます", "§a[BMH Village]§r Bell detected. Building detection has started here. Use ink on the bell to sign the contract and the village warehouse will be built")); } catch (e) { noteError("villages/villages:tryRegisterBell:detect", e); }
        }
        return true;
    }
    // 契約: 鐘の周りに村人が複数(2人以上)いること。鐘だけ置いた場所(村作りの途中や実験)で倉庫を建てないため。
    if (noVillagerGate) {
        try { player?.sendMessage(tr(player, `§c[BMH 村]§r 村人が${nearVillagers}人しかいないため、契約できません(鐘の周り32m以内に2人以上必要です)`, `§c[BMH Village]§r Only ${nearVillagers} villager(s) nearby, so the contract cannot be signed (2 or more within 32 m of the bell are needed)`)); } catch (e) { noteError("villages/villages:tryRegisterBell:L658", e); }
        return false;
    }
    // 倉庫は建物(土台 or 道辿り探索+整地+5段階)のみ。チェスト直置きは禁止。
    // 建てる場所が無い村では、骨ブロック36個を渡して土台を敷いてもらう(インクは減らさない)。
    const house = buildHouse(dim, bell);
    if (house) { attachHouse(dim, bell, house, lightRec, player); return "built"; }
    if (givePadBlocks(player, bell)) {
        try { player?.sendMessage(tr(player, "§e[BMH 村]§r 倉庫を建てる場所がありません。骨ブロックを36個渡しました。鐘の近くに平らに6x6で敷いて、もう一度、蔵の門番に頼むか鐘にインクを使ってください(インクは減っていません)", "§e[BMH Village]§r There is no place to build a warehouse. You were given 36 bone blocks. Lay them flat in a 6x6 near the bell, then ask the Storehouse Keeper again or use ink on the bell (the ink was not used up)")); } catch (e) { noteError("villages/villages:tryRegisterBell:pad", e); }
    } else {
        try { player?.sendMessage(tr(player, "§e[BMH 村]§r この村には骨ブロックを渡し済みです。鐘の近くに平らに6x6で敷いて、もう一度、蔵の門番に頼むか鐘にインクを使ってください(インクは減っていません)", "§e[BMH Village]§r Bone blocks were already given for this village. Lay them flat in a 6x6 near the bell, then ask the Storehouse Keeper again or use ink on the bell (the ink was not used up)")); } catch (e) { noteError("villages/villages:tryRegisterBell:L692", e); }
    }
    return false;
}

// 鐘にインクを使った時の契約。成功したらインクを1つ減らす。
function contractBell(player, bell) {
    whLoad();
    const r = tryRegisterBell(player.dimension, bell, player, true, true);
    if (r !== "built") return;
    try {
        const inv = player.getComponent("minecraft:inventory")?.container;
        const slot = player.selectedSlotIndex;
        const it = inv?.getItem(slot);
        if (it && it.typeId === INK_ID) { if (it.amount > 1) { it.amount -= 1; inv.setItem(slot, it); } else inv.setItem(slot, undefined); }
    } catch (e) { noteError("villages/villages:contractBell:consume", e); }
}
const INK_ID = "minecraft:ink_sac";

// 蔵の門番の画面から「倉庫を建ててもらう」。素材もお金もいらない。インクの契約と同じ、村人2人以上・建て場所の条件で建築を始める。
// core は鐘のコア({ dimId, x, y, z })。戻り値: "built"(建て始めた) | "merged"(近くの村の倉庫に統合した) | "refused"(条件を満たさない。理由は本人へメッセージ済み)
export function requestWarehouse(player, core) {
    whLoad();
    let dim;
    try { dim = server.world.getDimension(core.dimId); } catch (e) { noteError("villages/villages:requestWarehouse:dim", e); return "refused"; }
    const r = tryRegisterBell(dim, { x: core.x, y: core.y, z: core.z }, player, true, true);
    return r === "built" ? "built" : r ? "merged" : "refused";
}

const ABANDON_DAYS = 7;
 // 休止がこの日数続いたら廃村にする 
const whLastTouch = new Map();

// このファイルの起動時の処理(購読・定期処理)。main.js が決まった順に呼ぶ。
export function init_villages() {

try {
    server.world.beforeEvents.playerInteractWithBlock.subscribe((ev) => {
        if (!ev.isFirstEvent || !ev.block || ev.block.typeId !== "minecraft:bell") return;
        if (!ev.itemStack || ev.itemStack.typeId !== INK_ID) return;
        ev.cancel = true;
        const player = ev.player, bell = { x: ev.block.x, y: ev.block.y, z: ev.block.z };
        server.system.run(() => { try { contractBell(player, bell); } catch (e) { reportError("村の契約", e, player); } });
    });
} catch (e) { noteError("villages/villages:contractHook", e); }

try {
    server.world.beforeEvents.playerBreakBlock.subscribe((ev) => {
        const b = ev.block;
        const inBase = inBaseBox(b.dimension.id, b.x, b.y, b.z);
        if (!inBase && !whProtected.has(whKey(b.dimension.id, b.x, b.y, b.z))) return;
        ev.cancel = true;
        if (inBase) {
            const p0 = ev.player;
            server.system.run(() => { try { p0.sendMessage(tr(p0, "§e[BMH 村]§r 建築中の土地です。完成するまで、ブロックは壊せません", "§e[BMH Village]§r This land is under construction. Blocks cannot be broken until it is finished")); } catch (e) { noteError("villages/villages:baseBreak", e); } });
            return;
        }
        // 保護の文言は対象で分ける: 制作物 (建物) の中はエリア保護の文言、
        // 村の倉庫ハウスは従来の文言 (2026-11-26 の指定)
        const est = estateVolumeAt(b.location, b.dimension.id);
        // メイスで建物をタップした時は解体の確認が別途開くので、保護の案内は出さない
        if (ev.itemStack?.typeId === "minecraft:mace" && est) return;
        const p = ev.player;
        server.system.run(() => { try { p.sendMessage(est
            ? tr(p, "§e[BMH 村]§r このエリアのブロックおよびチェストは保護されています", "§e[BMH Village]§r Blocks and chests in this area are protected")
            : tr(p, "§e[BMH 村]§r そのチェストは村の倉庫として保護されています", "§e[BMH Village]§r That chest is protected as the village warehouse")); } catch (e) { noteError("villages/villages:(コールバック: run):L717", e); } });
    });
} catch (e) { noteError("villages/villages:init_villages:L719", e); }

// 建築中の土地の中、区画整備の道の上には、ブロックを置かせない。置かれたら、すぐ空気に戻して、アイテムを返す
// (この版には置く前のイベントが無いため、置いたあとに戻す)。
try {
    server.world.afterEvents.playerPlaceBlock.subscribe((ev) => {
        const b = ev.block;
        let why = null;
        try {
            if (inBaseBox(b.dimension.id, b.x, b.y, b.z)) why = tr(ev.player, "建築中の土地です。完成するまで、ブロックは置けません", "This land is under construction. Blocks cannot be placed until it is finished");
            else if (inRoad(b.dimension.id, b.x, b.y, b.z)) why = tr(ev.player, "区画整備の道の上には、何も置けません", "Nothing can be placed on the roads of a plot layout");
        } catch (e) { noteError("villages/villages:placeCheck", e); }
        if (!why) return;
        const p = ev.player; const id = b.typeId;
        try { b.setType("minecraft:air"); } catch (e) { noteError("villages/villages:placeRevert", e); return; }
        try {
            if (p.getGameMode?.() !== "creative") p.getComponent("minecraft:inventory")?.container?.addItem(new server.ItemStack(id, 1));
        } catch (e) { noteError("villages/villages:placeReturn", e); }
        try { p.sendMessage(`§e[BMH 村]§r ${why}`); } catch (e) { noteError("villages/villages:placeMsg", e); }
    });
} catch (e) { noteError("villages/villages:init_villages:basePlace", e); }

try {
    server.world.beforeEvents.explosion.subscribe((ev) => {
        const all = ev.getImpactedBlocks();
        const kept = all.filter((b) => !whProtected.has(whKey(b.dimension.id, b.x, b.y, b.z)) && !inBaseBox(b.dimension.id, b.x, b.y, b.z));
        if (kept.length !== all.length) ev.setImpactedBlocks(kept);
    });
} catch (e) { noteError("villages/villages:init_villages:L727", e); }

 // recId -> 最後に見回りが触れた tick 
server.system.runInterval(() => {
    whLoad();
    mergePass();
    refreshVillages();
    for (const p of server.world.getPlayers()) { try { ensureVillage(p); } catch (e) { noteError("villages/villages:(コールバック: runInterval):L773", e); } }
    for (const rec of [...whCache.values()]) {
        let dim;
        try { dim = server.world.getDimension(rec.dim); } catch (e) { noteError("villages/villages:(コールバック: runInterval):L777", e); continue; }
        const bellLoc = { x: rec.bell[0], y: rec.bell[1], z: rec.bell[2] };
        let playersNear = [];
        try { playersNear = dim.getEntities({ type: "minecraft:player", location: bellLoc, maxDistance: 64 }); } catch (e) { noteError("villages/villages:(コールバック: runInterval):L779", e); }
        if (playersNear.length === 0) continue; // 読み込まれていない村は判定しない
        let villagers = [];
        const seenV = new Set();
        for (const b of bellsOf(rec)) {
            let vs = [];
            try { vs = dim.getEntities({ type: "minecraft:villager_v2", location: { x: b[0], y: b[1], z: b[2] }, maxDistance: 48 }); } catch (e) { noteError("villages/villages:(コールバック: runInterval):L785", e); }
            for (const v of vs) if (!seenV.has(v.id)) { seenV.add(v.id); villagers.push(v); }
        }
        // 鐘が数えた村人の数を台帳に残す (人頭税の課税標準)。
        // BMH の村システムの人口記録 (recordPopulation) に合わせて
        // 大人/子供に分けて残す。
        {
            const babies = villagers.filter((v) => isBabyV(v)).length;
            const pop = { a: villagers.length - babies, b: babies };
            if (JSON.stringify(rec.censusPop ?? null) !== JSON.stringify(pop)) { rec.censusPop = pop; whSave(rec); }
        }
        if (rec.detectOnly) { try { siteOf(dim, rec); } catch (e) { noteError("villages/villages:(コールバック: runInterval):L796", e); } continue; }
        if (villagers.length === 0) {
            // 敗北してもレコードは消さない。初回の倉庫を記憶した
            // まま休止し、村人が戻れば再開する(再登録で積み増す経路を断つ)
            // ただし休止が ABANDON_DAYS 続いたら廃村として
            // レコードを消し、保護を解除する(チェスト自体は残る。再登録時は
            // 地面ガード+発見チェスト経路で積み増しにならない)。
            if (!rec.dormant) {
                rec.dormant = true;
                rec.dormantDay = worldDay();
                whSave(rec);
                for (const p of playersNear) { try { p.sendMessage(tr(p, "§e[BMH 村]§r 村人がいなくなったため、倉庫を休止しました(倉庫と保護はそのまま残ります)", "§e[BMH Village]§r No villagers are left, so the warehouse is dormant (the warehouse and its protection remain)")); } catch (e) { noteError("villages/villages:(コールバック: runInterval):L807", e); } }
            }
            if (rec.dormantDay === undefined) rec.dormantDay = worldDay();
            if (worldDay() - rec.dormantDay >= ABANDON_DAYS) {
                whDelete(rec);
                whRebuildSet();
                for (const p of playersNear) { try { p.sendMessage(tr(p, "§e[BMH 村]§r 長く村人が戻らないため、廃村として倉庫の保護を解除しました", "§e[BMH Village]§r Villagers have been gone for a long time, so the village is abandoned and the warehouse protection was removed")); } catch (e) { noteError("villages/villages:(コールバック: runInterval):L813", e); } }
            }
            continue;
        }
        // 休止中の村は、村人が戻れば自動で再開する(エメラルドブロックでの手動再開は廃止)
        if (rec.dormant) {
            rec.dormant = false;
            rec.dormantDay = undefined;
            whSave(rec);
            whRebuildSet();
            for (const p of playersNear) { try { p.sendMessage(tr(p, "§e[BMH 村]§r 村人が戻ったので、倉庫を再開しました", "§e[BMH Village]§r Villagers are back, so the warehouse resumed")); } catch (e) { noteError("villages/villages:resume", e); } }
        }
        // 不在の判定は「日付」ではなく見回りの間隔(tick)で見る。
        // の日付判定は、住み続けている村でも日が変わるたびに誤発していた。
        // 見回りは村にプレイヤーがいる間だけ村に触れるので、間隔が大きく空いた
        // ときだけ「不在だった」とみなす。変換系は概算の対象外(従来通り)。
        {
            const nowT = server.system.currentTick;
            const prevT = whLastTouch.get(rec.id);
            whLastTouch.set(rec.id, nowT);
            if (prevT !== undefined && nowT - prevT >= 16000) {
                const gap = Math.min(7, Math.max(1, Math.round((nowT - prevT) / 24000)));
                catchUpProduction(dim, rec, villagers, gap);
                for (const p of playersNear) { try { p.sendMessage(tr(p, `§e[BMH 村]§r 不在だった ${gap}日分 の生産を概算で振り込みました`, `§e[BMH Village]§r Credited a rough estimate of production for the ${gap} day(s) you were away`)); } catch (e) { noteError("villages/villages:(コールバック: runInterval):L831", e); } }
            }
        }
        // 発見チェストで登録された村は、自作へ格上げする
        // (中身は移し、移し切れなかった分は旧チェストに残す。旧チェストは保護を外す)
        // 格上げ先は建物を優先する 
        if (rec.placed === false && !whUpgradeTried.has(rec.id)) {
            whUpgradeTried.add(rec.id);
            const house = buildHouse(dim, bellLoc);
            if (house) {
                moveAllItems(dim, rec, { slots: house.slots });
                rec.blocks = house.blocks;
                rec.slots = house.slots;
                rec.house = house.house;
                rec.found = house.found;
                rec.pad = house.pad;
                rec.mat = house.mat;
                rec.placed = true;
                whSave(rec);
                whRebuildSet();
                for (const p of playersNear) { try { p.sendMessage(tr(p, "§e[BMH 村]§r 倉庫の建物を建て始めました(全5段階・1日1段階)", "§e[BMH Village]§r Started building the warehouse (5 stages, one per day)")); } catch (e) { noteError("villages/villages:(コールバック: runInterval):L851", e); } }
            }
            // 格上げ先は建物のみ(チェスト直置きは禁止)。
            // 建てられない村は発見チェストのまま残る。
        }
        // 旧版のチェスト積みで登録された村は、建てられる
        // 状況になっていたら建物へ建て替える(中身は移し、空になった旧
        // チェストは撤去する。物が残っているチェストはそのまま残す)。
        if (rec.placed !== false && !rec.house && !whUpgradeTried.has(rec.id)) {
            whUpgradeTried.add(rec.id);
            const house = buildHouse(dim, bellLoc);
            if (house) {
                const oldBlocks = rec.blocks;
                moveAllItems(dim, rec, { slots: house.slots });
                rec.blocks = house.blocks;
                rec.slots = house.slots;
                rec.house = house.house;
                rec.found = house.found;
                rec.pad = house.pad;
                rec.mat = house.mat;
                rec.placed = true;
                whSave(rec);
                whRebuildSet();
                for (const [x, y, z, t] of oldBlocks) {
                    if (t !== "minecraft:chest" && t !== "minecraft:trapped_chest") continue;
                    const b = getBlockSafe(dim, { x, y, z });
                    if (!b || (b.typeId !== "minecraft:chest" && b.typeId !== "minecraft:trapped_chest")) continue;
                    let has = false;
                    try {
                        const inv = b.getComponent("minecraft:inventory")?.container;
                        if (inv) { for (let i = 0; i < inv.size; i++) { if (inv.getItem(i)) { has = true; break; } } }
                    } catch (e) { noteError("villages/villages:(コールバック: runInterval):L882", e); }
                    if (!has) { try { b.setType("minecraft:air"); } catch (e) { noteError("villages/villages:(コールバック: runInterval):L883", e); } }
                }
                for (const p of playersNear) { try { p.sendMessage(tr(p, "§e[BMH 村]§r 倉庫をチェスト積みから建物に建て替えました", "§e[BMH Village]§r Rebuilt the warehouse from stacked chests into a building")); } catch (e) { noteError("villages/villages:(コールバック: runInterval):L885", e); } }
            }
        }
        // 建物の段階を1日1つ進める
        if (rec.house && rec.house.stage < HOUSE_STAGES) {
            const day = worldDay();
            if (day > (rec.house.day ?? 0)) {
                placeHouseStage(dim, rec, rec.house.stage + 1);
                rec.house.day = day;
                whSave(rec);
                whRebuildSet();
            }
        }
        if (rec.house) {
            // 建物は設計図と違うブロックになっていたら置き直す(種類だけを見る。
            // 階段の角のような細部の state はエンジン側の自動計算に任せる)
            for (const hb of housePlacedBlocks(rec)) {
                const b = getBlockSafe(dim, hb);
                if (!b) continue;
                if (b.typeId !== hb.t) {
                    try { b.setPermutation(server.BlockPermutation.resolve(hb.t, hb.s)); }
                    catch { try { b.setType(hb.t); } catch (e) { noteError("villages/villages:(コールバック: runInterval):L906", e); } }
                }
            }
            for (const [x, y, z] of rec.found ?? []) {
                const b = getBlockSafe(dim, { x, y, z });
                if (b && b.typeId === "minecraft:air") { try { b.setType("minecraft:dirt"); } catch (e) { noteError("villages/villages:(コールバック: runInterval):L911", e); } }
            }
            // 指定の土台は倉庫が建ったら壁材に変える 。
            // 変換後は壁材として保護し、変換前は骨ブロックとして戻す 。
            if (rec.pad?.length && !rec.padDone) { convertPad(dim, rec); if (rec.padDone) whSave(rec); }
            for (const [x, y, z] of rec.pad ?? []) {
                const b = getBlockSafe(dim, { x, y, z });
                if (!b) continue;
                if (rec.padDone) {
                    const want = (WAREHOUSE_MATS[rec.mat ?? "birch"] ?? WAREHOUSE_MATS.birch).cobble;
                    if (b.typeId !== want) { const perm = padWallPermutation(rec); if (perm) { try { b.setPermutation(perm); } catch (e) { noteError("villages/villages:(コールバック: runInterval):L921", e); } } }
                } else if (b.typeId === "minecraft:air") { try { b.setType(PAD_BLOCK); } catch (e) { noteError("villages/villages:(コールバック: runInterval):L922", e); } }
            }
            // 再開マーカー等の付属ブロック(チェスト以外)も空気化したら戻す
            for (const [x, y, z, t] of rec.blocks) {
                if (!t || t === "minecraft:chest" || t === "minecraft:trapped_chest") continue;
                const b = getBlockSafe(dim, { x, y, z });
                if (b && b.typeId === "minecraft:air") { try { b.setType(t); } catch (e) { noteError("villages/villages:(コールバック: runInterval):L928", e); } }
            }
        } else {
            for (const [x, y, z, t] of rec.blocks) {
                const want = t ?? "minecraft:chest";
                const b = getBlockSafe(dim, { x, y, z });
                if (!b) continue;
                if (want === "minecraft:chest" || want === "minecraft:trapped_chest") {
                    if (b.typeId !== "minecraft:chest" && b.typeId !== "minecraft:trapped_chest") { try { b.setType(want); } catch (e) { noteError("villages/villages:(コールバック: runInterval):L936", e); } }
                } else if (b.typeId === "minecraft:air") {
                    try { b.setType(want); } catch (e) { noteError("villages/villages:(コールバック: runInterval):L938", e); }
                }
            }
        }
        ensureSign(dim, rec);
        try { updateBoard(dim, rec, villagers); } catch (e) { reportError("掲示板", e); }
        maybeSortWarehouse(dim, rec);
        let tod = 0;
        try { tod = server.world.getTimeOfDay(); } catch (e) { noteError("villages/villages:(コールバック: runInterval):L946", e); }
        fletcherConversion(dim, rec, tod);
    }
}, 200);
}
