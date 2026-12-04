// estates.js — 村・不動産まわりを機能ごとに分けたファイル
import { tr, isJa, customName, bldName } from "../common/bi.js";
import { itemLabel } from "../economy/item-names.js";
import * as server from "@minecraft/server";
import { ActionFormData } from "@minecraft/server-ui";
import { getBlockSafe } from "../common/util.js";
import { materialsOf, CUSTOMS, rotateCustomEntry, rotPoint } from "./customs.js";
import { COSTS, BUILDINGS } from "../villages/village-data.js";
import { villageRecordNear, whRebuildSet, baseBoxList } from "../villages/villages.js";
import { whCount, whTake } from "../villages/engine.js";
import { findOriginBone, reportError } from "../common/base.js";
import { bmhPools } from "./build-menu.js";
import { aboveClearGen } from "../common/tools.js";
import { gauge } from "./mine.js";
import { initElevator } from "./elevator.js";
import { shared } from "../common/state.js";
import { noteError } from "../diag/errors.js";
import { prefOn } from "../common/prefs.js";
import { resolveOrigin } from "./plots.js";


// ---------- 窓 (server-ui) の共通部品 ----------
// 作者の判断 (2026-11-25) で server-ui を依存に足し、選択・確認・投票・情報表示には
// 窓を使えるようにした (CONVENTIONS の 規則を改訂)。タップ直後はクライアントが
// UserBusy を返しやすいので、少し待って再試行する。
function waitTicks(n) {
    return new Promise((res) => {
        let t = 0;
        const iv = server.system.runInterval(() => { if (++t >= n) { server.system.clearRun(iv); res(); } }, 1);
    });
}

export async function showFormRetry(player, form, tries = 12) {
    for (let i = 0; i < tries; i++) {
        try {
            const r = await form.show(player);
            if (r && r.cancelationReason === "UserBusy") { await waitTicks(10); continue; }
            return r;
        } catch (e) { noteError("estates/estates:showFormRetry:L35", e); return undefined; }
    }
    return undefined;
}

export async function askYesNo(player, title, body) {
    const form = new ActionFormData().title(title).body(body);
    form.button(tr(player, "はい", "Yes"));
    form.button(tr(player, "いいえ", "No"));
    const res = await showFormRetry(player, form);
    if (!res || res.canceled || res.selection === undefined) return undefined;
    return res.selection === 0;
}


// ---------- 村側の制作物 (配置・素材・登録・保護) ----------
// Village Library で実証した層テキスト配置を移植したもの。操作はブロック方式の
// 流儀に寄せ、骨ブロックを原点にプレイヤーの向きで回転して建てる。素材は村の倉庫
// (登録済みの村が近くにあれば) か、近くのチェストから払う。建物は不動産として
// getEstates() で BMH に渡す。鉱山のダンジョンと港のワープは /で中身を繋ぐ。
const EST_IDS_KEY = "rvb:est_ids";

export const estCache = new Map();

let estLoaded = false;

export function estReset() { estCache.clear(); estLoaded = false; }

export function estLoad() {
    if (estLoaded) return;
    estLoaded = true;
    try {
        const ids = JSON.parse(server.world.getDynamicProperty(EST_IDS_KEY) ?? "[]");
        for (const id of ids) {
            const raw = server.world.getDynamicProperty(`rvb:est:${id}`);
            if (raw) { const r = JSON.parse(raw); estCache.set(r.id, r); }
        }
    } catch (e) { noteError("estates/estates:estLoad:L69", e); }
}

export function estSave(rec) {
    estCache.set(rec.id, rec);
    try {
        server.world.setDynamicProperty(`rvb:est:${rec.id}`, JSON.stringify(rec));
        server.world.setDynamicProperty(EST_IDS_KEY, JSON.stringify([...estCache.keys()]));
    } catch (e) { noteError("estates/estates:estSave:L77", e); }
}

// 登録を消さずに【破棄】にする(null 参照を避けるため。記録は残し、再建は新しいIDで登録する)。
// 破棄された登録は、保護・クリック判定・鉱山や港の一覧・建物ボーナスには数えない。
export const estLive = (e) => !!e && e.status !== "destroyed";
export function estDestroy(rec) {
    rec.status = "destroyed";
    rec.destroyedDay = (() => { try { return server.world.getDay(); } catch { return null; } })();
    delete rec.counters;
    estSave(rec);
}
export const estLabel = (rec, name) => `${name}${estLive(rec) ? "" : "【破棄】"}`;

// 不動産の一覧(BMH が建物ボーナスや鉱山・港の有無を読む)。登録は常に estCache が持つ。
export function getEstates() {
    estLoad();
    return [...estCache.values()];
}

function isDeferredBlock(name, states) {
    if (name === "minecraft:reeds" || name === "minecraft:bamboo" || name === "minecraft:bamboo_sapling") return true;
    if (name === "minecraft:lantern" || name === "minecraft:soul_lantern") return true;
    if (name.endsWith("_wall_sign") || name.endsWith("_wall_torch") || name.endsWith("_wall_hanging_sign")) return true;
    if ((name === "minecraft:torch" || name === "minecraft:soul_torch") && states && states.torch_facing_direction && states.torch_facing_direction !== "up") return true;
    if (name.includes("trapdoor")) return true;
    if (name.includes("door")) return true;
    if (name.endsWith("_carpet")) return true;
    if (name === "minecraft:sunflower" || name === "minecraft:lilac" || name === "minecraft:rose_bush" || name === "minecraft:peony" || name === "minecraft:tall_grass" || name === "minecraft:large_fern" || name === "minecraft:pitcher_plant") return true;
    return false;
}

function isFragileBlock(name) {
    // 付着物は最後に置く (2026-11-26 の規則): エンドロッド・看板・
    // ボタン・感圧板・額縁など、支えや隣のブロックに依存するものは、建物が
    // 全部できてから置かないと、後の配置の更新で落ちて事故になる。
    if (name === "minecraft:end_rod" || name === "minecraft:frame") return true;
    if (name.includes("sign")) return true;
    if (name.endsWith("_button") || name.endsWith("_pressure_plate")) return true;
    if (name.endsWith("_wall_torch") || name.endsWith("_wall_banner")) return true;
    return false;
}

