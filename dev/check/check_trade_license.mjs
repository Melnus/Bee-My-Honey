// 職能ライセンスの検算(Node 20+)。
//   node dev/check/check_trade_license.mjs scripts      (パックのルートで実行)
// 1. データ: 15職×10問・選択肢の重複なし・納品物に価格がある
// 1b. 英語版の問題が日本語版と同じ並び・同じ選択肢数で、選択肢の重複がない
// 2. 試験: 8問で合格 / 同じ日は1回 / 取得済みは受けられない
// 3. 専用クエスト: 持っている人だけに出る / 報酬が上がる / ライセンスが無いと受注できない / 政策の倍率
import { register } from "node:module";
import path from "node:path";
import { pathToFileURL } from "node:url";

const store = new Map();
globalThis.__stubWorld = {
  day: 7 * 5 + 2, getDay() { return this.day; }, getPlayers() { return []; },
  getDynamicProperty: (k) => store.get(k),
  getDynamicPropertyIds: () => [...store.keys()], setDynamicProperty: (k, v) => (v === undefined ? store.delete(k) : store.set(k, v))
};
register("data:text/javascript," + encodeURIComponent(`
  export async function resolve(s,c,n){ if (s.startsWith("@minecraft/")) return {url:"data:text/javascript,stub",shortCircuit:true}; return n(s,c); }
  export async function load(u,c,n){ if (u==="data:text/javascript,stub") return {format:"module",shortCircuit:true,source:
    "export class ItemStack{ constructor(id,n){ if (globalThis.__badGiftIds?.includes(id)) throw 0; this.typeId=id; this.amount=n; } }; export const world = globalThis.__stubWorld; export const system = { run(f){ f(); }, runInterval(){}, afterEvents: { scriptEventReceive: { subscribe(){} } } };" +
    "export const EnchantmentTypes = { get(){ return undefined; } }; export const EquipmentSlot = {}; export const PlayerPermissionLevel = {};"}; return n(u,c); }
`));
const root = path.resolve(process.argv[2] ?? "scripts");
const imp = (rel) => import(pathToFileURL(path.join(root, rel)).href);
const TL = await imp("economy/trade-license.js");
const TD = await imp("data/trade-license-data.js");
const TQ = await imp("data/trade-quiz-data.js");
const QB = await imp("economy/quest-board.js");
const LB = await imp("economy/labor.js");
const VP = await imp("economy/village-pricing.js");
const PO = await imp("economy/policy.js");
const H = await imp("economy/hrmhrm.js");
const W = globalThis.__stubWorld;
let errors = 0;
const fail = (m) => { errors++; console.log("NG  " + m); };
const eq = (a, b, m) => { if (a !== b) fail(`${m}: ${a} vs ${b}`); };
H.ensureHrmhrmAccount();
const inv = { size: 27, items: new Array(27).fill(undefined), getItem(i) { return this.items[i]; }, setItem(i, v) { this.items[i] = v; } };
const dim = { getBlock(loc) { return loc.x === 1 && loc.y === 0 && loc.z === 0 ? { typeId: "minecraft:chest", getComponent: () => ({ container: inv }) } : { typeId: "minecraft:air" }; } };
const mkPlayer = (name) => { const m = new Map(); return { name, id: "id_" + name, dimension: dim, location: { x: 0, y: 0, z: 0 }, sendMessage() {}, getDynamicProperty: (k) => m.get(k), setDynamicProperty: (k, v) => m.set(k, v) }; };

