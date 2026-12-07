// mine.js — 村・不動産まわりを機能ごとに分けたファイル
import * as server from "@minecraft/server";
import { rotPoint, rotVec } from "./customs.js";
import { dungeonActive, pendingOf, isUGDim, boardRun, drawVariant, PICKAXE_TIER, createRun, runsForMine, isAtriumReady, genProgress, annihilateRun, occupantsOf, runAt, atriumRunAt, ARR_Y, variantById } from "./dungeon.js";
import { estCache, estLoad, estLive } from "./registry.js";
import { askYesNo } from "../common/forms.js";
import { portTapAt } from "./port.js";
import { noteError } from "../diag/errors.js";
import { perfWrap } from "../diag/perf.js";
import { prefOn } from "../common/prefs.js";
import { tr, isJa } from "../common/bi.js";


// ---------- 鉱山のダンジョン (Village Library v029-v034 の移植) ----------
// 鉱山 (制作物) が鉱山1つ分で、ダンジョンはその中身。地下は降りるたびのラン:
// ツルハシで入口の黒コンクリートをタップすると代金のツルハシを消費して種類を抽選し、
// 30秒の準備のあと、入口に集まった最大4人が新しい区画へ降りる。帰りは到着広間に
// 全員で立つ (全員一致の代わりの方式)。フォームは使わない (タップと立つことが合図)。
export function mineEstates() {
    estLoad();
    return [...estCache.values()].filter((e) => estLive(e) && e.customId === "custom:mine").map((e) => ({ dim: e.dim, ox: e.ox, oy: e.oy, oz: e.oz, rot: e.rot || 0 }));
}

// 一時措置 (作者の実機確認: 地下ダンジョンの生成が重すぎる)。
// 生成の改善が済むまで、入口のインタラクトは「準備中」表示にし、出入りは
// コマンドのみにする。改善後にこのフラグを true にすれば元の導線に戻る。
const DUNGEON_GATE_OPEN = false;

function minePatchAt(pos, dimId) {
    for (const m of mineEstates()) {
        if (dimId && m.dim !== dimId) continue;
        if (pos.y !== m.oy - 1) continue;
        const [ax, az] = rotPoint(2, 2, 9, 9, m.rot || 0);
        const [bx, bz] = rotPoint(4, 6, 9, 9, m.rot || 0);
        const dx = pos.x - m.ox, dz = pos.z - m.oz;
        if (dx >= Math.min(ax, bx) && dx <= Math.max(ax, bx) && dz >= Math.min(az, bz) && dz <= Math.max(az, bz)) return m;
    }
    return undefined;
}

function hasEnchantments(itemStack) {
    try {
        const ec = itemStack && itemStack.getComponent ? itemStack.getComponent("minecraft:enchantable") : undefined;
        const list = ec && ec.getEnchantments ? ec.getEnchantments() : undefined;
        return !!(list && list.length > 0);
    } catch (e) { noteError("estates/mine:hasEnchantments:L42", e); return false; }
}

function invConsume(player, typeId, n) {
    try {
        const inv = player.getComponent("minecraft:inventory")?.container;
        if (!inv) return false;
        for (let i = 0; i < inv.size && n > 0; i++) {
            const it = inv.getItem(i);
            if (!it || it.typeId !== typeId) continue;
            if (hasEnchantments(it)) continue;
            if (it.amount > n) { it.amount -= n; inv.setItem(i, it); n = 0; }
            else { n -= it.amount; inv.setItem(i, undefined); }
        }
        return n <= 0;
    } catch (e) { noteError("estates/mine:invConsume:L57", e); return false; }
}

export function gauge(pct) { const f = Math.max(0, Math.min(10, Math.round(pct / 10))); return "■".repeat(f) + "□".repeat(10 - f); }

const preps = new Map();

const PREP_TICKS = 600;

function mineKeyOf(m) { return m.dim + "|" + m.ox + "," + m.oy + "," + m.oz; }

