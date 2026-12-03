// build-menu.js — 村・不動産まわりを機能ごとに分けたファイル
import * as server from "@minecraft/server";
import { ActionFormData, ModalFormData } from "@minecraft/server-ui";
import { rotDims, rotPoint, rotateCustomEntry, CUSTOMS } from "./customs.js";
import { estCache, estLoad, estLive, COMPANY_CUSTOMS, footprintConflicts, askYesNo, baseMaterialsOf, itemNameJa, matsList, matsText, payForBuild, probePay, showFormRetry, startCustomBuild } from "./estates.js";
import { confirmDemolish, confirmDemolishStruct, estateVolumeAt, openVillageBiomes, openVillageConfirm, structAt } from "../common/tools.js";
import { villageRecordNear, buildWarehouseFromBone, whCache, bellsOf } from "../villages/villages.js";
import { payLandWork, landWorkLevel, buildPoolsDoc, handlePoolPay, handlePoolRefund, boneQuote, payVillageBuild, payVillageRefund, generalBuildQuote, payGeneralBuild } from "../economy/rvb-link.js";
import { reportError } from "../common/base.js";
import { DEFAULT_Y, setBlockedProvider, resolveOrigin, scanDistrict, buildDistrict, plotFeeOf, gradeFeeOf, REFUSE_TEXT, PITCH } from "./plots.js";
import { whRebuildSet } from "../villages/villages.js";
import { gradeRequest } from "./grade.js";
import { noteError } from "../diag/errors.js";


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
    try { player.sendMessage(`§b[BMH]§r 「${name}」のプレビューを表示中です`); } catch (e) { noteError("estates/build-menu:startPreview:L24", e); }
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

async function openBuildMenu(player, bone) {
    const form = new ActionFormData().title("建てる").body("骨ブロックを原点に建てます。建てる時は素材が必要です");
    form.button("村の建物");
    form.button("村の倉庫 (第一段階)");
    for (const c of CUSTOMS) form.button(`${c.name} (${c.w} x ${c.d})`);
    form.button("整地 40 x 40 x 40");
    form.button("区画整備 (碁盤の目)");
    form.button("閉じる");
    const res = await showFormRetry(player, form);
    if (!res || res.canceled || res.selection === undefined) return;
    if (res.selection === 0) { await openVillageBiomes(player, bone); return; }
    if (res.selection === 1) {
        // 鐘と同期して、倉庫の建物の第一段階を建てる。あとの段階は日ごとに進み、そのたびに容器のスロットが増える
        const ok = await askYesNo(player, "村の倉庫", "骨ブロックを中心に 6x6 の土台を敷いて、鐘の近くの村の倉庫を建てます。\n第一段階だけが建ち、あとは1日に1段階ずつ進みます(段階ごとに、チェストの数が増えます)。\n建てますか？");
        if (ok === true) buildWarehouseFromBone(player, bone);
        return;
    }
    if (res.selection === CUSTOMS.length + 2) {
        startPreview(player, bone, "grade", {}, 0, "整地");
        return;
    }
    if (res.selection === CUSTOMS.length + 3) { await openLayoutForm(player, bone); return; }
    if (res.selection === CUSTOMS.length + 4) return;
    const entry = CUSTOMS[res.selection - 2];
    if (entry && entry.id === "custom:datacenter") { startPreview(player, bone, "custom", { entry }, 0, entry.name); return; } // 集積施設は向き固定
    if (entry) await openDirectionForm(player, bone, entry);
}

async function confirmGrade(player, bone) {
    const fee = gradeFeeOf(landWorkLevel());
    const ok = await askYesNo(player, "整地", `骨ブロックを北西の角・地面の高さとして、40 x 40 x 40 を空にして床を均します。\n範囲内の鉱石と原木は回収して近くのチェストへ入れます。\n費用: ${fee} E\n\n整地しますか？`);
    if (ok !== true) return;
    const pay = payLandWork(player, fee);
    if (!pay.ok) { try { player.sendMessage(`§e[BMH 整地]§r お金が足りません (必要 ${pay.need ?? fee} E)`); } catch (e) { noteError("estates/build-menu:grade pay", e); } return; }
    gradeRequest(player, JSON.stringify({ at: [bone.x, bone.y, bone.z], dim: player.dimension.id }));
}

