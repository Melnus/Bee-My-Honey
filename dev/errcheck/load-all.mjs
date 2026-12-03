// パック全体の読み込み検査: @minecraft/server を偽物に差し替えて scripts/main.js を読み込み、
// 起動時に登録される購読・定期処理(init_*)まで走らせる。import の誤り・起動時の例外・循環参照の初期化順を見つける。
// 使い方: node dev/errcheck/load-all.mjs <scripts のパス>
import { register } from "node:module";
import { pathToFileURL } from "node:url";
import path from "node:path";
import { parse, jsFiles } from "./lib.mjs";
const root = path.resolve(process.argv[2] ?? "scripts");
const names = new Set();
for (const f of jsFiles(root)) for (const n of parse(f).ast.body) if (n.type === "ImportDeclaration" && n.source.value.startsWith("@minecraft/")) for (const s of n.specifiers) if (s.type === "ImportSpecifier") names.add(s.imported.name);
globalThis.__deep = () => { const f = function () {}; return new Proxy(f, { get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : k === "then" ? undefined : typeof k === "symbol" ? undefined : globalThis.__deep()), apply: () => globalThis.__deep(), construct: () => globalThis.__deep() }); };
const src = "const d = globalThis.__deep; " + [...names].map((n) => `export const ${n} = d();`).join(" ");
register("data:text/javascript," + encodeURIComponent(`
 export async function resolve(s,c,n){ if (s.startsWith("@minecraft/")) return {url:"data:text/javascript,stub",shortCircuit:true}; return n(s,c); }
 export async function load(u,c,n){ if (u==="data:text/javascript,stub") return {format:"module",shortCircuit:true,source:${JSON.stringify(src)}}; return n(u,c); }
`));
try { await import(pathToFileURL(path.join(root, "main.js")).href); console.log("読み込み OK(" + names.size + " 個の API 名を偽物にした)"); }
catch (e) { console.log("読み込みに失敗: " + (e.stack ?? e)); process.exit(1); }
