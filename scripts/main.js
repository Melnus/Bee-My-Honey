import { world, system } from "@minecraft/server";

import { MOB_EXCHANGE_BLOCKS } from "./data/mob-trade-data.js";

import { startWeeklyMarketCycle, setWeeklyBillings } from "./economy/market-engine.js";
import { applyLoanBilling } from "./economy/loan.js";
import { applyCardBilling, applyMailOrderPrimeBilling } from "./economy/mail-order.js";
import { applyInsuranceBilling } from "./economy/insurance.js";
import { startBankInterestOnSpawn, applyBankInterest } from "./economy/bank.js";
import { startLedgerScriptEvent } from "./economy/ledger.js";
import { startPriceLevelScriptEvent } from "./economy/price-level.js";
import { startMigrationOnSpawn } from "./economy/migration.js";
import { startPolicyScriptEvent } from "./economy/policy.js";
import { startHrmhrm } from "./economy/hrmhrm.js";
import { startLoanMarket } from "./economy/loan-market.js";
import { startDevBankScriptEvent } from "./economy/dev-bank.js";
import { startInsuranceDeathWatch } from "./economy/insurance.js";
import { startFreshnessPatrol } from "./economy/freshness.js";
import { startCoreGuard } from "./economy/core-guard.js";
import { startPrivateShulker } from "./economy/private-shulker-guard.js";
import { startExchange } from "./economy/exchange.js";
import { startErrorReport } from "./diag/errors-report.js";
import "./common/start.js"; // 村の建物・倉庫・鉱山・港(村・不動産)。読み込むだけで動き出す
import { startRvbLink } from "./economy/rvb-link.js";
import { startVillageSign } from "./ui/village-sign.js";
import { startIdAudit } from "./economy/id-audit.js";
import { startEstateFinisher } from "./estates/estates.js";
import { onWorldReady } from "./common/ready.js";
import { startNpcCompanies } from "./economy/npc-company.js";
import { startCalendar } from "./economy/calendar.js";
import { startVillageEvents } from "./economy/village-events.js";

import { hasFlowerPotAbove, summonWanderingTrader, startTraderTetherLoop } from "./trader/wandering-trader.js";

import { openTradingMenu } from "./ui/trading-menu.js";
import { openMobTradeMenu } from "./ui/mob-trade-menu.js";
import { openInsuranceMenu } from "./ui/insurance-menu.js";
import { openExchangeMenu } from "./ui/exchange-menu.js";
import { openLaborMenu } from "./ui/labor-menu.js";
import { recordLicenseWork } from "./economy/labor.js";
import { noteError } from "./diag/errors.js";

// 週ごとの引き落としの順番(銀行の利息 → ローン → カード → プライム会費 → 保険料)。市場の週切り替えが、この順に呼ぶ。
setWeeklyBillings([applyBankInterest, applyLoanBilling, applyCardBilling, applyMailOrderPrimeBilling, applyInsuranceBilling]);

// ==========================================
// エントリーポイント / Bootstrap
// ==========================================
// 各機能モジュールが持つ「常時実行が必要な処理」（インターバルループやイベント購読）を
// ここでまとめて起動する。個々のロジックの中身は各モジュール側を参照。

// 経済変動エンジン: 週替わりの相場リセット・銀行利子付与・ニュース配信
startWeeklyMarketCycle();

// 口座＆インベントリ管理: ログイン時の銀行利子チェック
startMigrationOnSpawn(); // 既存ワールドの金額換算(利息の付与より先に登録すること)
startBankInterestOnSpawn();
startDevBankScriptEvent(); // 管理用: /scriptevent bmh:devbank で開発銀行機構の判断の履歴を表示
startLoanMarket(); // 借入依頼の掲示板。貸し手への返済の配達(ログイン時)
startHrmhrm(); // HRMHRMの会計と自動運用。管理用: /scriptevent bmh:account [hrmhrm|list]
startPolicyScriptEvent(); // 管理用: /scriptevent bmh:policy list|get|set|reset|history(金融政策のパラメータ)
startPriceLevelScriptEvent(); // 管理用: /scriptevent bmh:pricelevel [インフレ指数] で物価水準を表示・変更
startLedgerScriptEvent(); // 管理用: /scriptevent bmh:ledger [週数] でエメラルド発行台帳の集計を表示

// 法人テンプレート: 鐘=村 / ロードストーン=会社 の登記・固定・日次の保守。管理用: /scriptevent bmh:core list|info|dissolve|purge
startCoreGuard();

// 専用シュルカー: シュルカーボックスとプレイヤーを1対1で結ぶ(本で触って登録)。壊す・爆発・他人が開くのを防ぐ。管理用: /scriptevent bmh:pshulker list|release
startPrivateShulker();

// 取引所(0.5.6 の土台。UI と入口は次): 売り手の保留の代金の受け取り(ログイン時)・日次の処理(出品の期限・HRMHRMの在庫の補充)
startExchange();
startRvbLink();
onWorldReady(() => startEstateFinisher()); // 台座から3日たった建物の本体を建てる(権利のモデル)
startIdAudit(); // /scriptevent bmh:itemcheck: 使っているアイテムIDが、ゲームに存在するかを調べる
startVillageSign(); // 村の倉庫の「クエスト」看板をタップすると、その村の依頼の画面が開く
startErrorReport(); // 握り潰されたエラーの記録(/scriptevent bmh:errors)
startNpcCompanies();
startCalendar(); // 女王歴の記念日(戦勝記念日の村の英雄・村民の日の記録)
startVillageEvents(); // 村の★運んでよ・緊急調達(日次)

