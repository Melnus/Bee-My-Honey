// ==========================================
// 建材の取引リスト / Building Materials  (取引所: 一般資源 → 建材・建築ブロック)
// ------------------------------------------
// 制作物(建物)の素材と、村の倉庫に入る建材を、取引所に登録するための表。
//   BUILDING_ITEMS = [[ID(minecraft:を除く), 日本語名, レシピ], ...]
//   レシピ(価格の元): ["craft", [[材料ID, 個数], ...], 出来上がる個数] / ["gather"] / ["smelt", 炉, 材料ID] / null(すでに別の表に有る)
//   値は、本表の末尾で pricing-recipes-data.js が「まだ無いものだけ」足す(既存のレシピは上書きしない)。
//   木材は10種(オーク〜ポプラ)の同じ式、石材は「ブロック → ハーフ・階段・塀」の同じ式。暫定の式は価格表(dev/pricing-settings.md)で調整できる。
// ==========================================
const WOODS = [
  ["oak", "オーク"], ["spruce", "トウヒ"], ["birch", "シラカバ"], ["jungle", "ジャングル"], ["acacia", "アカシア"],
  ["dark_oak", "ダークオーク"], ["mangrove", "マングローブ"], ["cherry", "サクラ"], ["pale_oak", "ペールオーク"], ["poplar", "ポプラ"]
];

// 石材: [ID, 日本語名, ブロック自体のレシピ, 派生(s=ハーフ t=階段 w=塀), 派生の名前]
//   ハーフ: 3個 → 6個 / 階段: 6個 → 4個 / 塀: 6個 → 6個 (バニラのクラフト)
const STONES = [
  ["cobblestone", "丸石", null, "stw", "丸石"],
  ["mossy_cobblestone", "苔むした丸石", ["craft", [["minecraft:cobblestone", 1]], 1], "stw", "苔むした丸石"],
  ["stone", "石", null, "t", "石"],
  ["stone_bricks", "石レンガ", ["craft", [["minecraft:stone", 4]], 4], "stw", "石レンガ"],
  ["mossy_stone_bricks", "苔むした石レンガ", ["craft", [["minecraft:stone_bricks", 1]], 1], "stw", "苔むした石レンガ"],
  ["cracked_stone_bricks", "ひび割れた石レンガ", ["smelt", "furnace", "minecraft:stone_bricks"], "", ""],
  ["chiseled_stone_bricks", "模様入りの石レンガ", ["craft", [["minecraft:stone_bricks", 1]], 1], "", ""],
  ["andesite", "安山岩", null, "stw", "安山岩"],
  ["diorite", "閃緑岩", null, "stw", "閃緑岩"],
  ["granite", "花崗岩", null, "stw", "花崗岩"],
  ["polished_andesite", "磨かれた安山岩", ["craft", [["minecraft:andesite", 4]], 4], "st", "磨かれた安山岩"],
  ["polished_diorite", "磨かれた閃緑岩", ["craft", [["minecraft:diorite", 4]], 4], "st", "磨かれた閃緑岩"],
  ["polished_granite", "磨かれた花崗岩", ["craft", [["minecraft:granite", 4]], 4], "st", "磨かれた花崗岩"],
  ["polished_deepslate", "磨かれた深層岩", ["craft", [["minecraft:cobbled_deepslate", 4]], 4], "stw", "磨かれた深層岩"],
  ["deepslate_bricks", "深層岩レンガ", ["craft", [["minecraft:polished_deepslate", 4]], 4], "stw", "深層岩レンガ"],
  ["cracked_deepslate_bricks", "ひび割れた深層岩レンガ", ["smelt", "furnace", "minecraft:deepslate_bricks"], "", ""],
  ["deepslate_tiles", "深層岩タイル", ["craft", [["minecraft:deepslate_bricks", 4]], 4], "stw", "深層岩タイル"],
  ["polished_blackstone", "磨かれたブラックストーン", ["craft", [["minecraft:blackstone", 4]], 4], "stw", "磨かれたブラックストーン"],
  ["polished_blackstone_bricks", "磨かれたブラックストーンレンガ", ["craft", [["minecraft:polished_blackstone", 4]], 4], "stw", "磨かれたブラックストーンレンガ"],
  ["mud_bricks", "泥レンガ", ["craft", [["minecraft:mud", 4]], 4], "stw", "泥レンガ"],
  ["brick_block", "レンガ", ["craft", [["minecraft:brick", 4]], 1], "stw", "レンガ"],
  ["smooth_sandstone", "なめらかな砂岩", ["craft", [["minecraft:sand", 4]], 1], "st", "なめらかな砂岩"]
];
const SUFFIX = { s: ["_slab", "のハーフブロック"], t: ["_stairs", "の階段"], w: ["_wall", "の塀"] };
const STONE_RECIPE = { s: ["craft", null, 6, 3], t: ["craft", null, 4, 6], w: ["craft", null, 6, 6] };

