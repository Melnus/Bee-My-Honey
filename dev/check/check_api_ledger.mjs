// マイクラAPIの使用台帳(dev/api-ledger.md)の検算: コードが使っているAPIの名前が、台帳に全部載っていること。
//   新しいAPIを使い始めたら `node dev/tools/api-ledger.mjs scripts > dev/api-ledger.md` で台帳を作り直す(差分が「何を使い始めたか」の記録になる)。
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(process.argv[2] ?? "scripts");
const ledgerPath = path.resolve(here, "../api-ledger.md");
const gen = spawnSync("node", [path.resolve(here, "../tools/api-ledger.mjs"), root], { encoding: "utf8" });
if (gen.status !== 0) { console.log("NG  台帳を作れません: " + gen.stderr); process.exit(1); }
const names = (md) => new Set([...md.matchAll(/^\| `([^`]+)` \|/gm)].map((m) => m[1]));
const have = names(fs.existsSync(ledgerPath) ? fs.readFileSync(ledgerPath, "utf8") : "");
const now = names(gen.stdout);
const added = [...now].filter((n) => !have.has(n));
if (added.length) { console.log("NG  台帳に無いAPIの使用: " + added.join(", ") + "\n    node dev/tools/api-ledger.mjs scripts > dev/api-ledger.md で台帳を作り直してください"); process.exit(1); }
console.log(`OK  APIの使用台帳(${now.size}件)`);
