// 倉庫の建物の設計図 — 作者がフラットワールドに建てた実物から抽出
// (2026-11-10, .mcworld の leveldb を解析して全74ブロックの種類と state を記録)。
// 原点は建物の最小隅。+z が正面(開口側)、看板は +x の壁。g = 建築段階(1..5)。
// state の minecraft:corner はエンジンが自動計算するので落としてある。
export const HOUSE_W = 5; // x: 本体4 + 看板列1
export const HOUSE_D = 4; // z
export const HOUSE_H = 6; // y
export const HOUSE_STAGES = 5;
export const HOUSE_BLOCKS = [
    { p: [0, 0, 0], t: "minecraft:stripped_birch_log", s: {"pillar_axis":"y"}, g: 1 },
    { p: [1, 0, 0], t: "minecraft:cobblestone", s: {}, g: 1 },
    { p: [2, 0, 0], t: "minecraft:mossy_cobblestone", s: {}, g: 1 },
    { p: [3, 0, 0], t: "minecraft:stripped_birch_log", s: {"pillar_axis":"y"}, g: 1 },
    { p: [0, 0, 1], t: "minecraft:cobblestone", s: {}, g: 1 },
    { p: [1, 0, 1], t: "minecraft:chest", s: {"minecraft:cardinal_direction":"west"}, g: 1 },
    { p: [2, 0, 1], t: "minecraft:chest", s: {"minecraft:cardinal_direction":"east"}, g: 1 },
    { p: [3, 0, 1], t: "minecraft:cobblestone", s: {}, g: 1 },
    { p: [0, 0, 2], t: "minecraft:cobblestone", s: {}, g: 1 },
    { p: [1, 0, 2], t: "minecraft:chest", s: {"minecraft:cardinal_direction":"west"}, g: 1 },
    { p: [2, 0, 2], t: "minecraft:chest", s: {"minecraft:cardinal_direction":"east"}, g: 1 },
    { p: [3, 0, 2], t: "minecraft:cobblestone", s: {}, g: 1 },
    { p: [0, 0, 3], t: "minecraft:stripped_birch_log", s: {"pillar_axis":"y"}, g: 1 },
    { p: [3, 0, 3], t: "minecraft:stripped_birch_log", s: {"pillar_axis":"y"}, g: 1 },
    { p: [0, 1, 0], t: "minecraft:stripped_birch_log", s: {"pillar_axis":"y"}, g: 2 },
    { p: [1, 1, 0], t: "minecraft:cobblestone", s: {}, g: 2 },
    { p: [2, 1, 0], t: "minecraft:cobblestone", s: {}, g: 2 },
    { p: [3, 1, 0], t: "minecraft:stripped_birch_log", s: {"pillar_axis":"y"}, g: 2 },
    { p: [0, 1, 1], t: "minecraft:mossy_cobblestone", s: {}, g: 2 },
    { p: [1, 1, 1], t: "minecraft:chest", s: {"minecraft:cardinal_direction":"west"}, g: 2 },
    { p: [2, 1, 1], t: "minecraft:chest", s: {"minecraft:cardinal_direction":"east"}, g: 2 },
    { p: [3, 1, 1], t: "minecraft:cobblestone", s: {}, g: 2 },
    { p: [0, 1, 2], t: "minecraft:cobblestone", s: {}, g: 2 },
    { p: [1, 1, 2], t: "minecraft:chest", s: {"minecraft:cardinal_direction":"west"}, g: 2 },
    { p: [2, 1, 2], t: "minecraft:chest", s: {"minecraft:cardinal_direction":"east"}, g: 2 },
    { p: [3, 1, 2], t: "minecraft:mossy_cobblestone", s: {}, g: 2 },
    { p: [0, 1, 3], t: "minecraft:stripped_birch_log", s: {"pillar_axis":"y"}, g: 2 },
    { p: [3, 1, 3], t: "minecraft:stripped_birch_log", s: {"pillar_axis":"y"}, g: 2 },
    { p: [0, 2, 0], t: "minecraft:stripped_birch_log", s: {"pillar_axis":"y"}, g: 3 },
    { p: [2, 2, 0], t: "minecraft:cobblestone", s: {}, g: 3 },
    { p: [3, 2, 0], t: "minecraft:stripped_birch_log", s: {"pillar_axis":"y"}, g: 3 },
    { p: [0, 2, 1], t: "minecraft:cobblestone", s: {}, g: 3 },
    { p: [1, 2, 1], t: "minecraft:chest", s: {"minecraft:cardinal_direction":"west"}, g: 3 },
    { p: [2, 2, 1], t: "minecraft:chest", s: {"minecraft:cardinal_direction":"east"}, g: 3 },
    { p: [3, 2, 1], t: "minecraft:cobblestone", s: {}, g: 3 },
    { p: [0, 2, 2], t: "minecraft:cobblestone", s: {}, g: 3 },
    { p: [1, 2, 2], t: "minecraft:chest", s: {"minecraft:cardinal_direction":"west"}, g: 3 },
    { p: [2, 2, 2], t: "minecraft:chest", s: {"minecraft:cardinal_direction":"east"}, g: 3 },
    { p: [3, 2, 2], t: "minecraft:cobblestone", s: {}, g: 3 },
    { p: [0, 2, 3], t: "minecraft:stripped_birch_log", s: {"pillar_axis":"y"}, g: 3 },
    { p: [3, 2, 3], t: "minecraft:stripped_birch_log", s: {"pillar_axis":"y"}, g: 3 },
    { p: [2, 3, 0], t: "minecraft:stripped_birch_log", s: {"pillar_axis":"x"}, g: 3 },
    { p: [3, 3, 0], t: "minecraft:stripped_birch_log", s: {"pillar_axis":"y"}, g: 3 },
    { p: [2, 3, 3], t: "minecraft:birch_stairs", s: {"upside_down_bit":1,"weirdo_direction":3}, g: 3 },
    { p: [3, 3, 3], t: "minecraft:stripped_birch_log", s: {"pillar_axis":"y"}, g: 3 },
    { p: [1, 2, 0], t: "minecraft:mossy_cobblestone", s: {}, g: 4 },
    { p: [0, 3, 0], t: "minecraft:stripped_birch_log", s: {"pillar_axis":"y"}, g: 4 },
    { p: [1, 3, 0], t: "minecraft:stripped_birch_log", s: {"pillar_axis":"x"}, g: 4 },
    { p: [0, 3, 3], t: "minecraft:stripped_birch_log", s: {"pillar_axis":"y"}, g: 4 },
    { p: [1, 3, 3], t: "minecraft:birch_stairs", s: {"upside_down_bit":1,"weirdo_direction":3}, g: 4 },
    { p: [0, 4, 0], t: "minecraft:birch_stairs", s: {"upside_down_bit":0,"weirdo_direction":0}, g: 4 },
    { p: [1, 4, 0], t: "minecraft:birch_stairs", s: {"upside_down_bit":0,"weirdo_direction":2}, g: 4 },
    { p: [2, 4, 0], t: "minecraft:birch_stairs", s: {"upside_down_bit":0,"weirdo_direction":2}, g: 4 },
    { p: [0, 4, 3], t: "minecraft:birch_stairs", s: {"upside_down_bit":0,"weirdo_direction":0}, g: 4 },
    { p: [1, 4, 3], t: "minecraft:birch_stairs", s: {"upside_down_bit":0,"weirdo_direction":3}, g: 4 },
    { p: [2, 4, 3], t: "minecraft:birch_stairs", s: {"upside_down_bit":0,"weirdo_direction":3}, g: 4 },
    { p: [4, 1, 1], t: "minecraft:birch_wall_sign", s: {"facing_direction":5}, g: 5 },
    { p: [4, 1, 2], t: "minecraft:birch_wall_sign", s: {"facing_direction":5}, g: 5 },
    { p: [4, 2, 1], t: "minecraft:birch_wall_sign", s: {"facing_direction":5}, g: 5 },
    { p: [4, 2, 2], t: "minecraft:birch_wall_sign", s: {"facing_direction":5}, g: 5 },
    { p: [0, 3, 1], t: "minecraft:stripped_birch_log", s: {"pillar_axis":"z"}, g: 5 },
    { p: [3, 3, 1], t: "minecraft:stripped_birch_log", s: {"pillar_axis":"z"}, g: 5 },
    { p: [0, 3, 2], t: "minecraft:stripped_birch_log", s: {"pillar_axis":"z"}, g: 5 },
    { p: [3, 3, 2], t: "minecraft:stripped_birch_log", s: {"pillar_axis":"z"}, g: 5 },
    { p: [3, 4, 0], t: "minecraft:birch_stairs", s: {"upside_down_bit":0,"weirdo_direction":1}, g: 5 },
    { p: [0, 4, 1], t: "minecraft:birch_stairs", s: {"upside_down_bit":0,"weirdo_direction":0}, g: 5 },
    { p: [3, 4, 1], t: "minecraft:birch_stairs", s: {"upside_down_bit":0,"weirdo_direction":1}, g: 5 },
    { p: [0, 4, 2], t: "minecraft:birch_stairs", s: {"upside_down_bit":0,"weirdo_direction":0}, g: 5 },
    { p: [3, 4, 2], t: "minecraft:birch_stairs", s: {"upside_down_bit":0,"weirdo_direction":1}, g: 5 },
    { p: [3, 4, 3], t: "minecraft:birch_stairs", s: {"upside_down_bit":0,"weirdo_direction":1}, g: 5 },
    { p: [1, 5, 1], t: "minecraft:birch_slab", s: {"minecraft:vertical_half":"bottom"}, g: 5 },
    { p: [2, 5, 1], t: "minecraft:birch_slab", s: {"minecraft:vertical_half":"bottom"}, g: 5 },
    { p: [1, 5, 2], t: "minecraft:birch_slab", s: {"minecraft:vertical_half":"bottom"}, g: 5 },
    { p: [2, 5, 2], t: "minecraft:birch_slab", s: {"minecraft:vertical_half":"bottom"}, g: 5 },
];
export const HOUSE_SIGNS = [[4, 2, 2], [4, 2, 1], [4, 1, 2], [4, 1, 1]]; // 掲示板の読む順: 上左, 上右, 下左, 下右

