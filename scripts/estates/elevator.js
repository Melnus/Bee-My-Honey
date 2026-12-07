// elevator.js — 村・不動産まわりを機能ごとに分けたファイル
import * as server from "@minecraft/server";
import { ActionFormData } from "@minecraft/server-ui";
import { getBlockSafe } from "../common/util.js";
import { CUSTOMS } from "./customs.js";
import { estCache, estSave, estLive } from "./registry.js";
import { showFormRetry } from "../common/forms.js";
import { reportError } from "../diag/report.js";
import { estateVolumeAt } from "./registry.js";
import { noteError } from "../diag/errors.js";
import { tr, trW } from "../common/bi.js";
import { perfWrap } from "../diag/perf.js";



// ---------- 集積施設のエレベーター (実物の建て付けに合わせた仕様) ----------
// 看板は3種: ①ロビーの「Data Center」②矢印「↑↓」(かご内と乗り場、押すボタン)
// ③階数「2F/3F/4F/R」(1F には無い)。矢印看板を押すと「何階に行きますか？」と聞き、
// 鉄の床 (シャフト内 2x3) が複製式に1マスずつ動いて、行先の階の床面に合う高さで止まる。
// 1F の床の下は虚空なので、ピストンではなく複製 (コピー移動) で動かす。
const ELEV_FLOORS = [
    { label: "1F", dy: 0 }, { label: "2F", dy: 6 }, { label: "3F", dy: 12 },
    { label: "4F", dy: 18 }, { label: "R", dy: 24 },
];

const elevJobs = new Map();
 // estateId -> { rec, targetY, label, riders:Set }
function elevCells(rec, y) {
    const cells = [];
    for (const lx of [51, 52]) for (const lz of [34, 35, 36]) cells.push({ x: rec.ox + lx, y, z: rec.oz + lz }); // 実物変換でシャフト位置が x51..52 に
    return cells;
}

function elevPlatformAt(dim, rec, y) {
    return elevCells(rec, y).every((c) => { const b = getBlockSafe(dim, c); return b && b.typeId === "minecraft:iron_block"; });
}

function elevAdopt(dim, rec) {
    // 記録上の高さに床が無ければシャフト内を探して拾い直す (移動中に閉じた時などの復旧)
    if (typeof rec.elev?.y === "number" && elevPlatformAt(dim, rec, rec.elev.y)) return;
    for (let y = rec.oy; y <= rec.oy + 24; y++) {
        if (elevPlatformAt(dim, rec, y)) { rec.elev = { y }; estSave(rec); return; }
    }
    for (const c of elevCells(rec, rec.oy)) { const b = getBlockSafe(dim, c); if (b) { try { b.setType("minecraft:iron_block"); } catch (e) { noteError("estates/elevator:elevAdopt:L40", e); } } }
    rec.elev = { y: rec.oy };
    estSave(rec);
}

function elevWriteSign(dim, rec, lx, y, lz, text) {
    const b = getBlockSafe(dim, { x: rec.ox + lx, y, z: rec.oz + lz });
    if (!b) return trW("セルが読めない", "unreadable cell");
    try {
        const sign = b.getComponent("minecraft:sign");
        if (!sign || typeof sign.setText !== "function") { reportError("エレベーター看板", new Error(`看板コンポーネントがありません (${b.typeId})`)); return b.typeId; }
        const cur = typeof sign.getText === "function" ? sign.getText() : null;
        if (cur !== text) {
            if (sign.isWaxed && typeof sign.setWaxed === "function") { try { sign.setWaxed(false); } catch (e) { noteError("estates/elevator:elevWriteSign:L53", e); } }
            sign.setText(text);
        }
        // 施設の看板はワックスがけする (プレイヤーに書き換えられないように)
        if (typeof sign.setWaxed === "function" && !sign.isWaxed) { try { sign.setWaxed(true); } catch (e) { noteError("estates/elevator:elevWriteSign:L57", e); } }
        return null;
    } catch (e) { reportError("エレベーター看板", e); return b.typeId; }
}

