// villages/farm.js — 村の畑の世話と、植物の判定(旧 villages/villages.js)
import * as server from "@minecraft/server";
import { getBlockSafe } from "../common/util.js";
import { whGive } from "./engine.js";
import { whSave } from "./store.js";
import { noteError } from "../diag/errors.js";

const CROP_BLOCKS = { "minecraft:wheat": "minecraft:wheat", "minecraft:carrots": "minecraft:carrot", "minecraft:potatoes": "minecraft:potato", "minecraft:beetroot": "minecraft:beetroot" };

const CROP_FOR_ITEM = { "minecraft:wheat": "minecraft:wheat", "minecraft:potato": "minecraft:potatoes", "minecraft:carrot": "minecraft:carrots", "minecraft:beetroot": "minecraft:beetroot" };

function setCrop(dim, x, y, z, type, growth) {
    const b = getBlockSafe(dim, { x, y, z });
    if (!b) return;
    try { b.setPermutation(server.BlockPermutation.resolve(type, { growth })); } catch (e) { noteError("villages/farm:setCrop:L83", e); }
}

export function fieldCycle(dim, rec, site, v, ds) {
    if (!site.field.length) return;
    const vl = v.location;
    const pts = site.field
        .map((f) => ({ x: f[0], y: f[1], z: f[2], d: Math.hypot(f[0] - vl.x, f[1] - vl.y, f[2] - vl.z) }))
        .filter((f) => f.d <= 24).sort((a, b) => a.d - b.d).slice(0, 16);
    if (!pts.length) return;
    const planted = [], empties = [];
    for (const f of pts) {
        const b = getBlockSafe(dim, { x: f.x, y: f.y + 1, z: f.z });
        if (!b) continue;
        const t = b.typeId;
        if (CROP_BLOCKS[t]) {
            let g = 0;
            try { g = b.permutation.getState("growth") ?? 0; } catch (e) { noteError("villages/farm:fieldCycle:L100", e); }
            planted.push({ ...f, type: t, g });
        } else if (t === "minecraft:air") empties.push(f);
    }
    // 成長を1段上げる
    let bumped = null;
    for (const c of planted) {
        if (c.g < 7) { setCrop(dim, c.x, c.y + 1, c.z, c.type, c.g + 1); c.g += 1; if (!bumped) bumped = c; }
    }
    if (bumped) { try { dim.spawnParticle("minecraft:villager_happy", { x: bumped.x + 0.5, y: bumped.y + 1.6, z: bumped.z + 0.5 }); } catch (e) { noteError("villages/farm:fieldCycle:L109", e); } }
    const chains = ds.farmChains[v.id] ?? 0;
    const mature = planted.filter((c) => c.g >= 7);
    if (mature.length && chains < 3) {
        // 連鎖: 最大の作物を全部刈って倉庫へ、同じ作物を成長0で植え直す
        for (const c of mature) {
            whGive(dim, rec, CROP_BLOCKS[c.type], 2);
            setCrop(dim, c.x, c.y + 1, c.z, c.type, 0);
        }
        try { dim.spawnParticle("minecraft:villager_happy", { x: mature[0].x + 0.5, y: mature[0].y + 1.6, z: mature[0].z + 0.5 }); } catch (e) { noteError("villages/farm:fieldCycle:L118", e); }
        // 空いてる耕地には今日の作物を植える
        for (const f of empties.slice(0, 8)) setCrop(dim, f.x, f.y + 1, f.z, CROP_FOR_ITEM[ds.crops[Math.floor(Math.random() * 2)]], 0);
        ds.farmChains[v.id] = chains + 1;
        whSave(rec);
    } else if (!planted.length && empties.length) {
        // 畑が空からの始まり: 今日の作物を少し植える
        for (const f of empties.slice(0, 4)) setCrop(dim, f.x, f.y + 1, f.z, CROP_FOR_ITEM[ds.crops[Math.floor(Math.random() * 2)]], 0);
    }
}

const PLANT_IDS = new Set(["minecraft:short_grass", "minecraft:tall_grass", "minecraft:tallgrass", "minecraft:fern", "minecraft:large_fern", "minecraft:double_plant", "minecraft:doubleplant", "minecraft:sunflower", "minecraft:lilac", "minecraft:rose_bush", "minecraft:peony", "minecraft:pitcher_plant", "minecraft:torchflower", "minecraft:pink_petals", "minecraft:wildflowers", "minecraft:dead_bush", "minecraft:dandelion", "minecraft:poppy", "minecraft:allium", "minecraft:azure_bluet", "minecraft:oxeye_daisy", "minecraft:cornflower", "minecraft:lily_of_the_valley", "minecraft:wither_rose", "minecraft:open_eyeblossom", "minecraft:closed_eyeblossom", "minecraft:leaf_litter", "minecraft:firefly_bush", "minecraft:bush", "minecraft:short_dry_grass", "minecraft:tall_dry_grass", "minecraft:cactus_flower"]);

export function isPlant(typeId) {
    return PLANT_IDS.has(typeId) || typeId.endsWith("_flower") || typeId.endsWith("_tulip") || typeId.endsWith("_orchid");
}
