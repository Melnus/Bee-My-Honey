// セーブデータ(動的プロパティ)のキーの一覧を作る。  node dev/tools/save-keys.mjs [scripts] > dev/save-keys.txt
//   ${...} の部分は * にそろえる。check_save_keys.mjs が、この一覧にあるキーがコードから消えていないかを見る
//   (キー名を変えると、既存のワールドの記録が読めなくなる。変えるなら migration.js で移す)。
import fs from "node:fs";
import path from "node:path";
const root = path.resolve(process.argv[2] ?? "scripts");
function walk(d) { return fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(path.join(d, e.name)) : e.name.endsWith(".js") ? [path.join(d, e.name)] : []); }
const keys = new Set();
for (const f of walk(root)) {
  const s = fs.readFileSync(f, "utf8");
  for (const m of s.matchAll(/(?:get|set)DynamicProperty\(\s*(["'`])((?:\\.|(?!\1)[^\\])*)\1/g)) keys.add(m[2].replace(/\$\{[^}]*\}/g, "*"));
}
console.log([...keys].sort().join("\n"));
