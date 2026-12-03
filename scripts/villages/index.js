// villages/index.js(村まわりの入口。旧 handshake.js → bridge.js)— 村・不動産まわりを機能ごとに分けたファイル
import * as server from "@minecraft/server";
import { bellsOf, villageRecordNear, whCache, whLoad } from "./villages.js";
import { takeFromVillage, villageStockOf } from "./stock.js";
import { questSignVillage } from "./warehouse.js";
import { whGiveStack } from "./engine.js";
import { noteError } from "../diag/errors.js";


// ---------- 村まわりの入口 (ハンドシェイクも版数確認もない) ----------
// BMH 全体は、この入口(と estates/index.js)を economy/rvb-bridge.js 経由で直接呼ぶ。
//   getVillages()        村の一覧(倉庫の要約つき)  takeFromVillage(村ID, 品) 倉庫から引き出す(stock.js)
//   bmh:deposit <ID> <n> -> (開発用)送信元エンティティの近くの村(48m)の倉庫へ入れる。入り切らない分は足元に落とす
export function getVillages() {
    whLoad();
    const list = [];
    for (const rec of whCache.values()) {
        // 村の倉庫の中身の要約 (読み込まれていない時は最後に数えた値)
        let st = { stock: rec.stockCache ?? {}, stockDay: rec.stockDay ?? null };
        if (rec.placed) { try { st = villageStockOf(server.world.getDimension(rec.dim), rec); } catch (e) { noteError("villages/index:getVillages:L71", e); } }
        list.push({ id: rec.id, dim: rec.dim, bell: rec.bell, bells: bellsOf(rec), placed: !!rec.placed, blds: rec.site?.blds ?? [], census: { pop: rec.censusPop ?? null, beds: rec.site?.census?.beds ?? null, jobs: rec.site?.census?.jobs ?? null }, cells: rec.site?.cells ?? [], assets: rec.site?.assets ?? null, stock: st.stock, stockDay: st.stockDay }); // 台帳 / セル評価 / 倉庫の中身
    }
    return list;
}

// 村の倉庫の「クエスト」看板の位置なら、その村(getVillages の1件)を返す。違えば null。
export function questSignAt(dimId, loc) {
    const rec = questSignVillage(dimId, loc);
    return rec ? (getVillages().find((v) => v.id === rec.id) ?? null) : null;
}

// 定期の見回りから呼ぶ。倉庫の中身を数え直して、最後に数えた値(stockCache)を新しくする。
export function refreshVillages() { getVillages(); }

// このファイルの起動時の処理(購読・定期処理)。main.js が決まった順に呼ぶ。
export function init_villages_index() {

server.system.afterEvents.scriptEventReceive.subscribe((ev) => {
    if (ev.id !== "bmh:deposit") return;
    const src = ev.sourceEntity;
    if (!src) return;
    const [idRaw, nRaw] = ev.message.trim().split(/\s+/);
    const typeId = idRaw ? (idRaw.includes(":") ? idRaw : `minecraft:${idRaw}`) : null;
    const n = parseInt(nRaw, 10);
    if (!typeId || !Number.isFinite(n) || n <= 0) return;
    let max = 64;
    try { max = new server.ItemStack(typeId, 1).maxAmount || 64; } catch (e) { noteError("villages/index:(コールバック: subscribe):L93", e); return; }
    let added = 0;
    const rec = villageRecordNear(src.dimension, src.location, 48);
    if (rec) {
        let left = n;
        while (left > 0) {
            const done = whGiveStack(src.dimension, rec, new server.ItemStack(typeId, Math.min(max, left)));
            if (done <= 0) break;
            added += done;
            left -= done;
        }
    }
    const rest = n - added;
    if (rest > 0) { try { src.dimension.spawnItem(new server.ItemStack(typeId, rest), src.location); } catch (e) { noteError("villages/index:(コールバック: subscribe):L105", e); } }
});
}
