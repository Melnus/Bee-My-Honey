import { world } from "@minecraft/server";
import { scaleE, scaleEInt } from "./price-level.js";
import { creditEmeralds, debitEmeralds, FLOW } from "./ledger.js";
import { getAccount } from "./bank.js";
import { getPolicyParam } from "./policy.js";
import { getLenderRate, getRepayProbability } from "./rates.js";
import { getCreditScore, clearOverdue } from "./credit.js";
import { LOAN_TIERS, termWeeks, hasActiveLoan, hasOverdueLoan, addP2pLoan, playerAssets, borrowLimit, lendLimit, registerP2pHooks } from "./loan.js";
import { getLends, saveLends, lendLabel } from "./loan-store.js";
export { playerAssets, borrowLimit, lendLimit };
import { getEntityAccount, saveEntityAccount, registerDeleteHook, queueIntervention } from "./account.js";
import { getProfile } from "./entity-ops.js";
import { getLang, t } from "../i18n/lang.js";
import { STR } from "../i18n/strings.js";
import { noteError } from "../diag/errors.js";

// ==========================================
// 借入依頼の掲示板 / Loan Request Board  (dev/loan-market-spec.md)
// ------------------------------------------
// 「借りる」から出した依頼と、資金が足りない村・会社が出す依頼が、「貸す」の候補に並ぶ。
//   依頼 = { id, kind: "player"|"village"|"company", bid(借り手のID), bname{ja,en}, amount, weeks, rate, prob, day }
//   依頼は掲示から7日以上たった最初の週の締めで消える(7〜13日)。
//   村・会社の依頼が消えて、なお現金が運用の下限を割っているなら、介入案件(loan_unfilled)として清算手続きへ進む。
// 貸す件数・借りる件数に枠は無い(0.7.0)。資産に応じた余力(loan.js の borrowLimit / lendLimit)の範囲で何件でも。依頼の掲示は1人1件ずつ。
// 借りた側は銀行のローンと同じ配列(loan-store.js)に入り、lender に貸し手IDが入る。
// 貸し手へのお金(返済・完了の通知)は、オフラインなら郵便受け(bmh_loan_mail)に入り、次のログインで届く。
// お金の動きは p2p_* の台帳カテゴリ(市場のグループ。発行でも回収でもない)。銀行のローンとは混ぜない。
// ==========================================
export const REQUEST_DAYS = 7;
export const ENTITY_REPAY_PROB = 0.9; // 村・会社の返済見込み(固定)
export const ENTITY_SHORT_FACTOR = 2; // 村・会社が「足りない」とみなす水準 = 目標準備金 × この係数(自由に使える現金がこれ未満)
const REQ_KEY = "bmh_loan_requests";
const MAIL_KEY = "bmh_loan_mail";
const SEQ_KEY = "bmh_loan_req_seq";
const MAX_REQUESTS = 60;
const MAIL_KEEP = 20;
const ENTITY_OVERDUE_LIMIT = 4;

const today = () => world.getDay();
const nameOf = (n) => (typeof n === "string" ? { ja: n, en: n } : n);
const label = (n, lang) => (lang === "en" ? n.en || n.ja : n.ja || n.en);

function readJson(key, fallback) {
  const raw = world.getDynamicProperty(key);
  if (typeof raw !== "string") return fallback;
  try { return JSON.parse(raw); } catch (e) { noteError("economy/loan-market:readJson:L45", e); return fallback; }
}
const writeJson = (key, v) => world.setDynamicProperty(key, JSON.stringify(v));
const findOnline = (id) => world.getAllPlayers().find((p) => p.id === id);

// ---------- 条件 ----------
export function loanTerms(tier, prob) {
  const weeks = termWeeks(tier.difficulty);
  const rate = getLenderRate(prob, weeks);
  const amount = scaleEInt(tier.amount);
  const totalDue = Math.round(amount * (1 + rate * weeks));
  return { amount, weeks, rate, prob, totalDue, weekly: Math.ceil(totalDue / weeks) };
}
export function playerTerms(player, tierIndex) {
  return loanTerms(LOAN_TIERS[tierIndex], getRepayProbability(getCreditScore(player)));
}

