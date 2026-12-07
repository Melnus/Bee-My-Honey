// build-menu.js — 村・不動産まわりを機能ごとに分けたファイル
import * as server from "@minecraft/server";
import { ActionFormData, ModalFormData } from "@minecraft/server-ui";
import { rotDims, rotPoint, rotCardinal, rotateCustomEntry, CUSTOMS } from "./customs.js";
import { setBmhPoolsProvider, aboveClearGen, foundationLayGen, foundationRemoveGen, sweepEntities, COMPANY_CUSTOMS, footprintConflicts, baseMaterialsOf, itemNameJa, matsList, matsText, payForBuild, probePay, startCustomBuild } from "./estates.js";
import { estateVolumeAt, estCache, estLoad, estLive } from "./registry.js";
import { askYesNo, showFormRetry } from "../common/forms.js";
import { confirmDemolish, demolishGen, demolishPrompts } from "./demolish.js";
import { structAt, structDestroy, structRegAdd } from "./structs.js";
import { BIOMES, BUILDINGS, COSTS, DOORS } from "../villages/village-data.js";
import { siteOf } from "../villages/engine.js";
import { refreshVillages } from "../villages/index.js";
import { shared } from "../common/state.js";
import { prefOn } from "../common/prefs.js";
import { gauge } from "./mine.js";
import { buildWarehouseFromBone } from "../villages/villages.js";
import { villageRecordNear, whCache, bellsOf } from "../villages/store.js";
import { payLandWork, landWorkLevel, buildPoolsDoc, handlePoolPay, handlePoolRefund, boneQuote, payVillageBuild, payVillageRefund, generalBuildQuote, payGeneralBuild } from "../economy/rvb-link.js";
import { reportError } from "../diag/report.js";
import { DEFAULT_Y, setBlockedProvider, resolveOrigin, scanDistrict, buildDistrict, plotFeeOf, gradeFeeOf, REFUSE_TEXT, REFUSE_TEXT_EN, PITCH } from "./plots.js";
import { whRebuildSet } from "../villages/store.js";
import { gradeRequest } from "./grade.js";
import { noteError } from "../diag/errors.js";
import { tr, customName, isJa, bldName } from "../common/bi.js";
import { itemLabel } from "../economy/item-names.js";


// 区画整備で均してはいけない場所: 登録された建物、村(鐘のまわり56マス)。10マスごとのセルの集合で返す。
setBlockedProvider((dimId) => {
    const cells = new Set();
    const addRect = (x0, z0, x1, z1) => { for (let cz = Math.floor(z0 / 10); cz <= Math.floor(z1 / 10); cz++) for (let cx = Math.floor(x0 / 10); cx <= Math.floor(x1 / 10); cx++) cells.add(`${cx},${cz}`); };
    estLoad();
    for (const e of estCache.values()) if (estLive(e) && e.dim === dimId) addRect(e.ox, e.oz, e.ox + e.w - 1, e.oz + e.d - 1);
    for (const rec of whCache.values()) {
        if (rec.dim !== dimId) continue;
        for (const bl of bellsOf(rec)) if (bl) addRect(bl[0] - 56, bl[2] - 56, bl[0] + 56, bl[2] + 56);
    }
    return cells;
});

// ---------- プレビュー (Village Library v021 の移植) ----------
// 建物を選んで向きを決めたら、完成像をパーティクルの枠で薄く表示する。
// 骨ブロックを紙でタップすると確定 (素材の確認へ進む)。8ブロック離れるか
// 15秒経つと取消。地形は一切触らない。制作物は層データがあるので実際の形の
// 輪郭も出す。
const previews = new Map();
 // playerId -> { player, dim, bone, kind, entry, item, rot, expires }
const PREVIEW_TICKS = 300;

export function startPreview(player, bone, kind, payload, rot, name) {
    previews.set(player.id, { player, dim: player.dimension, bone: { x: bone.x, y: bone.y, z: bone.z }, kind, entry: payload.entry, item: payload.item, rot, expires: server.system.currentTick + PREVIEW_TICKS });
    try { player.sendMessage(tr(player, `§b[BMH]§r 「${name}」のプレビューを表示中です`, `§b[BMH]§r Showing the preview of "${name}"`)); } catch (e) { noteError("estates/build-menu:startPreview:L24", e); }
}

// 建てる原点。区画整備の中なら区画に吸着し、外なら骨ブロック(アンカーつきなら補正)が原点。
function originFor(dimId, bone, entry, rot) {
    const r = resolveOrigin(dimId, bone, entry, rot);
    if (r.origin) return r.origin;
    let origin = { x: bone.x, y: bone.y, z: bone.z };
    if (entry.anchor) { const [ax, az] = rotPoint(entry.anchor[0], entry.anchor[1], entry.w, entry.d, rot); origin = { x: bone.x - ax, y: bone.y, z: bone.z - az }; }
    return origin;
}

function drawPreview(pv) {
    const { dim, rot } = pv;
    let origin = { ...pv.bone };
    let bw, h, bd, base;
    if (pv.kind === "custom") { bw = pv.entry.w; h = pv.entry.h; bd = pv.entry.d; base = pv.entry; }
    else if (pv.kind === "struct") { bw = pv.item[3]; h = pv.item[4]; bd = pv.item[5]; }
    else { bw = 40; h = 40; bd = 40; }
    const [w, d] = rotDims(bw, bd, rot);
    const depth = base ? (base.depth || 0) : 0;
    if (base && base.anchor) { // 描画は配置原点 (北西の角) 基準に直す
        const [ax, az] = rotPoint(base.anchor[0], base.anchor[1], bw, bd, rot);
        origin = { x: origin.x - ax, y: origin.y, z: origin.z - az };
    }
    if (pv.kind === "custom") origin = originFor(dim.id, pv.bone, pv.entry, rot);
    const yBot = origin.y - depth, yTop = origin.y + h - 1;
    const pts = [];
    const P = (x, y, z) => pts.push([x + 0.5, y + 0.5, z + 0.5]);
    for (const y of [yBot, yTop]) {
        for (let x = 0; x < w; x++) { P(origin.x + x, y, origin.z); P(origin.x + x, y, origin.z + d - 1); }
        for (let z = 1; z < d - 1; z++) { P(origin.x, y, origin.z + z); P(origin.x + w - 1, y, origin.z + z); }
    }
    const vStep = h > 12 ? 2 : 1;
    for (let y = yBot; y <= yTop; y += vStep) for (const [cx, cz] of [[0, 0], [w - 1, 0], [0, d - 1], [w - 1, d - 1]]) P(origin.x + cx, y, origin.z + cz);
    if (base) {
        const rc = rotateCustomEntry(base, rot);
        for (let ly = 0; ly < rc.layers.length; ly++) {
            const rows = rc.layers[ly];
            for (let z = 0; z < rows.length; z++) for (let x = 0; x < rows[z].length; x++) {
                if (rows[z][x] === ".") continue;
                const edge = (rows[z - 1]?.[x] ?? ".") === "." || (rows[z + 1]?.[x] ?? ".") === "." || (rows[z][x - 1] ?? ".") === "." || (rows[z][x + 1] ?? ".") === ".";
                if (edge && (x + z + ly) % 2 === 0) P(origin.x + x, origin.y - depth + ly, origin.z + z);
            }
        }
    }
    const capped = pts.length > 900 ? pts.filter((_, i) => i % Math.ceil(pts.length / 900) === 0) : pts;
    try { for (const [x, y, z] of capped) dim.spawnParticle("minecraft:endrod", { x, y, z }); } catch (e) { noteError("estates/build-menu:drawPreview:L61", e); }
}

