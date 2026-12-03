import { ActionFormData, ModalFormData } from "@minecraft/server-ui";
import { getLang, t } from "../i18n/lang.js";
import { STR } from "../i18n/strings.js";
import { itemLabel } from "../economy/item-names.js";
import { getPolicyParam } from "../economy/policy.js";
import { TRADE_LICENSES, TRADE_BY_KEY, TRADE_PASS_SCORE, TRADE_QUIZ_SIZE } from "../data/trade-license-data.js";
import { hasTradeLicense, ownedTradeKeys, canTakeExam, buildQuiz, submitExam } from "../economy/trade-license.js";
import { noteError } from "../diag/errors.js";

// ==========================================
// ライセンスセンター(HRMHRM のメニューから) / License Center
// 職業の一覧 → 職業の詳細 → 試験(1画面に10問のドロップダウン) → 結果
// ==========================================
const fail = (e) => noteError("ui/trade-license-menu", e);

export function openLicenseCenter(player, back) {
  const lang = getLang(player);
  const owned = ownedTradeKeys(player).length;
  const form = new ActionFormData().title(t(lang, STR.tradeCenterTitle)).body(t(lang, STR.tradeCenterBody, owned, TRADE_LICENSES.length, TRADE_PASS_SCORE, TRADE_QUIZ_SIZE));
  for (const tr of TRADE_LICENSES) form.button(t(lang, STR.tradeCenterLine, t(lang, tr.name), hasTradeLicense(player, tr.key)));
  form.button(t(lang, STR.back));
  form.show(player).then((res) => {
    if (res.canceled || res.selection === TRADE_LICENSES.length) return back?.();
    return openTradeDetail(player, TRADE_LICENSES[res.selection].key, back);
  }).catch(fail);
}

function openTradeDetail(player, key, back) {
  const lang = getLang(player);
  const tr = TRADE_BY_KEY[key];
  const can = canTakeExam(player, key);
  const state = hasTradeLicense(player, key) ? t(lang, STR.tradeStateOwned) : can.reason === "today" ? t(lang, STR.tradeStateToday) : t(lang, STR.tradeStateNone);
  const jobs = tr.jobs.map((j) => `${t(lang, j.name)}(${itemLabel(j.itemId, lang)})`).join(" / ");
  const mult = Math.round(getPolicyParam("trade_license_reward_mult") * 100) / 100;
  const form = new ActionFormData().title(t(lang, tr.name)).body(t(lang, STR.tradeDetailBody, t(lang, tr.name), t(lang, tr.desc), state, TRADE_PASS_SCORE, TRADE_QUIZ_SIZE, mult, jobs));
  if (can.ok) form.button(t(lang, STR.tradeBtnExam));
  form.button(t(lang, STR.back));
  form.show(player).then((res) => {
    if (res.canceled) return openLicenseCenter(player, back);
    if (can.ok && res.selection === 0) return openExam(player, key, back);
    return openLicenseCenter(player, back);
  }).catch(fail);
}

function openExam(player, key, back) {
  const lang = getLang(player);
  const tr = TRADE_BY_KEY[key];
  const quiz = buildQuiz(player, key, undefined, lang);
  const form = new ModalFormData().title(t(lang, STR.tradeExamTitle, t(lang, tr.name)));
  form.label?.(t(lang, STR.tradeExamNote, TRADE_PASS_SCORE, quiz.length));
  quiz.forEach((item, i) => form.dropdown(`${i + 1}. ${item.q}`, [t(lang, STR.tradeExamPick), ...item.options], { defaultValueIndex: 0 }));
  form.submitButton?.(t(lang, STR.tradeBtnExam));
  form.show(player).then((res) => {
    if (res.canceled || !res.formValues) return openTradeDetail(player, key, back);
    // label を使った場合は、先頭に値(undefined)が入る。ドロップダウンの値だけ取り出す。
    const picks = res.formValues.filter((v) => typeof v === "number").map((v) => v - 1);
    const r = submitExam(player, key, picks, undefined, lang);
    if (!r.ok) { player.sendMessage(r.reason === "today" ? t(lang, STR.tradeAlreadyToday) : t(lang, STR.tradeAlreadyOwned)); return openLicenseCenter(player, back); }
    const name = t(lang, tr.name);
    let body = r.pass ? t(lang, STR.tradeResultPass, name, r.score, r.total) : t(lang, STR.tradeResultFail, name, r.score, r.total, r.need);
    if (r.missed.length) body += `\n\n${t(lang, STR.tradeMissedHead)}\n` + r.missed.map((i) => t(lang, STR.tradeMissedLine, i + 1, r.quiz[i].q)).join("\n");
    const out = new ActionFormData().title(t(lang, STR.tradeExamTitle, name)).body(body).button(t(lang, STR.back));
    return out.show(player).then(() => openLicenseCenter(player, back));
  }).catch(fail);
}