// ---------- 資産額による上限(計算は loan.js。ここは依頼できる段の絞り込み) ----------
// いま依頼できる段(LOAN_TIERS の添字)
export function availableTiers(player) {
  const limit = borrowLimit(player);
  return LOAN_TIERS.map((tier, i) => ({ i, amount: scaleEInt(tier.amount) })).filter((x) => x.amount <= limit).map((x) => x.i);
}

// ---------- 掲示板 ----------
export function getRequests() {
  const r = readJson(REQ_KEY, []);
  return Array.isArray(r) ? r : [];
}
export function findOwnRequest(bid) {
  return getRequests().find((r) => r.bid === bid);
}
function pushRequest(req) {
  const list = getRequests();
  // IDは増え続ける(掲示が空になっても再利用しない。貸付の識別(lid)に使うので、古い貸付の通知と取り違えないため)
  const seq = Math.max(world.getDynamicProperty(SEQ_KEY) ?? 0, list.reduce((m, r) => Math.max(m, r.id ?? 0), 0)) + 1;
  world.setDynamicProperty(SEQ_KEY, seq);
  req.id = seq;
  list.push(req);
  while (list.length > MAX_REQUESTS) list.shift();
  writeJson(REQ_KEY, list);
  return req;
}

export function postPlayerRequest(player, tierIndex) {
  if (!LOAN_TIERS[tierIndex]) return { ok: false, reason: "bad_tier" };
  if (hasOverdueLoan(player)) return { ok: false, reason: "overdue" };
  if (findOwnRequest(player.id)) return { ok: false, reason: "already_posted" };
  const tm = playerTerms(player, tierIndex);
  const limit = borrowLimit(player);
  if (tm.amount > limit) return { ok: false, reason: "over_limit", limit };
  const req = pushRequest({ kind: "player", bid: player.id, bname: nameOf(player.name), amount: tm.amount, weeks: tm.weeks, rate: tm.rate, prob: tm.prob, assets: Math.round(playerAssets(player)), day: today() });
  return { ok: true, request: req, terms: tm };
}

export function cancelRequest(player) {
  const list = getRequests();
  const keep = list.filter((r) => !(r.kind === "player" && r.bid === player.id));
  if (keep.length === list.length) return false;
  writeJson(REQ_KEY, keep);
  return true;
}

// 貸す側に見せる依頼。自分の依頼・オフラインの借り手・口座の無い村/会社は除く。古い順。
export function listOpenRequests(lender) {
  return getRequests().filter((r) => {
    if (r.kind === "player") return r.bid !== lender.id && !!findOnline(r.bid);
    return !!getEntityAccount(r.bid);
  }).sort((a, b) => a.day - b.day || a.id - b.id);
}

// 村・会社の資金不足。自由に使える現金(口座の現金 − 予約額)が 目標準備金×ENTITY_SHORT_FACTOR 未満なら、その差が不足額。
export function entityShortage(acct, reserved = 0) {
  const threshold = scaleE(getProfile(acct).targetReserveBase) * ENTITY_SHORT_FACTOR;
  const free = acct.cash - reserved;
  return { threshold, free, shortage: Math.max(0, threshold - free) };
}

// 村・会社の依頼。不足額があり、依頼がまだ無ければ1件出す。金額は不足額に合う段のうち、資産(assets)の loan_borrow_asset_ratio 以内。
// 呼び出し側は先に在庫などの物資を売って、それでも足りない分だけを依頼にする(物資を溜め込んだまま借りない)。
// core = { id, kind, names: {ja,en} }。出したら依頼を、出さなければ null を返す。
export function postEntityRequestIfShort(core, acct, reserved = 0, assets = 0) {
  if (!acct) return null;
  const { shortage } = entityShortage(acct, reserved);
  if (!(shortage > 0)) return null;
  if (findOwnRequest(core.id)) return null;
  if ((acct.loans ?? []).length >= 2) return null;
  const cap = Math.floor(Math.max(0, assets) * getPolicyParam("loan_borrow_asset_ratio"));
  const fit = LOAN_TIERS.filter((x) => scaleEInt(x.amount) <= cap);
  if (fit.length === 0) return null; // 資産に対して借りられる額がない
  const tier = fit.find((x) => scaleEInt(x.amount) >= shortage) ?? fit[fit.length - 1];
  const tm = loanTerms(tier, ENTITY_REPAY_PROB);
  return pushRequest({ kind: core.kind, bid: core.id, bname: core.names, amount: tm.amount, weeks: tm.weeks, rate: tm.rate, prob: tm.prob, assets: Math.round(assets), day: today() });
}

