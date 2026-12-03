# errcheck — エラーの確認フォルダ

「エラーを握り潰している所が多くて、どこがどう間違っているのか分からない」を解くための道具。パックを動かさなくても使える(Node 20 以上)。

パックのルート(`manifest.json` のある所)で、`<scripts>` は `scripts` のこと。

| 道具 | 何を見つけるか |
|---|---|
| `node ../dev/errcheck/names.mjs scripts` | ① 宣言も import もされていない名前(実行時に ReferenceError になる。`catch {}` の中だと気付けない) ② import しているのに相手が export していない名前 ③ 存在しないファイルの import ④ 構文エラー。`file:行  名前` で出る |
| `node ../dev/errcheck/load-all.mjs scripts` | `@minecraft/server` を偽物にして `main.js` を読み込み、起動時の購読・定期処理(`init_*`)まで走らせる。起動時の例外・循環参照の初期化順の誤りが出る |
| `node ../dev/errcheck/catches.mjs scripts [--detail]` | `catch` の一覧。「記録あり」(noteError で記録)/「ログあり」/「無言」に分け、無言のものは `file:行 関数名` と、何を try していたかを出す |
| `node ../dev/errcheck/instrument.mjs scripts [--dry]` | 黙って捨てている `catch` を `noteError(場所, e)` つきに書き換える(一度きりの変換。再実行しても二重にならない。`--dry` は書き換えない) |

上の `names` と `load-all` は、`node ../dev/check/run-all.mjs` の中でも毎回走る(`check_names.mjs` / `check_load_all.mjs`)。

## 実機での確認(パックの中の `diag/`)
`catch` に入ったエラーは `diag/errors.js` の `noteError(場所, e)` が数える。処理の流れは変えない(捨てるのは今までどおり)が、記録は残る。

- `/scriptevent bmh:errors` — 回数の多い順に上位20件。「回数・場所(`ファイル:関数:行`)・メッセージ」
- `/scriptevent bmh:errors all` — 全件(想定内も)  `expected` — 想定内も含める  `clear` — 消す
- 想定内 = チャンクが読み込まれていない・範囲外など。一覧の既定からは外す。
- コンテンツログへは、想定外のエラーの 1・10・100・1000 回目だけ出る(洪水を避ける)。
- 記録はメモリ上。再起動で消える。

読み方の例: `villages/stock:scanNearChests:L24 — Failed to get block` が数千回 → その行の `try` が毎回失敗している(読み込まれていない所を読もうとしている)。1回だけ出る `TypeError: Cannot read properties of undefined` は、本当のバグの可能性が高い。
