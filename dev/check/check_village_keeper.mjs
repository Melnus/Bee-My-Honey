// 村の契約: 村人が足りないときは、統合も鐘の追加もしない(0.7.15)。蔵の門番の「倉庫を建ててもらう」の配線と文言も見る。
//   node ../dev/check/check_village_keeper.mjs scripts   (パックのルートで実行)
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
const BP = await imp("villages/blueprint.js");
const V = await imp("villages/villages.js");
const Store = await imp("villages/store.js");
const W = await imp("villages/warehouse.js");

const STRM = await imp("i18n/strings.js");
const fs = await import("node:fs");
let errors = 0;
const ok = (c, m) => { if (!c) { errors++; console.log("NG  " + m); } };
let villagers = [];
const dim = { id: "overworld", getEntities: ({ type }) => (type === "minecraft:villager_v2" ? villagers : []), getBlock: () => undefined };
globalThis.__stubWorld.getDimension = () => dim;
const msgs = [];
const player = { id: "p1", name: "t", dimension: dim, sendMessage: (m) => msgs.push(m), getDynamicProperty: () => undefined, setDynamicProperty() {} };
const mk = (extra = {}) => ({ id: "wh_k", dim: "overworld", bell: [100, 64, 100], bells: [[100, 64, 100]], blocks: [], slots: 0, placed: true, house: { ox: 96, oy: 64, oz: 96, rot: 0, stage: 5 }, ...extra });
const core = (x) => ({ dimId: "overworld", x, y: 64, z: 100 });
const reset = (rec) => { Store.whCache.clear(); Store.whCache.set(rec.id, rec); };
const nv = (n) => { villagers = Array.from({ length: n }, (_, i) => ({ id: "v" + i })); };

// 1) 既存の村の近くの新しい鐘: 村人0人 -> 断る。鐘は増えない
let rec = mk(); reset(rec); nv(0);
ok(V.requestWarehouse(player, core(120)) === "refused", "村人0人: 断る");
ok(Store.bellsOf(rec).length === 1, "村人0人: 既存の村に鐘を足さない");
// 2) 検知だけの村: 村人1人 -> 断る。鐘は増えない
rec = mk({ detectOnly: true, placed: false, house: undefined }); reset(rec); nv(1);
ok(V.requestWarehouse(player, core(120)) === "refused", "村人1人: 断る");
ok(Store.bellsOf(rec).length === 1, "検知だけの村: 村人が足りないとき鐘を足さない");
// 3) 既存の村の近くの新しい鐘: 村人2人 -> 同じ村として統合
rec = mk(); reset(rec); nv(2);
ok(V.requestWarehouse(player, core(120)) === "merged", "村人2人: 近くの村へ統合");
ok(Store.bellsOf(rec).length === 2, "村人2人: 鐘が足される");
// 4) すでに契約済みの鐘 -> 断る
rec = mk(); reset(rec); nv(3);
ok(V.requestWarehouse(player, core(100)) === "refused", "契約済みの鐘: 断る");
// 5) 文言と配線
for (const k of ["vmGateBuildBtn", "vmGateNoWarehouse"]) ok(typeof STRM.STR[k]?.ja === "string" && typeof STRM.STR[k]?.en === "string", `STR.${k} に ja/en がある`);
const rd = (p) => fs.readFileSync(path.join(root, p), "utf8");
ok(/requestWarehouse/.test(rd("common/start.js")), "start.js が requestWarehouse を村の口に渡す");
ok(/requestWarehouse/.test(rd("ui/village-menu.js")) && /vmGateBuildBtn/.test(rd("ui/village-menu.js")), "蔵の門番の画面にボタンがある");
if (errors) { console.log(`NG  ${errors}件`); process.exit(1); }
console.log("OK  村の契約の人数の関門・蔵の門番からの倉庫");