function patchRectOf(m) {
    const [ax, az] = rotPoint(2, 2, 9, 9, m.rot || 0);
    const [bx, bz] = rotPoint(4, 6, 9, 9, m.rot || 0);
    return { x0: Math.min(ax, bx), x1: Math.max(ax, bx), z0: Math.min(az, bz), z1: Math.max(az, bz) };
}

function playersOnPatch(m) {
    const r = patchRectOf(m);
    return server.world.getAllPlayers().filter((p) => {
        if (!p.dimension || p.dimension.id !== m.dim) return false;
        const l = p.location;
        const bx = Math.floor(l.x) - m.ox, bz = Math.floor(l.z) - m.oz;
        return bx >= r.x0 && bx <= r.x1 && bz >= r.z0 && bz <= r.z1 && l.y >= m.oy - 0.5 && l.y <= m.oy + 1.5;
    });
}

function boardParty(run, party) {
    const cb = {
        onProgress: (p, sec, prog) => { try { if (!prefOn(p, "progress")) return; const pct = prog && prog.total ? Math.floor(prog.done * 100 / prog.total) : 0; p.onScreenDisplay.setActionBar(tr(p, `§e洞窟を準備中 ${gauge(pct)} ${pct}%`, `§ePreparing the cave ${gauge(pct)} ${pct}%`)); } catch (e) { noteError("estates/mine:onProgress:L85", e); } },
        onArrived: (p) => { try { p.sendMessage(DUNGEON_GATE_OPEN ? tr(p, "§b[BMH 鉱山]§r 洞窟に到着しました。帰りは到着広間に全員で立ってください", "§b[BMH Mine]§r You have arrived in the cave. To go back, everyone stands in the arrival hall") : tr(p, "§b[BMH 鉱山]§r 洞窟に到着しました。帰る時は /scriptevent bmh:cave up を使ってください", "§b[BMH Mine]§r You have arrived in the cave. To go back, use /scriptevent bmh:cave up")); } catch (e) { noteError("estates/mine:onArrived:L86", e); } },
        onFailed: (p) => { try { p.sendMessage(tr(p, "§c[BMH 鉱山]§r 降りられませんでした", "§c[BMH Mine]§r Could not go down")); } catch (e) { noteError("estates/mine:onFailed:L87", e); } },
    };
    const eligible = party.filter((p) => !pendingOf(p.id) && !(p.dimension && isUGDim(p.dimension.id)));
    if (!eligible.length) return false;
    boardRun(run, eligible, cb);
    return true;
}

const PICK_NAME = {
    "minecraft:wooden_pickaxe": "木のツルハシ", "minecraft:stone_pickaxe": "石のツルハシ", "minecraft:copper_pickaxe": "銅のツルハシ",
    "minecraft:iron_pickaxe": "鉄のツルハシ", "minecraft:golden_pickaxe": "金のツルハシ",
    "minecraft:diamond_pickaxe": "ダイヤモンドのツルハシ", "minecraft:netherite_pickaxe": "ネザライトのツルハシ",
};
const PICK_NAME_EN = {
    "minecraft:wooden_pickaxe": "Wooden Pickaxe", "minecraft:stone_pickaxe": "Stone Pickaxe", "minecraft:copper_pickaxe": "Copper Pickaxe",
    "minecraft:iron_pickaxe": "Iron Pickaxe", "minecraft:golden_pickaxe": "Golden Pickaxe",
    "minecraft:diamond_pickaxe": "Diamond Pickaxe", "minecraft:netherite_pickaxe": "Netherite Pickaxe",
};

async function confirmDescent(player, mine, pickType) {
    const msg = (m) => { try { player.sendMessage(m); } catch (e) { noteError("estates/mine:msg:L102", e); } };
    const pickName = isJa(player) ? (PICK_NAME[pickType] || pickType) : (PICK_NAME_EN[pickType] || pickType);
    if (preps.has(mineKeyOf(mine))) { msg(tr(player, "§e[BMH 鉱山]§r 出発準備中です。入口の黒コンクリートの上に集まってください", "§e[BMH Mine]§r Departure is being prepared. Gather on the black concrete at the entrance")); return; }
    const ok = await askYesNo(player, tr(player, "洞窟へ降りる", "Go down the cave"), tr(player, `${pickName}を代金として消費します。よろしいですか？`, `${pickName} will be consumed as the fare. Is that OK?`));
    if (ok !== true) return;
    startDescent(player, mine, pickType);
}

