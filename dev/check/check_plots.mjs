// 区画整備(0.7.13)の検算(Node 20+)。  node dev/check/check_plots.mjs scripts
import { register } from "node:module";
import path from "node:path";
import { pathToFileURL } from "node:url";
register("data:text/javascript," + encodeURIComponent(`
  export async function resolve(s,c,n){ if (s.startsWith("@minecraft/")) return {url:"data:text/javascript,stub",shortCircuit:true}; return n(s,c); }
  export async function load(u,c,n){ if (u==="data:text/javascript,stub") return {format:"module",shortCircuit:true,source:"const props=new Map();export const world={beforeEvents:{},afterEvents:{},getDynamicProperty(k){return props.get(k)},setDynamicProperty(k,v){props.set(k,v)},getDay(){return 1},getPlayers(){return []},getAllPlayers(){return []},getDimension(){}};export const system={run(){},runInterval(){},runTimeout(){},runJob(g){ for(const _ of g){} },afterEvents:{},beforeEvents:{}};export const StructureSaveMode={World:1};export default {};"}; return n(u,c); }
`));
let errors = 0;
const eq = (a, b, m) => { if (a !== b) { console.log(`NG  ${m}: ${a} vs ${b}`); errors++; } };
const root = path.resolve(process.argv[2] ?? "scripts");
const P = await import(pathToFileURL(path.join(root, "estates/plots.js")).href);
const { CUSTOMS } = await import(pathToFileURL(path.join(root, "data/customs/index.js")).href);

