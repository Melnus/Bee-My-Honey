import { noteError } from "../diag/errors.js";
/** 村・不動産共通の小物(倉庫まわりが使う分だけ)。 */

export function valid(entity) {
    if (!entity) return false;
    try {
        // バージョンにより isValid はメソッドだったりプロパティだったりする
        return typeof entity.isValid === "function" ? entity.isValid() : !!entity.isValid;
    } catch (e) { noteError("common/util:valid:L9", e);
        return false;
    }
}

export function getBlockSafe(dim, pos) {
    try {
        return dim.getBlock(pos);
    } catch (e) { noteError("common/util:getBlockSafe:L17", e);
        return undefined;
    }
}

export function isLiquidBlock(block) {
    try {
        if (block.isLiquid) return true;
    } catch (e) { noteError("common/util:isLiquidBlock:L24", e); }
    return /(^|:)(flowing_)?(water|lava)$/.test(block.typeId);
}

export const isSolidBlock = (block) => !!block && !block.isAir && !isLiquidBlock(block);

export const isPlant = (typeId) =>
    /(short_grass|tall_grass|tallgrass|fern|flower|tulip|dandelion|poppy|orchid|allium|azure_bluet|cornflower|lily|rose_bush|peony|sapling|mushroom|wildflowers|pink_petals|bush)/.test(typeId);

/** 足元の地面の高さ(立てるY)を ref の近くから探す。見つからなければ null。 */
export function groundY(dim, x, z, ref, up = 4, down = 6) {
    for (let y = ref + up; y >= ref - down; y--) {
        const here = getBlockSafe(dim, { x, y, z });
        const below = getBlockSafe(dim, { x, y: y - 1, z });
        if (!here || !below) continue;
        if (isSolidBlock(below) && (here.isAir || isPlant(here.typeId))) return y;
    }
    return null;
}

// BlockPermutation → [typeId, states] の保存形式(旧 common/tools.js)
export function permToData(perm) {
    let states = {};
    try { states = perm.getAllStates ? perm.getAllStates() : {}; } catch (e) { noteError("common/util:permToData:L38", e); }
    // BlockPermutation には typeId が無い(あるのは type.id)。typeId を読むと undefined が記録され、穴埋めが毎回失敗していた。
    return [perm.type?.id ?? perm.typeId, states];
}
