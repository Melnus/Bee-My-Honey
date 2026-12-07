import { world, system } from "@minecraft/server";
import { rvbApi, rvbPresent, matchVillage } from "./rvb-bridge.js";
import { loadCore, saveCore, listCores } from "./core-registry.js";
import { getPolicyParam } from "./policy.js";
import { getPriceLevel } from "./price-level.js";
import { getItemBasePriceExact } from "./village-pricing.js";
import { getEntityAccount, saveEntityAccount } from "./account.js";
import { shipToExchange, entityShippingEnabled, isTradable } from "./exchange.js";
import { coreNamePair } from "../i18n/names.js";
import { reservedOf, restorePhysical, payBoneBuild, boneBuildQuote, villageBuildQuote, materialsMoneyQuote, kindOfCustom, isSharedKind } from "./holdings.js";
import { debitEmeralds, creditEmeralds, FLOW } from "./ledger.js";
const balanceOf = (p) => p.getDynamicProperty("acc_emeralds") ?? 0;
import { noteError } from "../diag/errors.js";
import { perfWrap } from "../diag/perf.js";

// ==========================================
// 村の建物・倉庫・鉱山・港(villages/ と estates/)との連携。口は economy/rvb-bridge.js の関数。
//   BMH → 村・不動産  villages.list / villages.take(村の倉庫からの引き出し)/ estates.list / estates.catalog
//   村・不動産 → BMH  buildPoolsDoc(準備プールを読む)/ handlePoolPay / handlePoolRefund(払い出しと返金)
// 台帳の書き込み主は BMH だけ。provider が無い(検算など)ときは、何も起きない。
// ==========================================
const warn = (m, e) => console.warn("[BeeMyHoney] rvb-link " + m + ": " + e);
const readJson = (key, fallback = null) => {
  try { const raw = world.getDynamicProperty(key); return typeof raw === "string" ? JSON.parse(raw) : fallback; } catch (e) { noteError("economy/rvb-link:readJson:L20", e); return fallback; }
};
const writeJson = (key, v) => { try { world.setDynamicProperty(key, JSON.stringify(v)); } catch (e) { warn("write " + key, e); } };
export { rvbPresent };

