import { tr } from "../common/bi.js";
import { scaleEInt } from "./price-level.js";
import { getLoanRate, getLenderRate, getRepayProbability } from "./rates.js";
import { creditEmeralds, debitEmeralds, FLOW } from "./ledger.js";
import { world } from "@minecraft/server";
import { getAccount, getTotalNetWorth } from "./bank.js";
import { getPolicyParam } from "./policy.js";
import { getLoans, saveLoans, getLends, saveLends, totalLoanBalance, totalLentPrincipal, loanSplit, nextLoanId } from "./loan-store.js";
import { adjustCredit, getCreditScore, recordOverdue, clearOverdue } from "./credit.js";

// ==========================================
// ローン制度 / Loan System (借入・融資)
// 借入・融資ともに5段階の金額から選ぶ。難易度が高い(=高額)ほど
// 必要な信用スコアが上がり、金利も上がる。
// 借りる件数・貸す件数に決まった枠は無い(0.7.0)。資産に応じた余力(borrowLimit / lendLimit)の範囲で、何件でも持てる。
// ==========================================
export const LOAN_TIERS = [
  { amount: 25, difficulty: 1 },
  { amount: 100, difficulty: 2 },
  { amount: 250, difficulty: 3 },
  { amount: 500, difficulty: 4 },
  { amount: 1000, difficulty: 5 }
];

// 審査に必要な最低スコア（難易度1〜5に対応）
export function requiredScore(difficulty) {
  return 380 + difficulty * 40; // 難易度1:420 〜 難易度5:580
}

// 難易度・スコアから週利を算出(rates.js。政策金利+上乗せ。スコアが高いほど優遇)。
function weeklyInterestRate(difficulty, score) {
  return getLoanRate(difficulty, score);
}

// 難易度に応じた返済期間(週)
export function termWeeks(difficulty) {
  return 4 + difficulty * 2; // 6〜14週
}

// ---------- 資産に応じた余力 ----------
// 借りられる額 = (借り手の純資産(口座・外貨・株) − 借入の残高の合計) × loan_borrow_asset_ratio。複数の借入があれば、合計で数える。
// 貸せる額     = (貸し手の資産(純資産 + 貸している元本)) × loan_lend_asset_ratio − 貸している元本の合計。全財産を貸し込めない。
export function playerAssets(player) {
  return Math.max(0, getTotalNetWorth(player) - totalLoanBalance(player));
}
export const borrowLimit = (player) => Math.floor(playerAssets(player) * getPolicyParam("loan_borrow_asset_ratio"));
export function lendLimit(player) {
  const lent = totalLentPrincipal(player);
  return Math.max(0, Math.floor((getTotalNetWorth(player) + lent) * getPolicyParam("loan_lend_asset_ratio")) - lent);
}
// 返済が遅れている借入がある間は、新しく借りられない
export const hasOverdueLoan = (player) => getLoans(player).some((l) => (l.overdue ?? 0) > 0);

// ---------- p2pローンへの接続(loan-market.js が登録する。循環importを避けるため) ----------
// 借り手の借入に lender(貸し手のID)が入っているローンは、返済が銀行ではなく貸し手へ届く。
let p2p = null;
export function registerP2pHooks(h) { p2p = h; }
const repayFlow = (l) => (l.lender ? FLOW.P2P_REPAY : FLOW.LOAN_REPAID);
function payLender(player, l, amount, weeksLeft) {
  if (l.lender && p2p) p2p.pay(l.lender, player.name, amount, weeksLeft, l.lid);
}

// ---------- 借入 (プレイヤー→銀行) ----------
export function hasActiveLoan(player) {
  return getLoans(player).length > 0;
}