// 素材リスト・払い元の言葉(言語に合わせる)
const ML = (player, mats) => matsList(mats, 15, isJa(player) ? "ja" : "en");
const MT = (player, mats, n) => matsText(mats, n, isJa(player) ? "ja" : "en");
const srcOf = (player, src) => (isJa(player) ? src : src === "村の倉庫" ? "the village warehouse" : src === "近くのチェスト" ? "nearby chests" : src);
const lackOf = (player, pay) => (isJa(player) || !pay.lackMats ? pay.lack : Object.entries(pay.lackMats).map(([id, n]) => `${itemLabel(id, "en")} x${n}`));

async function openBuildMenu(player, bone) {
    const form = new ActionFormData().title(tr(player, "建てる", "Build")).body(tr(player, "骨ブロックを原点に建てます。建てる時は素材が必要です", "Builds with the bone block as the origin. Materials are needed to build."));
    form.button(tr(player, "村の建物", "Village buildings"));
    for (const c of CUSTOMS) form.button(`${customName(player, c)} (${c.w} x ${c.d})`);
    form.button(tr(player, "整地 40 x 40 x 40", "Level ground 40 x 40 x 40"));
    form.button(tr(player, "区画整備 (碁盤の目)", "Plot layout (grid)"));
    form.button(tr(player, "村の倉庫", "Village warehouse"));
    form.button(tr(player, "閉じる", "Close"));
    const res = await showFormRetry(player, form);
    if (!res || res.canceled || res.selection === undefined) return;
    if (res.selection === 0) { await openVillageBiomes(player, bone); return; }
    if (res.selection === CUSTOMS.length + 1) {
        startPreview(player, bone, "grade", {}, 0, tr(player, "整地", "Levelling"));
        return;
    }
    if (res.selection === CUSTOMS.length + 2) { await openLayoutForm(player, bone); return; }
    if (res.selection === CUSTOMS.length + 3) { try { buildWarehouseFromBone(player, bone); } catch (e) { noteError("estates/build-menu:villageWarehouse", e); } return; }
    if (res.selection === CUSTOMS.length + 4) return;
    const entry = CUSTOMS[res.selection - 1];
    if (entry && entry.id === "custom:datacenter") { startPreview(player, bone, "custom", { entry }, 0, customName(player, entry)); return; } // 集積施設は向き固定
    if (entry) await openDirectionForm(player, bone, entry);
}

async function confirmGrade(player, bone) {
    const fee = gradeFeeOf(landWorkLevel());
    const ok = await askYesNo(player, tr(player, "整地", "Levelling"), tr(player, `骨ブロックを北西の角・地面の高さとして、40 x 40 x 40 を空にして床を均します。\n範囲内の鉱石と原木は回収して近くのチェストへ入れます。\n費用: ${fee} E\n\n整地しますか？`, `Takes the bone block as the north-west corner and ground level, clears 40 x 40 x 40 and levels the floor.\nOres and logs in the area are collected into a nearby chest.\nFee: ${fee} E\n\nLevel the ground?`));
    if (ok !== true) return;
    const pay = payLandWork(player, fee);
    if (!pay.ok) { try { player.sendMessage(tr(player, `§e[BMH 整地]§r お金が足りません (必要 ${pay.need ?? fee} E)`, `§e[BMH Levelling]§r Not enough money (need ${pay.need ?? fee} E)`)); } catch (e) { noteError("estates/build-menu:grade pay", e); } return; }
    gradeRequest(player, JSON.stringify({ at: [bone.x, bone.y, bone.z], dim: player.dimension.id }));
}