// ---------- 準備プールの公開(bmh:pools) ----------
const MAX_COMPANIES = 40, MAX_KINDS = 40;
export function buildPoolsDoc() {
  const companies = {};
  let n = 0;
  for (const c of listCores("company")) {
    if (n >= MAX_COMPANIES) break;
    const reserve = {};
    for (const [id, q] of Object.entries(reservedOf(c)).slice(0, MAX_KINDS)) reserve[id] = q;
    if (Object.keys(reserve).length === 0 && Object.keys(c.holdings ?? {}).length === 0) continue; // 施設のない会社は載せない
    companies[c.id] = { name: String(c.name ?? c.id).slice(0, 24), owner: c.ownerId, members: (c.members ?? []).map((m) => m.id).slice(0, 16), reserve };
    n++;
  }
  return { v: 1, companies };
}
// ---------- 払い出し(骨ブロックの建築から直接呼ばれる) ----------
// req: { req: 通し番号, player: 建てる人のID, building: カスタムID }  → { req, ok, company?, paid?, reason }
// 会社の枠: 準備プールの建材を先に使い、足りない分は取り寄せ(割増)で会社の資金から払う。同じ req の再送は二重に引かない。
export function handlePoolPay(req) {
  const reqId = req?.req;
  if (!Number.isFinite(reqId) || !req.player || !req.building) return { req: reqId ?? null, ok: false, reason: "bad request" };
  const core = listCores("company").find((c) => c.ownerId === req.player); // 社長だけが建てられる
  if (!core) return { req: reqId, ok: false, reason: "not a company president" };
  const kind = kindOfCustom(req.building);
  if (!kind) return { req: reqId, ok: false, reason: "not a company building" };
  const r = payBoneBuild(core, kind, reqId);
  saveCore(core);
  if (!r.ok) return { req: reqId, ok: false, company: core.id, reason: r.reason };
  return { req: reqId, ok: true, company: core.id, paid: r.paid ?? 0, shared: isSharedKind(kind), reason: "" };
}
// 骨ブロックのメニューに出す見積もり。会社の枠: { shared:false, company, name, started, start, order, total, cash }
// 共有の枠: { shared:true, total(お金で建てる値段) } 。社長なら加えて { company, name, started, start, order, rightsTotal(会社の権利で建てる値段), cash }
export function boneQuote(playerId, building) {
  const kind = kindOfCustom(building);
  if (!kind) return null;
  const core = listCores("company").find((c) => c.ownerId === playerId);
  if (isSharedKind(kind)) {
    const money = { shared: true, total: villageBuildQuote(kind) };
    if (!core) return money;
    const q = boneBuildQuote(core, kind);
    return { ...money, company: core.id, name: core.name ?? core.id, started: q.started, start: q.start, order: q.order, rightsTotal: q.total, cash: q.cash };
  }
  if (!core) return { shared: false, company: null };
  return { shared: false, company: core.id, name: core.name ?? core.id, ...boneBuildQuote(core, kind) };
}
// 共有の枠(鉱山・港): 建てた人のお金で払う。戻り値 { ok, paid, reason }。失敗したら payVillageRefund で戻す。
export function payVillageBuild(player, building) {
  const kind = kindOfCustom(building);
  if (!kind || !isSharedKind(kind)) return { ok: false, paid: 0, reason: "not a shared building" };
  const cost = villageBuildQuote(kind);
  if (!(cost > 0)) return { ok: false, paid: 0, reason: "no_price" };
  if (balanceOf(player) < cost) return { ok: false, paid: 0, reason: "insufficient_funds", need: cost };
  const got = debitEmeralds(player, cost, FLOW.MAIL_ORDER, { to: "骨ブロックの建築(取り寄せ)" });
  return got > 0 ? { ok: true, paid: got, reason: "" } : { ok: false, paid: 0, reason: "insufficient_funds", need: cost };
}
// 一般の建物: 材料の一式を割増で、建てた人のお金で払う。戻り値 { ok, paid, need, reason }。
export function generalBuildQuote(mats) { return materialsMoneyQuote(mats); }
export function payGeneralBuild(player, mats) {
  const cost = materialsMoneyQuote(mats);
  if (cost === null) return { ok: false, paid: 0, reason: "no_price" };
  if (balanceOf(player) < cost) return { ok: false, paid: 0, reason: "insufficient_funds", need: cost };
  const got = debitEmeralds(player, cost, FLOW.MAIL_ORDER, { to: "骨ブロックの建築(取り寄せ)" });
  return got > 0 ? { ok: true, paid: got, reason: "" } : { ok: false, paid: 0, reason: "insufficient_funds", need: cost };
}
// 整地・区画整備の費用を、建てる人のお金で払う。戻り値 { ok, paid, need?, reason }。失敗(整地ができなかった等)は payVillageRefund で戻す。
export function payLandWork(player, cost) {
  if (!(cost > 0)) return { ok: false, paid: 0, reason: "no_price" };
  if (balanceOf(player) < cost) return { ok: false, paid: 0, reason: "insufficient_funds", need: cost };
  const got = debitEmeralds(player, cost, FLOW.MAIL_ORDER, { to: "整地・区画整備" });
  return got > 0 ? { ok: true, paid: got, reason: "" } : { ok: false, paid: 0, reason: "insufficient_funds", need: cost };
}
export const landWorkLevel = () => getPriceLevel();
export function payVillageRefund(player, amount) { if (amount > 0) creditEmeralds(player, amount, FLOW.MAIL_ORDER); }
// 建築に失敗したときの返金。二度目・見つからない: 何もしない(冪等)。
export function handlePoolRefund(req) {
  if (!Number.isFinite(req?.req)) return false;
  for (const core of listCores("company")) {
    if (restorePhysical(core, req.req)) { saveCore(core); return true; }
  }
  return false;
}

// ---------- 村の倉庫 → 村のプール(蔵) ----------
// 仕様(作者, 2026-11-28): 蔵の在庫が実質的な村のプール。倉庫の建物と村の範囲のチェストは「受け入れ口」で、置いたまま一定時間(前回の週の締め以降も残っていた分)が経った品は、
// プール(core.stock)に取り込まれる。取り込んだ品は、既存の週の締め(加工・出荷・消費)の対象になる。プールへの書き込みは数字だけなので、チャンクが読み込まれていなくても困らない。
// 取り込むのは取引リストにある品だけ(取引リストに無い品・名前や付加情報のある品はチェストに残る)。蔵の上限(village_storehouse_cap)を超える分も残る。
// 取り出しは同じ tick で終わる。チャンクが読み込まれていない時は、待ち行列(DP に保存)に残して、あとで再試行する。
const QKEY = "bmh:wh_queue2";
const SEEN_KEY = "bmh:wh_seen"; // { コアID: { 品: 前回の締めで見た数 } }
const MAX_TRIES = 90; // 1回 20tick ごと → 約 30 分
const state = () => readJson(QKEY, { queue: [] });
const saveState = (s) => writeJson(QKEY, s);