export function initElevator(dim, rec) {
    // 看板の位置は実物変換後の座標 (シャフト x51..52、名前看板はロビー x33)
    const bad = new Map();
    const put = (lx, y, lz, text) => { const t = elevWriteSign(dim, rec, lx, y, lz, text); if (t) bad.set(t, (bad.get(t) || 0) + 1); };
    for (const f of ELEV_FLOORS) {
        const y = rec.oy + f.dy + 2;
        put(51, y, 36, "\n↑\n↓");
        put(49, y, 37, "\n↑\n↓");
        if (f.dy > 0) put(52, y, 34, "\n" + f.label);
    }
    put(33, rec.oy + 2, 35, trW("\nデータセンター", "\nData Center"));
    if (bad.size) {
        const detail = [...bad].map(([t, n]) => `${t} x${n}`).join(", ");
        try { server.world.sendMessage(trW(`§c[BMH]§r エレベーター看板を書けませんでした (セルの中身: ${detail})`, `§c[BMH]§r Could not write the elevator signs (cell contents: ${detail})`)); } catch (e) { noteError("estates/elevator:initElevator:L75", e); }
    }
    rec.elev = { y: rec.oy };
    estSave(rec);
}

function elevRestoreFixtures(dim, rec) {
    // 床がシャフトを上下すると、通り道にあるボタンと看板が床に潰されて
    // 消える。移動が終わったら、あるはずの物が無くなっていないか見て、無ければ
    // 戻す (看板は文字も入れ直す)。対象はシャフト内側の3点 x 全階。
    // 看板の種類と向きはエントリのパレットから引く (main.js に直書きしない)
    const dcEntry = CUSTOMS.find((e) => e.id === "custom:datacenter");
    const signDef = (facing) => { if (!dcEntry) return null; for (const v of Object.values(dcEntry.palette)) if (v[0].endsWith("_wall_sign") && v[1] && v[1].facing_direction === facing) return v; return null; };
    const s2 = signDef(2), s3 = signDef(3);
    const signId = (s2 || s3 || [null])[0];
    let signPerm2 = null, signPerm3 = null, btnPerm = null;
    try { if (s2) signPerm2 = server.BlockPermutation.resolve(s2[0], s2[1]); } catch (e) { noteError("estates/elevator:elevRestoreFixtures:L91", e); }
    try { if (s3) signPerm3 = server.BlockPermutation.resolve(s3[0], s3[1]); } catch (e) { noteError("estates/elevator:elevRestoreFixtures:L92", e); }
    try { btnPerm = server.BlockPermutation.resolve("minecraft:stone_button", { facing_direction: 5, button_pressed_bit: false }); } catch (e) { noteError("estates/elevator:elevRestoreFixtures:L93", e); }
    const fix = (lx, y, lz, wantId, perm, text) => {
        const b = getBlockSafe(dim, { x: rec.ox + lx, y, z: rec.oz + lz });
        if (!b) return;
        if (b.typeId === wantId) { if (text) elevWriteSign(dim, rec, lx, y, lz, text); return; }
        try { if (perm) b.setPermutation(perm); else b.setType(wantId); } catch (e) { noteError("estates/elevator:fix:L98", e); }
        const nb = getBlockSafe(dim, b.location);
        if (nb && nb.typeId !== wantId) { try { nb.setType(wantId); if (perm) nb.setPermutation(perm); } catch (e) { noteError("estates/elevator:fix:L100", e); } }
        const nc = getBlockSafe(dim, b.location);
        if (nc && nc.typeId === wantId && text) elevWriteSign(dim, rec, lx, y, lz, text);
    };
    for (const f of ELEV_FLOORS) {
        const y = rec.oy + f.dy + 2;
        fix(51, y, 34, "minecraft:stone_button", btnPerm, null);
        if (signId) fix(51, y, 36, signId, signPerm2, "\n↑\n↓");
        if (f.dy > 0 && signId) fix(52, y, 34, signId, signPerm3, "\n" + f.label);
    }
}

