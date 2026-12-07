// estates/boot.js — 不動産・村まわりの起動(旧 common/tools.js の init_tools)。common/start.js が決まった順に呼ぶ。
import * as server from "@minecraft/server";
import { setSweepNotify, startDungeonDriver, startCleanupSweep } from "./dungeon.js";
import { mineEstates } from "./mine.js";
import { syncLandFromTowns } from "./plots.js";
import { reportError } from "../diag/report.js";
import { noteError } from "../diag/errors.js";
import { tr } from "../common/bi.js";
import { onWorldReady } from "../common/ready.js";
import { prefOn } from "../common/prefs.js";


// ---------- 起動の見える化とエラーの表面化 ----------
// でダンジョンのドライバ起動を 公開用の関数の中に入れてしまう配線ミスがあった
// (hello を叩くまでドライバが動かなかった)。起動はモジュール読み込み時にここで行う。
let _driverStarted = false;

function startRvbRuntime() {
    if (_driverStarted) return;
    _driverStarted = true;
    setSweepNotify((n) => { if (n > 0) for (const p of server.world.getAllPlayers()) { try { p.sendMessage(tr(p, `§e[BMH 鉱山]§r 地下の残骸を ${n} 件片付けました`, `§e[BMH Mine]§r Cleared ${n} leftovers underground`)); } catch (e) { noteError("estates/boot:(コールバック: setSweepNotify):L28", e); } } });
    // 動的プロパティを読み書きするもの(地下のラン台帳・掃除)は、ワールドの読み込み後に始める
    onWorldReady(() => {
        try { server.world.setDynamicProperty("rvb:undo", undefined); } catch (e) { noteError("estates/boot:startRvbRuntime:L27", e); } // 旧アンドゥ保存の掃除
        startDungeonDriver(() => mineEstates());
        startCleanupSweep();
    });
}

// このファイルの起動時の処理(購読・定期処理)。main.js が決まった順に呼ぶ。
export function init_estate_boot() {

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
            } catch (e) { noteError("estates/boot:(コールバック: run):L413", e); }
        });
    });
} catch (e) { noteError("estates/boot:init_tools:L416", e); }

// 既存の街の区画を、土地の台帳(land.js)に一度だけ登録する(動的プロパティを読むので、ワールドが読み込まれてから)
onWorldReady(() => { try { syncLandFromTowns(); } catch (e) { noteError("estates/boot:syncLandFromTowns", e); } });

try {
    startRvbRuntime();
    console.log("[BMH] 不動産と村を読み込みました");
} catch (e) { reportError("起動", e); }

try {
    server.world.afterEvents.playerSpawn.subscribe((ev) => {
        if (!ev.initialSpawn) return;
        try { if (prefOn(ev.player, "guide")) ev.player.sendMessage(tr(ev.player, "§e[BMH]§r 不動産と村: 紙を持って骨ブロックをタップで建築 / /scriptevent bmh:help でコマンド一覧", "§e[BMH]§r Real estate and villages: tap a bone block with paper to build / /scriptevent bmh:help lists commands")); } catch (e) { noteError("estates/boot:(コールバック: subscribe):L426", e); }
    });
} catch (e) { reportError("参加時の挨拶", e); }
}
