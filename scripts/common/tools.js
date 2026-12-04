// tools.js — 村・不動産まわりを機能ごとに分けたファイル
import * as server from "@minecraft/server";
import { ActionFormData } from "@minecraft/server-ui";
import { getBlockSafe } from "./util.js";
import { CUSTOMS, rotDims, rotPoint, rotCardinal } from "../estates/customs.js";
import { BIOMES, BUILDINGS, COSTS, DOORS } from "../villages/village-data.js";
import { setSweepNotify, startDungeonDriver, startCleanupSweep, runsForMine, occupantsOf, annihilateRun } from "../estates/dungeon.js";
import { gauge, mineEstates } from "../estates/mine.js";
import { reportError } from "./base.js";
import { askYesNo, estCache, estDestroy, estLive, estLoad, foundationLayGen, foundationRemoveGen, matsList, payForBuild, probePay, showFormRetry, sweepEntities } from "../estates/estates.js";
import { villageRecordNear, whRebuildSet } from "../villages/villages.js";
import { choosePayment, showShortageForm, startPreview } from "../estates/build-menu.js";
import { payGeneralBuild } from "../economy/rvb-link.js";
import { siteOf } from "../villages/engine.js";
import { refreshVillages } from "../villages/index.js";
import { shared } from "./state.js";
import { noteError } from "../diag/errors.js";
import { tr, customName, isJa, bldName } from "./bi.js";
import { onWorldReady } from "./ready.js";
import { prefOn } from "./prefs.js";


// ---------- 起動の見える化とエラーの表面化 ----------
// でダンジョンのドライバ起動を 公開用の関数の中に入れてしまう配線ミスがあった
// (hello を叩くまでドライバが動かなかった)。起動はモジュール読み込み時にここで行う。
let _driverStarted = false;

function startRvbRuntime() {
    if (_driverStarted) return;
    _driverStarted = true;
    setSweepNotify((n) => { if (n > 0) for (const p of server.world.getAllPlayers()) { try { p.sendMessage(tr(p, `§e[BMH 鉱山]§r 地下の残骸を ${n} 件片付けました`, `§e[BMH Mine]§r Cleared ${n} leftovers underground`)); } catch (e) { noteError("common/tools:(コールバック: setSweepNotify):L28", e); } } });
    // 動的プロパティを読み書きするもの(地下のラン台帳・掃除)は、ワールドの読み込み後に始める
    onWorldReady(() => {
        try { server.world.setDynamicProperty("rvb:undo", undefined); } catch (e) { noteError("common/tools:startRvbRuntime:L27", e); } // 旧アンドゥ保存の掃除
        startDungeonDriver(() => mineEstates());
        startCleanupSweep();
    });
}

// ブラシのアンドゥは廃止した (作者の判断: 建てる前の地形を
// 戻す操作は事故りやすい。不動産の登録を消すのはメイス、更地化はメイスか
// 整地で足りる)。ライブラリ側には残る。旧い保存 (rvb:undo) は起動時に消す。
export function permToData(perm) {
    let states = {};
    try { states = perm.getAllStates ? perm.getAllStates() : {}; } catch (e) { noteError("common/tools:permToData:L38", e); }
    // BlockPermutation には typeId が無い(あるのは type.id)。typeId を読むと undefined が記録され、穴埋めが毎回失敗していた。
    return [perm.type?.id ?? perm.typeId, states];
}

function dataToPerm(d) {
    if (!d) return null;
    try { return server.BlockPermutation.resolve(d[0], d[1] || {}); } catch (e) { noteError("common/tools:dataToPerm:L44", e); }
    try { return server.BlockPermutation.resolve(d[0]); } catch (e) { noteError("common/tools:dataToPerm:L46", e); return null; }
}

export function estateVolumeAt(pos, dimId) {
    estLoad();
    for (const e of [...estCache.values()].reverse()) { // 重なりでは新しい方を優先 (ライブラリと同じ)
        if (e.dim !== dimId || !estLive(e)) continue;
        if (pos.x >= e.ox && pos.x < e.ox + e.w && pos.z >= e.oz && pos.z < e.oz + e.d && pos.y >= e.oy - (e.depth || 0) && pos.y < e.oy + e.h) return e;
    }
    return undefined;
}

