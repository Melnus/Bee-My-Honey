import { world } from "@minecraft/server";
import { rvbApi } from "./rvb-bridge.js";
import { getPriceLevel } from "./price-level.js";
import { getItemBasePriceExact } from "./village-pricing.js";
import { getPolicyParam } from "./policy.js";
import { getEntityAccount, saveEntityAccount } from "./account.js";
import { loadCore, saveCore } from "./core-registry.js";
import { buyForEntity, isTradable, exchangeTree } from "./exchange.js";
import { PRICING_RECIPES } from "../data/pricing-recipes-data.js";
import { noteError } from "../diag/errors.js";

// ==========================================
// 保有施設(0.7.0)/ Holdings
// ------------------------------------------
// 0.7.13 から「権利」のモデル(設計: dev/building-rights-sketch.md)。会社コアで取るのは建物そのものではなく建物の「権利」。
//   1. 権利を取る(startBuild: 権利の値段を払う。phase "building")
//   2. 骨ブロックで座標を確定すると、その場で台座が建つ(資材はこの時に払う: payBoneBuild)
//   3. 台座から3日後に建物が完成する(estates/estates.js の finishStagedBuild)。完成した登録を見つけて、phase が "built" になる
//   4. 完成してから、ラインを組んで稼働する。実物の建物がない保有施設は、生産もラインも始まらない
// 以下は 0.7.0 からの説明(権利のモデルの前の形)。
//   core.holdings = { [kind]: { phase: "building"|"built", startDay, doneDay, paid, got: {itemId:n}, line: null | {itemId, since, activeDay, lastDay} } }
// 資材は「確保」方式: 会社の在庫(core.stock)に置いたまま、施設に割り当てる(got)。在庫から売れるのは「在庫 − 確保分」。
// 確保分は、物理的に建てた時(骨ブロックの建築)にだけ消費する。建設を中止すると、その施設の確保分は失効(在庫から消える)。
// 資金 = 一般建材以外の素材(エンジンの価格 × 価格水準) × (1 + 用途の価値)。評価額 = 全素材 × 価格水準 × (1 + 用途の価値)。
// 値は初期値(作者の指示: 初期値で進める)。係数は HOLDING_KINDS を直す。
// ==========================================
export const HOLDING_KINDS = ["warehouse", "greenhouse", "mine", "woodshop", "port"];
export const BUILD_DAYS = 3;       // 工期(ゲーム内の日。1日 = 実時間20分)
export const LINE_START_DAYS = 3;  // ライン選択から稼働まで
export const LINE_SWITCH_DAYS = 7; // ライン切り替え中の停止
export const WAGE_BASE = 20;       // 生産の基準賃金(ベース単位/日)。派遣の賃金の基準と同じ
export const ANY_LOG = "#log";     // 「原木ならどの木でも」の印