async function openLayoutForm(player, bone) {
    const f = new ActionFormData().title(tr(player, "区画整備", "Plot layout")).body(tr(player,
        `骨ブロックを中心に、碁盤の目の区画を作ります。\n1区画は 40x40 (建物の大きさ)、道は幅3の土の道で、ピッチは ${PITCH} です。\n区画も道も、指定した高さ (Y) にそろえます。山は削り、谷は埋めて、上の木や草も空けます。水辺では、水を避けるように格子をずらして探します。川や海の水面は Y=63 なので、既定は Y=64 です。標高の高い街にしたいときは、高さを変えてください。\n区画の中に骨ブロックを置くと、建物は区画の中に建ちます。道の上には何も置けません。すでにある街のとなりで実行すると、道がつながって街が広がります。\n費用は、走査のあとに(使える区画の数で)お知らせします。`,
        `Builds a grid of plots centred on the bone block.\nEach plot is 40x40 (the size of a building) and roads are 3-wide dirt paths, with a pitch of ${PITCH}.\nPlots and roads are all set to the height (Y) you choose: hills are cut, valleys are filled, and trees and grass above are cleared. Near water the grid is shifted to avoid it. River and sea surfaces are at Y=63, so the default is Y=64. Change the height if you want a town at a higher elevation.\nPlace a bone block inside a plot and the building is built inside that plot. Nothing can be placed on roads. Running this next to an existing town joins the roads and expands the town.\nThe fee is shown after the scan (by the number of usable plots).`));
    f.button(tr(player, "1 x 1 区画", "1 x 1 plots")); f.button(tr(player, "2 x 2 区画", "2 x 2 plots")); f.button(tr(player, "3 x 3 区画", "3 x 3 plots")); f.button(tr(player, "閉じる", "Close"));
    const res = await showFormRetry(player, f);
    if (!res || res.canceled || res.selection === undefined || res.selection > 2) return;
    const n = res.selection + 1;
    const yf = new ModalFormData().title(tr(player, "区画の高さ", "Plot height")).textField(tr(player,
        `区画と道の高さ (Y)。地面の1つ上の高さで、既定は ${DEFAULT_Y} です。\n山は削り、谷は埋めます。削れる上限は 30、埋められる上限は 20 ブロックです。`,
        `Height (Y) of the plots and roads: the level one block above the ground. The default is ${DEFAULT_Y}.\nHills are cut and valleys are filled. You can cut up to 30 blocks and fill up to 20 blocks.`), String(DEFAULT_Y), { defaultValue: String(DEFAULT_Y) });
    const yr = await showFormRetry(player, yf);
    if (!yr || yr.canceled) return;
    const Y = Math.round(Number(String(yr.formValues?.[0] ?? "").trim() || DEFAULT_Y));
    let yMin = -64, yMax = 320; try { yMin = player.dimension.heightRange.min; yMax = player.dimension.heightRange.max; } catch (e) { noteError("estates/build-menu:heightRange", e); }
    if (!Number.isFinite(Y) || Y < yMin + 8 || Y > yMax - 50) { try { player.sendMessage(tr(player, `§c[BMH]§r 高さは ${yMin + 8} 〜 ${yMax - 50} の整数で入力してください`, `§c[BMH]§r Enter a whole number for the height between ${yMin + 8} and ${yMax - 50}`)); } catch (e) { noteError("estates/build-menu:Y msg", e); } return; }
    const m = (t) => { try { player.sendMessage(t); } catch (e) { noteError("estates/build-menu:layout msg", e); } };
    m(tr(player, `§b[BMH]§r ${n}x${n} 区画の走査を始めます (まだお金は払いません)。しばらくお待ちください`, `§b[BMH]§r Scanning ${n}x${n} plots (you have not paid yet). Please wait`));
    scanDistrict(player, bone, n, Y, async (r) => {
        if (!r.ok) {
            m(r.reason === "full" ? tr(player, "§e[BMH]§r この世界の街は、見渡すかぎり栄えています。これ以上、街は増やせません", "§e[BMH]§r Towns already flourish as far as the eye can see in this world. No more can be built")
                : r.reason === "inside" ? tr(player, "§c[BMH]§r 既存の区画整備の中です。街を広げるときは、街の外側(となり)に骨ブロックを置いてください", "§c[BMH]§r This is inside an existing plot layout. To expand the town, place the bone block outside it (next to it)")
                : r.reason === "overlap" ? tr(player, "§c[BMH]§r 既存の区画整備と重なるため、ここでは作れません", "§c[BMH]§r This overlaps an existing plot layout, so it cannot be made here")
                : r.reason === "noland" ? tr(player, "§c[BMH]§r 水辺や段差ばかりで、使える区画が見つかりませんでした。場所を変えてください", "§c[BMH]§r No usable plots were found (too much water or too many steps). Try another place")
                : tr(player, "§c[BMH]§r 走査に失敗しました", "§c[BMH]§r The scan failed"));
            return;
        }
        const sc = r.scan;
        const fee = plotFeeOf(sc.usable, landWorkLevel());
        const ok = await askYesNo(player, tr(player, "区画整備", "Plot layout"), tr(player,
            `${sc.connected ? "既存の街につなげます (道がつながり、高さは既存の街に合わせます)\n" : ""}高さ: Y=${sc.Y}\n使える区画: ${sc.usable} / ${sc.total}\n費用: ${fee} E (使える区画の数 × 単価)\n\n使える区画を水平に均し、区画の原木は(つながった木ごと)壊し、上の空間を空けて、道を敷きます。始めますか？`,
            `${sc.connected ? "Joins the existing town (roads connect and the height matches the town)\n" : ""}Height: Y=${sc.Y}\nUsable plots: ${sc.usable} / ${sc.total}\nFee: ${fee} E (usable plots x unit price)\n\nUsable plots are levelled, logs in the plots are chopped (whole trees), the space above is cleared and roads are laid. Start?`));
        if (ok !== true) { m(tr(player, "§e[BMH]§r 区画整備をやめました (お金は払っていません)", "§e[BMH]§r Plot layout cancelled (you have not paid)")); return; }
        const pay = payLandWork(player, fee);
        if (!pay.ok) { m(tr(player, `§e[BMH]§r お金が足りません (必要 ${pay.need ?? fee} E)`, `§e[BMH]§r Not enough money (need ${pay.need ?? fee} E)`)); return; }
        m(tr(player, "§b[BMH]§r 区画整備を始めます", "§b[BMH]§r Starting the plot layout"));
        buildDistrict(player, sc, (res2) => {
            if (res2.ok) m(tr(player, `§a[BMH]§r 区画整備ができました。使える区画 ${sc.usable} / ${sc.total}`, `§a[BMH]§r Plot layout done. Usable plots ${sc.usable} / ${sc.total}`));
            else { payVillageRefund(player, pay.paid); m(res2.reason === "full" ? tr(player, "§e[BMH]§r この世界の街は、見渡すかぎり栄えています。これ以上、街は増やせません (費用は返しました)", "§e[BMH]§r Towns already flourish as far as the eye can see in this world. No more can be built (the fee was refunded)") : tr(player, "§c[BMH]§r 区画整備に失敗したため、費用を返しました", "§c[BMH]§r The plot layout failed, so the fee was refunded")); }
        });
    });
}

async function openDirectionForm(player, bone, entry) {
    const form = new ActionFormData().title(customName(player, entry)).body(tr(player, "正面の向きを選んでください", "Choose the direction the front faces"));
    form.button(tr(player, "北向き", "Facing north"));
    form.button(tr(player, "東向き", "Facing east"));
    form.button(tr(player, "南向き", "Facing south"));
    form.button(tr(player, "西向き", "Facing west"));
    form.button(tr(player, "戻る", "Back"));
    const res = await showFormRetry(player, form);
    if (!res || res.canceled || res.selection === undefined) return;
    if (res.selection === 4) { await openBuildMenu(player, bone); return; }
    startPreview(player, bone, "custom", { entry }, res.selection, customName(player, entry));
}

// 素材不足の時は、必要素材と不足分の一覧だけ出す (建てるかは聞かない)。
export async function showShortageForm(player, bone, title, mats, probe, label) {
    const form = new ActionFormData().title(title).body(tr(player, `必要素材:\n${ML(player, mats)}\n\n足りない分:\n${ML(player, probe.lackMats || {})}\n\n素材を集めてから、もう一度骨ブロックを紙でタップしてください`, `Materials needed:\n${ML(player, mats)}\n\nMissing:\n${ML(player, probe.lackMats || {})}\n\nGather the materials and tap the bone block with paper again`)).button(tr(player, "閉じる", "Close"));
    await showFormRetry(player, form);
}

