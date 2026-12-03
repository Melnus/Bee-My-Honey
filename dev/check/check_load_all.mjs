// errcheck の全体読み込み(起動時の例外・import の誤り)を検算に組み込む。
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
const here = path.dirname(fileURLToPath(import.meta.url));
const r = spawnSync("node", [path.join(here, "../errcheck/load-all.mjs"), process.argv[2] ?? "scripts"], { encoding: "utf8" });
process.stdout.write(r.stdout ?? ""); process.stderr.write(r.stderr ?? "");
process.exit(r.status ?? 1);
