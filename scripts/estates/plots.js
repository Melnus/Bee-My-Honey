// plots.js — 区画整備(0.7.13): 碁盤の目の区画。1区画 = 40x40(建物)、道は幅3(土の道)、ピッチ43。
// 区画の高さは、作る人が指定する(既定 Y=64)。区画も道もすべてその高さにそろえる(山は削り、谷は埋める)。標高の高い街も作れる。
// 骨ブロックの場所を中心に N×N 区画ぶんを走査(scanDistrict)し、水の区画が少なくなる位置へ格子をずらす(最大±25)。
// お金を払うと(buildDistrict)、使える区画を水平に均して上の空間(木・草)を空け、道も同じ高さで敷く。
// 区画の中に骨ブロックを置くと、建物は区画の中に収まる位置に吸着する。道の上には何も置けない。
import * as server from "@minecraft/server";
import { noteError } from "../diag/errors.js";
import { rotateCustomEntry, rotPoint } from "./customs.js";
import { createPlot, landReset } from "./land.js";

export const PLOT = 40, ROAD = 3, PITCH = PLOT + ROAD;
const KEY = "bmh:districts";
const SCAN_SPAN = 144;  // ティッキングエリア(最大100チャンク)に収まる走査の幅
const SHIFT_STEP = 5;   // 格子をずらす刻み。サンプル(10おき)と合うので、読み取りを使い回せる
export const DEFAULT_Y = 64;  // 区画の高さの既定(海・川の水面は Y=63)
const CUT_MAX = 30;     // 指定の高さより高い地面を削れる上限(これを超える区画は使えない)
const FILL_MAX = 20;    // 指定の高さより低い地面を埋められる上限
const CLEAR_ABOVE = 45; // 区画の上に空ける高さの上限
const WET = /water|lava|ice|kelp|seagrass|bubble/;
const PASS = /leaves|_log|_wood|vine|tallgrass|short_grass|tall_grass|fern|flower|dandelion|poppy|sapling|snow_layer|bush|mushroom|lily|reeds|cactus|dead|_stem|wheat|carrots|potatoes|beetroot|torch|rose|peony|lilac|orchid|allium|tulip|daisy|cornflower|bamboo|cocoa|azalea|petals|pitcher|torchflower|wildflowers|moss_carpet|air$/;

let cache = null;
// 街の記録は、街1件を動的プロパティ1つに入れる(データは「経済 > 街 > 区画」の入れ子。入れ子の単位ごとにキーを分ける)。
// 区画は街の中に入れる(1つの街で最大3x3の小さな記録で、いつも街ごと読むため)。街が増えても、1つの文字列の上限(32,767バイト)には当たらない。
//   bmh:town:<街のID> = その街の記録(区画を含む)
//   bmh:towns         = 街のIDの一覧(作った順。重なり判定などの順番がこれで決まる)
// 0.7.x までは、全部の街を1つの配列にした bmh:districts だった(0.8の開発版では bmh:districts:2, :3 とページ分け)。
// 読み込み時に、この古い形が残っていれば、新しい形に書き直して(書けたことを確かめてから)古いキーを消す。
const TOWN_PREFIX = "bmh:town:", INDEX_KEY = "bmh:towns", LEGACY_KEY = "bmh:districts", MAX_LEGACY_PAGES = 1000;
const legacyKey = (k) => (k === 1 ? LEGACY_KEY : `${LEGACY_KEY}:${k}`);
const getDP = (k) => server.world.getDynamicProperty(k);
const setDP = (k, v) => server.world.setDynamicProperty(k, v);

function readLegacy() {
    const all = [];
    for (let k = 1; k <= MAX_LEGACY_PAGES; k++) {
        const raw = getDP(legacyKey(k));
        if (typeof raw !== "string") break;
        all.push(...JSON.parse(raw));
    }
    return all;
}