// 要求する一般建材(中ジャンル: 原木・板材・土石)。建物の素材表を畳んだ値(鉱山・港は仮)。
// moneyBase: 一般建材以外の素材のエンジン基準価格の合計(金払い)。use: 用途の価値(評価額への上乗せ)。
export const HOLDING_KINDS_DATA = {
  warehouse: {
    ja: "汎用倉庫", en: "General Warehouse", use: 0.10, moneyBase: 270.3, custom: "custom:warehouse",
    goods: { "minecraft:blackstone": 347, "minecraft:andesite": 661, "minecraft:granite": 441, "minecraft:glass": 108, [ANY_LOG]: 135 },
    groups: ["cooked", "dishes", "mob", "household", "functional", "tools", "redstone", "tools4", "armor4", "otherarms"]
  },
  greenhouse: {
    ja: "グリーンハウス", en: "Greenhouse", use: 0.25, moneyBase: 651.6, custom: "custom:greenhouse",
    goods: { "minecraft:andesite": 235, "minecraft:dirt": 218, "minecraft:glass": 971, "minecraft:mud": 48, [ANY_LOG]: 728 },
    groups: ["produce", "meat", "dairy", "crops", "seeds", "flowers"]
  },
  mine: {
    ja: "鉱山", en: "Mine", use: 0.35, moneyBase: 54.6, custom: "custom:mine",
    goods: { "minecraft:cobblestone": 64, "minecraft:stone": 28, [ANY_LOG]: 69 },
    groups: ["minerals", "stone", "gems"]
  },
  woodshop: {
    ja: "木工所", en: "Woodshop", use: 0.20, moneyBase: 578.2, custom: "custom:woodshop",
    goods: { "minecraft:dirt": 81, "minecraft:cobbled_deepslate": 33, "minecraft:granite": 686, "minecraft:andesite": 50, [ANY_LOG]: 524 },
    groups: ["logs", "planks", "saplings"]
  },
  port: {
    ja: "港", en: "Port", use: 0.30, moneyBase: 279.8, custom: "custom:port",
    goods: { "minecraft:dirt": 8, "minecraft:cobbled_deepslate": 28, [ANY_LOG]: 8 },
    groups: ["seafood"]
  }
};

const today = () => world.getDay();
const isLog = (id) => /^minecraft:[a-z_]+_log$/.test(id) && isTradable(id);

// ---------- 値段 ----------
export function priceOf(kind) {
  const d = HOLDING_KINDS_DATA[kind];
  const level = getPriceLevel();
  let goodsBase = 0;
  for (const [id, n] of Object.entries(d.goods)) goodsBase += getItemBasePriceExact(id === ANY_LOG ? "minecraft:oak_log" : id) * n;
  const cash = Math.round(d.moneyBase * level * (1 + d.use));
  const value = Math.round((d.moneyBase + goodsBase) * level * (1 + d.use));
  return { cash, value, goodsValue: Math.round(goodsBase * level), goodsKinds: Object.keys(d.goods).length, goodsTotal: Object.values(d.goods).reduce((a, n) => a + n, 0) };
}

// ---------- 確保 ----------
export function holdingsOf(core) { return core.holdings ?? {}; }
export function reservedOf(core) {
  const out = {};
  for (const h of Object.values(core.holdings ?? {})) for (const [id, n] of Object.entries(h.got ?? {})) out[id] = (out[id] ?? 0) + n;
  return out;
}
export const sellable = (core, itemId) => Math.max(0, (core.stock?.[itemId] ?? 0) - (reservedOf(core)[itemId] ?? 0));

const gotOf = (h, id) => (id === ANY_LOG ? Object.entries(h.got ?? {}).filter(([k]) => isLog(k)).reduce((a, [, n]) => a + n, 0) : (h.got?.[id] ?? 0));
export function progress(core, kind) {
  const h = core.holdings?.[kind];
  const need = HOLDING_KINDS_DATA[kind].goods;
  let have = 0, total = 0;
  const missing = {};
  if (h?.physical) return { have: Object.values(need).reduce((a, n) => a + n, 0), total: Object.values(need).reduce((a, n) => a + n, 0), missing, complete: true }; // 物理的に建てた(資材は払い出し済み)
  for (const [id, n] of Object.entries(need)) {
    const g = Math.min(n, h ? gotOf(h, id) : 0);
    have += g; total += n;
    if (n - g > 0) missing[id] = n - g;
  }
  return { have, total, missing, complete: have >= total };
}

// 在庫から確保する。戻り値: 確保した個数
export function reserveFromStock(core, kind) {
  const h = core.holdings?.[kind];
  if (!h) return 0;
  h.got ??= {};
  let moved = 0;
  const { missing } = progress(core, kind);
  for (const [id, lack] of Object.entries(missing)) {
    let left = lack;
    const candidates = id === ANY_LOG ? Object.keys(core.stock ?? {}).filter(isLog) : [id];
    for (const c of candidates) {
      if (left <= 0) break;
      const take = Math.min(left, sellable(core, c));
      if (take > 0) { h.got[c] = (h.got[c] ?? 0) + take; left -= take; moved += take; }
    }
  }
  return moved;
}