function* placeCustomGen(dim, origin, c, stats, prog) {
    // Village Library v055 の placeCustomGen をそのまま移植し直した。
    // 以前の版は手順を落としていた (地面より下の "." を空気にして底が抜ける、
    // 水を先に置いて外へ溢れる、読めなかったセルの再試行が無い、など)。
    // 手順: 本体 (下層の "." は地面を残す / 水は後回し) → サトウキビの水 →
    // 付け直し (下の段から) → 再試行 → 水の後置きと水没 → 余分な水没を外す →
    // dry → extras → サトウキビ (最後)。
    if (!c) throw new Error("custom entry missing");
    const cache = new Map();
    const perm = (sym) => {
        if (cache.has(sym)) return cache.get(sym);
        let p = null;
        if (sym === ".") { try { p = server.BlockPermutation.resolve("minecraft:air"); } catch (e) { noteError("estates/estates:perm:L129", e); } }
        else {
            const [name, states] = c.palette[sym];
            try { p = server.BlockPermutation.resolve(name, states || {}); }
            catch { try { p = server.BlockPermutation.resolve(name); } catch { try { p = server.BlockPermutation.resolve("minecraft:air"); } catch (e) { noteError("estates/estates:perm:L133", e); } } }
        }
        cache.set(sym, p);
        return p;
    };
    const depth = c.depth || 0; // 原点より下の段数 (layers[0] は origin.y - depth)
    // 港ピースの配置ルール: 青氷は各列の表面1層だけ水源に置換し、それより下は置かない
    let iceTop = null, waterPerm = null;
    if (c.blueIceToWater) {
        iceTop = new Map();
        for (let y = 0; y < c.layers.length; y++) for (let z = 0; z < c.layers[y].length; z++) for (let x = 0; x < c.layers[y][z].length; x++) {
            const s = c.layers[y][z][x];
            if (s !== "." && c.palette[s] && c.palette[s][0] === "minecraft:blue_ice") iceTop.set(x + "," + z, y);
        }
        try { waterPerm = server.BlockPermutation.resolve("minecraft:water"); } catch (e) { noteError("estates/estates:placeCustomGen:L147", e); }
    }
    const place = (x, y, z, sym) => {
        const b = getBlockSafe(dim, { x: origin.x + x, y: origin.y - depth + y, z: origin.z + z });
        if (!b) return false; // チャンク未読込 — 集めて後で再試行する
        if (iceTop && sym !== "." && c.palette[sym] && c.palette[sym][0] === "minecraft:blue_ice") {
            if (y !== iceTop.get(x + "," + z)) return true; // 深い青氷は置かない
            try { if (waterPerm) b.setPermutation(waterPerm); } catch (e) { noteError("estates/estates:place:L154", e); }
            return true;
        }
        try { const p = perm(sym); if (p) b.setPermutation(p); } catch (e) { noteError("estates/estates:place:L157", e); }
        if (sym === ".") return true;
        // 置いたつもりで空気のまま (ID が引けず air に化けた等) を握り潰さない。
        // 読み直して確認し、setType → setblock の順に立て直す。それでも駄目なら
        // 失敗として返し、再試行と配置失敗の報告 (stats.failed) に乗せる。
        const want = c.palette[sym][0];
        const placed = () => { const nb = getBlockSafe(dim, b.location); return !!nb && nb.typeId !== "minecraft:air"; };
        if (placed()) return true;
        try { b.setType(want); const p2 = perm(sym); if (p2) b.setPermutation(p2); } catch (e) { noteError("estates/estates:place:L165", e); }
        if (placed()) return true;
        try {
            const st = c.palette[sym][1] || {};
            const parts = Object.entries(st).map(([k, v]) => `${JSON.stringify(k)}=${typeof v === "string" ? JSON.stringify(v) : v}`);
            dim.runCommand(`setblock ${b.location.x} ${b.location.y} ${b.location.z} ${want}${parts.length ? ` [${parts.join(",")}]` : ""}`);
        } catch (e) { noteError("estates/estates:place:L171", e); }
        return placed();
    };
    const missed = [];
    const deferred = [];
    const fragile = []; // 付着物は最終パスで置く
    const waters = []; // 水路の水ブロック (c.wet があるときだけ後置き)
    let sinceYield = 0;
    // パス1: 本体 (付け直し対象と水は集めるだけ)
    for (let y = 0; y < c.layers.length; y++) {
        const rows = c.layers[y];
        for (let z = 0; z < rows.length; z++) {
            for (let x = 0; x < rows[z].length; x++) {
                const sym = rows[z][x];
                if (y < depth && sym === ".") continue;
                if (sym !== "." && prog) prog.done++; // ゲージ用: 非空気セルを数える // 地面より下の「.」は地面をそのまま残す
                if (sym !== "." && c.wet && c.palette[sym] && c.palette[sym][0] === "minecraft:water") { waters.push([x, y, z, sym]); continue; } // 水は壁と畑が全部できてから置く (先に置くと外へ溢れる)
                if (sym !== "." && isFragileBlock(c.palette[sym][0])) { fragile.push([x, y, z, sym]); continue; }
                if (sym !== "." && isDeferredBlock(c.palette[sym][0], c.palette[sym][1])) { deferred.push([x, y, z, sym]); continue; }
                if (!place(x, y, z, sym)) missed.push([x, y, z, sym]);
                if (++sinceYield >= 256) { sinceYield = 0; yield; }
            }
        }
    }
    const caneWater = new Set(); // 水没させた階段のセル — これ以外は最後に水没を外す
    // パス1.5: サトウキビの水。土台の隣に水が無いと置いた直後の更新で壊れてしまう。
    // 元ワールドの水没リスト (c.wet) があるときは推測しない。
    {
        const nameAt = (x, y, z) => { const s = c.layers[y]?.[z]?.[x]; return s && s !== "." ? c.palette[s][0] : null; };
        const worldBlock = (x, y, z) => getBlockSafe(dim, { x: origin.x + x, y: origin.y - depth + y, z: origin.z + z });
        let warned = false;
        for (const [x, y, z, sym] of (c.wet ? [] : deferred)) {
            if (c.palette[sym][0] !== "minecraft:reeds" || nameAt(x, y - 1, z) === "minecraft:reeds") continue; // 土台の1本だけ見る
            const by = y - 1;
            const nbrs = [[x + 1, z], [x - 1, z], [x, z + 1], [x, z - 1]];
            if (nbrs.some(([nx, nz]) => nameAt(nx, by, nz) === "minecraft:water")) continue; // 水源/流水がデータにある
            let ok = false;
            for (const [nx, nz] of nbrs) {
                const nn = nameAt(nx, by, nz);
                if (!nn || !/_(stairs|slab)$/.test(nn)) continue;
                const nb = worldBlock(nx, by, nz);
                if (!nb) continue;
                try { if (!nb.isWaterlogged) nb.setWaterlogged(true); ok = true; caneWater.add(nx + "," + by + "," + nz); break; }
                catch (e) { if (!warned) { warned = true; console.warn("[BMH] sugar cane water (setWaterlogged): " + e); } }
            }
            if (!ok && !warned) { warned = true; console.warn("[BMH] sugar cane at " + x + "," + y + "," + z + ": no waterloggable neighbour"); }
        }
    }
    // パス2: 付け直し (下の段から順に — サトウキビや竹は下が先)
    deferred.sort((a, b) => a[1] - b[1] || a[2] - b[2] || a[0] - b[0]);
    const reeds = []; // サトウキビは建物ができあがった最後に置く
    for (const [x, y, z, sym] of deferred) {
        if (c.palette[sym][0] === "minecraft:reeds") { reeds.push([x, y, z, sym]); continue; }
        if (!place(x, y, z, sym)) missed.push([x, y, z, sym]);
        if (++sinceYield >= 256) { sinceYield = 0; yield; }
    }
    // 読めなかったセルの再試行 (読み込み待ちで数回まで粘る)
    for (let round = 0; round < 3 && missed.length; round++) {
        yield;
        const retry = missed.splice(0, missed.length);
        for (const [x, y, z, sym] of retry) if (!place(x, y, z, sym)) missed.push([x, y, z, sym]);
    }
    // 水の後置き。流水路 → 元ワールドで水没していた階段/ハーフブロック (c.wet) の順。
    if (c.wet) {
        for (const [x, y, z, sym] of waters) {
            if (!place(x, y, z, sym)) missed.push([x, y, z, sym]);
        }
        for (let round = 0; round < 3 && missed.length; round++) {
            yield;
            const retry = missed.splice(0, missed.length);
            for (const [x, y, z, sym] of retry) if (!place(x, y, z, sym)) missed.push([x, y, z, sym]);
        }
        let wetOk = 0, wetMiss = 0;
        for (const [x, y, z] of c.wet) {
            const b = getBlockSafe(dim, { x: origin.x + x, y: origin.y - depth + y, z: origin.z + z });
            if (!b) { wetMiss++; continue; }
            try { if (!b.isWaterlogged) b.setWaterlogged(true); caneWater.add(x + "," + y + "," + z); wetOk++; }
            catch (e) { wetMiss++; if (wetMiss === 1) console.warn("[BMH] wet setWaterlogged: " + e); }
            if (++sinceYield >= 256) { sinceYield = 0; yield; }
        }
        if (wetMiss > 0) console.warn(`[BMH] wet cells waterlogged ${wetOk}/${c.wet.length}`);
    }
    // 設置した全セルを見て、サトウキビ用に選んだ階段以外の水没を外す (前の建物の水の残りや
    // 水の回り込みで入口の段差などが水没していたため)。水ブロックそのものには触らない。
    {
        let cleared = 0;
        for (let y = 0; y < c.layers.length; y++) {
            const rows = c.layers[y];
            for (let z = 0; z < rows.length; z++) for (let x = 0; x < rows[z].length; x++) {
                const sym = rows[z][x];
                if (sym === "." || c.palette[sym][0] === "minecraft:water") continue;
                const b = getBlockSafe(dim, { x: origin.x + x, y: origin.y - depth + y, z: origin.z + z });
                if (!b) continue;
                try { if (b.isWaterlogged && !caneWater.has(x + "," + y + "," + z)) { b.setWaterlogged(false); cleared++; } } catch (e) { noteError("estates/estates:placeCustomGen:L264", e); }
                if (++sinceYield >= 256) { sinceYield = 0; yield; }
            }
        }
        if (cleared > 0) console.warn(`[BMH] waterlogging: stray cleared ${cleared}`);
    }
    // 水を要らない階段 (入口の段差など) は水没を外す
    for (const [x, y, z] of (c.dry || [])) {
        const b = getBlockSafe(dim, { x: origin.x + x, y: origin.y - depth + y, z: origin.z + z });
        if (b) { try { if (b.isWaterlogged) b.setWaterlogged(false); } catch (e) { noteError("estates/estates:placeCustomGen:L273", e); } }
    }
    // ブロックエンティティとエンティティは小さな構造物で再現 (回転は extras 自身の erot)
    for (const [name, x, y, z, , , erot] of (c.extras || [])) {
        try { dim.runCommand(`structure load ${name} ${origin.x + x} ${origin.y + y} ${origin.z + z}` + (erot ? ` ${erot * 90}_degrees` : "")); }
        catch (e) { console.warn("[BMH] extras " + name + ": " + e); }
    }
    // 最終パス: 付着物は建物が全部できてから (extras の後で) 置く。
    {
        fragile.sort((a, b) => a[1] - b[1] || a[2] - b[2] || a[0] - b[0]);
        const missedFragile = [];
        for (const [x, y, z, sym] of fragile) {
            if (!place(x, y, z, sym)) missedFragile.push([x, y, z, sym]);
            if (++sinceYield >= 256) { sinceYield = 0; yield; }
        }
        for (let round = 0; round < 3 && missedFragile.length; round++) {
            yield;
            const retry = missedFragile.splice(0, missedFragile.length);
            for (const [x, y, z, sym] of retry) if (!place(x, y, z, sym)) missedFragile.push([x, y, z, sym]);
        }
        missed.push(...missedFragile);
    }
    // 最後にサトウキビ。水・階段・土台がすべてできてから置く。
    {
        const missedReeds = [];
        for (const [x, y, z, sym] of reeds) {
            if (!place(x, y, z, sym)) missedReeds.push([x, y, z, sym]);
            if (++sinceYield >= 256) { sinceYield = 0; yield; }
        }
        for (let round = 0; round < 3 && missedReeds.length; round++) {
            yield;
            const retry = missedReeds.splice(0, missedReeds.length);
            for (const [x, y, z, sym] of retry) if (!place(x, y, z, sym)) missedReeds.push([x, y, z, sym]);
        }
        if (stats) stats.failed += missed.length + missedReeds.length;
    }
}