/** 設計図のローカル座標と state を r 段階(90度ずつ)回す純関数。main からも検証からも使う。 */
export function rotPos(p, r) {
    let [x, y, z] = p;
    let w = HOUSE_W, d = HOUSE_D;
    for (let i = 0; i < (r & 3); i++) {
        const nx = d - 1 - z, nz = x;
        x = nx; z = nz;
        const t = w; w = d; d = t;
    }
    return [x, y, z];
}
const CARD_STEP = { north: "east", east: "south", south: "west", west: "north" };
const FACE_STEP = { 2: 5, 5: 3, 3: 4, 4: 2 };
const WEIRDO_STEP = { 0: 2, 2: 1, 1: 3, 3: 0 };
export function rotStates(s, r) {
    const out = { ...s };
    for (let i = 0; i < (r & 3); i++) {
        if (out["minecraft:cardinal_direction"]) out["minecraft:cardinal_direction"] = CARD_STEP[out["minecraft:cardinal_direction"]];
        if (out.facing_direction !== undefined) out.facing_direction = FACE_STEP[out.facing_direction];
        if (out.weirdo_direction !== undefined) out.weirdo_direction = WEIRDO_STEP[out.weirdo_direction];
        if (out.pillar_axis === "x") out.pillar_axis = "z";
        else if (out.pillar_axis === "z") out.pillar_axis = "x";
    }
    return out;
}
/** 回転後の建物の footprint 寸法 [w, d]。 */
export function houseDims(r) {
    return (r & 1) ? [HOUSE_D, HOUSE_W] : [HOUSE_W, HOUSE_D];
}

