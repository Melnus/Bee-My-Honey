import { noteError } from "../diag/errors.js";
// ==========================================
// 個人の借入・貸付の保存(0.7.0)。何件でも持てるよう、プレイヤーの動的プロパティに JSON の配列で持つ。
//   借入  cr_loans   = [{ id, balance, weekly, weeksLeft, principalLeft, lender?, lenderName?, lid?, overdue }]
//   貸付  loan_lends = [{ amount, weeksLeft, origWeeks, rate, prob, name, nameEn?, p2p, lid?, dueWeek? }]
// 旧版の1件だけの保存(cr_loan_* / loan_lent_*)は、最初に読む時に配列へ移し替えて消す(遅延移行。何度呼んでも同じ結果)。
// このファイルは動的プロパティだけに依存する(循環importを避けるため)。
// ==========================================
const BORROW_KEY = "cr_loans";
const LEND_KEY = "loan_lends";

const LEGACY_BORROW_KEYS = [
  "cr_loan_balance", "cr_loan_weekly_payment", "cr_loan_weeks_left", "cr_loan_principal_left",
  "cr_loan_lender", "cr_loan_lender_name", "cr_loan_lid", "cr_loan_overdue_streak"
];
const LEGACY_LEND_KEYS = [
  "loan_lent_active", "loan_lent_amount", "loan_lent_weeks_left", "loan_lent_original_weeks", "loan_lent_rate", "loan_lent_prob",
  "loan_lent_name", "loan_lent_name_en", "loan_lent_p2p", "loan_lent_lid", "loan_lent_due_week"
];

function readArray(player, key) {
  const raw = player.getDynamicProperty(key);
  if (typeof raw !== "string") return null;
  try { const a = JSON.parse(raw); return Array.isArray(a) ? a : []; } catch (e) { noteError("economy/loan-store:readArray:L23", e); return []; }
}
const clear = (player, keys) => { for (const k of keys) player.setDynamicProperty(k, undefined); };

export function getLoans(player) {
  const have = readArray(player, BORROW_KEY);
  if (have) return have;
  const out = [];
  const balance = player.getDynamicProperty("cr_loan_balance") ?? 0;
  if (balance > 0) {
    const stored = player.getDynamicProperty("cr_loan_principal_left");
    out.push({
      id: 1,
      balance,
      weekly: player.getDynamicProperty("cr_loan_weekly_payment") ?? 0,
      weeksLeft: player.getDynamicProperty("cr_loan_weeks_left") ?? 0,
      principalLeft: stored === undefined ? balance : Math.min(balance, stored), // 元本の記録が無い旧ローンは、残高の全額を元本とみなす
      lender: player.getDynamicProperty("cr_loan_lender") ?? undefined,
      lenderName: player.getDynamicProperty("cr_loan_lender_name") ?? undefined,
      lid: player.getDynamicProperty("cr_loan_lid") ?? undefined,
      overdue: player.getDynamicProperty("cr_loan_overdue_streak") ?? 0
    });
  }
  clear(player, LEGACY_BORROW_KEYS);
  saveLoans(player, out);
  return out;
}
export function saveLoans(player, arr) { player.setDynamicProperty(BORROW_KEY, JSON.stringify(arr)); }
export const totalLoanBalance = (player) => getLoans(player).reduce((s, l) => s + (l.balance ?? 0), 0);
// 借入ごとの内訳(元本と利息)
export function loanSplit(l) {
  const principal = Math.min(l.balance, l.principalLeft ?? l.balance);
  return { balance: l.balance, principal, interest: l.balance - principal };
}
export function nextLoanId(arr) { return arr.reduce((m, l) => Math.max(m, l.id ?? 0), 0) + 1; }

export function getLends(player) {
  const have = readArray(player, LEND_KEY);
  if (have) return have;
  const out = [];
  if ((player.getDynamicProperty("loan_lent_active") ?? 0) === 1) {
    out.push({
      amount: player.getDynamicProperty("loan_lent_amount") ?? 0,
      weeksLeft: player.getDynamicProperty("loan_lent_weeks_left") ?? 0,
      origWeeks: player.getDynamicProperty("loan_lent_original_weeks") ?? 1,
      rate: player.getDynamicProperty("loan_lent_rate") ?? 0,
      prob: player.getDynamicProperty("loan_lent_prob") ?? 50,
      name: player.getDynamicProperty("loan_lent_name") ?? "",
      nameEn: player.getDynamicProperty("loan_lent_name_en") ?? undefined,
      p2p: player.getDynamicProperty("loan_lent_p2p") === 1,
      lid: player.getDynamicProperty("loan_lent_lid") ?? undefined,
      dueWeek: player.getDynamicProperty("loan_lent_due_week") ?? undefined
    });
  }
  clear(player, LEGACY_LEND_KEYS);
  saveLends(player, out);
  return out;
}
export function saveLends(player, arr) { player.setDynamicProperty(LEND_KEY, JSON.stringify(arr)); }
export const totalLentPrincipal = (player) => getLends(player).reduce((s, l) => s + (l.amount ?? 0), 0);
export const lendLabel = (l, lang) => (lang === "en" && l.nameEn ? l.nameEn : l.name);

// 価格水準の換算(migration.js)から呼ぶ。配列の中の金額を factor 倍する。
export function scaleLoanArrays(player, factor) {
  let n = 0;
  const loans = readArray(player, BORROW_KEY);
  if (loans?.length) {
    for (const l of loans) { l.balance = Math.round(l.balance * factor); l.weekly = Math.round(l.weekly * factor); l.principalLeft = Math.round((l.principalLeft ?? 0) * factor); n++; }
    saveLoans(player, loans);
  }
  const lends = readArray(player, LEND_KEY);
  if (lends?.length) {
    for (const l of lends) { l.amount = Math.round(l.amount * factor); n++; }
    saveLends(player, lends);
  }
  return n;
}
