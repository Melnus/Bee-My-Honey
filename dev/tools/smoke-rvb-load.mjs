import { register } from "node:module";
import { pathToFileURL } from "node:url";
import path from "node:path";
globalThis.__deep = () => { const f = function () {}; return new Proxy(f, { get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : k === "then" ? undefined : globalThis.__deep()), apply: () => globalThis.__deep(), construct: () => globalThis.__deep() }); };
register("data:text/javascript," + encodeURIComponent(`
 export async function resolve(s,c,n){ if (s.startsWith("@minecraft/")) return {url:"data:text/javascript,stub:"+s,shortCircuit:true}; return n(s,c); }
 export async function load(u,c,n){ if (u.startsWith("data:text/javascript,stub:")) return {format:"module",shortCircuit:true,source:
 "const d = globalThis.__deep; export const world=d(), system=d(), BlockPermutation=d(), BlockVolume=class{}, ItemStack=class{}, GameMode=d(), Direction=d(), EntityDamageCause=d(), ActionFormData=class{}, ModalFormData=class{}, MessageFormData=class{}, BlockComponentTypes=d(), EntityComponentTypes=d(), ItemComponentTypes=d(), EquipmentSlot=d(), EnchantmentTypes=d(), CustomCommandStatus=d(), CommandPermissionLevel=d(), StructureSaveMode=d(), TicksPerSecond=20;"}; return n(u,c); }
`));
const dir = path.resolve(process.argv[2]);
await import(pathToFileURL(path.join(dir, "main.js")).href);
console.log("loaded OK");
