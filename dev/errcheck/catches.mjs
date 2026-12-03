// エラーの握り潰しの一覧。どこで・何を try していて・捨てているのかを出す。
//   記録あり  = noteError で記録している(/scriptevent bmh:errors で見える)
//   ログあり  = console.warn / reportError などに出している
//   無言      = 捨てるだけ(要確認)  ← instrument.mjs を通していない catch や、中身はあるが何も記録しないもの
// 使い方: node dev/errcheck/catches.mjs <scripts のパス> [--detail]
import path from "node:path";
import { parse, jsFiles, rel, enclosingFunctionName, walk } from "./lib.mjs";
const root = path.resolve(process.argv[2] ?? "scripts");
const detail = process.argv.includes("--detail");
const rows = [];
for (const f of jsFiles(root)) {
  const { src, ast } = parse(f);
  walk.fullAncestor(ast, (n, st, anc) => {
    if (n.type !== "CatchClause") return;
    const text = src.slice(n.start, n.end);
    const kind = /noteError\(/.test(text) ? "記録あり" : /console\.|reportError|warn\(|throw /.test(text) ? "ログあり" : "無言";
    const tryNode = anc[anc.length - 2];
    const tryText = tryNode?.type === "TryStatement" ? src.slice(tryNode.block.start + 1, tryNode.block.end - 1).replace(/\s+/g, " ").trim() : "";
    rows.push({ file: rel(root, f), line: n.loc.start.line, fn: enclosingFunctionName(ast, n.start), kind, tryText });
  });
}
const count = (k) => rows.filter((r) => r.kind === k).length;
console.log(`catch 合計 ${rows.length}: 記録あり ${count("記録あり")} / ログあり ${count("ログあり")} / 無言 ${count("無言")}`);
const per = {};
for (const r of rows) { per[r.file] ??= { "記録あり": 0, "ログあり": 0, "無言": 0 }; per[r.file][r.kind]++; }
console.log("\nファイルごと(無言の多い順)");
for (const [f, c] of Object.entries(per).sort((a, b) => b[1]["無言"] - a[1]["無言"] || (b[1]["記録あり"] - a[1]["記録あり"])).slice(0, 40)) console.log(`  ${f.padEnd(34)} 記録あり ${String(c["記録あり"]).padStart(3)}  ログあり ${String(c["ログあり"]).padStart(3)}  無言 ${String(c["無言"]).padStart(3)}`);
const silent = rows.filter((r) => r.kind === "無言");
if (silent.length) { console.log(`\n■ 無言で捨てている所(${silent.length}件): 「何を試して、失敗したらどうなるか」を確認する`); for (const r of silent) console.log(`  ${r.file}:${r.line}  ${r.fn}\n      try: ${r.tryText.slice(0, 110)}`); }
if (detail) { console.log("\n■ 記録ありの全件"); for (const r of rows.filter((x) => x.kind === "記録あり")) console.log(`  ${r.file}:${r.line}  ${r.fn}\n      try: ${r.tryText.slice(0, 110)}`); }