function startDescent(player, mine, pickType) {
    const msg = (m) => { try { player.sendMessage(m); } catch (e) { noteError("estates/mine:msg:L110", e); } };
    const key = mineKeyOf(mine);
    if (preps.has(key)) { msg(tr(player, "§e[BMH 鉱山]§r 出発準備中です。入口の黒コンクリートの上に集まってください", "§e[BMH Mine]§r Departure is being prepared. Gather on the black concrete at the entrance")); return; }
    if (!invConsume(player, pickType, 1)) { msg(tr(player, "§c[BMH 鉱山]§r ツルハシが消費できませんでした", "§c[BMH Mine]§r The pickaxe could not be consumed")); return; }
    const variant = drawVariant(PICKAXE_TIER[pickType]);
    const run = createRun(mine, variant);
    preps.set(key, { mine, tapperId: player.id, variant, run, endsAt: server.system.currentTick + PREP_TICKS });
    for (const p of server.world.getAllPlayers()) {
        if (!p.dimension || p.dimension.id !== mine.dim) continue;
        const dx = p.location.x - mine.ox, dz = p.location.z - mine.oz;
        if (p.id !== player.id && dx * dx + dz * dz > 32 * 32) continue;
        try { p.sendMessage(tr(p, `§d[BMH 鉱山]§r ${variant.ja}を引きました。30秒後に、入口の上にいる人 (最大4人) が出発します`, `§d[BMH Mine]§r You drew ${variant.en}. In 30 seconds, those standing on the entrance (up to 4 players) will depart`)); } catch (e) { noteError("estates/mine:startDescent:L121", e); }
    }
}

function warpUp(player, run) {
    const msg = (m) => { try { player.sendMessage(m); } catch (e) { noteError("estates/mine:msg:L126", e); } };
    let home;
    try { home = server.world.getDimension(run.dim || "minecraft:overworld"); } catch (e) { noteError("estates/mine:warpUp:L129", e); msg(tr(player, "§c[BMH 鉱山]§r 戻り先のディメンションが見つかりません", "§c[BMH Mine]§r The return dimension was not found")); return; }
    const [fx, fz] = rotVec(3.5, -2.5, run.rot || 0);
    try { player.teleport({ x: run.ox + fx, y: run.oy, z: run.oz + fz }, { dimension: home, rotation: { x: 0, y: (run.rot || 0) * 90 } }); } catch (e) { noteError("estates/mine:warpUp:L131", e); msg(tr(player, "§c[BMH 鉱山]§r 地上へ戻れませんでした", "§c[BMH Mine]§r Could not return to the surface")); return; }
    msg(tr(player, "§b[BMH 鉱山]§r 地上へ戻りました", "§b[BMH Mine]§r Returned to the surface"));
}

// 帰還: 到着広間に全員が揃って1秒立つと全員が地上へ戻る (全員一致の方式)。
// 到着直後の誤発を防ぐため、広間を一度離れた人だけが数えられる。
const armedReturn = new Set();
 // player.id + "|" + runKey (広間を一度離れた人だけが発動できる)
const standTrack = new Map();

const returnVotes = new Map();
 // runKey -> { run, initiatorId, answers, endsAt }
const returnCooldown = new Map();
 // runKey -> tick
function resolveReturnVote(runKey, timedOut) {
    const v = returnVotes.get(runKey);
    if (!v) return;
    const occupants = occupantsOf(v.run);
    const voters = occupants.filter((p) => p.id !== v.initiatorId);
    if (!timedOut && !voters.every((p) => v.answers.has(p.id))) return;
    returnVotes.delete(runKey);
    const passed = occupants.some((p) => p.id === v.initiatorId) && voters.every((p) => p.answers.get(p.id) === true);
    if (passed) {
        for (const p of occupants) warpUp(p, v.run);
    } else {
        returnCooldown.set(runKey, server.system.currentTick + 600);
        for (const p of occupants) { try { p.sendMessage(tr(p, "§c[BMH 鉱山]§r 帰還の投票は否決されました", "§c[BMH Mine]§r The vote to return was rejected")); } catch (e) { noteError("estates/mine:resolveReturnVote:L156", e); } }
    }
}

