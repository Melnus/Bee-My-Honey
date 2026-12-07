// 土地(区画)の台帳の検算(ゲームの外でスタブを使って確かめる)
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
// 土地(区画)の台帳の検算: 位置から引ける・重なりを断る・領域をまたぐ・保存して読み直せる・街から登録できる。
let errors = 0;
const ok = (c, m) => { if (!c) { errors++; console.log("NG  " + m); } };
const L = await imp("estates/land.js");
const P = await imp("estates/plots.js");
const W = globalThis.__stubWorld;
const OW = "minecraft:overworld";
const clearAll = () => { for (const id of [...W.getDynamicPropertyIds()]) if (id.startsWith("bmh:plot") || id.startsWith("bmh:town") || id === "bmh:land_sync") W.setDynamicProperty(id, undefined); L.landReset(); P.plotsReset(); };

// 1) 区画を作って、位置から引ける(範囲: x..x+39, z..z+39, y-1..y+38)
clearAll();
const r1 = L.createPlot({ dim: OW, x: 100, z: 200, y: 64 });
ok(r1.ok && r1.created && r1.plot.id === "overworld:100,200,64", "区画が作れない / IDが違う");
const at = (x, y, z) => L.plotAt(OW, x, y, z)?.id ?? null;
ok(at(100, 64, 200) === "overworld:100,200,64" && at(139, 64, 239) === "overworld:100,200,64", "区画の中が引けない");
ok(at(140, 64, 200) === null && at(99, 64, 200) === null && at(100, 64, 240) === null, "区画の外が引けてしまう(水平)");
ok(at(120, 63, 220) !== null && at(120, 62, 220) === null, "下の端(地面のブロック y-1 まで)が違う");
ok(at(120, 102, 220) !== null && at(120, 103, 220) === null, "上の端(y+38 まで。40ブロック)が違う");
ok(L.plotAt("minecraft:nether", 120, 64, 220) === null, "別の次元で引けてしまう");
ok(L.plotAt(OW, 120.9, 64.9, 220.9)?.id === "overworld:100,200,64", "小数の座標(プレイヤーの位置)で引けない");

// 2) 重なり: 水平に重なれば断る。高さが40以上ずれていれば重ならない。同じIDは何もしない
const dup = L.createPlot({ dim: OW, x: 100, z: 200, y: 64 });
ok(dup.ok && dup.created === false, "同じ区画を2回作ると増える");
const o1 = L.createPlot({ dim: OW, x: 120, z: 220, y: 64 });
ok(!o1.ok && o1.reason === "overlap", "重なる区画を断らない");
const o2 = L.createPlot({ dim: OW, x: 120, z: 220, y: 90 });
ok(!o2.ok && o2.reason === "overlap", "高さが一部重なる区画を断らない");
const o3 = L.createPlot({ dim: OW, x: 120, z: 220, y: 104 });
ok(o3.ok, "40ブロック以上高さがずれた区画(積み重ね)は作れるはず");
const o4 = L.createPlot({ dim: OW, x: 143, z: 200, y: 64 });
ok(o4.ok, "道(幅3)をはさんだ隣の区画は作れるはず");

// 3) 領域(128マス)をまたぐ区画
clearAll();
L.createPlot({ dim: OW, x: 100, z: 100, y: 64 }); // x 100..139 も z 100..139 も、128 をまたぐ(領域は4つにかかる)
ok(at(135, 64, 110) !== null && at(110, 64, 110) !== null, "領域をまたぐ区画が引けない");
const bucketKeys = W.getDynamicPropertyIds().filter((k) => k.startsWith("bmh:plots:"));
ok(bucketKeys.length === 4, `4つの領域にまたがる区画のバケットが4つではない: ${bucketKeys.length}`);
L.createPlot({ dim: OW, x: 100, z: 300, y: 64 }); // x だけまたぐ(領域は2つ)
ok(W.getDynamicPropertyIds().filter((k) => k.startsWith("bmh:plots:")).length === 6, "x だけまたぐ区画のバケットが2つではない");
L.removePlot("overworld:100,300,64");
ok(L.createPlot({ dim: OW, x: 130, z: 100, y: 64 }).ok === false, "領域のあちら側から重なりを見つけられない");

