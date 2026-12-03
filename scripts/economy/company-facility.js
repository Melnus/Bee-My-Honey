import { registerFacilityProvider, FACILITIES, GENRE_NAMES, FACILITY_GENRES } from "./facility.js";
import { coreName } from "../i18n/names.js";
import { itemLabel } from "./item-names.js";
import { getItemBasePriceExact } from "./village-pricing.js";
import { getPriceLevel } from "./price-level.js";
import { getPolicyParam } from "./policy.js";
import { loadCore, saveCore, listCores } from "./core-registry.js";
import { coreNamePair } from "../i18n/names.js";
import { shipToExchange, entityShippingEnabled } from "./exchange.js";
import { reservedOf, refreshPhases, produceHoldings, buildingDone } from "./holdings.js";

// ==========================================
// 会社の施設(派遣先)・在庫・契約 / Company Facilities  (dev/corporate-template-spec.md 第15章)
// ------------------------------------------
// 会社が保有施設(economy/holdings.js)を建てて、生産ラインを選ぶと、その施設がオーナーズクラブの派遣先に並ぶ。
//   汎用倉庫 / グリーンハウス / 木工所 / 鉱山 / 港(5施設すべて)。
//   派遣された村人の賃金は、その施設のライン(選んだ品)の産出になる。産出量 = 賃金 × 日数 × 産出係数 ÷ 品の基準価格(最低1個)。
//   施設ID: co:<会社ID>:<種類> / 出力先(sink): { type: "stock" } = 会社の在庫(core.stock)
// 以前の仮想施設(co:<会社ID>:farm|mine|factory)は、派遣先には並ばない。派遣中だったものだけ、終わるまで残す(産出は従来の表)。
// 在庫は、週の締めで保持数を超えた分を取引所へ出品する。
// 契約管理: 自社の施設に送られた派遣の、進行中(core.contracts)と最近の結果(core.contractLog)。
// 会社が解散すると施設は消える。契約中だった履歴書は、回収の時に「施設が閉鎖されていた」扱いになる(産出は届かない)。
// ==========================================
// 貴金属(金・ダイヤ・エメラルド)は、以前の仮想施設からは産出しない(消費する側だけ。産出させると皆それだけをやって崩壊するため)。
// 供給源は HRMHRM の鉱山と、プレイヤーが自力で掘って納品する分だけ。(2026-10-18 のメモで決定)
export const PRECIOUS_ITEM_IDS = ["minecraft:raw_gold", "minecraft:gold_ingot", "minecraft:diamond", "minecraft:emerald"];
export const CONTRACTS_KEEP = 50;
export const CONTRACT_LOG_KEEP = 10;
const OPERATOR_LIST_MAX = 30;
const ID_RE = /^co:([A-Z0-9]{6}):(warehouse|greenhouse|woodshop|mine|port|farm|factory|chores)$/;
const LEGACY_GENRES = new Set(["farm", "factory"]); // 以前の仮想施設(farm / factory)。mine は保有施設の鉱山と同じ名前なので、あれば保有施設を見る
const DISPATCH_KINDS = ["warehouse", "greenhouse", "woodshop", "mine", "port"];

export const companyFacilityId = (coreId, genre) => `co:${coreId}:${genre}`;

// 保有施設(建築が終わって、ラインを選んだもの)を、派遣先の施設にする。なければ null。
function buildHolding(core, kind) {
  const h = core.holdings?.[kind];
  if (!h || h.phase !== "built" || !h.line?.itemId || !buildingDone(core, kind)) return null; // 実物の建物が完成していること
  const g = GENRE_NAMES[kind];
  return {
    id: companyFacilityId(core.id, kind), genre: kind,
    operator: { type: "company", id: core.id },
    sink: { type: "stock", coreId: core.id },
    name: { ja: `${coreName(core, "ja")} ${g.ja}(${itemLabel(h.line.itemId, "ja")})`, en: `${coreName(core, "en")} ${g.en} (${itemLabel(h.line.itemId, "en")})` },
    output: [{ itemId: h.line.itemId, weight: 1 }]
  };
}
// 以前の仮想施設(派遣中のものを終わらせるため、IDで引く時だけ作る)
function buildLegacy(core, genre) {
  const base = FACILITIES["hrmhrm_" + genre];
  const g = GENRE_NAMES[genre];
  return {
    id: companyFacilityId(core.id, genre), genre,
    operator: { type: "company", id: core.id },
    sink: { type: "stock", coreId: core.id },
    name: { ja: `${coreName(core, "ja")} ${g.ja}`, en: `${coreName(core, "en")} ${g.en}` },
    output: base.output.filter((e) => !PRECIOUS_ITEM_IDS.includes(e.itemId))
  };
}
// 雑用・清掃: 建物のない会社への派遣先。物は出ない(出力先なし)。
function buildChores(core) {
  const g = GENRE_NAMES.chores;
  return {
    id: companyFacilityId(core.id, "chores"), genre: "chores",
    operator: { type: "company", id: core.id },
    sink: { type: "none" },
    name: { ja: `${coreName(core, "ja")} ${g.ja}`, en: `${coreName(core, "en")} ${g.en}` },
    output: []
  };
}
// 派遣できる建物(建築が終わってラインを選んだ保有施設)がひとつもない会社だけ、雑用・清掃が並ぶ。
const hasDispatchBuilding = (core) => DISPATCH_KINDS.some((k) => buildHolding(core, k));
function build(core, genre) {
  if (genre === "chores") return buildChores(core); // 契約中に建物が建っても、その契約は雑用のまま終わる
  return LEGACY_GENRES.has(genre) ? buildLegacy(core, genre) : buildHolding(core, genre);
}

