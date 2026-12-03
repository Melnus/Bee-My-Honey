// ギフトカード(economy/gift-card.js)の検算スクリプト(Node 20+)。
//   node dev/check/check_gift_card.mjs scripts      (パックのルートで実行)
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
const root = path.resolve(process.argv[2] ?? "scripts");
const { readdirSync, readFileSync, statSync } = await import("node:fs");
const names = new Set();
const walk = (d) => { for (const f of readdirSync(d)) { const q = path.join(d, f); if (statSync(q).isDirectory()) walk(q); else if (q.endsWith(".js")) for (const m of readFileSync(q, "utf8").matchAll(/import\s*\{([^}]*)\}\s*from\s*"@minecraft\/[^"]+"/g)) for (const n of m[1].split(",")) { const t = n.trim().split(/\s+as\s+/)[0]; if (t) names.add(t); } } };
walk(root);
globalThis.__system = { run(f){ f(); }, runInterval(){}, runTimeout(){}, runJob(){}, currentTick: 0, afterEvents: { scriptEventReceive: { subscribe(){} } }, beforeEvents: {} };
globalThis.__deep = () => { const f = function () {}; return new Proxy(f, { get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : k === "then" ? undefined : typeof k === "symbol" ? undefined : globalThis.__deep()), apply: () => globalThis.__deep(), construct: () => globalThis.__deep() }); };
const stubSrc = "const d = globalThis.__deep; " + [...names].filter((n) => n !== "world" && n !== "system").map((n) => `export const ${n} = d();`).join(" ") + " export const world = globalThis.__stubWorld; export const system = globalThis.__system;";
register("data:text/javascript," + encodeURIComponent(
  'export async function resolve(s,c,n){ if (s.startsWith("@minecraft/")) return {url:"data:text/javascript,stub",shortCircuit:true}; return n(s,c); }\n' +
  "export async function load(u,c,n){ if (u===\"data:text/javascript,stub\") return {format:\"module\",shortCircuit:true,source:" + JSON.stringify(stubSrc) + "}; return n(u,c); }"));
const imp = (rel) => import(pathToFileURL(path.join(root, rel)).href);
const GC = await imp("economy/gift-card.js");
const W = globalThis.__stubWorld;
let bad = 0;
const ok = (c, m) => { if (!c) { bad++; console.log("NG: " + m); } };
const mk = (name, honey) => { const m = new Map([["acc_curr_honeycomb", honey]]); return { name, id: name, getDynamicProperty: (k) => m.get(k), setDynamicProperty: (k, v) => m.set(k, v) }; };

// 読み取り
ok(GC.parseCard("Steve#123456789:5000").amount === 5000, "標準の書き方");
ok(GC.parseCard("[Steve#123456789][5000]").name === "Steve", "[名前#番号][金額] も読める");
ok(GC.parseCard("  Steve#123456789 : 5000 ").ok, "空白は無視");
ok(!GC.parseCard("Steve#12345:5000").ok && !GC.parseCard("nope").ok && !GC.parseCard("").ok, "壊れた文字列は拒否");
ok(!GC.parseCard("Steve#123456789:0").ok && !GC.parseCard("Steve#123456789:1000000000").ok, "金額の範囲(1〜9桁)");

// 発行
const a = mk("Steve", 1000);
ok(GC.issueGiftCard(a, 0).reason === "bad_amount" && GC.issueGiftCard(a, 1.5).reason === "bad_amount", "金額が不正");
ok(GC.issueGiftCard(a, 5000).reason === "insufficient_funds", "ハニカムが足りない");
const r = GC.issueGiftCard(a, 400);
ok(r.ok && a.getDynamicProperty("acc_curr_honeycomb") === 600, "発行でハニカムが減る");
ok(/^Steve#\d{9}:400$/.test(r.card), "形式 名前#9桁:金額 " + r.card);
// 発行したワールドでは使えない(別ワールド用)
const self = GC.redeemGiftCard(a, r.card);
ok(!self.ok && self.reason === "used", "発行したワールドでは引き換えできない");
ok(a.getDynamicProperty("acc_curr_honeycomb") === 600, "引き換え失敗では増えない");

// 別ワールドとして使用済みの記録を空にして、引き換える
for (const k of W.getDynamicPropertyIds()) if (k.startsWith("bmh:gc_used")) W.setDynamicProperty(k, undefined);
const b = mk("Alice", 10);
const x = GC.redeemGiftCard(b, r.card);
ok(x.ok && x.amount === 400 && b.getDynamicProperty("acc_curr_honeycomb") === 410, "別のワールドで引き換えるとハニカムが増える");
ok(GC.redeemGiftCard(b, r.card).reason === "used", "同じワールドで2回目は使えない");
ok(GC.redeemGiftCard(b, r.card.replace(":400", ":999999")).reason === "invalid", "金額を書き換えると検証値が合わず、拒否される");
ok(GC.redeemGiftCard(b, "garbage").reason === "bad_format", "読めない文字列");
ok(b.getDynamicProperty("acc_curr_honeycomb") === 410, "失敗では増えない");

// 偽造対策: 検証値が合わない文字列は通らない。続けて失敗するとロック。成功すると数え直し
{
  const f = mk("Forger", 0);
  ok(GC.redeemGiftCard(f, "Steve#123456789:5000").reason === "invalid", "適当に打った番号は通らない");
  ok(f.getDynamicProperty("acc_curr_honeycomb") === 0, "偽造では増えない");
  ok(GC.redeemGiftCard(f, "Steve#123456780:5000").reason === "invalid", "2回目も不一致");
  const t3 = GC.redeemGiftCard(f, "Steve#123456781:5000");
  ok(t3.reason === "invalid" && t3.locked, "3回目の不一致でロックがかかる");
  const lk = GC.redeemGiftCard(f, r.card);
  ok(lk.reason === "locked" && lk.waitMin >= 1, "ロック中は、正しいカードも一旦受け付けない");
  const fake = new Set(); let pass = 0;
  for (let i = 0; i < 100000; i++) { const n = String(i % 100000).padStart(5, "0"); const s = n + String(Math.floor(Math.random() * 10000)).padStart(4, "0"); if (GC.serialValid("Steve", 5000, s)) pass++; }
  ok(pass < 100, "適当な番号が通る割合は約1万分の1 (通過 " + pass + "/100000、期待 10 前後)");
  const g = mk("Gina", 0); const ok1 = GC.issueGiftCard(mk("Dan", 50), 50).card;
  for (const k of W.getDynamicPropertyIds()) if (k.startsWith("bmh:gc_used")) W.setDynamicProperty(k, undefined);
  GC.redeemGiftCard(g, "Dan#000000000:50"); GC.redeemGiftCard(g, "Dan#000000001:50");
  ok(GC.redeemGiftCard(g, ok1).ok, "2回までの不一致のあとなら、正しいカードが通る");
  ok(g.getDynamicProperty("gc_fail") === undefined, "成功すると失敗の数え直し");
}

// 手書きの書き写し: 区切り・大文字小文字・カンマがあっても、正しい番号なら引き換えられる。控えも残る
{
  const iss = mk("Casey", 5000);
  const c1 = GC.issueGiftCard(iss, 1234).card;
  ok(GC.issuedCards(iss).length === 1 && GC.issuedCards(iss)[0].card === c1, "発行したカードの控えが残る");
  const pretty = GC.prettyCard(c1);
  ok(/^Casey#\d{5}-\d{4}:1234$/.test(pretty), "書き写し用の見た目(5桁-4桁): " + pretty);
  for (const k of W.getDynamicPropertyIds()) if (k.startsWith("bmh:gc_used")) W.setDynamicProperty(k, undefined);
  const recv = mk("Rin", 0);
  const hand = pretty.replace("Casey", "casey").replace(":1234", ": 1,234");
  const rr = GC.redeemGiftCard(recv, hand);
  ok(rr.ok && rr.amount === 1234 && recv.getDynamicProperty("acc_curr_honeycomb") === 1234, "区切り・小文字・カンマ入りでも引き換えられる (" + JSON.stringify(rr) + ")");
  ok(GC.redeemGiftCard(recv, c1).reason === "used", "書き方を変えても同じカードは1回だけ");
  for (let i = 0; i < 25; i++) GC.issueGiftCard(iss, 1);
  ok(GC.issuedCards(iss).length === 20, "控えは新しい順に20枚まで");
}

// 多数のカード: 使用済みの記録が複数の領域にまたがっても判定できる
const many = mk("Bulk", 1e9);
const cards = [];
for (let i = 0; i < 1600; i++) cards.push(GC.issueGiftCard(many, 1).card);
ok(cards.every((c) => GC.redeemGiftCard(mk("T", 0), c).reason === "used"), "1600枚を発行しても、すべて使用済みと判定");
ok(W.getDynamicProperty("bmh:gc_used1") !== undefined, "使用済みの記録が複数の領域に分かれる");
ok(new Set(cards).size === cards.length, "番号が重ならない");

console.log(bad ? `ギフトカード: ${bad}件NG` : "ギフトカード: すべて通過");
process.exit(bad ? 1 : 0);