// ---------- 貸す ----------
function setLending(lender, r, tm) {
  const nm = nameOf(r.bname);
  const lends = getLends(lender);
  lends.push({
    amount: tm.amount, weeksLeft: tm.weeks, origWeeks: tm.weeks, rate: tm.rate, prob: Math.round(tm.prob * 100),
    name: nm.ja, nameEn: nm.en, p2p: true, lid: r.id,
    // 期間+猶予を過ぎても完了の知らせが無ければ、貸し倒れとして閉じる(借り手が来なくなっても貸付が残り続けない)
    dueWeek: Math.floor(today() / 7) + tm.weeks + getPolicyParam("loan_lend_grace_weeks")
  });
  saveLends(lender, lends);
}

// 貸している相手の名前(表示する言語で)。lend は getLends の1件
export const lentLabel = (lend, lang) => lendLabel(lend, lang);

export function fillRequest(lender, id) {
  const list = getRequests();
  const r = list.find((x) => x.id === id);
  if (!r) return { ok: false, reason: "gone" };
  if (r.kind === "player" && r.bid === lender.id) return { ok: false, reason: "own" };
  if (getAccount(lender).emeralds < r.amount) return { ok: false, reason: "insufficient_funds" };
  const maxLend = lendLimit(lender);
  if (r.amount > maxLend) return { ok: false, reason: "over_lend_limit", limit: maxLend };
  const nm = nameOf(r.bname);
  const totalDue = Math.round(r.amount * (1 + r.rate * r.weeks));
  const weekly = Math.ceil(totalDue / r.weeks);
  const tm = { amount: r.amount, weeks: r.weeks, rate: r.rate, prob: r.prob, totalDue, weekly };

  if (r.kind === "player") {
    const b = findOnline(r.bid);
    if (!b) return { ok: false, reason: "borrower_offline" };
    if (hasOverdueLoan(b)) return { ok: false, reason: "borrower_overdue" };
    if (hasActiveLoan(b) && r.amount > borrowLimit(b)) return { ok: false, reason: "borrower_busy" };
    debitEmeralds(lender, r.amount, FLOW.P2P_LEND, { to: nm.ja });
    creditEmeralds(b, r.amount, FLOW.P2P_BORROW, { from: lender.name });
    addP2pLoan(b, { amount: r.amount, totalDue, weekly, weeks: r.weeks, lender: lender.id, lenderName: lender.name, lid: r.id });
    b.sendMessage(t(getLang(b), STR.loanMarketFilledBorrower, lender.name, r.amount, weekly, r.weeks));
  } else {
    const acct = getEntityAccount(r.bid);
    if (!acct) { writeJson(REQ_KEY, list.filter((x) => x.id !== id)); return { ok: false, reason: "gone" }; }
    debitEmeralds(lender, r.amount, FLOW.P2P_LEND, { to: nm.ja });
    acct.cash += r.amount;
    acct.liabilities += totalDue;
    (acct.loans ??= []).push({ id: r.id, lenderId: lender.id, lenderName: lender.name, name: nm, balance: totalDue, weekly, weeksLeft: r.weeks, principalLeft: r.amount, overdue: 0 });
    saveEntityAccount(acct);
  }
  setLending(lender, r, tm);
  writeJson(REQ_KEY, getRequests().filter((x) => x.id !== id));
  return { ok: true, terms: tm, kind: r.kind, names: nm };
}

