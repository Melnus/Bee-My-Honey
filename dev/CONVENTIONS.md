# Bee-My-Honey 開発規約

## 0. dev/ フォルダの構成(2026-11-06)

```
dev/
  CONVENTIONS.md        この規約
  ARCHITECTURE.md       フォルダの役割と、機能の振り分け基準・依存の向き
  REFACTORING.md        リファクタリングの進め方と、これまでの記録
  perf-backlog.md       性能の持ち越し(0.8.x で最適化する候補と、見直す目安)
  KNOWLEDGE.md          ハマった/方針転換した教訓
  MILESTONES.md         いまの到達点とこれから(過去の経緯は CHANGELOG.md が正本)
  HANDOFF.md            セッションを引き継ぐ手順と、作業の流れ
  real-device-checklist.md  実機でしか確認できない項目の手順
  check/                検算スクリプト(check_*.mjs)・run-all.mjs・check_undefined.js
  tools/                台帳を作るスクリプト(api-ledger.mjs / save-keys.mjs)と、最大規模の世界のシミュレーション(simulate-full-world.mjs)
  api-ledger.md         マイクラAPIの使用台帳(tools/api-ledger.mjs で作る)
  save-keys.txt         セーブデータ(動的プロパティ)のキー一覧(tools/save-keys.mjs で作る)
  guide/                実装が決まっている運用ガイド(価格・クエスト・取引リスト)
  spec/                 実装済みの仕様書(取引所・村と会社・開発銀行・派遣・ローンなど)
  sketch/               まだ実装していない構想・案だけ(実装したら削除する)
```
- 検算はパックのルートで `node ../dev/check/run-all.mjs`(1本だけなら `node ../dev/check/check_xxx.mjs scripts`)。
- スケッチは、実装したら削除する(経緯は CHANGELOG と spec/ に残す)。


新しいセッション(このプロジェクトを初めて触るClaude)は、コードを書き始める前に必ずこのファイルを読むこと。
別セッションで作業を引き継ぐ際は、まずこのファイルをプロンプトに貼るか、フォルダごと渡して「まずCONVENTIONS.mdを読んで」と伝える。

## 1. 多言語対応(i18n)は必ず strings.js に一元化する

- 表示文言を追加するときは、その場に `{ ja: "...", en: "..." }` を直書きしない。
- 必ず `scripts/i18n/strings.js` の `STR` オブジェクトに追加し、呼び出し側では `t(lang, STR.xxx)` を使う。
- 例外として `scripts/ui/labor-menu.js` にローカル関数 `L(lang, ja, en)` が存在するが、これは規約違反の残骸であり将来的に廃止予定。**新しいコードで真似しない。**
- 新しい文言を追加したら、`strings.js` の同じセクション(配当関連なら `div〜` の並び)に揃えて追加する。

## 2. 新しい enum 的な値(タイプ/フラグ)を追加したら、参照箇所を全部洗い出す

例: `dividendType: "cash" | "stock_option"` のような新しい種類の値を追加するとき。

- 追加する前に `grep -rn "dividendType" scripts/` のように既存の全参照を洗い出す。
- 新しい値を追加したら、**その値を分岐しているすべての箇所**で実際に動作確認する(1箇所だけ直して満足しない)。
- 特に「新しい値のときだけ通る分岐」は、他の値では絶対に通らないので気づかれにくい。優先的にテストする。

## 3. 実装後は必ず未定義参照チェックをかける

このプロジェクトにはESLintは入っていない(npm registryへのネットワークアクセスがサンドボックスで制限されている環境がある)ため、
代わりに `dev/check/check_undefined.js` という簡易スキャナを使う。

```
node dev/check/check_undefined.js scripts
```

- 何か実装・修正した後は、コミット(=ユーザーに渡す)前に必ずこれを実行する。
- ジェネレータ関数(`function* foo()`)は誤検出することがあるので、報告が出たら鵜呑みにせず中身を確認してから報告する。

## 4. Promiseの `.catch` でエラーを握りつぶさない

`form.show(player).then(...).catch((e) => console.warn(...))` という形が多用されているが、
`console.warn` だけだとプレイヤー側は「反応しない」としか見えず、バグ発見が遅れる。
UIが絡む新しい分岐を書いたら、実際にゲーム内でそのボタンを押して確認するまでを実装のセットとする。

## 5. セッション引き継ぎ時のチェックリスト

別セッション(制限に引っかかったメイン開発セッションなど)から作業を引き継いだときは、対応前に:

1. このファイル(CONVENTIONS.md)を読む
2. 変更したいファイルだけでなく、関連ファイルを `grep` で洗い出す(1.と2.参照)
3. 変更後に `dev/check/check_undefined.js` を実行する
4. 変更点を1〜2行で要約してユーザーに報告する(「何を」「なぜ」「どこを直したか」)
5. 実機でしか確認できない部分(§6)は、確認手順を添えて渡す

## 6. Script APIの制約は実機で確認する(シミュレータを信用しすぎない)

シミュレータ(Node上のモック)では動いても、実機のBedrockでは動かないことがある。v0.4.0の食品鮮度は、シミュレータでは全部通っていたのに、実機では魚や肉が一切腐らなかった(v0.4.1で修正)。
新しい仕組みを入れたら、ユーザーに渡す前に「実機で確認してほしい手順」を1〜2行で添えること。

既知の制約:

- **スタックできるアイテムには、動的プロパティを書けない**(`ItemStack.setDynamicProperty`が`UnsupportedFunctionalityError: Cannot set dynamic properties on stackable items`で失敗する。書けるのは最大スタックが1のアイテムだけ)。個体ごとの情報が必要なときは、loreに見えない色コードで埋め込む(`economy/freshness.js`の`writeStamp`/`readStamp`を参照)。
- **`world.getDynamicProperty`は起動直後(early execution)には読めない**。初回利用時に遅延して読む(`freshness.js`の`advanceClock`と同じ)。
- **ワールドの動的プロパティは1本あたり約32KBが上限**。出品リストのようにJSONで溜めるものは、件数に上限を設ける(`FM_MAX_ORDERS_PER_GENRE`)。
- `event.cancel`などの`beforeEvents`内では、ワールドを変更する処理を直接呼べない。`system.run(...)`で1tick後に回す(`main.js`の入口判定がその形)。

## 7. 置き場所と依存の向きは ARCHITECTURE.md に従う(0.8)

- 新しいコードを書く前に ARCHITECTURE.md の §2(振り分けの手順)を見る。
- ファイルの循環と、フォルダをまたぐ新しい import の向きは `check_cycles.mjs` が止める。直す前に ARCHITECTURE.md §4 の切り方を試す。
- セーブデータのキー(`save-keys.txt`)は変えない・消さない。足したら一覧を作り直す。
- 新しいマイクラAPIの使い方を足したら `api-ledger.md` を作り直す。
- 定期処理は `perfWrap` で包み、何もない時は早く抜ける。
