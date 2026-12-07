# 構成と、機能の振り分け基準

「この処理はどこに置くか」で迷ったら、このファイルを見る。循環とフォルダ間の向きは `check/check_cycles.mjs` が見張っている。
(リファクタリングの進め方は REFACTORING.md、書き方の規約は CONVENTIONS.md。)

## 1. フォルダの役割(0.8 開発中)

| フォルダ | 役割 | 置いてよいもの | 置かないもの |
|---|---|---|---|
| `main.js` | 全体の組み立て(composition root) | 各機能の起動呼び出し、機能同士をつなぐ `setXxx(...)` | 業務の処理 |
| `common/` | 村・不動産・経済のどれにも属さない道具 | `util.js`(ブロック・エンティティの安全な読み取り)、`forms.js`(窓の共通部品)、`bi.js`(言語)、`prefs.js`、`state.js` | 村・不動産・経済の業務処理。**例外は `start.js` だけ**(村・不動産の起動の組み立て) |
| `diag/` | エラーの記録・通知・負荷の計測 | `errors.js`(葉)、`report.js`、`perf.js`(葉)、`errors-report.js` | 業務の処理 |
| `i18n/` | 表示文言と言語の判定 | `strings.js`、`lang.js`、`names.js` | 処理 |
| `data/` | データ表(定数・価格・設計図・取引リスト) | 純粋なデータと、それを引く小さな関数 | ゲームの状態を変える処理 |
| `economy/` | お金・市場・会社・ローン・保険・労働・取引所 | 計算・保存・定期処理 | 窓(`ui/`へ) |
| `estates/` | 不動産(建物の建築・保護・解体・鉱山・港・エレベーター・地下ダンジョン)と、土地(区画) | 建築の流れ、台帳(`registry.js` `structs.js` `land.js`)、街の区画整備(`plots.js`)、建築メニュー(`build-menu.js`) | 村の倉庫の処理(`villages/`へ) |
| `villages/` | 村(鐘の検知・倉庫・村人の職業・畑・生産) | 台帳(`store.js`)、倉庫(`warehouse.js`)、生産の計算(`engine.js`) | 不動産の建築の流れ |
| `commands/` | `/scriptevent bmh:xxx` の開発・管理コマンド | コマンドの受け口 | 業務の処理(中身は各機能の関数を呼ぶだけ) |
| `ui/` | 経済・取引・村の窓(server-ui) | 窓の組み立てと、入力の受け取り | 計算・保存(`economy/` の関数を呼ぶ) |
| `trader/` | 行商人 | | |

## 2. 振り分けの手順(上から順に当てはめる)

1. **表示する文言か?** → `i18n/strings.js` に足す(CONVENTIONS §1)。
2. **処理を持たないデータ(表・定数・設計図)か?** → `data/`(村・不動産に固有の設計図は `villages/village-data.js` `villages/blueprint.js` `estates/customs.js`)。
3. **保存する記録(台帳)の読み書きか?** → 「台帳」にする。
   - 置き場所: 不動産は `estates/registry.js` と `estates/structs.js`、村は `villages/store.js`、経済は `economy/account.js` `economy/core-registry.js` など。
   - 台帳は**他の機能モジュールを import しない「葉」**にする(読み書きと、保存形式に直結した小さな検索だけ)。村も不動産も会社も、まず台帳を読むので、台帳が機能を import すると必ず輪になる。
   - 保存のキー名と形式は変えない(`check_save_keys.mjs` が見張る)。変えるなら `economy/migration.js` で移す。
   - **入れ子の単位ごとにキーを分ける**(経済 > 街 > 区画 > 建物)。1つの動的プロパティに全部をまとめると、1つの文字列の上限(32,767バイト)に当たり、1件の変更で全部を書き直すことになる。土地(区画)は `bmh:plot:<ID>` + 領域ごとのバケット `bmh:plots:<次元>:<rx>,<rz>`(`estates/land.js`。街に依存しない葉)、街は `bmh:town:<ID>` + 一覧 `bmh:towns`、不動産は `rvb:est:<ID>` + 一覧 `rvb:est_ids`、村は `rvb:wh:<ID>` + 一覧 `rvb:wh_ids` がこの形。一覧のキーは最後に書く。
   - 形を変えるときは、読み込み時に古い形を新しい形へ移す(書けたことを確かめてから古いキーを消す。一覧のキーは最後に書く)。手本は `estates/plots.js` の `migrateLegacy`。