// ---------- 貸し手への配達(郵便受け) ----------
function deliver(p, ev) {
  const lang = getLang(p);
  if (ev.bonus > 0) creditEmeralds(p, ev.bonus, FLOW.P2P_RETURN, { from: "—" }); // 溢れた通知から合算された受取
  const nm = label(nameOf(ev.name), lang);
  if (ev.k === "pay") {
    creditEmeralds(p, ev.a, FLOW.P2P_RETURN, { from: nameOf(ev.name).ja });
    if (typeof ev.weeksLeft === "number") { const ls = getLends(p); const m = ls.find((l) => l.p2p && l.lid === ev.lid); if (m) { m.weeksLeft = ev.weeksLeft; saveLends(p, ls); } }
    p.sendMessage(t(lang, STR.loanMailPay, nm, ev.a));
  } else if (ev.k === "close") {
    // 別の貸付のスロットを消さないよう、同じ貸付(lid)の時だけ閉じる(期限切れで先に閉じた貸付の完了通知が、あとから来ることがある)
    if (!closeLending(p, ev.lid)) return;
    p.sendMessage(t(lang, ev.ok ? STR.loanMailClosedOk : STR.loanMailClosedLost, nm));
  }
}

// lid の貸付を閉じる。無ければ false。
function closeLending(p, lid) {
  const ls = getLends(p);
  const keep = ls.filter((l) => !(l.p2p && l.lid === lid));
  if (keep.length === ls.length) return false;
  saveLends(p, keep);
  return true;
}

// 期間+猶予を過ぎた貸付を、貸し倒れとして閉じる。閉じた件数を返す。
export function expireLending(p) {
  const nowWeek = Math.floor(today() / 7);
  const ls = getLends(p);
  const lang = getLang(p);
  const gone = ls.filter((l) => l.p2p && typeof l.dueWeek === "number" && nowWeek > l.dueWeek);
  if (gone.length === 0) return 0;
  saveLends(p, ls.filter((l) => !gone.includes(l)));
  for (const l of gone) p.sendMessage(t(lang, STR.loanMailClosedLost, lendLabel(l, lang)));
  return gone.length;
}

export function mailTo(pid, ev) {
  const p = findOnline(pid);
  if (p) { deliver(p, ev); return; }
  const map = readJson(MAIL_KEY, {});
  const box = (map[pid] ??= []);
  const last = box[box.length - 1];
  if (ev.k === "pay" && last && last.k === "pay" && last.lid === ev.lid && JSON.stringify(last.name) === JSON.stringify(ev.name)) { last.a += ev.a; last.weeksLeft = ev.weeksLeft; }
  else box.push(ev);
  // 溢れたら古い順に捨てるが、受け取るお金(pay)は捨てずに、残る通知へ合算する
  while (box.length > MAIL_KEEP) {
    const old = box.shift();
    box[0].bonus = (box[0].bonus ?? 0) + (old.k === "pay" ? old.a : 0) + (old.bonus ?? 0);
  }
  writeJson(MAIL_KEY, map);
}

export function deliverMail(player) {
  const map = readJson(MAIL_KEY, {});
  const box0 = map[player.id];
  if (!box0 || box0.length === 0) { expireLending(player); return 0; }
  const box = map[player.id];
  if (!box || box.length === 0) return 0;
  delete map[player.id];
  writeJson(MAIL_KEY, map);
  for (const ev of box) deliver(player, ev);
  expireLending(player);
  return box.length;
}

