// commands/dev-commands.js — /scriptevent bmh:xxx の開発・管理コマンド(旧 common/base.js の init_dev_commands)
import * as server from "@minecraft/server";
import { getBlockSafe } from "../common/util.js";
import { CUSTOMS } from "../estates/customs.js";
import { BIOMES, BUILDINGS } from "../villages/village-data.js";
import { startCleanupSweep } from "../estates/dungeon.js";
import { caveCommand } from "../estates/mine.js";
import { gradeRequest } from "../estates/grade.js";
import { placeCustomCommand, supplyCommand } from "../estates/estates.js";
import { findOriginBone } from "../estates/origin.js";
import { isBabyV } from "../villages/stock.js";
import { restoreVanillaSchedule } from "../villages/villager.js";
import { reportVillage, sortWarehouse, whAdd, whClear, whDebugRec, whList, whTakeCmd } from "../villages/warehouse.js";
import { reportError } from "../diag/report.js";
import { noteError } from "../diag/errors.js";
import { perfReport, perfClear } from "../diag/perf.js";
import { plotAt, landCount, landBottom, landTop, LAND_W } from "../estates/land.js";
import { tr, isJa, customName, bldName } from "../common/bi.js";

// 村の倉庫まわりの仕様(現行のまとめ)
// - 検知は鐘が錨。倉庫(6x6・5段階)は、鐘にインクを使って契約した時だけ建つ(鐘の周りに村人が2人以上、建て場所が必要)。
//   建て場所は、鐘から村の道を辿って探す。骨ブロックの 6x6 パッドがあればそこを優先する。
//   骨ブロックから建てることもできる(villages/villages.js の buildWarehouseFromBone)。
//   敷地には道セルを含めず、鐘との間に最低3マスの空きを空ける。整地した基礎と建物は保護対象。壁の看板4枚が掲示板になる。
// - 建物の素材は村のバイオームで差し替える(平原=シラカバ、タイガ/雪/海=トウヒ、サバンナ=アカシア、砂漠=砂岩)。
// - 村人が0人になってもレコードは消さず休止にする(消すと残ったチェストの上に積み増す事故になる)。
//   村人が戻れば自動で再開する。休止が7日続いたら廃村にして、レコードを消し保護を解除する。
// - 村人への干渉(戦闘・日課の付け替え・演出)はしない。村人は完全にバニラのまま。

