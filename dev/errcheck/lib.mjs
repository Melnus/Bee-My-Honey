// errcheck 共通: パックの JS を読み込む部品(acorn は /opt/npm-tools にあるものを使う)
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
const require = createRequire("/opt/npm-tools/node_modules/");
export const acorn = require("acorn");
export const walk = require("acorn-walk");
export function jsFiles(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? jsFiles(path.join(dir, e.name)) : e.name.endsWith(".js") ? [path.join(dir, e.name)] : []);
}
export function parse(file) {
  const src = fs.readFileSync(file, "utf8");
  const comments = [];
  const ast = acorn.parse(src, { ecmaVersion: "latest", sourceType: "module", locations: true, onComment: comments });
  return { src, ast, comments };
}
// そのノードを含む関数の名前(無ければ「(トップレベル)」)
export function enclosingFunctionName(ast, pos) {
  let best = null;
  walk.full(ast, (n) => {
    if ((n.type === "FunctionDeclaration" || n.type === "FunctionExpression" || n.type === "ArrowFunctionExpression") && n.start <= pos && pos < n.end) {
      if (!best || n.start >= best.start) best = n;
    }
  });
  if (!best) return "(トップレベル)";
  if (best.id) return best.id.name;
  // const f = () => {} / プロパティ / 引数のコールバック
  let name = "(無名の関数)";
  walk.fullAncestor(ast, (n, st, anc) => {
    if (n === best) {
      const p = anc[anc.length - 2];
      if (p?.type === "VariableDeclarator" && p.id.type === "Identifier") name = p.id.name;
      else if (p?.type === "Property" && p.key.name) name = p.key.name;
      else if (p?.type === "CallExpression") name = "(コールバック: " + (p.callee.property?.name ?? p.callee.name ?? "?") + ")";
    }
  });
  return name;
}
export const rel = (root, f) => path.relative(root, f);
