// RVB 連携(economy/rvb-link.js)の検算スクリプト(Node 20+)。
//   node dev/check/check_rvb_link.mjs scripts      (パックのルートで実行)
import { register } from "node:module";
import path from "node:path";
import { pathToFileURL } from "node:url";
const store = new Map();
const players = [];
globalThis.__stubWorld = {
  day: 7 * 10 + 2, getDay() { return this.day; }, getPlayers() { return players; }, getAllPlayers() { return players; },
  getDynamicProperty: (k) => store.get(k),
  setDynamicProperty: (k, v) => (v === undefined ? store.delete(k) : store.set(k, v)),
  getDynamicPropertyIds: () => [...store.keys()],
  afterEvents: { playerSpawn: { subscribe() {} } },
  getDimension() { return { runCommand(c) { (globalThis.__runCommands ??= []).push(c); } }; }
};
register("data:text/javascript," + encodeURIComponent(`
  export async function resolve(s,c,n){ if (s.startsWith("@minecraft/")) return {url:"data:text/javascript,stub",shortCircuit:true}; return n(s,c); }
  export async function load(u,c,n){ if (u==="data:text/javascript,stub") return {format:"module",shortCircuit:true,source:
    "export class ItemStack{}; export const world = globalThis.__stubWorld; export const system = { run(f){ f(); }, runInterval(){}, runTimeout(){}, currentTick: 0, afterEvents: { scriptEventReceive: { subscribe(){} } } };" +
    "export const EnchantmentTypes = { get(){ return undefined; } }; export const EquipmentSlot = {}; export const PlayerPermissionLevel = {};"}; return n(u,c); }
`));
const root = path.resolve(process.argv[2] ?? "scripts");
const imp = (rel) => import(pathToFileURL(path.join(root, rel)).href);
const LO = await imp("economy/loan.js");
const M = await imp("economy/loan-market.js");
const T = await imp("economy/transfer.js");
const ES = await imp("economy/entity-stock.js");
const CR = await imp("economy/credit.js");
const L = await imp("economy/ledger.js");
const HO = await imp("economy/holdings.js");
await imp("economy/company-facility.js");
const FA = await imp("economy/facility.js");
const EX = await imp("economy/exchange.js");
const RL = await imp("economy/rvb-link.js");
const BR = await imp("economy/rvb-bridge.js");
const A = await imp("economy/account.js");
const C = await imp("economy/core-registry.js");
const H = await imp("economy/hrmhrm.js");
const W = globalThis.__stubWorld;

let errors = 0;
const fail = (m) => { errors++; console.log("NG  " + m); };
const eq = (a, b, m) => { if (a !== b) fail(`${m}: ${a} vs ${b}`); };
let seq = 0;
const mkPlayer = (name, bal = 0, online = true) => {
  const m = new Map([["acc_emeralds", bal]]);
  const p = { id: "id" + ++seq, name, sendMessage() {}, getDynamicProperty: (k) => m.get(k), setDynamicProperty: (k, v) => (v === undefined ? m.delete(k) : m.set(k, v)) };
  if (online) players.push(p);
  return p;
};
const goOffline = (p) => { players.splice(players.indexOf(p), 1); };
const bal = (p) => p.getDynamicProperty("acc_emeralds");
H.ensureHrmhrmAccount();
const cat = { hasCatalyst: () => true, consumeCatalyst: () => true };
let X = 15000;
const spec = (kind, name) => ({ kind, dimId: "overworld", x: (X += 200), y: 64, z: 0, typeId: kind === "village" ? "minecraft:bell" : "minecraft:lodestone", states: {}, name });
const ran = [];
globalThis.__runCommands = ran;

// ---- 準備プールの公開 ----
const owner = mkPlayer("rina", 3_000_000);
const co = C.registerCore(owner, spec("company", "連携商会"), cat).core;
{
  eq(Object.keys(RL.buildPoolsDoc().companies).length, 0, "施設のない会社は載せない");
  const a = A.getEntityAccount(co.id); a.cash = 10_000_000; A.saveEntityAccount(a);
  const core = C.loadCore(co.id);
  core.stock = { "minecraft:spruce_log": 500, "minecraft:glass": 1000, "minecraft:andesite": 300, "minecraft:dirt": 300, "minecraft:mud": 60 };
  HO.startBuild(core, "greenhouse"); C.saveCore(core);
  const doc = RL.buildPoolsDoc();
  const c = doc.companies[co.id];
  eq(c.owner, owner.id, "社長のID"); eq(c.reserve["minecraft:glass"], 971, "確保した建材が準備プールとして載る");
  eq(c.name, "連携商会", "会社の名前が載る");
}