// 不足分を取引所で買い(会社の資金から)、在庫に入れて確保する。戻り値: { bought, spent }
export function buyMissing(core, kind) {
  const { missing } = progress(core, kind);
  let bought = 0, spent = 0;
  core.stock ??= {};
  for (const [id, lack] of Object.entries(missing)) {
    const itemId = id === ANY_LOG ? "minecraft:oak_log" : id;
    // まず在庫から確保できる分は確保してから、残りを買う
    const free = id === ANY_LOG
      ? Object.keys(core.stock).filter(isLog).reduce((a, c) => a + sellable(core, c), 0)
      : sellable(core, id);
    const need = Math.max(0, lack - free);
    if (need <= 0 || !isTradable(itemId)) continue;
    const r = buyForEntity({ entityId: core.id, itemId, qty: need, maxUnitPrice: Infinity, allowHrmhrm: true });
    if (r.qty > 0) { core.stock[itemId] = (core.stock[itemId] ?? 0) + r.qty; bought += r.qty; spent += r.spent; }
  }
  reserveFromStock(core, kind);
  return { bought, spent };
}

// ---------- 取り寄せ ----------
// 取引所に品がない時、割高(基準価格 × 掛率 × special_order_markup)でお金で取り寄せる。代金は会社の口座から消える(HRMHRMの手数料扱い)。
// 取引所の出品を先に買う(buyMissing)のほうが安いので、取り寄せは「残りをお金で解決する」手段。
function lackAfterStock(core, kind) {
  const { missing } = progress(core, kind);
  const out = {};
  const logFree = Object.keys(core.stock ?? {}).filter(isLog).reduce((a, c) => a + sellable(core, c), 0);
  for (const [id, lack] of Object.entries(missing)) {
    const free = id === ANY_LOG ? logFree : sellable(core, id);
    const need = Math.max(0, lack - free);
    if (need > 0) out[id] = need;
  }
  return out;
}
const orderUnit = (id) => getItemBasePriceExact(id === ANY_LOG ? "minecraft:oak_log" : id) * getPriceLevel() * getPolicyParam("special_order_markup");
export function specialOrderQuote(core, kind) {
  const lack = lackAfterStock(core, kind);
  let cost = 0, qty = 0;
  for (const [id, n] of Object.entries(lack)) { const u = orderUnit(id); if (u > 0) { cost += u * n; qty += n; } }
  return { cost: Math.ceil(cost), qty, lack };
}
export function specialOrder(core, kind) {
  const acct = getEntityAccount(core.id);
  if (!acct || !core.holdings?.[kind]) return { ok: false, reason: "no_account", bought: 0, spent: 0 };
  reserveFromStock(core, kind);
  const lack = lackAfterStock(core, kind);
  core.stock ??= {};
  let bought = 0, spent = 0;
  for (const [id, n] of Object.entries(lack)) {
    const u = orderUnit(id);
    if (!(u > 0)) continue;
    const q = Math.min(n, Math.floor((acct.cash - spent) / u));
    if (q < 1) continue;
    const itemId = id === ANY_LOG ? "minecraft:oak_log" : id;
    core.stock[itemId] = (core.stock[itemId] ?? 0) + q;
    bought += q; spent += u * q;
  }
  spent = Math.ceil(spent);
  if (spent > 0) { acct.cash -= spent; acct.specialOrderExpense = (acct.specialOrderExpense ?? 0) + spent; saveEntityAccount(acct); }
  reserveFromStock(core, kind);
  return { ok: bought > 0, reason: bought > 0 ? "" : "insufficient_funds", bought, spent };
}

