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
import fs from "node:fs";
const all = fs.readFileSync(path.join(path.dirname(new URL(import.meta.url).pathname), "mojang-item-ids.txt"), "utf8").split("\n").filter(Boolean);
const NEVER = (await imp("economy/external-items.js"));
const Rc = (await imp("data/pricing-recipes-data.js")).PRICING_RECIPES; const FL = (await imp("data/village-pricing-data.js")).FIXED_LABOR_DAYS ?? {};
const rows = [];
for (const id of all) {
  const trade = EX.isTradable(id);
  const name = IN.hasLabel(id);
  let price = 0; try { price = PR.getItemBasePriceExact(id); } catch (e) { price = 0; }
  rows.push({ id, trade, name, price: !!(Rc[id] || FL[id]) });
}
const out = (label, f) => { const l = rows.filter(f); console.log(`\n## ${label}: ${l.length}`); console.log(l.map((r) => r.id.replace("minecraft:", "")).join(" ")); };
console.log(`全 ${rows.length} 件`);
out("取引所にない", (r) => !r.trade);
out("価格がない", (r) => !r.price);
out("日本語名がない", (r) => !r.name);
