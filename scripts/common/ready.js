// ready.js — ワールドの読み込みが終わってから動かす(早期実行の制限対策)
// 読み込み中(early execution)は、動的プロパティ(world.getDynamicProperty など)に触れない。
// 起動時に DP を読み書きする処理は、すべて onWorldReady に入れる。
import * as server from "@minecraft/server";
import { noteError } from "../diag/errors.js";

let loaded = false;
const waiting = [];

function flush() {
    loaded = true;
    for (const fn of waiting.splice(0)) { try { fn(); } catch (e) { noteError("common/ready:flush", e); } }
}

try {
    if (server.world.afterEvents?.worldLoad) server.world.afterEvents.worldLoad.subscribe(flush);
    else server.system.run(flush);
} catch (e) { noteError("common/ready:subscribe", e); server.system.run(flush); }

// ワールドが読み込み済みなら即座に、まだなら読み込み後に1度だけ実行する
export function onWorldReady(fn) {
    if (loaded) { try { fn(); } catch (e) { noteError("common/ready:run", e); } }
    else waiting.push(fn);
}