// ---------- 村・会社の返済(週次。口座を更新するが保存は呼び出し側) ----------
export function settleEntityLoans(acct, record) {
  const loans = acct.loans ?? [];
  if (loans.length === 0) return;
  let failed = false;
  const keep = [];
  for (const L of loans) {
    const pay = Math.min(L.weekly, L.balance);
    if (acct.cash >= pay) {
      const interest = L.balance > 0 ? pay * (1 - Math.min(1, L.principalLeft / L.balance)) : 0;
      acct.cash -= pay;
      acct.liabilities = Math.max(0, acct.liabilities - pay);
      L.principalLeft = Math.max(0, L.principalLeft - (pay - interest));
      L.balance -= pay;
      L.weeksLeft -= 1;
      L.overdue = 0;
      record.expense += interest; record.net -= interest; record.cashDelta -= pay;
      mailTo(L.lenderId, { k: "pay", a: Math.round(pay), name: L.name, weeksLeft: Math.max(0, L.weeksLeft), lid: L.id });
      if (L.balance <= 0 || L.weeksLeft <= 0) {
        acct.liabilities = Math.max(0, acct.liabilities - Math.max(0, L.balance));
        mailTo(L.lenderId, { k: "close", ok: L.balance <= 0, name: L.name, lid: L.id });
      } else keep.push(L);
    } else {
      failed = true;
      L.overdue = (L.overdue ?? 0) + 1;
      if (L.overdue >= ENTITY_OVERDUE_LIMIT) {
        acct.liabilities = Math.max(0, acct.liabilities - L.balance); // 貸倒れ(返ってこない)
        mailTo(L.lenderId, { k: "close", ok: false, name: L.name, lid: L.id });
      } else keep.push(L);
    }
  }
  acct.loans = keep;
  if (failed) { if (acct.unsettledSince === null) acct.unsettledSince = record.week; }
  else if (acct.unsettledSince !== null) acct.unsettledSince = null;
}

// ---------- 週の締めでの掲示の整理 ----------
// 掲示から REQUEST_DAYS 日以上たった依頼を消す。村・会社の依頼が消えた時、現金が運用の下限を割っていれば介入案件(清算手続き)にする。
export function expireRequests(week) {
  const weekEnd = (week + 1) * 7;
  const list = getRequests();
  const gone = list.filter((r) => weekEnd - r.day >= REQUEST_DAYS);
  if (gone.length === 0) return 0;
  writeJson(REQ_KEY, list.filter((r) => weekEnd - r.day < REQUEST_DAYS));
  for (const r of gone) {
    if (r.kind === "player") {
      const b = findOnline(r.bid);
      if (b) b.sendMessage(t(getLang(b), STR.loanMarketExpired, r.amount));
      continue;
    }
    const acct = getEntityAccount(r.bid);
    if (acct && acct.cash < scaleE(getProfile(acct).minReserveBase)) queueIntervention(r.bid, acct.type, "loan_unfilled", week);
  }
  return gone.length;
}

// 解散の時、残っているローンを口座の現金から古い順に返す(足りなければ貸し倒れ。残りは registerDeleteHook が通知する)。
// acct を更新して、返した合計を返す(保存は呼び出し側)。
export function repayLoansOnWindUp(acct) {
  let paid = 0;
  const keep = [];
  for (const L of acct.loans ?? []) {
    const pay = Math.min(L.balance, Math.max(0, Math.floor(acct.cash)));
    if (pay > 0) {
      acct.cash -= pay;
      acct.liabilities = Math.max(0, acct.liabilities - pay);
      L.balance -= pay;
      paid += pay;
      mailTo(L.lenderId, { k: "pay", a: pay, name: L.name, weeksLeft: 0, lid: L.id });
    }
    if (L.balance > 0) keep.push(L); // 残りは貸し倒れ(削除フックが通知)
    else mailTo(L.lenderId, { k: "close", ok: true, name: L.name, lid: L.id });
  }
  acct.loans = keep;
  return paid;
}

// 口座が消える時(解散・登録解除)、残っているローンは貸し倒れとして貸し手へ知らせる
registerDeleteHook((acct) => {
  for (const L of acct.loans ?? []) mailTo(L.lenderId, { k: "close", ok: false, name: L.name, lid: L.id });
});

registerP2pHooks({
  pay: (lenderId, borrowerName, amount, weeksLeft, lid) => mailTo(lenderId, { k: "pay", a: Math.round(amount), name: borrowerName, weeksLeft, lid }),
  close: (lenderId, borrowerName, ok, lid) => mailTo(lenderId, { k: "close", ok, name: borrowerName, lid }),
  tick: (player) => expireLending(player)
});

export function startLoanMarket() {
  world.afterEvents.playerSpawn.subscribe((ev) => {
    if (!ev.initialSpawn) return;
    try { deliverMail(ev.player); } catch (e) { console.warn("[BeeMyHoney] loan mail: " + e); }
  });
}
