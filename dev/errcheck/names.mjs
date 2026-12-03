// 名前の検査: ① 宣言も import もされていない名前の参照(= 実行時に ReferenceError になる)
//             ② import しているのに、相手のファイルが export していない名前
//             ③ 存在しないファイルの import
// 使い方: node dev/errcheck/names.mjs <scripts のパス>   終了コード: 問題があれば 1
import fs from "node:fs";
import path from "node:path";
import { parse, jsFiles, rel } from "./lib.mjs";
const root = path.resolve(process.argv[2] ?? "scripts");
const GLOBALS = new Set(("undefined NaN Infinity globalThis console Math JSON Object Array Map Set WeakMap WeakSet WeakRef Promise Number String Boolean Date Error TypeError RangeError SyntaxError ReferenceError RegExp Symbol parseInt parseFloat isNaN isFinite BigInt Uint8Array Int8Array Uint16Array Int16Array Uint32Array Int32Array Float32Array Float64Array ArrayBuffer DataView Intl structuredClone encodeURIComponent decodeURIComponent encodeURI decodeURI escape unescape Reflect Proxy arguments queueMicrotask").split(" "));
const problems = [];
const exportsOf = new Map(); // file -> Set(name) | "*"
const parsed = new Map();
for (const f of jsFiles(root)) { try { parsed.set(f, parse(f)); } catch (e) { problems.push({ kind: "構文エラー", file: rel(root, f), line: e.loc?.line ?? 0, msg: e.message }); } }
for (const [f, { ast }] of parsed) {
  const ex = new Set();
  for (const n of ast.body) {
    if (n.type === "ExportNamedDeclaration") {
      if (n.declaration) { if (n.declaration.id) ex.add(n.declaration.id.name); else for (const d of n.declaration.declarations) collectPattern(d.id, (x) => ex.add(x)); }
      for (const s of n.specifiers) ex.add(s.exported.name);
    } else if (n.type === "ExportDefaultDeclaration") ex.add("default");
  }
  exportsOf.set(f, ex);
}
function collectPattern(p, cb) {
  if (!p) return;
  if (p.type === "Identifier") cb(p.name);
  else if (p.type === "ObjectPattern") for (const x of p.properties) collectPattern(x.type === "RestElement" ? x.argument : x.value, cb);
  else if (p.type === "ArrayPattern") for (const x of p.elements) collectPattern(x, cb);
  else if (p.type === "RestElement") collectPattern(p.argument, cb);
  else if (p.type === "AssignmentPattern") collectPattern(p.left, cb);
}
class Scope { constructor(parent) { this.parent = parent; this.names = new Set(); } has(n) { for (let s = this; s; s = s.parent) if (s.names.has(n)) return true; return false; } }
// 関数本体と、ブロックの中の var / 関数宣言を先に集める(巻き上げ)
function hoist(node, scope, isFunctionScope) {
  (function visit(n, top) {
    if (!n || typeof n.type !== "string") return;
    switch (n.type) {
      case "FunctionDeclaration": scope.names.add(n.id.name); return; // 中身には入らない
      case "FunctionExpression": case "ArrowFunctionExpression": case "ClassExpression": return;
      case "VariableDeclaration": if (n.kind === "var" || top) for (const d of n.declarations) collectPattern(d.id, (x) => scope.names.add(x)); if (n.kind === "var") for (const d of n.declarations) visit(d.init, false); return;
      case "ClassDeclaration": if (top) scope.names.add(n.id.name); return;
    }
    if (n.type === "BlockStatement" && !top) { /* 中の var は関数スコープ。let/const は別のブロック */ for (const c of n.body) visitVarOnly(c); return; }
    for (const k of Object.keys(n)) { const v = n[k]; if (Array.isArray(v)) v.forEach((c) => c && typeof c.type === "string" && visit(c, false)); else if (v && typeof v.type === "string") visit(v, false); }
  })(node, true);
  function visitVarOnly(n) {
    if (!n || typeof n.type !== "string") return;
    if (n.type === "VariableDeclaration") { if (n.kind === "var") for (const d of n.declarations) collectPattern(d.id, (x) => scope.names.add(x)); return; }
    if (n.type === "FunctionDeclaration") return; // ブロック内の関数宣言はそのブロックのもの
    if (n.type === "FunctionExpression" || n.type === "ArrowFunctionExpression" || n.type === "ClassDeclaration" || n.type === "ClassExpression") return;
    for (const k of Object.keys(n)) { const v = n[k]; if (Array.isArray(v)) v.forEach((c) => c && typeof c.type === "string" && visitVarOnly(c)); else if (v && typeof v.type === "string") visitVarOnly(v); }
  }
}
function lexicalOf(body, scope) {
  for (let s of body) {
    if ((s.type === "ExportNamedDeclaration" || s.type === "ExportDefaultDeclaration") && s.declaration) s = s.declaration;
    if (s.type === "VariableDeclaration" && s.kind !== "var") for (const d of s.declarations) collectPattern(d.id, (x) => scope.names.add(x));
    else if (s.type === "FunctionDeclaration") scope.names.add(s.id.name);
    else if (s.type === "ClassDeclaration") scope.names.add(s.id.name);
  }
}
for (const [f, { ast }] of parsed) {
  const file = rel(root, f);
  const top = new Scope(null);
  for (const n of ast.body) {
    if (n.type === "ImportDeclaration") {
      const target = n.source.value;
      for (const s of n.specifiers) top.names.add(s.local.name);
      if (target.startsWith(".")) {
        const tp = path.resolve(path.dirname(f), target);
        if (!fs.existsSync(tp)) { problems.push({ kind: "存在しないファイルの import", file, line: n.loc.start.line, msg: `${target}` }); continue; }
        const ex = exportsOf.get(tp);
        if (ex) for (const s of n.specifiers) {
          if (s.type === "ImportSpecifier" && !ex.has(s.imported.name)) problems.push({ kind: "相手が export していない名前", file, line: n.loc.start.line, msg: `${s.imported.name} は ${target} にありません` });
        }
      }
    }
  }
  hoist(ast, top, true); lexicalOf(ast.body, top);
  function check(id, scope) {
    if (!scope.has(id.name) && !GLOBALS.has(id.name)) problems.push({ kind: "宣言も import もされていない名前", file, line: id.loc.start.line, msg: id.name });
  }
  function fn(n, scope) {
    const s = new Scope(scope);
    if (n.type === "FunctionExpression" && n.id) s.names.add(n.id.name);
    for (const p of n.params) collectPattern(p, (x) => s.names.add(x));
    s.names.add("arguments");
    if (n.body.type === "BlockStatement") { hoist(n.body, s, true); lexicalOf(n.body.body, s); }
    for (const p of n.params) visitPatternDefaults(p, s);
    if (n.body.type === "BlockStatement") for (const st of n.body.body) vis(st, s); else vis(n.body, s);
  }
  function visitPatternDefaults(p, scope) {
    if (!p) return;
    if (p.type === "AssignmentPattern") { visitPatternDefaults(p.left, scope); vis(p.right, scope); }
    else if (p.type === "ObjectPattern") for (const x of p.properties) { if (x.type === "RestElement") visitPatternDefaults(x.argument, scope); else { if (x.computed) vis(x.key, scope); visitPatternDefaults(x.value, scope); } }
    else if (p.type === "ArrayPattern") for (const x of p.elements) visitPatternDefaults(x, scope);
    else if (p.type === "RestElement") visitPatternDefaults(p.argument, scope);
  }
  function vis(n, scope) {
    if (!n || typeof n.type !== "string") return;
    switch (n.type) {
      case "Identifier": check(n, scope); return;
      case "FunctionDeclaration": case "FunctionExpression": case "ArrowFunctionExpression": fn(n, scope); return;
      case "ClassDeclaration": case "ClassExpression": { const s = new Scope(scope); if (n.id) s.names.add(n.id.name); vis(n.superClass, s); for (const m of n.body.body) { if (m.computed) vis(m.key, s); if (m.value) vis(m.value, s); if (m.body) vis(m.body, s); } return; }
      case "BlockStatement": { const s = new Scope(scope); lexicalOf(n.body, s); for (const st of n.body) vis(st, s); return; }
      case "ForStatement": case "ForInStatement": case "ForOfStatement": {
        const s = new Scope(scope);
        const decl = n.type === "ForStatement" ? n.init : n.left;
        if (decl?.type === "VariableDeclaration") for (const d of decl.declarations) collectPattern(d.id, (x) => s.names.add(x));
        if (n.type === "ForStatement") { vis(n.init, s); vis(n.test, s); vis(n.update, s); } else { vis(n.left, s); vis(n.right, s); }
        vis(n.body, s); return;
      }
      case "CatchClause": { const s = new Scope(scope); if (n.param) collectPattern(n.param, (x) => s.names.add(x)); vis(n.body, s); return; }
      case "SwitchStatement": { vis(n.discriminant, scope); const s = new Scope(scope); for (const c of n.cases) lexicalOf(c.consequent, s); for (const c of n.cases) { vis(c.test, s); for (const st of c.consequent) vis(st, s); } return; }
      case "VariableDeclaration": for (const d of n.declarations) { visitPatternDefaults(d.id, scope); vis(d.init, scope); } return;
      case "MemberExpression": vis(n.object, scope); if (n.computed) vis(n.property, scope); return;
      case "Property": if (n.computed) vis(n.key, scope); vis(n.value, scope); return;
      case "MethodDefinition": case "PropertyDefinition": if (n.computed) vis(n.key, scope); vis(n.value, scope); return;
      case "LabeledStatement": vis(n.body, scope); return;
      case "BreakStatement": case "ContinueStatement": return;
      case "ImportDeclaration": case "ExportNamedDeclaration": if (n.declaration) vis(n.declaration, scope); return;
      case "MetaProperty": return;
    }
    for (const k of Object.keys(n)) { if (k === "loc") continue; const v = n[k]; if (Array.isArray(v)) v.forEach((c) => c && typeof c.type === "string" && vis(c, scope)); else if (v && typeof v.type === "string") vis(v, scope); }
  }
  for (const st of ast.body) vis(st, top);
}
const byKind = {};
for (const p of problems) (byKind[p.kind] ??= []).push(p);
for (const [k, list] of Object.entries(byKind)) { console.log(`\n■ ${k}(${list.length}件)`); for (const p of list) console.log(`  ${p.file}:${p.line}  ${p.msg}`); }
console.log(problems.length ? `\n${problems.length} 件の問題` : "名前の検査: 問題なし");
process.exit(problems.length ? 1 : 0);
