// diag/perf.js の検算: 戻り値・引数・例外を変えず、回数と時間を数える。
import path from "node:path";
import { pathToFileURL } from "node:url";
const root = path.resolve(process.argv[2] ?? "scripts");
const { perfWrap, perfReport, perfClear } = await import(pathToFileURL(path.join(root, "diag/perf.js")).href);
let errors = 0;
const eq = (a, b, m) => { if (a !== b) { console.log(`NG  ${m}: ${a} vs ${b}`); errors++; } };
perfClear();
const f = perfWrap("t.sum", (a, b) => a + b);
eq(f(2, 3), 5, "戻り値と引数が変わらない");
f(1, 1);
const g = perfWrap("t.throw", () => { throw new Error("boom"); });
let thrown = false; try { g(); } catch (e) { thrown = e.message === "boom"; }
eq(thrown, true, "例外はそのまま投げ直される");
const r = perfReport();
eq(r.find((x) => x.name === "t.sum")?.calls, 2, "呼び出し回数を数える");
eq(r.find((x) => x.name === "t.throw")?.calls, 1, "例外でも数える");
perfClear(); eq(perfReport().length, 0, "clear で空になる");
console.log(errors === 0 ? "OK  負荷の計測" : `${errors} 件の問題`);
process.exit(errors ? 1 : 0);