// tierIndex(0-4)の融資枠に申し込む。承認可否と条件をまとめて返す。
// 最初の1件は信用スコアだけで審査する(資産のない新規プレイヤーも借りられる)。2件目からは、資産に応じた余力の範囲まで。
export function applyForLoan(player, tierIndex) {
  const tier = LOAN_TIERS[tierIndex];
  const score = getCreditScore(player);
  const need = requiredScore(tier.difficulty);

  if (hasOverdueLoan(player)) return { approved: false, reason: "overdue" };
  if (score < need) {
    return { approved: false, reason: "score_too_low", need, score };
  }
  const amount = scaleEInt(tier.amount); // 契約時の名目額(ベース×掛率)で確定。後からインフレしても借入額は変わらない
  if (hasActiveLoan(player)) {
    const limit = borrowLimit(player);
    if (amount > limit) return { approved: false, reason: "over_limit", limit };
  }

  const rate = weeklyInterestRate(tier.difficulty, score);
  const weeks = termWeeks(tier.difficulty);
  const totalDue = Math.round(amount * (1 + rate * weeks));
  const weeklyPayment = Math.ceil(totalDue / weeks);

  creditEmeralds(player, amount, FLOW.LOAN_DISBURSED);
  const loans = getLoans(player);
  loans.push({ id: nextLoanId(loans), balance: totalDue, weekly: weeklyPayment, weeksLeft: weeks, principalLeft: amount, overdue: 0 });
  saveLoans(player, loans);
  player.setDynamicProperty("cr_loan_count", (player.getDynamicProperty("cr_loan_count") ?? 0) + 1);
  clearOverdue(player);

  return { approved: true, amount, rate, weeks, weeklyPayment, totalDue };
}

// 個人間ローンの借り手側の記録を足す(loan-market.js から)。件数も数える。
export function addP2pLoan(player, { amount, totalDue, weekly, weeks, lender, lenderName, lid }) {
  const loans = getLoans(player);
  loans.push({ id: nextLoanId(loans), balance: totalDue, weekly, weeksLeft: weeks, principalLeft: amount, lender, lenderName, lid, overdue: 0 });
  saveLoans(player, loans);
  player.setDynamicProperty("cr_loan_count", (player.getDynamicProperty("cr_loan_count") ?? 0) + 1);
  clearOverdue(player);
}

// 週次の自動引き落とし。すべてのオンラインプレイヤーに対して呼ぶ。借入は1件ずつ、古い順に引き落とす。
export function applyLoanBilling() {
  for (const player of world.getPlayers()) {
    if (p2p?.tick) p2p.tick(player); // 期間+猶予を過ぎた個人間の貸付は貸し倒れで閉じる
    // 融資中(貸し手側)のポジションも同じ週次サイクルで満期を進める
    for (const result of tickLendingWeek(player)) {
      if (result.success) {
        player.sendMessage(tr(player, `§a[融資] ${result.name}が完済しました。元本+利子 ${result.totalReturn}E を受け取りました。`, `§a[Lending] ${result.name} was repaid in full. You received principal + interest ${result.totalReturn}E.`));
      } else {
        player.sendMessage(tr(player, `§c[融資] ${result.name}がデフォルトしました。回収できたのは ${result.partial}E のみです。`, `§c[Lending] ${result.name} defaulted. Only ${result.partial}E was recovered.`));
      }
    }

    const ids = getLoans(player).map((l) => l.id);
    for (const id of ids) {
      const arr = getLoans(player);
      const l = arr.find((x) => x.id === id);
      if (!l) continue;
      const pay = Math.min(l.weekly, l.balance);
      if (getAccount(player).emeralds >= pay) {
        debitEmeralds(player, pay, repayFlow(l));
        const { principal } = loanSplit(l); // 引き落とし前の元本の残り
        const principalPaid = l.balance > 0 ? Math.round(pay * (principal / l.balance)) : 0;
        l.principalLeft = Math.max(0, principal - principalPaid);
        l.balance -= pay;
        l.weeksLeft = Math.max(0, l.weeksLeft - 1);
        l.overdue = 0;
        saveLoans(player, arr);
        payLender(player, l, pay, l.weeksLeft);
        player.sendMessage(tr(player, `§a[ローン] 今週分 ${pay}E を返済しました。残高: ${Math.max(0, l.balance)}E`, `§a[Loan] Paid this week's ${pay}E. Balance: ${Math.max(0, l.balance)}E`));
        if (l.balance <= 0 || l.weeksLeft <= 0) finishLoan(player, l, l.balance <= 0);
      } else {
        l.overdue = (l.overdue ?? 0) + 1;
        saveLoans(player, arr);
        player.sendMessage(tr(player, `§c[ローン] 残高不足で返済できませんでした。信用情報に延滞が記録されました。`, `§c[Loan] Could not repay: insufficient balance. An overdue mark was recorded on your credit record.`));
        recordOverdue(player);
        if (l.overdue >= 4) defaultLoan(player, l);
      }
    }
    if (!hasOverdueLoan(player)) clearOverdue(player);
  }
}