// ---------- 準備プール (BMH の台帳を直接読む / 払い出しも BMH の関数を直接呼ぶ) ----------
export function bmhPools() {
    try { const o = buildPoolsDoc(); return o && o.companies ? o : null; } catch (e) { noteError("estates/build-menu:bmhPools:L105", e); return null; }
}
setBmhPoolsProvider(bmhPools); // estates.js は build-menu.js を import できないので、読み込み時に渡す

function poolCompanyFor(pools, playerId) {
    for (const id in pools.companies) {
        const c = pools.companies[id];
        if (c && (c.owner === playerId || (Array.isArray(c.members) && c.members.includes(playerId)))) return { id, c };
    }
    return null;
}

function firePoolRefund(reqId) {
    try { handlePoolRefund({ req: reqId }); } catch (e) { reportError("準備プールの返金", e); }
}

function requestPoolPay(player, bone, entry, rot) {
    const msg = (m) => { try { player.sendMessage(m); } catch (e) { noteError("estates/build-menu:msg:L120", e); } };
    let seq = 0; try { seq = server.world.getDynamicProperty("rvb:poolseq") || 0; } catch (e) { noteError("estates/build-menu:requestPoolPay:L121", e); }
    seq += 1; try { server.world.setDynamicProperty("rvb:poolseq", seq); } catch (e) { noteError("estates/build-menu:requestPoolPay:L122", e); }
    let res;
    try { res = handlePoolPay({ req: seq, player: player.id, building: entry.id }); }
    catch (e) { reportError("準備プールの払い出し", e, player); msg(tr(player, "§e[BMH 制作物]§r 払い出しの依頼に失敗しました", "§e[BMH Build]§r The payout request failed")); return; }
    settlePoolPay(seq, { playerId: player.id, bone, entry, rot }, res);
}

function settlePoolPay(reqId, p, res) {
    const player = (() => { try { return server.world.getAllPlayers().find((x) => x.id === p.playerId); } catch (e) { noteError("estates/build-menu:(コールバック: ?):L131", e); return undefined; } })();
    const msg = (m) => { if (player) { try { player.sendMessage(m); } catch (e) { noteError("estates/build-menu:msg:L131", e); } } };
    if (!res.ok) { msg(tr(player, `§e[BMH 制作物]§r 準備プールから払えませんでした${res.reason ? `: ${res.reason}` : ""}`, `§e[BMH Build]§r Could not pay from the reserve pool${res.reason ? `: ${res.reason}` : ""}`)); return; }
    if (!player) { firePoolRefund(reqId); return; } // 建てる人がいないので返金だけ依頼する
    const dim = player.dimension;
    const origin = originFor(dim.id, p.bone, p.entry, p.rot);
    // 権利のモデル(0.7.13): 座標を確定すると、まず台座だけが建つ。本体は3日後に完成する。共有の建物(鉱山・港)の持分は 村50% / 会社50%。
    const rights = res.company ? { owner: res.company, shares: res.shared ? { village: 0.5, [res.company]: 0.5 } : { [res.company]: 1 } } : null;
    startCustomBuild(dim, origin, p.entry, p.rot, { company: true, tag: res.company ?? null, staged: true, rights }, (rec) => {
        if (!rec || (rec.buildFailed ?? 0) > 0) {
            firePoolRefund(reqId);
            msg(tr(player, "§e[BMH 制作物]§r 建築に失敗したため、準備プールへの返金を BMH に依頼しました", "§e[BMH Build]§r The build failed, so a refund to the reserve pool was requested from BMH"));
            return;
        }
        msg(tr(player, `§e[BMH 制作物]§r 「${p.entry.name}」の台座を建てました (準備プールから払い出し、不動産として登録)。${rec.doneDay}日目に建物が完成します`, `§e[BMH Build]§r Laid the base of "${customName(player, p.entry)}" (paid from the reserve pool and registered as real estate). The building will be finished on day ${rec.doneDay}`));
    });
}


