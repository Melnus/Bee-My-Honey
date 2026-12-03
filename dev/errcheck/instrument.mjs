// 空の catch(エラーを黙って捨てている所)を noteError(場所, e) の呼び出しに置き換える(一度きりの変換。再実行しても二重にならない)。
// 処理の流れは変えない。変えるのは「捨てる前に記録する」ことだけ。
// 使い方: node dev/errcheck/instrument.mjs <scripts のパス> [--dry]
import fs from "node:fs";
import path from "node:path";
import { parse, jsFiles, rel, enclosingFunctionName } from "./lib.mjs";
const root = path.resolve(process.argv[2] ?? "scripts");
const dry = process.argv.includes("--dry");
let total = 0, filesChanged = 0;
for (const f of jsFiles(root)) {
  const r = rel(root, f);
  if (r.startsWith("diag/")) continue;
  const { src, ast } = parse(f);
  const edits = [];
  const empties = [];
  const walkAll = (n) => {
    if (!n || typeof n.type !== "string") return;
    if (n.type === "CatchClause" && n.body.body.length === 0) empties.push({ kind: "catch", n });
    else if (n.type === "CatchClause" && !/noteError\(|console\.|reportError|warn\(|throw /.test(src.slice(n.start, n.end))) empties.push({ kind: "silent", n }); // 中身はあるが、何も記録せず値を返すだけの catch
    if (n.type === "CallExpression" && n.callee.type === "MemberExpression" && n.callee.property.name === "catch" && n.arguments.length === 1) {
      const a = n.arguments[0];
      if ((a.type === "ArrowFunctionExpression" || a.type === "FunctionExpression") && a.body.type === "BlockStatement" && a.body.body.length === 0) empties.push({ kind: "promise", n: a });
    }
    for (const k of Object.keys(n)) { const v = n[k]; if (Array.isArray(v)) v.forEach(walkAll); else if (v && typeof v.type === "string") walkAll(v); }
  };
  walkAll(ast);
  if (empties.length === 0) continue;
  const base = r.replace(/\.js$/, "");
  for (const { kind, n } of empties) {
    const line = n.loc.start.line;
    const where = `${base}:${enclosingFunctionName(ast, n.start)}:L${line}`;
    if (kind === "silent") {
      const pname = n.param?.type === "Identifier" ? n.param.name : "e";
      const head = n.param ? src.slice(n.start, n.body.start) : "catch (e) ";
      edits.push([n.start, n.body.start + 1, `${head}{ noteError(${JSON.stringify(where)}, ${pname});`]);
    } else if (kind === "catch") {
      const pname = n.param?.type === "Identifier" ? n.param.name : "e";
      const bodyText = src.slice(n.body.start + 1, n.body.end - 1).trim(); // 中のコメントは残す
      const head = n.param ? src.slice(n.start, n.body.start) : "catch (e) ";
      edits.push([n.start, n.end, `${head}{ noteError(${JSON.stringify(where)}, ${pname});${bodyText ? " " + bodyText.replace(/\/\/(.*)$/gm, (m, c) => "/*" + c.replace(/\*\//g, "* /") + " */") : ""} }`]);
    } else {
      const p = n.params[0]?.type === "Identifier" ? n.params[0].name : "e";
      const bodyText = src.slice(n.body.start + 1, n.body.end - 1).trim();
      if (n.type === "ArrowFunctionExpression") edits.push([n.start, n.end, `(${p}) => { noteError(${JSON.stringify(where)}, ${p});${bodyText ? " " + bodyText.replace(/\/\/(.*)$/gm, (m, c) => "/*" + c.replace(/\*\//g, "* /") + " */") : ""} }`]);
      else edits.push([n.start, n.end, `function (${p}) { noteError(${JSON.stringify(where)}, ${p});${bodyText ? " " + bodyText.replace(/\/\/(.*)$/gm, (m, c) => "/*" + c.replace(/\*\//g, "* /") + " */") : ""} }`]);
    }
  }
  edits.sort((a, b) => b[0] - a[0]);
  let out = src;
  for (const [a, b, t] of edits) out = out.slice(0, a) + t + out.slice(b);
  // import を最後の import の次に足す
  const lastImport = [...ast.body].filter((n) => n.type === "ImportDeclaration").pop();
  let relImport = path.relative(path.dirname(f), path.join(root, "diag/errors.js")).split(path.sep).join("/");
  if (!relImport.startsWith(".")) relImport = "./" + relImport;
  const line = `import { noteError } from "${relImport}";\n`;
  if (!/import \{[^}]*noteError[^}]*\} from/.test(out)) {
    if (lastImport) { const shift = out.length - src.length; /* 末尾側の編集は import より後ろ */ out = out.slice(0, lastImport.end) + "\n" + line.trimEnd() + out.slice(lastImport.end); }
    else out = line + out;
  }
  total += edits.length; filesChanged++;
  if (!dry) fs.writeFileSync(f, out);
  console.log(`${edits.length}\t${r}`);
}
console.log(`合計 ${total} か所 / ${filesChanged} ファイル${dry ? "(dry-run: 書き換えていません)" : ""}`);
