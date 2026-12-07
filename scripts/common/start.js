// common/start.js — 不動産(estates/)と村(villages/)の起動の入口。scripts/main.js から1行で読み込まれる。
// 元の main.js(4,200行)のときと同じ順序で、各ファイルの init_* を呼ぶ(購読の順序を変えない)。
import * as server from "@minecraft/server";
import { setRvbProvider } from "../economy/rvb-bridge.js";
import { getVillages, questSignAt, init_villages_index } from "../villages/index.js";
import { takeFromVillage } from "../villages/stock.js";
import { getEstates, getCatalog, companyBuildRequest } from "../estates/index.js";
import { init_dev_commands } from "../commands/dev-commands.js";
import { init_villages, requestWarehouse } from "../villages/villages.js";
import { init_warehouse } from "../villages/warehouse.js";
import { init_mine } from "../estates/mine.js";
import { init_port } from "../estates/port.js";
import { init_elevator } from "../estates/elevator.js";
import { init_estate_boot } from "../estates/boot.js";
import { init_build_menu } from "../estates/build-menu.js";
import { noteError } from "../diag/errors.js";
import { onWorldReady } from "./ready.js";

// BMH に口を渡す。BMH 全体はこの2組(villages / estates)を見に来る。無ければ「提供元なし」として何もしない(検算など)。
setRvbProvider({
    villages: { list: getVillages, take: takeFromVillage, questSignAt, requestWarehouse },
    estates: { list: getEstates, catalog: getCatalog, buildCompany: companyBuildRequest }
});

// 旧い版が動的プロパティに置いていた公開用の写しと依頼用の置き場を消す(ワールドの動的プロパティの容量を空ける)
onWorldReady(() => {
for (const k of ["rvb:villages", "rvb:estates", "rvb:catalog", "rvb:version", "rvb:take_result", "rvb:take_done", "rvb:buy_request", "rvb:buyseq", "rvb:last_build", "bmh:pools", "bmh:pool_result", "bmh:wh_queue"]) {
    try { if (server.world.getDynamicProperty(k) !== undefined) server.world.setDynamicProperty(k, undefined); } catch (e) { noteError("common/start:(トップレベル):L25", e); }
}
});

init_dev_commands();
init_villages_index();
init_villages();
init_warehouse();
init_mine();
init_port();
init_elevator();
init_estate_boot();
init_build_menu();