function* demolishGen(dim, e) {
    let n = 0;
    for (let y = e.oy + e.h - 1; y >= e.oy - (e.depth || 0); y--) {
        for (let x = e.ox; x < e.ox + e.w; x++) for (let z = e.oz; z < e.oz + e.d; z++) {
            const b = getBlockSafe(dim, { x, y, z });
            if (b) {
                try { if (b.isWaterlogged) b.setWaterlogged(false); } catch (e) { noteError("common/tools:demolishGen:L119", e); }
                try { b.setType("minecraft:air"); } catch (e) { noteError("common/tools:demolishGen:L120", e); }
            }
            if (++n % 512 === 0) yield;
        }
    }
}

const demolishPrompts = new Set();
 // 確認の窓が二重に開くのを防ぐ
export async function confirmDemolish(player, e) {
    if (demolishPrompts.has(player.id)) return;
    demolishPrompts.add(player.id);
    try { await confirmDemolishInner(player, e); } finally { demolishPrompts.delete(player.id); }
}

async function confirmDemolishInner(player, e) {
    const msg = (m) => { try { player.sendMessage(m); } catch (e) { noteError("common/tools:msg:L136", e); } };
    const entry = CUSTOMS.find((c) => c.id === e.customId);
    const name = entry ? customName(player, entry) : e.customId;
    const dim = server.world.getDimension(e.dim);
    const mineShape = { dim: e.dim, ox: e.ox, oy: e.oy, oz: e.oz };
    if (e.customId === "custom:mine" && runsForMine(mineShape).some((r) => occupantsOf(r).length > 0)) {
        msg(tr(player, "§e[BMH 鉱山]§r 地下に人がいるため壊せません", "§e[BMH Mine]§r Cannot demolish it while people are underground"));
        return;
    }
    const ok = await askYesNo(player, tr(player, "建物を壊す", "Demolish building"), e.customId === "custom:datacenter" ? tr(player, `「${name}」は規模が大きいため、建物全体を全面的に消します。よろしいですか？`, `"${name}" is large, so the whole building will be wiped out. Proceed?`) : tr(player, `「${name}」を更地に戻します。よろしいですか？`, `"${name}" will be cleared back to bare land. Proceed?`));
    if (ok !== true) return;
    if (e.customId === "custom:mine") for (const r of runsForMine(mineShape)) { try { annihilateRun(r); } catch (e) { noteError("common/tools:confirmDemolishInner:L147", e); } }
    shared.activeJobs++;
    const state = { done: false };
    server.system.runJob((function* () { yield* demolishGen(dim, e); state.done = true; })());
    const iv = server.system.runInterval(() => {
        if (!state.done) return;
        server.system.clearRun(iv);
        shared.activeJobs--;
        try {
            const items = dim.getEntities({ type: "minecraft:item", location: { x: e.ox + e.w / 2, y: e.oy + e.h / 2, z: e.oz + e.d / 2 }, maxDistance: Math.max(e.w, e.d) });
            for (const it of items) {
                const l = it.location;
                if (l.x >= e.ox && l.x < e.ox + e.w && l.z >= e.oz && l.z < e.oz + e.d && l.y >= e.oy - (e.depth || 0) - 1 && l.y < e.oy + e.h) { try { it.remove(); } catch (e) { noteError("common/tools:(コールバック: runInterval):L159", e); } }
            }
        } catch (e) { noteError("common/tools:(コールバック: runInterval):L161", e); }
        estDestroy(e); // 登録は消さず【破棄】にする
        whRebuildSet();
        msg(tr(player, `§e[BMH]§r 「${name}」を更地に戻しました (登録は【破棄】として残します)`, `§e[BMH]§r "${name}" was cleared (its record stays as [Discarded])`));
    }, 10);
}

