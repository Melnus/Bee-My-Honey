// diag/report.js — 握り潰さないエラーの通知(旧 common/base.js の reportError)
// diag/errors.js(記録だけ・外部依存なし)と違い、こちらはコンテンツログとチャットへ出す。
import * as server from "@minecraft/server";
import { tr } from "../common/bi.js";
import { noteError } from "./errors.js";

// エラーは握り潰さない (作者の規則, 2026-11-25): 必ずコンテンツログに出し、
// プレイヤーにも見えるようにする。チャットへの通知は同じ文脈で連発しないよう間引く。
const _errLast = new Map();

export function reportError(ctx, e, player) {
    const detail = (e && e.stack) || String(e);
    console.warn(`[BMH] エラー (${ctx}): ${detail}`);
    const now = server.system.currentTick;
    if (player) {
        try { player.sendMessage(tr(player, `§c[BMH]§r エラーが発生しました: ${ctx} — ${String(e && e.message || e).slice(0, 120)}`, `§c[BMH]§r An error occurred: ${ctx} — ${String(e && e.message || e).slice(0, 120)}`)); } catch (e) { noteError("diag/report:reportError:L24", e); }
        return;
    }
    if (now - (_errLast.get(ctx) || -1e9) < 600) return;
    _errLast.set(ctx, now);
    for (const p of server.world.getAllPlayers()) {
        try { p.sendMessage(tr(p, `§c[BMH]§r エラーが発生しました: ${ctx} (詳細はコンテンツログ)`, `§c[BMH]§r An error occurred: ${ctx} (see the content log for details)`)); } catch (e) { noteError("diag/report:reportError:L30", e); }
    }
}