// ---- 1. データ ----
eq(TD.TRADE_LICENSES.length, 15, "職業は15");
for (const t of TD.TRADE_LICENSES) {
  const qz = TQ.TRADE_QUIZ[t.key];
  if (!qz) { fail("問題がない: " + t.key); continue; }
  eq(qz.length, 10, t.key + " は10問");
  qz.forEach((q, i) => {
    eq(q.length, 5, `${t.key} Q${i + 1} は 問題+正解+誤り3`);
    if (new Set(q.slice(1)).size !== 4) fail(`${t.key} Q${i + 1} の選択肢が重複`);
    if (q.some((x) => !x || typeof x !== "string")) fail(`${t.key} Q${i + 1} に空欄`);
  });
  for (const j of t.jobs) {
    const p = VP.getItemBasePriceExact(j.itemId);
    if (!(p > 0)) fail(`${t.key}/${j.key}: 納品物に価格がない ${j.itemId}`);
    if (!(j.countMin > 0 && j.countMax >= j.countMin)) fail(`${t.key}/${j.key}: 数量`);
  }
}
for (const k of Object.keys(TQ.TRADE_QUIZ)) if (!TD.TRADE_BY_KEY[k]) fail("未知の職業の問題: " + k);

// ---- 2. 試験 ----
const alice = mkPlayer("alice");
const quiz = TL.buildQuiz(alice, "beekeeper");
eq(quiz.length, 10, "出題は10問");
eq(JSON.stringify(TL.buildQuiz(alice, "beekeeper")), JSON.stringify(quiz), "同じ人・同じ日は同じ並び");
for (const it of quiz) eq(it.options.length, 4, "選択肢は4つ");
// 英語版: 日本語版と同じ並び・同じ正解の番号で出る
const TQE = await imp("data/trade-quiz-en-data.js");
for (const k of Object.keys(TQ.TRADE_QUIZ)) {
  const ja = TQ.TRADE_QUIZ[k], en = TQE.TRADE_QUIZ_EN[k] ?? [];
  eq(en.length, ja.length, "英語版の問題数が同じ: " + k);
  ja.forEach((row, i) => {
    const e = en[i] ?? [];
    eq(e.length, row.length, `英語版の選択肢の数が同じ: ${k}#${i + 1}`);
    eq(new Set(e).size, e.length, `英語版の選択肢に重複がない: ${k}#${i + 1}`);
    eq(e.some((x) => /[ぁ-んァ-ン一-龥]/.test(x)), false, `英語版に日本語が混ざっていない: ${k}#${i + 1}`);
  });
}
const quizEn = TL.buildQuiz(alice, "beekeeper", undefined, "en");
eq(quizEn.map((q) => q.answer).join(), quiz.map((q) => q.answer).join(), "英語版も正解の位置は日本語版と同じ");
eq(/[A-Za-z]/.test(quizEn[0].q), true, "英語版の問題文は英語");
const key = "beekeeper";
// 不合格: 7問正解
let ans = quiz.map((it) => it.answer); ans[0] = (ans[0] + 1) % 4; ans[1] = (ans[1] + 1) % 4; ans[2] = -1;
let r = TL.submitExam(alice, key, ans);
eq(r.ok && r.pass, false, "7問正解は不合格"); eq(r.score, 7, "正解数7"); eq(r.missed.length, 3, "まちがいは3問");
eq(TL.hasTradeLicense(alice, key), false, "不合格では付与されない");
eq(TL.submitExam(alice, key, quiz.map((it) => it.answer)).reason, "today", "同じ日は二度受けられない");
// 翌日: 8問正解で合格
W.day += 1;
const quiz2 = TL.buildQuiz(alice, key);
ans = quiz2.map((it) => it.answer); ans[0] = (ans[0] + 1) % 4; ans[1] = (ans[1] + 1) % 4;
r = TL.submitExam(alice, key, ans);
eq(r.pass, true, "8問正解は合格"); eq(TL.hasTradeLicense(alice, key), true, "付与される");
eq(TL.submitExam(alice, key, ans).reason, "owned", "取得済みは受けられない");
eq(TL.ownedTradeKeys(alice).join(), key, "持っているライセンスの一覧");