// ---- 払い出し ----
{
  let last = null;
  const pay = (o) => { last = RL.handlePoolPay(o); return last; };
  const res = () => last;
  pay({ req: 1, player: "nobody", building: "custom:greenhouse" });
  eq(res().reason, "not a company president", "社長でなければ払えない");
  pay({ req: 2, player: owner.id, building: "custom:datacenter" });
  eq(res().ok, false, "会社の保有施設でない建物(データセンターなど)には払えない");
  // 資金が足りなければ払えない(足りない原木を取り寄せる費用が出せない)
  { const a0 = A.getEntityAccount(co.id); a0.cash = 10; A.saveEntityAccount(a0); }
  const q0 = RL.boneQuote(owner.id, "custom:greenhouse");
  eq(q0.shared, false, "会社の枠"); eq(q0.order > 0, true, "原木が足りないぶんの取り寄せ代が見積もりに出る");
  pay({ req: 3, player: owner.id, building: "custom:greenhouse" });
  eq(res().ok, false, "資金が足りなければ払えない"); eq(res().reason, "insufficient_funds", "理由");
  eq(C.loadCore(co.id).holdings.greenhouse.physical === true, false, "失敗したら物理建築にならない");
  // 資金があれば、足りない原木は取り寄せ(割増)で会社の資金から払って建てられる
  { const a1 = A.getEntityAccount(co.id); a1.cash = 10_000_000; A.saveEntityAccount(a1); }
  const before = A.getEntityAccount(co.id).cash;
  pay({ req: 4, player: owner.id, building: "custom:greenhouse", cv: "x" });
  eq(res().ok, true, "足りない分は取り寄せで払って建てられる"); eq(res().company, co.id, "会社IDが返る(RVB が建物の印にする)");
  eq(res().paid > 0, true, "取り寄せ代を払った"); eq(before - A.getEntityAccount(co.id).cash, res().paid, "会社の資金から出ている");
  let core = C.loadCore(co.id);
  eq(core.holdings.greenhouse.physical, true, "物理建築済み");
  eq(core.stock["minecraft:glass"] ?? 0, 29, "確保分の建材が消費される(1000 − 971)");
  eq(HO.reservedOf(core)["minecraft:glass"] ?? 0, 0, "確保分は残らない");
  eq(HO.progress(core, "greenhouse").complete, true, "物理的に建てた施設は資材が揃ったまま");
  pay({ req: 4, player: owner.id, building: "custom:greenhouse" });
  eq(res().ok, true, "同じ依頼の再送は成功のまま(二度は引かない)");
  eq(C.loadCore(co.id).stock["minecraft:glass"], 29, "二度引かれていない");
  pay({ req: 5, player: owner.id, building: "custom:greenhouse" });
  eq(res().ok, false, "すでに建てた施設には、別の依頼で払えない");
  // 返金(冪等)
  eq(RL.handlePoolRefund({ req: 4 }), true, "失敗した建築の返金");
  core = C.loadCore(co.id);
  eq(core.stock["minecraft:glass"], 1000, "資材が戻る"); eq(core.holdings.greenhouse.physical, false, "物理建築のフラグが戻る");
  eq(HO.reservedOf(core)["minecraft:glass"], 971, "確保も戻る");
  eq(RL.handlePoolRefund({ req: 4 }), false, "二度は戻さない");
  eq(C.loadCore(co.id).stock["minecraft:glass"], 1000, "二重返金なし");
  // 他社には払わない
  pay({ req: 6, player: mkPlayer("stranger", 0).id, building: "custom:greenhouse" });
  eq(res().ok, false, "会社の社長でない人は拒否");
}