// 4) 保存して読み直せる(キャッシュを捨てても同じ)。持ち主の書き換えは区画の記録だけを書く。位置は変えられない
L.landReset();
ok(at(135, 64, 110) === "overworld:100,100,64", "読み直した後に引けない");
const writes = [];
const realSet = W.setDynamicProperty;
W.setDynamicProperty = (k, v) => { writes.push(k); return realSet(k, v); };
const up = L.updatePlot("overworld:100,100,64", { owner: "Steve", x: 5, y: 5 });
W.setDynamicProperty = realSet;
ok(up?.owner === "Steve" && up.x === 100 && up.y === 64, "持ち主が書けない / 位置が変わってしまった");
ok(writes.length === 1 && writes[0] === "bmh:plot:overworld:100,100,64", `持ち主の書き換えで書いたキー: ${writes}`);
L.landReset(); ok(L.plotAt(OW, 110, 64, 110)?.owner === "Steve", "持ち主が読み直せない");

// 5) 消す: バケットから外れ、記録も消える。消した後は同じ場所に作り直せる
ok(L.removePlot("overworld:100,100,64") === true, "消せない");
ok(at(110, 64, 110) === null && !W.getDynamicPropertyIds().some((k) => k.startsWith("bmh:plot")), "消したあとにキーが残っている");
ok(L.createPlot({ dim: OW, x: 100, z: 100, y: 64 }).created === true, "消した場所に作り直せない");

// 6) 記録が無いIDを指すバケットがあっても、止まらずに無視する(途中で止まったときの状態)
W.setDynamicProperty("bmh:plot:overworld:100,100,64", undefined); L.landReset();
ok(at(110, 64, 110) === null, "指す先の無いIDで止まった / 見つけてしまった");

// 7) 街から登録する: 使える区画(ok)だけが、街の格子どおりの位置・高さで登録される。二重には作られない
clearAll();
const D = { id: "dtest1", dim: OW, ax: 1000, az: 2000, n: 2, owner: "Steve", day: 5,
  plots: [{ i: 0, j: 0, ok: true, y: 64 }, { i: 1, j: 0, ok: true, y: 64 }, { i: 0, j: 1, ok: false, y: null }, { i: 1, j: 1, ok: true, y: 65 }] };
P.addDistrict(D);
ok(L.landCount() === 3, `使える3区画だけ登録されるはず: ${L.landCount()}`);
// 区画(0,0): x = ax + 3 + 0*43 = 1003, z = 2003
ok(L.plotAt(OW, 1003, 64, 2003)?.town === "dtest1" && L.plotAt(OW, 1003, 64, 2003)?.i === 0, "街の格子の位置と合わない(0,0)");
ok(L.plotAt(OW, 1003 + 43, 64, 2003)?.j === 0 && L.plotAt(OW, 1003 + 43, 64, 2003)?.i === 1, "街の格子の位置と合わない(1,0)");
ok(L.plotAt(OW, 1003, 64, 2003 + 43) === null, "使えない区画(0,1)が登録されている");
ok(L.plotAt(OW, 1003 + 43, 65, 2003 + 43)?.y === 65, "区画ごとの高さが合わない(1,1)");
ok(L.plotAt(OW, 1003 + 40, 64, 2003) === null, "道の上が区画になっている");
// 8) 昔からある街を、一度だけ登録(冪等)。2回目以降は何もしない
clearAll();
W.setDynamicProperty("bmh:town:" + D.id, JSON.stringify(D)); W.setDynamicProperty("bmh:towns", JSON.stringify([D.id])); P.plotsReset();
ok(L.landCount() === 0, "前提: まだ区画が無い");
ok(P.syncLandFromTowns() === 3 && L.landCount() === 3, "昔の街から登録できない");
ok(P.syncLandFromTowns() === 0 && L.landCount() === 3, "2回目で増えた");
// 途中まで登録されていても(フラグ前に止まった)やり直せる
W.setDynamicProperty("bmh:land_sync", undefined);
ok(P.syncLandFromTowns() === 0 && L.landCount() === 3, "やり直しで増えた / 壊れた");
console.log(errors === 0 ? "OK  土地(区画)の台帳(位置から引ける・重なりを断る・領域をまたぐ・保存・街から登録)" : `${errors} 件の問題`);
process.exit(errors ? 1 : 0);
