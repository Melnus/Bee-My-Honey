// port.js — 村・不動産まわりを機能ごとに分けたファイル
import * as server from "@minecraft/server";
import { ActionFormData } from "@minecraft/server-ui";
import { CUSTOMS, rotPoint } from "./customs.js";
import { estCache, estLoad, estLive } from "./registry.js";
import { showFormRetry } from "../common/forms.js";
import { noteError } from "../diag/errors.js";
import { tr, customName } from "../common/bi.js";


// ---------- 港のワープ網 (Village Library v020-v023 の移植) ----------
// 港 (制作物) がそのまま港の登録になる。鉄コンテナのタップで行き先の一覧の
// 窓が開く (で server-ui 解禁に合わせてライブラリ式の窓に戻した)。
// コンテナのセルは制作物の保護に含まれていて壊せない。
function portEstates() {
    estLoad();
    return [...estCache.values()].filter((e) => estLive(e) && e.customId === "custom:port").map((e) => ({ id: e.id, ox: e.ox, oy: e.oy, oz: e.oz, dim: e.dim, rot: e.rot || 0 }));
}

export function portTapAt(pos, dimId) {
    const c = CUSTOMS.find((x) => x.id === "custom:port");
    if (!c || !c.port) return undefined;
    for (const p of portEstates()) {
        if (p.dim !== dimId) continue;
        const w = pos.y - p.oy + (c.depth || 0);
        const hit = c.port.tap.some(([tx, ty, tz]) => {
            if (ty !== w) return false;
            const [rx, rz] = rotPoint(tx, tz, c.w, c.d, p.rot || 0);
            return p.ox + rx === pos.x && p.oz + rz === pos.z;
        });
        if (hit) return p;
    }
    return undefined;
}

function portName(list, p, player) { return tr(player, `港${list.indexOf(p) + 1} (${p.ox}, ${p.oz})`, `Port ${list.indexOf(p) + 1} (${p.ox}, ${p.oz})`); }

async function showPortMenu(player, fromPort) {
    const msg = (m) => { try { player.sendMessage(m); } catch (e) { noteError("estates/port:msg:L36", e); } };
    const list = portEstates();
    const others = list.filter((p) => p.id !== fromPort.id);
    if (!others.length) { msg(tr(player, "§b[BMH 港]§r 行き先の港がまだありません (港は2つ以上で繋がります)", "§b[BMH Port]§r There is no destination port yet (ports connect when there are two or more)")); return; }
    const form = new ActionFormData().title(tr(player, "港", "Port")).body(tr(player, "行き先を選んでください", "Choose a destination"));
    for (const p of others) form.button(portName(list, p, player));
    const res = await showFormRetry(player, form);
    if (!res || res.canceled || res.selection === undefined) return;
    const target = others[res.selection];
    if (target) warpToPort(player, target);
}

function warpToPort(player, target) {
    const msg = (m) => { try { player.sendMessage(m); } catch (e) { noteError("estates/port:msg:L49", e); } };
    const c = CUSTOMS.find((x) => x.id === "custom:port");
    const [blx, blz] = (c && c.port && c.port.landing) || [20, 20];
    const [lx, lz] = c ? rotPoint(blx, blz, c.w, c.d, target.rot || 0) : [blx, blz];
    let dim;
    try { dim = server.world.getDimension(target.dim); } catch (e) { noteError("estates/port:warpToPort:L55", e); msg(tr(player, "§c[BMH 港]§r 移動先のディメンションが見つかりません", "§c[BMH Port]§r The destination dimension was not found")); return; }
    try { player.teleport({ x: target.ox + lx + 0.5, y: target.oy, z: target.oz + lz + 0.5 }, { dimension: dim, rotation: { x: 0, y: 135 + (target.rot || 0) * 90 } }); }
    catch (e) { noteError("estates/port:warpToPort:L57", e); msg(tr(player, "§c[BMH 港]§r 移動できませんでした", "§c[BMH Port]§r Could not travel")); return; }
    msg(tr(player, `§b[BMH 港]§r ${portName(portEstates(), target, player)}に到着しました`, `§b[BMH Port]§r Arrived at ${portName(portEstates(), target, player)}`));
}


// ---------- 窓口タップで建物の情報を窓で出す ----------
// 窓口 = 建物コア ()。鉱山と港は専用の窓口 (入口/コンテナ) があるので対象外。
// 生産物の表示は BMH が実データを繋ぐまでの仮表示 (ライブラリ v053 と同じ表)。
const PRODUCES_CUSTOM = {
    "custom:woodshop": "原木・板材・棒・苗木",
    "custom:warehouse": "汎用 (植物系・鉱物系以外の資源)",
    "custom:greenhouse": "農作物・種・花",
    "custom:datacenter": "拡張サービス (取引所・倉庫の拡張)",
    "custom:bell": "なし",
    "custom:birch_lodge": "なし",
};
const PRODUCES_CUSTOM_EN = {
    "custom:woodshop": "Logs, planks, sticks, saplings",
    "custom:warehouse": "General (resources other than plants and minerals)",
    "custom:greenhouse": "Crops, seeds, flowers",
    "custom:datacenter": "Extension services (Exchange and warehouse extensions)",
    "custom:bell": "None",
    "custom:birch_lodge": "None",
};

function counterEstateAt(pos, dimId) {
    estLoad();
    for (const e of estCache.values()) {
        if (e.dim !== dimId || !estLive(e)) continue;
        if (e.customId === "custom:mine" || e.customId === "custom:port") continue;
        for (const c of e.counters || []) if (c[0] === pos.x && c[1] === pos.y && c[2] === pos.z) return e;
    }
    return undefined;
}

async function showCoreInfo(player, e) {
    const entry = CUSTOMS.find((c) => c.id === e.customId);
    const form = new ActionFormData()
        .title(entry ? customName(player, entry) : e.customId)
        .body(tr(player, `生産物: ${PRODUCES_CUSTOM[e.customId] || "なし"}\n価格ベース: ${e.price}`, `Products: ${PRODUCES_CUSTOM_EN[e.customId] || "None"}\nPrice base: ${e.price}`));
    form.button(tr(player, "閉じる", "Close"));
    await showFormRetry(player, form);
}

// このファイルの起動時の処理(購読・定期処理)。main.js が決まった順に呼ぶ。
export function init_port() {

try {
    server.world.beforeEvents.playerInteractWithBlock.subscribe((ev) => {
        if (!ev.isFirstEvent) return;
        const { player, block, itemStack } = ev;
        if (!block || block.typeId !== "minecraft:iron_block") return;
        const from = portTapAt(block.location, block.dimension?.id);
        if (!from) return;
        if (itemStack && itemStack.typeId === "minecraft:mace") return;
        ev.cancel = true;
        server.system.run(() => { showPortMenu(player, from).catch((e) => console.warn("[BMH] port menu: " + e)); });
    });
} catch (e) { noteError("estates/port:init_port:L106", e); }

try {
    server.world.beforeEvents.playerInteractWithBlock.subscribe((ev) => {
        if (!ev.isFirstEvent) return;
        const { player, block } = ev;
        if (!block) return;
        const e = counterEstateAt(block.location, block.dimension?.id);
        if (!e) return;
        ev.cancel = true;
        server.system.run(() => { showCoreInfo(player, e).catch((e) => { noteError("estates/port:(コールバック: catch):L116", e); }); });
    });
} catch (e) { noteError("estates/port:init_port:L118", e); }
}