// ---- 共有の枠(鉱山・港)を建てた人のお金で建てる ----
{
  const sq = RL.boneQuote(owner.id, "custom:mine");
  eq(sq.shared, true, "鉱山は共有の枠"); eq(sq.total > 0, true, "一式の値段が出る");
  eq(RL.boneQuote(owner.id, "custom:port").shared, true, "港も共有の枠");
  const poor = mkPlayer("poorboy", 5);
  eq(RL.payVillageBuild(poor, "custom:mine").ok, false, "お金が足りなければ払えない");
  const rich = mkPlayer("richgirl", sq.total + 100);
  const r = RL.payVillageBuild(rich, "custom:mine");
  eq(r.ok, true, "払える"); eq(r.paid, sq.total, "見積もりどおり");
  eq(rich.getDynamicProperty("acc_emeralds"), 100, "建てた人の口座から出ている");
  RL.payVillageRefund(rich, r.paid);
  eq(rich.getDynamicProperty("acc_emeralds"), sq.total + 100, "失敗したら返る");
  eq(RL.payVillageBuild(rich, "custom:greenhouse").ok, false, "会社の枠は、建てた人のお金では払えない");
}

// ---- 共有の枠(鉱山・港)も、会社の権利で建てられる(0.7.13): 準備プール先払い、持分は 村50% / 会社50% ----
{
  const boss = mkPlayer("minebaron", 3_000_000);
  const mc = C.registerCore(boss, spec("company", "鉱山商会"), cat).core;
  { const a = A.getEntityAccount(mc.id); a.cash = 10_000_000; A.saveEntityAccount(a); }
  const sq = RL.boneQuote(boss.id, "custom:mine");
  eq(sq.shared, true, "鉱山は共有の枠"); eq(sq.company, mc.id, "社長には、会社の権利で建てる見積もりが付く");
  eq(sq.rightsTotal > 0 && sq.total > 0, true, "権利の見積もりと、お金(寄贈)の見積もりの両方が出る");
  eq(RL.boneQuote(mkPlayer("lonely", 100).id, "custom:mine").company, undefined, "会社がない人には、会社の権利の見積もりは付かない");
  const r = RL.handlePoolPay({ req: 901, player: boss.id, building: "custom:mine" });
  eq(r.ok, true, "鉱山も会社の権利で払える"); eq(r.shared, true, "共有の建物と分かる(持分を付けるため)"); eq(r.company, mc.id, "会社ID");
  const core = C.loadCore(mc.id);
  eq(core.holdings.mine.physical, true, "資材を払って、物理建築の印が付く");
  eq(core.holdings.mine.phase, "building", "完成するまでは building のまま");
  eq(RL.handlePoolPay({ req: 902, player: boss.id, building: "custom:mine" }).ok, false, "同じ鉱山に二重には払わない");
}

