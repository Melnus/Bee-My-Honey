import { world } from "@minecraft/server";
import { getPolicyParam } from "./policy.js";
import { noteError } from "../diag/errors.js";

// ==========================================
// ギフトカード / Gift Card (0.7.5。コールドウォレットの後継)
// ------------------------------------------
// ワールド間のやりとり用。取引所の無形販売所で、ハニカムを払ってカードを発行する。
//   カード = 「登録者名#9桁の番号:金額」(例: Steve#123456789:5000)。見た目に、別のセキュリティコードは無い。
//   偽造対策: 9桁の番号は「5桁の通し番号 + 4桁の検証値」。検証値は、名前・金額・通し番号から決まる(金額を書き換えると合わなくなる)。
//   適当に打った文字が通る確率は約1万分の1で、検証値が合わない入力を続けると、引き換えが一定時間ロックされる。
//   ただし計算の元の鍵はパックの中にある。パックを解析できる人には破られる。ワールド間の信用を前提にした、気軽な抑えである。
//   金額はハニカム(通貨)。1枚のカードは、1つのワールドで1回だけ引き換えられる(使用済みの記録は、ワールドごとに持つ)。
//   発行したワールドでは、その場で使用済みにする(払ったハニカムは、別のワールドでだけ戻る)。
// 現実のギフトカードと同じで、番号を人に見せない運用にする。番号が分かれば誰でも使える(持ち主の確認はしない)。
// ==========================================
export const GC_MAX = 999_999_999;
const HONEY = "acc_curr_honeycomb";
const USED_KEY = "bmh:gc_used"; // 使用済みの印(14文字ずつ)を、20000文字ごとの動的プロパティ bmh:gc_used0, 1, ... に並べる
const CHUNK = 20000;
const ID_LEN = 14;
const GC_SALT = "bmh-gift-card-v1:7f3a9c"; // 検証値の鍵(パックの中)。変えると、それまでに発行したカードがすべて無効になる
const CHECK_DIGITS = 4, NONCE_DIGITS = 5;
const FAIL_FREE = 2, LOCK_MIN = 10, LOCK_MAX_MIN = 24 * 60; // 検証値の不一致が3回目から、10分 × (回数 − 2) ロック(最大1日)
const FAIL_KEY = "gc_fail";

// 使用済みの印: 「名前#番号」の短いハッシュ(14文字)。金額は含めない(金額を書き換えて再び使えないように)。
// 名前は大文字・小文字を区別しない(手で書き写すと、大文字小文字が変わりやすい)。
const nameNorm = (n) => String(n ?? "").trim().toLowerCase();
export function cardKey(name, serial) {
  const s = `${nameNorm(name)}#${serial}`;
  let h1 = 0x811c9dc5, h2 = 0x01000193;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 0x01000193) >>> 0;
    h2 = (Math.imul(h2, 31) + c * 7 + i) >>> 0;
  }
  return h1.toString(36).padStart(7, "0") + h2.toString(36).padStart(7, "0").slice(-7);
}
function usedAll() {
  let out = "";
  for (let i = 0; ; i++) {
    let raw; try { raw = world.getDynamicProperty(`${USED_KEY}${i}`); } catch (e) { noteError("economy/gift-card:usedAll", e); break; }
    if (typeof raw !== "string") break;
    out += raw;
  }
  return out;
}
const isUsed = (key) => { const all = usedAll(); for (let i = 0; i + ID_LEN <= all.length; i += ID_LEN) if (all.startsWith(key, i)) return true; return false; };
function markUsed(key) {
  let i = 0, last = "";
  for (; ; i++) { const raw = world.getDynamicProperty(`${USED_KEY}${i}`); if (typeof raw !== "string") break; last = raw; }
  if (i > 0 && last.length + ID_LEN <= CHUNK) world.setDynamicProperty(`${USED_KEY}${i - 1}`, last + key);
  else world.setDynamicProperty(`${USED_KEY}${i}`, key);
}