function migrateLegacy() {
    const old = readLegacy();
    if (old.length === 0) return [];
    old.forEach((D, i) => { if (typeof D.id !== "string") D.id = `m${i}`; });
    // 街ごとのキー → 確かめる → 一覧のキー → 確かめる → 古いキーを消す、の順。
    // 一覧のキーは最後に書く(一覧があると「移し終わった」と見なして古い形を読まなくなるため)。確かめられなければ古いキーを残し、次に読むときにやり直す。
    for (const D of old) setDP(TOWN_PREFIX + D.id, JSON.stringify(D));
    if (!old.every((D) => typeof getDP(TOWN_PREFIX + D.id) === "string")) return old;
    setDP(INDEX_KEY, JSON.stringify(old.map((D) => D.id)));
    if (JSON.parse(getDP(INDEX_KEY) ?? "[]").length !== old.length) { setDP(INDEX_KEY, undefined); return old; }
    for (let k = 1; k <= MAX_LEGACY_PAGES; k++) {
        if (typeof getDP(legacyKey(k)) !== "string") break;
        setDP(legacyKey(k), undefined);
    }
    return old;
}

export function districts() {
    if (cache) return cache;
    try {
        const idx = getDP(INDEX_KEY);
        if (typeof idx === "string") {
            const all = [];
            for (const id of JSON.parse(idx)) {
                const raw = getDP(TOWN_PREFIX + id);
                if (typeof raw === "string") all.push(JSON.parse(raw));
            }
            cache = all;
        } else cache = migrateLegacy();
    } catch (e) { noteError("estates/plots:load", e); cache = []; }
    return cache;
}

// 新しい街を足して保存する(その街のキーと、一覧のキーだけを書く)。
export function addDistrict(D) {
    const all = districts();
    all.push(D);
    try {
        setDP(TOWN_PREFIX + D.id, JSON.stringify(D));
        setDP(INDEX_KEY, JSON.stringify(all.map((x) => x.id)));
    } catch (e) { noteError("estates/plots:save", e); }
    try { registerTownPlots(D); } catch (e) { noteError("estates/plots:registerTownPlots", e); }
}

// 街の使える区画を、土地の台帳(land.js)に登録する。同じ区画は二重に作られない(IDが同じなら何もしない)。
// 区画の位置と高さは、街の記録から決まる(plotMinX / plotMinZ / plots[].y)。戻り値: 新しく作った数
const LAND_SYNC_KEY = "bmh:land_sync";
function registerTownPlots(D) {
    let n = 0;
    for (const p of D.plots) {
        if (!p.ok || typeof p.y !== "number") continue;
        const r = createPlot({ dim: D.dim, x: plotMinX(D, p.i), z: plotMinZ(D, p.j), y: p.y, town: D.id, i: p.i, j: p.j, day: D.day ?? 0 });
        if (r.ok) { if (r.created) n++; } else noteError(`estates/plots:registerTownPlots ${D.id}(${p.i},${p.j}) ${r.reason}`, new Error(r.reason));
    }
    return n;
}

// すでにある街(0.8より前に作ったもの)の区画を、土地の台帳に一度だけ登録する。途中で止まっても、次の起動でやり直せる(二重には作られない)。
export function syncLandFromTowns() {
    if (getDP(LAND_SYNC_KEY) === "1") return 0;
    let n = 0;
    for (const D of districts()) n += registerTownPlots(D);
    setDP(LAND_SYNC_KEY, "1");
    return n;
}
export function plotsReset() { cache = null; landReset(); }

// 街(区画整備)の数の上限。街ごとにキーを分けて保存するので、保存の上限(32,767バイト)には関係なく、遊びとしての上限。
// サーバーで増やしたいときは、この数字を上げるだけでよい(ブロックを置くたびの道の判定が、街の数だけ回る点だけ気にする)。
export const MAX_DISTRICTS = 60;
export function districtsFull() { return districts().length >= MAX_DISTRICTS; }

const sizeOf = (n) => n * PITCH + ROAD;
const inGrid = (D, x, z) => x >= D.ax && x < D.ax + sizeOf(D.n) && z >= D.az && z < D.az + sizeOf(D.n);
const plotMinX = (D, i) => D.ax + ROAD + i * PITCH;
const plotMinZ = (D, j) => D.az + ROAD + j * PITCH;

