import { world } from "@minecraft/server";
import { ActionFormData } from "@minecraft/server-ui";
import { getLang, t } from "../i18n/lang.js";
import { STR } from "../i18n/strings.js";
import { itemLabel } from "../economy/item-names.js";
import { getEntityAccount } from "../economy/account.js";
import { loadCore, saveCore } from "../economy/core-registry.js";
import { getPriceLevel } from "../economy/price-level.js";
import {
  HOLDING_KINDS, HOLDING_KINDS_DATA, BUILD_DAYS, ANY_LOG, priceOf, progress, refreshPhases, startBuild, cancelBuild,
  reserveFromStock, buyMissing, specialOrder, specialOrderQuote, groupsOf, chooseLine, outputPerDay, physicalBonus, switchCost, buildingDoneDay
} from "../economy/holdings.js";

// ==========================================
// 保有施設の画面(0.7.0)/ Facilities UI
// 会社コア → 保有施設。社長だけが投資・中止・ライン設定ができる(メンバーは見るだけ)。
// ==========================================
const warn = (e) => console.warn("[BeeMyHoney] holdings UI error: " + e);
const fmtN = (n) => Math.round(n).toLocaleString("en-US");
const nameOf = (kind, lang) => (lang === "en" ? HOLDING_KINDS_DATA[kind].en : HOLDING_KINDS_DATA[kind].ja);
const goodName = (id, lang) => (id === ANY_LOG ? t(lang, STR.holdAnyLog) : itemLabel(id, lang));

function load(id) {
  const core = loadCore(id);
  if (core && refreshPhases(core)) saveCore(core);
  return core;
}
const isOwner = (core, player) => core.ownerId === player.id;
const cashOf = (core) => Math.floor(getEntityAccount(core.id)?.cash ?? 0);

// 権利を取ってから建物が完成するまでの状態の言葉(権利のみ / 台座を建築済み)
function buildingStatus(core, kind, lang, pr, day) {
  if (!core.holdings?.[kind]?.physical) return t(lang, STR.holdStateRight, pr.have, pr.total);
  const dd = buildingDoneDay(core, kind);
  return dd === null || day >= dd ? t(lang, STR.holdStateBaseDone) : t(lang, STR.holdStateBase, dd - day);
}

function stateText(core, kind, lang) {
  const h = core.holdings?.[kind];
  const day = world.getDay();
  if (!h) return t(lang, STR.holdStateNone);
  const pr = progress(core, kind);
  if (h.phase === "building") return buildingStatus(core, kind, lang, pr, day);
  if (!h.line) return t(lang, STR.holdStateBuilt);
  const item = itemLabel(h.line.itemId, lang);
  if (day < h.line.activeDay) return t(lang, STR.holdStateStarting, h.line.activeDay - day, item);
  return t(lang, STR.holdStateRunning, outputPerDay(core, kind, h.line.itemId), item);
}

export function openHoldingsMenu(player, id, onBack) {
  const core = load(id);
  const lang = getLang(player);
  if (!core) return;
  const lines = HOLDING_KINDS.map((k) => t(lang, STR.holdLine, nameOf(k, lang), stateText(core, k, lang))).join("\n");
  const form = new ActionFormData().title(t(lang, STR.holdTitle)).body(t(lang, STR.holdTopBody, fmtN(cashOf(core)), lines));
  for (const k of HOLDING_KINDS) form.button(nameOf(k, lang));
  form.button(t(lang, STR.holdBtnClose));
  form.show(player).then((r) => {
    if (r.canceled || r.selection === HOLDING_KINDS.length) return onBack?.();
    openFacility(player, id, HOLDING_KINDS[r.selection], onBack);
  }).catch(warn);
}

function goodsLines(core, kind, lang, withProgress) {
  const h = core.holdings?.[kind];
  const need = HOLDING_KINDS_DATA[kind].goods;
  const pr = progress(core, kind);
  return Object.entries(need).map(([gid, n]) => {
    const got = withProgress ? n - (pr.missing[gid] ?? 0) : 0;
    return t(lang, STR.holdGoodsLine, goodName(gid, lang), withProgress ? got : 0, n);
  }).join("\n");
}