// ---------- 建てる・中止 ----------
export function startBuild(core, kind) {
  if (!HOLDING_KINDS_DATA[kind]) return { ok: false, reason: "bad_kind" };
  if (core.kind !== "company") return { ok: false, reason: "not_company" };
  if (core.holdings?.[kind]) return { ok: false, reason: "exists" };
  const acct = getEntityAccount(core.id);
  if (!acct) return { ok: false, reason: "no_account" };
  const { cash } = priceOf(kind);
  if (acct.cash < cash) return { ok: false, reason: "insufficient_funds", need: cash };
  acct.cash -= cash;
  acct.holdingsInvest = (acct.holdingsInvest ?? 0) + cash;
  saveEntityAccount(acct);
  core.holdings ??= {};
  core.holdings[kind] = { phase: "building", startDay: today(), paid: cash, got: {}, line: null }; // 権利。完成日は、骨ブロックで台座が建ってから決まる(estate.doneDay)
  reserveFromStock(core, kind); // 在庫に使える建材があれば、そのまま確保する
  return { ok: true, cash };
}

// 建設を中止: 払った資金の一部が返り、確保した資材は失効する(在庫から消える)。
export function cancelBuild(core, kind) {
  const h = core.holdings?.[kind];
  if (!h || h.phase !== "building") return { ok: false, reason: "not_building" };
  if (h.physical) return { ok: false, reason: "physical" }; // 台座を建てたあとは、中止できない(壊して権利に戻す)
  const refund = Math.round(h.paid * getPolicyParam("holding_cancel_refund"));
  const acct = getEntityAccount(core.id);
  if (acct) { acct.cash += refund; saveEntityAccount(acct); }
  for (const [id, n] of Object.entries(h.got ?? {})) {
    core.stock[id] = Math.max(0, (core.stock[id] ?? 0) - n);
    if (!(core.stock[id] > 0)) delete core.stock[id];
  }
  delete core.holdings[kind];
  return { ok: true, refund };
}

// 実物の建物の状態に合わせて、施設の phase を直す。表示・週の締めの前に呼ぶ。変更があれば true。
//   建物が完成した → built(ラインがあれば、完成した日から稼働の数え直し)
//   建てた建物が壊された/破棄された → 払った資材は戻らない。権利は残り、建て直せる(building に戻る。稼働は止まる)
export function refreshPhases(core, day = today()) {
  let changed = false;
  for (const [kind, h] of Object.entries(core.holdings ?? {})) {
    const done = buildingDone(core, kind);
    if (h.phase === "building" && done) {
      h.phase = "built"; h.builtDay = day; changed = true;
      if (h.line) h.line.lastDay = Math.max(h.line.lastDay ?? 0, day);
    } else if (h.phase === "built" && !done && h.physical) {
      // 完成していた建物がなくなった
      h.phase = "building"; h.physical = false; h.physicalReq = null; h.got = {}; h.consumed = null; changed = true;
      if (h.line) h.line.lastDay = day;
    } else if (h.phase === "building" && h.physical && !estateOf(core, kind) && Date.now() - (h.physicalAt ?? 0) > 600000) {
      // 台座の段階で壊された
      h.physical = false; h.physicalReq = null; h.got = {}; h.consumed = null; changed = true;
    }
  }
  return changed;
}

// ---------- 生産ライン ----------
export function groupsOf(kind) {
  const keys = HOLDING_KINDS_DATA[kind].groups;
  const out = [];
  for (const cat of exchangeTree()) for (const g of cat.groups) if (keys.includes(g.key)) out.push({ key: g.key, ja: g.ja, en: g.en, items: g.items.map(([short, ja]) => ({ itemId: short.split("#")[0].includes(":") ? short : "minecraft:" + short, ja })).filter((x) => isTradable(x.itemId)) });
  return out;
}

