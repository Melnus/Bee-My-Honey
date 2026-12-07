// 区画整備(街)の保存の検算(ゲームの外でスタブを使って確かめる)
// 地下ダンジョンの定期処理の検算(ゲームの外でスタブを使って確かめる)
import { register } from "node:module";
import path from "node:path";
import { pathToFileURL } from "node:url";
const store = new Map();
let players = [];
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
// 街(区画整備)の保存: 街ごとにキーを分けて保存し、昔の形(0.7.x の1キー、0.8開発版のページ分け)を読んで移し、上限(60件)で止まること。
let errors = 0;
const ok = (c, m) => { if (!c) { errors++; console.log("NG  " + m); } };
const P = await imp("estates/plots.js");
const W = globalThis.__stubWorld;
const bytes = (v) => Buffer.byteLength(typeof v === "string" ? v : JSON.stringify(v), "utf8");
const mk = (k, owner, c, n = 3) => ({ id: "d" + (1700000000000 + k).toString(36), dim: "minecraft:overworld", ax: c, az: c, n, owner, day: 123,
  plots: Array.from({ length: n * n }, (_, q) => ({ i: q % n, j: Math.floor(q / n), ok: true, y: 64 })) });
const town = (D) => "bmh:town:" + D.id;
const clearAll = () => { for (const id of [...W.getDynamicPropertyIds()]) if (id.startsWith("bmh:town") || id.startsWith("bmh:districts") || id.startsWith("bmh:plot") || id === "bmh:land_sync") W.setDynamicProperty(id, undefined); P.plotsReset(); };
const legacyKeys = () => W.getDynamicPropertyIds().filter((id) => id === "bmh:districts" || id.startsWith("bmh:districts:"));

// 1) 0.7.x の形(1つのキーに全部の街の配列) → 読めて、街ごとのキーと一覧に移り、古いキーは消える
clearAll();
const old = Array.from({ length: 10 }, (_, k) => mk(k, "Steve", -1234));
W.setDynamicProperty("bmh:districts", JSON.stringify(old));
ok(P.districts().length === 10 && P.districts().every((D, k) => D.id === old[k].id), `昔の形(1キー)が読めない: ${P.districts().length}`);
ok(old.every((D) => typeof W.getDynamicProperty(town(D)) === "string") && JSON.parse(W.getDynamicProperty("bmh:towns")).length === 10, "街ごとのキーと一覧に移っていない");
ok(legacyKeys().length === 0, `古いキーが残っている: ${legacyKeys()}`);
P.plotsReset(); ok(P.districts().length === 10, "移したあと、読み直せない");

// 2) 0.8開発版のページ分け(bmh:districts と :2) も読める
clearAll();
W.setDynamicProperty("bmh:districts", JSON.stringify(old.slice(0, 6))); W.setDynamicProperty("bmh:districts:2", JSON.stringify(old.slice(6)));
ok(P.districts().length === 10 && P.districts().every((D, k) => D.id === old[k].id), "ページ分けの形が読めない");
ok(legacyKeys().length === 0, "ページ分けの古いキーが残っている");

// 3) 移した書き込みが確かめられないときは、古いキーを消さない(次に読むときにやり直す)
clearAll();
W.setDynamicProperty("bmh:districts", JSON.stringify(old));
const realSet = W.setDynamicProperty;
W.setDynamicProperty = (k, v) => { if (k === town(old[3])) return; return realSet(k, v); }; // 4件目だけ書き込みが失われる
P.districts(); W.setDynamicProperty = realSet;
ok(legacyKeys().length === 1, `確かめられないのに古いキーを消した: ${legacyKeys().length}`);
ok(W.getDynamicProperty("bmh:towns") === undefined, "確かめられないのに一覧のキーを書いた(次に古い形を読まなくなる)");
P.plotsReset();
ok(P.districts().length === 10 && legacyKeys().length === 0, `やり直しで全部の街が読めて移せるはず: ${P.districts().length}件 / 古いキー ${legacyKeys().length}`);

// 4) 新しい街の追加は、その街のキーと一覧だけを書く(ほかの街は書き直さない)。最悪の大きさ(日本語32字・遠い座標・3x3)を200件でも、街のキーは上限以内
clearAll();
const writes = [];
W.setDynamicProperty = (k, v) => { if (k.startsWith("bmh:town")) writes.push(k); return realSet(k, v); };
for (let k = 0; k < 200; k++) P.addDistrict(mk(k, "あ".repeat(32), -29999999 + k * 200));
W.setDynamicProperty = realSet;
ok(writes.length === 400, `1件の追加で書いた街のキーが2つ(その街と一覧)ではない: 200件で ${writes.length} 回`);
let maxBytes = 0; for (let k = 0; k < 200; k++) maxBytes = Math.max(maxBytes, bytes(W.getDynamicProperty(town(mk(k, "x", 0)))));
ok(maxBytes <= 32767, `街1件のキーが上限を超える: ${maxBytes}`);
P.plotsReset();
const back = P.districts();
ok(back.length === 200 && back.every((D, k) => D.id === mk(k, "x", 0).id), `読み直した結果(順番を含む)が違う: ${back.length}件`);

// 5) 上限(60件): 59件ならまだ作れて、60件で止まる
clearAll();
for (let k = 0; k < 59; k++) P.addDistrict(mk(k, "Steve_Alex12", -1234));
ok(P.districtsFull() === false, "59件で止まっている");
P.addDistrict(mk(59, "Steve_Alex12", -1234));
ok(P.districtsFull() === true, "60件で止まらない");
console.log(errors === 0 ? `OK  街の保存(街ごとのキー。昔の形も移せる。最悪の大きさでも街1件 最大 ${maxBytes} バイト)` : `${errors} 件の問題`);
process.exit(errors ? 1 : 0);
