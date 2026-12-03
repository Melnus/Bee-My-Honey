// 保有施設(economy/holdings.js)の検算スクリプト(Node 20+)。
//   node dev/check/check_holdings.mjs scripts      (パックのルートで実行)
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
  afterEvents: { playerSpawn: { subscribe() {} } }
};
register("data:text/javascript," + encodeURIComponent(`
  export async function resolve(s,c,n){ if (s.startsWith("@minecraft/")) return {url:"data:text/javascript,stub",shortCircuit:true}; return n(s,c); }
  export async function load(u,c,n){ if (u==="data:text/javascript,stub") return {format:"module",shortCircuit:true,source:
    "export class ItemStack{}; export const world = globalThis.__stubWorld; export const system = { run(f){ f(); }, runInterval(){}, afterEvents: { scriptEventReceive: { subscribe(){} } } };" +
    "export const EnchantmentTypes = { get(){ return undefined; } }; export const EquipmentSlot = {}; export const PlayerPermissionLevel = {};"}; return n(u,c); }
`));
const root = path.resolve(process.argv[2] ?? "scripts");
const imp = (rel) => import(pathToFileURL(path.join(root, rel)).href);
const BR = await imp("economy/rvb-bridge.js");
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
let X = 9000;
const spec = (kind, name) => ({ kind, dimId: "overworld", x: (X += 200), y: 64, z: 0, typeId: kind === "village" ? "minecraft:bell" : "minecraft:lodestone", states: {}, name });
const level = (await imp("economy/price-level.js")).getPriceLevel();
// 権利のモデル(0.7.13): 建物の完成は、不動産の登録(stage)で決まる。登録を差し込める提供元
const EST = [];
const useEstates = () => BR.setRvbProvider({ villages: { list: () => [], take: () => ({ ok: false }) }, estates: { list: () => EST, catalog: () => null } });
const putEstate = (coreId, kind, stage, extra = {}) => { EST.splice(0, EST.length, ...EST.filter((e) => !(e.tag === coreId && e.customId === "custom:" + kind))); EST.push({ customId: "custom:" + kind, tag: coreId, stage, doneDay: W.getDay() + 3, ...extra }); };
useEstates();