function openFacility(player, id, kind, onBack) {
  const core = load(id);
  const lang = getLang(player);
  if (!core) return;
  const owner = isOwner(core, player);
  const back = () => openHoldingsMenu(player, id, onBack);
  const h = core.holdings?.[kind];
  const name = nameOf(kind, lang);
  const day = world.getDay();

  if (!h) { // 建てる前
    const p = priceOf(kind);
    const goods = Object.entries(HOLDING_KINDS_DATA[kind].goods).map(([gid, n]) => `・${goodName(gid, lang)} x${fmtN(n)}`).join("\n");
    const form = new ActionFormData().title(name).body(t(lang, STR.holdPlanBody, name, goods, fmtN(p.cash), fmtN(p.value), fmtN(cashOf(core)), !!HOLDING_KINDS_DATA[kind].provisional));
    if (owner) form.button(t(lang, STR.holdBtnStart));
    form.button(t(lang, STR.holdBtnClose));
    return form.show(player).then((r) => {
      if (r.canceled || r.selection !== 0 || !owner) return back();
      const c = load(id);
      const res = startBuild(c, kind);
      if (res.ok) { saveCore(c); player.sendMessage(t(lang, STR.holdStarted, name)); return openFacility(player, id, kind, onBack); }
      player.sendMessage(res.reason === "insufficient_funds" ? t(lang, STR.holdNoFunds, fmtN(res.need)) : t(lang, STR.holdExists));
      back();
    }).catch(warn);
  }

  if (h.phase === "building") {
    const pr = progress(core, kind);
    const missing = pr.complete ? t(lang, STR.holdMatNone) : t(lang, STR.holdMatMissing, Object.entries(pr.missing).map(([gid, n]) => `・${goodName(gid, lang)} x${fmtN(n)}`).join("\n"));
    const form = new ActionFormData().title(name).body(t(lang, STR.holdBuildingBody, name, buildingStatus(core, kind, lang, pr, day), pr.have, pr.total, missing));
    const acts = [];
    if (owner) {
      if (!pr.complete) { form.button(t(lang, STR.holdBtnReserve)); acts.push("reserve"); form.button(t(lang, STR.holdBtnBuy)); acts.push("buy"); form.button(t(lang, STR.holdBtnOrder, fmtN(specialOrderQuote(core, kind).cost))); acts.push("order"); }
      if (!h.physical) { form.button(t(lang, STR.holdBtnCancel)); acts.push("cancel"); } // 台座を建てたあとは手放せない
    }
    form.button(t(lang, STR.holdBtnClose));
    return form.show(player).then((r) => {
      if (r.canceled || r.selection >= acts.length) return back();
      const act = acts[r.selection];
      const c = load(id);
      if (act === "reserve") {
        const n = reserveFromStock(c, kind); saveCore(c);
        player.sendMessage(n > 0 ? t(lang, STR.holdReserved, fmtN(n)) : t(lang, STR.holdReservedNone));
      } else if (act === "buy") {
        const b = buyMissing(c, kind); saveCore(c);
        player.sendMessage(b.bought > 0 ? t(lang, STR.holdBought, fmtN(b.bought), fmtN(b.spent)) : t(lang, STR.holdBoughtNone));
      } else if (act === "order") {
        const o = specialOrder(c, kind); saveCore(c);
        player.sendMessage(o.bought > 0 ? t(lang, STR.holdOrdered, fmtN(o.bought), fmtN(o.spent)) : t(lang, STR.holdOrderedNone));
      } else return confirmCancel(player, id, kind, onBack);
      openFacility(player, id, kind, onBack);
    }).catch(warn);
  }

  // 完成後
  if (!h.line) {
    const form = new ActionFormData().title(name).body(t(lang, STR.holdLineNoneBody, name));
    if (owner) form.button(t(lang, STR.holdBtnPick));
    form.button(t(lang, STR.holdBtnClose));
    return form.show(player).then((r) => {
      if (r.canceled || r.selection !== 0 || !owner) return back();
      openPickGroup(player, id, kind, onBack, false);
    }).catch(warn);
  }
  const groups = groupsOf(kind);
  const g = groups.find((x) => x.items.some((i) => i.itemId === h.line.itemId));
  const item = itemLabel(h.line.itemId, lang);
  const form = new ActionFormData().title(name)
    .body(t(lang, STR.holdRunningBody, name, outputPerDay(core, kind, h.line.itemId), g ? (lang === "en" ? g.en : g.ja) : "-", item, stateText(core, kind, lang), physicalBonus(core, kind)));
  if (owner) form.button(t(lang, STR.holdBtnSwitch));
  form.button(t(lang, STR.holdBtnClose));
  form.show(player).then((r) => {
    if (r.canceled || r.selection !== 0 || !owner) return back();
    openPickGroup(player, id, kind, onBack, true);
  }).catch(warn);
}