// 村ジャンル: バニラ村の建物 (200件) を骨ブロックから建てる。
// データは Village Library から移植 (BUILDINGS / DOORS / COSTS は village.js)。
// 建てた建物は不動産レコードにはせず、村の現場スキャンが職業ブロック/ベッドで
// 検出して登録する (鐘の村でも、村の外でも、同じ仕組み)。
export async function openVillageBiomes(player, bone) {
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

export async function openVillageConfirm(player, bone, item, rot) {
    const dim = player.dimension;
    const mats = COSTS[item[0]] || {};
    const probe = probePay(dim, bone, mats);
    const mode = await choosePayment(player, bone, bldName(player, `${item[2]} No.${item[1]}`), mats, probe);
    if (mode === "money") {
        const pm = payGeneralBuild(player, mats);
        if (!pm.ok) { try { player.sendMessage(tr(player, `§c[BMH]§r お金が足りません (必要 ${pm.need ?? "?"} E)`, `§c[BMH]§r Not enough money (need ${pm.need ?? "?"} E)`)); } catch (e) { noteError("common/tools:openVillageConfirm:money", e); } return; }
        try { player.sendMessage(tr(player, `§e[BMH]§r ${pm.paid} E(割増)で建てます`, `§e[BMH]§r Building for ${pm.paid} E (markup)`)); } catch (e) { noteError("common/tools:openVillageConfirm:money2", e); }
        buildVillageStruct(player, bone, item, rot);
        return;
    }
    if (mode !== "mats") return;
    const ok = await askYesNo(player, bldName(player, `${item[2]} No.${item[1]}`), tr(player, `必要素材:\n${matsList(mats)}\n\n支払い: ${probe.source === "village" ? "村の倉庫" : "近くのチェスト"}\nこの内容で建てますか？`, `Materials needed:\n${matsList(mats, 15, "en")}\n\nPaid from: ${probe.source === "village" ? "the village warehouse" : "nearby chests"}\nBuild with this?`));
    if (ok !== true) return;
    const pay = payForBuild(dim, bone, mats);
    if (!pay.ok) { try { player.sendMessage(tr(player, `§c[BMH]§r 素材が足りなくなりました: ${matsList(pay.lackMats || {}, 5)}`, `§c[BMH]§r Ran out of materials: ${matsList(pay.lackMats || {}, 5, "en")}`)); } catch (e) { noteError("common/tools:openVillageConfirm:L222", e); } return; }
    buildVillageStruct(player, bone, item, rot);
}

function refreshVillageScan(dim, nearLoc) {
    const rec = villageRecordNear(dim, nearLoc, 64);
    if (!rec) return;
    rec.site = undefined;
    try { siteOf(dim, rec); } catch (e) { noteError("common/tools:refreshVillageScan:L230", e); }
    refreshVillages();
}

// 建物の上に被さっているもの (木の冠など) を空気にする。建築前の地形は記録しない(解体は更地化に一本化)。
export function* aboveClearGen(dim, ox, topY, oz, w, d, prog) {
    let n = 0;
    for (let y = topY; y < topY + 32; y++) for (let x = 0; x < w; x++) for (let z = 0; z < d; z++) {
        const b = getBlockSafe(dim, { x: ox + x, y, z: oz + z });
        if (b && !b.isAir) { try { b.setType("minecraft:air"); } catch (e) { noteError("common/tools:aboveClearGen", e); } }
        if (++n % 512 === 0) { if (prog) prog.done += 512; yield; }
    }
    if (prog) prog.done += n % 512;
}

// ---------- 村の建物の台帳 (メイスで壊せるように) ----------
// 村の建物 (structure load で建てる方) は不動産 (estate) ではないので、建てた
// 場所の台帳が別に要る。ライブラリは全建物を1つの台帳で扱い、メイスで壊せる。
// 以前は台帳自体が無かったため、村の建物はメイスでタップしても無言で何も
// 起きなかった (実機の指摘)。
export const structCache = [];

let structLoaded = false;

export function structReset() { structCache.length = 0; structLoaded = false; }

export function structRegLoad() {
    if (structLoaded) return;
    structLoaded = true;
    try {
        const arr = JSON.parse(server.world.getDynamicProperty("rvb:structs") ?? "[]");
        if (Array.isArray(arr)) for (const s of arr) if (s && s.id) structCache.push(s);
    } catch (e) { noteError("common/tools:structRegLoad:L259", e); }
}

function structRegSave() {
    try { server.world.setDynamicProperty("rvb:structs", JSON.stringify(structCache)); } catch (e) { noteError("common/tools:structRegSave:L263", e); }
}

function structRegAdd(s) {
    structRegLoad();
    structCache.push(s);
    structRegSave();
}

// 村の建物の登録も消さず【破棄】にする(null 参照を避ける)
export function structDestroy(s) {
    structRegLoad();
    s.status = "destroyed";
    try { s.destroyedDay = server.world.getDay(); } catch (e) { noteError("common/tools:structDestroy", e); }
    structRegSave();
}

function structRegRemoveAt(dimId, ox, oy, oz) {
    structRegLoad();
    const next = structCache.filter((s) => !(s.status !== "destroyed" && s.dim === dimId && s.ox === ox && s.oy === oy && s.oz === oz)); // 【破棄】の記録は残す
    if (next.length !== structCache.length) { structCache.length = 0; structCache.push(...next); structRegSave(); }
}

export function structAt(pos, dimId) {
    structRegLoad();
    for (let i = structCache.length - 1; i >= 0; i--) { // 重なりでは新しい方を優先 (ライブラリと同じ)
        const s = structCache[i];
        if (s.status !== "destroyed" && s.dim === dimId && pos.x >= s.ox && pos.x < s.ox + s.w && pos.z >= s.oz && pos.z < s.oz + s.d && pos.y >= s.oy && pos.y < s.oy + s.h) return s;
    }
    return undefined;
}

export async function confirmDemolishStruct(player, s) {
    if (demolishPrompts.has(player.id)) return;
    demolishPrompts.add(player.id);
    try {
        const msg = (m) => { try { player.sendMessage(m); } catch (e) { noteError("common/tools:msg:L297", e); } };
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
                    if (l.x >= s.ox && l.x < s.ox + s.w && l.z >= s.oz && l.z < s.oz + s.d && l.y >= s.oy - 1 && l.y < s.oy + s.h) { try { it.remove(); } catch (e) { noteError("common/tools:(コールバック: runInterval):L312", e); } }
                }
            } catch (e) { noteError("common/tools:(コールバック: runInterval):L314", e); }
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
                try { e.remove(); } catch (e) { noteError("common/tools:done:L342", e); }
            }
        } catch (e) { noteError("common/tools:done:L344", e); }
        // ドアは構造物ロードでアイテム化して落ちるため、DOORS の位置へ付け直す
        let doorFail = 0;
        for (const [dx, dy, dz, type, facing, hinge, open] of (DOORS[id] || [])) {
            const [rx, rz] = rotPoint(dx, dz, bw, bd, rot);
            const lx = origin.x + rx, ly = origin.y + dy, lz = origin.z + rz;
            const rf = rotCardinal(facing, rot);
            const full = `setblock ${lx} ${ly} ${lz} ${type} ["minecraft:cardinal_direction"="${rf}","door_hinge_bit"=${hinge ? "true" : "false"},"open_bit"=${open ? "true" : "false"}]`;
            const lite = `setblock ${lx} ${ly} ${lz} ${type} ["minecraft:cardinal_direction"="${rf}"]`;
            let okDoor = false;
            try { dim.runCommand(full); okDoor = true; } catch (e) { noteError("common/tools:done:L354", e); }
            if (!okDoor) { try { dim.runCommand(lite); okDoor = true; } catch (e) { noteError("common/tools:done:L355", e); } }
            if (!okDoor) doorFail++;
        }
        if (doorFail > 0) reportError("村の建物のドア付け直し", new Error(`${doorFail}件失敗`), player);
        structRegAdd({ id, dim: dim.id, ox: origin.x, oy: origin.y, oz: origin.z, rot, w, h: bh, d, label: `${label} No.${item[1]}` });
        refreshVillageScan(dim, origin);
        shared.activeJobs--;
        try { player.sendMessage(tr(player, `§a[BMH]§r ${label} No.${item[1]} を建てました (${w} x ${bh} x ${d})`, `§a[BMH]§r Built ${bldName(player, label)} No.${item[1]} (${w} x ${bh} x ${d})`)); } catch (e) { noteError("common/tools:done:L362", e); }
    };
    // 手筈: 土台を展開 → 寄せる → 土台撤去 → ロード → 上空の片付け
    server.system.runJob((function* () {
        try {
            yield* foundationLayGen(dim, origin, w, d, prog);
            sweepEntities(dim, origin, w, bh, d);
            try { player.sendMessage(tr(player, `§e[BMH]§r 土台 (${w}x${d}) を敷きました`, `§e[BMH]§r Laid the foundation (${w}x${d})`)); } catch (e) { noteError("common/tools:(コールバック: ?):L371", e); }
            yield* foundationRemoveGen(dim, origin, w, d, prog);
            sweepEntities(dim, origin, w, bh, d);
            try { dim.runCommand(`structure load ${id} ${origin.x} ${origin.y} ${origin.z}` + (rot ? ` ${rot * 90}_degrees` : "")); } catch (e) { noteError("common/tools:(コールバック: ?):L375", e); state.error = e; }
            if (!state.error) {
                prog.done += 1;
                yield* aboveClearGen(dim, origin.x, origin.y + bh, origin.z, w, d, prog);
            }
        } catch (e) { noteError("common/tools:(コールバック: ?):L381", e); state.error = e; }
        state.done = true;
    })());
    const iv = server.system.runInterval(() => {
        if (!state.done) {
            const pct = Math.max(0, Math.min(100, Math.floor(prog.done * 100 / Math.max(1, prog.total))));
            try { if (prefOn(player, "progress")) player.onScreenDisplay.setActionBar(tr(player, `§e「${label} No.${item[1]}」を建てています… ${gauge(pct)} ${pct}%`, `§eBuilding "${bldName(player, label)} No.${item[1]}"... ${gauge(pct)} ${pct}%`)); } catch (e) { noteError("common/tools:(コールバック: runInterval):L386", e); }
            return;
        }
        server.system.clearRun(iv);
        try { player.onScreenDisplay.setActionBar(""); } catch (e) { noteError("common/tools:(コールバック: runInterval):L390", e); }
        if (state.error) { shared.activeJobs--; reportError("村の建物のロード", state.error, player); return; }
        try { done(); } catch (e) { shared.activeJobs--; reportError("村の建物の仕上げ", e, player); }
    }, 10);
}