{
  const owner = mkPlayer("hana", 3_000_000);
  const co = C.registerCore(owner, spec("company", "保有商会"), cat).core;
  const setCash = (n) => { const a = A.getEntityAccount(co.id); a.cash = n; A.saveEntityAccount(a); };
  setCash(10_000_000);

  // 値段: 資金 = 一般建材以外の素材 × 価格水準 × (1+用途)。評価額はそれ以上
  const p = HO.priceOf("greenhouse");
  eq(p.cash, Math.round(651.6 * level * 1.25), "グリーンハウスの資金払い");
  if (!(p.value > p.cash)) fail("評価額は資金払いより大きい(資材ぶんが乗る)");

  // 建設開始: 資金が引かれ、工期3日
  let core = C.loadCore(co.id);
  const before = A.getEntityAccount(co.id).cash;
  const s = HO.startBuild(core, "greenhouse"); C.saveCore(core);
  eq(s.ok, true, "建設を始められる");
  eq(before - A.getEntityAccount(co.id).cash, p.cash, "資金が引かれる");
  eq(HO.startBuild(C.loadCore(co.id), "greenhouse").reason, "exists", "同じ施設は二重に建てない");
  core = C.loadCore(co.id);
  eq(core.holdings.greenhouse.doneDay, undefined, "完成日は、台座が建ってから決まる(権利を取っただけでは決まらない)");
  eq(HO.progress(core, "greenhouse").complete, false, "資材はまだ揃っていない");

  // 日が過ぎても、実物の建物(台座)がなければ完成しない
  W.day += 3; core = C.loadCore(co.id);
  eq(HO.refreshPhases(core), false, "建物がなければ、日が過ぎても完成にならない");

  // 在庫から確保: 原木はどの木でも数える。確保分は売れない
  core.stock = { "minecraft:spruce_log": 500, "minecraft:birch_log": 300, "minecraft:glass": 971, "minecraft:andesite": 235, "minecraft:dirt": 218, "minecraft:mud": 48, "minecraft:coal": 50 };
  const n = HO.reserveFromStock(core, "greenhouse");
  eq(n, 971 + 235 + 218 + 48 + 728, "足りる分だけ確保(原木は2種類をまたぐ)");
  eq(HO.progress(core, "greenhouse").complete, true, "資材が揃う");
  eq(HO.reservedOf(core)["minecraft:glass"], 971, "確保量");
  eq(HO.sellable(core, "minecraft:coal"), 50, "確保していない在庫は売れる");
  eq(HO.sellable(core, "minecraft:glass"), 0, "確保分は売れない");
  putEstate(co.id, "greenhouse", "base");
  eq(HO.refreshPhases(core), false, "台座だけの間は完成にならない"); eq(HO.buildingDoneDay(core, "greenhouse"), W.getDay() + 3, "台座の完成日が分かる");
  eq(HO.chooseLine(core, "greenhouse", "minecraft:wheat").reason, "not_built", "完成するまでラインは組めない");
  putEstate(co.id, "greenhouse", "done");
  eq(HO.refreshPhases(core), true, "建物が完成すると、施設も完成"); eq(core.holdings.greenhouse.phase, "built", "完成");
  C.saveCore(core);
  // 売却: 保持数0でも確保分は売られない
  core = C.loadCore(co.id); core.sellKeep = { "minecraft:glass": 0, "minecraft:coal": 0 }; C.saveCore(core);
  W.day += 7; FA.settleStockFor(co.id);
  core = C.loadCore(co.id);
  eq(core.stock["minecraft:glass"], 971, "確保した建材は週の締めで売られない");
  eq(core.stock["minecraft:coal"] ?? 0, 0, "確保していない在庫は保持数を超えた分が出品される");

  // ライン: 選ぶと3日後から稼働。切り替えは7日・費用つき
  core = C.loadCore(co.id);
  const wheat = "minecraft:wheat";
  eq(HO.chooseLine(core, "greenhouse", "minecraft:diamond").reason, "bad_item", "施設のジャンル外の品は選べない");
  const l1 = HO.chooseLine(core, "greenhouse", wheat);
  eq(l1.ok, true, "ラインを選べる"); eq(core.holdings.greenhouse.line.activeDay, W.getDay() + 3, "稼働まで3日");
  C.saveCore(core);
  const perDay = HO.outputPerDay(core, "greenhouse", wheat);
  if (!(perDay >= 1)) fail("1日の産出は最低1個");
  // 稼働前の日数は産出しない。稼働後の日数ぶん入る
  W.day += 3; core = C.loadCore(co.id); eq(HO.produceHoldings(core).length, 0, "稼働日の当日はまだ0日ぶん");
  W.day += 4; const rep = HO.produceHoldings(core);
  eq(rep[0].count, perDay * 4, "4日ぶんの産出が在庫に入る"); eq(core.stock[wheat], perDay * 4, "在庫に入る");
  C.saveCore(core);
  // 切り替え
  core = C.loadCore(co.id);
  const sw = HO.chooseLine(core, "greenhouse", "minecraft:carrot");
  eq(sw.ok, true, "切り替えられる"); eq(sw.cost, HO.switchCost("greenhouse"), "費用は評価額の割合");
  eq(core.holdings.greenhouse.line.activeDay, W.getDay() + 7, "切り替え中は7日止まる");
  setCash(0); core.holdings.greenhouse.line.itemId = wheat;
  eq(HO.chooseLine(core, "greenhouse", "minecraft:carrot").reason, "insufficient_funds", "資金が足りなければ切り替えられない");
}

// ---- 加工品のライン: 原料を在庫から使い、無ければ作れない ----
{
  const owner = mkPlayer("ivy", 3_000_000);
  const co = C.registerCore(owner, spec("company", "加工商会"), cat).core;
  const core = C.loadCore(co.id);
  core.stock = { "minecraft:oak_log": 10 };
  putEstate(co.id, "woodshop", "done");
  core.holdings = { woodshop: { phase: "built", startDay: 0, doneDay: 3, paid: 1, got: {}, line: { itemId: "minecraft:oak_planks", since: 0, activeDay: 0, lastDay: W.getDay() - 1 } } };
  const ins = HO.recipeInputs("minecraft:oak_planks");
  eq(ins.length, 1, "板材の原料は原木1種"); eq(ins[0].itemId, "minecraft:oak_log", "原料は原木");
  const rep = HO.produceHoldings(core);
  eq(rep[0].count, 40, "原木10本 → 板材40個(原料の範囲まで)"); eq(core.stock["minecraft:oak_log"] ?? 0, 0, "原料を使い切る");
  eq(core.stock["minecraft:oak_planks"], 40, "板材が増える");
  // 原料がなければ、そのラインは止まる
  core.holdings.woodshop.line.lastDay = W.getDay() - 2;
  eq(HO.produceHoldings(core)[0].count, 0, "原料がなければ作れない");
}

