// estates/structs.js — 村の建物の台帳(動的プロパティ rvb:structs。旧 common/tools.js から移動)
import * as server from "@minecraft/server";
import { noteError } from "../diag/errors.js";

// ---------- 村の建物の台帳 (メイスで壊せるように) ----------
// 村の建物 (structure load で建てる方) は不動産 (estate) ではないので、建てた
// 場所の台帳が別に要る。ライブラリは全建物を1つの台帳で扱い、メイスで壊せる。
// 以前は台帳自体が無かったため、村の建物はメイスでタップしても無言で何も
// 起きなかった (実機の指摘)。
export const structCache = [];

let structLoaded = false;


export function structRegLoad() {
    if (structLoaded) return;
    structLoaded = true;
    try {
        const arr = JSON.parse(server.world.getDynamicProperty("rvb:structs") ?? "[]");
        if (Array.isArray(arr)) for (const s of arr) if (s && s.id) structCache.push(s);
    } catch (e) { noteError("estates/structs:structRegLoad:L259", e); }
}

function structRegSave() {
    try { server.world.setDynamicProperty("rvb:structs", JSON.stringify(structCache)); } catch (e) { noteError("estates/structs:structRegSave:L263", e); }
}

export function structRegAdd(s) {
    structRegLoad();
    structCache.push(s);
    structRegSave();
}

// 村の建物の登録も消さず【破棄】にする(null 参照を避ける)
export function structDestroy(s) {
    structRegLoad();
    s.status = "destroyed";
    try { s.destroyedDay = server.world.getDay(); } catch (e) { noteError("estates/structs:structDestroy", e); }
    structRegSave();
}

export function structAt(pos, dimId) {
    structRegLoad();
    for (let i = structCache.length - 1; i >= 0; i--) { // 重なりでは新しい方を優先 (ライブラリと同じ)
        const s = structCache[i];
        if (s.status !== "destroyed" && s.dim === dimId && pos.x >= s.ox && pos.x < s.ox + s.w && pos.z >= s.oz && pos.z < s.oz + s.d && pos.y >= s.oy && pos.y < s.oy + s.h) return s;
    }
    return undefined;
}
