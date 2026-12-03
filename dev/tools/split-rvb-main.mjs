import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
const require = createRequire("/opt/npm-tools/node_modules/");
const acorn = require("acorn"); const walk = require("acorn-walk");
const src = fs.readFileSync("mono_main.js", "utf8");
const ast = acorn.parse(src, { ecmaVersion: "latest", sourceType: "module", locations: true });
const lineOf = (p) => src.slice(0, p).split("\n").length;
const OUT = process.argv[2];
// ファイルの割り当て(開始行 → ファイル名)。ヘッダコメントの行
const PLAN = [
  [1, "base"], [302, "handshake"], [398, "bmh-link"], [514, "villages"], [1385, "engine"], [1797, "warehouse"],
  [2166, "estates"], [2922, "grade"], [3076, "mine"], [3341, "port"], [3442, "elevator"], [3599, "tools"], [3984, "build-menu"]
];
const fileOf = (line) => { let f = PLAN[0][1]; for (const [l, n] of PLAN) if (line >= l) f = n; return f; };
const stmts = ast.body.map((n, i) => ({ n, i, lead: i ? ast.body[i - 1].end : 0, line: lineOf(n.start) }));
// 文の割り当て: 先頭コメント(見出し)を含む行で判定
for (const s of stmts) { const head = src.slice(s.lead, s.n.start); const firstComment = head.search(/\S/); s.file = fileOf(firstComment >= 0 ? lineOf(s.lead + firstComment) : s.line); }
// import
const imports = []; // {source, specifiers:[{imported, local, ns}]}
for (const s of stmts) if (s.n.type === "ImportDeclaration") imports.push(s.n);
const importOwner = new Map(); // local -> {node, spec}
for (const n of imports) for (const sp of n.specifiers) importOwner.set(sp.local.name, { source: n.source.value, sp });
// 宣言名 -> 所有ファイル / 種類
const owner = new Map(); const declKind = new Map();
for (const s of stmts) {
  const n = s.n;
  if (n.type === "FunctionDeclaration") { owner.set(n.id.name, s.file); declKind.set(n.id.name, "fn"); }
  else if (n.type === "VariableDeclaration") for (const d of n.declarations) { if (d.id.type !== "Identifier") throw new Error("pattern decl at " + s.line); owner.set(d.id.name, s.file); declKind.set(d.id.name, n.kind); }
}
// 参照の収集(識別子)
function idsOf(node) {
  const out = new Set();
  walk.fullAncestor(node, (n, st, anc) => {
    if (n.type !== "Identifier") return;
    const p = anc[anc.length - 2];
    if (p && p.type === "MemberExpression" && p.property === n && !p.computed) return;
    if (p && p.type === "Property" && p.key === n && !p.computed && !p.shorthand) return;
    if (p && p.type === "MethodDefinition" && p.key === n) return;
    out.add(n.name);
  });
  return out;
}
// 複数ファイルから代入される let は shared に移す
const sharedLets = new Set();
const assignedIn = new Map();
walk.fullAncestor(ast, (n) => {
  let name = null;
  if (n.type === "AssignmentExpression" && n.left.type === "Identifier") name = n.left.name;
  if (n.type === "UpdateExpression" && n.argument.type === "Identifier") name = n.argument.name;
  if (name && declKind.get(name) === "let") { const f = fileOf(lineOf(n.start)); (assignedIn.get(name) ?? assignedIn.set(name, new Set()).get(name)).add(f); }
});
for (const [name, fs_] of assignedIn) { const o = owner.get(name); if ([...fs_].some((f) => f !== o)) sharedLets.add(name); }
console.log("shared lets:", [...sharedLets]);
// 各ファイルを組み立てる
const files = new Map();
for (const [, name] of PLAN) files.set(name, { name, decls: [], side: [], uses: new Set(), exportsNeeded: new Set() });
const rewrite = (s) => { // 文のテキスト(shared let の参照を書き換える)
  const edits = [];
  walk.fullAncestor(s.n, (n, st, anc) => {
    if (n.type !== "Identifier" || !sharedLets.has(n.name)) return;
    const p = anc[anc.length - 2];
    if (p && p.type === "MemberExpression" && p.property === n && !p.computed) return;
    if (p && p.type === "Property" && p.key === n && !p.computed) { if (p.shorthand) throw new Error("shorthand " + n.name); return; }
    if (p && p.type === "VariableDeclarator" && p.id === n) return;
    edits.push([n.start, n.end, "shared." + n.name]);
  });
  let text = ""; let pos = s.lead;
  edits.sort((a, b) => a[0] - b[0]);
  for (const [a, b, r] of edits) { text += src.slice(pos, a) + r; pos = b; }
  return text + src.slice(pos, s.n.end);
};
for (const s of stmts) {
  if (s.n.type === "ImportDeclaration") continue;
  const f = files.get(s.file);
  const used = idsOf(s.n);
  for (const u of used) f.uses.add(u);
  const isDecl = s.n.type === "FunctionDeclaration" || s.n.type === "VariableDeclaration";
  if (isDecl) {
    if (s.n.type === "VariableDeclaration" && s.n.kind === "let" && s.n.declarations.every((d) => sharedLets.has(d.id.name))) { s.moved = true; continue; }
    f.decls.push(s);
  } else f.side.push(s);
}
// 依存と export の解決
const needs = new Map(); // file -> Map(otherFile -> Set(names))
for (const f of files.values()) {
  for (const u of f.uses) {
    const o = owner.get(u);
    if (o && o !== f.name && !sharedLets.has(u)) { (needs.get(f.name) ?? needs.set(f.name, new Map()).get(f.name)); const m = needs.get(f.name); (m.get(o) ?? m.set(o, new Set()).get(o)).add(u); files.get(o).exportsNeeded.add(u); }
  }
}
// TDZ 診断: トップレベルで評価される初期化子が、他ファイルの const/let を直接参照していないか
function topEvalIds(node) { // 関数本体の外だけ
  const out = new Set();
  (function visit(n, parent) {
    if (!n || typeof n.type !== "string") return;
    if (n.type === "FunctionDeclaration" || n.type === "FunctionExpression" || n.type === "ArrowFunctionExpression") return;
    if (n.type === "Identifier") { if (!(parent && parent.type === "MemberExpression" && parent.property === n && !parent.computed) && !(parent && parent.type === "Property" && parent.key === n && !parent.computed)) out.add(n.name); return; }
    for (const k of Object.keys(n)) { const v = n[k]; if (Array.isArray(v)) v.forEach((c) => visit(c, n)); else if (v && typeof v.type === "string") visit(v, n); }
  })(node, null);
  return out;
}
for (const s of stmts) {
  if (s.n.type !== "VariableDeclaration") continue;
  for (const d of s.n.declarations) if (d.init) for (const id of topEvalIds(d.init)) { const o = owner.get(id); if (o && o !== s.file && declKind.get(id) !== "fn") console.log("TDZ?", s.file, "<-", o, id, "line", s.line); }
}
// 出力
fs.mkdirSync(OUT, { recursive: true });
const importLines = (f) => {
  const lines = [];
  const bySrc = new Map();
  for (const u of f.uses) { const io = importOwner.get(u); if (io && !owner.has(u)) (bySrc.get(io.source) ?? bySrc.set(io.source, []).get(io.source)).push(io.sp); }
  for (const n of imports) {
    const sps = bySrc.get(n.source.value); if (!sps) continue;
    const ns = sps.find((x) => x.type === "ImportNamespaceSpecifier");
    const named = sps.filter((x) => x.type === "ImportSpecifier").map((x) => x.imported.name === x.local.name ? x.local.name : `${x.imported.name} as ${x.local.name}`);
    if (ns) lines.push(`import * as ${ns.local.name} from "${n.source.value}";`);
    if (named.length) lines.push(`import { ${[...new Set(named)].join(", ")} } from "${n.source.value}";`);
  }
  const m = needs.get(f.name);
  if (m) for (const [o, names] of m) lines.push(`import { ${[...names].sort().join(", ")} } from "./${o}.js";`);
  if ([...f.uses].some((u) => sharedLets.has(u))) lines.push(`import { shared } from "./state.js";`);
  return lines;
};
const mainInits = [];
for (const f of files.values()) {
  let body = "";
  for (const s of f.decls) {
    let text = rewrite(s);
    const names = s.n.type === "FunctionDeclaration" ? [s.n.id.name] : s.n.declarations.map((d) => d.id.name);
    if (names.some((n) => f.exportsNeeded.has(n))) {
      // 先頭コメントの後ろ(宣言の先頭)に export を付ける
      const rel = s.n.start - s.lead;
      text = text.slice(0, rel) + "export " + text.slice(rel);
    }
    body += text + "\n";
  }
  let init = "";
  for (const s of f.side) init += rewrite(s).replace(/^\n+/, "\n") + "\n";
  const initName = "init_" + f.name.replace(/-/g, "_");
  let code = importLines(f).join("\n") + "\n" + body;
  if (f.side.length) { code += `\n// このファイルの起動時の処理(購読・定期処理)。main.js が決まった順に呼ぶ。\nexport function ${initName}() {\n${init}}\n`; mainInits.push([f.name, initName]); }
  fs.writeFileSync(path.join(OUT, f.name + ".js"), `// ${f.name}.js — RVB 0.1.70 の main.js を機能ごとに分割したもの(2026-11-27、動作は変えていない)\n` + code);
}
// shared 状態
const decls = [...sharedLets].map((n) => { const s = stmts.find((x) => x.n.type === "VariableDeclaration" && x.n.declarations.some((d) => d.id.name === n)); const d = s.n.declarations.find((d) => d.id.name === n); return `  ${n}: ${d.init ? src.slice(d.init.start, d.init.end) : "undefined"},`; });
fs.writeFileSync(path.join(OUT, "state.js"), `// state.js — ファイルをまたいで書き換えられる状態(分割前はモジュール内の let だった)\nexport const shared = {\n${decls.join("\n")}\n};\n`);
const order = ["base", "handshake", "bmh-link", "villages", "engine", "warehouse", "estates", "grade", "mine", "port", "elevator", "tools", "build-menu"];
let main = `// RVB 0.1.70 の main.js(4,200行のモノリス)を機能ごとに分けた入口。起動時の処理は、元の順序のまま init_* を呼ぶ。\n`;
for (const n of order) main += `import * as ${n.replace(/-/g, "_")} from "./${n}.js";\n`;
main += `\n`;
for (const n of order) { const e = mainInits.find((x) => x[0] === n); if (e) main += `${n.replace(/-/g, "_")}.${e[1]}();\n`; }
fs.writeFileSync(path.join(OUT, "main.js"), main);
console.log([...files.values()].map((f) => `${f.name}: decls ${f.decls.length}, side ${f.side.length}`).join("\n"));
