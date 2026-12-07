// 村の倉庫の「クエスト」看板: 看板の位置から村を探せるか(下右の1枚だけ。回転にも追従する)。
//   node ../dev/check/check_village_sign.mjs scripts   (パックのルートで実行)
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
let errors = 0;
const ok = (c, m) => { if (!c) { errors++; console.log("NG  " + m); } };
for (const rot of [0, 1, 2, 3]) {
  const rec = { id: "wh_t" + rot, dim: "overworld", house: { ox: 100, oy: 64, oz: 200, rot } };
  Store.whCache.set(rec.id, rec);
  const [dx, dy, dz] = BP.rotPos(BP.HOUSE_SIGNS[3], rot);
  const at = { x: 100 + dx, y: 64 + dy, z: 200 + dz };
  ok(W.questSignVillage("overworld", at)?.id === rec.id, `rot${rot}: クエスト看板の位置で村が見つかる`);
  for (let i = 0; i < 3; i++) {
    const [ex, ey, ez] = BP.rotPos(BP.HOUSE_SIGNS[i], rot);
    ok(W.questSignVillage("overworld", { x: 100 + ex, y: 64 + ey, z: 200 + ez }) === null, `rot${rot}: ほかの3枚(${i})では開かない`);
  }
  ok(W.questSignVillage("nether", at) === null, `rot${rot}: 別の次元では見つからない`);
  Store.whCache.delete(rec.id);
}
if (errors) { console.log(`NG  ${errors}件`); process.exit(1); }
console.log("OK  クエスト看板の位置");