// 地表(木や草は突き抜けて地面まで)。{ y(地面), top(いちばん上のブロック), id, wet } / 読み込めなければ null
// 地面の1つ上が水・溶岩のときも wet(浅い水の底を地面と見ない)
function surface(dim, x, z) {
    try {
        let b = dim.getTopmostBlock({ x, z });
        if (!b) return null;
        const top = b.y;
        let y = b.y, id = b.typeId;
        if (WET.test(id)) return { y, top, id, wet: true };
        for (let k = 0; k < 24 && PASS.test(id); k++) {
            y--; b = dim.getBlock({ x, y, z }); if (!b) return null; id = b.typeId;
            if (WET.test(id)) return { y, top, id, wet: true };
        }
        const above = dim.getBlock({ x, y: y + 1, z });
        if (above && WET.test(above.typeId)) return { y, top, id, wet: true };
        return { y, top, id, wet: false };
    } catch (e) { return null; }
}

// すでにある建物・村の近くは、区画にしない(均すときに壊してしまわないように)。build-menu.js が、場所の一覧を返す関数を登録する。
// 戻り値は 10 マスごとのセルの集合("cx,cz" = floor(x/10), floor(z/10))。
let blockedProvider = null;
export function setBlockedProvider(fn) { blockedProvider = fn; }
const cellsOverlap = (cells, x0, z0, x1, z1) => {
    if (!cells) return false;
    for (let cz = Math.floor(z0 / 10); cz <= Math.floor(z1 / 10); cz++) for (let cx = Math.floor(x0 / 10); cx <= Math.floor(x1 / 10); cx++) if (cells.has(`${cx},${cz}`)) return true;
    return false;
};

function evaluate(dim, ax, az, n, S, blocked, Y) {
    const plots = []; let ok = 0;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
        const px = ax + ROAD + i * PITCH, pz = az + ROAD + j * PITCH;
        let lo = 9999, hi = -9999, bad = cellsOverlap(blocked, px - ROAD, pz - ROAD, px + PLOT + ROAD - 1, pz + PLOT + ROAD - 1); const ys = [];
        for (let dz = 0; dz < PLOT && !bad; dz += 10) for (let dx = 0; dx < PLOT; dx += 10) {
            const s = S(px + dx, pz + dz);
            if (!s || s.wet) { bad = true; break; }
            lo = Math.min(lo, s.y); hi = Math.max(hi, s.y); ys.push(s.y);
        }
        // 床は Y-1。地面(ys)が Y-1 より FILL_MAX 以上低い/ CUT_MAX 以上高い所があれば使えない
        const good = !bad && lo >= Y - 1 - FILL_MAX && hi <= Y - 1 + CUT_MAX;
        plots.push({ i, j, ok: good, y: good ? Y : null });
        if (good) ok++;
    }
    return { plots, ok };
}

// 新しい格子(ax, az, n)が、既存の区画整備 D とぶつかるか。
// 同じ格子(ずれが 43 の倍数)につながる場合は、道の帯を共有してよい: 区画どうしがぶつかる時だけ、ぶつかる。
// 違う格子なら、格子が少しでも重なればぶつかる。
function collides(D, ax, az, n) {
    const s = sizeOf(n);
    if (!(ax < D.ax + sizeOf(D.n) && D.ax < ax + s && az < D.az + sizeOf(D.n) && D.az < az + s)) return false;
    const dx = ax - D.ax, dz = az - D.az;
    if (dx % PITCH !== 0 || dz % PITCH !== 0) return true;
    const ox = dx / PITCH, oz = dz / PITCH;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
        const di = ox + i, dj = oz + j;
        if (di >= 0 && di < D.n && dj >= 0 && dj < D.n) return true; // 区画が区画に重なる
    }
    return false;
}
export function overlapsDistrict(dimId, ax, az, n) {
    return districts().find((D) => D.dim === dimId && collides(D, ax, az, n)) ?? null;
}
// 区画の高さ(最初の使える区画の高さ)
const districtY = (D) => D.plots.find((p) => p.ok)?.y ?? DEFAULT_Y;
// 骨ブロックの近く(格子から60マス以内)にある既存の区画整備。中にあれば inside
function nearDistrict(dimId, bone) {
    for (const D of districts()) {
        if (D.dim !== dimId) continue;
        const s = sizeOf(D.n);
        if (bone.x >= D.ax && bone.x < D.ax + s && bone.z >= D.az && bone.z < D.az + s) return { D, inside: true };
        const dx = Math.max(D.ax - bone.x, 0, bone.x - (D.ax + s - 1)), dz = Math.max(D.az - bone.z, 0, bone.z - (D.az + s - 1));
        if (Math.max(dx, dz) <= 60) return { D, inside: false };
    }
    return null;
}