async function openLayoutForm(player, bone) {
    const f = new ActionFormData().title("区画整備").body(`骨ブロックを中心に、碁盤の目の区画を作ります。\n1区画は 40x40 (建物の大きさ)、道は幅3の土の道で、ピッチは ${PITCH} です。\n区画も道も、指定した高さ (Y) にそろえます。山は削り、谷は埋めて、上の木や草も空けます。水辺では、水を避けるように格子をずらして探します。川や海の水面は Y=63 なので、既定は Y=64 です。標高の高い街にしたいときは、高さを変えてください。\n区画の中に骨ブロックを置くと、建物は区画の中に建ちます。道の上には何も置けません。すでにある街のとなりで実行すると、道がつながって街が広がります。\n費用は、走査のあとに(使える区画の数で)お知らせします。`);
    f.button("1 x 1 区画"); f.button("2 x 2 区画"); f.button("3 x 3 区画"); f.button("閉じる");
    const res = await showFormRetry(player, f);
    if (!res || res.canceled || res.selection === undefined || res.selection > 2) return;
    const n = res.selection + 1;
    const yf = new ModalFormData().title("区画の高さ").textField(`区画と道の高さ (Y)。地面の1つ上の高さで、既定は ${DEFAULT_Y} です。\n山は削り、谷は埋めます。削れる上限は 30、埋められる上限は 20 ブロックです。`, String(DEFAULT_Y), { defaultValue: String(DEFAULT_Y) });
    const yr = await showFormRetry(player, yf);
    if (!yr || yr.canceled) return;
    const Y = Math.round(Number(String(yr.formValues?.[0] ?? "").trim() || DEFAULT_Y));
    let yMin = -64, yMax = 320; try { yMin = player.dimension.heightRange.min; yMax = player.dimension.heightRange.max; } catch (e) { noteError("estates/build-menu:heightRange", e); }
    if (!Number.isFinite(Y) || Y < yMin + 8 || Y > yMax - 50) { try { player.sendMessage(`§c[BMH]§r 高さは ${yMin + 8} 〜 ${yMax - 50} の整数で入力してください`); } catch (e) { noteError("estates/build-menu:Y msg", e); } return; }
    const m = (t) => { try { player.sendMessage(t); } catch (e) { noteError("estates/build-menu:layout msg", e); } };
    m(`§b[BMH]§r ${n}x${n} 区画の走査を始めます (まだお金は払いません)。しばらくお待ちください`);
    scanDistrict(player, bone, n, Y, async (r) => {
        if (!r.ok) {
            m(r.reason === "inside" ? "§c[BMH]§r 既存の区画整備の中です。街を広げるときは、街の外側(となり)に骨ブロックを置いてください" : r.reason === "overlap" ? "§c[BMH]§r 既存の区画整備と重なるため、ここでは作れません" : r.reason === "noland" ? "§c[BMH]§r 水辺や段差ばかりで、使える区画が見つかりませんでした。場所を変えてください" : "§c[BMH]§r 走査に失敗しました");
            return;
        }
        const sc = r.scan;
        const fee = plotFeeOf(sc.usable, landWorkLevel());
        const ok = await askYesNo(player, "区画整備", `${sc.connected ? "既存の街につなげます (道がつながり、高さは既存の街に合わせます)\n" : ""}高さ: Y=${sc.Y}\n使える区画: ${sc.usable} / ${sc.total}\n費用: ${fee} E (使える区画の数 × 単価)\n\n使える区画を水平に均し、区画の原木は(つながった木ごと)壊し、上の空間を空けて、道を敷きます。始めますか？`);
        if (ok !== true) { m("§e[BMH]§r 区画整備をやめました (お金は払っていません)"); return; }
        const pay = payLandWork(player, fee);
        if (!pay.ok) { m(`§e[BMH]§r お金が足りません (必要 ${pay.need ?? fee} E)`); return; }
        m("§b[BMH]§r 区画整備を始めます");
        buildDistrict(player, sc, (res2) => {
            if (res2.ok) m(`§a[BMH]§r 区画整備ができました。使える区画 ${sc.usable} / ${sc.total}`);
            else { payVillageRefund(player, pay.paid); m("§c[BMH]§r 区画整備に失敗したため、費用を返しました"); }
        });
    });
}

