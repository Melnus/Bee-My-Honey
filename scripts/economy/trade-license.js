import { world } from "@minecraft/server";
import { getPolicyParam } from "./policy.js";
import { getPriceLevel } from "./price-level.js";
import { getItemBasePriceExact } from "./village-pricing.js";
import { TRADE_LICENSES, TRADE_BY_KEY, TRADE_PASS_SCORE, TRADE_QUIZ_SIZE, TRADE_BASE_WAGE, TRADE_GOODS_RATE, tradeCategory } from "../data/trade-license-data.js";
import { TRADE_QUIZ } from "../data/trade-quiz-data.js";
import { TRADE_QUIZ_EN } from "../data/trade-quiz-en-data.js";
import { noteError } from "../diag/errors.js";

// ==========================================
// 職能ライセンス / Trade Licenses
// ------------------------------------------
// 保存(プレイヤーの動的プロパティ):
//   trade_licenses = { 職業キー: { day: 取得した日, score: 取得時の正解数 } }
//   trade_lic_try  = { 職業キー: 最後に受けた日 }   同じ日に何度も受けられない(総当たり対策)
// 専用クエストは、持っているライセンスごとに「その日の1件」。日付が種なので、同じ日は同じ内容。
// ==========================================
const currentGlobalDay = () => world.getDay();
const LIC_KEY = "trade_licenses";
const TRY_KEY = "trade_lic_try";

function readJson(player, key) {
  try { const s = player.getDynamicProperty(key); const v = typeof s === "string" ? JSON.parse(s) : null; return v && typeof v === "object" ? v : {}; }
  catch (e) { noteError("economy/trade-license:readJson", e); return {}; }
}
function writeJson(player, key, obj) { try { player.setDynamicProperty(key, JSON.stringify(obj)); } catch (e) { noteError("economy/trade-license:writeJson", e); } }

export const tradeLicenses = (player) => readJson(player, LIC_KEY);
export const hasTradeLicense = (player, key) => !!tradeLicenses(player)[key];
export const ownedTradeKeys = (player) => TRADE_LICENSES.map((t) => t.key).filter((k) => hasTradeLicense(player, k));

// ---------- 試験 ----------
function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const hashStr = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };

// 同じ日の同じ人は同じ並び(開き直しても変わらない)。人や日が変わると選択肢の並びが変わる。
export function buildQuiz(player, key, day = currentGlobalDay(), lang = "ja") {
  // 言語が違っても並びと正解の番号は同じ(英語版は日本語版と同じ並びで持っている)
  const src = (lang === "en" ? TRADE_QUIZ_EN[key] : null) ?? TRADE_QUIZ[key] ?? [];
  const rng = mulberry32(hashStr(`${player.id ?? player.name}:${key}:${day}`));
  return src.slice(0, TRADE_QUIZ_SIZE).map(([q, right, ...wrong]) => {
    const opts = [right, ...wrong].map((text) => ({ text, ok: text === right }));
    for (let i = opts.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [opts[i], opts[j]] = [opts[j], opts[i]]; }
    return { q, options: opts.map((o) => o.text), answer: opts.findIndex((o) => o.ok) };
  });
}

// 受けられるか。同じ日にもう受けていたら、翌日以降。
export function canTakeExam(player, key, day = currentGlobalDay()) {
  if (!TRADE_BY_KEY[key]) return { ok: false, reason: "noTrade" };
  if (hasTradeLicense(player, key)) return { ok: false, reason: "owned" };
  const last = readJson(player, TRY_KEY)[key];
  if (typeof last === "number" && last >= day) return { ok: false, reason: "today" };
  return { ok: true };
}

// 採点して、合格なら付与する。answers = 各問の選んだ番号(未回答は -1)。
export function submitExam(player, key, answers, day = currentGlobalDay(), lang = "ja") {
  const can = canTakeExam(player, key, day);
  if (!can.ok) return { ok: false, reason: can.reason };
  const quiz = buildQuiz(player, key, day, lang);
  let score = 0;
  const missed = [];
  quiz.forEach((item, i) => { if (answers[i] === item.answer) score++; else missed.push(i); });
  const tries = readJson(player, TRY_KEY); tries[key] = day; writeJson(player, TRY_KEY, tries);
  const pass = score >= TRADE_PASS_SCORE;
  if (pass) { const lic = tradeLicenses(player); lic[key] = { day, score }; writeJson(player, LIC_KEY, lic); }
  return { ok: true, pass, score, total: quiz.length, need: TRADE_PASS_SCORE, missed, quiz };
}

// ---------- 専用クエスト ----------
const rewardBase = (job, count) => (TRADE_BASE_WAGE + getItemBasePriceExact(job.itemId) * count * TRADE_GOODS_RATE) * getPolicyParam("trade_license_reward_mult");

export function buildTradeListing(key, day = currentGlobalDay()) {
  const t = TRADE_BY_KEY[key];
  if (!t || !t.jobs.length) return null;
  const rng = mulberry32(day * 7681 + hashStr(key));
  const job = t.jobs[Math.floor(rng() * t.jobs.length)];
  const count = job.countMin + Math.floor(rng() * (job.countMax - job.countMin + 1));
  const base = rewardBase(job, count);
  return {
    id: `t_${day}_${key}`,
    kind: "quest",
    issuer: { type: "hrmhrm", id: null },
    questType: "delivery",
    title: job.name,
    requirement: { itemId: job.itemId, count },
    reward: { amount: Math.round(base * getPriceLevel()), base, currency: "emerald" },
    slots: null,
    category: tradeCategory(key),
    jobKey: job.key,
    createdAt: day
  };
}
// そのプレイヤーが持つ職能ライセンスの、今日の専用クエスト
export function getTradeBoard(player, day = currentGlobalDay()) {
  return ownedTradeKeys(player).map((k) => buildTradeListing(k, day)).filter(Boolean);
}
// 掲示のIDから(全ライセンス分を作って)探す。受注・詳細表示用。
export function findTradeListing(id, day = currentGlobalDay()) {
  const m = /^t_(\d+)_(\w+)$/.exec(id ?? "");
  if (!m || Number(m[1]) !== day) return null; // 今日の分だけ
  return buildTradeListing(m[2], day);
}
