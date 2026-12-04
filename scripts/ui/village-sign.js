import { tr } from "../common/bi.js";
import { world, system } from "@minecraft/server";
import { rvbApi } from "../economy/rvb-bridge.js";
import { matchVillage } from "../economy/rvb-bridge.js";
import { listCores } from "../economy/core-registry.js";
import { openVillageQuests } from "./labor-menu.js";
import { noteError } from "../diag/errors.js";
import { whCache } from "../villages/villages.js";
import { signReport } from "../villages/warehouse.js";

// ==========================================
// 村の倉庫の「クエスト」看板 / Village Quest Sign
// ------------------------------------------
// 倉庫の壁の看板4枚のうち下右の1枚。タップすると、その村の依頼の画面(受注できる数・単価)が開く。
// 看板の位置は村・不動産側(villages.questSignAt)が知っている。この村に対応する鐘のコア(village)を探して、BMH の依頼画面に渡す。
// ==========================================
export function startVillageSign() {
  // /scriptevent bmh:signs — 近くの村の掲示板の看板が、期待どおりの位置にあるかを見る(読むだけ)
  try {
    system.afterEvents.scriptEventReceive.subscribe((ev) => {
      if (ev.id !== "bmh:signs") return;
      const p = ev.sourceEntity;
      if (!p || typeof p.sendMessage !== "function") return;
      let n = 0;
      for (const rec of whCache.values()) {
        if (rec.dim !== p.dimension.id || !rec.house) continue;
        if (Math.hypot(rec.house.ox - p.location.x, rec.house.oz - p.location.z) > 96) continue;
        n++;
        p.sendMessage(tr(p, `§e[BMH 看板]§r 村 ${rec.name ?? ""} (${rec.house.ox},${rec.house.oy},${rec.house.oz})`, `§e[BMH Signs]§r Village ${rec.name ?? ""} (${rec.house.ox},${rec.house.oy},${rec.house.oz})`));
        for (const line of signReport(p.dimension, rec, p)) p.sendMessage("  " + line);
      }
      if (!n) p.sendMessage(tr(p, "§e[BMH 看板]§r 96マス以内に、建物のある村の倉庫が見つかりません", "§e[BMH Signs]§r No village warehouse with a building was found within 96 blocks"));
    });
  } catch (e) { noteError("ui/village-sign:signs", e); }
  try {
    world.beforeEvents.playerInteractWithBlock.subscribe((ev) => {
      if (!ev.isFirstEvent) return;
      const { player, block } = ev;
      if (!block || !block.typeId.includes("sign")) return;
      const v = rvbApi()?.villages?.questSignAt?.(block.dimension.id, block.location);
      if (!v) return;
      ev.cancel = true; // 看板の書き換え画面は開かない
      system.run(() => {
        try {
          const core = listCores("village").find((c) => !c.dissolving && c.dimId === block.dimension.id && matchVillage(c, [v]));
          if (!core) { player.sendMessage(tr(player, "§7この村はまだコアに結び付いていません(鐘のコアを置くと、依頼が出ます)", "§7This village is not linked to a core yet (place a bell core and requests will appear)")); return; }
          openVillageQuests(player, core.id);
        } catch (e) { noteError("ui/village-sign:open", e); }
      });
    });
  } catch (e) { noteError("ui/village-sign:startVillageSign", e); }
}
