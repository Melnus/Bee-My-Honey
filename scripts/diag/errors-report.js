// diag/errors-report.js — 記録したエラーをチャットで見る口(/scriptevent bmh:errors)
import { system } from "@minecraft/server";
import { errorReport, clearErrors } from "./errors.js";

export function startErrorReport() {
  try {
    system.afterEvents.scriptEventReceive.subscribe((ev) => {
      if (ev.id !== "bmh:errors") return;
      const arg = (ev.message ?? "").trim();
      const out = (m) => { const p = ev.sourceEntity; if (p && typeof p.sendMessage === "function") p.sendMessage(m); else console.warn(m); };
      if (arg === "clear") { clearErrors(); out("§e[BMH]§r エラーの記録を消しました"); return; }
      const list = errorReport({ all: arg === "all", expected: arg === "expected" || arg === "all" });
      if (list.length === 0) { out("§a[BMH]§r 握り潰されたエラーの記録はありません"); return; }
      out(`§e[BMH]§r 握り潰されたエラー(${list.length}件${arg === "all" ? "" : "、上位"}。回数の多い順。/scriptevent bmh:errors expected で想定内も表示)`);
      for (const s of list) out(`§c${s.count}回§r ${s.where}\n  ${s.msg}${s.expected ? " §7(想定内)" : ""}`);
    });
  } catch (e) { console.warn("[BeeMyHoney] errors start: " + e); }
}
