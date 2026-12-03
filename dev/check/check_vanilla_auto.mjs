// バニラ品の自動対応の検算(Node 20+)。
//   node dev/check/check_vanilla_auto.mjs scripts      (パックのルートで実行)
// 公式のID一覧(dev/check/mojang-item-ids.txt)の全件について、取引リストに載せる品なら、日本語名・値段(レシピ)・小分類が決まることを確かめる。
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
const root = path.resolve(process.argv[2] ?? "scripts");
const imp = (rel) => import(pathToFileURL(path.join(root, rel)).href);
const VA = await imp("data/vanilla-auto.js");
const RC = await imp("data/pricing-recipes-data.js");
const TREE = (await imp("data/exchange-items-data.js")).EXCHANGE_TREE;
const ids = fs.readFileSync(new URL("./mojang-item-ids.txt", import.meta.url), "utf8").split("\n").filter(Boolean);
const listed = new Set();
for (const c of TREE) for (const gr of c.groups) for (const [s] of gr.items) listed.add(s.includes(":") ? s : "minecraft:" + s);
let noName = [], noPrice = [], n = 0;
for (const id of ids) {
  if (VA.isAutoExcluded(id)) continue;
  n++;
  if (!VA.vanillaNameJa(id) && !listed.has(id)) noName.push(id.replace("minecraft:", ""));
  if (!RC.PRICING_RECIPES[id] && !VA.autoRecipe(id)) noPrice.push(id.replace("minecraft:", ""));
}
console.log(`対象 ${n} 件 / 名前なし ${noName.length} / 値段なし ${noPrice.length}`);
if (noName.length) console.log("名前なし: " + noName.join(" "));
if (noPrice.length) console.log("値段なし: " + noPrice.join(" "));
process.exit(noName.length || noPrice.length ? 1 : 0);
