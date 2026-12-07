# Bee My Honey — 開発マイルストーン(2026-11-30 整理)

経緯・詳細は配布パック直下の `CHANGELOG.md` が正本。ここは「済」と「これから(計画)」だけ。
新しいセッションは、`CONVENTIONS.md` → `KNOWLEDGE.md` → このファイル → `HANDOFF.md` の順に読む。

## 現在

- 最新版: **0.7.19**(0.7.19: 不動産の建物の保護を、位置から引く形に。最大規模の世界のシミュレーション付き / 0.7.18 の性能改善版: 村の巡回が約30倍軽く・ダンジョンの定期処理は動かさない・街の保存を街ごとのキーに・土地(区画)の台帳の土台・内部の整理 / 0.7.7 = 0.7.5 で締めたあとのバグ修正・職能ライセンス・ID検品・派遣の段階制 / 0.7.8 = グリーンハウスの作物 / 0.7.13 = 建物の権利モデル: 権利 → 台座 → 3日後に完成 / 0.7.14 = 村の契約(鐘にインク)・村の言語 / 0.7.15 = 蔵の門番から倉庫を建てる・契約の人数の関門の修正)。`manifest.json` は作者が更新する(版数と `min_engine_version` 1.26.50。こちらでは触らない)。
- 検算: パックのルートで `node ../dev/check/run-all.mjs`(40本)。実機でしか確認できない項目は `dev/real-device-checklist.md`(§42〜§58・§63 が未確認)。

## 済

- 0.1〜0.3: 為替・行商人・融資・保険・通販・先物・労働市場・需要圧力
- 0.4: 取引所の基礎(バルク・プール・生鮮)、価格の全面再設計、ローン・クエスト・派遣
- 0.5: 法人(村・会社)、専用シュルカー、取引所のエンジンとUI、NPC会社
- 0.6: 村システム(職業検知と手工業・村メニュー・物々交換・運んでよ・暦・地域タイプ・村同士の取引)、ポーション・本、食品鮮度
- 0.7: 職能ライセンス(15職・試験10問・専用クエスト)、起動時の早期実行対策、保有施設・オーナーズクラブのプロジェクト・貸借の刷新・会社の在庫、RVB の完全統合、ギフトカード(偽造対策つき)、建材の価格登録、派遣先の刷新、村のクエスト看板、表示設定(個人)、寄贈者の欄、customs の分割

## これから(計画)

1. **次のアップデート**: 保護の四隅タップ(40^3。仕組みを詰めてから。`dev/sketch/sketch-area.md`)/ データセンター(設計図は0.7.7で data に取り込み済み。残りは仕組み) / 発電所と電力(`dev/sketch/sketch-power-plant.md`。消費口を先に設計して対で実装)/ ハイブシステム(`dev/sketch/hive-system.md`)
2. 作者の未実装の改善案: `dev/sketch/unimplemented-proposals-0.6.x.md`(取引所の値動き監視と反応買い、村の売買の3日サイクル、休止後の起点リセット)
3. NPC会社の冬眠の自動判定
4. 開発者機能: manifest のバージョン診断(時期未定。`dev/sketch/devtool-manifest-diagnosis.md`)
5. 村の暫定値の調整(実機の数字を見てから): 距離の上乗せ、運んでよの失敗ペナルティ、満杯時の扱い、記念日の贈り物、特産の量・仕入れ予算、地域「適性」の効果、生産のない職業ブロックへの生産追加
6. 見送り・積み残し: 食品の自動分類(`dev/sketch/sketch-food-auto-classification.md`)、`labor-menu.js` のライセンス未取得時の導線の穴、ライセンス Lv3 以降、株連動型敵対解除、`team` 系コマンド

## 設計の参照先

- 価格: `dev/guide/pricing-guide.md`・`pricing-scale-table.md`・`pricing-settings.md`(最低賃金の根拠は `dev/spec/village-baseline.md`)
- 取引所: `dev/spec/exchange-spec.md`・`dev/guide/exchange-items-list.md`
- 村・会社: `dev/spec/village-company-flow-spec.md`・`corporate-template-spec.md`・`development-bank.md`・`hrmhrm-accounting.md`
- クエスト・派遣・ローン: `dev/guide/quest-guide.md`・`dev/spec/quest-template-spec.md`・`dispatch-spec.md`・`loan-market-spec.md`