function collectChests(dim, center) {
    const containers = [];
    const seen = [];
    const totals = {};
    for (let dx = -16; dx <= 16; dx++) for (let dz = -16; dz <= 16; dz++) for (let dy = -8; dy <= 8; dy++) {
        const pos = { x: center.x + dx, y: center.y + dy, z: center.z + dz };
        const b = getBlockSafe(dim, pos);
        if (!b || (b.typeId !== "minecraft:chest" && b.typeId !== "minecraft:trapped_chest")) continue;
        let inv;
        try { inv = b.getComponent("minecraft:inventory")?.container; } catch (e) { noteError("estates/estates:collectChests:L320", e); }
        if (!inv) continue;
        // ラージチェストは2マスで1在庫 (KNOWLEDGE §2)。容量28以上で隣接済みなら片方だけ数える
        if (inv.size > 27 && seen.some(([sx, sy, sz]) => sy === pos.y && Math.abs(sx - pos.x) + Math.abs(sz - pos.z) === 1)) continue;
        seen.push([pos.x, pos.y, pos.z]);
        containers.push(inv);
        for (let i = 0; i < inv.size; i++) { const it = inv.getItem(i); if (it) totals[it.typeId] = (totals[it.typeId] || 0) + it.amount; }
    }
    return { containers, totals };
}

function chestPay(dim, center, mats) {
    const { containers, totals } = collectChests(dim, center);
    for (const id in mats) if ((totals[id] || 0) < mats[id]) return false;
    const need = { ...mats };
    for (const inv of containers) {
        for (let i = 0; i < inv.size; i++) {
            const it = inv.getItem(i);
            if (!it || !need[it.typeId]) continue;
            const take = Math.min(need[it.typeId], it.amount);
            need[it.typeId] -= take;
            try { if (take === it.amount) inv.setItem(i, undefined); else inv.setItem(i, new server.ItemStack(it.typeId, it.amount - take)); } catch (e) { noteError("estates/estates:chestPay:L341", e); }
            if (Object.values(need).every((v) => v <= 0)) return true;
        }
    }
    return true;
}

// ---------- 素材は基礎素材に集約して数える ----------
// 建物に含まれているブロックを全部そのまま要求すると種類が爆発するので (作者の指摘)、
// 木材は原木換算 (板材4=原木1、階段=板材1.5、ハーフ=板材0.5)、石系とガラスは基礎ブロックに
// 畳んで数える。表示も日本語名にする。不動産価格の物差しは今まで通りブロック総数。
const NAME_JA = {
    "minecraft:glass": "ガラス", "minecraft:stone": "石", "minecraft:cobblestone": "丸石",
    "minecraft:stone_bricks": "石レンガ", "minecraft:brick_block": "レンガ",
    "minecraft:cobbled_deepslate": "深層岩の丸石", "minecraft:deepslate_bricks": "深層岩レンガ",
    "minecraft:andesite": "安山岩", "minecraft:granite": "花崗岩", "minecraft:diorite": "閃緑岩",
    "minecraft:blackstone": "ブラックストーン", "minecraft:mud_bricks": "泥レンガ",
    "minecraft:sandstone": "砂岩", "minecraft:red_sandstone": "赤い砂岩", "minecraft:quartz_block": "クォーツブロック",
    "minecraft:oak_log": "オークの原木", "minecraft:spruce_log": "トウヒの原木", "minecraft:birch_log": "シラカバの原木",
    "minecraft:jungle_log": "ジャングルの原木", "minecraft:acacia_log": "アカシアの原木", "minecraft:dark_oak_log": "ダークオークの原木",
    "minecraft:mangrove_log": "マングローブの原木", "minecraft:cherry_log": "サクラの原木", "minecraft:pale_oak_log": "ペールオークの原木",
    "minecraft:bamboo": "竹", "minecraft:dirt": "土", "minecraft:grass_block": "草ブロック", "minecraft:mud": "泥",
    "minecraft:iron_block": "鉄ブロック", "minecraft:iron_bars": "鉄格子", "minecraft:iron_chain": "鉄の鎖",
    "minecraft:chest": "チェスト", "minecraft:bell": "鐘", "minecraft:bed": "ベッド", "minecraft:lantern": "ランタン",
    "minecraft:ladder": "ハシゴ", "minecraft:lever": "レバー", "minecraft:furnace": "かまど", "minecraft:anvil": "金床",
    "minecraft:dispenser": "ディスペンサー", "minecraft:hopper": "ホッパー", "minecraft:piston": "ピストン", "minecraft:observer": "オブザーバー",
    "minecraft:campfire": "焚き火", "minecraft:hay_block": "干し草の俵", "minecraft:bee_nest": "ミツバチの巣",
    "minecraft:flower_pot": "植木鉢", "minecraft:decorated_pot": "飾り壺", "minecraft:chiseled_bookshelf": "模様入りの本棚",
    "minecraft:blue_ice": "青氷", "minecraft:black_concrete": "黒のコンクリート", "minecraft:scaffolding": "足場",
    "minecraft:farmland": "耕地", "minecraft:soul_sand": "ソウルサンド", "minecraft:moss_block": "苔ブロック",
    "minecraft:moss_carpet": "苔のカーペット", "minecraft:mycelium": "菌糸", "minecraft:wheat": "小麦",
    "minecraft:carrots": "ニンジン", "minecraft:potatoes": "ジャガイモ", "minecraft:beetroot": "ビートルート",
    "minecraft:reeds": "サトウキビ", "minecraft:sugar_cane": "サトウキビ",
    "minecraft:gold_ingot": "金インゴット", "minecraft:bamboo_trapdoor": "竹のトラップドア", "minecraft:nether_wart": "ネザーウォート",
    "minecraft:melon_stem": "スイカの茎", "minecraft:pumpkin_stem": "カボチャの茎",
    "minecraft:azalea_leaves_flowered": "開花したツツジの葉", "minecraft:azure_bluet": "ヒナソウ",
    "minecraft:brown_mushroom": "茶色のキノコ", "minecraft:red_mushroom": "赤色のキノコ",
    "minecraft:crimson_fungus": "真紅のキノコ", "minecraft:warped_fungus": "歪んだキノコ",
    "minecraft:brown_carpet": "茶色のカーペット", "minecraft:white_shulker_box": "白のシュルカーボックス",
    "minecraft:waxed_copper_chest": "ワックス済みの銅チェスト", "minecraft:waxed_copper_door": "ワックス済みの銅のドア",
    "minecraft:waxed_copper_trapdoor": "ワックス済みの銅のトラップドア", "minecraft:pearlescent_froglight": "真珠色のフロッグライト",
    "minecraft:pink_petals": "桃色の花びら", "minecraft:wildflowers": "野花", "minecraft:firefly_bush": "ホタルの茂み",
    "minecraft:short_grass": "草", "minecraft:redstone_wire": "レッドストーンワイヤー", "minecraft:unlit_redstone_torch": "レッドストーントーチ",
    "minecraft:stonecutter_block": "石切台", "minecraft:stonecutter": "石切台", "minecraft:banner": "旗", "minecraft:white_wool_slab": "白の羊毛ハーフ", "minecraft:yellow_wool_slab": "黄色の羊毛ハーフ",
    "minecraft:cushion": "クッション", "minecraft:poplar_fence": "ポプラのフェンス",
    "minecraft:carrot": "ニンジン", "minecraft:potato": "ジャガイモ",
    "minecraft:melon_seeds": "スイカの種", "minecraft:pumpkin_seeds": "カボチャの種",
    "minecraft:redstone": "レッドストーン", "minecraft:redstone_torch": "レッドストーントーチ",
    "minecraft:spruce_shelf": "トウヒの棚", "minecraft:wooden_button": "木のボタン"
};

