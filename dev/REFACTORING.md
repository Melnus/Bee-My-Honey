# リファクタリングの進め方

目的は4つ: **①将来のマイクラ本体のアップデートに備える ②処理を軽くする ③保守しやすくする ④互換性(既存のワールド)を守る。**
置き場所の基準は ARCHITECTURE.md。ここは「どう進めるか」と、やってきた記録。

## 1. 原則

1. **動きを変える変更と、動かすだけの変更を、同じ作業に混ぜない。** 移動は移動だけ。直すのは別の作業にする。
2. **保存の形式とキーは変えない。** 変えるなら `economy/migration.js` で古い記録を移す。`check_save_keys.mjs` が、キーが消えたら失敗する。
3. **機械的にやる。** ファイルを分けるときは、行の範囲を切り出して、import を書き換えるスクリプトで直す(手で写さない)。写し間違いと、import の書き忘れが一番多い失敗。
4. **1段ごとに検算を回す。** 手順: `node dev/check/run-all.mjs`(作業前に全部通ることを確認)→ 小さく動かす → `node --check` → `run-all` → 実機。壊れたら、その段だけ戻せる大きさにする。
5. **使われていないと言う前に、grep と export の差分で確かめる。** 消した関数は記録に残す。
6. **実機でしか分からないことは、実機の手順に足す**(`real-device-checklist.md`)。シミュレータの検算は、本体の挙動を保証しない(CONVENTIONS §6)。
7. **やりすぎない。** 動いていて困っていない所は触らない。触るのは「次の機能を足すときに引っかかる所」「本体の更新で壊れそうな所」「測って重いと分かった所」。

## 2. 進め方の型

### 循環を切る
ARCHITECTURE.md §4。台帳を葉に抜く → 関数を上から渡す → 進む / 戻るだけなら許す。

### 大きいファイルを分ける
目安は「1ファイル1つの役割」。**役割が3つ以上混ざっている、または1000行を超えて、しかも読み返して迷う**ときに分ける。行数だけでは分けない(`i18n/strings.js` は文言の一覧なので長くてよい)。いまの上位(文言と `data/` を除く):

| 行数 | ファイル | メモ |
|---:|---|---|
| 904 | `estates/estates.js` | 制作物の配置・素材・支払い・登録。支払い(`payForBuild` 系)と配置の流れが混ざっている |
| 896 | `estates/dungeon.js` | 地下ダンジョンの生成・封じ込め・horde・掃除 |
| 871 | `villages/villages.js` | 村の登録・倉庫の建設・統合。建設(`findHouseSite` 〜 `buildHouse`)は別ファイルにできる |
| 790 | `ui/labor-menu.js` | 規約違反のローカル関数 `L()` が残っている(CONVENTIONS §1) |
| 754 | `estates/ug_gen.js` | 地下の地形生成 |
| 717 | `economy/exchange.js` | 取引所 |

### 軽くする
1. **まず測る。** 定期処理は `perfWrap("名前", ...)` で包んである。実機で遊んだあと `/scriptevent bmh:perf` を打つと、重い順に、回数・平均・最大・合計が出る(`bmh:perf clear` で数え直す)。結果を見てから直す。
2. **何もない時に走らせない。** 先頭で `if (!jobs.size) return;`(エレベーターの形)。
3. **結果を使わないものは計算しない。** 例: 視線プロンプト(`estates/mine.js` `mine.hint`)は、ヒント表示を切っている人にも毎回レイキャストしていた。表示するかどうかを先に見るように直した。
4. **周期を延ばす前に、1回の処理を軽くする。** 周期を延ばすと反応が鈍る。
5. **ループの中で配列を作らない**(`[...map.values()].filter(...)` を毎回呼ぶ、など)。多くの回数呼ばれると分かったものだけ、登録の版を見てキャッシュする。
6. 直したら `bmh:perf clear` → 同じ遊び方 → もう一度見て、数字が下がったことを確かめる。

### マイクラ本体のアップデートに備える
- APIの使用は `api-ledger.md` に一覧にしてある(何を何か所で使っているか)。本体の更新情報と見比べて、使っているものだけ見る。
- 変更に弱いもの(`isValid` がメソッドかプロパティか、など)は `common/util.js` の安全な関数を通す。
- マニフェストの版(`@minecraft/server` `server-ui`)を上げるときは、1つずつ上げて `run-all` と実機を通す(KNOWLEDGE §15)。
- 本体の更新後は、まず `check_startup.mjs` を、その版の型定義に合わせたスタブで回す(KNOWLEDGE §11)。

