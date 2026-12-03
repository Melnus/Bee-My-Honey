// catalog.js — 会社用建物の素材表(BMH が準備プールの値付けと版の照合に使う)
import * as server from "@minecraft/server";
import { CUSTOMS, materialsOf } from "./customs.js";
import { COMPANY_CUSTOMS, baseMaterialsOf } from "./estates.js";

// ---------- 建物カタログ ----------
// 価格とお金は BMH が持ち、不動産側は数量と位置だけを持つ。準備プールは BMH の台帳を
// economy/rvb-link.js の関数で直接読み、払い出しも直接呼ぶ(書き込み主は BMH だけ)。
function fnvHash(str) { let h = 0x811c9dc5; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return ("0000000" + h.toString(16)).slice(-8); }

export let catalogCache = null;

export function getCatalog() {
    if (catalogCache) return catalogCache;
    const buildings = [];
    for (const e of CUSTOMS) {
        if (!COMPANY_CUSTOMS.has(e.id)) continue;
        const raw = materialsOf(e);
        let blocks = 0; for (const id in raw) blocks += raw[id];
        buildings.push({ id: e.id, name: e.name, kind: "company", w: e.w, h: e.h, d: e.d, depth: e.depth || 0, mats: baseMaterialsOf(e), blocks });
    }
    const cv = "c" + fnvHash(JSON.stringify(buildings));
    catalogCache = { v: 1, cv, buildings };
    return catalogCache;
}