async function openElevatorForm(player, rec) {
    const msg = (m) => { try { player.sendMessage(m); } catch (e) { noteError("estates/elevator:msg:L113", e); } };
    const dim = server.world.getDimension(rec.dim);
    elevAdopt(dim, rec);
        elevRestoreFixtures(dim, rec); // 潰れたままのボタン・看板があれば戻す
    if (elevJobs.has(rec.id)) { msg(tr(player, "§e[BMH エレベーター]§r 移動中です", "§e[BMH Elevator]§r The elevator is moving")); return; }
    const form = new ActionFormData().title(tr(player, "エレベーター", "Elevator")).body(tr(player, "何階に行きますか？", "Which floor?"));
    for (const f of ELEV_FLOORS) form.button(f.label === "R" ? tr(player, "R (屋上)", "R (Roof)") : f.label);
    const res = await showFormRetry(player, form);
    if (!res || res.canceled || res.selection === undefined) return;
    const f = ELEV_FLOORS[res.selection];
    const targetY = rec.oy + f.dy;
    if (targetY === rec.elev.y) { msg(tr(player, `§e[BMH エレベーター]§r すでに ${f.label} にいます`, `§e[BMH Elevator]§r You are already on ${f.label}`)); return; }
    elevJobs.set(rec.id, { rec, targetY, label: f.label, riders: new Set([player.id]) });
}

function stepElevators() {
    for (const [id, job] of [...elevJobs]) {
        const rec = job.rec;
        if (!estLive(estCache.get(rec.id))) { elevJobs.delete(id); continue; } // 解体されたら止める
        try {
            const dim = server.world.getDimension(rec.dim);
            const cur = rec.elev.y;
            if (cur === job.targetY) {
                elevJobs.delete(id);
                estSave(rec);
                elevRestoreFixtures(dim, rec); // 通り道で潰れたボタン・看板を戻す
                for (const p of server.world.getAllPlayers()) if (job.riders.has(p.id)) { try { p.sendMessage(tr(p, `§e[BMH エレベーター]§r ${job.label} に着きました`, `§e[BMH Elevator]§r Arrived at ${job.label}`)); } catch (e) { noteError("estates/elevator:stepElevators:L139", e); } }
                continue;
            }
            const dy = Math.sign(job.targetY - cur);
            const riders = server.world.getAllPlayers().filter((p) => {
                if (p.dimension.id !== rec.dim) return false;
                const l = p.location;
                const fx = Math.floor(l.x), fz = Math.floor(l.z);
                return fx >= rec.ox + 51 && fx <= rec.ox + 52 && fz >= rec.oz + 34 && fz <= rec.oz + 36 && l.y >= cur + 0.5 && l.y <= cur + 2.5;
            });
            for (const c of elevCells(rec, cur)) { const b = getBlockSafe(dim, c); if (b) { try { b.setType("minecraft:air"); } catch (e) { noteError("estates/elevator:stepElevators:L149", e); } } }
            for (const c of elevCells(rec, cur + dy)) { const b = getBlockSafe(dim, c); if (b) { try { b.setType("minecraft:iron_block"); } catch (e) { noteError("estates/elevator:stepElevators:L150", e); } } }
            for (const p of riders) {
                job.riders.add(p.id);
                try { p.teleport({ x: p.location.x, y: p.location.y + dy, z: p.location.z }); } catch (e) { noteError("estates/elevator:stepElevators:L153", e); }
            }
            rec.elev.y = cur + dy;
        } catch (e) {
            elevJobs.delete(id);
            reportError("エレベーター", e);
        }
    }
}

// このファイルの起動時の処理(購読・定期処理)。main.js が決まった順に呼ぶ。
export function init_elevator() {

try { server.system.runInterval(perfWrap("elevator.tick", () => { if (elevJobs.size) stepElevators(); }), 2); } catch (e) { noteError("estates/elevator:init_elevator:L166", e); }

try {
    server.world.beforeEvents.playerInteractWithBlock.subscribe((ev) => {
        if (!ev.isFirstEvent) return;
        const { player, block } = ev;
        if (!block || !block.typeId.includes("sign")) return;
        const e = estateVolumeAt(block.location, block.dimension?.id);
        if (!e || e.customId !== "custom:datacenter" || (e.rot || 0) !== 0) return;
        let text = "";
        try { text = block.getComponent("minecraft:sign")?.getText() ?? ""; } catch (e) { noteError("estates/elevator:(コールバック: subscribe):L176", e); }
        if (!text.includes("↑")) return;
        ev.cancel = true;
        server.system.run(() => { openElevatorForm(player, e).catch((err) => reportError("エレベーター", err, player)); });
    });
} catch (e) { noteError("estates/elevator:init_elevator:L181", e); }
}