export function stockValueBase(stock) {
  let v = 0;
  for (const [itemId, n] of Object.entries(stock ?? {})) if (n > 0) v += getItemBasePriceExact(itemId) * n;
  return v;
}
export const stockValue = (stock) => stockValueBase(stock) * getPriceLevel();

registerFacilityProvider({
  get(id) {
    const m = ID_RE.exec(id);
    if (!m) return null;
    const core = loadCore(m[1]);
    return core && core.kind === "company" && !core.dissolving ? build(core, m[2]) : null;
  },

  list(genre) {
    if (genre === "chores") {
      return listCores("company")
        .filter((c) => !c.dissolving && !hasDispatchBuilding(c))
        .sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0))
        .map(buildChores)
        .slice(0, OPERATOR_LIST_MAX);
    }
    if (!DISPATCH_KINDS.includes(genre)) return []; // HRMHRM の農場・工場は、会社の側には無い
    return listCores("company")
      .filter((c) => !c.dissolving)
      .sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0))
      .map((c) => buildHolding(c, genre))
      .filter(Boolean)
      .slice(0, OPERATOR_LIST_MAX);
  },

  stock(facility) {
    if (facility.sink.type !== "stock") return null;
    return loadCore(facility.operator.id)?.stock ?? {};
  },

  withdraw(facility, itemId, count) {
    if (facility.sink.type !== "stock") return false;
    const core = loadCore(facility.operator.id);
    if (!core || core.dissolving || (core.stock?.[itemId] ?? 0) < count) return false;
    core.stock[itemId] -= count;
    return saveCore(core);
  },

  deposit(facility, itemId, count) {
    if (facility.sink.type !== "stock") return false;
    const core = loadCore(facility.operator.id);
    if (!core || core.dissolving) return false;
    core.stock ??= {};
    core.stock[itemId] = (core.stock[itemId] ?? 0) + count;
    return saveCore(core);
  },

  onDispatch(event, facility, info) {
    if (facility.operator.type !== "company") return;
    const core = loadCore(facility.operator.id);
    if (!core) return;
    core.contracts ??= [];
    core.contractLog ??= [];
    if (event === "start") {
      core.contracts = core.contracts.filter((c) => c.key !== info.key);
      core.contracts.push({ key: info.key, who: info.playerName, genre: facility.genre, days: info.days, endDay: info.endDay, itemId: info.output?.itemId, count: info.output?.count });
      if (core.contracts.length > CONTRACTS_KEEP) core.contracts.splice(0, core.contracts.length - CONTRACTS_KEEP);
    } else if (event === "end") {
      core.contracts = core.contracts.filter((c) => c.key !== info.key);
      core.contractLog.unshift({ who: info.playerName, genre: facility.genre, days: info.days, result: info.result, itemId: info.output?.itemId, count: info.output?.count });
      if (core.contractLog.length > CONTRACT_LOG_KEEP) core.contractLog.length = CONTRACT_LOG_KEEP;
    }
    saveCore(core);
  },

  // 週の締め(0.7.1): 会社が「保持数」を決めた品目だけ、保持数を超えた分を取引所へ出品する。
  // 未設定の品は売らない(在庫の上限と自動換金は撤廃)。出品できない品は在庫に残す。
  settle(accountId) {
    const core = loadCore(accountId);
    if (!core || core.kind !== "company") return null;
    // 保有施設: 工期を過ぎた施設を完成にして、稼働中のラインの産出を在庫へ入れてから、出荷する(0.7.0)
    const phased = refreshPhases(core);
    const made = produceHoldings(core);
    const r = shipSurplus(core, null);
    if (phased || made.length || Object.keys(r.listed).length) saveCore(core);
    return { cash: 0, sold: {}, listed: r.listed, produced: made };
  }
});

// 在庫から取引所へ出品する。qtyMap が null なら、保持数(core.sellKeep)を超えた分。指定があれば、その個数(在庫の範囲)。
// 出品できなかった分は在庫に戻す。core を書き換えるだけで、保存は呼び出し側。
export function shipSurplus(core, qtyMap) {
  if (!entityShippingEnabled()) return { listed: {}, unlisted: {} };
  const stock = core.stock ?? (core.stock = {});
  const want = {};
  const reserved = reservedOf(core);
  if (qtyMap) {
    for (const [id, n] of Object.entries(qtyMap)) { const q = Math.min(Math.floor(n), (stock[id] ?? 0) - (reserved[id] ?? 0)); if (q > 0) want[id] = q; }
  } else {
    // 保有施設に確保した資材は、保持数に関わらず売らない
    for (const [id, keep] of Object.entries(core.sellKeep ?? {})) { const q = (stock[id] ?? 0) - Math.max(keep, reserved[id] ?? 0); if (q > 0) want[id] = q; }
  }
  if (!Object.keys(want).length) return { listed: {}, unlisted: {} };
  for (const [id, n] of Object.entries(want)) stock[id] -= n;
  const r = shipToExchange({ entityId: core.id, kind: "company", names: coreNamePair(core), items: want, ratio: getPolicyParam("company_ship_ratio") });
  for (const [id, n] of Object.entries(r.unlisted)) stock[id] = (stock[id] ?? 0) + n;
  for (const id of Object.keys(stock)) if (!(stock[id] > 0)) delete stock[id];
  return r;
}