const WOOD_JA = { oak: "オーク", spruce: "トウヒ", birch: "シラカバ", jungle: "ジャングル", acacia: "アカシア", dark_oak: "ダークオーク", mangrove: "マングローブ", cherry: "サクラ", pale_oak: "ペールオーク", bamboo: "竹", poplar: "ポプラ" };

export function itemNameJa(id) {
    if (NAME_JA[id]) return NAME_JA[id];
    const bare = id.replace("minecraft:", "");
    const ws = bare.match(/^(.+)_wall_sign$/);
    if (ws && WOOD_JA[ws[1]]) return `${WOOD_JA[ws[1]]}の壁付け看板`;
    const sg = bare.match(/^(.+)_sign$/);
    if (sg && WOOD_JA[sg[1]]) return `${WOOD_JA[sg[1]]}の看板`;
    const sm = bare.match(/^stripped_(oak|spruce|birch|jungle|acacia|dark_oak|mangrove|cherry|pale_oak)_log$/);
    if (sm) return `表皮を剥いだ${itemNameJa("minecraft:" + sm[1] + "_log")}`;
    return bare;
}

const STONE_FOLDS = [
    [/^(?:mossy_)?cobblestone/, "minecraft:cobblestone"],
    [/^(?:mossy_|cracked_|chiseled_)?stone_brick/, "minecraft:stone_bricks"],
    [/^brick_/, "minecraft:brick_block"],
    [/^(?:cracked_)?deepslate_brick/, "minecraft:deepslate_bricks"],
    [/^deepslate_tile/, "minecraft:deepslate_bricks"],
    [/^(?:cobbled_deepslate|deepslate|polished_deepslate)/, "minecraft:cobbled_deepslate"],
    [/^(?:polished_)?andesite/, "minecraft:andesite"],
    [/^(?:polished_)?granite/, "minecraft:granite"],
    [/^(?:polished_)?diorite/, "minecraft:diorite"],
    [/^(?:polished_)?blackstone/, "minecraft:blackstone"],
    [/^mud_brick/, "minecraft:mud_bricks"],
    [/^quartz/, "minecraft:quartz_block"],
    [/^(?:smooth_)?stone$/, "minecraft:stone"],
    [/^stone_stairs$/, "minecraft:stone"]
];

// ブロックとアイテムの id が違うものは、払えるアイテムの id に直す (耕地は土で数える)。
// アイテムとして存在しない飾り (草) は数えない。
const ITEM_FOLDS = {
    "minecraft:farmland": "minecraft:dirt",
    "minecraft:carrots": "minecraft:carrot",
    "minecraft:potatoes": "minecraft:potato",
    "minecraft:melon_stem": "minecraft:melon_seeds",
    "minecraft:pumpkin_stem": "minecraft:pumpkin_seeds",
    "minecraft:redstone_wire": "minecraft:redstone",
    "minecraft:unlit_redstone_torch": "minecraft:redstone_torch",
    "minecraft:reeds": "minecraft:sugar_cane", // ブロックは reeds、アイテムは sugar_cane
    "minecraft:stonecutter_block": "minecraft:stonecutter", // ブロックは _block 付き、アイテムは無し
    "minecraft:wall_banner": "minecraft:banner",
    "minecraft:standing_banner": "minecraft:banner",
    "minecraft:redstone_lamp": "minecraft:gold_ingot", // 灯りは手に入りにくいので金インゴットで代替
    "minecraft:end_rod": "minecraft:gold_ingot" // エンドロッドも灯りとして金インゴットで代替
};

export function baseMaterialsOf(entry) {
    const raw = materialsOf(entry);
    const tally = {};
    for (const id in raw) {
        if (id === "minecraft:short_grass" || id === "minecraft:tall_grass" || id === "minecraft:water" || id === "minecraft:lava" || id === "minecraft:air") continue;
        const eff = ITEM_FOLDS[id] || id;
        tally[eff] = (tally[eff] || 0) + raw[id];
    }
    const cost = {};
    const woodEq = {};
    const add = (id, n) => { cost[id] = (cost[id] || 0) + n; };
    for (const id in tally) {
        const n = tally[id];
        const bare = id.replace("minecraft:", "");
        if (bare === "water" || bare === "air") continue;
        const wm = bare.match(/^(?:stripped_)?(oak|spruce|birch|jungle|acacia|dark_oak|mangrove|cherry|pale_oak|bamboo|poplar)_(log|wood|planks|stairs|slab|double_slab|fence|fence_gate|door|trapdoor|sign|wall_sign|hanging_sign|button|pressure_plate|shelf)$/);
        if (wm) {
            const type = wm[1], part = wm[2];
            if (type === "bamboo") { add("minecraft:bamboo", n); continue; }
            const eq = part === "log" || part === "wood" ? 4 : part === "planks" ? 1 : part === "stairs" ? 1.5 : part === "slab" ? 0.5 : 1;
            woodEq[type] = (woodEq[type] || 0) + eq * n;
            continue;
        }
        if (bare === "wooden_button") { woodEq.oak = (woodEq.oak || 0) + n; continue; }
        if (/^(?:[a-z]+_stained_)?glass(?:_pane)?$/.test(bare) || bare === "tinted_glass") { add("minecraft:glass", n); continue; }
        if (/^red_sandstone/.test(bare)) { add("minecraft:red_sandstone", n); continue; }
        if (/^sandstone/.test(bare)) { add("minecraft:sandstone", n); continue; }
        let folded = false;
        for (const [re, target] of STONE_FOLDS) if (re.test(bare)) { add(target, n); folded = true; break; }
        if (folded) continue;
        add(id, n);
    }
    for (const type in woodEq) add(`minecraft:${type}_log`, Math.ceil(woodEq[type] / 4));
    if (cost["minecraft:bed"]) cost["minecraft:bed"] = Math.ceil(cost["minecraft:bed"] / 2); // ベッドは2セルで1個
    return cost;
}

