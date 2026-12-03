// ==========================================
// 個人の表示設定 (サーバー設定ではなく、プレイヤーごとに保存する)
// 既定は「表示する」。オフにした時だけ DP に false を残す。
// 例外: DEFAULT_OFF の項目(チャットの案内など)は既定で「表示しない」。オンにした時だけ DP に true を残す。
// ==========================================
import { noteError } from "../diag/errors.js";

export const PREF_KEYS = ["hint", "progress", "rot", "guide"];
const DEFAULT_OFF = new Set(["guide"]);
const dpKey = (k) => "pref_show_" + k;

export function prefOn(player, key) {
    try { const v = player.getDynamicProperty(dpKey(key)); return DEFAULT_OFF.has(key) ? v === true : v !== false; } catch (e) { noteError("common/prefs:prefOn", e); return true; }
}

export function setPref(player, key, on) {
    if (!PREF_KEYS.includes(key)) return false;
    try { player.setDynamicProperty(dpKey(key), DEFAULT_OFF.has(key) ? (on ? true : undefined) : (on ? undefined : false)); return true; } catch (e) { noteError("common/prefs:setPref", e); return false; }
}