const taName = "bmh_layout";
function taAdd(dim, cx, cz) {
    try { dim.runCommand(`tickingarea remove ${taName}`); } catch (e) { noteError("estates/plots:ta rm", e); }
    try { dim.runCommand(`tickingarea add ${cx - (SCAN_SPAN >> 1)} 0 ${cz - (SCAN_SPAN >> 1)} ${cx + (SCAN_SPAN >> 1) - 1} 0 ${cz + (SCAN_SPAN >> 1) - 1} ${taName}`); } catch (e) { noteError("estates/plots:ta add", e); }
}
function taRemove(dim) { try { dim.runCommand(`tickingarea remove ${taName}`); } catch (e) { noteError("estates/plots:ta rm2", e); } }

// 区画整備の走査(お金はまだ払わない)。Y = 区画の高さ(地面の1つ上)。onDone({ ok, reason?, scan?: { dim, bone, n, ax, az, plots, usable, total } })
export function scanDistrict(player, bone, n, Y, onDone) {
    if (districtsFull()) { try { onDone?.({ ok: false, reason: "full" }); } catch (e) { noteError("estates/plots:scan full", e); } return; } // 街が増えすぎ(お金も払わせない)
    const dim = player.dimension;
    const R = sizeOf(n);
    const S = Math.max(0, Math.min(25, Math.floor((SCAN_SPAN - R) / 2 / SHIFT_STEP) * SHIFT_STEP));
    const baseX = bone.x - (R >> 1), baseZ = bone.z - (R >> 1);
    taAdd(dim, bone.x, bone.z);
    server.system.runJob((function* () {
        let result = { ok: false, reason: "error" };
        try {
            for (let i = 0; i < 60; i++) yield; // 読み込みを待つ
            const cacheS = new Map();
            const Sf = (x, z) => { const k = `${x},${z}`; if (!cacheS.has(k)) cacheS.set(k, surface(dim, x, z)); return cacheS.get(k); };
            let blocked = null;
            try { blocked = blockedProvider ? blockedProvider(dim.id) : null; } catch (e) { noteError("estates/plots:blocked", e); }
            let best = null;
            const nd = nearDistrict(dim.id, bone);
            if (nd?.inside) { result = { ok: false, reason: "inside" }; throw new Error("inside"); }
            let connected = null;
            if (nd) {
                // 既存の街につなげる: 同じ格子の上で、道の帯を共有して広げる。高さも既存の街に合わせる
                connected = nd.D; Y = districtY(nd.D);
                const D = nd.D;
                for (let a = -n; a <= D.n; a++) for (let b = -n; b <= D.n; b++) {
                    const ax = D.ax + a * PITCH, az = D.az + b * PITCH;
                    if (!(ax < D.ax + sizeOf(D.n) && D.ax < ax + R && az < D.az + sizeOf(D.n) && D.az < az + R)) continue; // 触れていない
                    if (overlapsDistrict(dim.id, ax, az, n)) continue;
                    const r = evaluate(dim, ax, az, n, Sf, blocked, Y);
                    const dist = Math.abs(ax + (R >> 1) - bone.x) + Math.abs(az + (R >> 1) - bone.z);
                    if (r.ok > 0 && (!best || r.ok > best.ok || (r.ok === best.ok && dist < best.dist))) best = { ax, az, ok: r.ok, plots: r.plots, dist };
                    yield;
                }
            } else {
                for (let sz = -S; sz <= S; sz += SHIFT_STEP) for (let sx = -S; sx <= S; sx += SHIFT_STEP) {
                    const ax = baseX + sx, az = baseZ + sz;
                    if (overlapsDistrict(dim.id, ax, az, n)) continue;
                    const r = evaluate(dim, ax, az, n, Sf, blocked, Y);
                    const dist = Math.abs(sx) + Math.abs(sz);
                    if (!best || r.ok > best.ok || (r.ok === best.ok && dist < best.dist)) best = { ax, az, ok: r.ok, plots: r.plots, dist };
                    yield;
                }
            }
            if (!best) result = { ok: false, reason: "overlap" };
            else if (best.ok === 0) result = { ok: false, reason: "noland" };
            else result = { ok: true, scan: { dim: dim.id, bone: { x: bone.x, y: bone.y, z: bone.z }, n, Y, connected: connected ? connected.id : null, ax: best.ax, az: best.az, plots: best.plots, usable: best.ok, total: n * n } };
        } catch (e) { if (result.reason !== "inside") noteError("estates/plots:scan", e); else result = { ok: false, reason: "inside" }; }
        taRemove(dim);
        try { onDone?.(result); } catch (e) { noteError("estates/plots:scan done", e); }
    })());
}