export function matsList(mats, limit = 15, lang = "ja") {
    const en = lang === "en";
    const entries = Object.entries(mats).sort((a, b) => b[1] - a[1]);
    const lines = entries.slice(0, limit).map(([id, n]) => `・${en ? itemLabel(id, "en") : itemNameJa(id)} x${n}`);
    if (entries.length > limit) lines.push(en ? `・and ${entries.length - limit} more kinds` : `・ほか${entries.length - limit}種`);
    return lines.join("\n");
}

export function matsText(mats, limit = 6, lang = "ja") {
    const en = lang === "en";
    const parts = Object.entries(mats).sort((a, b) => b[1] - a[1]).map(([id, n]) => `${en ? itemLabel(id, "en") : itemNameJa(id)} x${n}`);
    return parts.slice(0, limit).join(en ? ", " : "、") + (parts.length > limit ? (en ? `, and ${parts.length - limit} more kinds` : `、ほか${parts.length - limit}種`) : "");
}


// 制作物の支払い: 村の範囲内なら村の倉庫を先に試し、ダメなら近くのチェスト。
// 建てる操作は必ず素材で払う (作者の指定, 2026-11-25)。会社の建築口 (estates.buildCompany、関数ブリッジ) だけが例外で BMH が金で見る。
export function payForBuild(dim, nearLoc, mats) {
    const vrec = villageRecordNear(dim, nearLoc, 48);
    if (vrec) {
        let ok = true;
        for (const id in mats) if (whCount(dim, vrec, id) < mats[id]) { ok = false; break; }
        if (ok) { for (const id in mats) whTake(dim, vrec, id, mats[id]); return { ok: true, source: "村の倉庫", vrec }; }
    }
    if (chestPay(dim, nearLoc, mats)) return { ok: true, source: "近くのチェスト", vrec };
    const lack = [];
    const lackMats = {};
    for (const id in mats) {
        const have = vrec ? whCount(dim, vrec, id) : 0;
        if (have < mats[id]) { lack.push(`${itemNameJa(id)} x${mats[id] - have}`); lackMats[id] = mats[id] - have; }
    }
    return { ok: false, vrec, lack, lackMats };
}

export function probePay(dim, nearLoc, mats) {
    const vrec = villageRecordNear(dim, nearLoc, 48);
    if (vrec) {
        let ok = true;
        for (const id in mats) if (whCount(dim, vrec, id) < mats[id]) { ok = false; break; }
        if (ok) return { ok: true, source: "村の倉庫" };
    }
    const { totals } = collectChests(dim, nearLoc);
    let ok = true;
    const lack = [];
    const lackMats = {};
    for (const id in mats) {
        const have = Math.max(vrec ? whCount(dim, vrec, id) : 0, totals[id] || 0);
        if (have < mats[id]) { ok = false; lack.push(`${itemNameJa(id)} x${mats[id] - have}`); lackMats[id] = mats[id] - have; }
    }
    return ok ? { ok: true, source: "近くのチェスト" } : { ok: false, lack, lackMats };
}

// テスト用の素材補給: 建物の必要素材 (基礎素材) を近くのチェストへ
// 丸ごと入れる。素材集めなしで「支払い → 建築」の流れを確認するための口。
// チェストが近くに無ければ、骨ブロックの上に1つ置いてそこへ入れる。
export function supplyCommand(player, args) {
    const msg = (m) => { try { player.sendMessage(m); } catch (e) { noteError("estates/estates:msg:L532", e); } };
    const key = (args[0] || "").replace("custom:", "");
    const entry = CUSTOMS.find((c) => c.id === "custom:" + key);
    let mats = null, label = "";
    if (entry) { mats = baseMaterialsOf(entry); label = customName(player, entry); }
    else if (COSTS[key]) {
        mats = COSTS[key];
        for (const b in BUILDINGS) { const it = (BUILDINGS[b] || []).find((x) => x[0] === key); if (it) { label = bldName(player, `${it[2]} No.${it[1]}`); break; } }
    }
    if (!mats) { msg(tr(player, `§e[BMH 補給]§r 使い方: /scriptevent bmh:supply <id>  id は制作物 (${CUSTOMS.map((c) => c.id.replace("custom:", "")).join(" / ")}) か村の建物の構造物 id (例: plains_18_lectern)`, `§e[BMH Supply]§r Usage: /scriptevent bmh:supply <id>  id is a custom building (${CUSTOMS.map((c) => c.id.replace("custom:", "")).join(" / ")}) or a village building structure id (e.g. plains_18_lectern)`)); return; }
    const dim = player.dimension;
    const bone = findOriginBone(dim, player.location);
    const center = bone || { x: Math.floor(player.location.x), y: Math.floor(player.location.y), z: Math.floor(player.location.z) };
    let { containers } = collectChests(dim, center);
    let placedChest = 0; // 置いたラージチェストの段数
    let dropAt = { x: center.x + 0.5, y: center.y + 1, z: center.z + 0.5 };
    if (!containers.length) {
        // 必要スタック数ぶんだけ、背中合わせのラージチェストを上に積む。
        // 置き場所は骨ブロックの西 (建物は骨から東と南へ伸びるので、西は範囲外で邪魔にならない)
        let stacks = 0;
        for (const id in mats) { let ms = 64; try { ms = new server.ItemStack(id, 1).maxAmount || 64; } catch (e) { noteError("estates/estates:supplyCommand:L552", e); } stacks += Math.ceil(mats[id] / ms); }
        const levels = Math.max(1, Math.min(8, Math.ceil(stacks / 54)));
        const bx = center.x - 2, bz = center.z;
        let baseY = -1;
        for (let dy = 0; dy <= 2 && baseY < 0; dy++) {
            const a = getBlockSafe(dim, { x: bx, y: center.y + dy, z: bz });
            const b = getBlockSafe(dim, { x: bx + 1, y: center.y + dy, z: bz });
            if (a && a.isAir && b && b.isAir) baseY = center.y + dy;
        }
        if (baseY >= 0) {
            for (let lv = 0; lv < levels; lv++) {
                const y = baseY + lv;
                let placed = false;
                for (const dx of [0, 1]) {
                    const cb = getBlockSafe(dim, { x: bx + dx, y, z: bz });
                    if (cb && cb.isAir) { try { cb.setType("minecraft:chest"); placed = true; } catch (e) { noteError("estates/estates:supplyCommand:L567", e); } }
                }
                if (placed) placedChest++;
                else break;
            }
            dropAt = { x: bx + 1, y: baseY + placedChest, z: bz + 0.5 };
        }
        if (placedChest) { const got = collectChests(dim, center); containers = got.containers; }
    }
    if (!containers.length) { msg(tr(player, "§c[BMH 補給]§r 入れるチェストがありません (骨ブロックの西が空いていれば、そこに積みます)", "§c[BMH Supply]§r No chest to put items in (if the west of the bone block is free, chests are stacked there)")); return; }
    let failed = 0, spawned = 0;
    for (const id in mats) {
        let rest = mats[id];
        let maxStack = 64;
        try { maxStack = new server.ItemStack(id, 1).maxAmount || 64; } catch (e) { noteError("estates/estates:supplyCommand:L582", e); failed++; continue; }
        while (rest > 0) {
            const n = Math.min(rest, maxStack);
            let left;
            try { left = new server.ItemStack(id, n); } catch (e) { noteError("estates/estates:supplyCommand:L586", e); failed++; break; }
            for (const c of containers) {
                if (!left || left.amount <= 0) break;
                try { left = c.addItem(left); } catch (e) { noteError("estates/estates:supplyCommand:L588", e); }
            }
            if (left && left.amount > 0) {
                try { dim.spawnItem(left, dropAt); spawned += left.amount; } catch (e) { noteError("estates/estates:supplyCommand:L592", e); failed++; }
            }
            rest -= n;
        }
    }
    const kinds = Object.keys(mats).length;
    msg(tr(player, `§a[BMH 補給]§r 「${label}」の必要素材 ${kinds} 種を${placedChest ? `骨ブロックの西に積んだラージチェスト ${placedChest} 段` : "近くのチェスト"}に入れました${spawned ? ` (入りきらない ${spawned} 個はチェストの上に出しました)` : ""}${failed ? ` (${failed} 種はアイテム化できませんでした)` : ""}`, `§a[BMH Supply]§r Put the ${kinds} kinds of materials for "${label}" into ${placedChest ? `the large chests stacked ${placedChest} high west of the bone block` : "nearby chests"}${spawned ? ` (${spawned} items that did not fit were dropped on top of the chest)` : ""}${failed ? ` (${failed} kinds could not be made into items)` : ""}`));
}