// 借入残高を「元本」と「利息」に分けて返す(全借入の合計)。loan を渡せばその1件。
// 元本の記録が無い(古い版で組んだ)ローンは、残高の全額を元本として扱う(getLoans が移行時にそうしている)。
export function getLoanSplit(player, loan = null) {
  if (loan) return loanSplit(loan);
  return getLoans(player).reduce((a, l) => {
    const s = loanSplit(l);
    return { balance: a.balance + s.balance, principal: a.principal + s.principal, interest: a.interest + s.interest };
  }, { balance: 0, principal: 0, interest: 0 });
}

// 繰上返済(週次の引き落としを待たずに今返す)。loanId で借入を選ぶ(省略すると最も古い1件)。
//   includeInterest=false … 借りた分(元本)だけ返す。残った利息は従来どおり週次で払っていく。
//   includeInterest=true  … 利息もまとめて全額返して完済する。
// 現金が足りなければ何も動かさず、不足額を返す。
export function repayLoanEarly(player, includeInterest, loanId = null) {
  const loans = getLoans(player);
  const l = loanId === null ? loans[0] : loans.find((x) => x.id === loanId);
  if (!l) return { ok: false, reason: "no_loan" };
  const { balance, principal } = loanSplit(l);
  const pay = includeInterest ? balance : principal;
  if (pay <= 0) return { ok: false, reason: "nothing_to_pay" };

  const acc = getAccount(player);
  if (acc.emeralds < pay) return { ok: false, reason: "insufficient_funds", need: pay, shortage: pay - acc.emeralds };

  debitEmeralds(player, pay, repayFlow(l));
  payLender(player, l, pay, l.weeksLeft ?? 0);
  const newBalance = balance - pay;
  if (newBalance <= 0) {
    finishLoan(player, l, true);
    return { ok: true, paid: pay, closed: true, balance: 0 };
  }

  // 元本だけ返した場合: 残るのは利息のみ。残り週数で割り直して週額を下げる。
  const weeksLeft = Math.max(1, l.weeksLeft ?? 1);
  l.balance = newBalance;
  l.principalLeft = 0;
  l.weekly = Math.ceil(newBalance / weeksLeft);
  saveLoans(player, loans);
  return { ok: true, paid: pay, closed: false, balance: newBalance };
}

function finishLoan(player, l, paidOff) {
  if (l.lender && p2p) p2p.close(l.lender, player.name, paidOff, l.lid);
  saveLoans(player, getLoans(player).filter((x) => x.id !== l.id));
  if (!hasOverdueLoan(player)) clearOverdue(player);
  if (paidOff) {
    if (l.lender) {
      // 個人間のローンは、完済しても信用スコアは上がらない(自分のサブ垢との貸し借りでスコアを水増しできないように)
      player.sendMessage(tr(player, `§a[ローン] 完済しました。(個人間のローンは信用スコアに加点されません)`, `§a[Loan] Paid off. (Loans between players do not raise your credit score)`));
    } else {
      player.setDynamicProperty("cr_loan_paid_count", (player.getDynamicProperty("cr_loan_paid_count") ?? 0) + 1);
      adjustCredit(player, "loanPaidOff");
      player.sendMessage(tr(player, `§a[ローン] 完済しました！信用情報が改善しました。`, `§a[Loan] Paid off! Your credit record improved.`));
    }
  }
}