// 食品の鮮度(在庫側): プレイヤーのインベントリを5秒ごとに走査し、鮮度のスタンプ(loreに埋め込み)を更新。期限切れは腐った肉に変換
startFreshnessPatrol();

// 行商人召喚: 係留中の行商人の鈍足維持・引き戻しループ
startTraderTetherLoop();

// 保険: プレイヤー死亡を検知して契約中の保険を自動精算
startInsuranceDeathWatch();

// ==========================================
// 巣箱インタラクト判定 / 動物交易・行商人召喚の入口判定
// ==========================================
// 「本を持ってブロックを右クリック」を、各機能メニューへ振り分けるルーター。
// ここは各機能への入口の一覧性を保つため、あえて main.js に残している。
world.beforeEvents.playerInteractWithBlock.subscribe((event) => {
  const { player, block, itemStack } = event;
  if (!block || !itemStack) return;

  // 書見台 + 紙 → 郵便販売メニュー(Skein)。本ではなく紙が起点、植木鉢は不要。
  if (itemStack.typeId === "minecraft:paper" && block.typeId === "minecraft:lectern") {
    event.cancel = true;
    system.run(() => openExchangeMenu(player));
    return;
  }

  if (itemStack.typeId !== "minecraft:book") return;

  // 書見台 + 本 → HRMHRM Partners HLD 労働市場ポータル
  if (block.typeId === "minecraft:lectern") {
    event.cancel = true;
    system.run(() => openLaborMenu(player, block.location));
    return;
  }

  // 骨ブロック + 真上に植木鉢 → 保険窓口
  if (block.typeId === "minecraft:bone_block" && hasFlowerPotAbove(block)) {
    event.cancel = true;
    system.run(() => openInsuranceMenu(player));
    return;
  }

  // 巣箱(プレイヤー設置)はこれまで通り、メインメニュー全体への入口として残す
  if (block.typeId === "minecraft:beehive") {
    event.cancel = true;
    system.run(() => openTradingMenu(player));
    return;
  }

  // 巣(自然湧き)は単体でハチとの交易窓口にする
  if (block.typeId === "minecraft:bee_nest") {
    event.cancel = true;
    system.run(() => openMobTradeMenu(player, "honeycomb"));
    return;
  }

  // 白い羊毛 + 真上に植木鉢 → 行商人を呼び出す
  if (block.typeId === "minecraft:white_wool" && hasFlowerPotAbove(block)) {
    event.cancel = true;
    system.run(() => summonWanderingTrader(player, block));
    return;
  }

  // 鉄ブロック + 真上に植木鉢 → 取引所(旧・ゴーレムとの現物資産取引。0.5.8から取引所の「相場で取引」に移った)
  if (block.typeId === "minecraft:iron_block" && hasFlowerPotAbove(block)) {
    event.cancel = true;
    system.run(() => openExchangeMenu(player));
    return;
  }

  // 通貨交易ブロック: 指定ブロック + 真上に植木鉢 → 対応する通貨の動物交易メニュー
  const currKey = MOB_EXCHANGE_BLOCKS[block.typeId];
  if (currKey && hasFlowerPotAbove(block)) {
    event.cancel = true;
    system.run(() => openMobTradeMenu(player, currKey));
  }
});

// 自然湧きの行商人はオフにして、上記の召喚方法に一本化する
// ※ gamerule doTraderSpawning は Java 版専用。Bedrock 版は mobevent で止める。
//   （スクリプトの spawnEntity による召喚は影響を受けない）
system.run(() => {
  try {
    world.getDimension("overworld").runCommand("mobevent minecraft:wandering_trader_event false");
  } catch (e) {
    console.warn("[BeeMyHoney] Failed to disable natural trader spawning: " + e);
  }
});

// ==========================================
// 労働市場ライセンス: 実測進捗トラッキング
// ------------------------------------------
// スタッフサービスの資格(ネザー/水中/エンド)は「試験に金を払って運試し」ではなく、
// 実際にその分野の作業(対象ブロックの設置/破壊)を行った実績で進捗する。
// ==========================================
world.afterEvents.playerPlaceBlock.subscribe((event) => {
  try {
    let biomeId;
    try {
      biomeId = event.dimension.getBiome(event.block.location)?.id;
    } catch (e) { noteError("main:(コールバック: subscribe):L167", e);
      biomeId = undefined; // 未読み込みチャンク等は判定不能として扱う(バイオーム指定があるライセンスは進捗しない)
    }
    recordLicenseWork(event.player, event.block.typeId, "place", event.block.location, event.dimension.id, biomeId);
  } catch (e) {
    console.warn("[BeeMyHoney] License tracking (place) error: " + e);
  }
});

world.afterEvents.playerBreakBlock.subscribe((event) => {
  try {
    // 破壊前のブロック情報(brokenBlockPermutation)から typeId を取る
    const typeId = event.brokenBlockPermutation?.type?.id;
    if (!typeId) return;
    let biomeId;
    try {
      biomeId = event.dimension.getBiome(event.block.location)?.id;
    } catch (e) { noteError("main:(コールバック: subscribe):L184", e);
      biomeId = undefined;
    }
    recordLicenseWork(event.player, typeId, "break", event.block.location, event.dimension.id, biomeId);
  } catch (e) {
    console.warn("[BeeMyHoney] License tracking (break) error: " + e);
  }
});