// ---- 建設の中止: 三分の一が戻り、確保分は失効 ----
{
  const owner = mkPlayer("jo", 3_000_000);
  const co = C.registerCore(owner, spec("company", "中止商会"), cat).core;
  const a = A.getEntityAccount(co.id); a.cash = 10_000_000; A.saveEntityAccount(a);
  let core = C.loadCore(co.id); core.stock = { "minecraft:glass": 200 };
  HO.startBuild(core, "warehouse"); C.saveCore(core);
  core = C.loadCore(co.id);
  eq(HO.reservedOf(core)["minecraft:glass"], 108, "建設開始時に、在庫の建材が確保される");
  const paid = core.holdings.warehouse.paid;
  const cashBefore = A.getEntityAccount(co.id).cash;
  const c = HO.cancelBuild(core, "warehouse"); C.saveCore(core);
  eq(c.ok, true, "中止できる"); eq(c.refund, Math.round(paid * 0.3333), "資金の三分の一が戻る");
  eq(A.getEntityAccount(co.id).cash, cashBefore + c.refund, "口座に戻る");
  eq(C.loadCore(co.id).stock["minecraft:glass"], 92, "確保した資材は返らない(失効)");
  eq(C.loadCore(co.id).holdings.warehouse, undefined, "施設は無くなる");
  eq(HO.cancelBuild(C.loadCore(co.id), "warehouse").reason, "not_building", "建っていない施設は中止できない");
}

// ---- 資金不足 / 物理建築ボーナス ----
{
  const owner = mkPlayer("kai", 3_000_000);
  const co = C.registerCore(owner, spec("company", "貧乏商会"), cat).core;
  const a = A.getEntityAccount(co.id); a.cash = 10; A.saveEntityAccount(a);
  eq(HO.startBuild(C.loadCore(co.id), "mine").reason, "insufficient_funds", "資金が足りなければ建てられない");
  const core = C.loadCore(co.id);
  eq(HO.physicalBonus(core, "mine"), 0, "RVBが無ければボーナスは0");
  let est = [{ customId: "custom:mine" }];
  BR.setRvbProvider({ villages: { list: () => [], take: () => ({ ok: false }) }, estates: { list: () => est, catalog: () => null } });
  eq(HO.physicalBonus(core, "mine"), 0.25, "共有の鉱山があれば全社に効く");
  eq(HO.physicalBonus(core, "greenhouse"), 0, "自社の建物が無ければグリーンハウスには効かない");
  est = [{ customId: "custom:greenhouse", tag: core.id }];
  eq(HO.physicalBonus(core, "greenhouse"), 0.25, "自社のグリーンハウスがあれば効く");
  BR.setRvbProvider(null);
}

// ---- 権利のモデル(0.7.13): 建物の完成・解体と、施設の phase ----
{
  useEstates();
  const owner = mkPlayer("mori", 3_000_000);
  const co = C.registerCore(owner, spec("company", "権利商会"), cat).core;
  const a = A.getEntityAccount(co.id); a.cash = 10_000_000; A.saveEntityAccount(a);
  let core = C.loadCore(co.id);
  core.stock = { "minecraft:cobblestone": 64, "minecraft:stone": 28, "minecraft:oak_log": 69 };
  eq(HO.startBuild(core, "mine").ok, true, "共有の枠(鉱山)も、会社が権利を取れる");
  core.holdings.mine.physical = true; core.holdings.mine.got = {}; // 骨ブロックで台座を建てて、資材を払った状態
  EST.length = 0;
  eq(HO.cancelBuild(core, "mine").reason, "physical", "台座を建てたあとは、権利を中止できない");
  putEstate(co.id, "mine", "base");
  eq(HO.refreshPhases(core), false, "台座の間は building のまま"); eq(core.holdings.mine.phase, "building", "building");
  putEstate(co.id, "mine", "done");
  eq(HO.refreshPhases(core), true, "完成した"); eq(core.holdings.mine.phase, "built", "built");
  eq(HO.chooseLine(core, "mine", "minecraft:raw_copper").ok, true, "完成してから、ラインが組める");
  core.holdings.mine.line.activeDay = W.getDay(); core.holdings.mine.line.lastDay = W.getDay();
  W.day += 5;
  eq(HO.produceHoldings(core).length, 1, "建物がある間は産出する");
  // 建物が壊される(登録が破棄)と、稼働が止まり、building に戻る。止まっていた間の産出は付かない
  EST.splice(0, EST.length, { customId: "custom:mine", tag: co.id, stage: "done", status: "destroyed" });
  eq(HO.produceHoldings(core).length, 0, "建物がなければ、ラインがあっても産出しない");
  eq(HO.refreshPhases(core), true, "壊されたら building に戻る"); eq(core.holdings.mine.phase, "building", "building に戻る");
  eq(core.holdings.mine.physical, false, "物理建築の印が外れる(建て直せる)");
  W.day += 20;
  putEstate(co.id, "mine", "done");
  eq(HO.refreshPhases(core), true, "建て直すとまた built");
  eq(HO.produceHoldings(core).length === 0 || HO.produceHoldings(core)[0].days <= 1, true, "止まっていた20日ぶんは産出にならない");
  // 0.7.8 以前の登録(stage なし)は、完成済みとして扱う
  EST.splice(0, EST.length, { customId: "custom:mine", tag: co.id });
  eq(HO.buildingDone(core, "mine"), true, "stage がない古い登録は完成済み");
  // 実物の建物がない 0.7.8 以前の built の施設は、生産もラインも始まらない
  const old = { holdings: { warehouse: { phase: "built", line: { itemId: "minecraft:cobblestone", since: 0, activeDay: 0, lastDay: W.getDay() - 3 } } }, id: "ZZZZZZ", stock: {} };
  EST.length = 0;
  eq(HO.produceHoldings(old).length, 0, "建物がなければ、生産は始まらない");
  eq(HO.chooseLine(old, "warehouse", "minecraft:cobblestone").reason, "not_built", "建物がなければラインも組めない");
}

