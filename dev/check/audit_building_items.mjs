// 建物に使う素材(制作物の palette / extras と、村の倉庫の素材)が、取引所に登録され、名前と値付けがあるかを調べる。
//   node ../dev/check/audit_building_items.mjs scripts      (パックのルートで実行)
import { register } from "node:module";
import path from "node:path";
import { pathToFileURL } from "node:url";

const store = new Map();
const players = [];
globalThis.__stubWorld = {
  day: 100, getDay() { return this.day; }, getPlayers() { return players; }, getAllPlayers() { return players; },
  getDynamicProperty: (k) => store.get(k), setDynamicProperty: (k, v) => (v === undefined ? store.delete(k) : store.set(k, v)),
  getDynamicPropertyIds: () => [...store.keys()],
  beforeEvents: {}, afterEvents: { playerSpawn: { subscribe() {} } }
};
globalThis.__stubSystem = { run(f) { f(); }, runInterval() { return 1; }, afterEvents: { scriptEventReceive: { subscribe() {} } } };
register("data:text/javascript," + encodeURIComponent(`
  export async function resolve(s,c,n){ if (s.startsWith("@minecraft/")) return {url:"data:text/javascript,"+(s.includes("ui")?"ui":"server"),shortCircuit:true}; return n(s,c); }
  export async function load(u,c,n){
    if (u==="data:text/javascript,server") return {format:"module",shortCircuit:true,source:\`
      export class ItemStack{ constructor(t,a=1){ this.typeId=t; this.amount=a; this._ench=[]; this._potion=null; this.nameTag=undefined; this.lore=[]; this.damage=0; }
        get maxAmount(){ return this.typeId.includes("potion") || this.typeId==="minecraft:enchanted_book" ? 1 : 64; }
        getLore(){ return this.lore; }
        getComponent(id){
          if (id==="minecraft:enchantable") return { getEnchantments:()=>this._ench, addEnchantment:(e)=>{ this._ench.push({type:e.type,level:e.level}); } };
          if (id==="minecraft:potion" && this._potion) return { potionEffectType:{id:"minecraft:"+this._potion} };
          if (id==="minecraft:durability") return { damage:this.damage };
          return undefined; } }
      export const ItemTypes = { getAll: () => (globalThis.__itemTypes ?? []).map((id) => ({ id })) };
      export const EnchantmentTypes = { get(id){ return id === "nope" ? undefined : { id }; } };
      export const Potions = { resolve(eff,del){ const t={Consume:"minecraft:potion",ThrownSplash:"minecraft:splash_potion",ThrownLingering:"minecraft:lingering_potion"}[del]; if(!t) throw new Error("bad delivery"); const s=new ItemStack(t,1); s._potion=eff.replace("minecraft:",""); return s; } };
      export const world = globalThis.__stubWorld; export const system = globalThis.__stubSystem;
      export const EquipmentSlot = {}; export const PlayerPermissionLevel = {}; export const BlockPermutation = {};\`};
    if (u==="data:text/javascript,ui") return {format:"module",shortCircuit:true,source:"export class ActionFormData{}; export class ModalFormData{};"};
    return n(u,c); }
`));
const root = path.resolve(process.argv[2] ?? "scripts");
const imp = (rel) => import(pathToFileURL(path.join(root, rel)).href);
globalThis.__itemTypes = [];
const EX = await imp("economy/exchange.js");
const IN = await imp("economy/item-names.js");
const PR = await imp("economy/village-pricing.js");
const Rcp = (await imp("data/pricing-recipes-data.js")).PRICING_RECIPES;
const CU = await imp("data/customs/index.js");
const BP = await imp("villages/blueprint.js");
const ids = new Map();
const BLOCK_ONLY = /^(minecraft:)?(vlib_|water$|carrots$|potatoes$|pumpkin_stem$|melon_stem$|redstone_wire$|unlit_redstone_torch$|reeds$|white_wool_slab$|yellow_wool_slab$|white_shulker_box$)/;
const asItem = (id) => id.replace(/_wall_sign$/, "_sign").replace(/_double_slab$/, "_slab");
const add = (id, from) => { if (!id || BLOCK_ONLY.test(id)) return; id = asItem(id); const full = id.includes(":") ? id : "minecraft:" + id; if (!ids.has(full)) ids.set(full, new Set()); ids.get(full).add(from); };
for (const c of CU.CUSTOMS) { for (const [name] of Object.values(c.palette)) add(name, c.id); for (const e of c.extras ?? []) add(e[0], c.id); }
for (const [k, m] of Object.entries(BP.WAREHOUSE_MATS ?? {})) for (const v of Object.values(m)) if (typeof v === "string" && v.includes("_")) add(v, "warehouse:" + k);
let n = 0;
for (const [id, from] of [...ids].sort()) {
  if (id === "minecraft:air") continue;
  const trade = EX.isTradable(id), hasRecipe = !!Rcp[id] || !!(EX.itemInfo(id)), name = IN.hasLabel(id);
  if (!trade || !name) { n++; console.log(`${trade ? "  " : "未登録"} ${name ? "  " : "名前なし"} ${id}  <- ${[...from].join(",")}`); }
}
console.log(`確認 ${ids.size} 件 / 要対応 ${n} 件`);
