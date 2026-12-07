// estates/origin.js — 骨ブロック(原点マーカー)を探す(旧 common/base.js の findOriginBone)
import { getBlockSafe } from "../common/util.js";

export function findOriginBone(dim, loc) {
    let best = null;
    const cx = Math.floor(loc.x), cy = Math.floor(loc.y), cz = Math.floor(loc.z);
    for (let x = cx - 16; x <= cx + 16; x++) {
        for (let z = cz - 16; z <= cz + 16; z++) {
            for (let y = cy + 8; y >= cy - 8; y--) {
                const b = getBlockSafe(dim, { x, y, z });
                if (!b) break;
                if (b.typeId !== "minecraft:bone_block") continue;
                const d = Math.hypot(x + 0.5 - loc.x, y - loc.y, z + 0.5 - loc.z);
                if (!best || d < best.d) best = { x, y, z, d };
            }
        }
    }
    return best;
}
