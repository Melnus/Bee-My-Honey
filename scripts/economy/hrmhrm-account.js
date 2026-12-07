// economy/hrmhrm-account.js — HRMHRM(運営の会社)の口座を用意する。旧 economy/hrmhrm.js の一部。
// core-registry.js などが、hrmhrm.js(週次の精算・村の需要まで読む大きな部品)を経由せずに口座だけ作れるように分けた。
import { getEntityAccount, createEntityAccount } from "./account.js";
import { scaleE } from "./price-level.js";

export const HRMHRM_ID = "hrmhrm";
export const HRMHRM_INITIAL = {
  cashBase: 40000,
  holdings: { gold_ingot: 50000, diamond: 20000 } // 個数(ベース価格で金約2.7万E・ダイヤ約3万E相当)
};

export function ensureHrmhrmAccount() {
  const existing = getEntityAccount(HRMHRM_ID);
  if (existing) return existing;
  return createEntityAccount({
    id: HRMHRM_ID, type: "hrmhrm", name: { ja: "HRMHRM Partners HLD", en: "HRMHRM Partners HLD" },
    cash: Math.round(scaleE(HRMHRM_INITIAL.cashBase)), holdings: { ...HRMHRM_INITIAL.holdings }
  });
}
