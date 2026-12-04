// bi.js — 日英の切り替え(0.7.13)。個人設定の言語(pref_lang → クライアントの言語)に合わせて、ja か en を返す。
import { getLang } from "../i18n/lang.js";

export function isJa(player) { try { return getLang(player) === "ja"; } catch (e) { return true; } }
export function tr(player, ja, en) { return isJa(player) ? ja : en; }

// 建物(制作物)の英語名。データの name は日本語なので、id で引く。
const CUSTOM_EN = {
  "custom:birch_lodge": "Birch Lodge", "custom:bell": "Bell", "custom:mine": "Mine", "custom:port": "Port",
  "custom:warehouse": "Warehouse", "custom:woodshop": "Woodshop", "custom:greenhouse": "Greenhouse", "custom:datacenter": "Data Center"
};
export function customName(player, entry) {
  if (!entry) return "";
  return isJa(player) ? entry.name : (CUSTOM_EN[entry.id] ?? entry.name);
}

// 村の建物(カタログ)の日本語ラベル → 英語。文字列の中の日本語ラベルを置き換える(例: "民家 No.11" → "House No.11")
const VILLAGE_LABEL_EN = [
  ["牧場・柵", "Pasture & fence"], ["街灯・小物", "Lamp & props"], ["舗装・広場", "Paving & plaza"], ["庭・小物", "Garden & props"],
  ["平原の村", "Plains village"], ["砂漠の村", "Desert village"], ["サバンナの村", "Savanna village"], ["雪原の村", "Snowy village"], ["タイガの村", "Taiga village"],
  ["鎧鍛冶", "Armorer"], ["製図家", "Cartographer"], ["釣り小屋", "Fishing hut"], ["皮なめし", "Tannery"], ["道具鍛冶", "Toolsmith"], ["武器鍛冶", "Weaponsmith"],
  ["聖職者", "Cleric"], ["羊飼い", "Shepherd"], ["図書館", "Library"], ["石工", "Mason"], ["農家", "Farmhouse"], ["肉屋", "Butcher"], ["矢師", "Fletcher"],
  ["民家", "House"], ["井戸", "Well"], ["建物", "Building"], ["小物", "Props"], ["畑", "Farm"]
];
export function bldName(player, text) {
  if (isJa(player)) return text;
  let s = String(text);
  for (const [ja, en] of VILLAGE_LABEL_EN) s = s.split(ja).join(en);
  return s;
}

// ---- ワールド(システム)の言語 ----
// 看板やコンソール出力のように、特定のプレイヤーに向けていない文字列に使う。
// 言語は「ホスト(最初に入った人)の言語」に合わせる。誰もいない時は、最後に分かった言語(保存)、なければ日本語。
import { world } from "@minecraft/server";
export function worldLang() {
  try {
    const ps = world.getAllPlayers();
    if (ps.length > 0) {
      const l = getLang(ps[0]);
      try { if (world.getDynamicProperty("bmh:world_lang") !== l) world.setDynamicProperty("bmh:world_lang", l); } catch (e) { /* 保存できなくても動く */ }
      return l;
    }
    const s = world.getDynamicProperty("bmh:world_lang");
    if (s === "ja" || s === "en") return s;
  } catch (e) { /* 読めない時は日本語 */ }
  return "ja";
}
export function trW(ja, en) { return worldLang() === "ja" ? ja : en; }

// 記録(村など)に決めた言語があればそれ、なければワールドの言語。看板のように、その村の全員が同じものを見る文字列用。
export function trR(rec, ja, en) {
  const l = rec && (rec.lang === "ja" || rec.lang === "en") ? rec.lang : worldLang();
  return l === "ja" ? ja : en;
}