// その他: 建物や倉庫に出てくる品。natural は採集扱い。
const MISC = [
  ["glass_pane", "板ガラス", ["craft", [["minecraft:glass", 6]], 16]],
  ["white_stained_glass", "白色の色付きガラス", ["craft", [["minecraft:glass", 8]], 8]],
  ["iron_bars", "鉄格子", ["craft", [["minecraft:iron_ingot", 6]], 16]],
  ["iron_block", "鉄ブロック", ["craft", [["minecraft:iron_ingot", 9]], 1]],
  ["ladder", "はしご", null],
  ["campfire", "焚き火", null],
  ["scaffolding", "足場", null],
  ["hay_block", "干し草の俵", ["craft", [["minecraft:wheat", 9]], 1]],
  ["moss_block", "苔ブロック", null],
  ["moss_carpet", "苔のカーペット", null],
  ["brown_carpet", "茶色のカーペット", null],
  ["bamboo_trapdoor", "竹のトラップドア", ["craft", [["minecraft:bamboo_planks", 6]], 2]],
  ["iron_chain", "鎖", ["craft", [["minecraft:iron_ingot", 1], ["minecraft:iron_nugget", 2]], 1]],
  ["waxed_copper_door", "ワックス掛けの銅のドア", null],
  ["waxed_copper_trapdoor", "ワックス掛けの銅のトラップドア", null],
  ["waxed_copper_chest", "ワックス掛けの銅のチェスト", null],
  ["wooden_button", "木のボタン", ["craft", [["minecraft:oak_planks", 1]], 1]],
  ["decorated_pot", "壺", ["craft", [["minecraft:brick", 4]], 1]],
  ["chiseled_bookshelf", "彫刻入りの本棚", ["craft", [["minecraft:oak_planks", 6], ["minecraft:oak_slab", 3]], 1]],
  ["grass_block", "草ブロック", ["gather"]],
  ["mycelium", "菌糸", ["gather"]],
  ["soul_sand", "ソウルサンド", ["gather"]],
  ["blue_ice", "青氷", ["gather"]],
  ["black_concrete", "黒色のコンクリート", ["craft", [["minecraft:sand", 4], ["minecraft:gravel", 4]], 8]],
  ["pearlescent_froglight", "真珠色のフロッグライト", ["gather"]],
  ["bee_nest", "ハチの巣", ["gather"]],
  ["azalea_leaves_flowered", "花咲くツツジの葉", ["gather"]],
  ["pink_petals", "ピンクの花びら", ["gather"]],
  ["wildflowers", "野草", ["gather"]],
  ["crimson_fungus", "クリムゾンファンガス", ["gather"]],
  ["warped_fungus", "歪んだファンガス", ["gather"]],
  ["firefly_bush", "ホタルの茂み", ["gather"]],
  ["short_grass", "草", ["gather"]]
];

// Bedrock のアイテムIDは、オークだけ名前が違う(oak_door ではなく wooden_door など)。丸石の階段は stone_stairs。
const BEDROCK_ID = { oak_fence_gate: "fence_gate", oak_door: "wooden_door", oak_trapdoor: "trapdoor", cobblestone_stairs: "stone_stairs", stone_stairs: "normal_stone_stairs" };
const bid = (id) => BEDROCK_ID[id] ?? id;
export const BUILDING_ITEMS = [];
for (const [w, ja] of WOODS) {
  const planks = `minecraft:${w}_planks`;
  BUILDING_ITEMS.push(
    [`stripped_${w}_log`, `皮を剥いだ${ja}の原木`, ["craft", [[`minecraft:${w}_log`, 1]], 1]],
    [`${w}_slab`, `${ja}のハーフブロック`, ["craft", [[planks, 3]], 6]],
    [`${w}_stairs`, `${ja}の階段`, ["craft", [[planks, 6]], 4]],
    [`${w}_fence`, `${ja}のフェンス`, ["craft", [[planks, 4], ["minecraft:stick", 2]], 3]],
    [bid(`${w}_fence_gate`), `${ja}のフェンスゲート`, ["craft", [[planks, 2], ["minecraft:stick", 4]], 1]],
    [bid(`${w}_door`), `${ja}のドア`, ["craft", [[planks, 6]], 3]],
    [bid(`${w}_trapdoor`), `${ja}のトラップドア`, ["craft", [[planks, 6]], 2]],
    [`${w}_sign`, `${ja}の看板`, ["craft", [[planks, 6], ["minecraft:stick", 1]], 3]]
  );
}
for (const [id, ja, rec, kinds, kja] of STONES) {
  BUILDING_ITEMS.push([id, ja, rec]);
  const base = `minecraft:${id}`;
  for (const k of kinds) {
    const [suf, jaSuf] = SUFFIX[k];
    const [, , out, need] = STONE_RECIPE[k];
    // 石のハーフは Bedrock のIDが違う(normal_stone_slab)ので、石の派生はここでは階段だけ
    // 派生の ID: レンガ・タイルは単数形(stone_bricks → stone_brick_slab)。レンガ(brick_block)は brick_slab
    const stem = id === "brick_block" ? "brick" : id.replace(/_bricks$/, "_brick").replace(/_tiles$/, "_tile");
    const itemId = bid(stem + suf);
    BUILDING_ITEMS.push([itemId, kja + jaSuf, ["craft", [[base, need]], out]]);
  }
}
for (const m of MISC) BUILDING_ITEMS.push(m);