function defaultLoan(player, l) {
  player.setDynamicProperty("cr_default", true);
  adjustCredit(player, "default");
  finishLoan(player, l, false);
  player.sendMessage(tr(player, `§4§l[債務不履行]§r §c長期延滞によりローンが強制的に打ち切られました。`, `§4§l[Default]§r §c The loan was forcibly terminated because of long-term arrears.`));
}

// ---------- 融資 (プレイヤー→NPC借り手) ----------
const BORROWER_NAMES_JA = ["カメ吉", "ウサ子", "ヒツジ丸", "ブタ助", "ネコ美"];

export function generateBorrowerCandidates() {
  const candidates = [];
  for (let i = 0; i < 5; i++) {
    const tier = LOAN_TIERS[Math.floor(Math.random() * LOAN_TIERS.length)];
    const score = 350 + Math.floor(Math.random() * 450); // 350〜800のランダム信用力
    const weeks = termWeeks(tier.difficulty);
    // スコアが高いほど返済確率が上がる(0.80〜0.99)。貸し手の金利は、貸し倒れの見込みを織り込んで決まる(rates.js)
    const repayProbability = getRepayProbability(score);
    const rate = getLenderRate(repayProbability, weeks);
    candidates.push({
      name: BORROWER_NAMES_JA[i],
      amount: scaleEInt(tier.amount),
      weeks,
      rate,
      score,
      repayProbability
    });
  }
  return candidates;
}

export function hasActiveLending(player) {
  return getLends(player).length > 0;
}

// 窓口の融資希望者(NPC)に貸す。貸している件数に枠は無い。貸せる額(lendLimit)の範囲まで。
export function lendToBorrower(player, candidate) {
  const acc = getAccount(player);
  if (acc.emeralds < candidate.amount) return { ok: false, reason: "insufficient_funds" };
  const limit = lendLimit(player);
  if (candidate.amount > limit) return { ok: false, reason: "over_lend_limit", limit };

  debitEmeralds(player, candidate.amount, FLOW.LEND_OUT);
  const lends = getLends(player);
  lends.push({
    amount: candidate.amount, weeksLeft: candidate.weeks,
    // 満期時の利息計算(resolveLending)で元の契約期間を参照できるよう、別途保存しておく(weeksLeft は満期に向けて0へ数える)
    origWeeks: candidate.weeks, rate: candidate.rate, prob: Math.round(candidate.repayProbability * 100),
    name: candidate.name, p2p: false
  });
  saveLends(player, lends);
  return { ok: true };
}

// 融資の満期処理は週次サイクルの中で進める。NPCへの貸付だけを1週進め、満期になった貸付の結果の一覧を返す。
// 実在の借り手への貸付(p2p)は、返済と完了が借り手側の処理から届く。
export function tickLendingWeek(player) {
  const lends = getLends(player);
  const results = [];
  const keep = [];
  for (const l of lends) {
    if (l.p2p) { keep.push(l); continue; }
    l.weeksLeft = Math.max(0, (l.weeksLeft ?? 1) - 1);
    if (l.weeksLeft <= 0) results.push({ name: l.name, ...resolveLending(player, l) });
    else keep.push(l);
  }
  if (keep.length !== lends.length || lends.some((l) => !l.p2p)) saveLends(player, keep);
  return results;
}

// 満期の貸付1件の結果を確定する(受け取りの入金まで。配列からの削除は呼び出し側)。
export function resolveLending(player, l) {
  const amount = l.amount ?? 0;
  const rate = l.rate ?? 0;
  const weeks = l.origWeeks ?? 1; // 契約時点の元の週数(6週と14週で満期の利回りが違う)
  const success = Math.random() * 100 < (l.prob ?? 50);
  if (success) {
    const totalReturn = Math.round(amount * (1 + rate * weeks)); // 契約時の週利 × 期間の単純利息
    creditEmeralds(player, totalReturn, FLOW.LEND_RETURN);
    return { success: true, amount, totalReturn };
  }
  // デフォルト: 元本の一部(30%)のみ回収
  const partial = Math.round(amount * 0.3);
  creditEmeralds(player, partial, FLOW.LEND_RETURN);
  return { success: false, amount, partial };
}