4. **プレイヤーが開く窓か?** → 経済・取引・村の窓は `ui/`、建築まわりの窓は `estates/build-menu.js`。窓は入力を集めて関数を呼ぶだけにして、計算と保存は持たない。
5. **起動時に購読・定期処理を始めるものか?** → そのモジュールの `init_xxx()` に入れ、`main.js`(または村・不動産なら `common/start.js`)から決まった順に呼ぶ。トップレベルでワールドに触らない(`check_startup.mjs`)。定期処理は `perfWrap("名前", ...)` で包んで、`/scriptevent bmh:perf` で重さを見られるようにする。
6. **マイクラ本体のAPIを直接呼ぶか?**
   - 変わりやすい読み取り(`isValid`、ブロック・エンティティの取得など)は `common/util.js` の安全な関数を通す。
   - 新しいAPIを使い始めたら `node dev/tools/api-ledger.mjs scripts > dev/api-ledger.md` で台帳を作り直す(差分が「何を使い始めたか」の記録になる)。
   - 薄いだけの包みは増やさない。包むのは、**本体の更新で壊れた実績がある**か**同じ書き方が何か所も出てくる**ときだけ。
7. **複数の機能をまたいでつなぐものか?** → `main.js` か `common/start.js` に書く。下の層は上の層を import しない。上から関数を渡す(`setWeeklyBillings` `setBmhPoolsProvider` `setRvbProvider` のように)。

## 3. 依存の向き

- **ファイルの循環は禁止。** 例外は、メニューの「進む / 戻る」だけ(`ui/` の取引・銀行系と、村・コアのメニュー)。どちらも相手の関数を、関数の中でしか呼ばない場合に限る。例外の一覧は `check_cycles.mjs` の `ALLOWED_CYCLES`。
- **フォルダをまたぐ import の向き**は `check_cycles.mjs` の `ALLOWED_EDGES` が基準。新しい向きが必要になったら、先に「本当に上下が逆ではないか」を考え、それでも必要ならそこと、この表を一緒に直す。
- いまの「望ましくないが残っている向き」(減らす方向でのみ動かす):
  - `data → economy`(4か所: 価格表が経済の関数を引く)
  - `economy → ui`(2か所: 保管箱の見張りが窓を開く)
  - `diag → common`(エラーの表示が言語を引く)
  - `villages ↔ estates`(どちらも設計図 `customs.js` と登録の台帳を読む。台帳は葉にしてあるので輪にはならない)
  - `common → villages / estates / economy`(`start.js` だけ。組み立て役なので許す)

## 4. 循環を見つけたときの切り方

1. **輪の中で、みんなが読んでいる「台帳・定数・純関数」を探して、葉のファイルへ抜く。** 村の `store.js`、不動産の `registry.js`、HRMHRMの口座 `hrmhrm-account.js` はこれで切った。これで足りることが一番多い。
2. 台帳を抜いても、**下が上の関数を呼びたい**場合は、上から関数を渡す(`setXxx`)。注意: 渡し忘れは黙って動かなくなるので、`check_wiring.mjs` のような検算を必ず足す。
3. 画面の「進む / 戻る」だけなら、循環のまま許す。
4. 抜く前に、**どの関数がトップレベルで実行されるか**を確認する(輪を切ると読み込み順が変わる)。トップレベルでは宣言だけにして、実行は `init_xxx()` の中に置く。

## 5. 新しい機能を足すときのチェック

- [ ] 置き場所は §2 で決めた。台帳を新しく作るなら葉になっている。
- [ ] 保存キーを足したら `save-keys.txt` を作り直した。既存のキーは変えていない。
- [ ] 定期処理は、何もない時に早く抜ける(`if (!jobs.size) return;`)。`perfWrap` で包んだ。
- [ ] 新しい `@minecraft/*` の使い方があれば `api-ledger.md` を作り直した。
- [ ] 実機でしか確かめられない所を `real-device-checklist.md` に足した。
- [ ] `node dev/check/run-all.mjs` が全部通る。