// ---------- 実物の建物(権利に対応する不動産の登録) ----------
// 会社の権利に対応する建物の登録: 同じ種類で、tag がこの会社のもの。破棄されたもの・建築に失敗したものは数えない。
// stage が無い登録(0.7.8 以前に建てたもの)は、完成済みとして扱う。
export function estateOf(core, kind) {
  let list;
  try { list = rvbApi()?.estates.list() ?? []; } catch (e) { noteError("economy/holdings:estateOf", e); return null; }
  const custom = HOLDING_KINDS_DATA[kind].custom;
  const mine = list.filter((e) => e && e.customId === custom && e.tag === core.id && e.status !== "destroyed" && !(e.buildFailed > 0));
  return mine.find((e) => !e.stage || e.stage === "done") ?? mine[0] ?? null;
}
export const buildingDone = (core, kind) => { const e = estateOf(core, kind); return !!e && (!e.stage || e.stage === "done"); };
// 台座まで建った(完成待ち)の登録の完成日。なければ null
export const buildingDoneDay = (core, kind) => { const e = estateOf(core, kind); return e && e.stage === "base" ? (e.doneDay ?? null) : null; };

// 物理建築のボーナス(不動産の一覧から読む。無ければ 0)。鉱山・港は共有の施設が世界に1つでもあれば効く。
// 破棄された登録(status "destroyed")と建築に失敗した登録は数えない。
export function physicalBonus(core, kind) {
  let list;
  try { list = rvbApi()?.estates.list() ?? []; } catch (e) { noteError("economy/holdings:physicalBonus:L232", e); return 0; }
  const custom = HOLDING_KINDS_DATA[kind].custom;
  const shared = kind === "mine" || kind === "port";
  const hit = list.some((e) => e && e.customId === custom && !(e.buildFailed > 0) && e.status !== "destroyed" && (shared || e.tag === core.id));
  return hit ? getPolicyParam("holding_physical_bonus") : 0;
}

export function outputPerDay(core, kind, itemId) {
  const price = Math.max(getItemBasePriceExact(itemId), 0.001);
  const value = WAGE_BASE * getPolicyParam("dispatch_output_ratio") * (1 + physicalBonus(core, kind));
  return Math.max(1, Math.floor(value / price)); // 高い品でも最低1個/日
}

// 加工品の1個あたりの原料(レシピの材料。素材の種類ごと)。採集品・レシピ無しは空。入れ子の加工(中間素材)は、その材料まで辿る。
function addInputs(out, node, qty, depth = 0) {
  if (!node || depth > 4) return;
  if (node.kind === "item" || node.kind === "gather") { if (node.itemId) out[node.itemId] = (out[node.itemId] ?? 0) + qty; return; }
  if (node.kind === "craft") for (const ing of node.ingredients) addInputs(out, ing.node, (qty * ing.qty) / (node.yield ?? 1), depth + 1);
  else if (node.kind === "smelt") addInputs(out, node.ingredient.node, qty * node.ingredient.qty, depth + 1);
}
export function recipeInputs(itemId) {
  const node = PRICING_RECIPES[itemId];
  if (!node || (node.kind !== "craft" && node.kind !== "smelt")) return [];
  const out = {};
  addInputs(out, node, 1);
  delete out[itemId];
  return Object.entries(out).map(([k, perUnit]) => ({ itemId: k, perUnit }));
}

