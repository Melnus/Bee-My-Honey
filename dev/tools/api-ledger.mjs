// マイクラのAPIの使用台帳を作る。  node dev/tools/api-ledger.mjs [scripts] > dev/api-ledger.md
//   マイクラ本体のアップデートで @minecraft/server などが変わったとき、「うちはどのAPIを何か所で使っているか」を
//   すぐ引けるようにする。check_api_ledger.mjs が、台帳に無い新しいAPIの使用を見つけて知らせる。
import fs from "node:fs";
import path from "node:path";
const root = path.resolve(process.argv[2] ?? "scripts");
function walk(d) { return fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(path.join(d, e.name)) : e.name.endsWith(".js") ? [path.join(d, e.name)] : []); }
const rel = (f) => path.relative(root, f).split(path.sep).join("/");
const use = new Map(); // 種類|名前 -> Set(ファイル) と回数
const add = (kind, name, f) => { const k = `${kind}|${name}`; const e = use.get(k) ?? { n: 0, files: new Set() }; e.n++; e.files.add(rel(f)); use.set(k, e); };
for (const f of walk(root)) {
  const s = fs.readFileSync(f, "utf8");
  for (const m of s.matchAll(/import\s*\{([^}]*)\}\s*from\s*["'](@minecraft\/[a-z-]+)["']/g))
    for (const n of m[1].split(",").map((x) => x.trim().split(/\s+as\s+/)[0]).filter(Boolean)) add("import " + m[2], n, f);
  for (const m of s.matchAll(/\b(?:server\.)?(world|system)\.(beforeEvents|afterEvents)\.(\w+)/g)) add("event", `${m[1]}.${m[2]}.${m[3]}`, f);
  for (const m of s.matchAll(/\b(?:server\.)?(world|system)\.(\w+)\(/g)) add("call", `${m[1]}.${m[2]}()`, f);
  for (const m of s.matchAll(/getComponent\(\s*["']([^"']+)["']/g)) add("component", m[1], f);
  for (const m of s.matchAll(/\bserver\.(\w+)\b(?!\.(?:world|system)\b)/g)) if (/^[A-Z]/.test(m[1])) add("class", m[1], f);
}
const kinds = ["import @minecraft/server", "import @minecraft/server-ui", "class", "call", "event", "component"];
const out = ["# マイクラAPIの使用台帳", "", "`node dev/tools/api-ledger.mjs scripts > dev/api-ledger.md` で作り直す。`check_api_ledger.mjs` が、ここに無い新しい使い方を見つけると失敗する。",
  "マイクラ本体のアップデートの更新情報と、この表を見比べて、影響のある所を先に直す。", ""];
for (const kind of kinds) {
  const rows = [...use.entries()].filter(([k]) => k.startsWith(kind + "|")).map(([k, v]) => [k.slice(kind.length + 1), v]).sort((a, b) => b[1].n - a[1].n || a[0].localeCompare(b[0]));
  if (!rows.length) continue;
  out.push(`## ${kind}`, "", "| 名前 | 回数 | ファイル数 | 主な場所 |", "|---|---:|---:|---|");
  for (const [name, v] of rows) out.push(`| \`${name}\` | ${v.n} | ${v.files.size} | ${[...v.files].sort().slice(0, 3).join(", ")}${v.files.size > 3 ? " ほか" : ""} |`);
  out.push("");
}
console.log(out.join("\n"));