const HELP = [
    "§e[BMH]§r 不動産・村のコマンド(チャットで /scriptevent を使う)",
    "  /scriptevent bmh:help            このヘルプ",
    "  /scriptevent bmh:village         近くの村の状態(人数・倉庫・生産)を表示",
    "  /scriptevent bmh:build          [テスト] 近くの骨ブロックを原点に .mcstructure の家をロード",
    "  /scriptevent bmh:place <id>     制作物を建てる (lodge/bell/mine/port/warehouse/greenhouse/woodshop、骨ブロックが原点、素材が必要)",
    "  /scriptevent bmh:supply <id>    テスト用: その建物の必要素材を近くのチェストへ入れる (id は制作物か村の建物の構造物 id)",
    "  /scriptevent bmh:ids            建物の id 一覧 (supply / place で使う id)",
    "  道具: 紙を持って骨ブロックをタップ = 建築メニュー / メイスで建物をタップ = 更地に戻す",
    "  /scriptevent bmh:grade          整地 40x40 (骨ブロックが原点、鉱石と原木は近くのチェストへ回収)",
    "  /scriptevent bmh:cave <種類>    近くの鉱山からダンジョンへ (normal/horde/flooded/coal/crystal/quartz/raw/ore/debris) / bmh:cave up で地上へ帰還",
    "  /scriptevent bmh:cleanup        地下の残骸プロットを掃除する",
    "  /scriptevent bmh:wh_list         倉庫の中身の内訳を表示",
    "  /scriptevent bmh:wh_add <ID> <個数>  倉庫に品を入れる(例: bmh:wh_add iron_ingot 64)",
    "  /scriptevent bmh:wh_take <ID> <個数> 倉庫から品を取り出す",
    "  /scriptevent bmh:wh_clear        倉庫を空にする(名前付きの品は残る)",
    "  /scriptevent bmh:wh_sort         倉庫を今すぐ整理する",
    "  /scriptevent bmh:land           今いる場所の区画(土地)を表示",
    "  /scriptevent bmh:perf           定期処理の重さを表示 (bmh:perf clear で数え直す)",
    "  /scriptevent bmh:land           今いる場所の区画(土地)を表示",
    "  /scriptevent bmh:perf           定期処理の重さを表示 (bmh:perf clear で数え直す)",
    "  /scriptevent bmh:fix             日課の修復: 周囲64mの大人に今の時刻のバニラ日課イベントを打ち直す(旧版で日課を失った個体の修復用)",
    "  骨ブロック(紙を持ってタップ): 建築メニュー。村の倉庫(第一段階)・会社の建物・鉱山・港もここから建てる",
    "  倉庫を建てる場所が無い村では、骨ブロック36個を渡します。鐘の近くに平らに6x6で敷くと、そこに倉庫を建てます",
    "  開発用: bmh:deposit <ID> <個数>(送信元の近くの村の倉庫へ格納)"
].join("\n");
const HELP_EN = [
    "§e[BMH]§r Real estate / village commands (use /scriptevent in chat)",
    "  /scriptevent bmh:help            this help",
    "  /scriptevent bmh:village         show the nearby village (people, warehouse, production)",
    "  /scriptevent bmh:build          [test] load a .mcstructure house with the nearest bone block as origin",
    "  /scriptevent bmh:place <id>     build a custom building (lodge/bell/mine/port/warehouse/greenhouse/woodshop; bone block is the origin, materials needed)",
    "  /scriptevent bmh:supply <id>    test: put the materials a building needs into a nearby chest (id of a custom building or a village building structure)",
    "  /scriptevent bmh:ids            list of building ids (used by supply / place)",
    "  Tools: tap a bone block with paper = build menu / tap a building with a mace = clear it to bare land",
    "  /scriptevent bmh:grade          level 40x40 (bone block is the origin; ores and logs go to a nearby chest)",
    "  /scriptevent bmh:cave <type>    go from a nearby mine into a dungeon (normal/horde/flooded/coal/crystal/quartz/raw/ore/debris) / bmh:cave up returns to the surface",
    "  /scriptevent bmh:cleanup        clean up leftover underground plots",
    "  /scriptevent bmh:wh_list         list the contents of the warehouse",
    "  /scriptevent bmh:wh_add <ID> <count>  put items into the warehouse (e.g. bmh:wh_add iron_ingot 64)",
    "  /scriptevent bmh:wh_take <ID> <count> take items out of the warehouse",
    "  /scriptevent bmh:wh_clear        empty the warehouse (named items stay)",
    "  /scriptevent bmh:wh_sort         sort the warehouse now",
    "  /scriptevent bmh:land           show the plot (land) you are standing in",
    "  /scriptevent bmh:perf           show how heavy the periodic work is (bmh:perf clear resets the counters)",
    "  /scriptevent bmh:land           show the plot (land) you are standing in",
    "  /scriptevent bmh:perf           show how heavy the periodic work is (bmh:perf clear resets the counters)",
    "  /scriptevent bmh:fix             repair daily routines: re-fire the vanilla routine event for adults within 64 blocks (for villagers that lost their routine in an old version)",
    "  Bone block (tap with paper): build menu. Village warehouse (stage 1), company buildings, mines and ports are also built from here",
    "  A village with no place for a warehouse is given 36 bone blocks. Lay them flat as 6x6 near the bell and the warehouse is built there",
    "  Dev: bmh:deposit <ID> <count> (store into the village warehouse near the sender)"
].join("\n");
const helpOf = (player) => (isJa(player) ? HELP : HELP_EN);