async function openDirectionForm(player, bone, entry) {
    const form = new ActionFormData().title(entry.name).body("正面の向きを選んでください");
    form.button("北向き");
    form.button("東向き");
    form.button("南向き");
    form.button("西向き");
    form.button("戻る");
    const res = await showFormRetry(player, form);
    if (!res || res.canceled || res.selection === undefined) return;
    if (res.selection === 4) { await openBuildMenu(player, bone); return; }
    startPreview(player, bone, "custom", { entry }, res.selection, entry.name);
}

// 素材不足の時は、必要素材と不足分の一覧だけ出す (建てるかは聞かない)。
export async function showShortageForm(player, bone, title, mats, probe, label) {
    const form = new ActionFormData().title(title).body(`必要素材:\n${matsList(mats)}\n\n足りない分:\n${matsList(probe.lackMats || {})}\n\n素材を集めてから、もう一度骨ブロックを紙でタップしてください`).button("閉じる");
    await showFormRetry(player, form);
}

// ---------- 準備プール (BMH の台帳を直接読む / 払い出しも BMH の関数を直接呼ぶ) ----------
export function bmhPools() {
    try { const o = buildPoolsDoc(); return o && o.companies ? o : null; } catch (e) { noteError("estates/build-menu:bmhPools:L105", e); return null; }
}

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
    catch (e) { reportError("準備プールの払い出し", e, player); msg("§e[BMH 制作物]§r 払い出しの依頼に失敗しました"); return; }
    settlePoolPay(seq, { playerId: player.id, bone, entry, rot }, res);
}

function settlePoolPay(reqId, p, res) {
    const player = (() => { try { return server.world.getAllPlayers().find((x) => x.id === p.playerId); } catch (e) { noteError("estates/build-menu:(コールバック: ?):L131", e); return undefined; } })();
    const msg = (m) => { if (player) { try { player.sendMessage(m); } catch (e) { noteError("estates/build-menu:msg:L131", e); } } };
    if (!res.ok) { msg(`§e[BMH 制作物]§r 準備プールから払えませんでした${res.reason ? `: ${res.reason}` : ""}`); return; }
    if (!player) { firePoolRefund(reqId); return; } // 建てる人がいないので返金だけ依頼する
    const dim = player.dimension;
    const origin = originFor(dim.id, p.bone, p.entry, p.rot);
    // 権利のモデル(0.7.13): 座標を確定すると、まず台座だけが建つ。本体は3日後に完成する。共有の建物(鉱山・港)の持分は 村50% / 会社50%。
    const rights = res.company ? { owner: res.company, shares: res.shared ? { village: 0.5, [res.company]: 0.5 } : { [res.company]: 1 } } : null;
    startCustomBuild(dim, origin, p.entry, p.rot, { company: true, tag: res.company ?? null, staged: true, rights }, (rec) => {
        if (!rec || (rec.buildFailed ?? 0) > 0) {
            firePoolRefund(reqId);
            msg("§e[BMH 制作物]§r 建築に失敗したため、準備プールへの返金を BMH に依頼しました");
            return;
        }
        msg(`§e[BMH 制作物]§r 「${p.entry.name}」の台座を建てました (準備プールから払い出し、不動産として登録)。${rec.doneDay}日目に建物が完成します`);
    });
}


