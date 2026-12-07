// estates/land.js — 土地(区画)の台帳。街(plots.js)に依存しない「葉」のモジュール。
//
// 区画(40 x 40 x 40)が、土地の最小の単位。建物を入れる・買う・保護する、の単位はすべて区画で、街は区画を束ねるだけ。
// (経緯と未決の点は dev/plot-grid-sketch.md の「区画を『土地の単位』にする」)
//
// 形:
//   区画の記録      bmh:plot:<ID>                = { id, dim, x, z, y, town, i, j, owner, day, v }
//                     ID = <次元>:<x>,<z>,<y>。 x, z = 区画の北西の角、y = 区画の高さ(建物の床。街の区画の `plots[].y` と同じ)
//                     範囲: x..x+39, z..z+39, y-1..y+38(地面のブロックを含めて40。地下は含めない: 鉱山・ダンジョンの領分)
//   領域のバケット  bmh:plots:<次元>:<rx>,<rz>   = 区画のIDの配列。領域は 128 x 128 マス(rx = floor(x/128))
// 位置から区画を引くときは、その領域のバケットだけを読む(起動時に全部は読まない)。区画が増えても、1つのキーは大きくならない。
// 書く順番: 区画の記録 → バケット(消すときは逆: バケット → 区画の記録)。途中で止まっても、バケットが指す先が無いだけで済む。
import * as server from "@minecraft/server";
import { noteError } from "../diag/errors.js";

export const LAND_W = 40, LAND_H = 40, REGION = 128;
const PLOT_PREFIX = "bmh:plot:", BUCKET_PREFIX = "bmh:plots:";
const getDP = (k) => server.world.getDynamicProperty(k);
const setDP = (k, v) => server.world.setDynamicProperty(k, v);
const short = (dim) => (dim.startsWith("minecraft:") ? dim.slice(10) : dim);

export const landId = (dim, x, z, y) => `${short(dim)}:${x},${z},${y}`;
const bucketKey = (dim, rx, rz) => `${BUCKET_PREFIX}${short(dim)}:${rx},${rz}`;
export const landBottom = (p) => p.y - 1;
export const landTop = (p) => p.y - 1 + LAND_H - 1;

let plotCache = new Map();   // ID -> 記録(無いことも覚える: null)
let bucketCache = new Map(); // バケットのキー -> IDの配列
export function landReset() { plotCache = new Map(); bucketCache = new Map(); }

function loadPlot(id) {
    if (plotCache.has(id)) return plotCache.get(id);
    let rec = null;
    try { const raw = getDP(PLOT_PREFIX + id); if (typeof raw === "string") rec = JSON.parse(raw); } catch (e) { noteError("estates/land:loadPlot", e); }
    plotCache.set(id, rec);
    return rec;
}
function loadBucket(key) {
    if (bucketCache.has(key)) return bucketCache.get(key);
    let ids = [];
    try { const raw = getDP(key); if (typeof raw === "string") ids = JSON.parse(raw); } catch (e) { noteError("estates/land:loadBucket", e); }
    bucketCache.set(key, ids);
    return ids;
}
const saveBucket = (key, ids) => { bucketCache.set(key, ids); setDP(key, ids.length ? JSON.stringify(ids) : undefined); };

// 区画(x..x+39, z..z+39)がかかる領域のバケットのキー(最大4つ)
function bucketKeysOf(dim, x, z) {
    const keys = [];
    for (let rx = Math.floor(x / REGION); rx <= Math.floor((x + LAND_W - 1) / REGION); rx++)
        for (let rz = Math.floor(z / REGION); rz <= Math.floor((z + LAND_W - 1) / REGION); rz++) keys.push(bucketKey(dim, rx, rz));
    return keys;
}

export function plotById(id) { return loadPlot(id); }

// その位置を含む区画(無ければ null)
export function plotAt(dim, x, y, z) {
    const bx = Math.floor(x), by = Math.floor(y), bz = Math.floor(z);
    for (const id of loadBucket(bucketKey(dim, Math.floor(bx / REGION), Math.floor(bz / REGION)))) {
        const p = loadPlot(id);
        if (p && p.dim === dim && bx >= p.x && bx < p.x + LAND_W && bz >= p.z && bz < p.z + LAND_W && by >= landBottom(p) && by <= landTop(p)) return p;
    }
    return null;
}

// (x, z, y) に置こうとする区画と重なる、既存の区画(無ければ null)。高さがずれていて重ならない区画は重ならない扱い。
export function plotOverlapping(dim, x, z, y) {
    const lo = y - 1, hi = y - 1 + LAND_H - 1;
    for (const key of bucketKeysOf(dim, x, z)) {
        for (const id of loadBucket(key)) {
            const p = loadPlot(id);
            if (!p || p.dim !== dim) continue;
            if (x < p.x + LAND_W && p.x < x + LAND_W && z < p.z + LAND_W && p.z < z + LAND_W && lo <= landTop(p) && landBottom(p) <= hi) return p;
        }
    }
    return null;
}

// 区画を作る。同じ区画(同じID)がすでにあれば何もしない(街の一括登録をやり直しても増えない)。
// 戻り値: { ok: true, plot, created } / { ok: false, reason: "overlap", with: 重なる区画 }
export function createPlot({ dim, x, z, y, town = null, i = null, j = null, owner = null, day = 0 }) {
    const id = landId(dim, x, z, y);
    const exist = loadPlot(id);
    if (exist) return { ok: true, plot: exist, created: false };
    const clash = plotOverlapping(dim, x, z, y);
    if (clash) return { ok: false, reason: "overlap", with: clash };
    const plot = { id, dim, x, z, y, town, i, j, owner, day, v: 1 };
    try {
        setDP(PLOT_PREFIX + id, JSON.stringify(plot));
        plotCache.set(id, plot);
        for (const key of bucketKeysOf(dim, x, z)) {
            const ids = loadBucket(key);
            if (!ids.includes(id)) saveBucket(key, [...ids, id]);
        }
    } catch (e) { noteError("estates/land:createPlot", e); return { ok: false, reason: "error" }; }
    return { ok: true, plot, created: true };
}

// 区画の持ち主などを書き換える(位置・高さは変えられない)。そのときに書くのは、区画の記録だけ。
export function updatePlot(id, patch) {
    const p = loadPlot(id);
    if (!p) return null;
    const { id: _i, dim: _d, x: _x, z: _z, y: _y, v: _v, ...rest } = patch;
    const next = { ...p, ...rest };
    try { setDP(PLOT_PREFIX + id, JSON.stringify(next)); plotCache.set(id, next); } catch (e) { noteError("estates/land:updatePlot", e); return null; }
    return next;
}

// 区画を消す(バケットから外す → 記録を消す、の順)。
export function removePlot(id) {
    const p = loadPlot(id);
    if (!p) return false;
    try {
        for (const key of bucketKeysOf(p.dim, p.x, p.z)) saveBucket(key, loadBucket(key).filter((x) => x !== id));
        setDP(PLOT_PREFIX + id, undefined);
        plotCache.set(id, null);
    } catch (e) { noteError("estates/land:removePlot", e); return false; }
    return true;
}

// 登録されている区画の数(キーの数から数える。区画を読み込まない)
export function landCount() {
    try { return server.world.getDynamicPropertyIds().filter((k) => k.startsWith(PLOT_PREFIX)).length; } catch (e) { noteError("estates/land:landCount", e); return 0; }
}