// 骨ブロックを原点に建物を建てる実験
// コマンド bmh:build。建てた物は不動産として登録され、保護される。
// プリント形式(setPermutation の書き写し)はベッド・ドア等の
// 2マスブロックと state 辞書の互換で欠けが出たため廃止し、パック同梱の
// .mcstructure を本体の structure load で置く方式に変更した。
function testBuild(player) {
    const msg = (m) => { try { player.sendMessage(m); } catch (e) { noteError("commands/dev-commands:msg:L116", e); } };
    const dim = player.dimension;
    const origin = findOriginBone(dim, player.location);
    if (!origin) { msg(tr(player, "§c[BMH 建物テスト]§r 近く(16m以内)に骨ブロックがありません。原点にしたい場所へ骨ブロックを置いてください", "§c[BMH Build test]§r No bone block within 16 blocks. Place one where you want the origin")); return; }
    server.system.run(() => {
        try {
            // @minecraft/server 2.9.0 に runCommandAsync は無い
            // (公式型定義で確認済み)。同期版 runCommand を使う。
            // 施工の順序(指定): ①骨ブロックの土台が footprint 大に
            // 広がる → ②土台の上にいる物(ドロップ品・モブ)を土台の外へ寄せる
            // → ③5秒カウントダウン → ④土台が消えて建物が一気に建つ。
            // layer_by_layer は 0128 実機でもドアがドロップしたため不採用
            // (通常ロードに戻す)。ベッドは 0125 の本体形式で構造物から出る。
            const sweep = () => {
                try {
                    const center = { x: origin.x + 3.5, y: origin.y + 1, z: origin.z + 3.5 };
                    for (const e of dim.getEntities({ location: center, maxDistance: 7 })) {
                        if (e.typeId === "minecraft:player" || e.typeId === "minecraft:item") continue;
                        const l = e.location;
                        const rx = l.x - origin.x, rz = l.z - origin.z;
                        if (rx < 0 || rx >= 7 || rz < 0 || rz >= 7 || l.y < origin.y || l.y > origin.y + 5) continue;
                        const penX = Math.min(rx, 7 - rx), penZ = Math.min(rz, 7 - rz);
                        const to = { x: l.x, y: origin.y + 1, z: l.z };
                        if (penX < penZ) to.x = origin.x + (rx < 3.5 ? -1.5 : 8.5);
                        else to.z = origin.z + (rz < 3.5 ? -1.5 : 8.5);
                        try { e.teleport(to); } catch (e) { noteError("commands/dev-commands:sweep:L141", e); }
                    }
                } catch (e) { noteError("commands/dev-commands:sweep:L143", e); }
            };
            for (let dx = 0; dx < 7; dx++) for (let dz = 0; dz < 7; dz++) {
                try { dim.runCommand(`setblock ${origin.x + dx} ${origin.y} ${origin.z + dz} minecraft:bone_block`); } catch (e) { noteError("commands/dev-commands:(コールバック: run):L146", e); }
            }
            sweep();
            msg(tr(player, "§e[BMH 建物テスト]§r 骨ブロックの土台を敷きました。5秒後に建てます", "§e[BMH Build test]§r Laid the bone block base. Building in 5 seconds"));
            for (let i = 5; i >= 1; i--) {
                server.system.runTimeout(() => msg(tr(player, `§e[BMH 建物テスト]§r あと ${i} 秒`, `§e[BMH Build test]§r ${i} s left`)), (5 - i) * 20);
            }
          server.system.runTimeout(() => { try {
            sweep();
            // 土台の撤去: まだ骨ブロックのままのセルだけ消してから一気に建てる
            for (let dx = 0; dx < 7; dx++) for (let dz = 0; dz < 7; dz++) {
                const fb = getBlockSafe(dim, { x: origin.x + dx, y: origin.y, z: origin.z + dz });
                if (fb && fb.typeId === "minecraft:bone_block") { try { fb.setType("minecraft:air"); } catch (e) { noteError("commands/dev-commands:(コールバック: runTimeout):L158", e); } }
            }
            dim.runCommand(`structure load house1 ${origin.x} ${origin.y} ${origin.z}`);
          } catch (e) { noteError("commands/dev-commands:(コールバック: runTimeout):L162", e); msg(tr(player, "§c[BMH 建物テスト]§r structure load に失敗しました: ", "§c[BMH Build test]§r structure load failed: ") + e); } }, 100);
          server.system.runTimeout(() => { try {
            // house1 のベッドを本体の書き出し形式(minecraft:bed +
            // direction + 色エンティティ)に直して構造物に戻した(Jerry's Colonies
            // の同梱構造物がこの形式で、実機でもドア・ベッドが取れている)。
            // まず構造物のまま出たか読み戻し、出ていない分だけ setblock で補う。
            // テンプレート内の位置: ドア (1,1,3) 南向き / ベッド足 (3,1,2) 頭 (4,1,2) 東向き。
            const px = (dx, dy, dz) => ({ x: origin.x + dx, y: origin.y + dy, z: origin.z + dz });
            const tid = (p) => { const b = getBlockSafe(dim, p); return b ? b.typeId : ""; };
            const bedAt = (p) => { const t = tid(p); return t === "minecraft:bed" || t === "minecraft:yellow_bed"; };
            const doorNative = tid(px(1, 1, 3)) === "minecraft:wooden_door" && tid(px(1, 2, 3)) === "minecraft:wooden_door";
            const bedNative = bedAt(px(3, 1, 2)) && bedAt(px(4, 1, 2));
            if (!doorNative) { try { dim.runCommand(`setblock ${origin.x + 1} ${origin.y + 1} ${origin.z + 3} minecraft:wooden_door ["minecraft:cardinal_direction"="south"]`); } catch (e) { noteError("commands/dev-commands:(コールバック: runTimeout):L173", e); } }
            if (!bedNative) {
                // setblock のベッドは指定セルが「頭」になり足が逆側に伸びる(0123 実測)
                const bedPos = { x: origin.x + 4, y: origin.y + 1, z: origin.z + 2 };
                try { dim.runCommand(`setblock ${bedPos.x} ${bedPos.y} ${bedPos.z} minecraft:bed ["direction"=3]`); } catch (e) { noteError("commands/dev-commands:(コールバック: runTimeout):L177", e); }
                const bedNow = getBlockSafe(dim, bedPos);
                if (!bedNow || bedNow.typeId !== "minecraft:bed") { try { dim.runCommand(`setblock ${bedPos.x} ${bedPos.y} ${bedPos.z} minecraft:bed`); } catch (e) { noteError("commands/dev-commands:(コールバック: runTimeout):L179", e); } }
            }
            const doorOk = tid(px(1, 1, 3)) === "minecraft:wooden_door" && tid(px(1, 2, 3)) === "minecraft:wooden_door";
            const bedOk = bedAt(px(3, 1, 2)) && (bedAt(px(4, 1, 2)) || bedAt(px(2, 1, 2)) || bedAt(px(3, 1, 1)) || bedAt(px(3, 1, 3)));
            // 仕上げ: 建設地の周りのドロップ品を片付ける(指定)。
            // 構造物ロードでドアがアイテム化して落ちた分もここで消える。
            let cleaned = 0;
            try {
                const center = { x: origin.x + 3.5, y: origin.y + 1, z: origin.z + 3.5 };
                for (const e of dim.getEntities({ location: center, maxDistance: 9 })) {
                    if (e.typeId !== "minecraft:item") continue;
                    const l = e.location;
                    if (l.x < origin.x - 3 || l.x >= origin.x + 10 || l.z < origin.z - 3 || l.z >= origin.z + 10) continue;
                    if (l.y < origin.y - 1 || l.y > origin.y + 5) continue;
                    try { e.remove(); cleaned++; } catch (e) { noteError("commands/dev-commands:(コールバック: runTimeout):L193", e); }
                }
            } catch (e) { noteError("commands/dev-commands:(コールバック: runTimeout):L195", e); }
            msg(tr(player, "§e[BMH 建物テスト]§r 平原の小さな家をロードしました(.mcstructure)", "§e[BMH Build test]§r Loaded the small plains house (.mcstructure)"));
            if (cleaned > 0) msg(tr(player, `§7[BMH 建物テスト]§r 周りのドロップを ${cleaned} 個片付けました`, `§7[BMH Build test]§r Cleared ${cleaned} nearby drops`));
            if (doorOk && bedOk) {
                if (doorNative && bedNative) msg(tr(player, "§a[BMH 建物テスト]§r ドアとベッドも構造物のまま出ました", "§a[BMH Build test]§r The door and bed came out with the structure"));
                else {
                    const patched = [];
                    if (!doorNative) patched.push(tr(player, "ドア", "door"));
                    if (!bedNative) patched.push(tr(player, "ベッド", "bed"));
                    msg(tr(player, `§e[BMH 建物テスト]§r ドアとベッドも設置しました(${patched.join("と")}は後付け)`, `§e[BMH Build test]§r Placed the door and bed too (${patched.join(" and ")} added afterwards)`));
                }
            } else {
                if (!doorOk) msg(tr(player, "§c[BMH 建物テスト]§r ドアの設置に失敗しました", "§c[BMH Build test]§r Failed to place the door"));
                if (!bedOk) msg(tr(player, "§c[BMH 建物テスト]§r ベッドの設置に失敗しました", "§c[BMH Build test]§r Failed to place the bed"));
            }
          } catch (e) { noteError("commands/dev-commands:(コールバック: runTimeout):L211", e); msg(tr(player, "§c[BMH 建物テスト]§r 設置確認に失敗しました: ", "§c[BMH Build test]§r Placement check failed: ") + e); } }, 115);
        } catch (e) { noteError("commands/dev-commands:(コールバック: run):L212", e);
            msg(tr(player, "§c[BMH 建物テスト]§r structure load に失敗しました: ", "§c[BMH Build test]§r structure load failed: ") + e);
        }
    });
}

