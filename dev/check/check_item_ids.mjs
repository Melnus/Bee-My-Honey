// 品目IDが、ゲームの正式なアイテム一覧(dev/check/mojang-item-ids.txt。作者がサンプルから取ったメタデータ mojang-items.json の name 一覧)にあるかを確かめる。
//   node dev/check/check_item_ids.mjs scripts      (パックのルートで実行)
// 対象: 取引リスト(data/exchange-items-data.js)・郵便販売カタログ・生鮮市場・バルク/現物の相場(COMMODITIES)・苗木/レコードなどのカタログ
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
const root = path.resolve(process.argv[2] ?? "scripts");
const ids = new Set(fs.readFileSync(new URL("./mojang-item-ids.txt", import.meta.url), "utf8").split("\n").filter(Boolean));
const read = (f) => fs.readFileSync(path.join(root, f), "utf8");
let bad = 0;
const check = (label, list) => { const miss = [...new Set(list)].filter((i) => !ids.has(i)); if (miss.length) { bad++; console.log("NG  " + label + ": " + miss.join(", ")); } };
const all = (s) => [...s.matchAll(/minecraft:([a-z0-9_]+)/g)].map((m) => "minecraft:" + m[1]);
// 取引リスト: ["id","名前"] の形
const tree = [...read("data/exchange-items-data.js").matchAll(/\[\s*"([a-z0-9_]+)",\s*"[^"]*"\s*\]/g)].map((m) => "minecraft:" + m[1]);
if (tree.length !== 305) { bad++; console.log("NG  取引リストの品目数: " + tree.length); }
check("取引リスト", tree);
for (const f of ["data/mail-order-data.js", "data/fresh-market-data.js", "data/market-data.js", "data/mob-trade-data.js", "data/item-catalog.js", "data/food-data.js"]) check(f, all(read(f)));
// レシピ表: M("id") と "minecraft:id"。レコード(music_disc)は入手ペースの共通キーで、アイテムIDではない。
const rec = read("data/pricing-recipes-data.js");
check("data/pricing-recipes-data.js", [...all(rec), ...[...rec.matchAll(/\bM\("([a-z0-9_]+)"\)/g)].map((m) => "minecraft:" + m[1])].filter((i) => i !== "minecraft:music_disc"));
// 使っている全IDを、公式のID一覧と突き合わせる(economy/id-audit.js: 取引リスト・レシピ・相場・通販・動物交易・食品・建材・労働・職能ライセンス・自動レシピが参照するID)。
// 実行時の検査(bmh:itemcheck)と同じ関数。ブロック専用のID(ワールドに置くだけの物)は、アイテムの一覧にないので除く。
{
  globalThis.__stubWorld = globalThis.__stubWorld ?? { getDay: () => 1, getDynamicProperty() {}, setDynamicProperty() {}, getPlayers: () => [], beforeEvents: {}, afterEvents: {} };
  const { register } = await import("node:module");
  register("data:text/javascript," + encodeURIComponent(`export async function resolve(s,c,n){if(s.startsWith("@minecraft/"))return{url:"data:text/javascript,stub",shortCircuit:true};return n(s,c)} export async function load(u,c,n){if(u==="data:text/javascript,stub")return{format:"module",shortCircuit:true,source:"export const world=globalThis.__stubWorld;export const system={run(f){f()},runInterval(){},runTimeout(){},afterEvents:{scriptEventReceive:{subscribe(){}}}};export class ItemStack{};export const EnchantmentTypes={get(){}};export const ItemTypes={getAll:()=>[]};export const EquipmentSlot={};export const PlayerPermissionLevel={};"};return n(u,c)}`));
  const A = await import(pathToFileURL(path.join(root, "economy/id-audit.js")).href);
  const r = A.auditItemIds((id) => ids.has(id));
  const BLOCK_ONLY = /^minecraft:(water|lava|fire|air|carrots|potatoes|pumpkin_stem|melon_stem|redstone_wire|unlit_redstone_torch|reeds)$/;
  const badIds = r.bad.filter((b) => !BLOCK_ONLY.test(b.id));
  if (badIds.length) { bad++; console.log("NG  存在しないID: " + badIds.map((b) => `${b.id} <- ${b.from}`).join(", ")); }
  if (r.noNs.length) { bad++; console.log("NG  名前空間なしのID: " + r.noNs.map((b) => `${b.id} <- ${b.from}`).join(", ")); }
  console.log(`    ID検品: ${r.checked}件を確認`);
}
console.log(bad === 0 ? "OK" : bad + " problem(s)");
process.exit(bad ? 1 : 0);