// ---- 3. 専用クエスト ----
const bob = mkPlayer("bob");
eq(TL.getTradeBoard(bob).length, 0, "持っていない人には専用クエストが出ない");
const board = TL.getTradeBoard(alice);
eq(board.length, 1, "持っている分だけ出る");
const l = board[0];
eq(l.category, "trade:beekeeper", "カテゴリ");
eq(JSON.stringify(TL.getTradeBoard(alice)), JSON.stringify(board), "同じ日は同じ内容");
eq(QB.claimQuest(bob, l.id).reason, "noLicense", "ライセンスの無い人は受注できない");
const plain = QB.getBoard().find((x) => x.category === "unqualified");
if (!(l.reward.base > plain.reward.base * 1.2)) fail(`報酬が上がっている: ${l.reward.base} vs ${plain.reward.base}`);
if (!QB.claimQuest(alice, l.id).ok) fail("受注できる");
const claim = QB.getClaim(alice, l.id);
inv.items[0] = { typeId: claim.requirement.itemId, amount: claim.requirement.count };
r = QB.deliverQuest(alice, l.id, { x: 0, y: 0, z: 0 });
if (!r.ok) fail("納品できる: " + r.reason);
if (r.ok && !(r.wage > 0)) fail("報酬が入る: " + r.wage);
// 倍率を上げると報酬が上がる
W.day += 1;
const l0 = TL.getTradeBoard(alice)[0];
const sp = PO.setPolicyParam("trade_license_reward_mult", 1.75, { source: "test" }); if (!sp.ok) fail("倍率を設定できる: " + JSON.stringify(sp));
const l1 = TL.buildTradeListing(key, W.day);
if (!(l1.reward.base > l0.reward.base * 1.1)) fail("政策の倍率で報酬が変わる");
eq(TL.findTradeListing(l0.id)?.id, l0.id, "今日のIDは見つかる");
eq(TL.findTradeListing("t_1_beekeeper"), null, "過去のIDは見つからない");

// 4. 続きのクエスト(職能ライセンス): 養蜂家ならハチのスポーンエッグ2つ。1人1回。ライセンスが無ければ出ない
const TC = await imp("economy/tutorial-chain.js");
{
  const got = [];
  const m = new Map();
  const pl = { name: "carol", id: "id_carol", dimension: dim, location: { x: 0, y: 0, z: 0 }, sendMessage() {}, getDynamicProperty: (k) => m.get(k), setDynamicProperty: (k, v) => m.set(k, v), getComponent: () => ({ container: { addItem: (st) => { got.push(st); } } }) };
  m.set("labor_tutorial_done", TC.TUTORIAL_STEPS.length); // 導入クエストは終えた
  eq(TC.availableBonusQuests(pl).filter((q) => q.license).length, 0, "ライセンスが無ければ、ライセンスの続きのクエストは出ない");
  eq(TC.availableBonusQuests(pl).map((q) => q.id).join(","), "village_contract", "ライセンス不要の「村を見つけて契約しよう」は出る");
  eq(TC.claimBonusQuest(pl, "village_contract").reason, "needVillageQuest", "村の依頼を納品するまで、インクは受け取れない");
  m.set("labor_village_quest_done", true);
  const ink = TC.claimBonusQuest(pl, "village_contract");
  eq(ink.ok && got.filter((g) => g.typeId === "minecraft:ink_sac").reduce((a, g) => a + g.amount, 0), 1, "1村目用のインクを1つ受け取る");
  eq(TC.claimBonusQuest(pl, "village_contract").ok, false, "インクは2回もらえない");
  const lic = {}; m.set("trade_licenses", JSON.stringify({ beekeeper: { day: 1 } }));
  const av = TC.availableBonusQuests(pl);
  if (av.length === 0) { /* 保存キーが違う場合は、ライセンスの付け方を共通の関数で */ }
  const cl = TC.claimBonusQuest(pl, "bee_start");
  if (cl.ok) {
    eq(got.filter((g) => g.typeId === "minecraft:bee_spawn_egg").reduce((a, g) => a + g.amount, 0), 2, "ハチのスポーンエッグを2つ受け取る");
    eq(TC.claimBonusQuest(pl, "bee_start").ok, false, "2回は受け取れない");
  } else fail("養蜂家のライセンスで続きのクエストを受け取れる: " + JSON.stringify(cl) + " keys=" + [...m.keys()]);
}

console.log(errors === 0 ? "OK  職能ライセンス" : `${errors} 件の問題`);
process.exit(errors ? 1 : 0);