// このファイルの起動時の処理(購読・定期処理)。main.js が決まった順に呼ぶ。
const DEV_IDS = new Set(["bmh:help", "bmh:village", "bmh:build", "bmh:place", "bmh:supply", "bmh:ids", "bmh:grade", "bmh:cave", "bmh:cleanup", "bmh:wh_list", "bmh:wh_add", "bmh:wh_take", "bmh:wh_clear", "bmh:wh_sort", "bmh:fix", "bmh:perf", "bmh:land"]);

export function init_dev_commands() {

server.system.afterEvents.scriptEventReceive.subscribe((ev) => {
    if (!DEV_IDS.has(ev.id)) return; // 他の bmh: のコマンドは、それぞれの担当が受ける
    const player = ev.sourceEntity;
    if (!player || player.typeId !== "minecraft:player") {
        console.warn(`[BMH] ${ev.id} はプレイヤーから実行してください`);
        return;
    }
    try {
    switch (ev.id) {
        case "bmh:help":
            player.sendMessage(helpOf(player));
            break;
        case "bmh:build": {
            testBuild(player);
            break;
        }
        case "bmh:cleanup": {
            startCleanupSweep();
            try { player.sendMessage(tr(player, "§e[BMH 鉱山]§r 地下の掃除を始めました", "§e[BMH Mine]§r Started cleaning up underground")); } catch (e) { noteError("commands/dev-commands:(コールバック: subscribe):L238", e); }
            break;
        }
        case "bmh:cave": {
            caveCommand(player, ev.message.trim().split(/\s+/));
            break;
        }
        case "bmh:grade": {
            gradeRequest(player, ev.message);
            break;
        }
        case "bmh:ids": {
            try {
                player.sendMessage(tr(player, `§e[BMH id一覧] 制作物§r\n`, `§e[BMH id list] Custom buildings§r\n`) + CUSTOMS.map((c) => `${c.id.replace("custom:", "")} (${customName(player, c)})`).join("\n"));
                for (const [biome, label] of BIOMES) {
                    const lines = (BUILDINGS[biome] || []).map((it) => `${it[0]} ${bldName(player, it[2])}`);
                    player.sendMessage(`${tr(player, "§e[BMH id一覧] ", "§e[BMH id list] ")}${label}§r\n${lines.join("\n")}`);
                }
            } catch (e) { noteError("commands/dev-commands:(コールバック: subscribe):L260", e); }
            break;
        }
        case "bmh:supply": {
            supplyCommand(player, ev.message.trim().split(/\s+/));
            break;
        }
        case "bmh:place": {
            placeCustomCommand(player, ev.message.trim().split(/\s+/));
            break;
        }
        case "bmh:fix": {
            let n = 0;
            try {
                for (const v of player.dimension.getEntities({ type: "minecraft:villager_v2", location: player.location, maxDistance: 64 })) {
                    if (isBabyV(v)) continue;
                    try { v.triggerEvent("rvb:post_off"); } catch (e) { noteError("commands/dev-commands:(コールバック: subscribe):L276", e); }
                    restoreVanillaSchedule(v);
                    n++;
                }
            } catch (e) { noteError("commands/dev-commands:(コールバック: subscribe):L280", e); }
            try { player.sendMessage(tr(player, `§e[BMH 修復]§r ${n}人に今の時刻の日課イベントを打ち直しました`, `§e[BMH Repair]§r Re-fired the current routine event for ${n} villagers`)); } catch (e) { noteError("commands/dev-commands:(コールバック: subscribe):L281", e); }
            break;
        }
        case "bmh:land": {
            const loc = player.location;
            const p = plotAt(player.dimension.id, loc.x, loc.y, loc.z);
            player.sendMessage(p
                ? tr(player, `§e[BMH 土地]§r 区画 ${p.id} / 街 ${p.town ?? "なし"}${p.i === null ? "" : `(${p.i},${p.j})`} / 範囲 x ${p.x}〜${p.x + LAND_W - 1}, z ${p.z}〜${p.z + LAND_W - 1}, y ${landBottom(p)}〜${landTop(p)} / 持ち主 ${p.owner ?? "なし"}`,
                    `§e[BMH Land]§r Plot ${p.id} / town ${p.town ?? "none"}${p.i === null ? "" : ` (${p.i},${p.j})`} / x ${p.x}..${p.x + LAND_W - 1}, z ${p.z}..${p.z + LAND_W - 1}, y ${landBottom(p)}..${landTop(p)} / owner ${p.owner ?? "none"}`)
                : tr(player, "§e[BMH 土地]§r ここは登録された区画ではありません", "§e[BMH Land]§r This is not a registered plot"));
            break;
        }
        case "bmh:perf": {
            if (ev.message.trim() === "clear") { perfClear(); player.sendMessage(tr(player, "§e[BMH 負荷]§r 数え直します", "§e[BMH Perf]§r Counters cleared")); break; }
            const rows = perfReport(20);
            // 動的プロパティ(セーブデータ)の使用量。街(区画整備)のページ数も見る
            let dpLine = "";
            try {
                const ids = server.world.getDynamicPropertyIds();
                const towns = ids.filter((id) => id.startsWith("bmh:town:")).length;
                dpLine = "\n" + tr(player, `保存データ: 合計 ${server.world.getDynamicPropertyTotalByteCount()} バイト / キー ${ids.length} 個 / 街 ${towns} 件 / 区画 ${landCount()} 件`, `Saved data: ${server.world.getDynamicPropertyTotalByteCount()} bytes total / ${ids.length} keys / ${towns} towns / ${landCount()} plots`);
            } catch (e) { noteError("commands/dev-commands:perf:dp", e); }
            player.sendMessage(tr(player, "§e[BMH 負荷]§r 定期処理の重さ(合計の大きい順)", "§e[BMH Perf]§r Periodic work cost (largest total first)") + "\n" + (rows.length ? rows.map((r) => `${r.name}: ${r.calls}回 平均${r.avgMs.toFixed(2)}ms 最大${r.maxMs}ms 計${r.totalMs}ms`).join("\n") : tr(player, "(まだ記録がありません)", "(nothing recorded yet)")) + dpLine);
            break;
        }
        case "bmh:village":
            reportVillage(player);
            break;
        case "bmh:wh_list":
            whList(player);
            break;
        case "bmh:wh_add":
            whAdd(player, ev.message.trim().split(/\s+/));
            break;
        case "bmh:wh_take":
            whTakeCmd(player, ev.message.trim().split(/\s+/));
            break;
        case "bmh:wh_clear":
            whClear(player);
            break;
        case "bmh:wh_sort": {
            const rec = whDebugRec(player);
            if (rec) { sortWarehouse(player.dimension, rec); player.sendMessage(tr(player, "§e[BMH 倉庫]§r 整理しました", "§e[BMH Warehouse]§r Sorted")); }
            break;
        }
        default:
            player.sendMessage(tr(player, `§c[BMH]§r 不明なコマンド ${ev.id}`, `§c[BMH]§r Unknown command ${ev.id}`) + "\n" + helpOf(player));
    }
    } catch (e) { reportError(`コマンド ${ev.id}`, e, player); }

});
}