export function placeCustomCommand(player, args) {
    const msg = (m) => { try { player.sendMessage(m); } catch (e) { noteError("estates/estates:msg:L601", e); } };
    const short = (args[0] || "").replace("custom:", "");
    const entry = CUSTOMS.find((c) => c.id === "custom:" + short);
    if (!entry) { msg(tr(player, `§e[BMH 制作物]§r id は ${CUSTOMS.map((c) => c.id.replace("custom:", "")).join(" / ")} のどれかです`, `§e[BMH Build]§r id must be one of ${CUSTOMS.map((c) => c.id.replace("custom:", "")).join(" / ")}`)); return; }
    // BMH がある世界では、会社用建物は準備プールからのみ (コマンド経由でも倉庫・チェスト払いはしない)
    if (COMPANY_CUSTOMS.has(entry.id) && bmhPools()) { msg(tr(player, "§e[BMH 制作物]§r BMH がある世界では、会社用建物は準備プールからのみ建てられます (骨ブロックを紙でタップするメニューから建ててください)", "§e[BMH Build]§r In a world with BMH, company buildings can only be built from the reserve pool (use the menu: tap the bone block with paper)")); return; }
    const dim = player.dimension;
    const bone = findOriginBone(dim, player.location);
    if (!bone) { msg(tr(player, "§e[BMH 制作物]§r 近くに骨ブロック (原点) がありません", "§e[BMH Build]§r No bone block (origin) nearby")); return; }
    const mats = baseMaterialsOf(entry);
    const total = Object.values(mats).reduce((a, b) => a + b, 0);
    const pay = payForBuild(dim, bone, mats);
    if (!pay.ok) {
        msg(tr(player, `§e[BMH 制作物]§r 素材が足りません (必要 ${total} 個): `, `§e[BMH Build]§r Not enough materials (need ${total}): `) + (isJa(player) || !pay.lackMats ? pay.lack : Object.entries(pay.lackMats).map(([id, n]) => `${itemLabel(id, "en")} x${n}`)).slice(0, 5).join(", ") + (pay.lack.length > 5 ? " …" : ""));
        return;
    }
    const vrec = pay.vrec;
    const yaw = ((player.getRotation().y % 360) + 360) % 360;
    const rot = entry.id === "custom:datacenter" ? 0 : [2, 3, 0, 1][Math.round(yaw / 90) % 4]; // 集積施設は向き固定
    const rc = rotateCustomEntry(entry, rot);
    let origin = { x: bone.x, y: bone.y, z: bone.z };
    if (entry.anchor) {
        const [ax, az] = rotPoint(entry.anchor[0], entry.anchor[1], entry.w, entry.d, rot);
        origin = { x: bone.x - ax, y: bone.y, z: bone.z - az };
    }
    startCustomBuild(dim, origin, entry, rot, { village: vrec ? vrec.id : null, undoPlayer: player }, (rec) => {
        msg(tr(player, `§e[BMH 制作物]§r 「${entry.name}」を建てました (素材: ${matsText(mats, 4)}、不動産として登録)`, `§e[BMH Build]§r Built "${customName(player, entry)}" (materials: ${matsText(mats, 4, "en")}; registered as real estate)`));
    });
}

// 窓口 = 建物コアの検知 (Village Library v053 の移植): 体積内の鉄ブロックと
// ワックス済み看板 (extras の看板位置 or 看板コンポーネント) を窓口として拾い、
// ワックス看板を優先してコアにする。BMH が建物を検知して扱う核。
function detectCore(dim, origin, rc) {
    const depth = rc.depth || 0;
    const counters = [];
    const waxed = [];
    for (let ly = 0; ly < rc.layers.length; ly++) {
        const rows = rc.layers[ly];
        for (let z = 0; z < rows.length; z++) for (let x = 0; x < rows[z].length; x++) {
            const ch = rows[z][x];
            if (ch === ".") continue;
            const p = rc.palette[ch];
            if (!p) continue;
            const wx = origin.x + x, wy = origin.y - depth + ly, wz = origin.z + z;
            if (p[0] === "minecraft:iron_block") counters.push([wx, wy, wz]);
            if (p[0].includes("sign")) {
                const b = getBlockSafe(dim, { x: wx, y: wy, z: wz });
                let isW = false;
                try { isW = !!b?.getComponent("minecraft:sign")?.isWaxed; } catch (e) { noteError("estates/estates:detectCore:L650", e); }
                if (isW) { counters.push([wx, wy, wz]); waxed.push([wx, wy, wz]); }
            }
        }
    }
    for (const [name, x, y, z] of rc.extras || []) {
        if (!name.includes("_sign")) continue;
        const cell = [origin.x + x, origin.y + y, origin.z + z];
        if (!counters.some((c) => c[0] === cell[0] && c[1] === cell[1] && c[2] === cell[2])) counters.push(cell);
        waxed.push(cell);
    }
    const core = waxed[0] || counters[0] || null;
    return { core, counters: counters.slice(0, 64) };
}

// ---------- 建築の手筈 (Village Library の startBuild と同じ流れ) ----------
// 記録 → 土台 (骨ブロックを底面に展開) → 土台の上の物を寄せる → 土台撤去 →
// 設置 → 穴埋め → 上空の上書き。進捗はアクションバーにゲージ + % で出す。
// (ゲージの gauge() は鉱山まわりの既存ヘルパーをそのまま使う)
export function sweepEntities(dim, origin, w, h, d) {
    // 土台の上にいる物 (モブ等) を土台の外へ寄せる。プレイヤーとドロップ品は対象外。
    try {
        const center = { x: origin.x + w / 2, y: origin.y + 1, z: origin.z + d / 2 };
        for (const e of dim.getEntities({ location: center, maxDistance: Math.hypot(w, d) / 2 + 3 })) {
            if (e.typeId === "minecraft:player" || e.typeId === "minecraft:item") continue;
            const l = e.location;
            const rx = l.x - origin.x, rz = l.z - origin.z;
            if (rx < 0 || rx >= w || rz < 0 || rz >= d || l.y < origin.y || l.y > origin.y + Math.max(h, 5)) continue;
            const penX = Math.min(rx, w - rx), penZ = Math.min(rz, d - rz);
            const to = { x: l.x, y: origin.y + 1, z: l.z };
            if (penX < penZ) to.x = origin.x + (rx < w / 2 ? -1.5 : w + 1.5);
            else to.z = origin.z + (rz < d / 2 ? -1.5 : d + 1.5);
            try { e.teleport(to); } catch (e) { noteError("estates/estates:sweepEntities:L682", e); }
        }
    } catch (e) { noteError("estates/estates:sweepEntities:L684", e); }
}

export function* foundationLayGen(dim, origin, w, d, prog) {
    let idx = 0;
    const foot = w * d;
    while (idx < foot) {
        const st = idx, end = Math.min(idx + 256, foot);
        for (; idx < end; idx++) {
            const dx = idx % w, dz = Math.floor(idx / w);
            try { dim.runCommand(`setblock ${origin.x + dx} ${origin.y} ${origin.z + dz} minecraft:bone_block`); } catch (e) { noteError("estates/estates:foundationLayGen:L694", e); }
        }
        if (prog) prog.done += idx - st;
        yield;
    }
}

export function* foundationRemoveGen(dim, origin, w, d, prog) {
    let idx = 0;
    const foot = w * d;
    while (idx < foot) {
        const st = idx, end = Math.min(idx + 512, foot);
        for (; idx < end; idx++) {
            const dx = idx % w, dz = Math.floor(idx / w);
            const fb = getBlockSafe(dim, { x: origin.x + dx, y: origin.y, z: origin.z + dz });
            if (fb && fb.typeId === "minecraft:bone_block") { try { fb.setType("minecraft:air"); } catch (e) { noteError("estates/estates:foundationRemoveGen:L709", e); } }
        }
        if (prog) prog.done += idx - st;
        yield;
    }
}

