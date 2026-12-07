// villages/villager.js — 村人の職業と、バニラ日課の復元(旧 villages/villages.js)
import * as server from "@minecraft/server";
import { valid } from "../common/util.js";
import { isBabyV } from "./stock.js";
import { noteError } from "../diag/errors.js";

// ---------- 職業とバニラ日課の基礎 ----------
// 職業は variant で読む。バニラ日課の復元は bmh:fix(旧版で日課グループを
// 失った個体の修復)だけに残し、常駐の付け替えは 0.1.0 で廃止した。
function isWorkTime() {
    let t = 0;
    try { t = server.world.getTimeOfDay(); } catch (e) { noteError("villages/villager:isWorkTime:L21", e); return false; }
    return t < 8000 || (t >= 10000 && t < 12000);
}

const PROF_BY_VARIANT = { 0: "unskilled", 1: "farmer", 2: "fisher", 3: "shepherd", 4: "fletcher", 5: "librarian", 6: "cartographer", 7: "cleric", 8: "armorer", 9: "weaponsmith", 10: "toolsmith", 11: "butcher", 12: "leatherworker", 13: "mason", 14: "nitwit" };

export function professionOf(v) {
    try { return PROF_BY_VARIANT[v.getComponent("minecraft:variant")?.value] ?? null; } catch (e) { noteError("villages/villager:professionOf:L28", e); return null; }
}

const WORK_EVENT = { farmer: "minecraft:schedule_work_farmer", fisher: "minecraft:schedule_work_fisher", librarian: "minecraft:schedule_work_librarian" };

function vanillaScheduleEvent(prof, tod) {
    if (tod >= 12000) return "minecraft:schedule_bed_villager";
    if (tod >= 11000) return "minecraft:schedule_home_villager";
    if (tod >= 8000 && tod < 10000) return "minecraft:schedule_gather_villager";
    if (prof === "unskilled" || prof === "nitwit") return "minecraft:schedule_wander_villager";
    return WORK_EVENT[prof] ?? "minecraft:schedule_work_pro_villager";
}

export function restoreVanillaSchedule(v) {
    if (!valid(v) || isBabyV(v)) return;
    let tod = 0;
    try { tod = server.world.getTimeOfDay(); } catch (e) { noteError("villages/villager:restoreVanillaSchedule:L44", e); return; }
    try { v.triggerEvent(vanillaScheduleEvent(professionOf(v), tod)); } catch (e) { noteError("villages/villager:restoreVanillaSchedule:L44", e); }
}

// 生産の対象: 仕事時間・大人・職業持ち・寝ていない
export function onDuty(v) {
    if (isBabyV(v) || !isWorkTime()) return false;
    try { if (v.isSleeping === true) return false; } catch (e) { noteError("villages/villager:onDuty:L50", e); }
    const pr = professionOf(v);
    return !!pr && pr !== "unskilled" && pr !== "nitwit";
}
