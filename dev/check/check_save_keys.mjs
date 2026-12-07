// セーブデータの互換性の検算: dev/save-keys.txt にある動的プロパティのキーが、コードから消えていないこと。
//   新しいキーを足すのは自由(足したら `node dev/tools/save-keys.mjs scripts > dev/save-keys.txt` で一覧を作り直す)。
//   既存のキーを消す・名前を変えるときは、migration.js で古い記録を新しいキーへ移してから一覧を直す。
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(process.argv[2] ?? "scripts");
const base = path.resolve(here, "../save-keys.txt");
const gen = spawnSync("node", [path.resolve(here, "../tools/save-keys.mjs"), root], { encoding: "utf8" });
if (gen.status !== 0) { console.log("NG  キー一覧を作れません: " + gen.stderr); process.exit(1); }
const now = new Set(gen.stdout.split("\n").filter(Boolean));
const had = fs.existsSync(base) ? fs.readFileSync(base, "utf8").split("\n").filter(Boolean) : [];
const lost = had.filter((k) => !now.has(k));
if (lost.length) { console.log("NG  コードから消えた保存キー(既存のワールドの記録が読めなくなる恐れ): " + lost.join(", ")); process.exit(1); }
const added = [...now].filter((k) => !had.includes(k));
console.log(`OK  保存キー(${had.length}件が残っている${added.length ? `。新しいキー ${added.length} 件は一覧に未記録: save-keys.mjs で作り直す` : ""})`);