export function chooseLine(core, kind, itemId) {
  const h = core.holdings?.[kind];
  if (!h || h.phase !== "built" || !buildingDone(core, kind)) return { ok: false, reason: "not_built" };
  const ok = groupsOf(kind).some((g) => g.items.some((i) => i.itemId === itemId));
  if (!ok) return { ok: false, reason: "bad_item" };
  const d = today();
  if (!h.line) { h.line = { itemId, since: d, activeDay: d + LINE_START_DAYS, lastDay: d + LINE_START_DAYS }; return { ok: true, cost: 0, activeDay: h.line.activeDay }; }
  if (h.line.itemId === itemId) return { ok: false, reason: "same" };
  const cost = switchCost(kind);
  const acct = getEntityAccount(core.id);
  if (!acct || acct.cash < cost) return { ok: false, reason: "insufficient_funds", need: cost };
  acct.cash -= cost; acct.holdingsInvest = (acct.holdingsInvest ?? 0) + cost; saveEntityAccount(acct);
  h.line = { itemId, since: d, activeDay: d + LINE_SWITCH_DAYS, lastDay: d + LINE_SWITCH_DAYS };
  return { ok: true, cost, activeDay: h.line.activeDay };
}
export const switchCost = (kind) => Math.round(priceOf(kind).value * getPolicyParam("holding_switch_cost_ratio"));

// 週の締め: 稼働中の各ラインが、前回から今日までの日数ぶん在庫へ産出する。加工品は原料を在庫(確保分を除く)から使い、足りなければ作れた分だけ。
export function produceHoldings(core, day = today()) {
  const report = [];
  for (const [kind, h] of Object.entries(core.holdings ?? {})) {
    if (h.phase !== "built" || !h.line || !buildingDone(core, kind)) continue; // 実物の建物がなければ稼働しない
    const from = Math.max(h.line.lastDay ?? 0, h.line.activeDay);
    const days = Math.min(30, day - from);
    if (!(days > 0)) continue;
    const itemId = h.line.itemId;
    let count = outputPerDay(core, kind, itemId) * days;
    for (const inp of recipeInputs(itemId)) count = Math.min(count, Math.floor(sellable(core, inp.itemId) / inp.perUnit));
    if (count > 0) {
      core.stock ??= {};
      for (const inp of recipeInputs(itemId)) {
        const use = Math.ceil(count * inp.perUnit);
        core.stock[inp.itemId] = Math.max(0, (core.stock[inp.itemId] ?? 0) - use);
        if (!(core.stock[inp.itemId] > 0)) delete core.stock[inp.itemId];
      }
      core.stock[itemId] = (core.stock[itemId] ?? 0) + count;
    }
    h.line.lastDay = day;
    report.push({ kind, itemId, count, days });
  }
  return report;
}

// ---------- 物理建築への払い出し(economy/rvb-link.js が呼ぶ) ----------
// 確保した資材を消費する(在庫から引く)。戻り値 { ok, reason?, kind?, consumed? }。req で冪等。
export function consumeForPhysical(core, custom, req) {
  const kind = HOLDING_KINDS.find((k) => HOLDING_KINDS_DATA[k].custom === custom);
  if (!kind) return { ok: false, reason: "not a company building" };
  const h = core.holdings?.[kind];
  if (!h) return { ok: false, reason: "no facility (invest first)" };
  if (h.physical) return h.physicalReq === req ? { ok: true, kind, consumed: h.consumed ?? {} } : { ok: false, reason: "already built" };
  if (!progress(core, kind).complete) return { ok: false, reason: "materials incomplete" };
  const consumed = {};
  for (const [id, n] of Object.entries(h.got ?? {})) {
    core.stock[id] = Math.max(0, (core.stock[id] ?? 0) - n);
    if (!(core.stock[id] > 0)) delete core.stock[id];
    consumed[id] = n;
  }
  h.got = {}; h.consumed = consumed; h.physical = true; h.physicalReq = req; h.physicalAt = Date.now();
  return { ok: true, kind, consumed };
}

