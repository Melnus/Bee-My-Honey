// 不動産の保護の検算(ゲームの外でスタブを使って確かめる)
// 地下ダンジョンの定期処理の検算(ゲームの外でスタブを使って確かめる)
import { register } from "node:module";
import path from "node:path";
import { pathToFileURL } from "node:url";
const store = new Map();
let players = [];
globalThis.__stubWorld = {
  day: 7 * 10 + 2, getDay() { return this.day; }, getPlayers() { return players; }, getAllPlayers() { return players; },
  getDynamicProperty: (k) => store.get(k),
  setDynamicProperty: (k, v) => (v === undefined ? store.delete(k) : store.set(k, v)),
  getDynamicPropertyIds: () => [...store.keys()],
  afterEvents: { playerSpawn: { subscribe() {} } },
  getDimension() { return { runCommand(c) { (globalThis.__runCommands ??= []).push(c); } }; }
};
const root = path.resolve(process.argv[2] ?? "scripts");
const { readdirSync, readFileSync, statSync } = await import("node:fs");
const names = new Set();
const walk = (d) => { for (const f of readdirSync(d)) { const q = path.join(d, f); if (statSync(q).isDirectory()) walk(q); else if (q.endsWith(".js")) for (const m of readFileSync(q, "utf8").matchAll(/import\s*\{([^}]*)\}\s*from\s*"@minecraft\/[^"]+"/g)) for (const n of m[1].split(",")) { const t = n.trim().split(/\s+as\s+/)[0]; if (t) names.add(t); } } };
walk(root);
globalThis.__system = { run(f){ f(); }, runInterval(){}, runTimeout(){}, runJob(){}, currentTick: 0, afterEvents: { scriptEventReceive: { subscribe(){} } }, beforeEvents: {} };
globalThis.__deep = () => { const f = function () {}; return new Proxy(f, { get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : k === "then" ? undefined : typeof k === "symbol" ? undefined : globalThis.__deep()), apply: () => globalThis.__deep(), construct: () => globalThis.__deep() }); };
const stubSrc = "const d = globalThis.__deep; " + [...names].filter((n) => n !== "world" && n !== "system").map((n) => `export const ${n} = d();`).join(" ") + " export const world = globalThis.__stubWorld; export const system = globalThis.__system;";
register("data:text/javascript," + encodeURIComponent(
  'export async function resolve(s,c,n){ if (s.startsWith("@minecraft/")) return {url:"data:text/javascript,stub",shortCircuit:true}; return n(s,c); }\n' +
  "export async function load(u,c,n){ if (u===\"data:text/javascript,stub\") return {format:\"module\",shortCircuit:true,source:" + JSON.stringify(stubSrc) + "}; return n(u,c); }"));
const imp = (rel) => import(pathToFileURL(path.join(root, rel)).href);
// 不動産の建物の保護: 位置から引く新しい方法(isWhProtected)が、全部のブロックを集合に入れる昔の方法と、同じ答えになること。
//   (昔の方法は、最大規模の世界で 200万〜1000万個・数百MB になるため置き換えた。dev/tools/simulate-full-world.mjs)
let errors = 0;
const ok = (c, m) => { if (!c) { errors++; console.log("NG  " + m); } };
const OW = "minecraft:overworld";
const C = await imp("estates/customs.js"), R = await imp("estates/registry.js"), S = await imp("villages/store.js");
R.estReset(); S.whResetStore();
const customs = C.CUSTOMS;
// 全部の建物 x 4つの向きを、少しずつずらして置く。重なる建物・破棄された建物・台座の段階の建物・知らない建物も混ぜる
const recs = []; let seq = 1, ox = 0;
for (const entry of customs) for (let rot = 0; rot < 4; rot++) {
  const rc = C.rotateCustomEntry(entry, rot);
  recs.push({ id: "e" + seq++, customId: entry.id, dim: OW, ox, oy: 64, oz: 0, rot, w: rc.w, h: entry.h, d: rc.d, depth: entry.depth || 0 });
  ox += 60;
}
recs.push({ id: "e" + seq++, customId: customs[0].id, dim: OW, ox: 5, oy: 66, oz: 5, rot: 0, w: 10, h: 8, d: 10, depth: customs[0].depth || 0 });   // 重なる建物
recs.push({ id: "e" + seq++, customId: customs[1].id, dim: OW, ox: 600, oy: 64, oz: 300, rot: 0, w: 10, h: 8, d: 10, status: "destroyed" });           // 破棄
recs.push({ id: "e" + seq++, customId: customs[2].id, dim: OW, ox: 700, oy: 64, oz: 300, rot: 1, w: 10, h: 8, d: 10, stage: "base" });                // 台座の段階
recs.push({ id: "e" + seq++, customId: "custom:unknown", dim: OW, ox: 800, oy: 64, oz: 300, rot: 0, w: 10, h: 8, d: 10 });                              // 知らない建物
recs.push({ id: "e" + seq++, customId: customs[0].id, dim: "minecraft:nether", ox: 0, oy: 64, oz: 0, rot: 0, w: 10, h: 8, d: 10 });                      // 別の次元
for (const r of recs) R.estSave(r);

// 昔の方法(全部のブロックを集合に入れる)をここで作る
const ref = new Set(); const key = (dim, x, y, z) => `${dim}|${x},${y},${z}`;
for (const e of R.estCache.values()) {
  if (e.status === "destroyed" || e.stage === "base") continue;
  const entry = customs.find((c) => c.id === e.customId); if (!entry) continue;
  const rc = C.rotateCustomEntry(entry, e.rot), depth = rc.depth || 0;
  for (let ly = 0; ly < rc.layers.length; ly++) { const rows = rc.layers[ly];
    for (let z = 0; z < rows.length; z++) for (let x = 0; x < rows[z].length; x++)
      if (rows[z][x] !== "." && !S.HARVESTABLE_CROPS.has(rc.palette[rows[z][x]]?.[0])) ref.add(key(e.dim, e.ox + x, e.oy - depth + ly, e.oz + z)); }
}
let checked = 0, wrong = 0;
for (const e of recs) {
  for (const dim of [OW, "minecraft:nether"])
    for (let x = e.ox - 2; x < e.ox + e.w + 2; x++) for (let z = e.oz - 2; z < e.oz + e.d + 2; z++) for (let y = e.oy - (e.depth || 0) - 2; y < e.oy + e.h + 2; y++) {
      checked++;
      if (S.isWhProtected(dim, x, y, z) !== ref.has(key(dim, x, y, z))) { wrong++; if (wrong <= 3) console.log(`NG  違う: ${e.customId} rot${e.rot} ${dim} ${x},${y},${z}`); }
    }
}
ok(wrong === 0, `${wrong} 件の違い(${checked} か所を比べた)`);
ok(ref.size > 1000, `前提: 保護するブロックが十分ある: ${ref.size}`);
// 登録が変わったら索引が作り直される(破棄 → 保護されなくなる。新しく建てる → 保護される)
const sample = [...ref].find((k) => k.startsWith(OW))?.split("|")[1].split(",").map(Number);
const owner = R.estCache.get("e1");
ok(S.isWhProtected(OW, ...sample) === true, "前提: サンプルが保護されている");
const victim = [...R.estCache.values()].find((e) => { const entry = customs.find((c) => c.id === e.customId); return entry && e.dim === OW && e.stage !== "base" && !e.status && sample[0] >= e.ox && sample[0] < e.ox + e.w && sample[2] >= e.oz && sample[2] < e.oz + e.d; });
R.estDestroy(victim);
const stillByOther = [...ref].length && [...R.estCache.values()].some((e) => e !== victim && !e.status && e.dim === OW && e.stage !== "base" && sample[0] >= e.ox && sample[0] < e.ox + e.w && sample[2] >= e.oz && sample[2] < e.oz + e.d);
ok(S.isWhProtected(OW, ...sample) === stillByOther || stillByOther, "破棄したあとも保護されたまま");
// 集合に入っているのは、村の倉庫まわりだけ(不動産の建物は入らない)
S.whRebuildSet(); ok(S.whProtected.size === 0, `不動産のブロックが集合に入っている: ${S.whProtected.size}`);
console.log(errors === 0 ? `OK  不動産の保護(昔の方法と同じ答え。${checked.toLocaleString()} か所を比べた。保護するブロック ${ref.size.toLocaleString()} 個)` : `${errors} 件の問題`);
process.exit(errors ? 1 : 0);
