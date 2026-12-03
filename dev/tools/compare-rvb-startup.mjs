import { register } from "node:module";
import { pathToFileURL } from "node:url";
import path from "node:path";
import crypto from "node:crypto";
const log = [];
globalThis.__log = log;
globalThis.__deep = (p) => { const f = function () {}; return new Proxy(f, {
  get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : k === "then" ? undefined : typeof k === "symbol" ? undefined : globalThis.__deep(p + "." + String(k))),
  apply: (t, th, args) => { log.push(p + "(" + args.map((a) => typeof a === "function" ? "fn#" + crypto.createHash("md5").update(a.toString().replace(/\s+/g, "")).digest("hex").slice(0, 8) : typeof a === "string" ? JSON.stringify(a).slice(0, 40) : typeof a).join(",") + ")"); return globalThis.__deep(p + "()"); },
  construct: () => globalThis.__deep(p + "#new") }); };
register("data:text/javascript," + encodeURIComponent(`
 export async function resolve(s,c,n){ if (s.startsWith("@minecraft/")) return {url:"data:text/javascript,stub:"+s,shortCircuit:true}; return n(s,c); }
 export async function load(u,c,n){ if (u.startsWith("data:text/javascript,stub:")) return {format:"module",shortCircuit:true,source:
 "const d = globalThis.__deep; export const world=d('world'), system=d('system'), BlockPermutation=d('BP'), BlockVolume=class{}, ItemStack=class{}, ActionFormData=class{}, ModalFormData=class{}, MessageFormData=class{};"}; return n(u,c); }
`));
await import(pathToFileURL(path.join(path.resolve(process.argv[2]), "main.js")).href);
console.log(log.join("\n"));
