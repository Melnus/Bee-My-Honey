// 鐘の探し方の検算: 範囲検索で集めた鐘から選ぶ結果が、元の「1ブロックずつ輪の順に読む探索」と必ず同じ鐘になること。
//   (villages/villages.js の findBellNear。ゲームの外で、ランダムな鐘の配置を何千回も比べる)
import path from "node:path";
import { pathToFileURL } from "node:url";
const root = path.resolve(process.argv[2] ?? "scripts");
const { nearestBell, scanFirstBell } = await import(pathToFileURL(path.join(root, "villages/bell-search.js")).href);
let errors = 0, seed = 12345;
const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
const R = 24;
for (let t = 0; t < 3000; t++) {
  const cx = Math.floor(rnd() * 2000 - 1000), cy = Math.floor(rnd() * 100), cz = Math.floor(rnd() * 2000 - 1000);
  const n = Math.floor(rnd() * 6); // 0〜5個の鐘(範囲の外にも置く)
  const bells = [];
  for (let i = 0; i < n; i++) bells.push({ x: cx + Math.floor(rnd() * 61 - 30), y: cy + Math.floor(rnd() * 31 - 15), z: cz + Math.floor(rnd() * 61 - 30) });
  const set = new Set(bells.map((b) => `${b.x},${b.y},${b.z}`));
  const slow = scanFirstBell((x, y, z) => set.has(`${x},${y},${z}`), cx, cy, cz, R);
  // 範囲検索の結果は、範囲の中にある鐘だけ(x,z は ±24、y は ±10)
  const inRange = bells.filter((b) => Math.abs(b.x - cx) <= R && Math.abs(b.z - cz) <= R && Math.abs(b.y - cy) <= 10);
  const fast = nearestBell(inRange, cx, cz);
  const same = (slow === null && fast === null) || (slow && fast && slow.x === fast.x && slow.y === fast.y && slow.z === fast.z);
  if (!same) { errors++; if (errors <= 3) console.log(`NG  鐘の選び方が違う: slow=${JSON.stringify(slow)} fast=${JSON.stringify(fast)} bells=${JSON.stringify(bells)}`); }
}
console.log(errors === 0 ? "OK  鐘の探し方(3000通りで元の探索と同じ)" : `${errors} 件の問題`);
process.exit(errors ? 1 : 0);
