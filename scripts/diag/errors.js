// diag/errors.js — 握り潰されるエラーの記録
// 以前は `catch {}` で黙って捨てていた所が300か所ほどあり、どこで何が失敗しているのか分からなかった。
// いまはそれらが noteError(場所, エラー)を呼ぶ。処理の流れは変えない(捨てるのは今までどおり)が、記録は残る。
//   記録はメモリ上(再起動で消える)。同じ場所・同じメッセージは1行にまとめて回数を数える。
//   確認(diag/errors-report.js): チャットで /scriptevent bmh:errors          上位20件   /scriptevent bmh:errors all   全部
//                          /scriptevent bmh:errors clear    消す       /scriptevent bmh:errors expected 想定内も含める
//   コンテンツログへの出力は、1回目と 10・100・1000 回目だけ(洪水を避ける)。
// 外部への依存なし(検算など、ゲームの外でも読み込める)。チャットでの表示は diag/errors-report.js。

const MAX_SITES = 300;
const sites = new Map(); // key -> { where, msg, count, firstTick, lastTick, stack, expected }
// 想定内(チャンクが読み込まれていない・範囲外・プレイヤーが消えた)のエラー。普通は数えるだけで一覧の下に回す。
const EXPECTED = /unloaded|not loaded|LocationInUnloadedChunkError|LocationOutOfWorldBoundariesError|out of world|InvalidEntity|InvalidContainer|no longer valid|Failed to (get|find) (block|chunk)|chunk/i;

export function noteError(where, e) {
  try {
    const msg = String((e && e.message) ?? e).slice(0, 200);
    const key = where + "|" + msg;
    let s = sites.get(key);
    const tick = Date.now();
    if (!s) {
      if (sites.size >= MAX_SITES) return; // 上限。古い記録は残す(最初に起きたものが原因のことが多い)
      s = { where, msg, count: 0, firstTick: tick, lastTick: tick, stack: String((e && e.stack) ?? "").split("\n").slice(0, 3).join(" | ").slice(0, 300), expected: EXPECTED.test(msg) };
      sites.set(key, s);
    }
    s.count++; s.lastTick = tick;
    if (!s.expected && (s.count === 1 || s.count === 10 || s.count === 100 || s.count === 1000)) {
      console.warn(`[BeeMyHoney] 握り潰されたエラー(${s.count}回目) ${where}: ${msg}`);
    }
  } catch { /* 記録そのものは絶対に失敗させない */ }
}

export function errorReport({ all = false, expected = false } = {}) {
  const list = [...sites.values()].filter((s) => expected || !s.expected).sort((a, b) => b.count - a.count);
  return all ? list : list.slice(0, 20);
}
export const clearErrors = () => sites.clear();
export const errorSiteCount = () => sites.size;
