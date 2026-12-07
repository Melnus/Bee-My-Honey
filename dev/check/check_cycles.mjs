// 依存の検算: ファイルの循環と、フォルダ(層)をまたぐ import の逆流を見張る。
//   node dev/check/check_cycles.mjs scripts
// 1) ファイル同士が輪になる import(循環)は、下の ALLOWED_CYCLES に書いたものだけ許す。新しい循環は失敗する。
// 2) フォルダをまたぐ import は、いまの形(ALLOWED_EDGES)を基準にして、新しい向きが増えたら失敗する。
//    意図して新しい向きを足すときは、ここと dev/ARCHITECTURE.md を一緒に直す。
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(process.argv[2] ?? "scripts");

// 許す循環: メニュー同士の「進む / 戻る」。import した関数を、どちらも関数の中でしか呼ばない(読み込み順に左右されない)ものだけ。
const ALLOWED_CYCLES = [
  ["ui/core-menu.js", "ui/village-menu.js"],
  ["ui/bank-menu.js", "ui/forex-menu.js", "ui/futures-menu.js", "ui/loan-menu.js", "ui/stock-menu.js", "ui/trading-menu.js"]
].map((g) => g.slice().sort().join("|"));

// 許すフォルダ間の向き(from -> to)。main.js は全体の組み立て役なので対象外。
const ALLOWED_EDGES = new Set(`
commands>common commands>diag commands>estates commands>villages
common>commands common>diag common>economy common>estates common>i18n common>villages
data>diag data>economy
diag>common
economy>common economy>data economy>diag economy>i18n economy>ui
estates>common estates>data estates>diag estates>economy estates>villages
i18n>diag
trader>diag trader>i18n
ui>common ui>data ui>diag ui>economy ui>i18n ui>villages
villages>common villages>diag villages>economy villages>estates villages>i18n
`.split(/\s+/).filter(Boolean));

function walk(d) {
  return fs.readdirSync(d, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(path.join(d, e.name)) : e.name.endsWith(".js") ? [path.join(d, e.name)] : []);
}
const rel = (f) => path.relative(root, f).split(path.sep).join("/");
const files = walk(root);
const graph = new Map();
for (const f of files) {
  const src = fs.readFileSync(f, "utf8");
  const deps = [];
  for (const m of src.matchAll(/(?:import|export)[^'"`;]*?from\s*["'](\.[^"']+)["']|import\s*["'](\.[^"']+)["']/g)) {
    deps.push(rel(path.resolve(path.dirname(f), m[1] ?? m[2])));
  }
  graph.set(rel(f), deps);
}

// 強連結成分(Tarjan)
let idx = 0; const st = [], on = new Set(), ix = new Map(), low = new Map(), sccs = [];
function sc(v) {
  ix.set(v, idx); low.set(v, idx); idx++; st.push(v); on.add(v);
  for (const w of graph.get(v) ?? []) {
    if (!graph.has(w)) continue;
    if (!ix.has(w)) { sc(w); low.set(v, Math.min(low.get(v), low.get(w))); }
    else if (on.has(w)) low.set(v, Math.min(low.get(v), ix.get(w)));
  }
  if (low.get(v) === ix.get(v)) { const c = []; let w; do { w = st.pop(); on.delete(w); c.push(w); } while (w !== v); if (c.length > 1) sccs.push(c); }
}
for (const v of graph.keys()) if (!ix.has(v)) sc(v);

let errors = 0;
for (const c of sccs) {
  if (!ALLOWED_CYCLES.includes(c.slice().sort().join("|"))) {
    console.log(`NG  新しい循環(${c.length}ファイル): ${c.sort().join(", ")}`); errors++;
  }
}
const seen = new Set();
for (const [f, deps] of graph) {
  if (f === "main.js") continue;
  const a = f.includes("/") ? f.split("/")[0] : "(root)";
  for (const d of deps) {
    const b = d.includes("/") ? d.split("/")[0] : "(root)";
    if (a === b) continue;
    const k = `${a}>${b}`;
    if (!ALLOWED_EDGES.has(k) && !seen.has(k)) { seen.add(k); console.log(`NG  新しいフォルダ間の向き ${a} -> ${b}  (例: ${f} が ${d} を import)`); errors++; }
  }
}
console.log(errors === 0 ? `OK  循環とフォルダ間の向き(${files.length}ファイル)` : `${errors} 件の問題`);
process.exit(errors ? 1 : 0);
