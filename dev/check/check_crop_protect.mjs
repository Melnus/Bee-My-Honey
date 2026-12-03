// 建物の保護から、収穫できる作物を外す(0.7.7)の検算(Node 20+)。
//   node dev/check/check_crop_protect.mjs scripts      (パックのルートで実行)
// グリーンハウスの作物(小麦・ニンジン・ジャガイモ・ビートルート・サトウキビ・竹・ネザーウォート 等)は壊せる。
// 農地・土・泥・草ブロックは、保護のまま。
import { register } from "node:module";
import path from "node:path";
import { pathToFileURL } from "node:url";
register("data:text/javascript," + encodeURIComponent(`
  export async function resolve(s,c,n){ if (s.startsWith("@minecraft/")) return {url:"data:text/javascript,stub",shortCircuit:true}; return n(s,c); }
  export async function load(u,c,n){ if (u==="data:text/javascript,stub") return {format:"module",shortCircuit:true,source:"export const world={beforeEvents:{},afterEvents:{},getDynamicProperty(){},setDynamicProperty(){},getDay(){return 1},getPlayers(){return []},getAllPlayers(){return []},getDimension(){}};export const system={run(){},runInterval(){},runTimeout(){},afterEvents:{},beforeEvents:{}};export default {};"}; return n(u,c); }
`));
let errors = 0;
const eq = (a, b, m) => { if (a !== b) { console.log(`NG  ${m}: ${a} vs ${b}`); errors++; } };
const root = path.resolve(process.argv[2] ?? "scripts");
const { CUSTOMS } = await import(pathToFileURL(path.join(root, "data/customs/index.js")).href);
const src = (await import("node:fs")).readFileSync(path.join(root, "villages/villages.js"), "utf8");
const set = new Set([...src.matchAll(/"(minecraft:[a-z_]+)"/g)].map((m) => m[1]).slice(0, 0)); // (ソースの文字列は使わない)
const gh = CUSTOMS.find((c) => c.id === "custom:greenhouse");
const names = new Set(Object.values(gh.palette).map((p) => p[0]));
const block = src.slice(src.indexOf("export const HARVESTABLE_CROPS"), src.indexOf("export function whRebuildSet"));
const crops = new Set([...block.matchAll(/"(minecraft:[a-z_]+)"/g)].map((m) => m[1]));
for (const id of ["wheat", "carrots", "potatoes", "beetroot", "melon_stem", "pumpkin_stem", "reeds", "bamboo", "nether_wart"]) {
  eq(names.has("minecraft:" + id), true, "グリーンハウスに使われている: " + id);
  eq(crops.has("minecraft:" + id), true, "収穫できる作物として保護から外れる: " + id);
}
for (const id of ["farmland", "mud", "grass_block", "dirt", "spruce_planks", "chest", "hopper"]) eq(crops.has("minecraft:" + id), false, "保護のまま: " + id);
console.log(errors === 0 ? "OK  作物の保護" : `${errors} 件の問題`);
process.exit(errors ? 1 : 0);
