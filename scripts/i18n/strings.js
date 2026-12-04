// ==========================================
// UIテキスト辞書 / UI String Dictionary
// ==========================================
export const STR = {
  marketNewsHeader: { ja: "§e======  週刊・蜂森経済新聞 ======§r", en: "§e======  Weekly Bee News ======§r" },
  marketNewsFooter: { ja: "§e==============================§r", en: "§e==============================§r" },
  mainTitle: { ja: "ハニカム電子取引所", en: "Bee Exchange" },
  mainBody: {
    ja: (day, bal, net) => `【Day ${day}/7 日目】\n電子残高: ${bal} E\n推計総資産: ${net} E\n\n操作を選択してください:`,
    en: (day, bal, net) => `[Day ${day}/7]\nEmerald Balance: ${bal} E\nNet Worth: ${net} E\n\nSelect an action:`
  },
  btnBank: { ja: "口座管理\n(預入・引出)", en: "Bank\n(Deposit & Withdraw)" },
  btnForex: { ja: "外貨為替\n(5種の通貨)", en: "Forex Market\n(5 Currencies)" },
  btnStock: {
    ja: (count) => `株式市場\n(${count}銘柄)`,
    en: (count) => `Stock Market\n(${count} Tickers)`
  },
  btnFutures: { ja: "花の先物\n(レバレッジ取引)", en: "Flower Futures\n(Leverage Trade)" },
  btnLang: {
    ja: (cur) => ` 言語設定\n(現在: ${cur === "ja" ? "日本語" : "English"})`,
    en: (cur) => ` Language\n(Current: ${cur === "ja" ? "日本語" : "English"})`
  },
  langTitle: { ja: "言語設定 / Language", en: "Language / 言語設定" },
  langBody: { ja: "表示言語を選択してください。", en: "Please select a display language." },
  langBtnJa: { ja: "日本語", en: "日本語" },
  langBtnEn: { ja: "English", en: "English" },
  langSetMsg: { ja: "§a表示言語を日本語に設定しました。", en: "§aDisplay language set to English." },
  bankTitle: { ja: "口座管理", en: "Bank Account" },
  bankBody: {
    ja: (bal, inv, rate) => `電子残高: ${bal} E\n所持現物: ${inv} エメラルド\n週利 ${rate}%（元本保証・低リターン）`,
    en: (bal, inv, rate) => `Bank Balance: ${bal} E\nIn Inventory: ${inv} Emeralds\nWeekly Interest: ${rate}% (Guaranteed, Low Return)`
  },
  bankDepositBtn: { ja: "預け入れる", en: "Deposit" },
  bankDepositModalTitle: { ja: "エメラルドを預け入れる", en: "Deposit Emeralds" },
  bankDepositStepBody: {
    ja: (qty, inv) => `口座へ預け入れる\n\n数量: ${qty} E\n所持数: ${inv} E`,
    en: (qty, inv) => `Deposit to Balance\n\nQty: ${qty} E\nIn Inventory: ${inv} E`
  },
  bankConfirmDeposit: { ja: "この数量で預け入れる", en: "Confirm Deposit" },
  bankWithdrawBtn: { ja: "引き出す", en: "Withdraw" },
  bankLoanDeskBtn: { ja: "ローン窓口", en: "Loan Desk" },
  // ------------------------------------------
  // 入出金履歴 — strings.js の bankLoanDeskBtn の直後に貼る
  // ------------------------------------------
  bankHistoryBtn: { ja: "入出金履歴", en: "Account History" },
  historyTitle: { ja: "入出金履歴", en: "Account History" },
  historyEmpty: { ja: "まだ履歴がありません。", en: "No history yet." },
  historyLine: {
    ja: (isIn, amount, day, text) => `${isIn ? "§a+" : "§c-"}${amount}E§r ${day}日目 ${text}`,
    en: (isIn, amount, day, text) => `${isIn ? "§a+" : "§c-"}${amount}E§r Day ${day} ${text}`
  },
  historyFrom: { ja: (name) => `(${name}から)`, en: (name) => ` (from ${name})` },
  historyTo: { ja: (name) => `(${name}へ)`, en: (name) => ` (to ${name})` },
  historyFlowUnknown: { ja: "その他", en: "Other" },
  historyFlow: {
    quest_wage: { ja: "クエスト報酬", en: "Quest reward" },
    dispatch_margin: { ja: "派遣マージン", en: "Dispatch margin" },
    hire_bonus: { ja: "雇用ボーナス", en: "Hiring bonus" },
    bank_interest: { ja: "預金利息", en: "Deposit interest" },
    dividend: { ja: "配当", en: "Dividend" },
    loan_disbursed: { ja: "ローン借入", en: "Loan disbursed" },
    loan_repaid: { ja: "ローン返済", en: "Loan repayment" },
    lend_out: { ja: "融資(貸出)", en: "Lending out" },
    lend_return: { ja: "融資の回収", en: "Lending returned" },
    card_payment: { ja: "カード返済", en: "Card payment" },
    commodity_buy: { ja: "現物の購入", en: "Commodity buy" },
    commodity_sell: { ja: "現物の売却", en: "Commodity sell" },
    bulk_buy: { ja: "まとめ買い", en: "Bulk buy" },
    bulk_sell: { ja: "まとめ売り", en: "Bulk sell" },
    forex_buy: { ja: "外貨の購入", en: "Forex buy" },
    forex_sell: { ja: "外貨の売却", en: "Forex sell" },
    stock_buy: { ja: "株の購入", en: "Stock buy" },
    stock_sell: { ja: "株の売却", en: "Stock sell" },
    futures_margin: { ja: "先物の証拠金", en: "Futures margin" },
    futures_settle: { ja: "先物の決済", en: "Futures settlement" },
    mail_order: { ja: "郵便販売", en: "Mail order" },
    prime_fee: { ja: "プライム会費", en: "Prime fee" },
    insurance: { ja: "保険料", en: "Insurance" },
    labor_compensation: { ja: "事故補償", en: "Accident compensation" },
    labor_penalty: { ja: "違約金", en: "Penalty" },
    deposit: { ja: "預け入れ", en: "Deposit" },
    withdraw: { ja: "引き出し", en: "Withdrawal" }
  },
  bankWithdrawModalTitle: { ja: "エメラルドを引き出す", en: "Withdraw Emeralds" },
  bankWithdrawStepBody: {
    ja: (qty, bal) => `口座から引き出す\n\n数量: ${qty} E\n口座残高: ${bal} E`,
    en: (qty, bal) => `Withdraw from Balance\n\nQty: ${qty} E\nBalance: ${bal} E`
  },
  bankConfirmWithdraw: { ja: "この数量で引き出す", en: "Confirm Withdrawal" },
  back: { ja: "« 戻る", en: "« Back" },
  bankDepositMsg: { ja: (n) => `§a[Bank] ${n}エメラルドを入金しました。`, en: (n) => `§a[Bank] Deposited ${n} Emeralds.` },
  bankWithdrawMsg: { ja: (n) => `§a[Bank] ${n}エメラルドを引き出しました。`, en: (n) => `§a[Bank] Withdrew ${n} Emeralds.` },
  bankInvShortage: { ja: "§cエメラルドが足りません。", en: "§cInsufficient Emeralds in inventory." },
  bankAccShortage: { ja: "§c口座残高が不足しています。", en: "§cInsufficient account balance." },
  bankInterestMsg: { ja: (n) => `§a[利子] 口座残高に${n}Eの利子がつきました。`, en: (n) => `§a[Interest] Earned ${n}E in bank interest.` },

  forexTitle: { ja: "外貨為替", en: "Forex Market" },
  forexBody: { ja: (bal) => `残高: ${bal} E\n外貨を保有するとレートに応じて資産が増減します。`, en: (bal) => `Balance: ${bal} E\nHolding currencies fluctuates your net worth.` },
  forexButtonLine: { ja: (rate, hold, diff) => `レート: ${rate}E | 保有:${hold} ${diff}`, en: (rate, hold, diff) => `Rate: ${rate}E | Hold:${hold} ${diff}` },
  waveChartLabel: { ja: "§b▽ 週間推移 (Day1→7・アイコンが浮き沈み)§r", en: "§b▽ Weekly Trend (Day1→7)§r" },
  none: { ja: "[未保有]", en: "[None]" },
  forexTradeBody: {
    ja: (desc, rate, hold, buyRate, bal) => `${desc}\n\n現在レート: 1口 = ${rate} E\n保有数: ${hold} 口` + (hold > 0 ? ` (取得: ${buyRate}E)` : "") + `\n残高: ${bal} E`,
    en: (desc, rate, hold, buyRate, bal) => `${desc}\n\nCurrent Rate: 1 unit = ${rate} E\nHoldings: ${hold} units` + (hold > 0 ? ` (Buy: ${buyRate}E)` : "") + `\nBalance: ${bal} E`
  },
  forexBuyBtn: { ja: "買う（数量を指定）", en: "Buy (choose quantity)" },
  forexSellBtn: { ja: "売る（数量を指定）", en: "Sell (choose quantity)" },
  forexBuyModalTitle: { ja: (name) => `${name} を買う`, en: (name) => `Buy ${name}` },
  forexSellModalTitle: { ja: (name) => `${name} を売る`, en: (name) => `Sell ${name}` },
  qtyMinus100: { ja: "§c-100", en: "§c-100" },
  qtyMinus50: { ja: "§c-50", en: "§c-50" },
  qtyMinus10: { ja: "§c-10", en: "§c-10" },
  qtyPlus10: { ja: "§a+10", en: "§a+10" },
  qtyPlus50: { ja: "§a+50", en: "§a+50" },
  qtyPlus100: { ja: "§a+100", en: "§a+100" },
  // 数量の入力欄(統一の数量入力。旧: ±10/50/100の段階ボタン)
  // 既存ワールドの金額換算(migration.js)
  migrationDone: {
    ja: (factor) => `§e[経済更新] 価格の基準が変わったため、あなたの口座・借入・カード・先物などの金額を ×${factor} に換算しました(労働日数に換算した資産の大きさは変わりません)。`,
    en: (factor) => `§e[Economy update] Prices were re-based, so your balance, loans, card and futures amounts were converted by x${factor} (your wealth measured in days of labor is unchanged).`
  },
  qtyFieldLabel: { ja: (max) => `数量(半角の数字・最大 ${max})`, en: (max) => `Quantity (digits only, max ${max})` },
  formBackToggle: { ja: "« 戻る(オンにして送信)", en: "« Back (switch on and submit)" },
  qtyFieldHint: { ja: "例: 250", en: "e.g. 250" },
  qtyAllToggle: { ja: (max) => `全額(最大 ${max} をすべて)`, en: (max) => `All (the maximum, ${max})` },
  qtyInvalid: { ja: (max) => `§c数量は 1〜${max} の整数で入力してください。`, en: (max) => `§cEnter a whole number from 1 to ${max}.` },
  qtyEnter: { ja: "数量を入力し直す", en: "Change quantity" },
  qtyAll: { ja: "全額(最大)にする", en: "Use maximum" },
  qtyConfirmBuy: { ja: "この数量で購入する", en: "Confirm Purchase" },
  qtyConfirmSell: { ja: "この数量で売却する", en: "Confirm Sale" },
  qtyStepBuyBody: {
    ja: (name, qty, unitCost, cost, max, bal) => `${name} を購入\n\n数量: ${qty} (最大: ${max})\n単価: ${unitCost} E\n合計: §c${cost} E§r\n残高: ${bal} E`,
    en: (name, qty, unitCost, cost, max, bal) => `Buying ${name}\n\nQty: ${qty} (Max: ${max})\nUnit: ${unitCost} E\nTotal: §c${cost} E§r\nBalance: ${bal} E`
  },
  qtyStepSellBody: {
    ja: (name, qty, unitCost, gain, max, hold) => `${name} を売却\n\n数量: ${qty} (最大: ${max})\n単価: ${unitCost} E\n受取: §a${gain} E§r\n保有: ${hold}`,
    en: (name, qty, unitCost, gain, max, hold) => `Selling ${name}\n\nQty: ${qty} (Max: ${max})\nUnit: ${unitCost} E\nProceeds: §a${gain} E§r\nHold: ${hold}`
  },
  forexBuyMsg: { ja: (name, qty, cost) => `§a[Forex] ${name} を${qty}口購入 (-${cost}E)`, en: (name, qty, cost) => `§a[Forex] Bought ${qty} units of ${name}. (-${cost}E)` },
  forexSellMsg: { ja: (name, qty, pnl) => `§a[Forex] ${name} ${qty}口売却 (損益: ${pnl >= 0 ? "§a+" : "§c"}${pnl}§a E)`, en: (name, qty, pnl) => `§a[Forex] Sold ${qty} units of ${name}. (PnL: ${pnl >= 0 ? "§a+" : "§c"}${pnl}§a E)` },
  forexSellShortage: { ja: "§c売却できる外貨が足りません。", en: "§cYou do not hold enough units to sell." },
  forexNoFunds: { ja: "§c1口も購入できるEがありません。", en: "§cYou cannot afford even 1 unit." },

  stockTitle: { ja: "株式市場", en: "Stock Market" },
  stockBody: { ja: (bal) => `残高: ${bal} E\n各企業の株式を売買します。`, en: (bal) => `Balance: ${bal} E\nTrade corporate equities.` },
  stockButtonLine: { ja: (price, hold, pnl) => `Price: ${price} E | 保有:${hold} ${pnl}`, en: (price, hold, pnl) => `Price: ${price} E | Hold:${hold} ${pnl}` },
  stockTradeBody: {
    ja: (desc, price, holds, bought, bal) => `${desc}\n\n株価: ${price} E\n保有数: ${holds} 株` + (holds > 0 ? ` (買値: ${bought}E)` : "") + `\n口座残高: ${bal} E`,
    en: (desc, price, holds, bought, bal) => `${desc}\n\nPrice: ${price} E\nShares: ${holds}` + (holds > 0 ? ` (Avg: ${bought}E)` : "") + `\nBalance: ${bal} E`
  },
  stockBuyBtn: { ja: "買う（数量を指定）", en: "Buy (choose quantity)" },
  stockSellBtn: { ja: "売る（数量を指定）", en: "Sell (choose quantity)" },
  stockBuyModalTitle: { ja: (name) => `${name} を買う`, en: (name) => `Buy ${name}` },
  stockSellModalTitle: { ja: (name) => `${name} を売る`, en: (name) => `Sell ${name}` },
  stockBuyMsg: { ja: (name, qty, cost) => `§a[Stock] ${name} を${qty}株購入 (-${cost}E)`, en: (name, qty, cost) => `§a[Stock] Bought ${qty} shares of ${name}. (-${cost}E)` },
  stockSellMsg: { ja: (name, qty, pnl) => `§a[Stock] ${name} ${qty}株売却 (損益: ${pnl >= 0 ? "§a+" : "§c"}${pnl}§a E)`, en: (name, qty, pnl) => `§a[Stock] Sold ${qty} shares of ${name}. (PnL: ${pnl >= 0 ? "§a+" : "§c"}${pnl}§a E)` },
  stockSellShortage: { ja: "§c売却できる株式がありません。", en: "§cYou do not own this stock." },
  stockNoFunds: { ja: "§c1株も購入できるEがありません。", en: "§cYou cannot afford even 1 share." },

  divBtnReady: { ja: "配当を受け取る\n(本日分・受給可能)", en: "Claim Dividend\n(Available today)" },
  divBtnDoneToday: { ja: "配当 受取済み\n(本日分)", en: "Dividend Claimed\n(Today)" },
  divBtnLocked: { ja: (th) => `配当ロック中\n(評価額 ${th}E 以上で解禁)`, en: (th) => `Dividend Locked\n(Unlocks at ${th}E value)` },
  divNotEligible: { ja: (th, val) => `§c配当には評価額 ${th}E 以上の保有が必要です (現在: ${val}E)`, en: (th, val) => `§cRequires at least ${th}E in stock value (Current: ${val}E)` },
  divAlreadyClaimed: { ja: "§e本日の配当は受け取り済みです。", en: "§eYou already claimed today's dividend." },
  divClaimMsg: { ja: (name) => `§a[配当] ${name} の配当物資を受け取りました！`, en: (name) => `§a[Dividend] Claimed dividend rewards from ${name}!` },
  divClaimCashMsg: { ja: (name, n) => `§a[配当] ${name} から配当金 ${n}E を受け取りました！`, en: (name, n) => `§a[Dividend] Received a ${n}E cash dividend from ${name}!` },

  futuresTitle: { ja: "花の先物契約", en: "Flower Futures" },
  futuresIntroBody: {
    ja: (margin, days, bal) => `【花の先物契約】\n銘柄ごとに証拠金${margin}Eで${days}日後の相場を予測。銘柄あたり1建玉まで。\n所持: ${bal}E\n§c※決済で口座がマイナスになると債務不履行扱い！§r`,
    en: (margin, days, bal) => `[Flower Futures]\nMargin ${margin}E per contract, ${days}-day maturity. One position per instrument.\nBalance: ${bal}E\n§c*A negative balance on settlement triggers default!§r`
  },
  futuresPosLabelHeld: { ja: (qty) => `建玉 ${qty}枚`, en: (qty) => `Position: ${qty}` },
  futuresPosLabelNone: { ja: "建玉なし", en: "No position" },
  futuresNoPositionLine: { ja: "現在、建玉はありません。", en: "No open position." },
  futuresPositionLine: {
    ja: (qty, strike, dueDay, readyNote) => `建玉 ${qty}枚 / 建値 ${strike}E / 満期 ${dueDay}日目${readyNote}`,
    en: (qty, strike, dueDay, readyNote) => `${qty} contracts @ ${strike}E, due day ${dueDay}${readyNote}`
  },
  futuresReadyNote: { ja: "（決済可）", en: " (ready)" },
  futuresNotReadyNote: { ja: "（未到来）", en: "" },
  futuresCurrentPriceLabel: { ja: "現在値", en: "Current" },
  futuresBtnSettle: { ja: "決済する", en: "Settle" },
  futuresBtnOpenContract: { ja: "契約する", en: "Open Contract" },
  futuresNotMaturedMsg: { ja: "まだ満期日ではありません。", en: "Contract has not matured yet." },
  futuresBuyModalBody: {
    ja: (qty, cost, bal, days, mult) => `契約数量: ${qty}枚\n必要証拠金: ${cost}E (所持 ${bal}E)\n満期まで${days}日、決済倍率×${mult}`,
    en: (qty, cost, bal, days, mult) => `Quantity: ${qty}\nMargin required: ${cost}E (have ${bal}E)\nMatures in ${days} days, x${mult} on settlement`
  },
  futuresBtnConfirm: { ja: "契約を確定", en: "Confirm" },
  futuresOpenMsg: { ja: (strike, day) => `§a[Futures] 先物契約成立 (基準:${strike}E)。Day ${day} に戻ってきてください。`, en: (strike, day) => `§a[Futures] Contract opened! (Strike:${strike}E) Return on Day ${day}.` },
  futuresMarginShortage: { ja: "§c証拠金5Eが足りません。", en: "§cNeed 5 Emeralds in account balance." },
  futuresBody: {
    ja: (status) => `【ウィザーローズ指数 約束型先物】\n証拠金5Eで2日後の花相場を予測。\n満期日に上がれば利益、下がれば損失。\n§c※債務不履行はハチの制裁対象！§r\n\n${status}`,
    en: (status) => `[Wither Rose Index Futures]\nMargin: 5E. 2-day maturity prediction.\nProfit if it rises, loss if it falls.\n§c*Defaulting triggers bee swarms!§r\n\n${status}`
  },
  futuresActive: { ja: (strike, due, day) => `契約中: 基準 ${strike}E | 満期: Day ${due} (本日: Day ${day})`, en: (strike, due, day) => `Contract: Strike ${strike}E | Due: Day ${due} (Today: Day ${day})` },
  futuresNone: { ja: "現在契約はありません。", en: "No active contracts." },
  futuresSettle: { ja: "契約を満期精算する", en: "Settle Contract" },
  futuresOpen: { ja: "契約を結ぶ (5E)", en: "Open Long Contract (5E)" },
  futuresSettleMsg: {
    ja: (settle, strike, pnl) => `§a[Futures] 満期清算: ${settle}E (基準:${strike}E)\n損益: ${pnl >= 0 ? "§a+" : "§c"}${pnl}§a E`,
    en: (settle, strike, pnl) => `§a[Futures] Settled at ${settle}E (Strike:${strike}E)\nPnL: ${pnl >= 0 ? "§a+" : "§c"}${pnl}§a E`
  },
  futuresNotMatured: { ja: (due) => `§eまだ満期ではありません。Day ${due} に戻ってきてください。`, en: (due) => `§eNot matured yet. Return on Day ${due}.` },
  futuresDefault: { ja: "§4§l[債務不履行!]§r\n§c損失を支払えませんでした！警備バチが制裁に現れます！", en: "§4§l[DEFAULT!]§r\n§cFailed to pay the debt! Enraged bees attack!" },




  // --- 動物交易(モブトレード) ---
  mobTradeShowoff: {
    ja: (mob, cur) => `${mob}はブロックに${cur}を置いて見せびらかしている…`,
    en: (mob, cur) => `${mob} shows off some ${cur} placed on the block…`
  },
  mobTradeHoldLabel: { ja: (n, cur) => `所持: ${n} ${cur}`, en: (n, cur) => `You have: ${n} ${cur}` },
  mobTradeBuyBtn: { ja: "●今日の取引商品", en: "Today's Goods for Sale" },
  mobTradeSellBtn: { ja: "●今日の買取商品", en: "Today's Buyback Items" },
  mobTradeRateBtn: { ja: "●換金レート", en: "Exchange Rate" },
  // v0.3.4 #3: Paws & Blackpots(APL窓口=干し草の俵から入る猫の店)
  mobTradePbBtn: { ja: "●Paws & Blackpots(猫の店)", en: "Paws & Blackpots (Cat's Shop)" },
  pbTitle: { ja: "Paws & Blackpots", en: "Paws & Blackpots" },
  pbBody: {
    ja: (bal, cur, moodLabel, pct) => `ネコの店主が気まぐれに値札をつけている…\n所持: ${bal} ${cur}\nネコの機嫌: ${moodLabel}(値引き ${pct}%)`,
    en: (bal, cur, moodLabel, pct) => `The cat shopkeeper prices things on a whim…\nYou have: ${bal} ${cur}\nCat's mood: ${moodLabel} (${pct}% off)`
  },
  pbMoodLabels: {
    ja: ["そっぽを向いている", "ふつう", "ちょっとご機嫌", "ご機嫌", "とてもご機嫌", "ごろごろ絶好調"],
    en: ["Looking away", "Neutral", "Slightly pleased", "Pleased", "Very pleased", "Purring loudly"]
  },
  pbItemLine: { ja: (price, cur, stock) => `\n${price} ${cur} ・在庫 ${stock}`, en: (price, cur, stock) => `\n${price} ${cur} · Stock ${stock}` },
  pbItemSoldOutLine: { ja: "\n§c売り切れ", en: "\n§cSold out" },
  pbItemLicenseLine: { ja: (price, cur) => `\n${price} ${cur} ・§e要ネザーライセンス`, en: (price, cur) => `\n${price} ${cur} · §eNether license required` },
  pbSellBtn: { ja: "納品する(買い取ってもらう)", en: "Deliver Goods (Sell to Shop)" },
  pbPetBtn: { ja: "ネコを撫でる", en: "Pet the Cat" },
  pbGiftBtn: { ja: "魚をあげる", en: "Give the Cat a Fish" },
  pbSellTitle: { ja: "納品(買取)", en: "Deliver Goods" },
  pbSellDesc: { ja: "※実物を1個ずつ買い取ってもらえる", en: "*The shop buys items one at a time" },
  pbLicenseRequired: { ja: "§cこれはネザーライセンスがないと売ってもらえないようだ…", en: "§cYou need a Nether license to buy this…" },
  pbSoldOut: { ja: "§c売り切れのようだ…", en: "§cSold out…" },
  pbPetDone: { ja: (label) => `§aネコは目を細めて喉を鳴らした…(機嫌: ${label})`, en: (label) => `§aThe cat purrs with narrowed eyes… (Mood: ${label})` },
  pbPetAlready: { ja: "§7今日はもう撫でさせてもらった。", en: "§7You already petted the cat today." },
  pbGiftDone: { ja: (label) => `§aネコは魚をぺろりと平らげた！(機嫌: ${label})`, en: (label) => `§aThe cat gobbles up the fish! (Mood: ${label})` },
  pbNoFish: { ja: "§cあげられる魚(タラ/サケ)を持っていない。", en: "§cYou have no fish (cod/salmon) to give." },
  pbMoodMax: { ja: "§7ネコはもう十分ご機嫌だ。", en: "§7The cat is already in top spirits." },

  // v0.3.4 #3: 生鮮市場(GLB窓口=苔ブロックから入るオーダーボード)
  mobTradeFmBtn: { ja: "●取引所(生鮮市場はここへ移りました)", en: "Exchange (Fresh Market moved here)" },
  fmTitle: { ja: "生鮮市場", en: "Fresh Market" },
  fmBody: {
    ja: (bal, cur) => `ウーパールーパーが市場の水槽から顔を出している…\n所持: ${bal} ${cur}\n※実在庫制。誰かが納品しないと品物は並ばない。`,
    en: (bal, cur) => `The axolotl peeks out of the market tank…\nYou have: ${bal} ${cur}\n*Real stock only: goods appear only when someone delivers them.`
  },
  fmGenreLine: { ja: (n) => `\n出品 ${n}件`, en: (n) => `\n${n} listing(s)` },
  fmGenreBody: {
    ja: (genre, bal, cur) => `${genre}\n所持: ${bal} ${cur}`,
    en: (genre, bal, cur) => `${genre}\nYou have: ${bal} ${cur}`
  },
  fmItemLine: { ja: (price, cur, n) => `\n最安 ${price} ${cur} ・出品 ${n}件`, en: (price, cur, n) => `\nFrom ${price} ${cur} · ${n} listing(s)` },
  fmItemNoneLine: { ja: "\n§7出品なし", en: "\n§7No listings" },
  fmDeliverBtn: { ja: "納品する(満載のシュルカー)", en: "Deliver (full shulker)" },
  fmChartHeader: { ja: "価格推移(直近の約定)", en: "Price history (recent trades)" },
  fmChartNone: { ja: "§7(まだ約定履歴がありません)", en: "§7(No trades yet)" },
  fmChartLatest: { ja: (p, cur) => `直近 ${p} ${cur}/個`, en: (p, cur) => `Latest ${p} ${cur}/each` },
  fmNoOrders: { ja: "§7出品はまだありません。", en: "§7No listings yet." },
  fmOrderLine: { ja: (no, price, cur, qty) => `#${no}  ${price} ${cur} × ${qty}個`, en: (no, price, cur, qty) => `#${no}  ${price} ${cur} x ${qty}` },
  fmOrderMeta: { ja: (fresh, region) => `\n${fresh} ・産地: ${region}`, en: (fresh, region) => `\n${fresh} · Origin: ${region}` },
  fmFreshLabel: { ja: (pct) => `鮮度 ${pct}%`, en: (pct) => `Freshness ${pct}%` },
  fmFreshNone: { ja: "鮮度なし", en: "No spoilage" },
  fmOwnMark: { ja: " §e(あなたの出品)", en: " §e(yours)" },
  fmBuyQtyBody: {
    ja: (no, price, cur, stock, bal) => `出品 #${no}\n単価: ${price} ${cur} ・残り ${stock}個\n所持: ${bal} ${cur}`,
    en: (no, price, cur, stock, bal) => `Listing #${no}\nPrice: ${price} ${cur} · ${stock} left\nYou have: ${bal} ${cur}`
  },
  fmBuyQtyBtn: { ja: (q, total, cur) => `${q}個(${total} ${cur})`, en: (q, total, cur) => `${q} (${total} ${cur})` },
  fmBuyOwn: { ja: "§7自分の出品は買えません。", en: "§7You can't buy your own listing." },
  fmBuyInsufficient: { ja: "§cGLBが足りません。", en: "§cNot enough GLB." },
  fmBuyGone: { ja: "§c出品が見つかりません(売り切れ・鮮度切れの可能性)。", en: "§cListing not found (sold out or spoiled)." },
  fmBuyLack: { ja: (n) => `§c残りが${n}個しかありません。`, en: (n) => `§cOnly ${n} left.` },
  fmBuyDoneSuffix: { ja: (qty, total, cur) => `を${qty}個購入した(-${total} ${cur})`, en: (qty, total, cur) => ` x${qty} (-${total} ${cur})` },
  fmEarnings: { ja: (n, cur) => `§a出品した商品が売れて${n} ${cur}を受け取った。`, en: (n, cur) => `§aYour listings sold: received ${n} ${cur}.` },
  fmDeliverNone: {
    ja: "§c近くに納品できるシュルカーがありません(全27スロットが最大スタックで埋まり、同じジャンルの品だけ入っていること)。",
    en: "§cNo deliverable shulker nearby (all 27 slots full stacks, one genre only)."
  },
  fmDeliverHeader: {
    ja: (genre, region) => `${genre}の満載シュルカーを納品します。\n産地: ${region}(価格の目安に反映されます)\n最終価格はあなたが決められます。\n\n`,
    en: (genre, region) => `Delivering a full ${genre} shulker.\nOrigin: ${region} (reflected in the price guide)\nYou set the final price.\n\n`
  },
  fmDeliverKindSuffix: { ja: (count, lo, hi, cur) => ` ×${count}\n  目安 ${lo}〜${hi} ${cur}/個\n`, en: (count, lo, hi, cur) => ` x${count}\n  Guide ${lo}-${hi} ${cur}/each\n` },
  fmDeliverInputBtn: { ja: "価格を入力して納品する", en: "Set prices and deliver" },
  fmDeliverPriceLabel: { ja: (lo, hi, cur) => ` (目安 ${lo}〜${hi} ${cur}/個)`, en: (lo, hi, cur) => ` (guide ${lo}-${hi} ${cur}/each)` },
  fmDeliverDone: { ja: (n) => `§a${n}品目を出品しました。売れると自動で口座に入金されます。`, en: (n) => `§aListed ${n} item type(s). Earnings are deposited automatically when sold.` },
  fmDeliverBoardFull: { ja: "§c掲示板が一杯です。出品が捌けてからもう一度どうぞ。", en: "§cThe board is full. Try again after some listings sell." },

  // 食品の鮮度(在庫側巡回)
  futuresPriceLine: { ja: (price) => `${price}E/枚`, en: (price) => `${price}E/share` },
  freshnessRotted: { ja: (n) => `§c食べ物が腐ってしまった…(${n}個)`, en: (n) => `§cSome food rotted (${n})` },
  freshnessLoreLine: { ja: (pct) => `§7鮮度: ${pct}%`, en: (pct) => `§7Freshness: ${pct}%` },
  freshnessLoreWarn: { ja: "§c変な匂いがする…もうしまわないと…", en: "§cIt smells off... better put it away." },
  freshnessDebugAged: { ja: (n) => `§7[鮮度] 手持ちの食品を${n}日分進めました。`, en: (n) => `§7[Freshness] Advanced held food by ${n} day(s).` },
  freshnessDebugLine: { ja: (id, n, age, life) => `§7[鮮度] ${id} ×${n}: ${age} / ${life} 日`, en: (id, n, age, life) => `§7[Freshness] ${id} x${n}: ${age} / ${life} days` },
  freshnessDebugStampFail: { ja: (e) => `§c[鮮度] スタンプを書き込めませんでした: ${e}`, en: (e) => `§c[Freshness] Could not write the stamp: ${e}` },
  freshnessDebugNone: { ja: "§7[鮮度] 手持ちに対象の食品がありません。", en: "§7[Freshness] No perishable food in your inventory." },
  mobTradeLeaveBtn: { ja: "●いや今日はやめとくよ", en: "Not today" },

  mobTradeBuyTitle: { ja: "今日の取引商品", en: "Today's Goods for Sale" },
  mobTradeBuyDesc: { ja: "※外貨をつかって買えるもの", en: "*Spend currency to buy these" },
  mobTradeSellTitle: { ja: "今日の買取商品", en: "Today's Buyback Items" },
  mobTradeSellDesc: { ja: "※物を渡すと外貨に変換してもらえる", en: "*Hand over items to convert them into currency" },
  mobTradeYourBalance: { ja: (n, cur) => `現在の所持: ${n} ${cur}`, en: (n, cur) => `Current balance: ${n} ${cur}` },
  mobTradeItemLine: { ja: (price, cur) => `\n${price} ${cur}`, en: (price, cur) => `\n${price} ${cur}` },
  mobTradeSellItemLine: { ja: (price, cur) => `\n+${price} ${cur}`, en: (price, cur) => `\n+${price} ${cur}` },
  // 1口が複数個の品(統一プライシングのロット)の個数表示。品名の直後に付ける。lot=1の時は呼び出し側で空にする
  mobTradeLotSuffix: { ja: (n) => ` ×${n}`, en: (n) => ` x${n}` },

  mobTradeInsufficientCurrency: { ja: "§c外貨が足りないようだ…", en: "§cNot enough currency…" },
  mobTradeBuySuccessPrefix: { ja: "§a", en: "§aYou received " },
  mobTradeBuySuccessSuffix: { ja: "を受け取った！", en: "!" },
  mobTradeNoItemPrefix: { ja: "§c", en: "§cYou don't seem to have " },
  mobTradeNoItemSuffix: { ja: "を持っていないようだ…", en: "…" },
  mobTradeSellSuccessPrefix: { ja: "§b", en: "§bYou handed over " },
  mobTradeSellSuccessSuffix: { ja: (n, cur) => `を渡して${n} ${cur}を受け取った。`, en: (n, cur) => ` for ${n} ${cur}.` },

  mobTradeRateTitle: { ja: "換金レート", en: "Exchange Rate" },
  mobTradeRateLine: { ja: (cur, rate) => `${cur} = ${rate} エメラルド(E)`, en: (cur, rate) => `${cur} = ${rate} Emerald(s) (E)` },
  mobTradeRefOthers: { ja: "参考用の他の外貨:", en: "For reference, other currencies:" },

  mobTradeLeaveTitle: { ja: "今日はやめとくよ", en: "Not Today" },
  mobTradeLeaveBody: { ja: "立ち去りますか？", en: "Will you leave?" },
  mobTradePetBtn: { ja: "なでる / 手を振る", en: "Pet / Wave" },
  mobTradeShooBtn: { ja: "追い払う動作をする / しっしっ！", en: "Shoo it away / \"Shoo!\"" },
  mobTradePetResult: { ja: (mob) => `${mob}はニコニコしながら帰っていった。`, en: (mob) => `${mob} happily wanders off.` },
  mobTradeShooResult: { ja: (mob) => `${mob}が驚いて少し暴れた…`, en: (mob) => `${mob} panics and lashes out a bit…` },

  traderSummonMsg: { ja: "§a遠くから鈴の音が聞こえ、行商人がやってきた…", en: "§aA bell rings in the distance — a Wandering Trader has arrived…" },

  // --- ゴーレムの宝石取引(現物資産) ---
  golemShowoff: { ja: "ゴーレムがずっしりとした佇まいで、鉱物の輝きを見せている…", en: "The Golem stands heavily, showing off the glint of raw minerals…" },
  golemBalanceLabel: { ja: (n) => `所持エメラルド: ${n} E`, en: (n) => `Emeralds on hand: ${n} E` },
  golemTitle: { ja: "現物資産取引", en: "Physical Asset Exchange" },
  golemHoldLabel: { ja: (n) => `保有量: ${n}`, en: (n) => `Held: ${n}` },
  golemPriceLabel: { ja: (n) => `現在価格: ${n} E / 個`, en: (n) => `Current Price: ${n} E / each` },
  golemBuy1: { ja: "1個 買う", en: "Buy 1" },
  golemBuy5: { ja: "5個 買う", en: "Buy 5" },
  golemBuyMax: { ja: "買えるだけ買う", en: "Buy Max" },
  golemSell1: { ja: "1個 売る", en: "Sell 1" },
  golemSell5: { ja: "5個 売る", en: "Sell 5" },
  golemSellAll: { ja: "全て売る", en: "Sell All" },
  golemBuySuccess: { ja: (n, item, cost) => `§a${item}を${n}個購入した(-${cost} E)`, en: (n, item, cost) => `§aBought ${n}x ${item} (-${cost} E)` },
  golemSellSuccess: { ja: (n, item, gain) => `§b${item}を${n}個売却した(+${gain} E)`, en: (n, item, gain) => `§bSold ${n}x ${item} (+${gain} E)` },
  golemNothingToTrade: { ja: "§c取引できる数がありません。", en: "§cNothing to trade." },
  golemInsufficientFunds: { ja: "§cエメラルドが足りません。", en: "§cNot enough Emeralds." },
  golemInsufficientItems: { ja: "§c保有数が足りません。", en: "§cYou don't hold enough." },
  golemBuyRawtextPrefix: { ja: () => "§a", en: (qty) => `§aBought ${qty}x ` },
  golemBuyRawtextSuffix: { ja: (qty, cost) => `を${qty}個購入した(-${cost} E)`, en: (qty, cost) => ` (-${cost} E)` },
  golemSellRawtextPrefix: { ja: () => "§b", en: (qty) => `§bSold ${qty}x ` },
  golemSellRawtextSuffix: { ja: (qty, gain) => `を${qty}個売却した(+${gain} E)`, en: (qty, gain) => ` (+${gain} E)` },
  // v0.3.4 #1: 現物取引のカテゴリ分岐(希少資源/一般資源)・一般資源のシュルカー単位バルク取引
  golemCategoryBody: { ja: "取り扱う資産の種類を選んでください。", en: "Choose an asset category." },
  golemCategoryRare: { ja: "希少資源", en: "Rare Resources" },
  golemCategoryGeneral: { ja: "一般資源", en: "General Resources" },
  golemBulkPriceLabel: { ja: (n) => `シュルカー1箱(1,728個)あたり: ${n} E`, en: (n) => `Per shulker (1,728): ${n} E` },
  golemBulkBuyButton: { ja: "空のシュルカーに買う", en: "Buy into an empty shulker" },
  golemBulkSellButton: { ja: "満載のシュルカーを売る", en: "Sell a full shulker" },
  golemBulkNoEmptyShulker: { ja: "§c近くに空のシュルカーボックスがありません。", en: "§cNo empty shulker box nearby." },
  golemBulkNoMatchingFullShulker: { ja: "§c近くにこの資源で満載のシュルカーボックスがありません。", en: "§cNo matching full shulker box nearby." },
  golemBulkInsufficientFunds: { ja: "§cエメラルドが足りません。", en: "§cNot enough Emeralds." },
  golemBulkBuySuccess: { ja: (item, cost) => `§a${item}を1シュルカー分(1,728個)購入した(-${cost} E)`, en: (item, cost) => `§aBought 1 shulker (1,728x) of ${item} (-${cost} E)` },
  golemBulkSellSuccess: { ja: (item, gain) => `§b${item}を1シュルカー分(1,728個)売却した(+${gain} E)`, en: (item, gain) => `§bSold 1 shulker (1,728x) of ${item} (+${gain} E)` },

  // --- 郵便販売カタログ(カテゴリ制) / Mail Order Catalog (categorized) ---
  mailBrowseCategoriesBtn: { ja: "カタログを見る（カテゴリ別）", en: "Browse Catalog (by Category)" },
  mailBargainBtn: { ja: " 本日のお買い得コーナー（レア5点・20%引）", en: " Today's Bargain Corner (5 Rare Items, 20% Off)" },
  mailPrimeBtn: {
    ja: (active) => active ? " プライムスタンダード管理（加入中）" : " プライムスタンダードに加入（送料無料）",
    en: (active) => active ? " Manage Prime Standard (Active)" : " Join Prime Standard (Free Shipping)"
  },
  mailCategoryListTitle: { ja: "カタログ・カテゴリ", en: "Catalog Categories" },
  mailCategoryListBody: { ja: (bal) => `所持: ${bal}E\nカテゴリを選んでください。`, en: (bal) => `Balance: ${bal}E\nChoose a category.` },
  mailShippingLabel: { ja: (fee) => (fee > 0 ? `\n送料: ${fee}E` : `\n送料: §a無料(プライム)§r`), en: (fee) => (fee > 0 ? `\nShipping: ${fee}E` : `\nShipping: §aFree (Prime)§r`) },
  mailCatalogBody: { ja: (bal, fee) => `所持: ${bal}E${fee > 0 ? `\n注文ごとに送料${fee}Eがかかります。` : `\n§aプライムスタンダード加入中: 送料無料§r`}`, en: (bal, fee) => `Balance: ${bal}E${fee > 0 ? `\nEach order has a ${fee}E shipping fee.` : `\n§aPrime Standard active: free shipping§r`}` },
  mailBargainTitle: { ja: "本日のお買い得コーナー", en: "Today's Bargain Corner" },
  mailBargainBody: {
    ja: (bal) => `所持: ${bal}E\n地平線の彼方からの特選レア品。20%引き・毎日入れ替わります。`,
    en: (bal) => `Balance: ${bal}E\nSpecially selected rare goods, 20% off. Rotates daily.`
  },
  mailBargainButtonLine: { ja: (price, orig) => `${price}E §0(通常 ${orig}E)§r`, en: (price, orig) => `${price}E §0(Regular ${orig}E)§r` },
  mailPurchaseMsg: { ja: (name, cash, card, ship) => `§a${name}を購入しました。(現金${cash}E + カード${card}E${ship > 0 ? ` / 送料${ship}E込み` : " / 送料無料"})`, en: (name, cash, card, ship) => `§aPurchased ${name}. (Cash ${cash}E + Card ${card}E${ship > 0 ? `, incl. ${ship}E shipping` : ", free shipping"})` },

  mailPrimeTitle: { ja: "プライム会員管理", en: "Prime Membership" },
  mailPrimeBody: {
    ja: (fee, sknValue, threshold, premiumActive, premiumEligible) =>
      `【プライムスタンダード】(郵便販売)\n週額${fee}E自動引き落とし・送料無料。\n\n【スケインプライムプレミアム】(株式連動)\nSKN評価額 ${sknValue}E / 必要額 ${threshold}E\n加入中: ${premiumActive ? "はい" : "いいえ"}${premiumEligible ? "" : "\n§c※評価額が不足しています§r"}\n加入すると配達時にオウムが同伴し、たまに芸を披露します。`,
    en: (fee, sknValue, threshold, premiumActive, premiumEligible) =>
      `[Prime Standard] (Mail Order)\nAuto-billed ${fee}E/week. Free shipping.\n\n[Skein Prime Premium] (Stock-linked)\nSKN value: ${sknValue}E / Required: ${threshold}E\nActive: ${premiumActive ? "Yes" : "No"}${premiumEligible ? "" : "\n§cInsufficient stock value§r"}\nParrots escort your deliveries and may perform a trick.`
  },
  mailPrimeStandardSubBtn: { ja: "プライムスタンダードに加入する", en: "Subscribe to Prime Standard" },
  mailPrimeStandardUnsubBtn: { ja: "プライムスタンダードを解約する", en: "Cancel Prime Standard" },
  mailPrimePremiumSubBtn: { ja: "プライムプレミアムに加入する", en: "Activate Prime Premium" },
  mailPrimePremiumUnsubBtn: { ja: "プライムプレミアムを解約する", en: "Deactivate Prime Premium" },
  mailPrimeStandardSubMsg: { ja: "§aプライムスタンダードに加入しました。次回から送料無料です。", en: "§aSubscribed to Prime Standard. Shipping is now free." },
  mailPrimeStandardUnsubMsg: { ja: "§eプライムスタンダードを解約しました。", en: "§eCanceled Prime Standard." },
  mailPrimePremiumSubMsg: { ja: "§aプライムプレミアムに加入しました！配達にオウムが同伴します。", en: "§aActivated Prime Premium! Parrots will now escort your deliveries." },
  mailPrimePremiumUnsubMsg: { ja: "§eプライムプレミアムを解約しました。", en: "§eDeactivated Prime Premium." },
  mailPrimePremiumNotEligible: { ja: "§cSKN株の評価額が必要額に届いていません。", en: "§cYour SKN stock value doesn't meet the requirement." },
  primeStandardBilled: { ja: (n) => `§b[Skein] プライムスタンダード会費 ${n}E を引き落としました。`, en: (n) => `§b[Skein] Billed ${n}E for Prime Standard.` },
  primeStandardCanceled: { ja: "§e[Skein] 残高不足のためプライムスタンダードを自動解約しました。", en: "§e[Skein] Insufficient balance — Prime Standard was auto-canceled." },
  primeParrotArrive: { ja: "§a遠くから羽ばたきの音…配達のオウムが荷物と一緒に舞い降りた！", en: "§aA flutter of wings — a delivery parrot swoops down with your package!" },
  primeParrotTrick: { ja: "§a配達のオウムが舞い降り、ちょっとした芸を披露してくれた！", en: "§aThe delivery parrot swoops down and performs a little trick for you!" },

  // ------------------------------------------
  // 郵便販売 (Skein) 追加分
  // ------------------------------------------
  mailMenuTitle: { ja: "郵便販売 (Skein)", en: "Mail Order (Skein)" },
  mailMenuBody: {
    ja: (bal, creditText, overdue) => `地平線の彼方から、あなたのチェストまで。§o- Skein -§r\n所持: ${bal}E\nカード利用可能額: ${creditText}\nカード延滞: ${overdue ? "あり" : "なし"}`,
    en: (bal, creditText, overdue) => `From beyond the horizon, to your chest. §o- Skein -§r\nBalance: ${bal}E\nAvailable credit: ${creditText}\nCard overdue: ${overdue ? "Yes" : "No"}`
  },
  mailCreditAvailable: { ja: (amount) => `${amount}E`, en: (amount) => `${amount}E` },
  mailCreditNone: { ja: "未発行", en: "No card" },
  mailBtnManageCard: { ja: "カード管理", en: "Manage Card" },
  mailCatalogTitle: { ja: "カタログ", en: "Catalog" },
  mailCardSuspendedMsg: { ja: "§cカードが利用停止中です。", en: "§cYour card is suspended." },
  mailNoCardMsg: { ja: "§c現金が足りず、カードも未発行です。", en: "§cNot enough cash, and no card on file." },
  mailCreditLimitMsg: { ja: "§c利用限度額を超えています。", en: "§cExceeds your credit limit." },
  mailPurchaseFailedMsg: { ja: "§c購入できませんでした。", en: "§cCould not purchase." },
  mailCardApplyTitle: { ja: "カード発行", en: "Card Application" },
  mailCardApplyBody: {
    ja: "後払いクレジットカードに申し込みますか？限度額は信用スコアで決まります。",
    en: "Apply for a credit card? Limit is based on your credit score."
  },
  mailCardApplyBtn: { ja: "申し込む", en: "Apply" },
  mailCardDeniedMsg: {
    ja: (score) => `§c審査に通りませんでした(信用スコア${score})。`,
    en: (score) => `§cApplication denied (score ${score}).`
  },
  mailCardIssuedMsg: {
    ja: (limit, minPayment) => `§aカードが発行されました。限度額${limit}E / 最低返済額${minPayment}E(固定)`,
    en: (limit, minPayment) => `§aCard issued. Limit ${limit}E / Fixed min payment ${minPayment}E`
  },
  mailCardManagementTitle: { ja: "カード管理", en: "Card Management" },
  mailCardManagementBody: {
    ja: (limit, balance, minPayment, overdue) => `利用限度額: ${limit}E\n利用残高: ${balance}E\n最低返済額(固定): ${minPayment}E\n延滞: ${overdue ? "あり" : "なし"}`,
    en: (limit, balance, minPayment, overdue) => `Limit: ${limit}E\nBalance: ${balance}E\nFixed min payment: ${minPayment}E\nOverdue: ${overdue ? "Yes" : "No"}`
  },
  mailBtnPayFull: { ja: "一括返済する", en: "Pay Full Balance" },
  mailBtnTalkToTurtle: { ja: "カメさんに相談する(債務整理)", en: "Talk to the Turtle (Debt Relief)" },
  mailPaidFullMsg: { ja: (paid) => `§a${paid}Eを一括返済しました。`, en: (paid) => `§aPaid off ${paid}E.` },
  mailNoBalanceOrCashMsg: {
    ja: "§c返済する残高がないか、現金が不足しています。",
    en: "§cNo balance to pay, or insufficient cash."
  },
  mailNoDebtMsg: { ja: "現在、整理すべき債務はありません。", en: "You have no debt to relieve." },
  mailTurtleDeskTitle: { ja: "カメさんの相談窓口", en: "The Turtle's Advisory Desk" },
  mailTurtleDeskBody: {
    ja: (balance) => `現在の残高: ${balance}E\n\n【組み直し】最低返済額を下げ、延滞を解消。利息は継続。信用情報が軽く悪化。\n\n【債務整理】残債を半額に。カードは一定期間停止し、信用情報が大きく悪化。`,
    en: (balance) => `Current balance: ${balance}E\n\n[Restructure] Lower min payment, clear overdue. Interest continues. Minor credit hit.\n\n[Settle] Reduce balance by half. Card suspended. Major credit hit.`
  },
  mailBtnRestructure: { ja: "返済計画を組み直す", en: "Restructure Plan" },
  mailBtnSettleDebt: { ja: "債務整理する", en: "Settle Debt" },
  mailRestructuredMsg: {
    ja: (newMin) => `§a最低返済額を${newMin}Eに変更しました。`,
    en: (newMin) => `§aMin payment lowered to ${newMin}E.`
  },
  mailSettledMsg: {
    ja: (reduced) => `§e残債を${reduced}Eに減額しました。カードは利用停止になります。`,
    en: (reduced) => `§eBalance reduced to ${reduced}E. Card is now suspended.`
  },

  // ------------------------------------------
  // ローン窓口(借入・融資)
  // ------------------------------------------
  loanDeskTitle: { ja: "ローン窓口", en: "Loan Desk" },
  loanDeskBody: {
    ja: (statusLabel, balance, count, overdue) => `信用状態: ${statusLabel}\n借入残高: ${balance}E / 契約件数: ${count}件\n延滞: ${overdue ? "あり" : "なし"}`,
    en: (statusLabel, balance, count, overdue) => `Credit: ${statusLabel}\nLoan Balance: ${balance}E / Contracts: ${count}\nOverdue: ${overdue ? "Yes" : "No"}`
  },
  loanBtnBorrow: { ja: "借りる", en: "Borrow" },
  loanBtnLend: { ja: "貸す", en: "Lend" },
  loanBorrowPlanTitle: { ja: "借入プラン選択", en: "Choose a Loan Plan" },
  loanAlreadyBorrowing: { ja: "§c既に返済中のローンがあります。", en: "§cYou already have an active loan." },
  loanBorrowPlanBody: {
    ja: "難易度が高いほど必要な信用スコアと金利が上がります。\n",
    en: "Higher difficulty needs higher credit score and interest.\n"
  },
  loanTierBtn: {
    ja: (amount, difficulty) => `${amount}E (難易度${difficulty})`,
    en: (amount, difficulty) => `${amount}E (Difficulty ${difficulty})`
  },
  loanDeniedScoreLow: {
    ja: (score, need) => `§c審査に落ちました(信用スコア${score} / 必要${need})`,
    en: (score, need) => `§cApplication denied (score ${score} / needs ${need})`
  },
  loanDeniedAlreadyActive: { ja: "§c既にローンを利用中です。", en: "§cYou already have an active loan." },
  loanApprovedMsg: {
    ja: (amount, weeklyPayment, weeks) => `§a審査通過！${amount}Eを借り入れました。週${weeklyPayment}E×${weeks}週で返済してください。`,
    en: (amount, weeklyPayment, weeks) => `§aApproved! Borrowed ${amount}E. Repay ${weeklyPayment}E/week for ${weeks} weeks.`
  },
  loanAlreadyLending: {
    ja: "§c既に貸し付け中です。完済または回収されるまでお待ちください。",
    en: "§cYou already have an active loan out."
  },
  loanBorrowerListTitle: { ja: "融資希望者一覧", en: "Borrower Candidates" },
  loanBalanceBody: { ja: (bal) => `所持: ${bal}E`, en: (bal) => `Balance: ${bal}E` },
  loanCandidateLine: {
    ja: (name, amount, weeks, ratePct, repayPct) => `${name} - 希望額${amount}E / ${weeks}週 / 金利${ratePct}% / 返済見込${repayPct}%`,
    en: (name, amount, weeks, ratePct, repayPct) => `${name} - ${amount}E / ${weeks}w / ${ratePct}% / ${repayPct}% likely`
  },
  loanInsufficientFunds: { ja: "§c資金が足りません。", en: "§cInsufficient funds." },
  // ------------------------------------------
  // 融資管理(繰上返済) — strings.js の loanLentMsg の直後に貼る
  // ------------------------------------------
  // ---- 個人間の送金 ----
  bankSendBtn: { ja: "送金する", en: "Send Money" },
  transferPickTitle: { ja: "送金先を選ぶ", en: "Choose a Recipient" },
  transferPickBody: {
    ja: (bal, feePct, remaining) => `所持: ${bal}E\nいまオンラインのプレイヤーに送れます。手数料 ${feePct}%(送り主が上乗せで払う)\n今日あと送れる額: ${remaining}E`,
    en: (bal, feePct, remaining) => `Balance: ${bal}E\nSend to players who are online now. Fee ${feePct}% (paid by the sender on top)\nLeft to send today: ${remaining}E`
  },
  transferCompanyTag: { ja: (name) => `§l${name}§r(自分の会社)`, en: (name) => `§l${name}§r (your company)` },
  transferCompanyBody: {
    ja: (name, qty, bal, cash) => `自分の会社「${name}」の口座に${qty}Eを入れます。手数料・上限なし。\n所持: ${bal}E → ${bal - qty}E\n会社の資金: ${cash}E → ${cash + qty}E`,
    en: (name, qty, bal, cash) => `Deposit ${qty}E into your company "${name}". No fee, no limit.\nBalance: ${bal}E → ${bal - qty}E\nCompany funds: ${cash}E → ${cash + qty}E`
  },
  transferCompanyDone: { ja: (name, qty) => `§a会社「${name}」に${qty}Eを入れました。`, en: (name, qty) => `§aDeposited ${qty}E into "${name}".` },
  transferNoPlayers: { ja: "§c送れる相手がいません(オンラインのほかのプレイヤーがいません)。", en: "§cNo one to send to (no other players online)." },
  transferModalTitle: { ja: (name) => `${name}へ送金`, en: (name) => `Send to ${name}` },
  transferConfirmBody: {
    ja: (name, qty, fee, bal) => `${name}に${qty}Eを送ります。手数料 ${fee}E\n所持: ${bal}E → ${bal - qty - fee}E`,
    en: (name, qty, fee, bal) => `Send ${qty}E to ${name}. Fee ${fee}E\nBalance: ${bal}E → ${bal - qty - fee}E`
  },
  transferOverCapMsg: { ja: (remaining) => `§c今日の送金上限を超えます(あと${remaining}E)。`, en: (remaining) => `§cThat exceeds today's transfer limit (${remaining}E left).` },
  transferConfirmBtn: { ja: "送金する", en: "Send" },
  transferDoneMsg: { ja: (name, qty) => `§a${name}に${qty}Eを送金しました。`, en: (name, qty) => `§aSent ${qty}E to ${name}.` },
  transferReceivedMsg: { ja: (name, qty) => `§a${name}から${qty}Eが届きました。`, en: (name, qty) => `§aReceived ${qty}E from ${name}.` },
  transferFailMsg: { ja: "§c送金できませんでした(残高不足、または相手がオフラインです)。", en: "§cTransfer failed (insufficient funds or the recipient went offline)." },
  loanBtnManage: { ja: "融資管理", en: "Loan Management" },
  loanManageTitle: { ja: "融資管理", en: "Loan Management" },
  loanManageBorrowLine: {
    ja: (balance, principal, interest, weekly, weeks) => `【借入】残高${balance}E(元本${principal}E + 利息${interest}E)\n週${weekly}E / 残り${weeks}週`,
    en: (balance, principal, interest, weekly, weeks) => `[Borrowing] Balance ${balance}E (principal ${principal}E + interest ${interest}E)\n${weekly}E/week, ${weeks} weeks left`
  },
  loanManageNoBorrow: { ja: "【借入】なし", en: "[Borrowing] None" },
  loanManageLendLine: {
    ja: (name, amount, weeks) => `【貸付】${name}に${amount}E / 満期まで残り${weeks}週`,
    en: (name, amount, weeks) => `[Lending] ${amount}E to ${name} / ${weeks} weeks to maturity`
  },
  loanManageNoLend: { ja: "【貸付】なし", en: "[Lending] None" },
  loanManageOverdue: { ja: (n) => `返済が${n}週遅れています`, en: (n) => `Overdue for ${n} week(s)` },
  loanBtnRepay: { ja: "返済する", en: "Repay" },
  loanRepayTitle: { ja: "繰上返済", en: "Early Repayment" },
  loanRepayToggle: {
    ja: (principal, balance, cash) => `利息もまとめて全額返す\nOFF: 借りた分${principal}Eだけ返す(残りの利息は週次で支払い)\nON: 残高${balance}Eを全額返して完済\n所持: ${cash}E`,
    en: (principal, balance, cash) => `Pay everything including interest\nOFF: repay the principal (${principal}E) only; the rest follows the weekly schedule\nON: pay the full balance (${balance}E) and close the loan\nBalance: ${cash}E`
  },
  loanRepayShort: {
    ja: (need, shortage) => `§c現金が足りません。必要${need}E(あと${shortage}E)`,
    en: (need, shortage) => `§cNot enough funds. Need ${need}E (${shortage}E short)`
  },
  loanRepayClosedMsg: {
    ja: (paid) => `§a${paid}Eを返済して完済しました。`,
    en: (paid) => `§aRepaid ${paid}E and closed the loan.`
  },
  loanRepayPartialMsg: {
    ja: (paid, balance) => `§a借りた分${paid}Eを返済しました。残りの利息は${balance}Eで、週次で支払います。`,
    en: (paid, balance) => `§aRepaid ${paid}E principal. Remaining interest ${balance}E follows the weekly schedule.`
  },
  loanLentMsg: {
    ja: (name, amount, weeks) => `§a${name}に${amount}Eを貸し付けました。${weeks}週後に結果がわかります。`,
    en: (name, amount, weeks) => `§aLent ${amount}E to ${name}. Result in ${weeks} weeks.`
  },
  // ---- 借入依頼の掲示板(借りる→募集 / 貸す→依頼の一覧)----
  loanBorrowTopTitle: { ja: "借りる", en: "Borrow" },
  loanBorrowTopBody: {
    ja: (own) => `銀行から借りる(審査あり・すぐ受け取れる)か、貸し手を募集します(7日ほど掲示。条件は信用スコアで決まり、審査なし)。${own}`,
    en: (own) => `Borrow from the bank (screened, instant), or post a request for a lender (listed about 7 days; terms follow your credit score, no screening).${own}`
  },
  loanBorrowTopOwn: {
    ja: (amount, weeks, ratePct, daysLeft) => `\n\n§e募集中: ${amount}E / ${weeks}週 / 週利${ratePct}%(あと約${daysLeft}日)§r`,
    en: (amount, weeks, ratePct, daysLeft) => `\n\n§ePosted: ${amount}E / ${weeks}w / ${ratePct}%/wk (about ${daysLeft}d left)§r`
  },
  loanBtnBank: { ja: "銀行から借りる", en: "Borrow from the bank" },
  loanBtnPost: { ja: "貸し手を募集する", en: "Post a request for lenders" },
  loanBtnCancelPost: { ja: "募集を取り下げる", en: "Withdraw my request" },
  loanPostTitle: { ja: "貸し手を募集", en: "Request a Lender" },
  loanPostBody: {
    ja: (limit) => `金額を選ぶと依頼が掲示され、貸し手が現れた時点でお金が入ります(借りられるのはあなたがオンラインの間)。\n金利は信用スコアが低いほど高くなります。\n借りられる上限: ${limit}E(純資産の半分まで。純資産 = 口座・外貨・株 − 借入)`,
    en: (limit) => `Pick an amount to post a request. Funds arrive when a lender takes it (while you are online).\nLower credit scores mean higher rates.\nBorrow limit: ${limit}E (up to half your net assets: account, currencies and stocks minus loans)`
  },
  loanPostNoAssets: {
    ja: (limit, min) => `§c資産が少なく、依頼できる最小の金額(${min}E)に届きません。いま借りられる上限は${limit}Eです。`,
    en: (limit, min) => `§cYour assets are too low for the smallest request (${min}E). Current borrow limit: ${limit}E.`
  },
  loanPostOverLimit: { ja: (limit) => `§c資産に対して借りられる額を超えています(上限${limit}E)。`, en: (limit) => `§cThat is above what your assets allow (limit ${limit}E).` },
  loanLendOverLimit: { ja: (limit) => `§c貸せる額を超えています。貸している元本の合計が資産の半分までです(いまあと${limit}E)。`, en: (limit) => `§cThat is above your lending limit: total principal lent may be at most half your assets (${limit}E left now).` },
  loanBorrowCapacity: { ja: (limit, count) => `\n§7いまの借入: ${count}件 / 追加で借りられる額: あと${limit}E(銀行の最初の1件は審査だけ)`, en: (limit, count) => `\n§7Active loans: ${count} / you can borrow ${limit}E more (the first bank loan only needs screening)` },
  loanDeniedOverdue: { ja: "§c返済が遅れている借入があるため、新しく借りられません。先に返済してください。", en: "§cYou have an overdue loan, so you cannot borrow more. Repay it first." },
  loanDeniedOverLimit: { ja: (limit) => `§c資産に対して借りられる額を超えています(あと${limit}E)。`, en: (limit) => `§cThat is above what your assets allow (${limit}E left).` },
  loanLendBorrowerOverdue: { ja: "§c借り手は返済が遅れているため、貸せません。", en: "§cThe borrower has an overdue loan." },
  loanManageNth: { ja: (n, line) => `§l借入${n}§r\n${line}`, en: (n, line) => `§lLoan ${n}§r\n${line}` },
  loanManageNthLend: { ja: (n, line) => `§l貸付${n}§r\n${line}`, en: (n, line) => `§lLending ${n}§r\n${line}` },
  loanManageCapacity: { ja: (b, l) => `§7借りられる余力: あと${b}E / 貸せる余力: あと${l}E`, en: (b, l) => `§7Borrowing room: ${b}E / lending room: ${l}E` },
  loanRepaySelectTitle: { ja: "繰上返済する借入を選ぶ", en: "Choose a loan to repay" },
  loanRepaySelectBody: { ja: (cash) => `どの借入を繰上返済しますか?(所持 ${cash}E)`, en: (cash) => `Which loan do you want to repay early? (balance ${cash}E)` },
  loanRepayPickBtn: { ja: (n, balance, principal, weeks, who) => `借入${n}: 残高${balance}E(元本${principal}E)/ 残り${weeks}週${who ? " / " + who : ""}`, en: (n, balance, principal, weeks, who) => `Loan ${n}: ${balance}E (principal ${principal}E) / ${weeks}w left${who ? " / " + who : ""}` },
  loanPostTierBtn: {
    ja: (amount, weeks, ratePct, weekly) => `${amount}E / ${weeks}週 / 週利${ratePct}% / 週${weekly}E`,
    en: (amount, weeks, ratePct, weekly) => `${amount}E / ${weeks}w / ${ratePct}%/wk / ${weekly}E per week`
  },
  loanPostedMsg: {
    ja: (amount) => `§a${amount}Eの借入依頼を掲示しました。貸し手が現れるのを待ちます(約7日)。`,
    en: (amount) => `§aPosted a ${amount}E loan request. It stays up for about 7 days.`
  },
  loanPostAlready: { ja: "§c既に募集中です。取り下げてからやり直してください。", en: "§cYou already have a request posted. Withdraw it first." },
  loanPostCancelledMsg: { ja: "§a借入依頼を取り下げました。", en: "§aRequest withdrawn." },
  loanKindPlayer: { ja: "個人", en: "Player" },
  loanKindVillage: { ja: "村", en: "Village" },
  loanKindCompany: { ja: "会社", en: "Company" },
  loanKindNpc: { ja: "窓口", en: "Desk" },
  loanRequestLine: {
    ja: (kind, name, amount, weeks, ratePct, repayPct, assets, daysLeft) => `[${kind}] ${name} - ${amount}E / ${weeks}週 / 週利${ratePct}% / 返済見込${repayPct}%${assets === null ? "" : ` / 資産${assets}E`}${daysLeft === null ? "" : ` / あと約${daysLeft}日`}`,
    en: (kind, name, amount, weeks, ratePct, repayPct, assets, daysLeft) => `[${kind}] ${name} - ${amount}E / ${weeks}w / ${ratePct}%/wk / ${repayPct}% likely${assets === null ? "" : ` / assets ${assets}E`}${daysLeft === null ? "" : ` / ~${daysLeft}d left`}`
  },
  loanLendListBody: {
    ja: (bal, n) => `所持: ${bal}E\n掲示中の依頼: ${n}件(個人・村・会社)。下に窓口の融資希望者も並びます。`,
    en: (bal, n) => `Balance: ${bal}E\nOpen requests: ${n} (players, villages, companies). Desk borrowers are listed below.`
  },
  loanLentMarketMsg: {
    ja: (name, amount, weeks, weekly) => `§a${name}に${amount}Eを貸しました。週${weekly}E×${weeks}週で返済が届きます(オフライン中は次のログインで届きます)。`,
    en: (name, amount, weeks, weekly) => `§aLent ${amount}E to ${name}. Expect ${weekly}E/week for ${weeks} weeks (delivered at next login if you are offline).`
  },
  loanLendGone: { ja: "§cその依頼はもうありません。", en: "§cThat request is no longer available." },
  loanLendBorrowerOffline: { ja: "§c借り手が今オンラインではありません。", en: "§cThe borrower is offline right now." },
  loanLendBorrowerBusy: { ja: "§c借り手は既に別のローンを利用中です。", en: "§cThe borrower already has a loan." },
  loanMarketFilledBorrower: {
    ja: (lender, amount, weekly, weeks) => `§a${lender}が${amount}Eを貸してくれました。週${weekly}E×${weeks}週で返済します。`,
    en: (lender, amount, weekly, weeks) => `§a${lender} lent you ${amount}E. Repay ${weekly}E/week for ${weeks} weeks.`
  },
  loanMarketExpired: { ja: (amount) => `§e${amount}Eの借入依頼は、貸し手が現れないまま掲示期間が終わりました。`, en: (amount) => `§eYour ${amount}E loan request expired without a lender.` },
  loanMailPay: { ja: (name, amount) => `§a[融資] ${name}から返済 ${amount}E を受け取りました。`, en: (name, amount) => `§a[Lending] Received ${amount}E repayment from ${name}.` },
  loanMailClosedOk: { ja: (name) => `§a[融資] ${name}への貸付が完済になりました。`, en: (name) => `§a[Lending] The loan to ${name} is fully repaid.` },
  loanMailClosedLost: { ja: (name) => `§c[融資] ${name}への貸付が回収不能で終了しました(受け取れた分のみ)。`, en: (name) => `§c[Lending] The loan to ${name} ended unpaid (only what was already received).` },
  loanManageOwnRequest: {
    ja: (amount, weeks, daysLeft) => `【募集中】${amount}E / ${weeks}週(あと約${daysLeft}日)`,
    en: (amount, weeks, daysLeft) => `[Request posted] ${amount}E / ${weeks}w (about ${daysLeft}d left)`
  },
  loanManageLender: { ja: (name) => `貸し手: ${name}`, en: (name) => `Lender: ${name}` },

  // ------------------------------------------
  // 保険窓口
  // ------------------------------------------
  insuranceTitle: { ja: "保険窓口", en: "Insurance Desk" },
  insuranceFlavor: { ja: "§oワンタッチで即お見積もり。ケルプライフ§r", en: "§oOne-touch instant quotes. KelpLife.§r" },
  insuranceStatusActive: {
    ja: (name, paymentOk) => `契約中: ${name}\n保険料支払: ${paymentOk ? "正常" : "未払いあり"}`,
    en: (name, paymentOk) => `Active: ${name}\nPremium: ${paymentOk ? "OK" : "Overdue"}`
  },
  insuranceStatusNone: { ja: "現在、加入中の保険はありません。", en: "No active insurance." },
  insuranceBalanceLabel: { ja: "所持", en: "Balance" },
  insurancePremiumLabel: { ja: "保険料", en: "Premium" },
  insurancePremiumPerWeek: { ja: (premium) => `保険料 ${premium}E/週`, en: (premium) => `Premium ${premium}E/week` },
  insuranceBtnCancel: { ja: "解約する", en: "Cancel Insurance" },
  insuranceCanceledMsg: { ja: "保険を解約しました。", en: "Insurance cancelled." },
  insuranceDetailBody: {
    ja: (desc, premium, payoutName, payoutAmount) => `${desc}\n保険料: ${premium}E/週\n死亡時の支給: ${payoutName} ×${payoutAmount}`,
    en: (desc, premium, payoutName, payoutAmount) => `${desc}\nPremium: ${premium}E/week\nPayout: ${payoutName} x${payoutAmount}`
  },
  insuranceBtnSubscribe: { ja: "加入する", en: "Subscribe" },
  insuranceSubscribedMsg: {
    ja: (name) => `§a${name}に加入しました。`,
    en: (name) => `§aSubscribed to ${name}.`
  },

  // ------------------------------------------
  // 労働市場 (HRMHRM Partners HLD)
  // ------------------------------------------
  laborTitle: { ja: "HRMHRM Partners HLD", en: "HRMHRM Partners HLD" },
  laborBody: {
    ja: "村人が労働者として働くグローバルコンサルタントサービス。ご用件をお選びください。",
    en: "A global consultancy where villagers work as laborers. How can we help you today?"
  },
  laborBtnStaff: { ja: "スタッフサービス", en: "Staff Service" },
  laborBtnConsultant: { ja: "コンサルタントサービス", en: "Consultant Service" },
  laborBtnOwnersClub: { ja: "オーナーズクラブ", en: "Owner's Club" },

  laborStaffTitle: { ja: "スタッフサービス", en: "Staff Service" },
  laborStaffBody: { ja: "求人カテゴリを選んでください。", en: "Choose a job category." },
  laborCatUnqualified: { ja: "資格なし（オーバーワールド全般）", en: "No Qualification (Overworld)" },
  laborCatQualifiedLabel: {
    ja: (jobName) => `資格あり: ${jobName}`,
    en: (jobName) => `Qualified: ${jobName}`
  },

  laborLicenseTitle: { ja: (jobName) => `${jobName} 取得状況`, en: (jobName) => `${jobName} Progress` },
  laborLicenseActionPlace: { ja: "設置", en: "place" },
  laborLicenseActionBreak: { ja: "破壊", en: "break" },
  laborLicenseBiomeNote: {
    ja: (biomeName) => `(「${biomeName}」バイオーム内で行う必要があります)`,
    en: (biomeName) => `(must be done in the "${biomeName}" biome)`
  },
  laborLicenseBody: {
    ja: (blockName, actionLabel, biomeNote, progress, quota, stageLabel) =>
      `このカテゴリの求人にはライセンスが必要です。\n\n${blockName} を1つのチャンク内で ${actionLabel} し続けると進捗します${biomeNote}。\n現在の進捗: ${progress} / ${quota}\n(${stageLabel}に必要な数)`,
    en: (blockName, actionLabel, biomeNote, progress, quota, stageLabel) =>
      `This category requires a license.\n\n${actionLabel} ${blockName} within a single chunk to make progress ${biomeNote}.\nCurrent progress: ${progress} / ${quota}\n(needed for ${stageLabel})`
  },

  // ------------------------------------------
  // 求人掲示板(受注・納品・放棄) / 派遣(施設・産出) — dev/quest-template-spec.md, dev/dispatch-spec.md
  // ------------------------------------------
  laborFirstJobButton: {
    ja: (title) => `[初回] ${title}\n報告するだけ / シュルカーボックス1個`,
    en: (title) => `[First time] ${title}\nJust report in / 1 shulker box`
  },
  laborFirstJobBody: {
    ja: (max) =>
      `スタッフサービスへようこそ。\n\n・求人は毎日4件、掲示されます。資格が必要な求人はロックされていて、ライセンスを取ると受けられます。\n・求人を選んで「受注する」を押し、書見台の近くのチェスト・樽・シェルカーボックスに必要な数を入れて「納品する」を押すと、報酬が口座に入ります。\n・同時に受けられるのは${max}件までです。\n\nまずは、この説明を読んだことを報告してください。報酬はシュルカーボックス1個です。`,
    en: (max) =>
      `Welcome to Staff Services.\n\n- Four jobs are posted every day. Jobs that need a license are locked until you get it.\n- Pick a job, press Claim, put the required items in a chest, barrel or shulker box near the lectern, then press Deliver to get paid.\n- You can hold up to ${max} jobs at once.\n\nFirst, report that you have read this. Your reward is one shulker box.`
  },
  laborBtnReport: { ja: "報告する", en: "Report" },
  laborFirstJobDoneMsg: {
    ja: "§aシュルカーボックスを1個受け取りました。求人の掲示から、仕事を選んでみましょう。",
    en: "§aYou received a shulker box. Pick a job from the board."
  },
  laborFirstJobFailedMsg: { ja: "§cシュルカーボックスを渡せませんでした。もう一度お試しください。", en: "§cCould not give the shulker box. Please try again." },
  laborBoardBody: {
    ja: (max, active) => `今日の掲示と、受注中のクエストです。\n同時に受けられるのは${max}件まで(いま${active}件)。受注は受けた週の終わりまで有効です。`,
    en: (max, active) => `Today's board and your active quests.\nYou can hold up to ${max} at once (now ${active}). A claim lasts until the end of the week.`
  },
  laborBoardTagClaimed: { ja: "[受注中] ", en: "[Active] " },
  laborBoardTagDone: { ja: "[完了] ", en: "[Done] " },
  laborBoardTagLocked: { ja: "[資格が必要] ", en: "[License needed] " },
  laborBoardButton: {
    ja: (tag, title, itemName, count, reward) => `${tag}${title}\n${itemName} x${count} / ${reward}E`,
    en: (tag, title, itemName, count, reward) => `${tag}${title}\n${itemName} x${count} / ${reward}E`
  },
  laborQuestDetailBody: {
    ja: (title, itemName, count, reward, grade, claimedBy, hint) =>
      `${title}\n${itemName} を ${count} 個納品\n報酬目安: ${reward} E(${grade}級ボーナス適用後に確定)\n受注中の人: ${claimedBy}\n\n${hint}`,
    en: (title, itemName, count, reward, grade, claimedBy, hint) =>
      `${title}\nDeliver ${count} x ${itemName}\nReward estimate: ${reward} E (final after the ${grade}-rank bonus)\nClaimed by: ${claimedBy}\n\n${hint}`
  },
  laborQuestNobody: { ja: "まだいません", en: "nobody yet" },
  laborQuestHintClaim: { ja: "受注すると、今週の終わりまで納品できます。", en: "Claim it to deliver until the end of this week." },
  laborQuestHintDeliver: {
    ja: "書見台の近くのチェスト・樽・シェルカーボックスに必要な数を入れてから「納品する」を押してください。",
    en: "Put the required items in a chest, barrel or shulker box near the lectern, then press Deliver."
  },
  laborQuestHintDone: { ja: "このクエストは完了済みです。", en: "This quest is already complete." },
  laborBtnClaim: { ja: "受注する", en: "Claim" },
  laborBtnAbandon: { ja: "放棄する", en: "Abandon" },
  laborClaimedMsg: { ja: (title) => `§a「${title}」を受注しました。`, en: (title) => `§aClaimed "${title}".` },
  laborClaimLimitMsg: {
    ja: (max) => `§c同時に受けられるクエストは${max}件までです。`,
    en: (max) => `§cYou can hold at most ${max} quests at once.`
  },
  laborClaimNoLicenseMsg: { ja: "§cこのクエストにはライセンスが必要です。", en: "§cThis quest needs a license." },
  laborClaimFailedMsg: { ja: "§c受注できませんでした。", en: "§cCould not claim the quest." },
  laborAbandonedMsg: { ja: (title) => `「${title}」を放棄しました。`, en: (title) => `Abandoned "${title}".` },

  laborBtnDispatch: { ja: "派遣する", en: "Dispatch" },
  laborDispatchGenreBody: {
    ja: "派遣先のジャンルを選んでください。\n・HRMHRM の施設: 報酬はお金だけ(物は出ません)\n・自分の会社の施設: 建てて派遣すると、ラインの品が会社の在庫に出ます\n・雑用・清掃: 建物のない会社へ(物は出ません)",
    en: "Choose a facility type.\n- HRMHRM facilities: pay only (no goods)\n- Your own company's facility: build it, dispatch, and the line's goods go to company stock\n- Chores & Cleaning: for companies with no building yet (no goods)"
  },
  laborDispatchedPayOnlyMsg: {
    ja: (name, facilityName, days) => `§a${name}を${facilityName}へ${days}日間派遣しました。(戻ってくるのはお金だけです)`,
    en: (name, facilityName, days) => `§aDispatched ${name} to ${facilityName} for ${days} days. (Pay only; no goods come back.)`
  },
  laborProjectDonePayOnly: {
    ja: (facility, n, days) => `§a${facility}へ ${n}人を${days}日間派遣しました。(戻ってくるのはお金だけです)`,
    en: (facility, n, days) => `§aDispatched ${n} to ${facility} for ${days} days. (Pay only; no goods come back.)`
  },
  coreChoresMark: { ja: "雑用(物なし)", en: "chores (no goods)" },
  laborDispatchOperatorBody: { ja: "運営主体(施設)を選んでください。", en: "Choose the operator (facility)." },
  laborDispatchDaysBody: {
    ja: "派遣する日数を選んでください。\n日数と賃金に応じた現物が、完了して回収した時に施設へ届きます。",
    en: "Choose the number of days.\nGoods worth the wage x days are delivered to the facility when you collect."
  },
  laborDispatchedToMsg: {
    ja: (name, facilityName, days, itemName, count) => `§a${name}を${facilityName}へ${days}日間派遣しました。産出予定: ${itemName} x${count}`,
    en: (name, facilityName, days, itemName, count) => `§aDispatched ${name} to ${facilityName} for ${days} days. Expected output: ${itemName} x${count}`
  },
  laborFactoryNoInputMsg: {
    ja: (name) => `§e${name} には加工できる原料の在庫がありません。農場・鉱山からの産出や、納品された原料が入ると動きます。`,
    en: (name) => `§e${name} has no raw materials to process. It runs once farms, mines or deliveries stock it.`
  },
  laborDispatchDeliveredMsg: {
    ja: (facilityName, itemName, count) => `${facilityName}に ${itemName} x${count} が届きました。`,
    en: (facilityName, itemName, count) => `${itemName} x${count} was delivered to ${facilityName}.`
  },
  laborRetiredMsg: {
    ja: (name, days) => `§e${name}は通算${days}日の派遣に達したため、任期満了で除名になりました。`,
    en: (name, days) => `§e${name} has reached ${days} total dispatched days and has been retired.`
  },
  laborEmployeeTenureLine: {
    ja: (total, limit) => `通算派遣日数: ${total}/${limit}日`,
    en: (total, limit) => `Total dispatched days: ${total}/${limit}`
  },
  laborQuestTitle: { ja: "求人掲示板", en: "Quest Board" },
  laborQuestCompletedBody: {
    ja: "本日の依頼は完了済みです。また明日お越しください。",
    en: "Today's task is already complete. Please come back tomorrow."
  },
  laborQuestBody: {
    ja: (itemName, count, reward, grade) =>
      `本日の依頼:\n${itemName} を ${count} 個納品\n報酬目安: ${reward} E（${grade}級ボーナス適用後に確定）\n\n書見台の近くのチェスト・樽・シェルカーボックスに必要な数を入れてから「納品する」を押してください。`,
    en: (itemName, count, reward, grade) =>
      `Today's task:\nDeliver ${count}x ${itemName}\nBase reward: ${reward} E (Grade ${grade} bonus applied on delivery)\n\nPlace the required items in a chest, barrel, or shulker box near the lectern, then press Deliver.`
  },
  laborBtnDeliver: { ja: "納品する", en: "Deliver" },
  laborBtnEditSkills: { ja: "履歴書(スキルセット)を編集する", en: "Edit Resume (Skills)" },
  laborDeliverInsufficientItem: {
    ja: (itemName) => `§c${itemName}が足りません。`,
    en: (itemName) => `§cNot enough ${itemName}.`
  },
  laborDeliverNoContainer: {
    ja: "§c書見台の近くにチェスト・樽・シェルカーボックスが見つかりません。",
    en: "§cNo chest, barrel, or shulker box found near the lectern."
  },
  laborDeliverFailed: { ja: "§c納品できませんでした。", en: "§cCould not deliver." },
  laborDeliverSuccess: {
    ja: (wage, grossWage, laborCost, stockSuffix) => `§a納品完了！ +${wage} E（基本報酬${grossWage} E − 人件費${laborCost} E）${stockSuffix}`,
    en: (wage, grossWage, laborCost, stockSuffix) => `§aDelivered! +${wage} E (base ${grossWage} E − labor cost ${laborCost} E)${stockSuffix}`
  },

  laborSkillEditTitle: { ja: "自己申告スキルセット", en: "Self-declared Skills" },
  laborSkillEditField: {
    ja: "カンマ区切りで入力（例: 力持ち,夜目が利く）",
    en: "Comma-separated (e.g. Strong, Night Vision)"
  },
  laborSkillUpdated: { ja: "§aスキルセットを更新しました。", en: "§aSkills updated." },

  laborConsultantTitle: { ja: "コンサルタントサービス", en: "Consultant Service" },
  laborConsultantActiveBody: {
    ja: (days, daysLeft, margin) =>
      `現在契約中: ${days}日契約\n残り日数: ${daysLeft}日\n満期時マージン目安: ${margin} E(人件費差引前)\n\n満了するには、借りた村人を書見台の近く(半径6ブロック)まで連れて戻ってきてください。`,
    en: (days, daysLeft, margin) =>
      `Active contract: ${days}-day\nDays left: ${daysLeft}\nMargin at maturity (before labor cost): ${margin} E\n\nTo complete, bring the villager back within 6 blocks of the lectern.`
  },
  laborBtnCompleteContract: { ja: "契約満了を確定する", en: "Complete Contract" },
  laborBtnReportLoss: { ja: "村人を紛失した（違約金を払う）", en: "Report Loss (pay penalty)" },
  laborContractCompleteMsg: {
    ja: (margin, laborCost, stockSuffix) =>
      `§a契約満了。村人をHRMHRMに返却しました。マージン +${margin} E(人件費 -${laborCost} E差引済み)${stockSuffix}`,
    en: (margin, laborCost, stockSuffix) =>
      `§aContract complete. Villager returned to HRMHRM. Margin +${margin} E (labor cost -${laborCost} E already deducted)${stockSuffix}`
  },
  laborNoVillagerNearby: {
    ja: "§c書見台の近くに村人が見つかりません。借りた村人を連れて戻ってきてください。",
    en: "§cNo villager found near the lectern. Please bring the rented villager back here."
  },
  laborContractStillActive: { ja: "§cまだ契約期間中です。", en: "§cContract period is not over yet." },
  laborLossPenaltyMsg: {
    ja: (penalty) => `§c違約金を支払いました: -${penalty} E`,
    en: (penalty) => `§cPaid penalty: -${penalty} E`
  },
  laborConsultantChooseBody: {
    ja: "村人を借り受ける契約を選んでください。",
    en: "Choose a villager rental contract."
  },
  laborContractOptionBtn: {
    ja: (name, marginMin, marginMax) => `${name}\nマージン目安: ${marginMin}〜${marginMax} E`,
    en: (name, marginMin, marginMax) => `${name}\nMargin: ${marginMin}-${marginMax} E`
  },
  laborContractSignedMsg: {
    ja: "§a契約成立！村人スポーンエッグとベッドを受け取りました。",
    en: "§aContract signed! Received a villager spawn egg and bed."
  },

  laborOwnersClubTitle: { ja: "オーナーズクラブ", en: "Owner's Club" },
  laborOwnersClubBody: {
    ja: (count, max, accidentPercent, overNote) => `雇用者数: ${count} / ${max}\n現在の事故率: ${accidentPercent}%${overNote}`,
    en: (count, max, accidentPercent, overNote) => `Employees: ${count} / ${max}\nCurrent accident rate: ${accidentPercent}%${overNote}`
  },
  laborOverCapNote: {
    ja: (over) => (over ? "（100人超過中）" : ""),
    en: (over) => (over ? " (over 100)" : "")
  },
  laborBtnProject: { ja: "プロジェクトを立案する", en: "Plan a Project" },
  laborBtnCollectAll: { ja: (n) => `まとめて完了する(${n}人)`, en: (n) => `Complete All (${n})` },
  laborProjectOperatorBody: { ja: "派遣先(施設)を選んでください。", en: "Choose the destination facility." },
  laborProjectTitle: { ja: (name) => `プロジェクト: ${name}`, en: (name) => `Project: ${name}` },
  laborProjectBody: {
    ja: (idle) => `待機中の村人: ${idle}人。人数を決めると、上の人から自動で派遣します。派遣が終わった人は、あとで「まとめて完了」で回収できます。`,
    en: (idle) => `Idle villagers: ${idle}. Pick a headcount and they are dispatched from the top of the list. Collect everyone later with "Complete All".`
  },
  laborProjectHeadcount: { ja: "人数", en: "Headcount" },
  laborProjectDays: { ja: "派遣日数", en: "Days" },
  laborProjectDays3: { ja: "3日間", en: "3 days" },
  laborProjectDays7: { ja: "7日間", en: "7 days" },
  laborProjectNoIdle: { ja: "§c待機中の村人がいません。", en: "§cNo idle villagers." },
  laborProjectDone: {
    ja: (facility, n, days, outputs) => `§a${facility}へ ${n}人を${days}日間派遣しました。産出予定: ${outputs}`,
    en: (facility, n, days, outputs) => `§aDispatched ${n} to ${facility} for ${days} days. Expected output: ${outputs}`
  },
  laborProjectPartial: { ja: (want, got) => `§e待機中の村人が足りず、${want}人のうち${got}人を派遣しました。`, en: (want, got) => `§eNot enough idle villagers: dispatched ${got} of ${want}.` },
  laborProjectFail: { ja: "§c派遣できませんでした。", en: "§cCould not dispatch." },
  laborCollectNone: { ja: "§e完了している派遣はありません。", en: "§eNo completed dispatches." },
  laborCollectSummary: {
    ja: (n, margin, accidents, compensation, delivered) => `§a${n}人の派遣を完了しました。手間賃の収入 ${margin}E` + (accidents > 0 ? ` / 事故 ${accidents}件(補填 ${compensation}E)` : "") + (delivered ? `\n納品: ${delivered}` : ""),
    en: (n, margin, accidents, compensation, delivered) => `§aCompleted ${n} dispatches. Margin earned ${margin}E` + (accidents > 0 ? ` / ${accidents} accident(s) (compensation ${compensation}E)` : "") + (delivered ? `\nDelivered: ${delivered}` : "")
  },
  laborBtnRegisterVillager: { ja: "近くの村人を登録する", en: "Register Nearby Villager" },
  laborBtnViewEmployees: { ja: "雇用者一覧を見る", en: "View Employees" },
  laborCapReached: { ja: "§cこれ以上登録できません（上限128人）。", en: "§cCannot register any more (128 max)." },
  laborNoVillagerFound: { ja: "§c近くに村人が見つかりません。", en: "§cNo villager found nearby." },
  laborRegisterSuccessMsg: {
    ja: (name, grade, level, skills, grant) =>
      `§a${name}（${grade}級 Lv${level}）を登録しました。自己申告スキル: ${skills}\nOW協会補助金 +${grant} E`,
    en: (name, grade, level, skills, grant) =>
      `§aRegistered ${name} (Grade ${grade}, Lv${level}). Self-declared skills: ${skills}\nOW Association grant +${grant} E`
  },

  laborEmployeeListTitle: { ja: "雇用者一覧", en: "Employee List" },
  laborNoEmployeesMsg: { ja: "§7雇用者がいません。", en: "§7No employees yet." },
  laborDispatchedLabel: {
    ja: (daysLeft) => `派遣中（残${daysLeft}日）`,
    en: (daysLeft) => `Dispatched (${daysLeft}d left)`
  },
  laborIdleLabel: { ja: "待機中", en: "Idle" },
  laborEmployeeButtonLabel: {
    ja: (name, grade, level, statusLabel, wage) => `${name} ${grade}級 Lv${level}\n${statusLabel} / ${wage}E/日`,
    en: (name, grade, level, statusLabel, wage) => `${name} Grade ${grade} Lv${level}\n${statusLabel} / ${wage}E/day`
  },
  laborGateKnown: {
    ja: (x, y, z) => `最寄りゲート: (${x}, ${y}, ${z})`,
    en: (x, y, z) => `Nearest gate: (${x}, ${y}, ${z})`
  },
  laborGateUnknown: { ja: "最寄りゲート: 不明", en: "Nearest gate: unknown" },
  laborEmployeeDetailBody: {
    ja: (grade, level, wage, skills, gateText, recordCount) =>
      `${grade}級 Lv${level}\n賃金: ${wage} E/日\n自己申告スキル: ${skills}\n${gateText}\n完了実績: ${recordCount}件`,
    en: (grade, level, wage, skills, gateText, recordCount) =>
      `Grade ${grade}, Lv${level}\nWage: ${wage} E/day\nSelf-declared skills: ${skills}\n${gateText}\nCompleted records: ${recordCount}`
  },
  laborBtnDispatch3: { ja: "3日間 派遣する", en: "Dispatch (3 days)" },
  laborBtnDispatch7: { ja: "7日間 派遣する", en: "Dispatch (7 days)" },
  laborDispatchedMsg: {
    ja: (name, days) => `§a${name}を${days}日間派遣しました。`,
    en: (name, days) => `§aDispatched ${name} for ${days} days.`
  },
  laborStillDispatched: { ja: "§7まだ派遣期間中です。", en: "§7Still on dispatch." },
  laborAccidentMsg: {
    ja: (name, compensation, stockSuffix) => `§c${name}の派遣先で事故がありました。補填金として -${compensation} E を支払いました。${stockSuffix}`,
    en: (name, compensation, stockSuffix) => `§cAn accident occurred while ${name} was dispatched. Paid -${compensation} E in compensation.${stockSuffix}`
  },
  laborDispatchCompleteMsg: {
    ja: (name, margin, laborCost, stockSuffix) =>
      `§a${name}の派遣が完了。マージン +${margin} E（人件費 -${laborCost} E差引済み）${stockSuffix}`,
    en: (name, margin, laborCost, stockSuffix) =>
      `§a${name}'s dispatch complete. Margin +${margin} E (labor cost -${laborCost} E already deducted)${stockSuffix}`
  },
  laborStockOptionSuffix: {
    ja: (granted) => `\n§6+${granted}株 HRMHRM ストックオプション付与！`,
    en: (granted) => `\n§6+${granted} HRMHRM stock option(s) granted!`
  },
  listSeparator: { ja: "、", en: ", " },
  laborNoSkills: { ja: "なし", en: "none" },

  // ------------------------------------------
  // 株式市場: ストックオプション型配当の説明
  // ------------------------------------------
  stockOptionDivLabel: { ja: "配当: 労働のたびに自動付与", en: "Dividend: auto-granted per job" },
  stockOptionDivInfo: {
    ja: (threshold) =>
      `§7HRMHRM株を${threshold}E分以上保有していると、クエストの納品・コンサル契約満了・村人派遣の回収のたびに自動でストックオプション(自社株)が付与されます。`,
    en: (threshold) =>
      `§7Hold at least ${threshold}E worth of HRMHRM stock, and you'll automatically receive stock options (company shares) every time you deliver a quest, complete a consultant contract, or collect a villager dispatch.`
  },

  // ------------------------------------------
  // 法人テンプレート(鐘=村 / ロードストーン=会社)。ロジックは economy/core-registry.js
  // ------------------------------------------
  coreBtnClose: { ja: "閉じる", en: "Close" },
  coreBtnBack: { ja: "戻る", en: "Back" },
  coreBtnCancel: { ja: "やめる", en: "Cancel" },
  coreRegVillageTitle: { ja: "村の登記", en: "Register a Village" },
  coreRegVillageBody: {
    ja: "この鐘を村として登記します。\n村名と村長の名前はランダムに決まります。登録料は無料です。\n(輝くイカスミを1個消費)",
    en: "Register this bell as a village.\nThe village name and head are chosen at random. Registration is free.\n(Consumes 1 Glow Ink Sac)"
  },
  coreRegBtn: { ja: "登記する", en: "Register" },
  coreRegCompanyTitle: { ja: "会社の登記", en: "Register a Company" },
  coreRegCompanyField: {
    ja: (fee, max) => `登録料: ${fee} E(HRMHRMへ払います。返金なし)\n会社名(${max}文字まで)`,
    en: (fee, max) => `Fee: ${fee} E (paid to HRMHRM, non-refundable)\nCompany name (up to ${max} characters)`
  },
  coreRegCompanyPlaceholder: { ja: "例: メナス採掘工業", en: "e.g. Menace Mining Co." },
  coreRegCompanyFieldEn: {
    ja: (max) => `英語名(任意。${max}文字まで)\n§7あなたの言語と違う言語で遊ぶ人には、こちらの名前が表示されます。空欄なら、同じ名前がそのまま表示されます。`,
    en: (max) => `Japanese name (optional, up to ${max} characters)\n§7Players using another language will see this name. If left empty, the same name is shown to everyone.`
  },
  coreRegCompanyPlaceholderEn: { ja: "例: Menace Mining Co.", en: "e.g. メナス採掘工業" },
  coreErrBlockChanged: { ja: "§cブロックが変わっています。もう一度やり直してください。", en: "§cThe block has changed. Please try again." },
  coreErrAlready: { ja: "§cすでに登記済みです。", en: "§cThis block is already registered." },
  coreErrVillageOverlap: {
    ja: (name) => `§cこの範囲にはすでに村「${name}」が登記されています。`,
    en: (name) => `§cA village "${name}" is already registered in this area.`
  },
  coreErrOneCompany: {
    ja: (name) => `§c会社は1人1社までです(登記済み: 「${name}」)。`,
    en: (name) => `§cOne company per person (already registered: "${name}").`
  },
  coreErrCooldown: {
    ja: (days) => `§c前の会社を解散したばかりのため、あと ${days} 日は新しい会社を登記できません。`,
    en: (days) => `§cYou recently dissolved a company. You can register a new one in ${days} day(s).`
  },
  coreErrNameEmpty: { ja: "§c会社名を入力してください。", en: "§cPlease enter a company name." },
  coreErrNameTooLong: { ja: (max) => `§c会社名は${max}文字までです。`, en: (max) => `§cCompany names are limited to ${max} characters.` },
  coreErrNameReserved: { ja: "§cその名前は使えません。", en: "§cThat name cannot be used." },
  coreErrNameDuplicate: { ja: "§cその会社名はすでに使われています。", en: "§cThat company name is already taken." },
  coreErrFunds: {
    ja: (fee, bal) => `§c登録料が足りません(登録料 ${fee} E / 口座残高 ${bal} E)。口座管理から預け入れてください。`,
    en: (fee, bal) => `§cNot enough funds (fee ${fee} E / balance ${bal} E). Deposit emeralds at the bank first.`
  },
  coreErrNoCatalyst: { ja: "§c輝くイカスミを手に持ってください。", en: "§cHold a Glow Ink Sac in your hand." },
  coreErrAccount: { ja: "§c口座を作れませんでした。登録料は戻しました。", en: "§cCould not open the account. The fee was refunded." },
  coreBroadcastRegistered: {
    ja: (kind, name, id) => `§a[登記] ${kind === "village" ? "村" : "会社"}「${name}」(ID: ${id}) が誕生しました。`,
    en: (kind, name, id) => `§a[Registry] ${kind === "village" ? "Village" : "Company"} "${name}" (ID: ${id}) was founded.`
  },
  coreBroadcastDissolved: {
    ja: (name, id) => `§e[登記] 「${name}」(ID: ${id}) は解散しました。`,
    en: (name, id) => `§e[Registry] "${name}" (ID: ${id}) was dissolved.`
  },
  coreBroadcastForced: {
    ja: (name, reason) => `§e[登記] 「${name}」は${reason === "abandoned" ? "社長の不在が続いたため" : reason === "empty" ? "人口0が続いたため" : reason === "deregistered" ? "口座が閉じられたため" : "債務超過が続いたため"}強制的に解散しました。`,
    en: (name, reason) => `§e[Registry] "${name}" was dissolved ${reason === "abandoned" ? "because its president stayed away" : reason === "empty" ? "because it had no population" : reason === "deregistered" ? "because its account was closed" : "because it stayed insolvent"}.`
  },
  coreBreakBlocked: {
    ja: "§c登記済みのブロックは壊せません。触って「経営管理」から解散してください。",
    en: "§cA registered block cannot be broken. Interact with it and dissolve it from Management."
  },
  // ---- 専用シュルカー(economy/private-shulker.js) ----
  pshTitle: { ja: "専用シュルカー", en: "Private Shulker" },
  pshBodyFree: {
    ja: "このシュルカーボックスは、まだだれにも紐付いていません。\n登録すると、あなた専用になります(1人1つ)。登録したシュルカーは、壊す・爆発から守られ、あなただけが開けます。",
    en: "This shulker box is not linked to anyone yet.\nRegister it to make it yours (one per player). A registered shulker is protected from breaking and explosions, and only you can open it."
  },
  pshBodyFreeHasOther: {
    ja: (x, y, z) => `このシュルカーボックスは、まだだれにも紐付いていません。\nあなたはすでに別の専用シュルカー(${x}, ${y}, ${z})を持っています。ここへ移すと、そちらの登録は解除されます。`,
    en: (x, y, z) => `This shulker box is not linked to anyone yet.\nYou already have a private shulker at (${x}, ${y}, ${z}). Moving the registration here releases that one.`
  },
  pshBodyMine: {
    ja: (free, size) => `これはあなたの専用シュルカーです。\n空きスロット: ${free} / ${size}\n登録を解除すると、保護がなくなり、だれでも開けて壊せます。`,
    en: (free, size) => `This is your private shulker.\nFree slots: ${free} / ${size}\nReleasing it removes the protection; anyone can open and break it.`
  },
  pshBtnRegister: { ja: "このシュルカーを登録する", en: "Register this shulker" },
  pshBtnMove: { ja: "登録をここへ移す", en: "Move my registration here" },
  pshBtnRelease: { ja: "登録を解除する", en: "Release registration" },
  pshBtnClose: { ja: "閉じる", en: "Close" },
  pshRegistered: { ja: "§a専用シュルカーに登録しました。", en: "§aRegistered as your private shulker." },
  pshMoved: { ja: "§a専用シュルカーの登録を、ここへ移しました。", en: "§aMoved your private shulker registration here." },
  pshReleased: { ja: "§e専用シュルカーの登録を解除しました。", en: "§eYour private shulker registration was released." },
  pshTaken: { ja: "§cこのシュルカーは、別のプレイヤーの専用です。", en: "§cThis shulker is another player's private shulker." },
  pshOthers: {
    ja: (name) => `§c${name} さんの専用シュルカーです。開けません。`,
    en: (name) => `§cThis is ${name}'s private shulker. You cannot open it.`
  },
  pshBreakBlocked: {
    ja: "§c専用シュルカーは壊せません。本で触って、登録を解除してから壊してください。",
    en: "§cA private shulker cannot be broken. Tap it with a book and release the registration first."
  },
  pshDanger: {
    ja: (id, x, y, z) => `§c近くに ${id.replace("minecraft:", "")} (${x}, ${y}, ${z}) があるため、登録できません。`,
    en: (id, x, y, z) => `§cCannot register: ${id.replace("minecraft:", "")} is nearby at (${x}, ${y}, ${z}).`
  },
  pshDangerPlace: {
    ja: (r) => `§c専用シュルカーの近く(${r}マス以内)には、これを置けません。`,
    en: (r) => `§cYou cannot place this within ${r} blocks of a private shulker.`
  },
  pshSwept: {
    ja: (b, e) => `§e専用シュルカーの近くの禁止物を撤去しました(ブロック ${b} 個、エンティティ ${e} 個)。`,
    en: (b, e) => `§eRemoved forbidden items near your private shulker (${b} blocks, ${e} entities).`
  },
  pshLost: {
    ja: (reason) => reason === "absent" ? "§e長く不在だったため、専用シュルカーの登録が解除されました。" : "§e専用シュルカーが元の場所から無くなっていたため、登録が解除されました。",
    en: (reason) => reason === "absent" ? "§eYour private shulker registration was released because you were away for a long time." : "§eYour private shulker registration was released because the shulker is no longer at its place."
  },
  coreRestored: {
    ja: (name) => `§e[登記] 「${name}」のコアブロックが消えていたため復元しました。`,
    en: (name) => `§e[Registry] The core block of "${name}" was missing and has been restored.`
  },
  coreLostAccident: {
    ja: (ids) => `§c[登記] 解散の記録がないのにデータが見つからない登記があります(事故): ${ids}`,
    en: (ids) => `§c[Registry] Registrations with no data and no dissolution record (accident): ${ids}`
  },
  corePendingPaid: {
    ja: (amount, from) => `§a[清算] 「${from}」の清算金 ${amount} E が口座に振り込まれました。`,
    en: (amount, from) => `§a[Liquidation] ${amount} E from the liquidation of "${from}" was deposited into your account.`
  },
  corePendingPenalty: {
    ja: (delta) => `§c[清算] 解散のペナルティで、信用スコアが ${delta} 下がりました。`,
    en: (delta) => `§c[Liquidation] Your credit score dropped by ${delta} because of the dissolution penalty.`
  },
  coreMenuTitleVillage: { ja: "村の管理", en: "Village Management" },
  coreMenuTitleCompany: { ja: "会社の管理", en: "Company Management" },
  // ---- 村専用の画面(チケットB) / Village-specific menu ----
  vmBtnMeeting: { ja: "寄り合い所に行く", en: "Go to the Meeting Hall" },
  vmBtnGate: { ja: "蔵の門番に尋ねる", en: "Ask the Storehouse Keeper" },
  vmBtnHead: { ja: "村長の部屋に行く", en: "Go to the Head's Room" },
  vmMeetingTitle: { ja: "寄り合い所", en: "Meeting Hall" },
  vmMeetingBody: { ja: "村人たちが集まって、あれこれ話している。", en: "Villagers are gathered, chatting." },
  vmBtnJobs: { ja: "仕事を聞いてみる", en: "Ask about the work" },
  vmBtnWants: { ja: "欲しいものはないか聞く", en: "Ask what they need" },
  villageSignNone: { ja: "§7この村に、いま出ている依頼はありません", en: "§7This village has no open requests right now" },
  vmBtnDonors: { ja: "寄贈してくれた人たち", en: "Our donors" },
  vmDonorsTitle: { ja: "寄贈者", en: "Donors" },
  vmDonorsNone: { ja: "まだ誰も寄贈していない。", en: "Nobody has donated yet." },
  vmDonorLine: { ja: (n, d) => `${n} … ${d}`, en: (n, d) => `${n} - ${d}` },
  vmBtnBoard: { ja: "掲示板のことを聞く", en: "Ask about the board" },
  vmJobsTitle: { ja: "村の仕事", en: "Village Work" },
  vmJobsNone: { ja: "この村には、職業ブロックがまだ見つかっていない(検知は1日1回、人が近くにいるときに行う)。村の範囲に、堆肥箱・燻製器・溶鉱炉などの職業ブロックを置くと、村人が仕事を始める。", en: "No job blocks detected in this village yet (checked once a day while someone is nearby). Place job blocks such as composters, smokers or blast furnaces in the village range and the villagers will start working." },
  vmJobsRvb: {
    ja: (lines) => `村にある職業ブロック。\n\n${lines}\n\nこの村では、村人が仕事をして、作った品を村の倉庫(と近くのチェスト)に納める。倉庫に残っていた品は、週の締めに村の蔵へ取り込まれて、取引所に出る。`,
    en: (lines) => `Job blocks in the village.\n\n${lines}\n\nVillagers work and put what they make into the village warehouse (and nearby chests). What was left there is taken into the storehouse at the weekly close and listed on the Exchange.`
  },
  vmJobsBody: {
    ja: (lines, perDay) => `村にある職業ブロックと、作れるもの(1ブロックにつき1日 ${perDay} 回まで)。\n\n${lines}\n\n作った品は、蔵に入って取引所に出品される。`,
    en: (lines, perDay) => `Job blocks in the village and what they make (up to ${perDay} runs per block per day).\n\n${lines}\n\nWhat is made goes to the storehouse and is listed on the Exchange.`
  },
  vmJobLine: { ja: (name, n, outs, runs) => `・${name} ×${n}: ${outs} (1日 ${runs} 回)`, en: (name, n, outs, runs) => `- ${name} x${n}: ${outs} (${runs} runs/day)` },
  vmWantsTitle: { ja: "村の欲しいもの", en: "What the Village Needs" },
  vmWantsNone: { ja: "今日は、とくに欲しいものはないようだ。", en: "They do not seem to need anything today." },
  vmWantsBody: {
    ja: (rate) => `今日、村が欲しがっているものです。手持ちを渡すと、蔵にある品と交換できます(受け取れる価値は、渡した品の ${rate}%)。\n品を選んでください。`,
    en: (rate) => `What the village wants today. Hand over what you carry to swap it for goods in the storehouse (you get ${rate}% of the value you hand over).\nPick an item.`
  },
  vmWantBtn: { ja: (name, left, have) => `${name} (あと${left}個 / 手持ち${have}個)`, en: (name, left, have) => `${name} (${left} more / you have ${have})` },
  vmBarterNoStock: { ja: "村の蔵には、いま交換に出せる品がない。", en: "The storehouse has nothing to swap right now." },
  vmBarterNoHave: { ja: "§cその品を持っていません。", en: "§cYou do not have that item." },
  vmBarterPick: { ja: (name, qty) => `${name} ×${qty} と交換する品を選んでください。`, en: (name, qty) => `Pick what to swap for ${name} x${qty}.` },
  vmBarterOption: { ja: (name, n, stock) => `${name} ×${n} (蔵に${stock}個)`, en: (name, n, stock) => `${name} x${n} (${stock} in store)` },
  vmBarterDone: { ja: (give, qty, take, n) => `§a${give} ×${qty} を渡して、${take} ×${n} を受け取りました。`, en: (give, qty, take, n) => `§aGave ${give} x${qty} and received ${take} x${n}.` },
  vmBarterFail: { ja: "§c交換できませんでした。", en: "§cThe swap did not go through." },
  vmBoardTitle: { ja: "掲示板のこと", en: "About the Board" },
  vmBoardBody: {
    ja: (cash, reserved, today, orders) => `村の資金: ${cash} E(うち受注の予約 ${reserved} E)\n\n§l今日の必要数(あなたの分)§r\n${today}\n\n§l受注中・納品済みの注文§r\n${orders}\n\n仕事は、書見台のスタッフサービスの「村からの依頼」で受けます。`,
    en: (cash, reserved, today, orders) => `Village funds: ${cash} E (${reserved} E reserved for open orders)\n\n§lToday's needs (yours)§r\n${today}\n\n§lOpen and delivered orders§r\n${orders}\n\nAccept jobs under "From villages" at Staff Service on the lectern.`
  },
  vmGateTitle: { ja: "蔵の門番", en: "Storehouse Keeper" },
  vmGateBuildBtn: { ja: "倉庫を建ててもらう", en: "Ask to build a warehouse" },
  vmGateNoWarehouse: {
    ja: "\n\n§7この村には、まだ倉庫がありません。門番に頼めば建ててもらえます(素材もお金もいりません。鐘の周りに村人が2人以上必要です。全5段階・1日1段階で、勝手に進みます)",
    en: "\n\n§7This village has no warehouse yet. Ask the keeper to build one (no materials or money needed; 2 or more villagers near the bell are required. It goes up in 5 stages, one per day, on its own)"
  },
  vmGateImported: { ja: (list) => `\n\n§l先週、取引所で仕入れた品§r(地域の需要)\n${list}`, en: (list) => `\n\n§lBought on the Exchange last week§r (regional demand)\n${list}` },
  vmGateWarehouse: {
    ja: (lines, value) => `\n\n§l村の倉庫(村の範囲のチェスト)§r(評価額 ${value} E)\n${lines}`,
    en: (lines, value) => `\n\n§lVillage warehouse (chests in the village)§r (worth ${value} E)\n${lines}`
  },
  vmGateBody: {
    ja: (stock, value, made, listed) => `「蔵のことなら任せてくれ」\n\n§l蔵の在庫§r(評価額 ${value} E)\n${stock}\n\n§l先週つくった品§r\n${made}\n\n§l取引所に出している品§r\n${listed}`,
    en: (stock, value, made, listed) => `"Leave the storehouse to me."\n\n§lStock§r (worth ${value} E)\n${stock}\n\n§lMade last week§r\n${made}\n\n§lListed on the Exchange§r\n${listed}`
  },
  vmGateListLine: { ja: (name, qty, price, left) => `・${name} ×${qty} (1個 ${price} E・あと${left}日)`, en: (name, qty, price, left) => `- ${name} x${qty} (${price} E each, ${left}d left)` },
  vmJobLineIdle: { ja: (name, n) => `・${name} ×${n}: いまは何も作らない`, en: (name, n) => `- ${name} x${n}: makes nothing for now` },
  vmRegionLine: {
    ja: (name, type, specs, aff, cap) => `\n地域: ${name}(${type})\n特産: ${specs}\n適性: ${aff}\n蔵の上限: ${cap} 個`,
    en: (name, type, specs, aff, cap) => `\nRegion: ${name} (${type})\nSpecialty: ${specs}\nSuited to: ${aff}\nStorehouse cap: ${cap}`
  },
  calBtn: { ja: "カレンダーを見る", en: "View the calendar" },
  calTitle: { ja: "女王歴のカレンダー", en: "Queen's Calendar" },
  calExBody: {
    ja: (date, lines, note) => `今日: ${date}\n${note}\n\n毎年の祭(村以外の記念日):\n${lines}\n\n戦勝記念日・村民の日は、村長の部屋のカレンダーで確かめられます。`,
    en: (date, lines, note) => `Today: ${date}\n${note}\n\nYearly festivals (non-village):\n${lines}\n\nVictory Day and Villagers' Day are shown in the Head's Room calendar.`
  },
  calVillageBody: {
    ja: (date, victory, villagers, note) => `今日: ${date}\n${note}\n\n${victory}\n${villagers}\n\n※戦勝記念日・村民の日はワールド全体の記録で、村ごとではありません。村民の日は、見回りが初めて人口20人以上を見つけた日の記録です(実際に20人になった日とは限りません)。記録した年の翌年から、記念日になります。`,
    en: (date, victory, villagers, note) => `Today: ${date}\n${note}\n\n${victory}\n${villagers}\n\nNote: Victory Day and Villagers' Day are world-wide records, not per village. Villagers' Day is the day a patrol first saw 20+ villagers (not necessarily the day it was reached). They become anniversaries from the year after they were recorded.`
  },
  calTodayNone: { ja: "今日は記念日ではありません。", en: "Today is not an anniversary." },
  calTodayIs: { ja: (names) => `★今日は ${names} です。`, en: (names) => `★Today is ${names}.` },
  calGiftReady: { ja: "贈り物を受け取れます(村メニューの★記念日から)。", en: "A gift is waiting (village menu, ★ anniversary)." },
  calGiftTaken: { ja: "贈り物は受け取り済みです。", en: "The gift has been claimed." },
  vmHeadTitle: { ja: "村長の部屋", en: "Head's Room" },
  vmHeadBody: {
    ja: (name, head, pop, cash, reserved, free) => `${name}  村長: ${head}\n\n人数: ${pop} 人(記録値)。人数は村の規模を表すだけで、仕事は職業ブロックで決まります。\n村の懐事情: ${cash} E(受注の予約 ${reserved} E・自由に使えるのは ${free} E)`,
    en: (name, head, pop, cash, reserved, free) => `${name}  Head: ${head}\n\nPopulation: ${pop} (recorded). It only shows size; work is set by job blocks.\nVillage funds: ${cash} E (${reserved} E reserved, ${free} E free)`
  },
  vmBtnCutTies: { ja: "§4契約を切る(村の登録を解く)", en: "§4Cut ties (dissolve the village)" },
  vmCutOnlyOwner: { ja: "§c村の登録を解けるのは、登記した人だけです。", en: "§cOnly the person who registered the village can dissolve it." },
  // ---- 村のイベント・記念日 / Village events and anniversaries ----
  vmEvCarryBtn: { ja: (item, qty, dest, days) => `★${item}を運んでよ: ${dest}まで ×${qty} (あと${days}日)`, en: (item, qty, dest, days) => `★Carry ${item} x${qty} to ${dest} (${days}d left)` },
  vmEvUrgentBtn: { ja: (item, qty, days) => `★緊急調達: ${item}が足りない ×${qty} (あと${days}日)`, en: (item, qty, days) => `★Urgent: we need ${item} x${qty} (${days}d left)` },
  vmEvCarryBody: {
    ja: (item, qty, dest, reward, days) => `「蔵がいっぱいでね。${item}を ${qty} 個、${dest}まで運んでくれないか。」\n\n引き受けると、蔵から ${qty} 個が手持ちに渡されます。${dest}の蔵の門番に「届け物を渡す」と、${dest}が報酬を払います(目安 ${reward} E。鮮度のある食品は鮮度で変わる)。\n運ぶのは、手持ちでも専用シュルカーでも構いません。期限はあと${days}日(間に合わなくても罰はありません)。`,
    en: (item, qty, dest, reward, days) => `"The storehouse is full. Could you carry ${qty} ${item} to ${dest}?"\n\nIf you accept, ${qty} items are handed to you from the storehouse. Give them to ${dest}'s storehouse keeper and ${dest} pays the reward (about ${reward} E; fresh food varies with freshness).\nYou may carry them in your inventory or your private shulker. ${days} days left (no penalty if you miss it).`
  },
  vmEvAccept: { ja: "引き受ける", en: "Accept" },
  vmEvAccepted: { ja: (item, qty, dest) => `§a${item} ×${qty} を預かりました。${dest}の蔵の門番に届けてください。`, en: (item, qty, dest) => `§aYou took ${item} x${qty}. Deliver it to ${dest}'s storehouse keeper.` },
  vmEvGone: { ja: "§cこの頼みごとは、もうありません。", en: "§cThat request is gone." },
  vmEvNoStock: { ja: "§c蔵の在庫が足りなくなっていて、引き受けられません。", en: "§cThe storehouse no longer has enough." },
  vmEvUrgentBody: {
    ja: (item, qty, unit, have, days) => `「${item}が足りなくて、仕事が止まりそうだ。通常の1.5倍で買うよ。」\n\nあと ${qty} 個、1個 ${unit} E。手持ちと専用シュルカーに ${have} 個あります。期限はあと${days}日。`,
    en: (item, qty, unit, have, days) => `"We are running out of ${item} and work will stop. We pay 1.5x."\n\n${qty} more, ${unit} E each. You carry ${have} (inventory and private shulker). ${days} days left.`
  },
  vmEvDeliver: { ja: "納める", en: "Deliver" },
  vmEvDelivered: { ja: (item, qty, paid, short) => `§a${item} ×${qty} を納めました。報酬 ${paid} E。${short > 0 ? `(村の資金が足りず、${short} E は払われませんでした)` : ""}`, en: (item, qty, paid, short) => `§aDelivered ${item} x${qty}. Reward ${paid} E.${short > 0 ? ` (The village was short by ${short} E.)` : ""}` },
  vmEvNone: { ja: "§c納められる品を持っていません。", en: "§cYou have nothing to deliver." },
  vmEvFull: { ja: "§c蔵がいっぱいで受け取れません。", en: "§cThe storehouse is full." },
  vmEvNotEnough: { ja: (have, need) => `§c数が足りません(${have}/${need})。`, en: (have, need) => `§cNot enough (${have}/${need}).` },
  vmGateDeliverBtn: { ja: (n) => `届け物を渡す (${n}件)`, en: (n) => `Hand over a delivery (${n})` },
  vmGateDeliverTitle: { ja: "届け物を渡す", en: "Hand Over a Delivery" },
  vmGateDeliverBody: { ja: "あなたが預かっている届け物のうち、この村宛てのものです。", en: "Deliveries you carry that are addressed to this village." },
  vmGateDeliverLine: { ja: (item, qty, from, days) => `${item} ×${qty} (${from}から・あと${days}日)`, en: (item, qty, from, days) => `${item} x${qty} (from ${from}, ${days}d left)` },
  vmAnnBtn: { ja: (name) => `★${name}`, en: (name) => `★${name}` },
  vmAnnBody: {
    ja: (date, name, note) => `${date}\n\n今日は「${name}」です。\n${note}`,
    en: (date, name, note) => `${date}\n\nToday is ${name}.\n${note}`
  },
  vmAnnNoteGift: { ja: (list) => `村から贈り物があります: ${list}(その年に1回)`, en: (list) => `The village has a gift for you: ${list} (once a year)` },
  vmAnnNoteClaimed: { ja: "贈り物は、今年はもう受け取りました。", en: "You have already received this year's gift." },
  vmAnnNoteHero: { ja: "戦勝を祝って、今日は村の英雄がみんなに付与されます。", en: "In honor of the victory, everyone is granted Hero of the Village today." },
  vmAnnNoteVillagers: { ja: (year) => `女王歴${year}年に、村人が初めて20人に達した日です。`, en: (year) => `The day villagers first reached 20, in Queen's Era ${year}.` },
  vmAnnClaim: { ja: "贈り物を受け取る", en: "Receive the gift" },
  vmAnnReceived: { ja: (list) => `§b贈り物を受け取りました: ${list}`, en: (list) => `§bGift received: ${list}` },
  vmNone: { ja: "(なし)", en: "(none)" },
  coreMenuBody: {
    ja: (isVillage, name, head, id) => `${isVillage ? "村名" : "会社名"}: ${name}\n${isVillage ? "村長" : "社長"}: ${head}\nID: ${id}`,
    en: (isVillage, name, head, id) => `${isVillage ? "Village" : "Company"}: ${name}\n${isVillage ? "Head" : "President"}: ${head}\nID: ${id}`
  },
  coreBtnPeople: { ja: "人員管理", en: "Personnel" },
  coreBtnAccounting: { ja: "会計管理", en: "Accounting" },
  coreBtnAssets: { ja: "保有施設", en: "Facilities" },
  coreBtnStock: { ja: "在庫管理", en: "Inventory" },
  coreBtnContracts: { ja: "契約管理", en: "Contracts" },
  coreBtnManage: { ja: "経営管理", en: "Management" },
  holdTitle: { ja: "保有施設", en: "Facilities" },
  holdTopBody: {
    ja: (cash, lines) => `会社の資金: ${cash} E\n会社で取るのは建物の「権利」です。権利を取り、骨ブロックで座標を決めて台座を建てると、3日後に建物が完成します。完成してから、生産ラインを選んで稼働させます。\n\n${lines}`,
    en: (cash, lines) => `Company funds: ${cash} E\nWhat a company acquires is the right to a building. Take the right, then fix the spot with a bone block to lay the base; the building is completed 3 days later. Pick a production line once it is done.\n\n${lines}`
  },
  holdLine: { ja: (name, state) => `・${name}: ${state}`, en: (name, state) => `- ${name}: ${state}` },
  holdStateNone: { ja: "権利なし", en: "No right" },
  holdStateRight: { ja: (have, total) => `権利のみ(骨ブロックで台座を建てる / 資材 ${have}/${total})`, en: (have, total) => `Right only (lay the base with a bone block / materials ${have}/${total})` },
  holdStateBase: { ja: (left) => `台座を建築済み(完成まであと${left}日)`, en: (left) => `Base laid (${left}d until completion)` },
  holdStateBaseDone: { ja: "台座を建築済み(まもなく完成)", en: "Base laid (completing soon)" },
  holdStateBuilt: { ja: "建物が完成(ライン未選択)", en: "Building done (no line)" },
  holdStateStarting: { ja: (left, item) => `立ち上げ中(あと${left}日)/ ${item}`, en: (left, item) => `Starting up (${left}d left) / ${item}` },
  holdStateRunning: { ja: (n, item) => `稼働中 ${item} ${n}/日`, en: (n, item) => `Running: ${item} ${n}/day` },
  holdPlanBody: {
    ja: (name, goods, cash, value, cashHave, prov) => `§l${name}§r${prov ? "(資材・値は仮)" : ""}\n\n§l必要な一般建材(確保)§r\n${goods}\n\n資金で払う分: ${cash} E(会社の資金 ${cashHave} E)\n施設の評価額: 約 ${value} E\nこの費用は「権利の値段」です。権利を取ったあと、骨ブロックで座標を決めると台座が建ち、3日後に建物が完成します。\n§7資材は在庫に置いたまま確保され、台座を建てる時に払われます(足りない分は取り寄せ)。`,
    en: (name, goods, cash, value, cashHave, prov) => `§l${name}§r${prov ? " (materials and values are provisional)" : ""}\n\n§lGeneral materials (reserved)§r\n${goods}\n\nPaid in funds: ${cash} E (company funds ${cashHave} E)\nFacility value: about ${value} E\nBuild time: 3 days (collect the materials meanwhile)\n§7Materials stay in stock and are only reserved; they are consumed when physically built.`
  },
  holdGoodsLine: { ja: (name, got, need) => `・${name} ${got}/${need}`, en: (name, got, need) => `- ${name} ${got}/${need}` },
  holdAnyLog: { ja: "原木(どの木でも)", en: "Logs (any wood)" },
  holdBtnStart: { ja: "権利を取る", en: "Acquire the right" },
  holdBtnReserve: { ja: "在庫から資材を確保する", en: "Reserve materials from stock" },
  holdBtnBuy: { ja: "不足分を取引所で買う", en: "Buy the missing materials" },
  holdBtnOrder: { ja: (e) => `不足分を取り寄せる(割高・約 ${e} E)`, en: (e) => `Special-order the missing materials (premium, about ${e} E)` },
  holdOrdered: { ja: (n, e) => `§a${n} 個を ${e} E で取り寄せ、確保しました。`, en: (n, e) => `§aOrdered ${n} items for ${e} E and reserved them.` },
  holdOrderedNone: { ja: "§e取り寄せできませんでした(会社の資金が足りません)。", en: "§eCould not order (not enough company funds)." },
  holdBtnCancel: { ja: "権利を手放す", en: "Give up the right" },
  holdBtnClose: { ja: "閉じる", en: "Close" },
  holdBtnSwitch: { ja: "ラインを切り替える", en: "Switch line" },
  holdBtnPick: { ja: "生産ラインを選ぶ", en: "Choose a production line" },
  holdBuildingBody: {
    ja: (name, status, have, total, missing) => `${name}\n状態: ${status}\n資材:${have}/${total}\n${missing}\n\n骨ブロックで座標を確定すると台座が建ち、3日後に建物が完成します。完成してから、ラインを組めます。`,
    en: (name, status, have, total, missing) => `${name}\nStatus: ${status}\nMaterials: ${have}/${total}\n${missing}\n\nFix the spot with a bone block to lay the base; the building is completed 3 days later. Set up a line after that.`
  },
  holdCancelBody: { ja: (refund) => `建設を中止すると資金が三分の一返ってきますが(約${refund}E)、資材は返ってきません。それでも中止しますか?`, en: (refund) => `Cancelling returns a third of the funds (about ${refund} E) but the materials are not returned. Cancel anyway?` },
  holdYes: { ja: "はい", en: "Yes" },
  holdNo: { ja: "いいえ", en: "No" },
  holdLineNoneBody: { ja: (name) => `${name}\n現在稼働しているものはありません。生産するものを選んでください。なお、稼働までに3日かかります。`, en: (name) => `${name}\nNothing is running. Choose what to produce. It takes 3 days to start up.` },
  holdPickGroup: { ja: "中ジャンルを選ぶ", en: "Choose a category" },
  holdPickItem: { ja: (group) => `${group}: 小ジャンル(品目)を選ぶ`, en: (group) => `${group}: choose an item` },
  holdItemBtn: { ja: (name, n) => `${name}(${n}/日)`, en: (name, n) => `${name} (${n}/day)` },
  holdRunningBody: {
    ja: (name, n, group, item, state, bonus) => `${name}\n現在の生産ライン: ${n}/日\n中ジャンル: ${group}\n小ジャンル: ${item}\n${state}${bonus > 0 ? `\n物理建築のボーナス: +${Math.round(bonus * 100)}%` : ""}`,
    en: (name, n, group, item, state, bonus) => `${name}\nCurrent line: ${n}/day\nCategory: ${group}\nItem: ${item}\n${state}${bonus > 0 ? `\nPhysical build bonus: +${Math.round(bonus * 100)}%` : ""}`
  },
  holdSwitchBody: { ja: (cost, cash) => `切り替え時には7日かかり、ラインを変更するのに${cost}E かかります(会社の資金 ${cash} E)。切り替え中は生産が止まります。`, en: (cost, cash) => `Switching takes 7 days and costs ${cost} E (company funds ${cash} E). Production stops while switching.` },
  holdConfirmSwitch: { ja: (item) => `${item} に切り替える`, en: (item) => `Switch to ${item}` },
  holdOnlyOwner: { ja: "§7投資や設定ができるのは社長だけです。", en: "§7Only the president can invest or change settings." },
  holdStarted: { ja: (name) => `§a${name}の権利を取りました。骨ブロックで座標を決めて、台座を建ててください(3日後に完成)。`, en: (name) => `§aAcquired the right to the ${name}. Fix the spot with a bone block to lay the base (done in 3 days).` },
  holdNoFunds: { ja: (need) => `§c資金が足りません(${need} E 必要)。`, en: (need) => `§cNot enough funds (${need} E needed).` },
  holdExists: { ja: "§cその施設はすでにあります。", en: "§cThat facility already exists." },
  holdReserved: { ja: (n) => `§a在庫から資材を ${n} 個確保しました。`, en: (n) => `§aReserved ${n} materials from stock.` },
  holdReservedNone: { ja: "§e確保できる在庫がありません。", en: "§eNo stock available to reserve." },
  holdBought: { ja: (n, e) => `§a取引所で ${n} 個を ${e} E で買い、確保しました。`, en: (n, e) => `§aBought ${n} items for ${e} E and reserved them.` },
  holdBoughtNone: { ja: "§e取引所で買えませんでした(出品がない、または資金が足りません)。", en: "§eCould not buy (no listings or not enough funds)." },
  holdCancelled: { ja: (e) => `§e建設を中止しました。資金 ${e} E が戻りました。`, en: (e) => `§eConstruction cancelled. ${e} E returned.` },
  holdLineSet: { ja: (item, day) => `§a${item} のラインを設定しました。${day}日目から稼働します。`, en: (item, day) => `§aLine set to ${item}. It starts on day ${day}.` },
  holdLineFail: { ja: "§cラインを設定できませんでした。", en: "§cCould not set the line." },
  holdMatNone: { ja: "資材は揃っています。", en: "All materials are in." },
  holdMatMissing: { ja: (lines) => `不足:\n${lines}`, en: (lines) => `Missing:\n${lines}` },
  corePeopleTitle: { ja: "人員管理", en: "Personnel" },
  corePeopleVillageBody: {
    ja: (xz, y, total, adults, babies) => `範囲: コアブロックから 水平±${xz} / 高さ±${y} ブロック\n村人: ${total}人(大人 ${adults} / 子供 ${babies})`,
    en: (xz, y, total, adults, babies) => `Range: ±${xz} horizontal / ±${y} vertical from the core block\nVillagers: ${total} (adults ${adults} / children ${babies})`
  },
  corePeopleHistory: {
    ja: (pop, day, hist) => `\n\n記録人口: ${pop}人 (日${day}時点)\n履歴: ${hist}`,
    en: (pop, day, hist) => `\n\nRecorded population: ${pop} (day ${day})\nHistory: ${hist}`
  },
  corePeopleNote: {
    ja: "\n\n§7※読み込まれている範囲の村人だけ数えます。毎日1回、近くにプレイヤーがいる時に記録します。",
    en: "\n\n§7Only loaded villagers are counted. Recorded once a day while a player is nearby."
  },
  corePeopleCompanyBody: {
    ja: (head, count, names) => `社長: ${head}\nメンバー: ${count}人${names ? "\n" + names : ""}`,
    en: (head, count, names) => `President: ${head}\nMembers: ${count}${names ? "\n" + names : ""}`
  },
  coreProxyNote: { ja: "\n\n§e社長が不在のため、採用・見送りを代行しています。", en: "\n\n§eThe president is away; you can hire and decline on their behalf." },
  coreApplicantCount: { ja: (n) => `\n応募者: ${n}人`, en: (n) => `\nApplicants: ${n}` },
  coreReviewBtn: { ja: (n) => `応募者を確認 (${n})`, en: (n) => `Review applicants (${n})` },
  coreLeaveBtn: { ja: "退職する", en: "Leave the company" },
  coreApplyBtn: { ja: "応募する", en: "Apply" },
  coreAppliedBody: { ja: "\n\n§7応募済みです。社長の返答をお待ちください。", en: "\n\n§7You have applied. Please wait for the president's reply." },
  coreApplyPrompt: { ja: "\n\nこの会社に応募しますか?", en: "\n\nApply to this company?" },
  coreApplyDone: { ja: (name) => `§a「${name}」に応募しました。`, en: (name) => `§aYou applied to "${name}".` },
  coreApplyFull: { ja: "§c応募者がいっぱいです。", en: "§cThe applicant list is full." },
  coreApplyAlready: { ja: "§7すでに応募しています。", en: "§7You have already applied." },
  coreLeft: { ja: (name) => `§e「${name}」を退職しました。`, en: (name) => `§eYou left "${name}".` },
  coreReviewTitle: { ja: "応募者の確認", en: "Applicants" },
  coreReviewBody: {
    ja: (name, day, remain) => `「${name}」をメンバーに入れますか?\n(応募日: 日${day} / 残り ${remain}人)`,
    en: (name, day, remain) => `Add "${name}" as a member?\n(Applied: day ${day} / ${remain} remaining)`
  },
  coreHireBtn: { ja: "採用", en: "Hire" },
  coreSkipBtn: { ja: "見送り", en: "Decline" },
  coreHired: { ja: (name) => `§a「${name}」を採用しました。`, en: (name) => `§aHired "${name}".` },
  coreSkipped: { ja: (name) => `§7「${name}」を見送りました。`, en: (name) => `§7Declined "${name}".` },
  coreForbidden: { ja: "§c権限がありません。", en: "§cYou do not have permission." },
  coreManageTitle: { ja: "経営管理", en: "Management" },
  coreDissolveBtn: { ja: "§4解散手続き", en: "§4Dissolve" },
  coreManageOnlyOwner: { ja: "§c経営管理は登記した本人だけが使えます。", en: "§cOnly the person who registered it can use Management." },
  coreDissolveTitle: { ja: "解散の確認(清算の見積もり)", en: "Confirm Dissolution (Liquidation Estimate)" },
  coreDissolveBody: {
    ja: (name, est, pctRatio, penaltyPct, cooldown, isCompany) => {
      const f = (n) => Math.round(n).toLocaleString("en-US");
      const lines = [
        `「${name}」を解散します。`,
        `現金 ${f(est.cash)} E + 債権 ${f(est.receivables)} E`,
        `現物の時価 ${f(est.holdingsValue)} E → 銀行の買取 ${f(est.bankBuy)} E(時価の${pctRatio}%)`,
        `負債 ${f(est.liabilities)} E`,
        `§l清算結果: ${est.result >= 0 ? "+" : "-"}${f(Math.abs(est.result))} E§r`,
        est.payout > 0 ? `残りの ${f(est.payout)} E は口座へ払われます。` : est.shortfall > 0 ? `§c${f(est.shortfall)} E が足りません。不足分は銀行の損失になります。` : "払われる金額はありません。"
      ];
      if (penaltyPct > 0) lines.push(`§cペナルティ: 信用スコアが現在の ${penaltyPct}% 下がります。` + (cooldown > 0 ? `新しい会社は ${cooldown} 日後まで登記できません。` : ""));
      if (isCompany) lines.push("登録料は戻りません。");
      lines.push("§7登記が抹消され、ブロックは壊せるようになります。元に戻せません。");
      return lines.join("\n");
    },
    en: (name, est, pctRatio, penaltyPct, cooldown, isCompany) => {
      const f = (n) => Math.round(n).toLocaleString("en-US");
      const lines = [
        `Dissolve "${name}".`,
        `Cash ${f(est.cash)} E + receivables ${f(est.receivables)} E`,
        `Holdings at market ${f(est.holdingsValue)} E -> bank buys for ${f(est.bankBuy)} E (${pctRatio}% of market)`,
        `Liabilities ${f(est.liabilities)} E`,
        `§lResult: ${est.result >= 0 ? "+" : "-"}${f(Math.abs(est.result))} E§r`,
        est.payout > 0 ? `${f(est.payout)} E will be paid into your account.` : est.shortfall > 0 ? `§cShort by ${f(est.shortfall)} E. The shortfall becomes a loss for the bank.` : "Nothing will be paid out."
      ];
      if (penaltyPct > 0) lines.push(`§cPenalty: your credit score drops by ${penaltyPct}%.` + (cooldown > 0 ? ` You cannot register a new company for ${cooldown} day(s).` : ""));
      if (isCompany) lines.push("The registration fee is not refunded.");
      lines.push("§7The registration is erased and the block becomes breakable. This cannot be undone.");
      return lines.join("\n");
    }
  },
  coreDissolveConfirmBtn: { ja: "§4解散する", en: "§4Dissolve" },
  coreDissolveDone: { ja: (name) => `§e「${name}」を解散しました。`, en: (name) => `§eDissolved "${name}".` },
  coreDissolveFail: { ja: "§c解散できませんでした。もう一度試してください。", en: "§cCould not dissolve. Please try again." },

  laborFacilityClosedMsg: { ja: "§7派遣先の施設は閉鎖されていたため、産出は届きませんでした。", en: "§7The facility had been closed, so no output was delivered." },
  coreCompanyOnly: { ja: "§7この機能は会社だけが使えます。", en: "§7Only companies can use this." },
  coreStockTitle: { ja: "在庫管理", en: "Inventory" },
  coreStockBody: {
    ja: (lines, valueE, keeps) => `${lines}\n\n在庫の時価: 約 ${valueE} E\n§7自社の施設に派遣された村人の産出などが、ここに溜まります。在庫の上限はありません。\n§l売却の保持数§r(これを超えた分を、週の締めに取引所へ出品します。未設定の品は売りません)\n${keeps}`,
    en: (lines, valueE, keeps) => `${lines}\n\nStock value: about ${valueE} E\n§7Output from villagers dispatched to your facilities and more accumulates here. There is no stock cap.\n§lKeep counts§r (anything above is listed on the Exchange at each weekly close; items without a setting are never sold)\n${keeps}`
  },
  coreStockReserved: { ja: (n) => `(うち施設に確保 ${n})`, en: (n) => ` (${n} reserved for facilities)` },
  coreStockBtnKeep: { ja: "保持数を設定する", en: "Set keep counts" },
  coreStockBtnSell: { ja: "いますぐ取引所へ出品する", en: "List on the Exchange now" },
  coreStockKeepTitle: { ja: "保持数の設定", en: "Keep count" },
  coreStockSellTitle: { ja: "取引所へ出品", en: "List on the Exchange" },
  coreStockItem: { ja: "品目", en: "Item" },
  coreStockKeepField: { ja: "保持数(空欄で設定を解除=売らない)", en: "Keep count (blank = never sell)" },
  coreStockSellField: { ja: "出品する個数", en: "Quantity to list" },
  coreStockBadNumber: { ja: "§c数が正しくありません。", en: "§cInvalid number." },
  coreStockKeepSet: { ja: (item, n) => `§a${item} の保持数を ${n} 個にしました。`, en: (item, n) => `§aKeep count for ${item} set to ${n}.` },
  coreStockKeepCleared: { ja: (item) => `§a${item} の保持数の設定を解除しました。`, en: (item) => `§aKeep count for ${item} cleared.` },
  coreStockSellDone: { ja: (item, n) => `§a${item} を ${n} 個、取引所へ出品しました。`, en: (item, n) => `§aListed ${n} x ${item} on the Exchange.` },
  coreStockSellFail: { ja: "§c出品できませんでした(取引リストに無い品、出品枠が満杯、または出品が停止中です)。在庫はそのままです。", en: "§cCould not list it (not tradable, listings full, or listing is off). Stock is unchanged." },
  coreStockEmpty: { ja: "在庫はありません。", en: "No stock." },
  coreContractsTitle: { ja: "契約管理", en: "Contracts" },
  coreContractsBody: {
    ja: (ongoing, log) => `§l進行中の派遣§r\n${ongoing}\n\n§l最近の結果§r\n${log}\n\n§7会社が建てた保有施設(汎用倉庫・グリーンハウス・木工所・鉱山・港)は、生産ラインを選ぶと、オーナーズクラブの派遣先に並びます。`,
    en: (ongoing, log) => `§lDispatches in progress§r\n${ongoing}\n\n§lRecent results§r\n${log}\n\n§7Holdings a company has built (warehouse, greenhouse, woodshop, mine, port) appear as Owners Club dispatch destinations once a production line is chosen.`
  },
  coreContractsNone: { ja: "なし", en: "None" },
  coreStockBodyVillage: {
    ja: (lines, valueE, ship) => `§l村の在庫§r\n${lines}\n\n在庫の時価: 約 ${valueE} E\n§7スタッフサービスの「村からのクエスト」で納品された物資が、ここに溜まります。村は加工しません。週の締めに、消費されない原料(苗木・棒・羽根・羊毛・鉄/銅の原石・木炭)だけを取引所に出品し(相場より安い値段。売れた時に代金が村の口座に入ります。取引所に載せられない品は、相場より安く自動で売ります)。食料・骨粉・腐った肉は村の中で消費されます(これが村のクエストの需要です)。§r\n\n§l先週の出荷§r\n${ship}`,
    en: (lines, valueE, ship) => `§lVillage stock§r\n${lines}\n\nStock value: about ${valueE} E\n§7Goods delivered through Staff Service -> Village Quests accumulate here. Villages do not process goods. At the weekly close only materials that are not consumed (saplings, sticks, feathers, wool, raw iron/copper, charcoal) are listed on the exchange below the going price (the proceeds reach the village account as they sell; goods the exchange cannot list are sold automatically below market). Food, bone meal and rotten flesh are consumed in the village (that is what village quests ask for).§r\n\n§lLast weekly shipping§r\n${ship}`
  },
  coreShipNone: { ja: "まだ週の締めを迎えていません。", en: "No weekly close yet." },
  coreShipLine: {
    ja: (week, made, cash, used, listed) => `第${week}週: 出荷 ${made} → ${listed > 0 ? `取引所へ出品(${listed}個。売れた分が、売れた時に口座へ入ります)/ 現金で売った分 ${cash} E` : `出荷収入 ${cash} E`}\n消費した物資: ${used}`,
    en: (week, made, cash, used, listed) => `Week ${week}: shipped ${made} -> ${listed > 0 ? `listed on the exchange (${listed} items; proceeds arrive as they sell) / sold for cash ${cash} E` : `shipping income ${cash} E`}\nConsumed: ${used}`
  },
  coreSlotLine: {
    ja: (item, taken, need, unit) => `・${item} 受注済み ${taken}/${need} 個(1個 ${unit}E)`,
    en: (item, taken, need, unit) => `- ${item} ordered ${taken}/${need} (${unit}E each)`
  },
  coreSlotsNoneVillage: { ja: "村の依頼は、プレイヤーごと・日ごとに違う品目・量で出ます(スタッフサービスの「村からのクエスト」で確認できます)。", en: "Requests differ per player and per day (see Staff Service -> Village Quests)." },
  coreSlotsNoneCompany: { ja: "きょうの依頼はありません(在庫が目標に達しています)。", en: "No requests today (stock has reached the targets)." },
  coreOrderLine: {
    ja: (who, item, qty, reward, done) => `・${who}: ${item} x${qty}(${reward}E) ${done ? "§a納品済み§r" : "§e受注中§r"}`,
    en: (who, item, qty, reward, done) => `- ${who}: ${item} x${qty} (${reward}E) ${done ? "§adelivered§r" : "§eclaimed§r"}`
  },
  coreOrdersTitle: { ja: "依頼・受注の状況", en: "Requests and Orders" },
  coreOrdersBodyVillage: {
    ja: (today, orders, cash, reserved) => `§lきょうの必要数§r\n${today}\n\n§l受注の一覧§r\n${orders}\n\n村の資金: ${cash} E(受注で予約済み ${reserved} E)\n§7住民の人数に応じて、プレイヤーごとに毎日3品目の依頼が決まります。`,
    en: (today, orders, cash, reserved) => `§lToday's needs§r\n${today}\n\n§lOrders§r\n${orders}\n\nVillage funds: ${cash} E (${reserved} E reserved for claimed orders)\n§7Each day the village asks every player for 3 items, in proportion to its residents.`
  },
  coreRequestsBodyCompany: {
    ja: (today, orders) => `§lきょうの自動依頼(足りない原料)§r\n${today}\n\n§l受注の一覧§r\n${orders}`,
    en: (today, orders) => `§lToday's automatic requests (missing materials)§r\n${today}\n\n§lOrders§r\n${orders}`
  },
  coreContractLine: {
    ja: (who, genre, daysLeft, item, count) => `・${who}: ${genre}(${daysLeft > 0 ? `あと${daysLeft}日` : "完了待ち"}) ${item} x${count}`,
    en: (who, genre, daysLeft, item, count) => `- ${who}: ${genre} (${daysLeft > 0 ? `${daysLeft} day(s) left` : "ready"}) ${item} x${count}`
  },
  coreContractLogLine: {
    ja: (who, genre, days, result, item, count) => `・${who}: ${genre} ${days}日 → ${result === "delivered" ? `${item} x${count} 入荷` : result === "accident" ? "事故(産出なし)" : "産出なし"}`,
    en: (who, genre, days, result, item, count) => `- ${who}: ${genre} ${days}d -> ${result === "delivered" ? `${item} x${count} received` : result === "accident" ? "accident, no output" : "no output"}`
  },
  coreAcctTitle: { ja: "会計管理", en: "Accounting" },
  coreAcctBody: {
    ja: (cash, recv, holdings, liab, equity, weeks) => `現金 ${cash} E / 債権 ${recv} E / 現物 ${holdings} E\n負債 ${liab} E\n§l純資産 ${equity} E§r\n\n§l直近の週§r\n${weeks}`,
    en: (cash, recv, holdings, liab, equity, weeks) => `Cash ${cash} E / Receivables ${recv} E / Holdings ${holdings} E\nLiabilities ${liab} E\n§lNet worth ${equity} E§r\n\n§lRecent weeks§r\n${weeks}`
  },
  coreAcctWeekLine: {
    ja: (week, revenue, expense, net) => `・第${week}週: 収益 ${revenue} / 費用 ${expense} / 損益 ${net}`,
    en: (week, revenue, expense, net) => `- Week ${week}: revenue ${revenue} / expense ${expense} / net ${net}`
  },
  coreAcctNoWeeks: { ja: "まだ締めた週はありません。", en: "No weekly close yet." },
  coreAcctNoAccount: { ja: "口座が見つかりません。", en: "No account found." },

  // ------------------------------------------
  // スタッフサービスの欄(導入クエスト / 資格なし / 資格あり / 村 / 会社) — economy/tutorial-chain.js
  // ------------------------------------------
  laborStaffMenuBody: {
    ja: (max, active) => `掲示板を選んでください。\n同時に受けられるのは${max}件まで(いま${active}件)。`,
    en: (max, active) => `Choose a board.\nYou can hold up to ${max} quests at once (now ${active}).`
  },
  laborStaffBtnTutorial: {
    ja: (done, total) => `導入クエスト (${done}/${total})\nまずはここから`,
    en: (done, total) => `Introductory Quests (${done}/${total})\nStart here`
  },
  laborStaffBtnUnqualified: {
    ja: (active) => `資格なしの求人${active > 0 ? `  [受注中 ${active}]` : ""}\n誰でも受けられます`,
    en: (active) => `Open Jobs (no license)${active > 0 ? `  [Active ${active}]` : ""}\nAnyone can take these`
  },
  laborStaffBtnLicensed: {
    ja: (active) => `資格が必要な求人${active > 0 ? `  [受注中 ${active}]` : ""}\nネザー・水中・エンド`,
    en: (active) => `Licensed Jobs${active > 0 ? `  [Active ${active}]` : ""}\nNether, Underwater, End`
  },
  laborStaffBtnTrade: {
    ja: (active, n) => `職能ライセンスの求人${active > 0 ? `  [受注中 ${active}]` : ""}\n持っているライセンス ${n}件・報酬アップ`,
    en: (active, n) => `Trade License Jobs${active > 0 ? `  [Active ${active}]` : ""}\n${n} license(s), boosted pay`
  },
  laborBoardTitleTrade: { ja: "職能ライセンスの求人", en: "Trade License Jobs" },
  laborBtnLicenseCenter: { ja: "ライセンスセンター\n職能ライセンスの試験", en: "License Center\nTrade license exams" },
  tradeCenterTitle: { ja: "ライセンスセンター", en: "License Center" },
  tradeCenterBody: {
    ja: (n, total, need, size) => `HRMHRM Partners HLD の職能ライセンスです。職業を選んで試験(${size}問)を受け、${need}問以上正解すると取得できます。\n取得すると、その職業の専用クエストが毎日出て、報酬が上がります。\n試験は、同じ職業につき1日1回まで。\n\n取得済み ${n} / ${total}`,
    en: (n, total, need, size) => `Trade licenses by HRMHRM Partners HLD. Pick a trade and take the exam (${size} questions). Answer ${need} or more correctly to earn the license.\nA license unlocks that trade's own daily quest with boosted pay.\nOne attempt per trade per day.\n\nOwned ${n} / ${total}`
  },
  tradeCenterLine: {
    ja: (name, owned) => `${owned ? "§a✔§r " : ""}${name}`,
    en: (name, owned) => `${owned ? "§a✔§r " : ""}${name}`
  },
  tradeDetailBody: {
    ja: (name, desc, state, need, size, mult, jobs) => `§l${name}§r\n${desc}\n\n状態: ${state}\n試験: ${size}問中 ${need}問以上で合格\n専用クエスト: ${jobs}\n報酬: ふつうの求人の約 ${mult} 倍`,
    en: (name, desc, state, need, size, mult, jobs) => `§l${name}§r\n${desc}\n\nStatus: ${state}\nExam: pass with ${need} of ${size}\nQuests: ${jobs}\nPay: about x${mult} of ordinary jobs`
  },
  tradeStateOwned: { ja: "§a取得済み§r", en: "§aOwned§r" },
  tradeStateNone: { ja: "未取得", en: "Not yet" },
  tradeStateToday: { ja: "§e今日はもう受けました(明日また)§r", en: "§eAlready tried today (try again tomorrow)§r" },
  tradeBtnExam: { ja: "試験を受ける", en: "Take the exam" },
  tradeExamTitle: { ja: (name) => `${name} の試験`, en: (name) => `${name} exam` },
  tradeExamPick: { ja: "選んでください", en: "Choose" },
  tradeExamNote: {
    ja: (need, size) => `${size}問中 ${need}問以上で合格です。答えを選んで、送信してください。`,
    en: (need, size) => `Pass with ${need} of ${size}. Choose your answers, then submit.`
  },
  tradeResultPass: {
    ja: (name, score, total) => `§a合格です!§r ${name} のライセンスを取得しました(${score}/${total})。\n専用クエストが、職能ライセンスの求人に出るようになります。`,
    en: (name, score, total) => `§aPassed!§r You earned the ${name} license (${score}/${total}).\nIts quests now appear under Trade License Jobs.`
  },
  tradeResultFail: {
    ja: (name, score, total, need) => `§c不合格§r ${name}: ${score}/${total}(あと${need - score}問で合格)。\n明日、もう一度受けられます。`,
    en: (name, score, total, need) => `§cNot passed§r ${name}: ${score}/${total} (${need - score} more needed).\nYou can try again tomorrow.`
  },
  tradeMissedLine: { ja: (n, q) => `${n}. ${q}`, en: (n, q) => `${n}. ${q}` },
  tradeMissedHead: { ja: "まちがえた問題:", en: "Missed questions:" },
  tradeAlreadyToday: { ja: "§e今日はもう受けています。明日また受けられます。§r", en: "§eAlready tried today. Try again tomorrow.§r" },
  tradeAlreadyOwned: { ja: "§aこのライセンスは取得済みです。§r", en: "§aYou already hold this license.§r" },
  laborStaffBtnVillage: { ja: "村からのクエスト\n村の依頼の掲示板", en: "Village Quests\nRequests from villages" },
  laborStaffBtnCompany: { ja: "会社からのクエスト\n会社の依頼の掲示板", en: "Company Quests\nRequests from companies" },
  laborBoardTitleUnqualified: { ja: "資格なしの求人", en: "Open Jobs (no license)" },
  laborBoardTitleLicensed: { ja: "資格が必要な求人", en: "Licensed Jobs" },
  laborBoardTitleVillage: { ja: "村からのクエスト", en: "Village Quests" },
  laborBoardTitleCompany: { ja: "会社からのクエスト", en: "Company Quests" },
  laborBoardEmptyVillage: {
    ja: "いまのところ、村からの依頼はありません。\n§7村の依頼は、登録された村に住民がいると、毎日掲示されます。",
    en: "There are no requests from villages right now.\n§7Registered villages with residents post requests every day."
  },
  villageBoardBody: {
    ja: (max, active) => `村への納品の依頼です。依頼は人ごと・日ごとに変わります。同時に受けられるのは ${max} 件まで(いま ${active} 件)。\n数量を決めて受注し、書見台の近くのチェストに入れて納品します。代金は村の資金から払われます。`,
    en: (max, active) => `Deliveries to villages. Requests differ per player and per day. You can hold up to ${max} quests at once (now ${active}).\nPick a quantity, then put the goods in a chest near the lectern to deliver. Villages pay from their own funds.`
  },
  villageBoardClaimed: {
    ja: (title, itemName, count, reward) => `§a[受注中]§r ${title}\n${itemName} x${count} / ${reward}E`,
    en: (title, itemName, count, reward) => `§a[Claimed]§r ${title}\n${itemName} x${count} / ${reward}E`
  },
  villageBoardSlot: {
    ja: (village, dist, itemName, taken, need, unit) => `${village}(${dist}m)\n${itemName} 受注済み ${taken}/${need} 個 ・ 1個 ${unit}E`,
    en: (village, dist, itemName, taken, need, unit) => `${village} (${dist}m)\n${itemName} ordered ${taken}/${need} - ${unit}E each`
  },
  villageBoardSlotFull: {
    ja: (village, dist, itemName, taken, need) => `§7${village}(${dist}m)\n${itemName} 受注済み ${taken}/${need} 個 ・ 村の倉庫はいっぱい§r`,
    en: (village, dist, itemName, taken, need) => `§7${village} (${dist}m)\n${itemName} ordered ${taken}/${need} - the village storehouse is full§r`
  },
  villageBoardEntry: {
    ja: (name, dist, open, total, free) => `${name}(${dist}m)\n受けられる依頼 ${open}/${total} 品目 ・ 村の空き資金 ${free}E`,
    en: (name, dist, open, total, free) => `${name} (${dist}m)\nOpen requests ${open}/${total} - free funds ${free}E`
  },
  companyBoardEntry: {
    ja: (name, dist, open, total, free) => `${name}(${dist}m)\n受けられる依頼 ${open}/${total} 品目 ・ 会社の空き資金 ${free}E`,
    en: (name, dist, open, total, free) => `${name} (${dist}m)\nOpen requests ${open}/${total} - free funds ${free}E`
  },
  villageScreenBody: {
    ja: (dist, cash, reserved, free, max, active) => `この村が、きょうあなたに出している依頼です(距離 ${dist}m)。品目も量も、人ごと・日ごとに変わります。\n村の資金: ${cash}E(受注で予約済み ${reserved}E → 新しく約束できるのは ${free}E)\n§7村の資金で払える数までしか受けられません。資金は週の締めに開発銀行機構から補充されます。\n同時に受けられるのは ${max} 件まで(いま ${active} 件)。`,
    en: (dist, cash, reserved, free, max, active) => `Requests this village has for you today (${dist}m away). Items and amounts differ per player and per day.\nVillage funds: ${cash}E (${reserved}E reserved by claimed orders -> ${free}E can still be promised)\n§7You can only take what the village can pay for. Funds are topped up by the development bank at the weekly close.\nYou can hold up to ${max} quests at once (now ${active}).`
  },
  companyScreenBody: {
    ja: (dist, cash, reserved, free, max, active) => `この会社の、きょうの依頼です(距離 ${dist}m)。\n会社の資金: ${cash}E(受注で予約済み ${reserved}E → 新しく約束できるのは ${free}E)\n§7依頼が残っていても、会社の資金で払える数までしか受けられません。\n同時に受けられるのは ${max} 件まで(いま ${active} 件)。`,
    en: (dist, cash, reserved, free, max, active) => `Today's requests of this company (${dist}m away).\nCompany funds: ${cash}E (${reserved}E reserved by claimed orders -> ${free}E can still be promised)\n§7Even if a request remains, you can only take what the company can pay for.\nYou can hold up to ${max} quests at once (now ${active}).`
  },
  villageSlotRow: {
    ja: (item, taken, need, unit, state) => `${item} 受注済み ${taken}/${need} 個 ・ 1個 ${unit}E\n${state}`,
    en: (item, taken, need, unit, state) => `${item} ordered ${taken}/${need} - ${unit}E each\n${state}`
  },
  villageGoneMsg: { ja: "§eこの依頼は、発注元が無くなった(解散など)ため納品できません。放棄して構いません。品物は取られていません。", en: "§eThis order can no longer be delivered because the issuer is gone. You may abandon it; no items were taken." },
  villageStateCan: { ja: (n) => `§a今 ${n} 個まで受けられます§r`, en: (n) => `§aYou can take up to ${n} now§r` },
  villageStateFull: { ja: "§7きょうの分は受注済み§r", en: "§7Today's share taken§r" },
  companyStateFull: { ja: "§7会社の倉庫はいっぱい§r", en: "§7Storehouse full§r" },
  villageStateNoFunds: { ja: "§e資金が足りず受けられません§r", en: "§eNot enough funds§r" },
  villageSlotFullMsg: { ja: "§eこの品は、きょうのあなたの分は受注済みです。明日また新しい依頼が出ます。", en: "§eYou have already taken today's share of this item. New requests appear tomorrow." },
  villageNoFundsMsg: { ja: "§e村の資金が足りず、これ以上は受けられません。", en: "§eThe village cannot afford more orders right now." },
  villageAlreadyMsg: { ja: "§eこの村のこの品は、きょう既に受けています。", en: "§eYou have already taken this order from this village today." },
  villageOrderTitle: { ja: (village, itemName) => `${village}: ${itemName}`, en: (village, itemName) => `${village}: ${itemName}` },
  villageClaimedMsg: {
    ja: (village, itemName, count, reward) => `§a受注しました: ${village} へ ${itemName} x${count}(報酬 ${reward} E)。今週中に納品してください。`,
    en: (village, itemName, count, reward) => `§aOrder taken: ${itemName} x${count} for ${village} (${reward} E). Deliver within this week.`
  },
  villageOrderBody: {
    ja: (title, itemName, count, reward, hint) => `${title}\n${itemName} を ${count} 個納品\n報酬: ${reward} E(村の資金から)\n\n${hint}`,
    en: (title, itemName, count, reward, hint) => `${title}\nDeliver ${count} x ${itemName}\nReward: ${reward} E (from the village's funds)\n\n${hint}`
  },
  villageDeliverSuccess: { ja: (village, wage) => `§a納品完了！ ${village} から +${wage} E`, en: (village, wage) => `§aDelivered! +${wage} E from ${village}` },
  villageDeliverShortMsg: {
    ja: (village, wage, short) => `§e納品しました。${village} の資金が足りず、+${wage} E のみ(不足 ${short} E)`,
    en: (village, wage, short) => `§eDelivered, but ${village} could only pay +${wage} E (short by ${short} E)`
  },
  laborBoardEmptyCompany: {
    ja: "いまのところ、会社からの依頼はありません。\n§7会社は、工場や在庫で足りない原料(金の原石・ダイヤ・糸)を、自動で依頼に出します。",
    en: "There are no requests from companies right now.\n§7Companies automatically request raw materials they are short of (raw gold, diamonds, string)."
  },
  companyBoardBody: {
    ja: (max, active) => `会社の工場・在庫で足りない原料の依頼です。同時に受けられるのは ${max} 件まで(いま ${active} 件)。\n数量を決めて受注し、書見台の近くのチェストに入れて納品します。代金は会社の資金から払われます。`,
    en: (max, active) => `Raw materials companies are short of. You can hold up to ${max} quests at once (now ${active}).\nPick a quantity, then put the goods in a chest near the lectern to deliver. Companies pay from their own funds.`
  },
  companyBoardSlotFull: {
    ja: (name, dist, itemName, taken, need) => `§7${name}(${dist}m)\n${itemName} 受注済み ${taken}/${need} 個 ・ 会社の倉庫はいっぱい§r`,
    en: (name, dist, itemName, taken, need) => `§7${name} (${dist}m)\n${itemName} ordered ${taken}/${need} - the company's storehouse is full§r`
  },
  companySlotFullMsg: { ja: "§e会社の倉庫はいっぱいです。別の会社を探してください。", en: "§eThat company's storehouse is full. Try another company." },
  companyNoFundsMsg: { ja: "§e会社の資金が足りず、これ以上は受けられません。", en: "§eThe company cannot afford more orders right now." },
  tutorialTitle: { ja: (done, total) => `導入クエスト (${done}/${total})`, en: (done, total) => `Introductory Quests (${done}/${total})` },
  tutorialLineDone: { ja: (title) => `§a✔ ${title}§r`, en: (title) => `§a✔ ${title}§r` },
  tutorialLineNow: { ja: (title) => `§e▶ ${title}§r`, en: (title) => `§e▶ ${title}§r` },
  tutorialLineLater: { ja: (title) => `§7・ ${title}§r`, en: (title) => `§7- ${title}§r` },
  tutorialBoardBody: {
    ja: (max) =>
      `掲示板には、求人(クエスト)が日替わりで並びます。\n\n・「資格なしの求人」「資格が必要な求人」には、毎日それぞれ決まった仕事が掲示されます。全員が同じ掲示を見ます。\n・仕事を選んで「受注する」を押すと受注中になります。同時に受けられるのは${max}件までで、受注は受けた週の終わりまで有効です。\n・受注中の仕事をもう一度選ぶと、「納品する」か「放棄する」を選べます。\n・報酬は口座に振り込まれます。銀行の「入出金履歴」で、どこから振り込まれたか確認できます。\n\n読んだら報告してください。`,
    en: (max) =>
      `The board lists new jobs (quests) every day.\n\n- "Open Jobs" and "Licensed Jobs" each post a set job per day. Everyone sees the same board.\n- Pick a job and press Claim to take it. You can hold up to ${max} at once, and a claim lasts until the end of the week.\n- Select a claimed job again to Deliver or Abandon it.\n- Pay goes into your account. The bank's Account History shows who paid you.\n\nReport in once you have read this.`
  },
  tutorialDeliveryBody: {
    ja: "実際に仕事を1件、納品してみましょう。\n\n1. 「資格なしの求人」から仕事を1つ受注します。\n2. 必要な品物を、書見台の近くのチェスト・樽・シュルカーボックスに入れます。\n3. その仕事をもう一度選んで「納品する」を押します。\n\n納品できたら、ここに戻って報告してください。",
    en: "Let's deliver a real job.\n\n1. Claim a job from \"Open Jobs\".\n2. Put the required items in a chest, barrel or shulker box near the lectern.\n3. Select the job again and press Deliver.\n\nOnce it is delivered, come back here and report."
  },
  tutorialLicenseBody: {
    ja: "最後に、資格と派遣のしくみです。\n\n・ネザー・水中・エンドの仕事は、その場所で実際に作業してライセンスを取ると受けられます。進み具合は、ロックされた求人を選ぶと見られます。\n・「オーナーズクラブ」では、近くの村人を履歴書に登録して、施設に派遣できます。派遣先には HRMHRM の施設のほか、会社の施設も並びます。\n・「村からのクエスト」「会社からのクエスト」は、今後のアップデートで依頼が掲示されます。\n\n読んだら報告してください。これで導入クエストは完了です。",
    en: "Finally, licenses and dispatch.\n\n- Nether, Underwater and End jobs unlock once you earn the license by actually working there. Select a locked job to see your progress.\n- At the Owner's Club you can register nearby villagers as resumes and dispatch them to facilities: HRMHRM's, and companies' too.\n- \"Village Quests\" and \"Company Quests\" will be posted in a future update.\n\nReport in once you have read this. That completes the introductory quests."
  },
  tutorialExShulkerBody: {
    ja: "ここからは取引所です。まず、品物の出し入れに使う「専用シュルカー」を登録します。\n\n1. シュルカーボックスを地面に置きます。\n2. 本を持って、そのシュルカーボックスを触ります。\n3. 「専用に登録する」を選びます(1人1つ)。\n\n登録したシュルカーは、あなただけが開けて、壊せず、爆発からも守られます。登録できたら、ここへ戻って報告してください。",
    en: "Now the Exchange. First, register a private shulker for moving goods in and out.\n\n1. Place a shulker box on the ground.\n2. Hold the book and use it on the shulker box.\n3. Choose to register it as yours (one per player).\n\nOnly you can open it, and it is protected from breaking and explosions. Once it is registered, come back here and report."
  },
  tutorialExListBody: {
    ja: "次は、取引所に出品します。\n\n1. 売りたい品物を、専用シュルカーに入れます。\n2. 紙を持って書見台を触ると、取引所が開きます。\n3. 「出荷」から専用シュルカーの品物を取り込みます。\n4. 取り込んだ品を、希望の単価で出品します(上限はHRMHRMの価格。手数料がかかります)。\n\n出品できたら、ここへ戻って報告してください。",
    en: "Next, list something on the Exchange.\n\n1. Put the goods you want to sell in your private shulker.\n2. Hold paper and use a lectern to open the Exchange.\n3. Under Shipping, pull the goods from your private shulker.\n4. List them at the unit price you want (capped at HRMHRM's price; a fee applies).\n\nOnce it is listed, come back here and report."
  },
  tutorialExReceiveBody: {
    ja: "取引所で、何か1つ買って受け取ってみましょう。\n\n1. 取引所で、買いたい品物を選びます。価格は安い順に、プレイヤーの出品 → NPC会社 → HRMHRM → システム出品の順に使われます。\n2. 数を決めて買います。品物は「入荷」に届きます。\n3. 「入荷を受け取る」で、専用シュルカーへ届けます。\n\n品物を受け取れたら、ここへ戻って報告してください。",
    en: "Let's buy something on the Exchange and receive it.\n\n1. Pick an item. Offers are used cheapest first, in this order: players, NPC companies, HRMHRM, then the system listing.\n2. Choose a quantity and buy. The goods arrive in your Inbox.\n3. Use Receive to deliver them to your private shulker.\n\nOnce you have received them, come back here and report."
  },
  tutorialCompanyGuideBody: {
    ja: "村と会社のしくみです。\n\n・村: 鐘に輝くイカスミを使うと村として登記できます。村の範囲にある職業ブロックで、手作業の生産をして取引所に出品します。村人の数は規模を表すだけです。\n・会社: ロードストーンに輝くイカスミを使うと会社を登記できます(名前は10文字まで、1人1社、登録料がかかります)。会社の口座に資金を入れ、村や会社の依頼・取引所を使って事業をします。\n・会社の口座は、銀行・取引所・クエストと同じエメラルドで動きます。\n\n登録料は口座の残高から払います。準備ができたら報告して、次のステップへ進みましょう。",
    en: "How villages and companies work.\n\n- Village: use a glow ink sac on a bell to register a village. It hand-crafts goods from the job blocks in its range and lists them on the Exchange. Villager count only shows size.\n- Company: use a glow ink sac on a lodestone to register a company (up to 10 characters, one per player, with a registration fee). Put funds in its account and run it through requests and the Exchange.\n- Company accounts run on the same emeralds as the bank, the Exchange and quests.\n\nThe registration fee is paid from your balance. When you are ready, report and move on."
  },
  tutorialCompanyFoundBody: {
    ja: "最後のステップです。会社を建てましょう。\n\n1. 輝くイカスミを1個用意します。\n2. ロードストーンを置いて、イカスミを持って触ります。\n3. 会社名(10文字まで)を決めて、登記します(登録料は残高から引かれます)。\n\n登記できたら、ここへ戻って報告してください。導入クエストはこれで終わりです。",
    en: "The last step: found a company.\n\n1. Get one glow ink sac.\n2. Place a lodestone and use the sac on it.\n3. Choose a company name (up to 10 characters) and register it (the fee is taken from your balance).\n\nOnce it is registered, come back here and report. That finishes the introductory quests."
  },
  laborStaffBtnBonus: { ja: (title) => `§a★ ${title}`, en: (title) => `§a★ ${title}` },
  bonusClaimBtn: { ja: "始める(受け取る)", en: "Start (receive)" },
  bonusVillageBody: {
    ja: "村と契約して、倉庫を建てましょう。\n\n1. まず、村の看板か書見台で、村の依頼(納品)を1つ受けて、納品してください。近くに村人の多い村があれば、すでに見つかっています。村の様子を知るための最初の仕事です。\n2. 納品したら、ここでインクを受け取れます。\n3. 鐘にインクを使うと契約が結ばれ、村の倉庫が建ち始めます(鐘の周り32m以内に村人が2人以上必要、インクは1つ消費します)。\n鐘の近くに平らな場所がなければ、骨ブロックを渡すので、平らに6x6で敷いてください。\n\n1村目用のインクをお渡しします。2村目からは、イカスミなどを用意してください。",
    en: "Sign a contract with a village and get its warehouse built.\n\n1. First, take one village request (a delivery) at a village sign or lectern and deliver it. If there is a village with many villagers nearby, it has already been found. This is your first job to get to know the village.\n2. After the delivery you can receive the ink here.\n3. Use ink on the bell to sign the contract and the village warehouse starts to be built (2 or more villagers within 32 m of the bell are needed; it uses up one ink).\nIf there is no flat place near the bell, you are given bone blocks to lay flat in a 6x6.\n\nYou get the ink for your first village. For the next villages, prepare ink sacs yourself."
  },
  bonusNeedVillageQuest: { ja: "§e先に、村の依頼(納品)を1つ納品してください。村の看板か書見台で受けられます", en: "§eFirst deliver one village request. You can take it at a village sign or lectern" },
  bonusBeeBody: {
    ja: "養蜂家のライセンスをお持ちですね。ハチミツとハニカムの出荷を、自分でも始めてみましょう。\n\n1. ミツバチのスポーンエッグでハチを出します。\n2. 花が近くにある所に、巣箱(または養蜂箱)を置きます。\n3. 蜂の巣が満タンになったら、ビンやハサミでハチミツ・ハニカムを集めます。\n4. 集めた品は、取引所に出品するか、掲示板の養蜂家の依頼で納品できます。\n\n※ハチは大切に。巣を壊すと怒ります。",
    en: "You hold a Beekeeper license. Let's start producing honey and honeycomb yourself.\n\n1. Use the bee spawn eggs to get your bees.\n2. Place a beehive or bee nest near flowers.\n3. When it is full, collect honey and honeycomb with a bottle or shears.\n4. List the goods on the Exchange, or deliver them to Beekeeper requests on the board.\n\nBe kind to the bees: breaking the hive makes them angry."
  },
  bonusDairyBody: {
    ja: "酪農のライセンスをお持ちですね。牛・豚・ニワトリを育てて、出荷を始めてみましょう。\n\n1. スポーンエッグで、牛・豚・ニワトリを出します。\n2. 柵で囲った牧場を作り、えさ(小麦・ニンジン・種)をあげて増やします。\n3. 卵・豚肉・牛肉が集まったら、取引所に出品するか、掲示板の酪農の依頼で納品できます。",
    en: "You hold a Dairy & Livestock license. Let's raise cows, pigs and chickens and start shipping.\n\n1. Use the spawn eggs to get your animals.\n2. Build a fenced pasture and breed them with feed (wheat, carrots, seeds).\n3. List the eggs, pork and beef on the Exchange, or deliver them to Dairy requests on the board."
  },
  tutorialRewardLine: { ja: (list) => `§b報酬: ${list}§r`, en: (list) => `§bReward: ${list}§r` },
  tutorialRewardGot: { ja: (list) => `§b報酬を受け取りました: ${list}`, en: (list) => `§bReward received: ${list}` },
  tutorialNotYetGeneric: { ja: "§cまだ確認できません。やることを済ませてから報告してください。", en: "§cNot confirmed yet. Finish the task, then report." },
  tutorialStepDoneMsg: { ja: (title) => `§a導入クエスト「${title}」を完了しました。`, en: (title) => `§aCompleted the introductory quest "${title}".` },
  tutorialAllDoneMsg: { ja: "§a導入クエストをすべて完了しました。会社の運営、おめでとうございます。", en: "§aYou finished all the introductory quests. Congratulations on your company." },
  tutorialNotYetMsg: { ja: "§cまだ納品が確認できません。仕事を1件、納品してから報告してください。", en: "§cNo delivery found yet. Deliver one job, then report." },

  // ---- 取引所 / Exchange ----
  exTitle: { ja: "取引所", en: "Exchange" },
  exMenuBody: {
    ja: (cash, credit) => `残高: ${cash}E\nカード利用可能額: ${credit}\n\n§7入荷・出荷には、登録した専用シュルカーが必要です。(本で専用シュルカーをタッチして登録)`,
    en: (cash, credit) => `Balance: ${cash}E\nCard available: ${credit}\n\n§7Receiving and shipping need a registered private shulker. (Tap a shulker with a book to register.)`
  },
  exBtnItems: { ja: "物品別リスト", en: "Browse by Item" },
  exEntityVillage: { ja: "[村]", en: "[Village]" },
  exEntityCompany: { ja: "[会社]", en: "[Company]" },
  coreJobsLine: {
    ja: (jobs, made) => `職業ブロック: ${jobs}\n先週の加工: ${made}(手工業。足りない原料は、納品か、取引所での買いで)`,
    en: (jobs, made) => `Job blocks: ${jobs}\nLast week's processing: ${made} (hand-craft scale; missing inputs come from deliveries or exchange purchases)`
  },
  exEntityNpc: { ja: "[NPC]", en: "[NPC]" },
  exBtnSearch: { ja: "品目を検索", en: "Search Items" },
  exSearchTitle: { ja: "品目を検索", en: "Search Items" },
  exSearchLabel: { ja: "品名の一部(ひらがな・カタカナ・英語どれでも)", en: "Part of the name (Japanese or English)" },
  exSearchHint: { ja: "例: ダイヤ / oak", en: "e.g. diamond / oak" },
  exSearchEmpty: { ja: "§c検索する語を入れてください。", en: "§cEnter a search word." },
  exSearchNone: { ja: (q) => `§c「${q}」に合う品目がありません。`, en: (q) => `§cNo items match "${q}".` },
  exSearchResultTitle: { ja: (q) => `検索: ${q}`, en: (q) => `Search: ${q}` },
  exSearchResultBody: { ja: (n) => `${n}件(多い時は上位40件まで)。選ぶと品目のページへ進みます。`, en: (n) => `${n} result(s) (top 40 shown). Select one to open its page.` },
  exSearchAgain: { ja: "もう一度検索する", en: "Search Again" },
  exBtnShip: { ja: "出荷一覧", en: "Outgoing (Ship)" },
  exBtnInboxN: { ja: (n) => `入荷一覧${n > 0 ? ` (${n}件)` : ""}`, en: (n) => `Incoming${n > 0 ? ` (${n})` : ""}` },
  exBtnBargain: { ja: "本日のオススメコーナー", en: "Today's Picks" },
  exBtnCustomer: { ja: "カスタマーサービス", en: "Customer Service" },
  exBtnLegal: { ja: "リーガルサービス", en: "Legal Service" },
  exCustomerBody: { ja: "プライム会員・カード・表示の設定です。", en: "Prime membership, card and display settings." },
  exBtnDisplay: { ja: "表示設定 (個人)", en: "Display Settings (personal)" },
  dsTitle: { ja: "表示設定", en: "Display Settings" },
  dsBody: { ja: "あなた個人の設定です。サーバーの相場設定は変わりません。", en: "Personal settings only. Server market settings are unchanged." },
  dsHint: { ja: "視線ガイド (青字のヒント)", en: "Look-at hints (blue text)" },
  dsProgress: { ja: "建築・整地の進捗バー", en: "Build / grading progress bar" },
  dsGuide: { ja: "チャットの使い方案内 ([BMH] 骨ブロックの案内など)", en: "Chat usage guide ([BMH] bone-block tips etc.)" },
  dsRot: { ja: "腐敗の通知", en: "Spoilage notices" },
  dsSaved: { ja: "表示設定を保存しました", en: "Display settings saved" },
  exBtnPrime: { ja: "プライム会員", en: "Prime Membership" },
  exBtnCard: { ja: "カード管理", en: "Card Management" },
  exCatTitle: { ja: "物品別リスト", en: "Browse by Item" },
  exCatBody: { ja: "選んでください。", en: "Choose one." },
  exGroupBody: { ja: "小分類を選んでください。", en: "Choose a subcategory." },
  exGroupLine: { ja: (name, n) => `${name}\n§0${n}品目§r`, en: (name, n) => `${name}\n§0${n} items§r` },
  exMarkDays: { ja: (n) => `§6[腐る:${n}日]§r`, en: (n) => `§6[Spoils: ${n}d]§r` },
  exMarkNever: { ja: "§a[腐らない]§r", en: "§a[No spoil]§r" },
  exMarkBulk: { ja: "§b[バルク]§r", en: "§b[Bulk]§r" },
  exRareBooksBtn: { ja: "エンチャント本の直接販売(HRMHRM)", en: "Enchanted Books (HRMHRM direct)" },
  exItemLineNone: { ja: (name) => `${name}\n§0出品 0件§r`, en: (name) => `${name}\n§00 listings§r` },
  exNoOffersFirst: { ja: "出品はありません。あなたが最初の出品者です。", en: "No listings yet. You can be the first seller." },
  exBtnListThis: { ja: "出品する(出荷一覧へ)", en: "Sell (go to Outgoing)" },
  exItemLineMarket: { ja: (name, price, count) => `${name}\n§0相場 ${price}E${count > 0 ? ` / 出品 ${count}件` : ""}§r`, en: (name, price, count) => `${name}\n§0Market ${price}E${count > 0 ? ` / ${count} listings` : ""}§r` },
  exOfferLineMarket: { ja: (price, lot) => `相場(システム): ${price}E × 無制限${lot > 1 ? `(${lot}個単位)` : ""}`, en: (price, lot) => `Market (system): ${price}E x unlimited${lot > 1 ? ` (lots of ${lot})` : ""}` },
  exBtnReturnShulker: { ja: "専用シュルカーへ戻す", en: "Return to private shulker" },
  exPoolItemBodyNoMarket: { ja: (name, have) => `${name}\nプールにある数: ${have}個\n§7いまは相場がなく、売るには出品します。専用シュルカーへ戻すこともできます。`, en: (name, have) => `${name}\nIn pool: ${have}\n§7There is no market price for this item right now; list it to sell. You can also return it to your private shulker.` },
  exReturnDone: { ja: (name, n) => `§a${name} を ${n} 個、専用シュルカーへ戻しました。`, en: (name, n) => `§aReturned ${n} x ${name} to your private shulker.` },
  exReturnPartial: { ja: (n) => `§e${n} 個は専用シュルカーに入りきらず、プールに残っています。`, en: (n) => `§e${n} did not fit in your private shulker and stayed in the pool.` },
  exReturnNotInPool: { ja: "§cプールにその数がありません。", en: "§cThe pool does not hold that many." },
  exBtnSellMarket: { ja: "相場で売る(プールの品)", en: "Sell at Market (from pool)" },
  exBtnListThis2: { ja: "出品する", en: "List for Sale" },
  exPoolItemBody: { ja: (name, n, price) => `${name} × ${n}(プール)\n相場 ${price}E`, en: (name, n, price) => `${name} x ${n} (pool)\nMarket ${price}E` },
  exSellMarketTitle: { ja: (name, price) => `${name} を相場で売る(${price}E)`, en: (name, price) => `Sell ${name} at market (${price}E)` },
  exSellMarketLot: { ja: (lot) => `§cこの品は、シュルカー1箱(${lot}個)単位でだけ相場で売れます。`, en: (lot) => `§cThis item sells at market only in lots of ${lot}.` },
  exSellMarketNoPool: { ja: "§cプールに品がありません。出荷一覧で専用シュルカーから取り込んでください。", en: "§cYour pool is empty. Pull items from your private shulker in Outgoing." },
  exSellMarketDone: { ja: (name, qty, price, total) => `§b${name} × ${qty} を相場で売りました。(${price}E × ${qty} = +${total}E)`, en: (name, qty, price, total) => `§bSold ${name} x ${qty} at market. (${price}E x ${qty} = +${total}E)` },
  exSellMarketFailed: { ja: "§c相場で売れませんでした。", en: "§cCould not sell at market." },
  exBtnFresh: { ja: "生鮮市場(GLB建て)", en: "Fresh Market (GLB)" },
  // ギフトカード(取引所の無形販売所)
  gcTitle: { ja: "無形販売所: ギフトカード", en: "Intangibles: Gift Cards" },
  gcBody: {
    ja: (honey) => `ほかのワールドへハニカムを送るためのカード。ハニカムを払ってカードを発行し、カードの文字列を相手のワールドで引き換える。\n1枚のカードは、1つのワールドで1回だけ使える。発行したこのワールドでは使えない。\nカードの文字列は、他人に見せないこと(分かれば誰でも使える)。\n\nいまのハニカム: ${honey}`,
    en: (honey) => `A card for sending Honeycomb to another world. Pay Honeycomb to issue a card, then redeem its text in the other world.\nOne card works once per world, and not in the world that issued it.\nDo not show the card text to anyone (whoever knows it can use it).\n\nYour Honeycomb: ${honey}`
  },
  gcBtnBuy: { ja: "ギフトカードを買う(発行)", en: "Buy a gift card (issue)" },
  gcBtnRedeem: { ja: "ギフトカードを使う(引き換え)", en: "Use a gift card (redeem)" },
  gcBuyTitle: { ja: "ギフトカードを買う", en: "Buy a gift card" },
  gcBuyLabel: { ja: (have) => `金額(ハニカム。いま ${have})`, en: (have) => `Amount (Honeycomb; you have ${have})` },
  gcBuyShort: { ja: "§cハニカムが足りません。", en: "§cNot enough Honeycomb." },
  gcBuyBad: { ja: (max) => `§c金額は 1〜${max} の整数で入れてください。`, en: (max) => `§cEnter a whole number from 1 to ${max}.` },
  gcBuyDone: { ja: (n) => `§a${n} ハニカムのギフトカードを発行しました。次の画面の文字列を、控えてください。`, en: (n) => `§aIssued a ${n} Honeycomb gift card. Copy the text on the next screen.` },
  gcCardTitle: { ja: "ギフトカード", en: "Gift card" },
  gcCardLabel: { ja: (pretty) => `カードの文字列(コピーするか、書き写して、相手のワールドで引き換える)\n書き写す時の見た目: ${pretty}`, en: (pretty) => `Card text (copy it, or write it down, and redeem it in the other world)\nTo write down: ${pretty}` },
  gcBtnHistory: { ja: "発行したカードを見る", en: "My issued cards" },
  gcHistoryTitle: { ja: "発行したカード", en: "Issued cards" },
  gcHistoryBody: { ja: "新しい順に20枚まで。カードは、相手のワールドで1回だけ使えます。人に見せないでください。", en: "Latest 20, newest first. Each card works once in another world. Do not show it to anyone." },
  gcHistoryNone: { ja: "まだ発行していません。", en: "None issued yet." },
  gcHistoryLine: { ja: (day, card) => `§7${day}日目§r  ${card}`, en: (day, card) => `§7Day ${day}§r  ${card}` },
  gcRedeemTitle: { ja: "ギフトカードを使う", en: "Use a gift card" },
  gcRedeemLabel: { ja: "カードの文字列", en: "Card text" },
  gcRedeemDone: { ja: (n, name) => `§a${n} ハニカムを受け取りました(${name} さんのカード)。`, en: (n, name) => `§aReceived ${n} Honeycomb (card from ${name}).` },
  gcRedeemUsed: { ja: "§eこのカードは、このワールドでは使用済みです。", en: "§eThis card has already been used in this world." },
  gcRedeemOff: { ja: "§eこのワールドでは、ギフトカードの引き換えを受け付けていません。", en: "§eThis world does not accept gift card redemption." },
  gcRedeemInvalid: { ja: (left) => `§cカードの番号が合いません。書き写しを確かめてください。(あと${left}回までは続けて試せます)`, en: (left) => `§cThe card number does not match. Check what you copied. (${left} more tries before a lock)` },
  gcRedeemInvalidLock: { ja: "§c番号が合わない入力が続いたため、しばらく引き換えを止めます。", en: "§cToo many mismatched numbers. Redemption is paused for a while." },
  gcRedeemLocked: { ja: (min) => `§e引き換えは、あと約${min}分お待ちください。`, en: (min) => `§eRedemption is paused. Try again in about ${min} min.` },
  gcRedeemBad: { ja: "§cカードの文字列を読めませんでした。(名前#9桁の番号:金額)", en: "§cCould not read the card text. (name#9-digit-number:amount)" },
  exCatIntangible: { ja: "無形販売所 (ギフトカード)", en: "Intangibles (Gift Cards)" },
  exItemLine: { ja: (name, price, qty, count) => `${name}\n§0最安 ${price}E (在庫 ${qty} / 出品 ${count}件)§r`, en: (name, price, qty, count) => `${name}\n§0From ${price}E (${qty} in stock / ${count} listings)§r` },
  exNoItems: { ja: "出品中の品がありません。", en: "Nothing is listed here." },
  exRareGearBtn: { ja: "防具・本などの直接販売(HRMHRM)", en: "Gear & Books (HRMHRM direct)" },
  exOfferTitle: { ja: (name) => name, en: (name) => name },
  exOfferBody: {
    ja: (cash, lines, marks) => `残高: ${cash}E${marks}\n§7最安値の出品から選ばれます。§r\n\n${lines}`,
    en: (cash, lines, marks) => `Balance: ${cash}E${marks}\n§7Cheapest offers are used first.§r\n\n${lines}`
  },
  exOfferLine: { ja: (who, qty, price) => `${who}: ${price}E × ${qty}`, en: (who, qty, price) => `${who}: ${price}E x ${qty}` },
  exTrendLine: {
    ja: (spark, last, change) => `§7直近7日の取引§r ${spark}  平均 ${last}E ${change}`,
    en: (spark, last, change) => `§7Last 7 days§r ${spark}  avg ${last}E ${change}`
  },
  exTrendNone: { ja: "§7直近7日の取引: なし§r", en: "§7Last 7 days: no trades§r" },
  exOfferMore: { ja: (n) => `…ほか ${n}件`, en: (n) => `...and ${n} more` },
  exBtnBuy: { ja: "購入画面へ", en: "Buy" },
  exBuyTitle: { ja: (name) => `${name} を買う`, en: (name) => `Buy ${name}` },
  exBuyConfirmBody: {
    ja: (name, qty, total, cash, fromCard) => `${name} × ${qty}\n合計 ${total}E\n残高 ${cash}E${fromCard > 0 ? `\n§eカード(リボ)払い ${fromCard}E` : ""}`,
    en: (name, qty, total, cash, fromCard) => `${name} x ${qty}\nTotal ${total}E\nBalance ${cash}E${fromCard > 0 ? `\n§eCard (revolving) ${fromCard}E` : ""}`
  },
  exBtnConfirmBuy: { ja: "購入する", en: "Purchase" },
  exBuyDone: { ja: (name, qty, total, fromCard) => `§a${name} × ${qty} を購入しました。(${total}E${fromCard > 0 ? ` / うちカード${fromCard}E` : ""})`, en: (name, qty, total, fromCard) => `§aBought ${name} x ${qty}. (${total}E${fromCard > 0 ? `, ${fromCard}E on card` : ""})` },
  exBuyNoStock: { ja: (n) => `§c在庫が足りません。(買えるのは ${n} 個まで)`, en: (n) => `§cNot enough stock. (Up to ${n} available)` },
  exBuyNoCash: { ja: "§c残高が足りません。出品者への支払いは、カードでは払えません。", en: "§cNot enough balance. Payments to players cannot go on the card." },
  exBuyNoCard: { ja: "§c残高が足りず、カードも未発行です。", en: "§cNot enough balance, and no card on file." },
  exBuySuspended: { ja: "§cカードが利用停止中です。", en: "§cYour card is suspended." },
  exBuyCreditLimit: { ja: "§c利用限度額を超えています。", en: "§cExceeds your credit limit." },
  exBuyFailed: { ja: "§c購入できませんでした。", en: "§cCould not purchase." },
  exDelivered: { ja: (n) => `§a専用シュルカーに ${n} 個届きました。`, en: (n) => `§a${n} item(s) delivered to your private shulker.` },
  exDeliverPartial: { ja: (n) => `§e専用シュルカーがいっぱいで、${n} 個は入荷一覧に残っています。`, en: (n) => `§eYour shulker is full; ${n} item(s) remain in Incoming.` },
  exDeliverNoBinding: { ja: "§e専用シュルカーが未登録のため、入荷一覧で待っています。(本でシュルカーをタッチして登録)", en: "§eNo private shulker registered; items wait in Incoming. (Tap a shulker with a book to register.)" },
  exDeliverUnloaded: { ja: "§e専用シュルカーのある場所が読み込まれていないため、入荷一覧で待っています。", en: "§eYour shulker's chunk is not loaded; items wait in Incoming." },
  exInboxTitle: { ja: "入荷一覧", en: "Incoming" },
  exInboxBody: { ja: (lines) => `届く待ちの品です。\n\n${lines}`, en: (lines) => `Items waiting for delivery.\n\n${lines}` },
  exInboxEmpty: { ja: "届く待ちの品はありません。", en: "Nothing is waiting for delivery." },
  exBtnDeliver: { ja: "専用シュルカーへ届ける", en: "Deliver to Private Shulker" },
  exShipTitle: { ja: "出荷一覧", en: "Outgoing" },
  exShipBody: {
    ja: (pool, listings, rate) => `取引所プール: ${pool}品目 / 出品中: ${listings}件\n§7プールに入れた品を、値段を付けて出品します。出品時に輸送費(出品額の${Math.round(rate * 100)}%)がかかり、取り下げても戻りません。§r`,
    en: (pool, listings, rate) => `Exchange pool: ${pool} item type(s) / Listings: ${listings}\n§7Put goods in the pool, then list them at your price. A freight fee (${Math.round(rate * 100)}%) applies when listing and is not refunded.§r`
  },
  exBtnPull: { ja: "専用シュルカーから取り込む", en: "Pull from Private Shulker" },
  exBtnPool: { ja: "プールの品を出品する", en: "List Items from Pool" },
  exBtnMine: { ja: "自分の出品", en: "My Listings" },
  exPullBody: { ja: "取り込む品を選んでください。(名前や傷みのある品は取り込めません)", en: "Choose an item to pull. (Renamed or damaged items cannot be pulled.)" },
  exPullStale: { ja: (lines) => `§c鮮度が足りないため受け付けられません(80%以上が必要):§r\n${lines}`, en: (lines) => `§cNot accepted: not fresh enough (80% or more is required):§r\n${lines}` },
  exPullStaleDone: { ja: (name, n) => `§c${name} × ${n} は、鮮度が足りないため受け付けられません(80%以上が必要)。シュルカーに残っています。`, en: (name, n) => `§c${name} x ${n} not accepted: not fresh enough (80% or more is required). It stays in the shulker.` },
  exPullEmpty: { ja: "取り込める品が専用シュルカーにありません。", en: "No pullable items in your private shulker." },
  exPullDone: { ja: (name, n) => `§a${name} × ${n} を取引所プールへ取り込みました。`, en: (name, n) => `§aMoved ${name} x ${n} into the exchange pool.` },
  exPullNoBinding: { ja: "§c専用シュルカーが未登録です。本でシュルカーをタッチして登録してください。", en: "§cNo private shulker registered. Tap a shulker with a book." },
  exPullUnloaded: { ja: "§c専用シュルカーのある場所が読み込まれていません。近くへ行ってください。", en: "§cYour shulker's chunk is not loaded. Go near it." },
  exPoolBody: { ja: "出品する品を選んでください。", en: "Choose an item to list." },
  exPoolEmpty: { ja: "プールに品がありません。先に取り込んでください。", en: "The pool is empty. Pull items first." },
  exPoolLine: { ja: (name, n) => `${name}\n§0プール ${n}個§r`, en: (name, n) => `${name}\n§0${n} in pool§r` },
  exListTitle: { ja: (name) => `${name} を出品`, en: (name) => `List ${name}` },
  exListQtyLabel: { ja: (max) => `数量(最大 ${max})`, en: (max) => `Quantity (max ${max})` },
  exListPriceLabel: { ja: (cap) => `1個の値段(E・上限 ${cap}E)`, en: (cap) => `Unit price (E, max ${cap}E)` },
  exListInvalid: { ja: "§c数量か値段が正しくありません。", en: "§cInvalid quantity or price." },
  exListConfirmBody: { ja: (name, qty, price, fee) => `${name} × ${qty}\n1個 ${price}E / 輸送費 ${fee}E(戻りません)`, en: (name, qty, price, fee) => `${name} x ${qty}\n${price}E each / freight ${fee}E (non-refundable)` },
  exBtnConfirmList: { ja: "出品する", en: "List" },
  exListDone: { ja: (name, qty, price, fee) => `§a${name} × ${qty} を ${price}E で出品しました。(輸送費 ${fee}E)`, en: (name, qty, price, fee) => `§aListed ${name} x ${qty} at ${price}E. (Freight ${fee}E)` },
  exListHigh: { ja: (cap) => `§c値段が高すぎます。上限は ${cap}E です。`, en: (cap) => `§cPrice too high. Max is ${cap}E.` },
  exListNoPool: { ja: "§cプールの数が足りません。", en: "§cNot enough in the pool." },
  exListTooMany: { ja: "§c出品できる件数の上限です。", en: "§cYou have reached the listing limit." },
  exListBoardFull: { ja: "§cこの品の出品棚がいっぱいです。", en: "§cThe board for this item is full." },
  exListNoCash: { ja: (fee) => `§c輸送費 ${fee}E が払えません。`, en: (fee) => `§cCannot pay the ${fee}E freight fee.` },
  exMineTitle: { ja: "自分の出品", en: "My Listings" },
  exMineEmpty: { ja: "出品中の品はありません。", en: "You have nothing listed." },
  exMineLine: { ja: (name, qty, price, left) => `${name} × ${qty} (${price}E)\n§0あと${left}日で期限§r`, en: (name, qty, price, left) => `${name} x ${qty} (${price}E)\n§0${left} day(s) left§r` },
  exCancelBody: { ja: (name, qty, price) => `${name} × ${qty} (${price}E) を取り下げますか?\n残りの品はプールへ戻ります。輸送費は戻りません。`, en: (name, qty, price) => `Withdraw ${name} x ${qty} (${price}E)?\nGoods return to the pool. Freight is not refunded.` },
  exBtnCancelListing: { ja: "取り下げる", en: "Withdraw" },
  exCancelDone: { ja: (name, n) => `§a${name} × ${n} をプールへ戻しました。`, en: (name, n) => `§aReturned ${name} x ${n} to the pool.` },
  exCancelFailed: { ja: "§c取り下げられませんでした。(すでに売れた可能性があります)", en: "§cCould not withdraw. (It may have sold.)" }
};
