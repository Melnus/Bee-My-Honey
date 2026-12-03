import { ActionFormData, ModalFormData } from "@minecraft/server-ui";
import { getLang, t } from "../i18n/lang.js";
import { STR } from "../i18n/strings.js";
import { getAccount } from "../economy/bank.js";
import { issueGiftCard, redeemGiftCard, issuedCards, prettyCard, GC_MAX } from "../economy/gift-card.js";
import { noteError } from "../diag/errors.js";

// 取引所の無形販売所(ギフトカード)。コールドウォレットの後継。economy/gift-card.js が本体。
const warn = (e) => { console.warn("[BeeMyHoney] UI error: " + e); noteError("ui/gift-card-menu", e); };

export function openGiftCardShop(player, onBack) {
  const lang = getLang(player);
  const form = new ActionFormData().title(t(lang, STR.gcTitle)).body(t(lang, STR.gcBody, getAccount(player).honeycomb))
    .button(t(lang, STR.gcBtnBuy)).button(t(lang, STR.gcBtnRedeem)).button(t(lang, STR.gcBtnHistory)).button(t(lang, STR.back));
  form.show(player).then((res) => {
    if (res.canceled || res.selection === 3) return onBack?.();
    if (res.selection === 0) return openBuy(player, onBack);
    if (res.selection === 2) return openHistory(player, onBack);
    return openRedeem(player, onBack);
  }).catch(warn);
}

function openBuy(player, onBack) {
  const lang = getLang(player);
  const have = getAccount(player).honeycomb;
  new ModalFormData().title(t(lang, STR.gcBuyTitle)).textField(t(lang, STR.gcBuyLabel, have), "100", { defaultValue: "" })
    .show(player).then((res) => {
      if (res.canceled) return openGiftCardShop(player, onBack);
      const n = Number(String(res.formValues?.[0] ?? "").trim());
      const r = issueGiftCard(player, Number.isInteger(n) ? n : 0);
      if (!r.ok) {
        player.sendMessage(r.reason === "insufficient_funds" ? t(lang, STR.gcBuyShort) : t(lang, STR.gcBuyBad, GC_MAX));
        return openGiftCardShop(player, onBack);
      }
      player.sendMessage(t(lang, STR.gcBuyDone, r.amount));
      player.sendMessage("§f" + prettyCard(r.card)); // チャットにも残す(あとから見返せる)。区切りを入れた書き写し用の見た目
      // 文字列をコピーできる端末のために、入力欄に入れて見せる。書き写す場合は、ラベルの区切り入りの形でよい
      new ModalFormData().title(t(lang, STR.gcCardTitle)).textField(t(lang, STR.gcCardLabel, prettyCard(r.card)), "", { defaultValue: r.card })
        .show(player).then(() => openGiftCardShop(player, onBack)).catch(warn);
    }).catch(warn);
}

// 発行したカードの控え(新しい順に20枚)。コピーできなくても、ここで見直して書き写せる。
function openHistory(player, onBack) {
  const lang = getLang(player);
  const list = issuedCards(player);
  const body = list.length ? list.map((c) => t(lang, STR.gcHistoryLine, c.day, prettyCard(c.card))).join("\n") : t(lang, STR.gcHistoryNone);
  new ActionFormData().title(t(lang, STR.gcHistoryTitle)).body(t(lang, STR.gcHistoryBody) + "\n\n" + body)
    .button(t(lang, STR.back)).show(player).then(() => openGiftCardShop(player, onBack)).catch(warn);
}

function openRedeem(player, onBack) {
  const lang = getLang(player);
  new ModalFormData().title(t(lang, STR.gcRedeemTitle)).textField(t(lang, STR.gcRedeemLabel), "name#123456789:1000", { defaultValue: "" })
    .show(player).then((res) => {
      if (res.canceled) return openGiftCardShop(player, onBack);
      const r = redeemGiftCard(player, res.formValues?.[0]);
      if (r.ok) player.sendMessage(t(lang, STR.gcRedeemDone, r.amount, r.name));
      else player.sendMessage(r.reason === "used" ? t(lang, STR.gcRedeemUsed) : r.reason === "disabled" ? t(lang, STR.gcRedeemOff) : r.reason === "locked" ? t(lang, STR.gcRedeemLocked, r.waitMin) : r.reason === "invalid" ? t(lang, r.locked ? STR.gcRedeemInvalidLock : STR.gcRedeemInvalid, r.left) : t(lang, STR.gcRedeemBad));
      openGiftCardShop(player, onBack);
    }).catch(warn);
}