// カードの文字列を読む。「[名前#番号][金額]」や空白まじりも受け付ける。戻り値 { ok, name, serial, amount } / { ok:false, reason:"bad_format" }
export function parseCard(text) {
  const t = String(text ?? "").trim().replace(/\]\s*\[/g, ":").replace(/[\[\]]/g, "").replace(/[：]/g, ":").replace(/＃/g, "#").trim();
  // 番号の途中の空白・ハイフン(手書きのメモで入れた区切り)と、金額のカンマは読み飛ばす
  const m = /^(.{1,32})#([\d\s-]{9,14})\s*:\s*([\d,]{1,13})$/.exec(t);
  const serial = m ? m[2].replace(/[\s-]/g, "") : "";
  if (!m || serial.length !== 9) return { ok: false, reason: "bad_format" };
  const amount = parseInt(m[3].replace(/,/g, ""), 10);
  if (!(amount >= 1 && amount <= GC_MAX)) return { ok: false, reason: "bad_amount" };
  return { ok: true, name: m[1].trim(), serial, amount };
}
// 検証値(4桁): 名前・金額・通し番号(5桁)から決まる。
export function checkDigits(name, amount, nonce) {
  const s = `${GC_SALT}|${nameNorm(name)}|${amount}|${nonce}`;
  let h = 0x9e3779b9;
  for (let i = 0; i < s.length; i++) { h = Math.imul(h ^ s.charCodeAt(i), 0x85ebca6b) >>> 0; h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35) >>> 0; h ^= h >>> 16; }
  return String((h >>> 0) % 10 ** CHECK_DIGITS).padStart(CHECK_DIGITS, "0");
}
export const serialValid = (name, amount, serial) => serial.length === NONCE_DIGITS + CHECK_DIGITS && serial.slice(NONCE_DIGITS) === checkDigits(name, amount, serial.slice(0, NONCE_DIGITS));
export const formatCard = (name, serial, amount) => `${name}#${serial}:${amount}`;
// 手で書き写しやすい見た目(番号を 5桁-4桁 に区切る)。そのまま入力しても読める。
export const prettyCard = (card) => String(card).replace(/#(\d{5})(\d{4}):/, "#$1-$2:");

// 発行したカードの控え(プレイヤーごと、新しい順に20枚)。コピーできない端末で、控え損ねても見直せるように。
const ISSUED_KEY = "gc_issued", ISSUED_MAX = 20;
export function issuedCards(player) {
  try { const r = player.getDynamicProperty(ISSUED_KEY); const a = r ? JSON.parse(r) : []; return Array.isArray(a) ? a : []; } catch { return []; }
}
function rememberIssued(player, card, amount) {
  try { player.setDynamicProperty(ISSUED_KEY, JSON.stringify([{ card, amount, day: world.getDay() }, ...issuedCards(player)].slice(0, ISSUED_MAX))); } catch (e) { noteError("economy/gift-card:rememberIssued", e); }
}

const honeyOf = (p) => p.getDynamicProperty(HONEY) ?? 0;
const newSerial = (name, amount) => {
  const nonce = String(Math.floor(Math.random() * 10 ** NONCE_DIGITS)).padStart(NONCE_DIGITS, "0");
  return nonce + checkDigits(name, amount, nonce);
};
const nowMs = () => { try { return Date.now(); } catch { return 0; } };
function failState(player) { try { const r = player.getDynamicProperty(FAIL_KEY); return r ? JSON.parse(r) : { n: 0, until: 0 }; } catch { return { n: 0, until: 0 }; } }
function setFail(player, st) { try { player.setDynamicProperty(FAIL_KEY, st.n > 0 ? JSON.stringify(st) : undefined); } catch (e) { noteError("economy/gift-card:setFail", e); } }

// 発行: ハニカムを払ってカードを作る。戻り値 { ok, card, amount } / { ok:false, reason }
export function issueGiftCard(player, amount) {
  if (!Number.isInteger(amount) || amount < 1 || amount > GC_MAX) return { ok: false, reason: "bad_amount" };
  if (honeyOf(player) < amount) return { ok: false, reason: "insufficient_funds" };
  let serial = newSerial(player.name, amount);
  for (let i = 0; i < 20 && isUsed(cardKey(player.name, serial)); i++) serial = newSerial(player.name, amount);
  player.setDynamicProperty(HONEY, honeyOf(player) - amount);
  markUsed(cardKey(player.name, serial)); // 発行したワールドでは使えない(別のワールドで使うためのカード)
  const card = formatCard(player.name, serial, amount);
  rememberIssued(player, card, amount);
  return { ok: true, amount, card };
}
// 引き換え: カードのハニカムを受け取る。戻り値 { ok, amount, name } / { ok:false, reason: bad_format|bad_amount|invalid|locked|used|disabled }
export function redeemGiftCard(player, text) {
  if (!(getPolicyParam("gift_card_redeem") >= 1)) return { ok: false, reason: "disabled" };
  const now = nowMs();
  const fs = failState(player);
  if (fs.until > now) return { ok: false, reason: "locked", waitMin: Math.ceil((fs.until - now) / 60000) };
  const c = parseCard(text);
  if (!c.ok) return c;
  if (!serialValid(c.name, c.amount, c.serial)) { // 検証値が合わない: 偽造か、書き写しの間違い
    fs.n += 1;
    if (fs.n > FAIL_FREE) fs.until = now + Math.min(LOCK_MAX_MIN, LOCK_MIN * (fs.n - FAIL_FREE)) * 60000;
    setFail(player, fs);
    return { ok: false, reason: "invalid", left: Math.max(0, FAIL_FREE + 1 - fs.n), locked: fs.until > now };
  }
  const key = cardKey(c.name, c.serial);
  if (isUsed(key)) return { ok: false, reason: "used" };
  markUsed(key);
  if (fs.n > 0) setFail(player, { n: 0, until: 0 });
  player.setDynamicProperty(HONEY, honeyOf(player) + c.amount);
  return { ok: true, amount: c.amount, name: c.name };
}