// ---- 村の倉庫 → 村のプール ----
{
  const vo = mkPlayer("vera", 3_000_000);
  const vil = C.registerCore(vo, spec("village", "テスト村"), cat).core;
  const vlist = [{ id: "wh1", dim: "overworld", bell: [vil.x, vil.y, vil.z], bells: [[vil.x, vil.y, vil.z]], placed: true, stock: { "minecraft:wheat": 101, "minecraft:diamond": 1, "minecraft:command_block": 50 } }];
  const takes = [];
  let takeResult = null;
  eq(RL.rvbPresent(), false, "provider が無ければ RVB なし");
  eq(RL.sweepWarehouseToPool(vil).reason, "no_rvb", "RVBが無い世界では何もしない");
  BR.setRvbProvider({ villages: { list: () => vlist, take: (id, items) => { takes.push({ id, items }); return takeResult ?? { ok: true, taken: { ...items }, reason: "" }; } }, estates: { list: () => [], catalog: () => ({ cv: "x", buildings: [] }) } });
  eq(RL.rvbPresent(), true, "provider があれば RVB あり");
  const items = RL.warehouseSweepItems({ "minecraft:wheat": 101, "minecraft:diamond": 1, "minecraft:command_block": 50 }, { "minecraft:wheat": 60, "minecraft:diamond": 1, "minecraft:command_block": 50 });
  eq(items["minecraft:wheat"], 60, "前回も今回もあった数(少ないほう)を取り込む");
  eq(items["minecraft:diamond"], 1, "1個でも前回からあれば取り込む");
  eq(items["minecraft:command_block"], undefined, "取引リストに無い品は取り込まない");
  eq(RL.warehouseSweepItems({ "minecraft:wheat": 100 }, { "minecraft:wheat": 100 }, 30)["minecraft:wheat"], 30, "蔵の空きまで");
  const whs = RL.villageWarehouseStock(vil);
  eq(whs["minecraft:wheat"], 101, "鐘のコアから村の倉庫(範囲のチェスト)の在庫が見える");
  eq(Object.keys(RL.villageWarehouseStock({ ...vil, kind: "company" })).length, 0, "村以外のコアには倉庫を出さない");
  // 1回目: 前回の記録が無いので何も取り込まず、見た数だけ記録する(一定時間の猶予)
  let r = RL.sweepWarehouseToPool(vil);
  eq(takes.length, 0, "1回目は取り出さない"); eq(r.ok, true, "1回目も成功");
  eq(JSON.parse(W.getDynamicProperty("bmh:wh_seen"))[vil.id]["minecraft:wheat"], 101, "見た数を記録");
  // 2回目: チェストに残っていた分がプールに入る。途中で増えた分は次回
  vlist[0].stock = { "minecraft:wheat": 130, "minecraft:diamond": 1, "minecraft:command_block": 50 };
  r = RL.sweepWarehouseToPool(vil);
  eq(takes.length, 1, "2回目は RVB の引き出しが直接呼ばれる"); eq(takes[0].id, "wh1", "RVB の村ID");
  eq(takes[0].items["minecraft:wheat"], 101, "前回あった101個だけ"); eq(takes[0].items["minecraft:diamond"], 1, "ダイヤも");
  eq(vil.stock["minecraft:wheat"], 101, "村のプール(蔵)に入る");
  eq(JSON.parse(W.getDynamicProperty("bmh:wh_seen"))[vil.id]["minecraft:wheat"], 29, "残り29個が次回の対象");
  // 部分的な成功: 取れた分だけプールに入る
  vlist[0].stock = { "minecraft:wheat": 29 };
  takeResult = { ok: true, taken: { "minecraft:wheat": 10 }, reason: "" };
  RL.sweepWarehouseToPool(vil);
  eq(vil.stock["minecraft:wheat"], 111, "取れた10個だけ加算");
  // チャンクが読み込まれていないときは、あとで再試行する(見た数は更新しない)
  vlist[0].stock = { "minecraft:wheat": 19 };
  takeResult = { ok: false, taken: {}, reason: "unloaded" };
  RL.queueWarehouseSweep(vil);
  eq(JSON.parse(W.getDynamicProperty("bmh:wh_queue2")).queue.length, 1, "読み込まれていなければ待ち行列に残す");
  takeResult = null;
  RL.pumpWarehouse();
  eq(JSON.parse(W.getDynamicProperty("bmh:wh_queue2")).queue.length, 0, "読み込まれたら取り込んで、待ち行列から外す");
  // RVB の村では、BMH の職業ブロックによる加工・原料の買い付けは止まる(二重計上しない)。取り込んだ品は「生産物」として記録される
  const VJ = await import(pathToFileURL(path.join(root, "economy/village-jobs.js")).href);
  eq(BR.rvbProduces(vil), true, "倉庫のある RVB の村は RVB が生産する");
  vil.jobs = { "minecraft:composter": 3, "minecraft:smoker": 2 };
  eq(Object.keys(VJ.jobInputNeeds(vil)).length, 0, "RVB の村では職業の原料をクエストで欲しがらない");
  eq(Object.keys(VJ.runVillageProduction(vil, 1e6).produced).length, 0, "RVB の村では BMH は加工しない");
  eq(vil.pooled["minecraft:wheat"] > 0, true, "取り込んだ品は生産物として記録(週の締めで出品)");
  vlist[0].placed = false;
  eq(BR.rvbProduces(vil), false, "倉庫が無い村は、従来どおり BMH が加工する");
  vlist[0].placed = true;
  // 村とRVBの村が一致しなければ対象外
  vlist[0] = { id: "wh9", dim: "overworld", bell: [1, 1, 1], placed: true, stock: { "minecraft:wheat": 100 } };
  eq(RL.sweepWarehouseToPool(vil).reason, "no_village", "鐘の位置が合わない村は対象外");
  // 建物ボーナス: provider の不動産から読む
  BR.setRvbProvider({ villages: { list: () => [], take: () => ({ ok: false }) }, estates: { list: () => [{ customId: "custom:mine", status: "destroyed" }], catalog: () => null } });
  eq(HO.physicalBonus(vil, "mine"), 0, "破棄された鉱山は数えない");
  BR.setRvbProvider(null);
  eq(RL.rvbPresent(), false, "provider を外せば RVB なし");
}

console.log(errors ? errors + " failure(s)" : "OK");
process.exit(errors ? 1 : 0);