// ---------- 権利のモデル(0.7.13): 台座 → 3日後に完成 ----------
// 骨ブロックで座標を確定すると、まず台座(建物の底面いっぱいの石レンガ一段)だけが建つ。登録は stage:"base", doneDay つき。
// doneDay の日になると、建物の本体を建てて stage:"done" にする(finishStagedBuild)。権利と持分は rec.rights に残す。
export const STAGE_DAYS = 3;
const finishingIds = new Set();
const finishTries = new Map(); // 仕上げの再試行回数(保存しない)
const FINISH_MAX_TRIES = 5;
const FINISH_CHECK_TICKS = 200;
const PLATFORM_BLOCK = "minecraft:stone_bricks";
export function* platformLayGen(dim, origin, w, d, prog) {
    let idx = 0;
    const foot = w * d;
    while (idx < foot) {
        const st = idx, end = Math.min(idx + 256, foot);
        for (; idx < end; idx++) {
            const dx = idx % w, dz = Math.floor(idx / w);
            try { dim.runCommand(`setblock ${origin.x + dx} ${origin.y} ${origin.z + dz} ${PLATFORM_BLOCK}`); } catch (e) { noteError("estates/estates:platformLayGen", e); }
        }
        if (prog) prog.done += idx - st;
        yield;
    }
}

// 建てる範囲(底面+地下+高さ)が、いまある建物と重なるか。重なる登録を返す(なければ null)。破棄された建物は数えない。
export function footprintConflicts(dimId, ox, oy, oz, w, d, h, depth) {
    estLoad();
    for (const e of estCache.values()) {
        if (!estLive(e) || e.dim !== dimId) continue;
        if (ox < e.ox + e.w && e.ox < ox + w && oz < e.oz + e.d && e.oz < oz + d
            && oy - depth < e.oy + (e.h || 1) && e.oy - (e.depth || 0) < oy + h) return e;
    }
    return null;
}

export function startCustomBuild(dim, origin, entry, rot, opts, onDone) {
    const rc = rotateCustomEntry(entry, rot);
    if (!opts.finish) { // 重なる建設は始めない(払い済みの分は、呼び出し側が失敗として返金する)
        const hit = footprintConflicts(dim.id, origin.x, origin.y, origin.z, rc.w, rc.d, entry.h, rc.depth || 0);
        if (hit) {
            if (opts.undoPlayer) { try { opts.undoPlayer.sendMessage(tr(opts.undoPlayer, `§c[BMH]§r すでにある建物(${hit.name ?? hit.customId})と重なるため、建てませんでした`, `§c[BMH]§r It overlaps an existing building (${hit.name ?? hit.customId}), so nothing was built`)); } catch (er) { noteError("estates/estates:conflict msg", er); } }
            if (onDone) { try { onDone(null); } catch (er) { noteError("estates/estates:conflict cb", er); } }
            return;
        }
    }
    const state = { done: false, error: null };
    const stats = { failed: 0 };
    shared.activeJobs++;
    // ライブラリと同じく、建てる範囲にティッキングエリアを張る (遠いセルが読めずに抜ける対策)
    const areaName = `rvb_build_${origin.x}_${origin.z}`.replace(/-/g, "m");
    try { dim.runCommand(`tickingarea remove ${areaName}`); } catch (e) { noteError("estates/estates:startCustomBuild:L725", e); }
    try {
        let yMin = -64, yMax = 320;
        try { yMin = dim.heightRange.min; yMax = dim.heightRange.max; } catch (e) { noteError("estates/estates:startCustomBuild:L728", e); }
        dim.runCommand(`tickingarea add ${origin.x} ${Math.max(origin.y - (rc.depth || 0), yMin)} ${origin.z} ${origin.x + rc.w - 1} ${Math.min(origin.y + entry.h + 32, yMax - 1)} ${origin.z + rc.d - 1} ${areaName}`);
    } catch (e) { noteError("estates/estates:startCustomBuild:L730", e); }
    const viewer = opts.undoPlayer || null; // ゲージと土台の知らせを出す相手
    const w = rc.w, d = rc.d;
    let placeCells = 0;
    for (const rows of rc.layers) for (const row of rows) for (const ch of row) if (ch !== ".") placeCells++;
    const staged = !!opts.staged && !opts.finish; // 台座だけ建てて、本体は doneDay の日に建てる
    const prog = staged ? { done: 0, total: w * d } : { done: 0, total: w * 32 * d + 2 * w * d + placeCells };
    server.system.runJob((function* () {
        try {
            if (!opts.finish) for (let i = 0; i < 10; i++) yield; // ティッキングエリアが効くのを待つ
            if (staged) {
                sweepEntities(dim, origin, w, entry.h, d);
                yield* platformLayGen(dim, origin, w, d, prog);
            } else {
            yield* foundationLayGen(dim, origin, w, d, prog);
            sweepEntities(dim, origin, w, entry.h, d);
            if (viewer) { try { viewer.sendMessage(tr(viewer, `§e[BMH]§r 土台 (${w}x${d}) を敷きました`, `§e[BMH]§r Laid the foundation (${w}x${d})`)); } catch (e) { noteError("estates/estates:(コールバック: ?):L741", e); } }
            yield* foundationRemoveGen(dim, origin, w, d, prog);
            sweepEntities(dim, origin, w, entry.h, d);
            yield* placeCustomGen(dim, origin, rc, stats, prog);
            yield* aboveClearGen(dim, origin.x, origin.y + entry.h, origin.z, w, d, prog);
            }
        } catch (e) { noteError("estates/estates:(コールバック: ?):L748", e); state.error = e; }
        state.done = true;
    })());
    const iv = server.system.runInterval(() => {
        if (!state.done) {
            if (viewer) {
                const pct = Math.max(0, Math.min(100, Math.floor(prog.done * 100 / Math.max(1, prog.total))));
                try { if (prefOn(viewer, "progress")) viewer.onScreenDisplay.setActionBar(tr(viewer, `§e「${entry.name}」を建てています… ${gauge(pct)} ${pct}%`, `§eBuilding "${customName(viewer, entry)}"... ${gauge(pct)} ${pct}%`)); } catch (e) { noteError("estates/estates:(コールバック: runInterval):L754", e); }
            }
            return;
        }
        server.system.clearRun(iv);
        try { dim.runCommand(`tickingarea remove ${areaName}`); } catch (e) { noteError("estates/estates:(コールバック: runInterval):L759", e); }
        shared.activeJobs--;
        if (viewer) { try { viewer.onScreenDisplay.setActionBar(""); } catch (e) { noteError("estates/estates:(コールバック: runInterval):L761", e); } }
        if (state.error) {
            reportError(`制作物の配置 (${entry.id})`, state.error, viewer || undefined);
            if (onDone) { try { onDone(null); } catch (e) { noteError("estates/estates:(コールバック: runInterval):L764", e); } }
            return;
        }
        estLoad();
        if (opts.finish) {
            // 台座の登録を、完成にする(新しい登録は作らない)
            const rec0 = opts.finish;
            // 配置に失敗したセルがあれば、台座のままやり直す(最大5回。それでもだめなら失敗つきで完成扱い)
            if (stats.failed > 0) {
                const tries = (finishTries.get(rec0.id) ?? 0) + 1; finishTries.set(rec0.id, tries);
                if (tries < FINISH_MAX_TRIES) { finishingIds.delete(rec0.id); noteError("estates/estates:finish retry", new Error(`${stats.failed} セル失敗、再試行 ${tries}`)); if (onDone) { try { onDone(null); } catch (e) { noteError("estates/estates:finish retry cb", e); } } return; }
            }
            finishTries.delete(rec0.id);
            const { core: core0, counters: counters0 } = detectCore(dim, origin, rc);
            rec0.stage = "done"; finishingIds.delete(rec0.id); rec0.builtDay = (() => { try { return server.world.getDay(); } catch { return null; } })();
            rec0.core = core0; rec0.counters = counters0;
            if (stats.failed > 0) { rec0.buildFailed = stats.failed; reportError(`制作物の配置 (${entry.id})`, new Error(`${stats.failed} セルの配置に失敗しました`)); }
            estSave(rec0);
            if (entry.id === "custom:datacenter" && rot === 0) { try { initElevator(dim, rec0); } catch (e) { reportError("エレベーターの初期化", e); } }
            whRebuildSet();
            if (onDone) { try { onDone(rec0); } catch (e) { noteError("estates/estates:finish onDone", e); } }
            return;
        }
        let seq = 1;
        try { seq = (server.world.getDynamicProperty("rvb:estseq") ?? 0) + 1; server.world.setDynamicProperty("rvb:estseq", seq); } catch (e) { noteError("estates/estates:(コールバック: runInterval):L769", e); }
        const total = Object.values(materialsOf(entry)).reduce((a, b) => a + b, 0);
        const { core, counters } = staged ? { core: null, counters: [] } : detectCore(dim, origin, rc);
        const rec = { id: `e${seq}`, customId: entry.id, dim: dim.id, ox: origin.x, oy: origin.y, oz: origin.z, rot, w, h: entry.h, d, depth: entry.depth || 0, price: total, village: opts.village ?? null, company: !!opts.company, core, counters };
        if (stats.failed > 0) { rec.buildFailed = stats.failed; reportError(`制作物の配置 (${entry.id})`, new Error(`${stats.failed} セルの配置に失敗しました`)); }
        if (opts.tag) rec.tag = opts.tag;
        if (staged) {
            let day = 0; try { day = server.world.getDay(); } catch (e) { noteError("estates/estates:staged getDay", e); }
            rec.stage = "base"; rec.doneDay = day + STAGE_DAYS; rec.baseDay = day;
        }
        if (opts.rights) rec.rights = opts.rights; // { owner: 会社ID, shares: { village?: 0.5, [会社ID]: 0.5 } }
        rec.name = entry.name;
        if (opts.donor) rec.donor = String(opts.donor).slice(0, 32); // 寄贈(お金を出した人の名前)
        estSave(rec);
        if (!staged && entry.id === "custom:datacenter" && rot === 0) { try { initElevator(dim, rec); } catch (e) { reportError("エレベーターの初期化", e); } }
        whRebuildSet();
        if (onDone) { try { onDone(rec); } catch (e) { noteError("estates/estates:(コールバック: runInterval):L778", e); } }
    }, 10);
}

