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
// 地下ダンジョンの定期処理は、ランが無い間は動かさない。ランができる/保存されているときは動き、空になったら止まる。
//   node dev/check/check_dungeon_idle.mjs scripts
let errors = 0;
const ok = (c, m) => { if (!c) { errors++; console.log("NG  " + m); } };
const intervals = new Map(); let nextId = 1; const cleared = [];
globalThis.__system.runInterval = (fn, period) => { const id = nextId++; intervals.set(id, { fn, period }); return id; };
globalThis.__system.clearRun = (id) => { cleared.push(id); intervals.delete(id); };
let spawnCb = null;
globalThis.__stubWorld.afterEvents.playerSpawn = { subscribe: (cb) => { spawnCb = cb; } };
const urlOf = (rel, q) => pathToFileURL(path.join(root, rel)).href + (q ? "?" + q : "");
const VARIANT_DIM = (await import(urlOf("estates/dungeon.js", "probe"))).VARIANTS[0]?.dim;
ok(VARIANT_DIM, "地下の次元のIDが見つからない(VARIANTS)");

// A) ランが無い → 定期処理は1つも始まらない
const A = await import(urlOf("estates/dungeon.js", "A"));
A.startDungeonDriver(() => []);
ok(intervals.size === 0 && A.dungeonActive() === false, `ランが無いのに定期処理が動いている: ${intervals.size}`);
// B) 地下の次元で入り直した → 始まる。地下に誰もいなくなり、ランも無ければ idle で止まる
players = [{ id: "p1", dimension: { id: VARIANT_DIM }, location: { x: 0, y: 0, z: 0 } }];
spawnCb?.({ player: players[0] });
ok(A.dungeonActive() === true && intervals.size === 8, `地下に入り直しても始まらない: active=${A.dungeonActive()} n=${intervals.size}`);
const idleFn = [...intervals.values()].find((v) => v.period === 200)?.fn;
idleFn?.(); ok(A.dungeonActive() === true, "地下にプレイヤーがいるのに止まった");
players = []; idleFn?.();
ok(A.dungeonActive() === false && intervals.size === 0 && cleared.length === 8, `空になっても止まらない: active=${A.dungeonActive()} n=${intervals.size}`);
// C) 保存されたランがある → 読み込み時に始まる
const keyGuess = [...[...(await import("node:fs")).readFileSync(path.join(root, "estates/dungeon.js"), "utf8").matchAll(/const RUNS_KEY = "([^"]+)"/g)]][0]?.[1];
ok(keyGuess, "RUNS_KEY が見つからない");
globalThis.__stubWorld.setDynamicProperty(keyGuess, JSON.stringify([{ key: "0,0", px: 0, pz: 0, variant: "x", ox: 0, oy: 64, oz: 0, dim: "minecraft:overworld", rot: 0 }]));
intervals.clear(); cleared.length = 0;
const C = await import(urlOf("estates/dungeon.js", "C"));
C.startDungeonDriver(() => []);
ok(C.dungeonActive() === true && intervals.size === 8, `保存されたランがあるのに始まらない: n=${intervals.size}`);
console.log(errors === 0 ? "OK  地下ダンジョンの定期処理(ランが無い間は止まる)" : `${errors} 件の問題`);
process.exit(errors ? 1 : 0);
