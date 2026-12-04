// diag/errors-report.js — 記録したエラーをチャットで見る口(/scriptevent bmh:errors)
import { system } from "@minecraft/server";
import { errorReport, clearErrors } from "./errors.js";
import { tr, trW } from "../common/bi.js";

export function startErrorReport() {
  try {
    system.afterEvents.scriptEventReceive.subscribe((ev) => {
      if (ev.id !== "bmh:errors") return;
      const arg = (ev.message ?? "").trim();
      const T = (ja, en) => { const p = ev.sourceEntity; return p && typeof p.sendMessage === "function" ? tr(p, ja, en) : trW(ja, en); };
      const out = (m) => { const p = ev.sourceEntity; if (p && typeof p.sendMessage === "function") p.sendMessage(m); else console.warn(m); };
      if (arg === "clear") { clearErrors(); out(T("§e[BMH]§r エラーの記録を消しました", "§e[BMH]§r Error log cleared")); return; }
      const list = errorReport({ all: arg === "all", expected: arg === "expected" || arg === "all" });
      if (list.length === 0) { out(T("§a[BMH]§r 握り潰されたエラーの記録はありません", "§a[BMH]§r No swallowed errors recorded")); return; }
      out(T(`§e[BMH]§r 握り潰されたエラー(${list.length}件${arg === "all" ? "" : "、上位"}。回数の多い順。/scriptevent bmh:errors expected で想定内も表示)`, `§e[BMH]§r Swallowed errors (${list.length}${arg === "all" ? "" : ", top"}; most frequent first. /scriptevent bmh:errors expected shows expected ones too)`));
      for (const s of list) out(`§c${s.count}${T("回", "x")}§r ${s.where}\n  ${s.msg}${s.expected ? T(" §7(想定内)", " §7(expected)") : ""}`);
    });
  } catch (e) { console.warn("[BeeMyHoney] errors start: " + e); }
}