async function openBuildConfirm(player, bone, entry, rot) {
    const msg = (m) => { try { player.sendMessage(m); } catch (e) { noteError("estates/build-menu:msg:L152", e); } };
    { // 区画整備の外の重なりや、道・使えない区画の上は、始める前に断る
        const ro = resolveOrigin(player.dimension.id, bone, entry, rot);
        if (ro.refuse) { msg(`§c[BMH]§r ${tr(player, REFUSE_TEXT[ro.refuse], REFUSE_TEXT_EN[ro.refuse])}`); return; }
        const o = originFor(player.dimension.id, bone, entry, rot);
        const rc = rotateCustomEntry(entry, rot);
        const hit = footprintConflicts(player.dimension.id, o.x, o.y, o.z, rc.w, rc.d, entry.h, rc.depth || 0);
        if (hit) { msg(tr(player, `§c[BMH]§r すでにある建物(${hit.name ?? hit.customId})と重なるため、ここには建てられません`, `§c[BMH]§r It overlaps an existing building (${hit.name ?? hit.customId}), so you cannot build here`)); return; }
    }
    const mats = baseMaterialsOf(entry);
    // 会社の枠(倉庫・グリーンハウス・木工所): 準備プールの建材を先に使い、足りない分は取り寄せ(割増)で、会社の資金から払う。骨ブロックのその場で建てられる。
    const bq = COMPANY_CUSTOMS.has(entry.id) ? boneQuote(player.id, entry.id) : null;
    if (bq && !bq.shared) {
        if (!bq.company) { msg(tr(player, "§e[BMH 制作物]§r 会社用の建物は、会社の社長だけが建てられます", "§e[BMH Build]§r Only a company president can build company buildings")); return; }
        const fee = bq.started ? "" : tr(player, `着手の費用 ${bq.start} E + `, `Start-up cost ${bq.start} E + `);
        if (bq.total > bq.cash) { msg(tr(player, `§e[BMH 制作物]§r 会社の資金が足りません (必要 ${bq.total} E / 会社の資金 ${bq.cash} E)`, `§e[BMH Build]§r Not enough company funds (need ${bq.total} E / company funds ${bq.cash} E)`)); return; }
        const ok = await askYesNo(player, customName(player, entry), tr(player, `必要素材:\n${ML(player, mats)}\n\n会社「${bq.name}」の準備プールの建材を先に使い、足りない分は取り寄せ(割増)で、会社の資金から払います。\n${fee}取り寄せ ${bq.order} E = 合計 ${bq.total} E (会社の資金 ${bq.cash} E)\n\nまず台座が建ち、3日後に建物が完成します。建てますか？`, `Materials needed:\n${ML(player, mats)}\n\nMaterials in the reserve pool of "${bq.name}" are used first; the rest is special-ordered (at a markup) and paid from company funds.\n${fee}Special order ${bq.order} E = total ${bq.total} E (company funds ${bq.cash} E)\n\nThe base is built first and the building is finished 3 days later. Build it?`));
        if (ok !== true) return;
        requestPoolPay(player, bone, entry, rot);
        return;
    }
    if (COMPANY_CUSTOMS.has(entry.id) && bmhPools()) { requestPoolPay(player, bone, entry, rot); return; } // 着手できない会社用建物(データセンター等)は、払い出しの結果をそのまま返す
    // 共有の枠(鉱山・港): 素材で払うか、建てた人のお金(割増)で払うかを選ぶ
    const sq = boneQuote(player.id, entry.id);
    // 会社の社長は、会社の権利で建てられる(3日後に完成。持分は 村50% / 会社50%)。寄贈(素材・お金)は従来どおり即時に建つ。
    if (sq && sq.shared && sq.company) {
        const f = new ActionFormData().title(customName(player, entry)).body(tr(player, `必要素材:\n${ML(player, mats)}\n\n会社の権利で建てる: 会社「${sq.name}」の準備プールの建材を先に使い、足りない分は取り寄せ(割増)。${sq.started ? "" : `着手の費用 ${sq.start} E + `}取り寄せ ${sq.order} E = 合計 ${sq.rightsTotal} E (会社の資金 ${sq.cash} E)\nまず台座が建ち、3日後に完成します。完成後の持分は 村50% / 会社50% です。\n\n寄贈: 素材またはお金(割増 ${sq.total} E)で、村に即時で建てます。`, `Materials needed:\n${ML(player, mats)}\n\nBuild on the company's right: materials in the reserve pool of "${sq.name}" are used first; the rest is special-ordered (at a markup). ${sq.started ? "" : `Start-up cost ${sq.start} E + `}special order ${sq.order} E = total ${sq.rightsTotal} E (company funds ${sq.cash} E)\nThe base is built first and the building is finished 3 days later. After completion the shares are village 50% / company 50%.\n\nDonation: builds it in the village at once with materials or money (markup ${sq.total} E).`));
        f.button(tr(player, "会社の権利で建てる", "Build on company right")); f.button(tr(player, "寄贈で建てる", "Build as a donation"));
        const r0 = await showFormRetry(player, f);
        if (!r0 || r0.canceled || r0.selection === undefined) return;
        if (r0.selection === 0) {
            if (sq.rightsTotal > sq.cash) { msg(tr(player, `§e[BMH 制作物]§r 会社の資金が足りません (必要 ${sq.rightsTotal} E / 会社の資金 ${sq.cash} E)`, `§e[BMH Build]§r Not enough company funds (need ${sq.rightsTotal} E / company funds ${sq.cash} E)`)); return; }
            requestPoolPay(player, bone, entry, rot);
            return;
        }
    }
    if (sq && sq.shared) {
        const probe0 = probePay(player.dimension, bone, mats);
        const form = new ActionFormData().title(customName(player, entry)).body(tr(player, `必要素材:\n${ML(player, mats)}\n\n${probe0.ok ? `素材: ${probe0.source}から払えます。` : "素材: 足りません。"}\nお金: 割増で ${sq.total} E (建てた人の口座から払う。村への寄贈になります)`, `Materials needed:\n${ML(player, mats)}\n\n${probe0.ok ? `Materials: can be paid from ${srcOf(player, probe0.source)}.` : "Materials: not enough."}\nMoney: ${sq.total} E at a markup (paid from the builder's account; it becomes a donation to the village)`));
        form.button(tr(player, "素材で建てる", "Build with materials")); form.button(tr(player, `お金で建てる (${sq.total} E)`, `Build with money (${sq.total} E)`));
        const res = await showFormRetry(player, form);
        if (!res || res.canceled || res.selection === undefined) return;
        if (res.selection === 1) { await buildByMoney(player, bone, entry, rot, sq.total); return; }
    }
    const probe = probePay(player.dimension, bone, mats);
    const list = tr(player, `必要素材:\n${ML(player, mats)}`, `Materials needed:\n${ML(player, mats)}`);
    // 素材で払うか、お金(割増)で払うかを選ぶ。素材が足りなければお金だけ。
    const mode = await choosePayment(player, bone, customName(player, entry), mats, probe);
    if (mode === "money") { await buildByMoney(player, bone, entry, rot, generalBuildQuote(mats), mats); return; }
    if (mode !== "mats") return;
    const ok = await askYesNo(player, customName(player, entry), tr(player, `${list}\n\n${probe.source}から払って建てます。建てますか？`, `${list}\n\nPays from ${srcOf(player, probe.source)} and builds. Build it?`));
    if (ok !== true) return;
    const pay = payForBuild(player.dimension, bone, mats);
    if (!pay.ok) { msg(tr(player, `§e[BMH 制作物]§r 素材が足りません: `, `§e[BMH Build]§r Not enough materials: `) + lackOf(player, pay).slice(0, 5).join(", ")); return; }
    const origin = originFor(player.dimension.id, bone, entry, rot);
    const company = COMPANY_CUSTOMS.has(entry.id);
    startCustomBuild(player.dimension, origin, entry, rot, { village: pay.vrec ? pay.vrec.id : null, company, undoPlayer: player }, (rec) => {
        msg(tr(player, `§e[BMH 制作物]§r 「${entry.name}」を建てました (素材: ${MT(player, mats, 4)}、不動産として登録)`, `§e[BMH Build]§r Built "${customName(player, entry)}" (materials: ${MT(player, mats, 4)}; registered as real estate)`));
    });
}

// 素材で払うか、お金(割増)で払うか。戻り値 "mats" | "money" | null(やめた/払えない)。
// 素材が足りて、お金の値段もある時だけ選ばせる。足りない時は、お金で払えるならそれを案内し、無理なら不足の画面を出す。
export async function choosePayment(player, bone, title, mats, probe) {
    const quote = generalBuildQuote(mats);
    if (quote === null) {
        if (!probe.ok) { await showShortageForm(player, bone, title, mats, probe, title); return null; }
        return "mats";
    }
    const form = new ActionFormData().title(title).body(tr(player, `必要素材:\n${ML(player, mats)}\n\n${probe.ok ? `素材: ${probe.source}から払えます。` : "素材: 足りません。"}\nお金: 割増で ${quote} E (取り寄せ)`, `Materials needed:\n${ML(player, mats)}\n\n${probe.ok ? `Materials: can be paid from ${srcOf(player, probe.source)}.` : "Materials: not enough."}\nMoney: ${quote} E at a markup (special order)`));
    if (probe.ok) form.button(tr(player, "素材で建てる", "Build with materials"));
    form.button(tr(player, `お金で建てる (${quote} E)`, `Build with money (${quote} E)`));
    const res = await showFormRetry(player, form);
    if (!res || res.canceled || res.selection === undefined) return null;
    return probe.ok && res.selection === 0 ? "mats" : "money";
}