## 3. 記録

### 0.8 第1〜3段(2026-12)

**第1段: 循環の解消。** 村・不動産・共通をまたぐ13ファイルの輪が、`common/base.js` と `common/tools.js`(名前は「共通」なのに村・不動産の機能を import していた)を中心にできていた。この2つを解体した。

| 旧 | 新 |
|---|---|
| `common/base.js` の `reportError` | `diag/report.js` |
| 〃 `findOriginBone` | `estates/origin.js` |
| 〃 `init_base`(開発コマンド) | `commands/dev-commands.js` の `init_dev_commands` |
| `common/tools.js` の `permToData` | `common/util.js` |
| 〃 村の建物の台帳 | `estates/structs.js` |
| 〃 `confirmDemolish` `demolishGen` | `estates/demolish.js` |
| 〃 村の建物を建てる窓・`buildVillageStruct`・`confirmDemolishStruct` | `estates/build-menu.js`(末尾) |
| 〃 `estateVolumeAt` | `estates/registry.js` |
| 〃 `aboveClearGen` | `estates/estates.js` |
| 〃 `init_tools`(起動・案内) | `estates/boot.js` の `init_estate_boot` |
| `estates/estates.js` の不動産の台帳(`estCache` `estLoad` `estSave` ほか) | `estates/registry.js`(葉) |
| 〃 `showFormRetry` `askYesNo` | `common/forms.js` |
| 〃 `bmhPools` の受け渡し | `setBmhPoolsProvider()`(build-menu が起動時に渡す) |
| `villages/villages.js` の村の台帳(`whCache` `whLoad` `whSave` ほか) | `villages/store.js`(葉) |
| 〃 職業・バニラ日課(`professionOf` `onDuty` ほか) | `villages/villager.js` |
| 〃 畑の世話・植物の判定(`fieldCycle` `isPlant`) | `villages/farm.js` |
| `economy/hrmhrm.js` の口座(`HRMHRM_ID` `ensureHrmhrmAccount`) | `economy/hrmhrm-account.js`(`hrmhrm.js` からも読める) |
| `economy/market-engine.js` の週次の引き落とし | `main.js` が `setWeeklyBillings([...])` で順番を渡す(`check_wiring.mjs`) |

使われていなかった `structReset` `structRegRemoveAt` `dataToPerm` は削除した。起動の呼び出し順は変えていない。
`check_crop_protect.mjs` `check_village_keeper.mjs` `check_village_sign.mjs` は、台帳の移動に合わせて読む先を直した。

**第2段: マイクラAPIの使用台帳。** `dev/api-ledger.md`(`dev/tools/api-ledger.mjs` で作る)と `check_api_ledger.mjs`。`@minecraft/server` から import している名前は9個だけで、よく使うのは `world.getDay()` `world.get/setDynamicProperty()` `system.run/runInterval()`。

**第3段: 軽量化の足場。** `diag/perf.js` と `/scriptevent bmh:perf`。包んだ定期処理: `dungeon.*`(7)、`mine.*`(3)、`villages.tick`、`warehouse.tick`。1か所だけ、結果を使わない計算を直した(`mine.hint`)。ほかの重さは**実機で測ってから**直す(いまの数字は無い)。

**第4段: 実機の `bmh:perf` の結果(2026-12-05)で直したもの。**

| 名前 | 回数 | 平均 | 最大 | 合計 | 判定 |
|---|---:|---:|---:|---:|---|
| `villages.tick` | 166 | 712.33ms | 5125ms | 118247ms | **主因。** 下の `findBellNear` |
| `dungeon.pick` | 33339 | 0.19ms | 9ms | 6276ms | 毎ティックの空回り。ランが無いときは省く |
| `mine.hint` | 6667 | 0.43ms | 4ms | 2876ms | 視線のレイキャスト。許容(切った人には走らない) |
| `warehouse.tick` | 55 | 35.07ms | 1817ms | 1929ms | 最大は日替わりの現場の数え直し(`scanSite`)と見られる。`villages.scanSite` で別に測る |
| 上記以外 | | 0.05ms以下 | 4ms以下 | 1000ms未満 | 問題なし |