function startReturnVote(run, initiator) {
    const occupants = occupantsOf(run);
    if (occupants.length <= 1) { warpUp(initiator, run); return; }
    const v = { run, initiatorId: initiator.id, answers: new Map(), endsAt: server.system.currentTick + 300 };
    returnVotes.set(run.key, v);
    for (const p of occupants) {
        if (p.id === initiator.id) continue;
        askYesNo(p, tr(p, "帰還の投票", "Return vote"), tr(p, `${initiator.name}さんが帰還を提案しました。全員が地上へ戻ります。`, `${initiator.name} proposed returning. Everyone will go back to the surface.`)).then((ans) => {
            if (ans !== undefined && returnVotes.get(run.key) === v) { v.answers.set(p.id, ans); resolveReturnVote(run.key, false); }
        }).catch((e) => { noteError("estates/mine:(コールバック: catch):L169", e); });
    }
}

// コマンド入口 (テスト用): 近くの鉱山から即搭乗
export function caveCommand(player, args) {
    const msg = (m) => { try { player.sendMessage(m); } catch (e) { noteError("estates/mine:msg:L175", e); } };
    // 帰還もコマンドのみ: 地下にいる間は bmh:cave up で地上へ戻る
    if (args[0] === "up" || args[0] === "return") {
        if (!player.dimension || !isUGDim(player.dimension.id)) { msg(tr(player, "§e[BMH 鉱山]§r 地下にいません", "§e[BMH Mine]§r You are not underground")); return; }
        const run = runAt(player.dimension.id, player.location);
        if (!run) { msg(tr(player, "§c[BMH 鉱山]§r 帰還できるランが見つかりません", "§c[BMH Mine]§r No run to return from was found")); return; }
        warpUp(player, run);
        return;
    }
    const variant = variantById(args[0] || "normal");
    let best = null, bd = Infinity;
    for (const m of mineEstates()) {
        if (m.dim !== player.dimension.id) continue;
        const d = (m.ox - player.location.x) ** 2 + (m.oz - player.location.z) ** 2;
        if (d < bd) { bd = d; best = m; }
    }
    if (!best) { msg(tr(player, "§e[BMH 鉱山]§r 近くに鉱山がありません", "§e[BMH Mine]§r There is no mine nearby")); return; }
    const run = createRun(best, variant);
    if (!boardParty(run, [player])) { annihilateRun(run); msg(tr(player, "§c[BMH 鉱山]§r 降りられませんでした", "§c[BMH Mine]§r Could not go down")); }
}