// 共有の枠を、建てた人のお金(割増)で建てる。寄贈として、建てた人の名前を登録に残す。
async function buildByMoney(player, bone, entry, rot, quote, mats = null) {
    const msg = (m) => { try { player.sendMessage(m); } catch (e) { noteError("estates/build-menu:msg:buildByMoney", e); } };
    const pay = mats ? payGeneralBuild(player, mats) : payVillageBuild(player, entry.id);
    if (!pay.ok) { msg(tr(player, `§e[BMH 制作物]§r お金が足りません (必要 ${pay.need ?? quote} E)`, `§e[BMH Build]§r Not enough money (need ${pay.need ?? quote} E)`)); return; }
    const origin = originFor(player.dimension.id, bone, entry, rot);
    const vrec = villageRecordNear(player.dimension, bone, 48);
    startCustomBuild(player.dimension, origin, entry, rot, { village: vrec ? vrec.id : null, company: false, donor: player.name, undoPlayer: player }, (rec) => {
        if (!rec || (rec.buildFailed ?? 0) > 0) { payVillageRefund(player, pay.paid); msg(tr(player, `§e[BMH 制作物]§r 建築に失敗したため、${pay.paid} E を返しました`, `§e[BMH Build]§r The build failed, so ${pay.paid} E was refunded`)); return; }
        msg(tr(player, `§e[BMH 制作物]§r 「${entry.name}」を建てました (${pay.paid} E、${player.name} さんの寄贈として登録)`, `§e[BMH Build]§r Built "${customName(player, entry)}" (${pay.paid} E; registered as a donation from ${player.name})`));
    });
}

// このファイルの起動時の処理(購読・定期処理)。main.js が決まった順に呼ぶ。
export function init_build_menu() {

server.system.runInterval(() => {
    for (const [pid, pv] of [...previews]) {
        const p = pv.player;
        const dx = p.location.x - (pv.bone.x + 0.5), dz = p.location.z - (pv.bone.z + 0.5);
        if (server.system.currentTick > pv.expires || dx * dx + dz * dz > 64 || p.dimension?.id !== pv.dim.id) {
            previews.delete(pid);
            try { p.sendMessage(tr(p, "§7[BMH]§r プレビューを取り消しました", "§7[BMH]§r Preview cancelled")); } catch (e) { noteError("estates/build-menu:(コールバック: runInterval):L198", e); }
            try { p.onScreenDisplay.setActionBar(""); } catch (e) { noteError("estates/build-menu:(コールバック: runInterval):L199", e); }
            continue;
        }
        drawPreview(pv);
        try { p.onScreenDisplay.setActionBar(tr(p, `プレビュー中: 骨ブロックを紙でタップすると確定 (あと${Math.max(0, Math.ceil((pv.expires - server.system.currentTick) / 20))}秒)`, `Preview: tap the bone block with paper to confirm (${Math.max(0, Math.ceil((pv.expires - server.system.currentTick) / 20))} s left)`)); } catch (e) { noteError("estates/build-menu:(コールバック: runInterval):L203", e); }
    }
}, 10);

try {
    server.world.beforeEvents.playerInteractWithBlock.subscribe((ev) => {
        if (!ev.isFirstEvent) return;
        const { player, block, itemStack } = ev;
        if (!block || !itemStack) return;
        if (itemStack.typeId === "minecraft:paper" && block.typeId === "minecraft:bone_block") {
            ev.cancel = true;
            const bone = { x: block.x, y: block.y, z: block.z };
            // プレビュー中の同じ骨ブロックなら確定 (素材の確認へ)。それ以外はメニューを開く。
            const pv = previews.get(player.id);
            if (pv && pv.dim.id === block.dimension.id && pv.bone.x === bone.x && pv.bone.y === bone.y && pv.bone.z === bone.z) {
                previews.delete(player.id);
                server.system.run(() => {
                    try { player.onScreenDisplay.setActionBar(""); } catch (e) { noteError("estates/build-menu:setActionBar", e); } // beforeEvents の中では画面表示を変えられない
                    if (pv.kind === "custom") openBuildConfirm(player, bone, pv.entry, pv.rot).catch((e) => reportError("建築メニュー", e, player));
                    else if (pv.kind === "struct") openVillageConfirm(player, bone, pv.item, pv.rot).catch((e) => reportError("建築メニュー", e, player));
                    else if (pv.kind === "grade") confirmGrade(player, bone).catch((e) => reportError("整地", e, player));
                });
                return;
            }
            server.system.run(() => { openBuildMenu(player, bone).catch((e) => reportError("建築メニュー", e, player)); });
        } else if (itemStack.typeId === "minecraft:brush") {
            // ブラシのアンドゥは廃止。建物をタップした時だけ、その旨を知らせる
            if (estateVolumeAt(block.location, block.dimension?.id) || structAt(block.location, block.dimension?.id)) {
                server.system.run(() => { try { player.sendMessage("§e[BMH]§r ブラシでの取り消しは使いません (壊すならメイス、更地なら整地)"); } catch (e) { noteError("estates/build-menu:(コールバック: run):L231", e); } });
            }
        } else if (itemStack.typeId === "minecraft:mace") {
            const e = estateVolumeAt(block.location, block.dimension?.id);
            if (e) {
                ev.cancel = true;
                server.system.run(() => { confirmDemolish(player, e).catch((err) => reportError("建物の破壊", err, player)); });
                return;
            }
            const s = structAt(block.location, block.dimension?.id);
            if (s) {
                ev.cancel = true;
                server.system.run(() => { confirmDemolishStruct(player, s).catch((err) => reportError("建物の破壊", err, player)); });
                return;
            }
            // 無言で終わると実機で切り分けできないので、見つからない時も知らせる (ライブラリと同じ)
            server.system.run(() => { try { player.sendMessage("§e[BMH]§r その場所に破壊できる建物が見つかりません"); } catch (e) { noteError("estates/build-menu:(コールバック: run):L247", e); } });
        }
    });
} catch (e) { reportError("道具の購読", e); }
}

