// common/forms.js — 窓 (server-ui) の共通部品(旧 estates/estates.js)
import * as server from "@minecraft/server";
import { ActionFormData } from "@minecraft/server-ui";
import { tr } from "./bi.js";
import { noteError } from "../diag/errors.js";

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
        } catch (e) { noteError("common/forms:showFormRetry:L35", e); return undefined; }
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