// 台座の登録(stage "base")の、本体を建てる。doneDay の日になり、建てる人も他のジョブもいない時に、定期処理から呼ばれる。
export function finishStagedBuild(rec) {
    if (!rec || rec.stage !== "base" || finishingIds.has(rec.id) || !estLive(rec)) return false;
    const entry = CUSTOMS.find((c) => c.id === rec.customId);
    if (!entry) return false;
    let dim;
    try { dim = server.world.getDimension(rec.dim); } catch (e) { noteError("estates/estates:finishStagedBuild dim", e); return false; }
    finishingIds.add(rec.id); // 建築中の二重起動を避ける(保存しない。再起動すると外れる)
    startCustomBuild(dim, { x: rec.ox, y: rec.oy, z: rec.oz }, entry, rec.rot || 0, { finish: rec }, (r) => {
        if (!r) finishingIds.delete(rec.id); // 失敗: 次の巡回で再試行
    });
    return true;
}
// 台座の段階の土地の見張り(エンダーマンなどの保護をすり抜けた変化の修復): 台座が欠けたら敷き直し、箱の中に置かれたものは空気に戻す。
// 読み込まれていない土地は触らない。他のジョブが走っている間は休む。
let guardRunning = false;
function* baseGuardGen() {
    for (const b of baseBoxList().slice()) {
        if (finishingIds.has(b.id)) continue;
        let dim;
        try { dim = server.world.getDimension(b.dim); } catch (e) { noteError("estates/estates:baseGuard dim", e); continue; }
        let probe;
        try { probe = dim.getBlock({ x: b.x0, y: b.y0, z: b.z0 }); } catch (e) { probe = undefined; }
        if (!probe) continue; // 読み込まれていない
        // 台座の欠け
        let n = 0;
        for (let z = b.z0; z <= b.z1; z++) for (let x = b.x0; x <= b.x1; x++) {
            let blk; try { blk = dim.getBlock({ x, y: b.y0, z }); } catch (e) { blk = undefined; }
            if (blk && blk.typeId !== PLATFORM_BLOCK) { try { dim.runCommand(`setblock ${x} ${b.y0} ${z} ${PLATFORM_BLOCK}`); } catch (e) { noteError("estates/estates:baseGuard repair", e); } }
            if (++n % 256 === 0) yield;
        }
        // 台座の上の空間を空気に(1層ずつ)
        for (let y = b.y0 + 1; y <= b.y1; y++) {
            try { dim.runCommand(`fill ${b.x0} ${y} ${b.z0} ${b.x1} ${y} ${b.z1} air`); } catch (e) { /* 読み込まれていない層は次の巡回で */ }
            yield;
        }
    }
}
function startBaseGuard() {
    server.system.runInterval(() => {
        try {
            if (guardRunning || (shared.activeJobs ?? 0) > 0 || baseBoxList().length === 0) return;
            guardRunning = true;
            server.system.runJob((function* () { try { yield* baseGuardGen(); } finally { guardRunning = false; } })());
        } catch (e) { guardRunning = false; noteError("estates/estates:baseGuard", e); }
    }, 100);
}
let finisherStarted = false;
export function startEstateFinisher() {
    if (finisherStarted) return;
    finisherStarted = true;
    startBaseGuard();
    server.system.runInterval(() => {
        try {
            if ((shared.activeJobs ?? 0) > 0) return;
            const day = server.world.getDay();
            estLoad();
            for (const rec of estCache.values()) {
                if (rec.stage === "base" && estLive(rec) && day >= (rec.doneDay ?? 0) && !finishingIds.has(rec.id)) { finishStagedBuild(rec); break; } // 1回に1棟
            }
        } catch (e) { noteError("estates/estates:estateFinisher", e); }
    }, FINISH_CHECK_TICKS);
}


export const COMPANY_CUSTOMS = new Set(["custom:warehouse", "custom:greenhouse", "custom:woodshop", "custom:datacenter"]);

// 会社施設の建築(BMH の会社コアから。素材は取らず、BMH が金で見る)。関数呼び出しで、結果はコールバックで受け取る。
//   req: { id, at:[x,y,z], dim?, rot?, tag? }   onResult: ({ ok, reason?, estate?, id, core?, tag }) => void
export function companyBuildRequest(req, onResult) {
    const done = (o) => { try { onResult?.(o); } catch (e) { noteError("estates/estates:companyBuildRequest:onResult", e); } };
    if (!req || typeof req !== "object") { done({ ok: false, reason: "bad request" }); return; }
    const entry = CUSTOMS.find((c) => c.id === req.id);
    if (!entry || !COMPANY_CUSTOMS.has(entry.id)) { done({ ok: false, reason: "not a company custom", id: req.id ?? null }); return; }
    if (!Array.isArray(req.at) || req.at.length !== 3) { done({ ok: false, reason: "at is required" }); return; }
    let dim;
    try { dim = server.world.getDimension(req.dim || "minecraft:overworld"); } catch (e) { noteError("estates/estates:companyBuildRequest:L794", e); done({ ok: false, reason: "bad dimension" }); return; }
    const rot = entry.id === "custom:datacenter" ? 0 : ([0, 1, 2, 3].includes(req.rot) ? req.rot : 0); // 集積施設は向き固定
    let origin = { x: req.at[0], y: req.at[1], z: req.at[2] };
    if (entry.anchor) {
        const [ax, az] = rotPoint(entry.anchor[0], entry.anchor[1], entry.w, entry.d, rot);
        origin = { x: req.at[0] - ax, y: req.at[1], z: req.at[2] - az };
    }
    startCustomBuild(dim, origin, entry, rot, { company: true, tag: req.tag }, (rec) => {
        if (!rec) { done({ ok: false, reason: "build failed", id: entry.id, tag: req.tag ?? null }); return; }
        done({ ok: true, estate: rec.id, id: entry.id, core: rec.core, tag: req.tag ?? null });
    });
}