// ---------- 骨ブロックで建てる ----------
// 会社コアと骨ブロックを行き来しなくていいように、骨ブロックの建築メニューから、その場で払って建てられる。
//   会社の枠(倉庫・グリーンハウス・木工所): 準備プールの建材を先に使い、足りない分は取り寄せ(割増)で会社の資金から払う。着手していなければ、着手(投資)の分も会社の資金から。
//   共有の枠(鉱山・港): 会社の権利で建てる(上と同じ払い方。完成後の持分は 村50% / 会社50%)。会社がない人や寄贈は、建てた人のお金で一式を割増で払う(villageBuildQuote。払うのは rvb-link.js の payVillageBuild。即時に建つ)。
export const isSharedKind = (kind) => kind === "mine" || kind === "port";
export const kindOfCustom = (custom) => HOLDING_KINDS.find((k) => HOLDING_KINDS_DATA[k].custom === custom) ?? null;
export function boneBuildQuote(core, kind) {
  const started = !!core.holdings?.[kind];
  const start = started ? 0 : priceOf(kind).cash;
  const order = specialOrderQuote(core, kind).cost;
  return { started, start, order, total: start + order, cash: getEntityAccount(core.id)?.cash ?? 0 };
}
export function payBoneBuild(core, kind, req) {
  const custom = HOLDING_KINDS_DATA[kind]?.custom;
  if (!custom || core.kind !== "company") return { ok: false, reason: "not a company building" };
  // 建物が壊されて、古い physical だけが残っているときは、先に「権利のみ」へ戻す(「建築済み」と断られるのを防ぐ)。
  // 払った直後で、まだ登録ができていない建築中(10分以内)は戻さない。
  { const h = core.holdings?.[kind]; if (h?.physical && !estateOf(core, kind) && Date.now() - (h.physicalAt ?? 0) > 600000) refreshPhases(core); }
  const h0 = core.holdings?.[kind];
  if (h0?.physical) return h0.physicalReq === req ? { ok: true, kind, consumed: h0.consumed ?? {}, paid: 0 } : { ok: false, reason: "already built" };
  const acct = getEntityAccount(core.id);
  if (!acct) return { ok: false, reason: "no_account" };
  const q = boneBuildQuote(core, kind);
  if (q.total > acct.cash) return { ok: false, reason: "insufficient_funds", need: q.total };
  if (!q.started) { const r = startBuild(core, kind); if (!r.ok) return { ok: false, reason: r.reason }; }
  reserveFromStock(core, kind);
  let paid = q.start;
  if (!progress(core, kind).complete) {
    const o = specialOrder(core, kind);
    paid += o.spent;
    if (!progress(core, kind).complete) return { ok: false, reason: o.reason || "materials incomplete" };
  }
  const r = consumeForPhysical(core, custom, req);
  return r.ok ? { ...r, paid } : r;
}
// 共有の枠(鉱山・港)を、建てた人のお金で建てる値段: 一般建材も、それ以外の素材も、割増(取り寄せの単価)で一式。
export function villageBuildQuote(kind) {
  const d = HOLDING_KINDS_DATA[kind];
  if (!d || !isSharedKind(kind)) return 0;
  let cost = d.moneyBase * getPriceLevel() * getPolicyParam("special_order_markup");
  for (const [id, n] of Object.entries(d.goods)) cost += orderUnit(id) * n;
  return Math.ceil(cost);
}

// 一般の建物(村の建物・制作物など)を、建てた人のお金で建てる値段: 材料の一式を割増(取り寄せの単価)で。
// 値段のない品が1つでもあれば null(お金では建てられない)。
export function materialsMoneyQuote(mats) {
  let cost = 0;
  for (const [id, n] of Object.entries(mats ?? {})) {
    const u = orderUnit(id);
    if (!(u > 0)) return null;
    cost += u * n;
  }
  return cost > 0 ? Math.ceil(cost) : null;
}

// 建築に失敗した時の返却(同じ req は一度だけ戻す)
export function restorePhysical(core, req) {
  for (const h of Object.values(core.holdings ?? {})) {
    if (!h.physical || h.physicalReq !== req) continue;
    for (const [id, n] of Object.entries(h.consumed ?? {})) core.stock[id] = (core.stock[id] ?? 0) + n;
    h.got = h.consumed ?? {}; h.consumed = null; h.physical = false; h.physicalReq = null;
    return true;
  }
  return false;
}