const cmd = (dim, c) => { try { dim.runCommand(c); return true; } catch (e) { return false; } };

// 長方形(x0..x1, z0..z1)を、地面の高さ level(= 地面の1つ上の高さ)に均す。level-1 が床(床材 floor)。
// 上は air で空け、下は土で埋める。最後に床材を敷く。
function* levelRect(dim, x0, x1, z0, z1, level, topY, floors, depthBelow = 24) {
    for (let y = topY; y >= level; y--) { cmd(dim, `fill ${x0} ${y} ${z0} ${x1} ${y} ${z1} air`); if ((topY - y) % 6 === 5) yield; }
    for (let y = level - 2; y >= level - depthBelow; y--) cmd(dim, `fill ${x0} ${y} ${z0} ${x1} ${y} ${z1} dirt replace air`);
    yield;
    for (const [block, replace] of floors) { if (cmd(dim, `fill ${x0} ${level - 1} ${z0} ${x1} ${level - 1} ${z1} ${block}${replace ? ` replace ${replace}` : ""}`) && !replace) break; }
}

// ---- 木こり: 区画に原木があれば、つながっている原木を木ごと全部壊す(区画の外へのびた枝・幹も)。葉は、となり合うものを消し、あとは自然に枯れる ----
const LOG = /(_log|_wood)$/;
const LEAF = /leaves$/;
const LOG_CAP_TREE = 900, LOG_CAP_ALL = 30000;
function* chopTrees(dim, rects) {
    const seen = new Set();
    let total = 0;
    const key = (x, y, z) => `${x},${y},${z}`;
    const typeAt = (x, y, z) => { try { return dim.getBlock({ x, y, z })?.typeId ?? ""; } catch (e) { return ""; } };
    const seeds = [];
    let cnt = 0;
    for (const [x0, z0, x1, z1] of rects) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) {
        let top = null;
        try { top = dim.getTopmostBlock({ x, z }); } catch (e) { top = null; }
        if (!top) continue;
        let y = top.y, id = top.typeId;
        for (let k = 0; k < 40 && (LEAF.test(id) || LOG.test(id)); k++) {
            if (LOG.test(id) && !seen.has(key(x, y, z))) { seeds.push([x, y, z]); seen.add(key(x, y, z)); }
            y--; id = typeAt(x, y, z);
        }
        if (++cnt % 600 === 0) yield;
    }
    for (const s of seeds) {
        if (total >= LOG_CAP_ALL) break;
        const queue = [s]; const logs = [];
        while (queue.length && logs.length < LOG_CAP_TREE) {
            const [x, y, z] = queue.pop();
            if (!LOG.test(typeAt(x, y, z))) continue;
            logs.push([x, y, z]);
            for (let dy = -1; dy <= 1; dy++) for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
                if (!dx && !dy && !dz) continue;
                const nx = x + dx, ny = y + dy, nz = z + dz, k = key(nx, ny, nz);
                if (seen.has(k)) continue;
                if (LOG.test(typeAt(nx, ny, nz))) { seen.add(k); queue.push([nx, ny, nz]); }
            }
        }
        for (const [x, y, z] of logs) {
            try { dim.getBlock({ x, y, z })?.setType("minecraft:air"); } catch (e) { noteError("estates/plots:chop", e); }
            for (let dy = -1; dy <= 1; dy++) for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
                try { const b = dim.getBlock({ x: x + dx, y: y + dy, z: z + dz }); if (b && LEAF.test(b.typeId)) b.setType("minecraft:air"); } catch (e) { /* 読み込まれていない */ }
            }
        }
        total += logs.length;
        yield;
    }
    return total;
}

