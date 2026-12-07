// estates/registry.js — 不動産の登録(台帳)。動的プロパティ rvb:est_ids / rvb:est:<id> に保存する(形式は旧 estates/estates.js と同じ)。
// 村・不動産のどちらからも読まれる「葉」のモジュール。他の機能モジュールをimportしない。
import * as server from "@minecraft/server";
import { noteError } from "../diag/errors.js";

const EST_IDS_KEY = "rvb:est_ids";

export const estCache = new Map();

// 登録が変わるたびに増える番号。位置の索引(villages/store.js)が、作り直す時を知るために使う。
let ver = 0;
export const estVersion = () => ver;

let estLoaded = false;

export function estReset() { estCache.clear(); estLoaded = false; ver++; }

export function estLoad() {
    if (estLoaded) return;
    estLoaded = true;
    try {
        const ids = JSON.parse(server.world.getDynamicProperty(EST_IDS_KEY) ?? "[]");
        for (const id of ids) {
            const raw = server.world.getDynamicProperty(`rvb:est:${id}`);
            if (raw) { const r = JSON.parse(raw); estCache.set(r.id, r); }
        }
    } catch (e) { noteError("estates/registry:estLoad:L69", e); }
    ver++;
}

export function estSave(rec) {
    estCache.set(rec.id, rec); ver++;
    try {
        server.world.setDynamicProperty(`rvb:est:${rec.id}`, JSON.stringify(rec));
        server.world.setDynamicProperty(EST_IDS_KEY, JSON.stringify([...estCache.keys()]));
    } catch (e) { noteError("estates/registry:estSave:L77", e); }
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

// 位置から不動産を探す。重なりでは新しい方を優先 (ライブラリと同じ)。
export function estateVolumeAt(pos, dimId) {
    estLoad();
    for (const e of [...estCache.values()].reverse()) { // 重なりでは新しい方を優先 (ライブラリと同じ)
        if (e.dim !== dimId || !estLive(e)) continue;
        if (pos.x >= e.ox && pos.x < e.ox + e.w && pos.z >= e.oz && pos.z < e.oz + e.d && pos.y >= e.oy - (e.depth || 0) && pos.y < e.oy + e.h) return e;
    }
    return undefined;
}
