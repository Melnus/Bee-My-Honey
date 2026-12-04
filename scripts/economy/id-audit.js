import { tr } from "../common/bi.js";
import * as mc from "@minecraft/server";
import { EXCHANGE_TREE } from "../data/exchange-items-data.js";
import * as RECIPES from "../data/pricing-recipes-data.js";
import * as MARKET from "../data/market-data.js";
import * as MAIL from "../data/mail-order-data.js";
import * as MOB from "../data/mob-trade-data.js";
import * as CATALOG from "../data/item-catalog.js";
import * as FOOD from "../data/food-data.js";
import * as PRICEDATA from "../data/village-pricing-data.js";
import * as LABOR from "../data/labor-data.js";
import * as TRADE from "../data/trade-license-data.js";
import { BUILDING_ITEMS } from "../data/building-items-data.js";
import { VANILLA_ITEM_IDS } from "../data/vanilla-ids-data.js";
import { autoRecipe, isAutoExcluded } from "../data/vanilla-auto.js";
import { noteError } from "../diag/errors.js";

// ==========================================
// アイテムIDの検品 / Item ID Audit  (1.26.50 以降の厳格化への備え)
// ------------------------------------------
// BMH が使うアイテムIDを、ゲームが知っているIDと突き合わせる。取引所(取引リスト・値付けのレシピ・バルク相場・通販・動物交易・
// 食品・建材・労働・職能ライセンス)と、自動レシピ(data/vanilla-auto.js)が参照するIDの全部が対象。
//   ・「minecraft:」が付いていない(名前空間なし) → noNs
//   ・ゲームに存在しない(綴りの間違い・更新で消えた品) → bad
// 実行: /scriptevent bmh:itemcheck  (結果を本人にだけ送る。全件はコンソールにも出す)。起動時にも1回、問題があれば警告を出す。
// 検算(dev/check/check_item_ids.mjs)は、同じ関数に「公式のID一覧」を渡して全件を確かめる。
// ==========================================
const RE_ID = /^[a-z0-9_.-]+:[a-z0-9_./-]+(#.*)?$/;
const SOURCES = { recipes: RECIPES, market: MARKET, mail: MAIL, mob: MOB, catalog: CATALOG, food: FOOD, pricing: PRICEDATA, labor: { ...LABOR, LABOR_BIOME_NAMES: undefined }, trade: TRADE };
const ID_FIELDS = new Set(["itemId", "id", "outputId", "item"]);
// アイテムではない疑似ID(入手ペースの共通キー・採集の種類・バイオーム名・エンチャント本の種類キー)
const PSEUDO = /^(minecraft:(music_disc|wool|nether|nether_wastes|deep_ocean|the_end)$|enchanted_book:|honey_harvest$|lava_source$)/;

function walk(value, from, out, seen = new Set(), depth = 0) {
  if (depth > 12 || value === null || value === undefined) return;
  if (typeof value === "string") { if (RE_ID.test(value)) out.push({ id: value.split("#")[0], from }); return; }
  if (typeof value !== "object" || seen.has(value)) return;
  seen.add(value);
  if (value instanceof Set || Array.isArray(value)) { for (const v of value) walk(v, from, out, seen, depth + 1); return; }
  if (value instanceof Map) { for (const [k, v] of value) { walk(k, from, out, seen, depth + 1); walk(v, from, out, seen, depth + 1); } return; }
  for (const [k, v] of Object.entries(value)) {
    if (RE_ID.test(k)) out.push({ id: k.split("#")[0], from });
    if (ID_FIELDS.has(k) && typeof v === "string" && /^[a-z0-9_]+$/.test(v) && k !== "id") out.push({ id: v, from, noNs: true }); // itemId: "oak_log" のような名前空間なし
    walk(v, from, out, seen, depth + 1);
  }
}

// 使っているIDを集める。戻り値: [{ id, from, noNs? }]
export function collectItemIds() {
  const out = [];
  for (const [name, mod] of Object.entries(SOURCES)) walk(mod, name, out);
  for (const c of EXCHANGE_TREE) for (const gr of c.groups) for (const [s] of gr.items) { if (!s.includes("#")) out.push({ id: s.includes(":") ? s : "minecraft:" + s, from: "exchange:" + gr.key }); }
  for (const [s] of BUILDING_ITEMS) out.push({ id: "minecraft:" + s, from: "building" });
  for (const s of VANILLA_ITEM_IDS) { const id = "minecraft:" + s; if (isAutoExcluded(id)) continue; const node = autoRecipe(id); if (node) walk(node, "auto:" + s, out); }
  return out;
}

// validator(id) → ゲームに存在するか。戻り値: { checked, bad: [{id, from}], noNs: [{id, from}] }
export function auditItemIds(validator) {
  const seen = new Map();
  const noNs = [];
  for (const e of collectItemIds()) {
    if (PSEUDO.test(e.id)) continue;
    if (e.noNs) { noNs.push({ id: e.id, from: e.from }); continue; }
    if (!seen.has(e.id)) seen.set(e.id, e.from);
  }
  const bad = [];
  for (const [id, from] of seen) if (!validator(id)) bad.push({ id, from });
  return { checked: seen.size, bad, noNs };
}

// 実行中のゲームでの検査: ItemTypes / BlockTypes に、そのIDがあるか。
export function gameValidator() {
  let known = null;
  try { known = new Set((mc.ItemTypes?.getAll?.() ?? []).map((t) => t.id)); } catch (e) { noteError("economy/id-audit:itemTypes", e); }
  return (id) => {
    if (known && known.size) return known.has(id) || !!safeBlock(id);
    return !!safeItem(id) || !!safeBlock(id);
  };
}
const safeItem = (id) => { try { return mc.ItemTypes?.get?.(id); } catch { return null; } };
const safeBlock = (id) => { try { return mc.BlockTypes?.get?.(id); } catch { return null; } };

function report(player) {
  const r = auditItemIds(gameValidator());
  const say = (m) => { try { player?.sendMessage(m); } catch (e) { noteError("economy/id-audit:say", e); } };
  const T = (ja, en) => tr(player, ja, en);
  say(T(`§e[BMH ID検品]§r ${r.checked}件を確認 / 存在しないID ${r.bad.length}件 / 名前空間なし ${r.noNs.length}件`, `§e[BMH ID audit]§r Checked ${r.checked} / unknown IDs ${r.bad.length} / missing namespace ${r.noNs.length}`));
  for (const b of r.bad.slice(0, 15)) say(`  §c${T("不明", "Unknown")}§r ${b.id}  <- ${b.from}`);
  for (const b of r.noNs.slice(0, 10)) say(`  §6${T("名前空間なし", "No namespace")}§r ${b.id}  <- ${b.from}`);
  if (r.bad.length > 15 || r.noNs.length > 10) say(T("  (全件はコンソールの警告に出しました)", "  (The full list is in the console warnings)"));
  if (r.bad.length || r.noNs.length) console.warn("[BeeMyHoney] item-id audit: " + JSON.stringify(r));
  return r;
}

export function startIdAudit() {
  mc.system.afterEvents.scriptEventReceive.subscribe((ev) => {
    if (ev.id !== "bmh:itemcheck" || ev.sourceEntity?.typeId !== "minecraft:player") return;
    try { report(ev.sourceEntity); } catch (e) { noteError("economy/id-audit:itemcheck", e); }
  });
  // 起動時に1回。問題があるときだけ、警告を出す
  mc.system.runTimeout(() => {
    try { const r = auditItemIds(gameValidator()); if (r.bad.length || r.noNs.length) console.warn(`[BeeMyHoney] item-id audit: unknown ${r.bad.length}, no-namespace ${r.noNs.length}: ` + r.bad.slice(0, 20).map((b) => b.id).join(", ")); }
    catch (e) { noteError("economy/id-audit:startup", e); }
  }, 600);
}