async function openBuildConfirm(player, bone, entry, rot) {
    const msg = (m) => { try { player.sendMessage(m); } catch (e) { noteError("estates/build-menu:msg:L152", e); } };
    { // 区画整備の外の重なりや、道・使えない区画の上は、始める前に断る
        const ro = resolveOrigin(player.dimension.id, bone, entry, rot);
        if (ro.refuse) { msg(`§c[BMH]§r ${REFUSE_TEXT[ro.refuse]}`); return; }
        const o = originFor(player.dimension.id, bone, entry, rot);
        const rc = rotateCustomEntry(entry, rot);
        const hit = footprintConflicts(player.dimension.id, o.x, o.y, o.z, rc.w, rc.d, entry.h, rc.depth || 0);
        if (hit) { msg(`§c[BMH]§r すでにある建物(${hit.name ?? hit.customId})と重なるため、ここには建てられません`); return; }
    }
    const mats = baseMaterialsOf(entry);
    // 会社の枠(倉庫・グリーンハウス・木工所): 準備プールの建材を先に使い、足りない分は取り寄せ(割増)で、会社の資金から払う。骨ブロックのその場で建てられる。
    const bq = COMPANY_CUSTOMS.has(entry.id) ? boneQuote(player.id, entry.id) : null;
    if (bq && !bq.shared) {
        if (!bq.company) { msg("§e[BMH 制作物]§r 会社用の建物は、会社の社長だけが建てられます"); return; }
        const fee = bq.started ? "" : `着手の費用 ${bq.start} E + `;
        if (bq.total > bq.cash) { msg(`§e[BMH 制作物]§r 会社の資金が足りません (必要 ${bq.total} E / 会社の資金 ${bq.cash} E)`); return; }
        const ok = await askYesNo(player, entry.name, `必要素材:\n${matsList(mats)}\n\n会社「${bq.name}」の準備プールの建材を先に使い、足りない分は取り寄せ(割増)で、会社の資金から払います。\n${fee}取り寄せ ${bq.order} E = 合計 ${bq.total} E (会社の資金 ${bq.cash} E)\n\nまず台座が建ち、3日後に建物が完成します。建てますか？`);
        if (ok !== true) return;
        requestPoolPay(player, bone, entry, rot);
        return;
    }
    if (COMPANY_CUSTOMS.has(entry.id) && bmhPools()) { requestPoolPay(player, bone, entry, rot); return; } // 着手できない会社用建物(データセンター等)は、払い出しの結果をそのまま返す
    // 共有の枠(鉱山・港): 素材で払うか、建てた人のお金(割増)で払うかを選ぶ
    const sq = boneQuote(player.id, entry.id);
    // 会社の社長は、会社の権利で建てられる(3日後に完成。持分は 村50% / 会社50%)。寄贈(素材・お金)は従来どおり即時に建つ。
    if (sq && sq.shared && sq.company) {
        const f = new ActionFormData().title(entry.name).body(`必要素材:\n${matsList(mats)}\n\n会社の権利で建てる: 会社「${sq.name}」の準備プールの建材を先に使い、足りない分は取り寄せ(割増)。${sq.started ? "" : `着手の費用 ${sq.start} E + `}取り寄せ ${sq.order} E = 合計 ${sq.rightsTotal} E (会社の資金 ${sq.cash} E)\nまず台座が建ち、3日後に完成します。完成後の持分は 村50% / 会社50% です。\n\n寄贈: 素材またはお金(割増 ${sq.total} E)で、村に即時で建てます。`);
        f.button("会社の権利で建てる"); f.button("寄贈で建てる");
        const r0 = await showFormRetry(player, f);
        if (!r0 || r0.canceled || r0.selection === undefined) return;
        if (r0.selection === 0) {
            if (sq.rightsTotal > sq.cash) { msg(`§e[BMH 制作物]§r 会社の資金が足りません (必要 ${sq.rightsTotal} E / 会社の資金 ${sq.cash} E)`); return; }
            requestPoolPay(player, bone, entry, rot);
            return;
        }
    }
    if (sq && sq.shared) {
        const probe0 = probePay(player.dimension, bone, mats);
        const form = new ActionFormData().title(entry.name).body(`必要素材:\n${matsList(mats)}\n\n${probe0.ok ? `素材: ${probe0.source}から払えます。` : "素材: 足りません。"}\nお金: 割増で ${sq.total} E (建てた人の口座から払う。村への寄贈になります)`);
        form.button("素材で建てる"); form.button(`お金で建てる (${sq.total} E)`);
        const res = await showFormRetry(player, form);
        if (!res || res.canceled || res.selection === undefined) return;
        if (res.selection === 1) { await buildByMoney(player, bone, entry, rot, sq.total); return; }
    }
    const probe = probePay(player.dimension, bone, mats);
    const list = `必要素材:\n${matsList(mats)}`;
    // 素材で払うか、お金(割増)で払うかを選ぶ。素材が足りなければお金だけ。
    const mode = await choosePayment(player, bone, entry.name, mats, probe);
    if (mode === "money") { await buildByMoney(player, bone, entry, rot, generalBuildQuote(mats), mats); return; }
    if (mode !== "mats") return;
    const ok = await askYesNo(player, entry.name, `${list}\n\n${probe.source}から払って建てます。建てますか？`);
    if (ok !== true) return;
    const pay = payForBuild(player.dimension, bone, mats);
    if (!pay.ok) { msg(`§e[BMH 制作物]§r 素材が足りません: ${pay.lack.slice(0, 5).join(", ")}`); return; }
    const origin = originFor(player.dimension.id, bone, entry, rot);
    const company = COMPANY_CUSTOMS.has(entry.id);
    startCustomBuild(player.dimension, origin, entry, rot, { village: pay.vrec ? pay.vrec.id : null, company, undoPlayer: player }, (rec) => {
        msg(`§e[BMH 制作物]§r 「${entry.name}」を建てました (素材: ${matsText(mats, 4)}、不動産として登録)`);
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
    const form = new ActionFormData().title(title).body(`必要素材:\n${matsList(mats)}\n\n${probe.ok ? `素材: ${probe.source}から払えます。` : "素材: 足りません。"}\nお金: 割増で ${quote} E (取り寄せ)`);
    if (probe.ok) form.button("素材で建てる");
    form.button(`お金で建てる (${quote} E)`);
    const res = await showFormRetry(player, form);
    if (!res || res.canceled || res.selection === undefined) return null;
    return probe.ok && res.selection === 0 ? "mats" : "money";
}

// 共有の枠を、建てた人のお金(割増)で建てる。寄贈として、建てた人の名前を登録に残す。
async function buildByMoney(player, bone, entry, rot, quote, mats = null) {
    const msg = (m) => { try { player.sendMessage(m); } catch (e) { noteError("estates/build-menu:msg:buildByMoney", e); } };
    const pay = mats ? payGeneralBuild(player, mats) : payVillageBuild(player, entry.id);
    if (!pay.ok) { msg(`§e[BMH 制作物]§r お金が足りません (必要 ${pay.need ?? quote} E)`); return; }
    const origin = originFor(player.dimension.id, bone, entry, rot);
    const vrec = villageRecordNear(player.dimension, bone, 48);
    startCustomBuild(player.dimension, origin, entry, rot, { village: vrec ? vrec.id : null, company: false, donor: player.name, undoPlayer: player }, (rec) => {
        if (!rec || (rec.buildFailed ?? 0) > 0) { payVillageRefund(player, pay.paid); msg(`§e[BMH 制作物]§r 建築に失敗したため、${pay.paid} E を返しました`); return; }
        msg(`§e[BMH 制作物]§r 「${entry.name}」を建てました (${pay.paid} E、${player.name} さんの寄贈として登録)`);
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
            try { p.sendMessage("§7[BMH]§r プレビューを取り消しました"); } catch (e) { noteError("estates/build-menu:(コールバック: runInterval):L198", e); }
            try { p.onScreenDisplay.setActionBar(""); } catch (e) { noteError("estates/build-menu:(コールバック: runInterval):L199", e); }
            continue;
        }
        drawPreview(pv);
        try { p.onScreenDisplay.setActionBar(`プレビュー中: 骨ブロックを紙でタップすると確定 (あと${Math.max(0, Math.ceil((pv.expires - server.system.currentTick) / 20))}秒)`); } catch (e) { noteError("estates/build-menu:(コールバック: runInterval):L203", e); }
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