function confirmCancel(player, id, kind, onBack) {
  const lang = getLang(player);
  const core = load(id);
  if (!core?.holdings?.[kind]) return;
  const refund = Math.round(core.holdings[kind].paid * 0.3333);
  new ActionFormData().title(t(lang, STR.holdBtnCancel)).body(t(lang, STR.holdCancelBody, fmtN(refund)))
    .button(t(lang, STR.holdYes)).button(t(lang, STR.holdNo))
    .show(player).then((r) => {
      if (r.canceled || r.selection !== 0) return openFacility(player, id, kind, onBack);
      const c = load(id);
      const res = c ? cancelBuild(c, kind) : { ok: false };
      if (res.ok) { saveCore(c); player.sendMessage(t(lang, STR.holdCancelled, fmtN(res.refund))); return openHoldingsMenu(player, id, onBack); }
      openFacility(player, id, kind, onBack);
    }).catch(warn);
}

function openPickGroup(player, id, kind, onBack, switching) {
  const lang = getLang(player);
  const core = load(id);
  if (!core) return;
  const groups = groupsOf(kind);
  const body = (switching ? t(lang, STR.holdSwitchBody, fmtN(switchCost(kind)), fmtN(cashOf(core))) + "\n\n" : "") + t(lang, STR.holdPickGroup);
  const form = new ActionFormData().title(nameOf(kind, lang)).body(body);
  for (const g of groups) form.button(lang === "en" ? g.en : g.ja);
  form.button(t(lang, STR.holdBtnClose));
  form.show(player).then((r) => {
    if (r.canceled || r.selection === groups.length) return openFacility(player, id, kind, onBack);
    openPickItem(player, id, kind, groups[r.selection], onBack, switching);
  }).catch(warn);
}

function openPickItem(player, id, kind, group, onBack, switching) {
  const lang = getLang(player);
  const core = load(id);
  if (!core) return;
  const gname = lang === "en" ? group.en : group.ja;
  const form = new ActionFormData().title(gname).body(t(lang, STR.holdPickItem, gname));
  for (const it of group.items) form.button(t(lang, STR.holdItemBtn, itemLabel(it.itemId, lang), outputPerDay(core, kind, it.itemId)));
  form.button(t(lang, STR.holdBtnClose));
  form.show(player).then((r) => {
    if (r.canceled || r.selection === group.items.length) return openPickGroup(player, id, kind, onBack, switching);
    const itemId = group.items[r.selection].itemId;
    const c = load(id);
    const res = chooseLine(c, kind, itemId);
    if (res.ok) { saveCore(c); player.sendMessage(t(lang, STR.holdLineSet, itemLabel(itemId, lang), res.activeDay)); }
    else player.sendMessage(res.reason === "insufficient_funds" ? t(lang, STR.holdNoFunds, fmtN(res.need)) : t(lang, STR.holdLineFail));
    openFacility(player, id, kind, onBack);
  }).catch(warn);
}