// 取り込む数量: 品目ごとに、「前回も今回もあった数」(少ないほう)。取引リストに無い品は取り込まない。空き(room)が尽きたらそこまで。
export function warehouseSweepItems(stock, seen, room = Infinity) {
  const out = {};
  let left = room;
  for (const [id, n] of Object.entries(stock ?? {})) {
    if (!(left >= 1)) break;
    const q = Math.min(Math.floor(n), Math.floor(seen?.[id] ?? 0), Math.floor(left));
    if (q >= 1 && isTradable(id)) { out[id] = q; left -= q; }
  }
  return out;
}
// 鐘のコアから見る村の在庫: 村の範囲のチェスト(シュルカーは除外)の中身。提供元が無い・村が合わない場合は空。
export function villageWarehouseStock(core) {
  if (!rvbPresent() || core?.kind !== "village") return {};
  const v = matchVillage(core, rvbApi()?.villages.list() ?? []);
  const out = {};
  for (const [id, n] of Object.entries(v?.stock ?? {})) if (n >= 1) out[id] = Math.floor(n);
  return out;
}
// 寄贈者の一覧(寄り合い所に出す): この村に建った物のうち、寄贈者名のあるもの。
export function villageDonations(core) {
  if (!rvbPresent() || core?.kind !== "village") return [];
  const api = rvbApi();
  const v = matchVillage(core, api?.villages.list() ?? []);
  if (!v) return [];
  const out = [];
  for (const e of api?.estates?.list?.() ?? []) {
    if (e.village !== v.id || !e.donor || e.status === "destroyed") continue;
    out.push({ name: e.name ?? String(e.customId ?? "").replace(/^custom:/, ""), donor: e.donor });
  }
  return out;
}
const storeRoom = (core) => Math.max(0, getPolicyParam("village_storehouse_cap") - Object.values(core.stock ?? {}).reduce((a, n) => a + Math.max(0, n), 0));
// 倉庫の品をプールに取り込む(同期)。戻り値: { ok, pooled: {品: 数}, reason }  reason: "" / "no_rvb" / "no_village" / "unloaded" / ...
export function sweepWarehouseToPool(core) {
  if (!rvbPresent() || core?.kind !== "village") return { ok: false, pooled: {}, reason: "no_rvb" };
  const api = rvbApi();
  const v = matchVillage(core, api?.villages.list() ?? []);
  if (!v) return { ok: false, pooled: {}, reason: "no_village" };
  const seenAll = readJson(SEEN_KEY, {});
  const now = {};
  for (const [id, n] of Object.entries(v.stock ?? {})) if (n >= 1) now[id] = Math.floor(n);
  const items = warehouseSweepItems(now, seenAll[core.id], storeRoom(core));
  let taken = {}, reason = "";
  if (Object.keys(items).length > 0) {
    let res; try { res = api.villages.take(v.id, items); } catch (e) { warn("take", e); res = { ok: false, taken: {}, reason: "error" }; }
    if (res.reason === "unloaded") return { ok: false, pooled: {}, reason: "unloaded" }; // 見た数は更新しない(次に再試行)
    for (const [id, n] of Object.entries(res?.taken ?? {})) if (n > 0) taken[id] = Math.floor(n);
    reason = res.ok ? "" : (res.reason ?? "");
  }
  core.stock ??= {};
  core.pooled ??= {}; // 倉庫から取り込んだ「村で作られた品」(週の締めで、生産物として取引所へ出す)
  for (const [id, n] of Object.entries(taken)) { core.stock[id] = (core.stock[id] ?? 0) + n; core.pooled[id] = (core.pooled[id] ?? 0) + n; }
  if (Object.keys(taken).length > 0) saveCore(core);
  // 次回の「前回あった数」= いまチェストに残っている数
  const remain = {};
  for (const [id, n] of Object.entries(now)) { const r = n - (taken[id] ?? 0); if (r >= 1) remain[id] = r; }
  seenAll[core.id] = remain;
  writeJson(SEEN_KEY, seenAll);
  return { ok: true, pooled: taken, reason };
}
// 取り込み: まず今すぐ試し、チャンクが読み込まれていなければ待ち行列に積んで再試行する。
export function queueWarehouseSweep(core) {
  const r = sweepWarehouseToPool(core);
  if (r.reason !== "unloaded") return r;
  const st = state();
  if (!st.queue.some((q) => q.core === core.id)) { st.queue.push({ core: core.id, tries: 0 }); saveState(st); }
  return r;
}
export function pumpWarehouse() {
  const st = state();
  const next = st.queue.shift();
  if (!next) return;
  const core = loadCore(next.core);
  if (!core) { saveState(st); return; } // 村が無くなった: 取り下げ
  let r; try { r = sweepWarehouseToPool(core); } catch (e) { warn("sweep", e); r = { reason: "error" }; }
  if (r.reason === "unloaded" && next.tries + 1 < MAX_TRIES) st.queue.push({ ...next, tries: next.tries + 1 });
  saveState(st);
}

// ---------- 起動 ----------
export function startRvbLink() {
  try { system.runInterval(perfWrap("rvb-link.pump", () => { try { pumpWarehouse(); } catch (e) { warn("pump", e); } }), 20); }
  catch (e) { warn("start", e); }
}