// このファイルの起動時の処理(購読・定期処理)。main.js が決まった順に呼ぶ。
export function init_tools() {

// ---------- 骨ブロックの案内 ----------
// 骨ブロックは原点マーカーで、タップ自体には反応しないのが仕様。ただし何も起きないと
// 壊れているように見えるので、タップしたら使い方をチャットに出す (実機の声を受けて追加)。
try {
    server.world.beforeEvents.playerInteractWithBlock.subscribe((ev) => {
        if (!ev.isFirstEvent) return;
        const { player, block } = ev;
        if (!block || block.typeId !== "minecraft:bone_block") return;
        server.system.run(() => {
            try {
                if (!prefOn(player, "guide")) return; // 案内は既定で出さない(個人設定でオン)
                player.sendMessage(tr(player, "§e[BMH]§r 骨ブロックは原点マーカーです (16マス以内から操作します)", "§e[BMH]§r The bone block is the origin marker (operate it within 16 blocks)"));
                player.sendMessage(tr(player, "§e[BMH]§r 建てる: 紙を持って骨ブロックをタップ (メニュー) か /scriptevent bmh:place <id>", "§e[BMH]§r Build: tap the bone block while holding paper (menu) or /scriptevent bmh:place <id>"));
                player.sendMessage(tr(player, "§e[BMH]§r 壊す: メイスで建物をタップ", "§e[BMH]§r Demolish: tap the building with a mace"));
                player.sendMessage(tr(player, "§e[BMH]§r 整地: /scriptevent bmh:grade / 一覧: /scriptevent bmh:help", "§e[BMH]§r Level ground: /scriptevent bmh:grade / list: /scriptevent bmh:help"));
            } catch (e) { noteError("common/tools:(コールバック: run):L413", e); }
        });
    });
} catch (e) { noteError("common/tools:init_tools:L416", e); }

try {
    startRvbRuntime();
    console.log("[BMH] 不動産と村を読み込みました");
} catch (e) { reportError("起動", e); }

try {
    server.world.afterEvents.playerSpawn.subscribe((ev) => {
        if (!ev.initialSpawn) return;
        try { if (prefOn(ev.player, "guide")) ev.player.sendMessage(tr(ev.player, "§e[BMH]§r 不動産と村: 紙を持って骨ブロックをタップで建築 / /scriptevent bmh:help でコマンド一覧", "§e[BMH]§r Real estate and villages: tap a bone block with paper to build / /scriptevent bmh:help lists commands")); } catch (e) { noteError("common/tools:(コールバック: subscribe):L426", e); }
    });
} catch (e) { reportError("参加時の挨拶", e); }
}