- **`findBellNear`(`villages/villages.js`)**: 村の近くにいない間、プレイヤーの周り 49x49 の柱 x 21段 = 約5万ブロックを1つずつ読んでいた(600tickに1回、プレイヤーごと)。`getBlocks` の範囲検索で鐘の位置だけを集め、元の探索順(`villages/bell-search.js`)で同じ鐘を選ぶ形にした。`check_bell_search.mjs` が、ランダムな配置3000通りで元の探索と同じ鐘になることを確かめる。範囲検索が失敗したときは、従来の1ブロックずつの探索に戻る。
- **`pickNext`(`estates/dungeon.js`)**: 地下のランが1つも無いときは、プレイヤーを走査しても何も見つからないので、走査を省いた(動きは同じ)。
- **地下ダンジョンの定期処理は、ランが無い間は動かさない**(`estates/dungeon.js` の `ensureDriver` / `driverIdle`)。ダンジョンは未実装で、入口も `DUNGEON_GATE_OPEN = false` で閉じてあるので、普段はランが作られない。始まるのは、ランを作ったとき(`bmh:cave` など)・保存されたランがあるとき・地下の次元に入り直したとき。止まるのは、ランも待機も生成も無く、地下に誰もいないとき。`mine.prep` / `mine.vote` も、止まっている間は何もしない。コードは消していないので、本実装のときはそのまま使える。`check_dungeon_idle.mjs` が、始まる・止まる条件を確かめる。
- **常駐の定期処理は、すべて `perfWrap` で測れるようにした**(29か所)。追加: `calendar.players` `calendar.minute` `core-guard.patrol` `exchange.tick` `external-items.tick` `freshness.patrol` `hrmhrm.tick` `market.tick` `npc-company.tick` `shulker.sweep` `shulker.patrol` `rvb-link.pump` `village-events.tick` `elevator.tick` `trader.tether`。建築・解体・プレビューなど、作業中だけ動く処理は対象外。
- **`bmh:perf` の最後の行に、保存データの量を出す**(動的プロパティの合計バイト数・キーの数・街の件数)。セーブデータがどれだけ増えているかを、実機で見られる。
- **街(区画整備)の保存を、街ごとのキーに分けた**(`estates/plots.js`)。データは「経済 > 街 > 区画」の入れ子なので、入れ子の単位ごとにキーを分ける方針にした(ARCHITECTURE.md §2)。`bmh:town:<ID>` + 一覧 `bmh:towns`。昔の形(0.7.x の `bmh:districts` 1キー、開発版のページ分け)は読み込み時に自動で移す。街の上限(60件)は遊びとしての上限になった。`check_plots_limit.mjs` が、移行・最悪の大きさ・上限を確かめる。
- **測り方を細かくした**: `villages.merge` / `villages.refresh` / `villages.ensure`(鐘探し) / `villages.scanSite` を追加。`villages.tick` の合計から、残りが「村ごとの見回り」。

**第5段: 実機の `bmh:perf` の結果(2026-12-06。11分ほど遊んだ分)と、土地の台帳。**

| 名前 | 回数 | 平均 | 最大 | 前回(第4段の前) |
|---|---:|---:|---:|---|
| `villages.tick` | 66 | 20.74ms | 85ms | 平均712ms・最大5125ms(約34倍・約60倍軽い) |
| `warehouse.tick` | 22 | 15.05ms | 128ms | 平均35ms・最大1817ms |
| `dungeon.*` | - | - | - | 一覧に出ない(止まっている) |
| `mine.hint` | 2666 | 0.54ms | 2ms | 合計 1445ms で、いまの一番上 |
| `shulker.sweep` | 222 | 3.09ms | 26ms | 合計 685ms(3秒ごと) |
| `villages.scanSite` | 2 | 100.50ms | 109ms | 日替わりの数え直し。2回で201ms |
| 保存データ | | | | 合計 21,335バイト / キー58個 / 街4件 |

