// diag/perf.js — 定期処理の重さを測る(外部依存なし。検算など、ゲームの外でも読み込める)
// 使い方: system.runInterval(perfWrap("名前", () => { ... }), 期間);
//   確認: チャットで /scriptevent bmh:perf        重い順に上位20件(1回あたりの平均ms・最大ms・合計ms)
//         /scriptevent bmh:perf clear            数え直す
// Date.now() はミリ秒単位なので、1ms未満の処理は0に丸まる。「回数」と「平均」を見て、重いものだけを見つけるための道具。
// 計測そのものは軽い(1回あたり Date.now() を2回呼ぶだけ)。処理の流れ・戻り値・例外は変えない。
const stats = new Map(); // name -> { n, total, max, last }

export function perfWrap(name, fn) {
  return function (...args) {
    const t0 = Date.now();
    try { return fn.apply(this, args); }
    finally {
      const dt = Date.now() - t0;
      let s = stats.get(name);
      if (!s) { s = { n: 0, total: 0, max: 0 }; stats.set(name, s); }
      s.n++; s.total += dt; if (dt > s.max) s.max = dt;
    }
  };
}

// その場で1回だけ測る(定期処理の中の、重そうな部分を分けて見たいとき)。例: const bell = perfTime("villages.findBell", () => findBellNear(...));
export function perfTime(name, fn) { return perfWrap(name, fn)(); }

export function perfReport(limit = 20) {
  return [...stats.entries()]
    .map(([name, s]) => ({ name, calls: s.n, totalMs: s.total, avgMs: s.n ? s.total / s.n : 0, maxMs: s.max }))
    .sort((a, b) => b.totalMs - a.totalMs || b.maxMs - a.maxMs)
    .slice(0, limit);
}

export const perfClear = () => stats.clear();