// このファイルの起動時の処理(購読・定期処理)。main.js が決まった順に呼ぶ。
export function init_mine() {

server.system.runInterval(perfWrap("mine.prep", () => {
    if (!dungeonActive()) return; // 地下ダンジョンの定期処理が止まっている間(ランが無い間)は、準備中の表示も要らない
    try {
        const now = server.system.currentTick;
        for (const [key, pr] of [...preps]) {
            const mine = mineEstates().find((m) => mineKeyOf(m) === key);
            if (!mine || pr.run.dying || !runsForMine(mine).includes(pr.run)) { preps.delete(key); continue; }
            const remain = Math.ceil((pr.endsAt - now) / 20);
            const genReady = isAtriumReady(pr.run) || now > pr.endsAt + 3600;
            if (remain > 0 || !genReady) {
                const prog = genProgress(pr.run);
                const pct = prog.total ? Math.floor(prog.done * 100 / prog.total) : 0;
                for (const p of server.world.getAllPlayers()) {
                    if (!p.dimension || p.dimension.id !== mine.dim) continue;
                    const dx = p.location.x - mine.ox, dz = p.location.z - mine.oz;
                    if (dx * dx + dz * dz > 24 * 24) continue;
                    try { p.onScreenDisplay.setActionBar(remain > 0 ? tr(p, `§e${pr.variant.ja} へ出発まで ${remain} 秒 ${gauge(pct)} ${pct}%`, `§e${remain} s until departure to ${pr.variant.en} ${gauge(pct)} ${pct}%`) : tr(p, `§e${pr.variant.ja} の生成中 ${gauge(pct)} ${pct}%`, `§eGenerating ${pr.variant.en} ${gauge(pct)} ${pct}%`)); } catch (e) { noteError("estates/mine:(コールバック: runInterval):L214", e); }
                }
                continue;
            }
            preps.delete(key);
            const r = patchRectOf(mine);
            const cx = mine.ox + (r.x0 + r.x1 + 1) / 2, cz = mine.oz + (r.z0 + r.z1 + 1) / 2;
            const onPatch = playersOnPatch(mine);
            onPatch.sort((a, b) => {
                if (a.id === pr.tapperId) return -1;
                if (b.id === pr.tapperId) return 1;
                return ((a.location.x - cx) ** 2 + (a.location.z - cz) ** 2) - ((b.location.x - cx) ** 2 + (b.location.z - cz) ** 2);
            });
            const party = onPatch.slice(0, 4);
            for (const p of onPatch.slice(4)) { try { p.sendMessage(tr(p, "§e[BMH 鉱山]§r パーティは4人までです。今回は見送りです", "§e[BMH Mine]§r A party is limited to 4 players. You are left out this time")); } catch (e) { noteError("estates/mine:(コールバック: runInterval):L228", e); } }
            if (!party.length || !boardParty(pr.run, party)) {
                const tp = server.world.getAllPlayers().find((p) => p.id === pr.tapperId);
                if (tp) { try { tp.sendMessage(tr(tp, "§c[BMH 鉱山]§r 誰も入口にいなかったため、出発は取り消しです (ツルハシは戻りません)", "§c[BMH Mine]§r Nobody was on the entrance, so the departure was cancelled (the pickaxe is not returned)")); } catch (e) { noteError("estates/mine:(コールバック: runInterval):L231", e); } }
                annihilateRun(pr.run);
            }
        }
    } catch (e) { console.warn("[BMH] prep: " + e); }
}), 10);

// 鉱山の入口タップ (ツルハシ = 代金、先払い。タップ自体が確認の代わり)
try {
    server.world.beforeEvents.playerInteractWithBlock.subscribe((ev) => {
        if (!ev.isFirstEvent) return;
        const { player, block, itemStack } = ev;
        if (!block || block.typeId !== "minecraft:black_concrete") return;
        const m = minePatchAt(block.location, block.dimension?.id);
        if (!m) return;
        if (itemStack && itemStack.typeId === "minecraft:mace") return;
        ev.cancel = true;
        server.system.run(() => {
            if (!DUNGEON_GATE_OPEN) { try { player.sendMessage(tr(player, "§e[BMH 鉱山]§r 地下ダンジョンは準備中です (生成の改善中)。入る時は /scriptevent bmh:cave <種類> を使ってください", "§e[BMH Mine]§r The underground dungeon is being prepared (generation is being improved). To enter, use /scriptevent bmh:cave <type>")); } catch (e) { noteError("estates/mine:(コールバック: run):L249", e); } }
            else if (itemStack && PICKAXE_TIER[itemStack.typeId]) {
                if (hasEnchantments(itemStack)) { try { player.sendMessage(tr(player, "§c[BMH 鉱山]§r エンチャント付きのツルハシは代金に使えません", "§c[BMH Mine]§r An enchanted pickaxe cannot be used as the fare")); } catch (e) { noteError("estates/mine:(コールバック: run):L251", e); } }
                else confirmDescent(player, m, itemStack.typeId).catch((e) => console.warn("[BMH] descent: " + e));
            } else {
                try { player.sendMessage(tr(player, "§e[BMH 鉱山]§r ツルハシを持ってタップすると、代金として消費して洞窟へ降りられます", "§e[BMH Mine]§r Tap while holding a pickaxe to consume it as the fare and go down the cave")); } catch (e) { noteError("estates/mine:(コールバック: run):L254", e); }
            }
        });
    });
} catch (e) { noteError("estates/mine:init_mine:L258", e); }

server.system.runInterval(perfWrap("mine.vote", () => {
    if (!dungeonActive()) return; // 同上(ランが無ければ、地下の投票も立ち位置の判定も無い)
    try {
        const now = server.system.currentTick;
        for (const [k] of [...returnVotes]) { const vv = returnVotes.get(k); if (vv) resolveReturnVote(k, now > vv.endsAt); }
        for (const p of server.world.getAllPlayers()) {
            if (!p.dimension || !isUGDim(p.dimension.id)) {
                standTrack.delete(p.id);
                for (const k of [...armedReturn]) if (k.startsWith(p.id + "|")) armedReturn.delete(k);
                continue;
            }
            const runHere = runAt(p.dimension.id, p.location);
            if (!runHere) { standTrack.delete(p.id); continue; }
            const loc = p.location;
            const onFloor = atriumRunAt(p.dimension.id, { x: Math.floor(loc.x), y: ARR_Y, z: Math.floor(loc.z) }) === runHere && loc.y >= ARR_Y + 0.9 && loc.y <= ARR_Y + 1.7;
            if (!onFloor) { armedReturn.add(p.id + "|" + runHere.key); standTrack.delete(p.id); continue; }
            if (!armedReturn.has(p.id + "|" + runHere.key)) { standTrack.delete(p.id); continue; }
            if (returnVotes.has(runHere.key)) continue;
            if ((returnCooldown.get(runHere.key) || 0) > now) continue;
            const trk = standTrack.get(p.id);
            if (!trk || trk.runKey !== runHere.key) { standTrack.set(p.id, { runKey: runHere.key, since: now }); continue; }
            if (now - trk.since >= 20) { standTrack.delete(p.id); if (DUNGEON_GATE_OPEN) startReturnVote(runHere, p); } // 閉鎖中は投票を始めない
        }
    } catch (e) { console.warn("[BMH] return vote: " + e); }
}), 10);

// 視線プロンプト
server.system.runInterval(perfWrap("mine.hint", () => {
    try {
        for (const player of server.world.getAllPlayers()) {
            if (!prefOn(player, "hint")) continue; // 表示を切っている人には、視線の先を調べない(結果を使わないため)
            let hit;
            try { hit = player.getBlockFromViewDirection({ maxDistance: 6 }); } catch (e) { noteError("estates/mine:(コールバック: runInterval):L290", e); }
            const b = hit?.block;
            if (!b) continue;
            let text;
            if (b.typeId === "minecraft:bone_block") text = tr(player, "原点マーカー: 紙を持ってタップすると建築メニューが開きます", "Origin marker: tap with paper to open the build menu");
            else if (b.typeId === "minecraft:black_concrete" && minePatchAt(b.location, player.dimension?.id)) text = DUNGEON_GATE_OPEN ? tr(player, "ツルハシを持ってタップすると洞窟へ降りられます", "Tap while holding a pickaxe to go down the cave") : tr(player, "地下ダンジョンは準備中です (入る時は /scriptevent bmh:cave)", "The underground dungeon is being prepared (to enter, use /scriptevent bmh:cave)");
            else if (b.typeId === "minecraft:iron_block" && player.dimension && isUGDim(player.dimension.id) && atriumRunAt(player.dimension.id, b.location)) text = DUNGEON_GATE_OPEN ? tr(player, "到着広間に全員で立つと地上へ戻ります", "Everyone standing in the arrival hall returns to the surface") : tr(player, "帰る時は /scriptevent bmh:cave up を使ってください", "To go back, use /scriptevent bmh:cave up");
            else if (b.typeId === "minecraft:iron_block" && portTapAt(b.location, player.dimension?.id)) text = tr(player, "港のコンテナ: タップで行き先の一覧が開きます", "Port container: tap to open the list of destinations");
            if (text && prefOn(player, "hint")) { try { player.onScreenDisplay.setActionBar("§b" + text); } catch (e) { noteError("estates/mine:(コールバック: runInterval):L298", e); } }
        }
    } catch (e) { noteError("estates/mine:(コールバック: runInterval):L300", e); }
}), 5);
}