// お金を払ったあと: 区画の整地と、道を敷く。onDone({ ok, district?, reason? })
export function buildDistrict(player, scan, onDone) {
    const dim = player.dimension;
    const { n, ax, az, plots } = scan;
    taAdd(dim, scan.bone.x, scan.bone.z);
    server.system.runJob((function* () {
        let result = { ok: false, reason: "error" };
        try {
            for (let i = 0; i < 60; i++) yield;
            if (overlapsDistrict(dim.id, ax, az, n)) { result = { ok: false, reason: "overlap" }; throw new Error("overlap"); }
            if (districtsFull()) { result = { ok: false, reason: "full" }; throw new Error("full"); }
            const ref = (i, j) => plots.find((p) => p.i === i && p.j === j);
            const topOf = (x0, x1, z0, z1, level) => {
                let t = level;
                for (let z = z0; z <= z1; z += 10) for (let x = x0; x <= x1; x += 10) { const s = surface(dim, x, z); if (s) t = Math.max(t, s.top + 2); }
                return Math.min(t, level + CLEAR_ABOVE);
            };
            // 0) 木こり: 使える区画(と、そのまわりの道の分)の原木を、つながったまま全部壊す
            {
                const rects = plots.filter((p) => p.ok).map((p) => [plotMinX({ ax }, p.i) - ROAD, plotMinZ({ az }, p.j) - ROAD, plotMinX({ ax }, p.i) + PLOT + ROAD - 1, plotMinZ({ az }, p.j) + PLOT + ROAD - 1]);
                yield* chopTrees(dim, rects);
            }
            // 1) 使える区画を水平に均す。上の空間を空け、床は草
            for (const p of plots) {
                if (!p.ok) continue;
                const x0 = plotMinX({ ax }, p.i), z0 = plotMinZ({ az }, p.j);
                yield* levelRect(dim, x0, x0 + PLOT - 1, z0, z0 + PLOT - 1, p.y, topOf(x0, x0 + PLOT - 1, z0, z0 + PLOT - 1, p.y), [["grass_block", "air"], ["grass_block", "dirt"]]);
                yield;
            }
            // 2) 道(幅3の土の道)。となりの使える区画のいちばん低い高さにそろえる。水の上や、となりが使えない所は敷かない
            const pathFloors = [["dirt_path"], ["grass_path"], ["coarse_dirt"]];
            const roadRect = (x0, x1, z0, z1, adj) => {
                const ys = adj.map(([i, j]) => ref(i, j)).filter((p) => p && p.ok).map((p) => p.y);
                if (ys.length === 0) return null;
                for (let z = z0; z <= z1; z += 5) for (let x = x0; x <= x1; x += 5) { const s = surface(dim, x, z); if (!s || s.wet) return null; }
                return Math.min(...ys);
            };
            const segs = [];
            for (let b = 0; b <= n; b++) {
                for (let k = 0; k < n; k++) {
                    segs.push([ax + b * PITCH, ax + b * PITCH + ROAD - 1, plotMinZ({ az }, k), plotMinZ({ az }, k) + PLOT - 1, [[b - 1, k], [b, k]]]); // 縦の道
                    segs.push([plotMinX({ ax }, k), plotMinX({ ax }, k) + PLOT - 1, az + b * PITCH, az + b * PITCH + ROAD - 1, [[k, b - 1], [k, b]]]); // 横の道
                }
                for (let c = 0; c <= n; c++) segs.push([ax + c * PITCH, ax + c * PITCH + ROAD - 1, az + b * PITCH, az + b * PITCH + ROAD - 1, [[c - 1, b - 1], [c, b - 1], [c - 1, b], [c, b]]]); // 交差点
            }
            let laid = 0;
            for (const [x0, x1, z0, z1, adj] of segs) {
                const level = roadRect(x0, x1, z0, z1, adj);
                if (level === null) continue;
                yield* levelRect(dim, x0, x1, z0, z1, level, topOf(x0, x1, z0, z1, level), pathFloors, 8);
                laid++;
                yield;
            }
            const D = { id: `d${Date.now().toString(36)}`, dim: dim.id, ax, az, n, owner: player.name, day: (() => { try { return server.world.getDay(); } catch { return 0; } })(), plots };
            addDistrict(D);
            result = { ok: true, district: D, roads: laid };
        } catch (e) { if (result.reason !== "overlap" && result.reason !== "full") noteError("estates/plots:build", e); }
        taRemove(dim);
        try { onDone?.(result); } catch (e) { noteError("estates/plots:build done", e); }
    })());
}