// ---------- 村の建物(バニラ村の建物を骨ブロックから建てる)と、その解体(旧 common/tools.js から移動) ----------

// 村ジャンル: バニラ村の建物 (200件) を骨ブロックから建てる。
// データは Village Library から移植 (BUILDINGS / DOORS / COSTS は village.js)。
// 建てた建物は不動産レコードにはせず、村の現場スキャンが職業ブロック/ベッドで
// 検出して登録する (鐘の村でも、村の外でも、同じ仕組み)。
async function openVillageBiomes(player, bone) {
    const form = new ActionFormData().title(tr(player, "村の建物", "Village buildings")).body(tr(player, "どの村の建物にしますか", "Which village style?"));
    for (const [, label] of BIOMES) form.button(bldName(player, label));
    form.button(tr(player, "戻る", "Back"));
    const res = await showFormRetry(player, form);
    if (!res || res.canceled || res.selection === undefined || res.selection === BIOMES.length) return;
    await openVillageGenres(player, bone, BIOMES[res.selection][0]);
}

async function openVillageGenres(player, bone, biome) {
    const list = BUILDINGS[biome] || [];
    const genres = [];
    for (const it of list) if (!genres.includes(it[2])) genres.push(it[2]);
    const form = new ActionFormData().title(bldName(player, BIOMES.find((b) => b[0] === biome)?.[1] || biome));
    for (const g of genres) form.button(bldName(player, g));
    form.button(tr(player, "戻る", "Back"));
    const res = await showFormRetry(player, form);
    if (!res || res.canceled || res.selection === undefined) return;
    if (res.selection === genres.length) { await openVillageBiomes(player, bone); return; }
    await openVillageBuildings(player, bone, biome, genres[res.selection]);
}

async function openVillageBuildings(player, bone, biome, genre) {
    const list = (BUILDINGS[biome] || []).filter((it) => it[2] === genre);
    const form = new ActionFormData().title(bldName(player, genre));
    for (const it of list) form.button(bldName(player, `No.${it[1]} ${it[2]} (${it[3]} x ${it[5]})`));
    form.button(tr(player, "戻る", "Back"));
    const res = await showFormRetry(player, form);
    if (!res || res.canceled || res.selection === undefined) return;
    if (res.selection === list.length) { await openVillageGenres(player, bone, biome); return; }
    await openVillageDirection(player, bone, list[res.selection]);
}

async function openVillageDirection(player, bone, item) {
    const form = new ActionFormData().title(bldName(player, `${item[2]} No.${item[1]}`)).body(tr(player, "建てる向きを選んでください", "Choose the direction to build"));
    form.button(tr(player, "戻る", "Back"));
    for (const d of isJa(player) ? ["北", "東", "南", "西"] : ["North", "East", "South", "West"]) form.button(d);
    const res = await showFormRetry(player, form);
    if (!res || res.canceled || res.selection === undefined || res.selection === 0) return;
    startPreview(player, bone, "struct", { item }, res.selection - 1, bldName(player, `${item[2]} No.${item[1]}`));
}

async function openVillageConfirm(player, bone, item, rot) {
    const dim = player.dimension;
    const mats = COSTS[item[0]] || {};
    const probe = probePay(dim, bone, mats);
    const mode = await choosePayment(player, bone, bldName(player, `${item[2]} No.${item[1]}`), mats, probe);
    if (mode === "money") {
        const pm = payGeneralBuild(player, mats);
        if (!pm.ok) { try { player.sendMessage(tr(player, `§c[BMH]§r お金が足りません (必要 ${pm.need ?? "?"} E)`, `§c[BMH]§r Not enough money (need ${pm.need ?? "?"} E)`)); } catch (e) { noteError("estates/build-menu:openVillageConfirm:money", e); } return; }
        try { player.sendMessage(tr(player, `§e[BMH]§r ${pm.paid} E(割増)で建てます`, `§e[BMH]§r Building for ${pm.paid} E (markup)`)); } catch (e) { noteError("estates/build-menu:openVillageConfirm:money2", e); }
        buildVillageStruct(player, bone, item, rot);
        return;
    }
    if (mode !== "mats") return;
    const ok = await askYesNo(player, bldName(player, `${item[2]} No.${item[1]}`), tr(player, `必要素材:\n${matsList(mats)}\n\n支払い: ${probe.source === "village" ? "村の倉庫" : "近くのチェスト"}\nこの内容で建てますか？`, `Materials needed:\n${matsList(mats, 15, "en")}\n\nPaid from: ${probe.source === "village" ? "the village warehouse" : "nearby chests"}\nBuild with this?`));
    if (ok !== true) return;
    const pay = payForBuild(dim, bone, mats);
    if (!pay.ok) { try { player.sendMessage(tr(player, `§c[BMH]§r 素材が足りなくなりました: ${matsList(pay.lackMats || {}, 5)}`, `§c[BMH]§r Ran out of materials: ${matsList(pay.lackMats || {}, 5, "en")}`)); } catch (e) { noteError("estates/build-menu:openVillageConfirm:L222", e); } return; }
    buildVillageStruct(player, bone, item, rot);
}

function refreshVillageScan(dim, nearLoc) {
    const rec = villageRecordNear(dim, nearLoc, 64);
    if (!rec) return;
    rec.site = undefined;
    try { siteOf(dim, rec); } catch (e) { noteError("estates/build-menu:refreshVillageScan:L230", e); }
    refreshVillages();
}

async function confirmDemolishStruct(player, s) {
    if (demolishPrompts.has(player.id)) return;
    demolishPrompts.add(player.id);
    try {
        const msg = (m) => { try { player.sendMessage(m); } catch (e) { noteError("estates/build-menu:msg:L297", e); } };
        const ok = await askYesNo(player, tr(player, "建物を壊す", "Demolish building"), tr(player, `「${bldName(player, s.label)}」を更地に戻します。よろしいですか？`, `"${bldName(player, s.label)}" will be cleared back to bare land. Proceed?`));
        if (ok !== true) return;
        const dim = server.world.getDimension(s.dim);
        shared.activeJobs++;
        const state = { done: false };
        server.system.runJob((function* () { yield* demolishGen(dim, { ox: s.ox, oy: s.oy, oz: s.oz, w: s.w, h: s.h, d: s.d, depth: 0 }); state.done = true; })());
        const iv = server.system.runInterval(() => {
            if (!state.done) return;
            server.system.clearRun(iv);
            shared.activeJobs--;
            try {
                const items = dim.getEntities({ type: "minecraft:item", location: { x: s.ox + s.w / 2, y: s.oy + s.h / 2, z: s.oz + s.d / 2 }, maxDistance: Math.max(s.w, s.d) });
                for (const it of items) {
                    const l = it.location;
                    if (l.x >= s.ox && l.x < s.ox + s.w && l.z >= s.oz && l.z < s.oz + s.d && l.y >= s.oy - 1 && l.y < s.oy + s.h) { try { it.remove(); } catch (e) { noteError("estates/build-menu:(コールバック: runInterval):L312", e); } }
                }
            } catch (e) { noteError("estates/build-menu:(コールバック: runInterval):L314", e); }
            structDestroy(s);
            refreshVillageScan(dim, { x: s.ox, y: s.oy, z: s.oz });
            msg(tr(player, `§e[BMH]§r 「${bldName(player, s.label)}」を更地に戻しました`, `§e[BMH]§r "${bldName(player, s.label)}" was cleared`));
        }, 10);
    } finally { demolishPrompts.delete(player.id); }
}