// 西側(x<70)が川の平地
const WATER_X = 70;
const cmds = [];
const dim = {
  id: "minecraft:overworld",
  runCommand(c) { cmds.push(c); },
  getTopmostBlock({ x, z }) { return { y: x < WATER_X ? 62 : 63, typeId: x < WATER_X ? "minecraft:water" : "minecraft:grass_block" }; },
  getBlock({ x, y, z }) { return { typeId: x < WATER_X ? "minecraft:water" : "minecraft:grass_block" }; },
};
const player = { name: "テスト", dimension: dim, sendMessage() {} };
let out = null;
P.scanDistrict(player, { x: 100, y: 64, z: 100 }, 2, 64, (r) => { out = r; });
eq(out?.ok, true, "走査ができる");
const sc = out?.scan;
eq(sc?.usable, 4, "川を避けて4区画ともに使える");
eq(sc.ax >= WATER_X - 3, true, `格子が川から離れる(ax=${sc?.ax})`);
eq(sc.plots.every((p) => p.ok && p.y === 64), true, "区画の高さは地表の1つ上");
eq(cmds.some((c) => c.startsWith("fill")), false, "走査では地形を触らない");
eq(P.districts().length, 0, "走査では登録しない");
// 高さを指定できる(標高の高い街): Y=100 なら、地面(63)が埋められる上限(20)を超えるので使えない。Y=80 なら埋められる
let hi = null; P.scanDistrict(player, { x: 300, y: 64, z: 300 }, 1, 100, (r) => { hi = r; });
eq(hi?.ok, false, "高さ100は、地面が低すぎて埋められない");
hi = null; P.scanDistrict(player, { x: 300, y: 64, z: 300 }, 1, 80, (r) => { hi = r; });
eq(hi?.ok === true && hi.scan.plots[0].y === 80 && hi.scan.Y === 80, true, "高さ80なら、区画の高さは指定どおり");
// 費用
eq(P.plotFeeOf(4, 1), 800, "区画整備の費用は使える区画の数に比例");
eq(P.gradeFeeOf(1), 200, "整地の費用");
// 実行
let built = null;
cmds.length = 0;
P.buildDistrict(player, sc, (r) => { built = r; });
eq(built?.ok, true, "区画整備が終わる");
const D = P.districts()[0];
eq(!!D, true, "区画整備が登録される");
eq(cmds.some((c) => /^fill \S+ 64 \S+ \S+ 64 \S+ air$/.test(c)), true, "区画の上の空間を空ける");
eq(cmds.some((c) => /^fill .* dirt_path$/.test(c)), true, "道は土の道");
eq(cmds.some((c) => /grass_block replace air$/.test(c)), true, "区画の床は草");
const pathCmds = cmds.filter((c) => c.endsWith("dirt_path"));
eq(pathCmds.every((c) => { const m = c.match(/^fill (-?\d+) (-?\d+) (-?\d+) (-?\d+) (-?\d+) (-?\d+)/); return m[2] === "63" && m[5] === "63"; }), true, "道は区画の床と同じ高さ(63)");
eq(pathCmds.every((c) => { const m = c.match(/^fill (-?\d+) \d+ (-?\d+) (-?\d+)/); return +m[1] >= WATER_X - 3; }), true, "道は水の上に敷かない");
// 重ねて作らない
out = null; P.scanDistrict(player, { x: 100, y: 64, z: 100 }, 2, 64, (r) => { out = r; });
eq(out?.ok === false || out?.scan?.ax !== D.ax || out?.scan?.az !== D.az, true, "同じ場所には重ねない");
// 吸着(区画の中に収まる位置へ寄せる)
const lodge = CUSTOMS.find((c) => c.id === "custom:warehouse") ?? CUSTOMS[0];
const x0 = D.ax + 3, z0 = D.az + 3;
let r = P.resolveOrigin(dim.id, { x: x0 + 20, y: 70, z: z0 + 20 }, lodge, 0);
eq(!!r.origin, true, "区画の中は建てられる");
eq(Math.abs(r.origin.x - (x0 + 20)) <= lodge.w, true, "区画の内側なら骨ブロックの近く(アンカー分だけ)に出る");
eq(r.origin.y, 64, "高さは区画の基準");
r = P.resolveOrigin(dim.id, { x: x0 + 39, y: 70, z: z0 + 39 }, lodge, 0);
eq(r.origin.x + lodge.w <= x0 + 40 && r.origin.z + lodge.d <= z0 + 40, true, "はみ出す位置は区画の内側へ寄せる");
r = P.resolveOrigin(dim.id, { x: D.ax + 1, y: 64, z: D.az + 20 }, lodge, 0);
eq(r.refuse, "road", "道の上は断る");
r = P.resolveOrigin(dim.id, { x: 5000, y: 64, z: 5000 }, lodge, 0);
eq(!!r.origin && r.origin.x === 5000, true, "区画整備の外は従来どおり");
// 道の上には置けない
eq(P.inRoad(dim.id, D.ax + 1, 64, D.az + 20), true, "道の上(面より上)は置けない");
eq(P.inRoad(dim.id, D.ax + 1, 40, D.az + 20), false, "道より下は対象外");
eq(P.inRoad(dim.id, x0 + 5, 64, z0 + 5), false, "区画の中は対象外");
// 既存の街につなげて広げる: 同じ格子の上で、道の帯を共有する。高さは既存の街に合わせる(指定の高さは無視)
{
  const east = { x: D.ax + 89 + 12, y: 64, z: D.az + 40 };
  let c = null; P.scanDistrict(player, east, 1, 99, (r) => { c = r; });
  eq(c?.ok, true, "既存の街のとなりで走査できる");
  eq(c?.scan?.connected, D.id, "既存の街につなぐ");
  eq((c.scan.ax - D.ax) % 43 === 0 && (c.scan.az - D.az) % 43 === 0, true, "同じ格子の上にそろう");
  eq(c.scan.Y, 64, "高さは既存の街に合わせる");
  eq(c.scan.ax, D.ax + 2 * 43, "道の帯を共有してとなりに広がる");
  let ins = null; P.scanDistrict(player, { x: D.ax + 50, y: 64, z: D.az + 50 }, 1, 64, (r) => { ins = r; });
  eq(ins?.reason, "inside", "既存の街の中では作れない");
  cmds.length = 0; let b2 = null; P.buildDistrict(player, c.scan, (r) => { b2 = r; });
  eq(b2?.ok, true, "つなげて広げられる");
}
// 木こり: 区画の原木は、つながった枝ごと(区画の外へのびた分も)壊す
{
  const logs = new Map(); const air = [];
  for (let y = 64; y <= 70; y++) logs.set(`300,${y},300`, "minecraft:oak_log");
  logs.set("301,71,300", "minecraft:oak_log"); logs.set("302,72,301", "minecraft:oak_log"); logs.set("700,73,301", "minecraft:oak_log"); // 700 は区画の外でつながっていない
  const typeAt = (x, y, z) => logs.get(`${x},${y},${z}`) ?? (y <= 63 ? "minecraft:grass_block" : "minecraft:air");
  const dim2 = { id: "minecraft:overworld", runCommand() {},
    getTopmostBlock({ x, z }) { for (let y = 80; y >= 63; y--) if (typeAt(x, y, z) !== "minecraft:air") return { y, typeId: typeAt(x, y, z) }; return { y: 63, typeId: "minecraft:grass_block" }; },
    getBlock({ x, y, z }) { return { typeId: typeAt(x, y, z), setType(t) { if (t === "minecraft:air") { air.push(`${x},${y},${z}`); logs.delete(`${x},${y},${z}`); } } }; } };
  const pl2 = { name: "木こり", dimension: dim2, sendMessage() {} };
  let sc2 = null; P.scanDistrict(pl2, { x: 300, y: 64, z: 300 }, 1, 64, (r) => { sc2 = r; });
  eq(sc2?.ok, true, "木のある土地を走査できる");
  P.buildDistrict(pl2, sc2.scan, () => {});
  eq(air.length >= 9, true, `幹と枝の原木をすべて壊す(${air.length})`);
  eq(air.includes("302,72,301"), true, "つながった枝も壊す");
  eq(logs.has("700,73,301") ? true : false, true, "つながっていない原木は壊さない(区画の外)");
}
console.log(errors === 0 ? "OK  区画整備" : `${errors} 件の問題`);
process.exit(errors ? 1 : 0);