// 区画整備の費用(エメラルド)。使える区画の数 × 1区画の単価 × 物価水準。
export const PLOT_FEE = 200;
export const GRADE_FEE = 200; // 単体の整地(40x40x40)
export const plotFeeOf = (usable, level = 1) => Math.ceil(usable * PLOT_FEE * level);
export const gradeFeeOf = (level = 1) => Math.ceil(GRADE_FEE * level);

// 道の上か(区画整備の中で、区画の外=道のマス。道の面より上は何も置かせない)
export function inRoad(dimId, x, y, z) {
    for (const D of districts()) {
        if (D.dim !== dimId || !inGrid(D, x, z)) continue;
        const rx = (x - D.ax) % PITCH, rz = (z - D.az) % PITCH;
        if (rx >= ROAD && rz >= ROAD) return false; // 区画の中
        let minY = 9999;
        for (const p of D.plots) if (p.ok) minY = Math.min(minY, p.y);
        return minY === 9999 ? false : y >= minY;
    }
    return false;
}

// 建てる位置を決める。区画整備の外なら今までどおり(骨ブロックが原点/アンカー)。
// 区画の中なら、骨ブロックの位置を、建物が区画に収まる範囲に寄せる(プレビューは骨ブロックの近くに出る)。
// 道の上・使えない区画・大きすぎる建物は refuse。
export function resolveOrigin(dimId, bone, entry, rot) {
    const rc = rotateCustomEntry(entry, rot);
    const plain = () => {
        let origin = { x: bone.x, y: bone.y, z: bone.z };
        if (entry.anchor) { const [ax, az] = rotPoint(entry.anchor[0], entry.anchor[1], entry.w, entry.d, rot); origin = { x: bone.x - ax, y: bone.y, z: bone.z - az }; }
        return origin;
    };
    for (const D of districts()) {
        if (D.dim !== dimId || !inGrid(D, bone.x, bone.z)) continue;
        for (const p of D.plots) {
            const x0 = plotMinX(D, p.i), z0 = plotMinZ(D, p.j);
            if (bone.x >= x0 && bone.x < x0 + PLOT && bone.z >= z0 && bone.z < z0 + PLOT) {
                if (!p.ok) return { refuse: "unusable" };
                if (rc.w > PLOT || rc.d > PLOT) return { refuse: "toobig" };
                const o = plain();
                return { origin: { x: Math.max(x0, Math.min(x0 + PLOT - rc.w, o.x)), y: p.y, z: Math.max(z0, Math.min(z0 + PLOT - rc.d, o.z)) }, plot: p, district: D.id };
            }
        }
        return { refuse: "road" };
    }
    return { origin: plain() };
}

export const REFUSE_TEXT = {
    road: "ここは区画整備の道の上です。区画の中に骨ブロックを置いてください",
    unusable: "この区画は水辺や大きな段差で使えません。ほかの区画に置いてください",
    toobig: "この建物は区画(40x40)に収まりません"
};
export const REFUSE_TEXT_EN = {
    road: "This is on a road of the plot layout. Place the bone block inside a plot",
    unusable: "This plot is unusable because of water or a big step. Place it on another plot",
    toobig: "This building does not fit in a plot (40x40)"
};