// 取り寄せ(0.7.3)と会社への入金
{
  const owner = mkPlayer("tomi", 5_000_000);
  const co = C.registerCore(owner, spec("company", "取寄商会"), cat).core;
  const setCash = (n) => { const a = A.getEntityAccount(co.id); a.cash = n; A.saveEntityAccount(a); };
  setCash(10_000_000);
  let core = C.loadCore(co.id);
  HO.startBuild(core, "port"); C.saveCore(core);
  core = C.loadCore(co.id);
  const q = HO.specialOrderQuote(core, "port");
  eq(q.qty, 8 + 28 + 8, "取り寄せの見積り: 港の不足は44個");
  const cash0 = A.getEntityAccount(co.id).cash;
  const o = HO.specialOrder(core, "port"); C.saveCore(core);
  eq(o.ok, true, "取り寄せできる"); eq(o.bought, 44, "不足ぶんがすべて届く");
  eq(cash0 - A.getEntityAccount(co.id).cash, o.spent, "代金は口座から引かれる");
  eq(Math.abs(o.spent - q.cost) <= 1, true, "見積りと代金が合う");
  core = C.loadCore(co.id);
  eq(HO.progress(core, "port").complete, true, "取り寄せで資材が揃う");
  eq(HO.specialOrderQuote(core, "port").qty, 0, "揃えば見積りは0");
  // 資金が足りないと買える分だけ
  const poor = mkPlayer("poorman", 3_000_000); const co2 = C.registerCore(poor, spec("company", "金欠商会"), cat).core;
  let c2 = C.loadCore(co2.id); setCash2(co2.id, 5_000_000); HO.startBuild(c2, "port"); C.saveCore(c2);
  setCash2(co2.id, 1);
  c2 = C.loadCore(co2.id);
  eq(HO.specialOrder(c2, "port").ok, false, "資金が足りなければ取り寄せられない");
  // 会社への入金
  const stranger = mkPlayer("other", 100);
  eq(T.listOwnCompanies(owner).some((c) => c.id === co.id), true, "自分の会社は送り先に出る");
  eq(T.listOwnCompanies(stranger).length, 0, "他人の会社は出ない");
  eq(T.depositToCompany(stranger, C.loadCore(co.id), 10).reason, "not_owner", "他人は入金できない");
  const b0 = bal(owner), k0 = A.getEntityAccount(co.id).cash;
  const d = T.depositToCompany(owner, C.loadCore(co.id), 1234);
  eq(d.ok, true, "入金できる");
  eq(b0 - bal(owner), 1234, "手数料なしで財布から引かれる");
  eq(A.getEntityAccount(co.id).cash - k0, 1234, "会社の口座に入る");
  eq(T.depositToCompany(owner, C.loadCore(co.id), 99_999_999).reason, "insufficient_funds", "残高を超えては入れられない");
}
function setCash2(id, n) { const a = A.getEntityAccount(id); a.cash = n; A.saveEntityAccount(a); }

console.log(errors ? errors + " failure(s)" : "OK");
process.exit(errors ? 1 : 0);