計測した定期処理の合計は約4.6秒 / 11分(約0.7%)。大きく重いものは、もう無い。次に効くのは `mine.hint` だが、1回0.54msで、周期を伸ばしても0.1%ほどしか変わらない。サーバーで人数が増えたら、`mine.hint` と `shulker.sweep` を見る。
- **土地の台帳 `estates/land.js`**(区画を土地の単位にする土台): 区画の記録 `bmh:plot:<ID>`、領域のバケット、`plotAt` / `plotOverlapping` / `createPlot` / `updatePlot` / `removePlot`。街の区画は自動で登録される。`check_land.mjs` が確かめる(位置・40の範囲・重なり・領域またぎ・保存・街からの登録)。詳しくは plot-grid-sketch.md。

**第6段: 最大規模の世界のシミュレーション(`dev/tools/simulate-full-world.mjs`)で見つかった重い処理を直した。**
街60件 x 3x3 = 540区画に、不動産を1棟ずつ建てきった世界を、ゲームの外で作って測る(`node --expose-gc dev/tools/simulate-full-world.mjs scripts [typical|worst]`)。時間は Node(V8) の値で、ゲーム内は数倍〜数十倍遅い。「何が件数に比例して伸びるか」と「桁」を見る道具。

| 項目 | 直す前(typical) | 直す前(worst: 一番大きい建物を全区画に) | 直した後 |
|---|---|---|---|
| 不動産の保護の組み立て(`whRebuildSet`) | 3546ms | メモリ不足で停止 | 0.3ms |
| 保護するブロックの集合 | 2,028,624件 / +411MB | 約1000万件 | 0件 / +1MB |
| 保護の1回の判定 | 集合の検索 | - | 約1.5µs(位置から引く) |

- **原因:** `villages/store.js` の `whRebuildSet` が、全部の不動産の「保護するブロック」(1棟で最大19,014個)を1つずつ集合(`whProtected`)に入れ、不動産の登録・解体・村の建設が進むたびに作り直していた。
- **直し方:** 不動産の位置の索引(128x128マスの領域。登録が変わると作り直す。`estVersion`)から、その位置を含む建物を探し、建物の図面の1マスだけを調べる(`isEstateCellProtected` / `isWhProtected`)。保護されるブロックは同じ(`check_protect_equiv.mjs` が、昔の方法と同じ答えになることを 150万か所で確かめる)。集合には、村の倉庫まわりだけが残る。
- **ほかの項目(540区画・不動産540棟):** 保存データは合計377KB・キー1,280個で、最大のキーは `rvb:est_ids` の3.6KB(上限32KBに余裕)。起動時の読み込みは、街 0.2ms・不動産 1.7ms。1回の判定は、不動産の位置検索 約5µs・道の判定 約1µs・土地の位置検索 約1.3µs。件数に比例して伸びるが、桁は問題にならない。

**結果:** 循環のグループは、最大13ファイルの輪を含む5つから、`ui/` のメニューの進む / 戻る2つだけになった。`common/` が村・不動産を import するのは `start.js` だけ。検算は40本から45本(`check_wiring` `check_cycles` `check_api_ledger` `check_save_keys` `check_perf` などを追加)。保存キー82件は変更前と同じ。

### 次の候補(測ってから、困ってから)
- 性能の持ち越し(増える条件・測った値・案・見直す目安)は `dev/perf-backlog.md` にまとめた。0.8.x の区画の作業と一緒に見直す。
- `bmh:perf` をもう一度とって、`villages.tick` と `villages.scanSite`(日替わりの数え直し。最大1.8秒の疑い)を見る。重いままなら、`scanSite` を複数ティックに分ける。
- `villages/villages.js` の建設部分(`findHouseSite` 〜 `buildHouse`、`findBonePad`、`tryRegisterBell`)を `villages/build.js` に分ける。
- `estates/estates.js` を、支払い(`payForBuild` `probePay` `matsList`)と配置・登録に分ける。
- 動的プロパティの読み書き(JSONの読み込みと `try/catch`)が約360か所に散っている。`common/dp.js`(`dpGetJson` `dpSetJson`)にまとめると、サイズ上限や仕様変更の影響を1か所で受けられる。移すときは1つの台帳ずつ、`check_save_keys` を通しながら。
- 街の保存と同じ形(入れ子の単位ごとにキーを分ける)になっているか、ほかの台帳も見直す。まとめて1キーに入れているものは、`bmh:perf` の「保存データ」の行で大きさを見て、大きいものから分ける。
- `ui/labor-menu.js` の `L()` を `strings.js` へ(CONVENTIONS §1)。
