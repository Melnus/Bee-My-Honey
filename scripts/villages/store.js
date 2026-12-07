// villages/store.js — 村の台帳(動的プロパティ rvb:wh_ids / rvb:wh:<id>)と、保護する場所の集合。
// 村のどのファイルからも読まれる「葉」のモジュール。村の他のファイルをimportしない(形式は旧 villages/villages.js と同じ)。
import * as server from "@minecraft/server";
import { resolveHouseBlocks, rotPos, rotStates } from "./blueprint.js";
import { CUSTOMS, rotateCustomEntry } from "../estates/customs.js";
import { estCache, estLoad, estLive, estVersion } from "../estates/registry.js";
import { noteError } from "../diag/errors.js";

const WH_IDS_KEY = "rvb:wh_ids";

export const whCache = new Map();
 // id -> record
export const whProtected = new Set();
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

export function whKey(dimId, x, y, z) { return `${dimId}|${x},${y},${z}`; }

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
        if (!estLive(e) || e.stage !== "base") continue;
        const entry = CUSTOMS.find((c) => c.id === e.customId);
        if (!entry) continue;
        const rc = rotateCustomEntry(entry, e.rot);
        const depth = rc.depth || 0;
        // 台座の段階: 台座の上の空間も含め、建物の全範囲を箱で保護する(建物のブロックは、完成してから下の isEstateCellProtected で引く)
        baseBoxes.push({ id: e.id, dim: e.dim, x0: e.ox, x1: e.ox + rc.w - 1, y0: e.oy, y1: e.oy + Math.max(1, rc.layers.length - depth) - 1, z0: e.oz, z1: e.oz + rc.d - 1, w: rc.w, d: rc.d });
    }
}

// ---------- 不動産の建物のブロックが保護されているか(位置から引く) ----------
// 以前は、全部の不動産の「保護するブロック」を1つずつ集合(whProtected)に入れていた。1棟で最大約19,000個あり、
// 最大規模の世界(540区画)では 200万〜1000万個・数百MBになり、登録・解体のたびに作り直していた(dev/tools/simulate-full-world.mjs)。
// いまは、不動産の位置の索引(128 x 128 マスの領域)から、その位置を含む建物を探し、建物の図面の1マスだけを調べる。
// 保護されるブロックは同じ(破棄された建物・台座の段階の建物・作物は保護しない)。check_protect_equiv.mjs が、集合を作る昔の方法と同じ答えになることを確かめる。
const REGION = 128;
let estIndex = null, estIndexVer = -1;
const rcCache = new Map();
function rcOf(e) {
    const k = `${e.customId}:${e.rot}`;
    if (rcCache.has(k)) return rcCache.get(k);
    const entry = CUSTOMS.find((c) => c.id === e.customId);
    let v = null;
    if (entry) {
        const rc = rotateCustomEntry(entry, e.rot);
        let w = 0; for (const layer of rc.layers) for (const row of layer) if (row.length > w) w = row.length;
        let d = 0; for (const layer of rc.layers) if (layer.length > d) d = layer.length;
        v = { rc, depth: rc.depth || 0, w, d };
    }
    rcCache.set(k, v);
    return v;
}
function buildEstIndex() {
    estLoad();
    const idx = new Map();
    for (const e of estCache.values()) {
        if (!estLive(e) || e.stage === "base") continue; // 破棄された建物は保護しない。台座の段階は箱(baseBoxes)で守る
        const v = rcOf(e);
        if (!v) continue;
        for (let rx = Math.floor(e.ox / REGION); rx <= Math.floor((e.ox + v.w - 1) / REGION); rx++)
            for (let rz = Math.floor(e.oz / REGION); rz <= Math.floor((e.oz + v.d - 1) / REGION); rz++) {
                const key = `${e.dim}|${rx},${rz}`;
                (idx.get(key) ?? idx.set(key, []).get(key)).push({ e, v });
            }
    }
    estIndex = idx; estIndexVer = estVersion();
}
export function isEstateCellProtected(dim, x, y, z) {
    if (estIndex === null || estIndexVer !== estVersion()) buildEstIndex();
    const list = estIndex.get(`${dim}|${Math.floor(x / REGION)},${Math.floor(z / REGION)}`);
    if (!list) return false;
    for (const { e, v } of list) {
        if (e.dim !== dim) continue;
        const ch = v.rc.layers[y - (e.oy - v.depth)]?.[z - e.oz]?.[x - e.ox];
        if (ch !== undefined && ch !== "." && !HARVESTABLE_CROPS.has(v.rc.palette[ch]?.[0])) return true;
    }
    return false;
}
// 保護されたブロックか(村の倉庫・家・土台・足場の集合 + 不動産の建物)
export function isWhProtected(dim, x, y, z) { return whProtected.has(whKey(dim, x, y, z)) || isEstateCellProtected(dim, x, y, z); }

// 保存された台帳を読み直す(外から台帳が書き換わったとき用)。
export function whResetStore() {
    whCache.clear(); whProtected.clear(); whLoaded = false; whSeq = 1; estIndex = null; rcCache.clear();
}

// 新しい村の台帳IDの番号を1つ配る。
export function takeWhSeq() { return whSeq++; }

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
    } catch (e) { noteError("villages/store:whLoad:L188", e); }
    whRebuildSet();
}

export function whSave(rec) {
    try {
        server.world.setDynamicProperty(`rvb:wh:${rec.id}`, JSON.stringify(rec));
        server.world.setDynamicProperty(WH_IDS_KEY, JSON.stringify([...whCache.keys()]));
    } catch (e) { noteError("villages/store:whSave:L196", e); }
}

export function whDelete(rec) {
    whCache.delete(rec.id);
    try {
        server.world.setDynamicProperty(`rvb:wh:${rec.id}`, undefined);
        server.world.setDynamicProperty(WH_IDS_KEY, JSON.stringify([...whCache.keys()]));
    } catch (e) { noteError("villages/store:whDelete:L204", e); }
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

export function bellsOf(rec) { return rec.bells ?? [rec.bell]; }

function houseBlocksLocal(rec) {
    return resolveHouseBlocks(rec && rec.mat ? rec.mat : "birch");
}

export function housePlacedBlocks(rec, onlyStage = null) {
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