function buildVillageStruct(player, bone, item, rot) {
    const dim = player.dimension;
    const [id, , label, bw, bh, bd] = item;
    const [w, d] = rotDims(bw, bd, rot);
    const origin = { x: bone.x, y: bone.y, z: bone.z };
    shared.activeJobs++;
    const state = { done: false, error: null };
    const prog = { done: 0, total: w * 32 * d + 2 * w * d + 1 };
    const doorXZ = new Set((DOORS[id] || []).map(([dx, , dz]) => { const [rx, rz] = rotPoint(dx, dz, bw, bd, rot); return rx + "," + rz; }));
    const done = () => {
        // 中の物 (ドアがアイテム化した分など) を片付ける
        try {
            const center = { x: origin.x + w / 2, y: origin.y + 1, z: origin.z + d / 2 };
            for (const e of dim.getEntities({ location: center, maxDistance: Math.hypot(w, d) / 2 + 3 })) {
                if (e.typeId !== "minecraft:item") continue;
                const l = e.location;
                if (l.x < origin.x - 2 || l.x >= origin.x + w + 2 || l.z < origin.z - 2 || l.z >= origin.z + d + 2) continue;
                if (l.y < origin.y - 1 || l.y > origin.y + bh + 2) continue;
                try { e.remove(); } catch (e) { noteError("estates/build-menu:done:L342", e); }
            }
        } catch (e) { noteError("estates/build-menu:done:L344", e); }
        // ドアは構造物ロードでアイテム化して落ちるため、DOORS の位置へ付け直す
        let doorFail = 0;
        for (const [dx, dy, dz, type, facing, hinge, open] of (DOORS[id] || [])) {
            const [rx, rz] = rotPoint(dx, dz, bw, bd, rot);
            const lx = origin.x + rx, ly = origin.y + dy, lz = origin.z + rz;
            const rf = rotCardinal(facing, rot);
            const full = `setblock ${lx} ${ly} ${lz} ${type} ["minecraft:cardinal_direction"="${rf}","door_hinge_bit"=${hinge ? "true" : "false"},"open_bit"=${open ? "true" : "false"}]`;
            const lite = `setblock ${lx} ${ly} ${lz} ${type} ["minecraft:cardinal_direction"="${rf}"]`;
            let okDoor = false;
            try { dim.runCommand(full); okDoor = true; } catch (e) { noteError("estates/build-menu:done:L354", e); }
            if (!okDoor) { try { dim.runCommand(lite); okDoor = true; } catch (e) { noteError("estates/build-menu:done:L355", e); } }
            if (!okDoor) doorFail++;
        }
        if (doorFail > 0) reportError("村の建物のドア付け直し", new Error(`${doorFail}件失敗`), player);
        structRegAdd({ id, dim: dim.id, ox: origin.x, oy: origin.y, oz: origin.z, rot, w, h: bh, d, label: `${label} No.${item[1]}` });
        refreshVillageScan(dim, origin);
        shared.activeJobs--;
        try { player.sendMessage(tr(player, `§a[BMH]§r ${label} No.${item[1]} を建てました (${w} x ${bh} x ${d})`, `§a[BMH]§r Built ${bldName(player, label)} No.${item[1]} (${w} x ${bh} x ${d})`)); } catch (e) { noteError("estates/build-menu:done:L362", e); }
    };
    // 手筈: 土台を展開 → 寄せる → 土台撤去 → ロード → 上空の片付け
    server.system.runJob((function* () {
        try {
            yield* foundationLayGen(dim, origin, w, d, prog);
            sweepEntities(dim, origin, w, bh, d);
            try { player.sendMessage(tr(player, `§e[BMH]§r 土台 (${w}x${d}) を敷きました`, `§e[BMH]§r Laid the foundation (${w}x${d})`)); } catch (e) { noteError("estates/build-menu:(コールバック: ?):L371", e); }
            yield* foundationRemoveGen(dim, origin, w, d, prog);
            sweepEntities(dim, origin, w, bh, d);
            try { dim.runCommand(`structure load ${id} ${origin.x} ${origin.y} ${origin.z}` + (rot ? ` ${rot * 90}_degrees` : "")); } catch (e) { noteError("estates/build-menu:(コールバック: ?):L375", e); state.error = e; }
            if (!state.error) {
                prog.done += 1;
                yield* aboveClearGen(dim, origin.x, origin.y + bh, origin.z, w, d, prog);
            }
        } catch (e) { noteError("estates/build-menu:(コールバック: ?):L381", e); state.error = e; }
        state.done = true;
    })());
    const iv = server.system.runInterval(() => {
        if (!state.done) {
            const pct = Math.max(0, Math.min(100, Math.floor(prog.done * 100 / Math.max(1, prog.total))));
            try { if (prefOn(player, "progress")) player.onScreenDisplay.setActionBar(tr(player, `§e「${label} No.${item[1]}」を建てています… ${gauge(pct)} ${pct}%`, `§eBuilding "${bldName(player, label)} No.${item[1]}"... ${gauge(pct)} ${pct}%`)); } catch (e) { noteError("estates/build-menu:(コールバック: runInterval):L386", e); }
            return;
        }
        server.system.clearRun(iv);
        try { player.onScreenDisplay.setActionBar(""); } catch (e) { noteError("estates/build-menu:(コールバック: runInterval):L390", e); }
        if (state.error) { shared.activeJobs--; reportError("村の建物のロード", state.error, player); return; }
        try { done(); } catch (e) { shared.activeJobs--; reportError("村の建物の仕上げ", e, player); }
    }, 10);
}