// ---- バイオーム別 素材すげ替え ----
// 原型はシラカバ。村のタイプごとにバニラ村の置換規則で素材だけ差し替える。
// 作者の決定: 原木は全型とも剥皮で通す(サバンナの丸石枠も剥皮アカシア)、
// 苔丸石は丸石に連動(砂漠/サバンナでは消える)、砂漠の看板はオーク(Wiki照合)。
// 平原=シラカバ(原型のまま)、海バイオーム=トウヒ(作者の追加指定)。
export const WAREHOUSE_MATS = {
    birch:     { log: "minecraft:stripped_birch_log",  cobble: "minecraft:cobblestone",        mossy: "minecraft:mossy_cobblestone", stairs: "minecraft:birch_stairs",           slab: "minecraft:birch_slab",           sign: "minecraft:birch_wall_sign" },
    spruce:    { log: "minecraft:stripped_spruce_log", cobble: "minecraft:cobblestone",        mossy: "minecraft:mossy_cobblestone", stairs: "minecraft:spruce_stairs",          slab: "minecraft:spruce_slab",          sign: "minecraft:spruce_wall_sign" },
    acacia:    { log: "minecraft:stripped_acacia_log", cobble: "minecraft:stripped_acacia_log", mossy: "minecraft:stripped_acacia_log", stairs: "minecraft:acacia_stairs",        slab: "minecraft:acacia_slab",          sign: "minecraft:acacia_wall_sign" },
    sandstone: { log: "minecraft:sandstone",           cobble: "minecraft:sandstone",           mossy: "minecraft:sandstone",           stairs: "minecraft:smooth_sandstone_stairs", slab: "minecraft:smooth_sandstone_slab", sign: "minecraft:oak_wall_sign" },
};
export const MAT_NAMES = { birch: "シラカバ", spruce: "トウヒ", acacia: "アカシア", sandstone: "砂岩" };

/** 原型ブロック表を指定素材で解決した表を返す(位置・段階はそのまま)。 */
export function resolveHouseBlocks(matKey) {
    const m = WAREHOUSE_MATS[matKey] ?? WAREHOUSE_MATS.birch;
    return HOUSE_BLOCKS.map((b) => {
        switch (b.t) {
            case "minecraft:stripped_birch_log": {
                // 砂岩には pillar_axis が無いので落とす
                const s = m.log.includes("_log") ? b.s : Object.fromEntries(Object.entries(b.s ?? {}).filter(([k]) => k !== "pillar_axis"));
                return { ...b, t: m.log, s };
            }
            case "minecraft:cobblestone": return { ...b, t: m.cobble };
            case "minecraft:mossy_cobblestone": return { ...b, t: m.mossy };
            case "minecraft:birch_stairs": return { ...b, t: m.stairs };
            case "minecraft:birch_slab": return { ...b, t: m.slab };
            case "minecraft:birch_wall_sign": return { ...b, t: m.sign };
            default: return b; // チェストは不変
        }
    });
}

