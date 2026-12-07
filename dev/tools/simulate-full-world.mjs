// 最大規模の世界のシミュレーション(使い方は下)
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
// 最大の街(上限60件・3x3)の全区画に不動産を建てきった世界の、保存量と処理の重さを見積もる(ゲームの外のシミュレーション)。
//   node --expose-gc dev/tools/simulate-full-world.mjs scripts [typical|worst] [街の数=60]
//   typical = 全部の建物を順番に使う / worst = 保護するブロックが一番多い建物を全区画に建てる
// 時間は Node(V8) での値。ゲーム内(QuickJS)は数倍〜数十倍遅いので、「どれが件数に比例して伸びるか」と「桁」を見る道具。
const scenario = process.argv[3] ?? "typical", TOWNS = Number(process.argv[4] ?? 60);
const W = globalThis.__stubWorld, OW = "minecraft:overworld";
const C = await imp("estates/customs.js"), R = await imp("estates/registry.js"), P = await imp("estates/plots.js");
const L = await imp("estates/land.js"), S = await imp("villages/store.js");
const customs = C.CUSTOMS;
const protCount = (e) => { let n = 0; for (const layer of e.layers) for (const row of layer) for (const ch of row) if (ch !== "." && !S.HARVESTABLE_CROPS.has(e.palette[ch]?.[0])) n++; return n; };
const counts = customs.map(protCount);
const worstIdx = counts.indexOf(Math.max(...counts));
const fits = customs.filter((e) => e.w <= 40 && e.d <= 40).length;
const pick = (k) => (scenario === "worst" ? worstIdx : k % customs.length);
const t = () => performance.now();
const ms = (a) => (t() - a).toFixed(1) + "ms";
const kb = (n) => (n / 1024).toFixed(1) + "KB";

// 1) 世界を作る: 街 TOWNS 件(3x3 = 9区画)、各区画に不動産1棟
globalThis.gc?.();
let a = t(), seq = 1, k = 0;
const PITCH = 43, ROAD = 3, N = 3;
const cols = Math.ceil(Math.sqrt(TOWNS));
for (let tn = 0; tn < TOWNS; tn++) {
  const ax = (tn % cols) * 200, az = Math.floor(tn / cols) * 200;
  const plots = []; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) plots.push({ i, j, ok: true, y: 64 });
  P.addDistrict({ id: "d" + tn, dim: OW, ax, az, n: N, owner: "Steve_Alex12", day: 100, plots });
  for (const p of plots) {
    const e = customs[pick(k++)];
    R.estSave({ id: "e" + seq++, customId: e.id, dim: OW, ox: ax + ROAD + p.i * PITCH, oy: 64, oz: az + ROAD + p.j * PITCH, rot: 0, w: e.w, h: e.h, d: e.d, depth: e.depth || 0, price: 123456, village: null, company: true,
      core: { x: 1, y: 2, z: 3 }, counters: Array.from({ length: 20 }, (_, q) => [q, 64, q]), name: e.name ?? e.id });
  }
}
const buildMs = ms(a);
const ids = W.getDynamicPropertyIds();
const bytesOf = (k2) => Buffer.byteLength(String(W.getDynamicProperty(k2)), "utf8");
const groups = {};
let total = 0, maxKey = ["", 0];
for (const id of ids) { const b = bytesOf(id) + Buffer.byteLength(id); total += b; const g = id.replace(/[:].*$/, "").replace(/^(rvb|bmh)$/, "$1") + (id.split(":")[1] ? ":" + id.split(":")[1].replace(/\d+.*/, "") : ""); const gg = id.startsWith("rvb:est:") ? "rvb:est:*" : id.startsWith("bmh:town:") ? "bmh:town:*" : id.startsWith("bmh:plot:") ? "bmh:plot:*" : id.startsWith("bmh:plots:") ? "bmh:plots:*" : id; groups[gg] = (groups[gg] ?? [0, 0]); groups[gg][0]++; groups[gg][1] += b; if (b > maxKey[1]) maxKey = [id, b]; }

// 2) 起動し直した状態から、読み込みと保護の組み立て(件数に比例して重くなる所)
R.estReset(); P.plotsReset(); L.landReset(); S.whResetStore();
globalThis.gc?.(); const heap0 = process.memoryUsage().heapUsed;
a = t(); P.districts(); const tTowns = ms(a);
a = t(); R.estLoad(); const tEst = ms(a);
a = t(); S.whRebuildSet(); const tProt = ms(a);
globalThis.gc?.(); const heap1 = process.memoryUsage().heapUsed;
const protSize = S.whProtected.size;
a = t(); for (let q = 0; q < 5; q++) S.whRebuildSet(); const tProt5 = ((t() - a) / 5).toFixed(1) + "ms";
a = t(); S.isWhProtected(OW, 0, 64, 0); const tIdx = ms(a); // 位置の索引を作る(登録が変わったあとの最初の判定で1回)

// 3) イベントごとの判定(ブロックを置く・タップする)。ランダムな位置 20,000 回の平均
let seed = 99; const rnd = (m) => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed % m; };
const span = cols * 200;
const pts = Array.from({ length: 20000 }, () => ({ x: rnd(span), y: 60 + rnd(10), z: rnd(span) }));
const per = (fn) => { const s = t(); let c = 0; for (const p of pts) if (fn(p)) c++; return ((t() - s) * 1000 / pts.length).toFixed(2) + "µs"; };
const uProt = per((p) => S.isWhProtected(OW, p.x, p.y, p.z)), uEst = per((p) => R.estateVolumeAt(p, OW)), uRoad = per((p) => P.inRoad(OW, p.x, p.y, p.z)), uPlot = per((p) => L.plotAt(OW, p.x, p.y, p.z));

console.log(`\n=== シミュレーション: 街 ${TOWNS} 件 x 3x3 = ${TOWNS * 9} 区画、各区画に不動産1棟 (${scenario}) ===`);
console.log(`建物の種類 ${customs.length}(40x40に収まる ${fits})。保護するブロック数/棟: 最小 ${Math.min(...counts)} / 最大 ${Math.max(...counts)} / 平均 ${Math.round(counts.reduce((x, y) => x + y, 0) / counts.length)}${scenario === "worst" ? `(全区画に ${customs[worstIdx].id} = ${counts[worstIdx]})` : ""}`);
console.log(`世界を作る: ${buildMs}(街の登録と、区画の土地登録 ${L.landCount()} 件を含む)`);
console.log(`\n[保存データ] 合計 ${kb(total)} / キー ${ids.length} 個 / 最大のキー ${maxKey[0]} ${kb(maxKey[1])} (上限 32KB)`);
for (const [g, [n, b]] of Object.entries(groups).sort((x, y) => y[1][1] - x[1][1]).slice(0, 8)) console.log(`  ${g.padEnd(14)} ${String(n).padStart(4)} 個  ${kb(b)}`);
console.log(`\n[起動時の読み込み] 街 ${tTowns} / 不動産 ${tEst} / 保護の組み立て(whRebuildSet) ${tProt}`);
console.log(`  保護の集合(村の倉庫まわり) ${protSize.toLocaleString()} 件、メモリ +${((heap1 - heap0) / 1048576).toFixed(0)}MB(組み立て直し1回 ${tProt5})。不動産の位置の索引 ${tIdx}`);
console.log(`[1回の判定(ブロックを置く・壊す・タップする)] 保護の判定 ${uProt} / 不動産の位置検索 ${uEst} / 道の判定 ${uRoad} / 土地の位置検索 ${uPlot}`);
process.exit(0);
