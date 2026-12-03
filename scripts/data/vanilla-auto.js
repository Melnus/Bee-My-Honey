import { PRICING_RECIPES } from "./pricing-recipes-data.js";
import {
  COLORS, COLOR_BASES, WOODS, WOOD_BASES, STATES, FAMILY, MATERIALS, GEAR, CORALS, SHERDS, TRIMS, PATTERNS, DISCS, VANILLA_NAMES, FAMILY_BASE_ALIASES
} from "./vanilla-names-data.js";

// ==========================================
// バニラ品の自動対応 / Vanilla Auto Support  (1.26.50 の厳格化に合わせた「名前空間つきIDなら、名前と値段を自動で当てる」仕組み)
// ------------------------------------------
// 取引リストにも、レシピ表にも載っていない minecraft: の品に、次の3つを自動で当てる(どれも、IDの形から決める。保存はしない)。
//   vanillaNameJa(id)    … 日本語名(辞書 + 組み合わせ。決まらなければ null → 呼び出し側は IDから整えた英語名を出す)
//   autoRecipe(id)       … 値付けのレシピ(染色品・木の建材・石の階段/ハーフブロック・道具・防具・銅の風化など。決まらなければ null)
//   vanillaGroup(id)     … 取引所の小分類(染色品・銅・サンゴ・木・石・道具・バケツ類・自然物・その他)
// 取引リストに載せない品(コマンドブロック・スポーンエッグなど)は isAutoExcluded(id)。
// 使う側: economy/village-pricing.js(レシピがない品の原価)、economy/item-names.js(名前)、data/exchange-items-data.js(取引リストへの追加)。
// 検算: dev/check/check_vanilla_auto.mjs が、公式のID一覧の全件について、名前・値段・小分類が決まることを確かめる。
// ==========================================
const M = (s) => "minecraft:" + s;
const short = (id) => String(id).replace(/^minecraft:/, "");
const it = (s) => ({ kind: "item", itemId: M(s) });
const g = (s, perDay) => ({ kind: "gather", itemId: M(s), ...(perDay ? { perDay } : {}) });
const craft = (ings, yld) => ({ kind: "craft", ingredients: ings.map(([n, q]) => ({ node: typeof n === "string" ? it(n) : n, qty: q })), ...(yld ? { yield: yld } : {}) });
const smelt = (block, n) => ({ kind: "smelt", block, ingredient: { node: it(n), qty: 1 } });

// ---------- 取引リストに載せない品 ----------
const EXCLUDE_EXACT = new Set(["allow", "deny", "border_block", "barrier", "bedrock", "jigsaw", "structure_block", "structure_void", "mob_spawner", "spawner", "trial_spawner", "vault",
  "reinforced_deepslate", "command_block", "chain_command_block", "repeating_command_block", "command_block_minecart", "debug_stick", "knowledge_book", "player_head", "banner",
  "potion", "splash_potion", "lingering_potion", "enchanted_book", "filled_map", "empty_map", "firework_rocket", "firework_star", "ice_ball", "ice_crystal", "straw_bed", "light_block",
  "end_portal_frame", "disc_fragment_5", "dirt_with_roots"]);
export function isAutoExcluded(id) {
  const s = short(id);
  return EXCLUDE_EXACT.has(s) || s.endsWith("_spawn_egg") || s.startsWith("light_block_") || s.startsWith("infested_") || s.startsWith("element_") || s.startsWith("chemistry_") || s === "dev_bank";
}

// ---------- 日本語名 ----------
const COLOR_KEYS = Object.keys(COLORS).sort((a, b) => b.length - a.length);
const WOOD_KEYS = Object.keys(WOODS).sort((a, b) => b.length - a.length);
const WOOD_BASE_KEYS = Object.keys(WOOD_BASES).sort((a, b) => b.length - a.length);
const FAMILY_KEYS = Object.keys(FAMILY);

function woodName(w, base) { const v = WOOD_BASES[base]; return WOODS[w] + (v.startsWith("の") || v === "ブロック" ? v : "の" + v); }

export function vanillaNameJa(id, depth = 0) {
  const s = short(id);
  if (depth > 4) return null;
  if (VANILLA_NAMES[s]) return VANILLA_NAMES[s];
  // 銅の風化・ワックス
  const st = /^(waxed|exposed|weathered|oxidized)_(.+)$/.exec(s);
  if (st) { const base = st[2] === "copper" ? "copper_block" : st[2]; const n = vanillaNameJa(base, depth + 1); if (n) return STATES[st[1]] + n; }
  // 色
  for (const c of COLOR_KEYS) if (s.startsWith(c + "_")) { const b = s.slice(c.length + 1); if (COLOR_BASES[b]) return COLORS[c] + "の" + COLOR_BASES[b]; }
  // 色づいた葉(橙色のポプラの葉など)
  const leaf = /^(orange|red|yellow)_(.+)_leaves$/.exec(s); if (leaf && WOODS[leaf[2]]) return COLORS[leaf[1]] + "の" + WOODS[leaf[2]] + "の葉";
  // 道具・防具
  const gear = /^(wooden|stone|golden|iron|diamond|netherite|copper|chainmail|leather|turtle)_(sword|pickaxe|axe|shovel|hoe|spear|helmet|chestplate|leggings|boots|horse_armor|nautilus_armor)$/.exec(s);
  if (gear) return MATERIALS[gear[1]] + GEAR[gear[2]];
  // サンゴ
  const coral = /^(dead_)?(tube|brain|bubble|fire|horn)_coral(_block|_fan)?$/.exec(s);
  if (coral) return (coral[1] ? "死んだ" : "") + CORALS[coral[2]] + (coral[3] === "_block" ? "ブロック" : coral[3] === "_fan" ? "ファン" : "");
  // 陶片・型・旗の模様・ディスク
  const sh = /^(.+)_pottery_sherd$/.exec(s); if (sh && SHERDS[sh[1]]) return SHERDS[sh[1]] + "の陶片";
  const tr = /^(.+)_armor_trim_smithing_template$/.exec(s); if (tr && TRIMS[tr[1]]) return TRIMS[tr[1]] + " 防具装飾の鍛冶型";
  const bp = /^(.+)_banner_pattern$/.exec(s); if (bp && PATTERNS[bp[1]]) return "旗の模様(" + PATTERNS[bp[1]] + ")";
  const md = /^music_disc_(.+)$/.exec(s); if (md && DISCS[md[1]]) return "音楽ディスク(" + DISCS[md[1]] + ")";
  // 木
  const stripped = /^stripped_(.+)$/.exec(s);
  if (stripped) { const n = vanillaNameJa(stripped[1], depth + 1) ?? (/^(.+)_(log|wood|stem|hyphae|block)$/.test(stripped[1]) ? woodLogName(stripped[1]) : null); if (n) return "樹皮を剥いだ" + n; }
  for (const w of WOOD_KEYS) if (s.startsWith(w + "_")) {
    const b = s.slice(w.length + 1);
    if (WOOD_BASES[b]) return woodName(w, b);
    const n = woodFamily(w, b, depth); if (n) return n;
  }
  // 階段・ハーフブロック・壁など
  for (const f of FAMILY_KEYS) if (s.endsWith("_" + f)) {
    const b = s.slice(0, -(f.length + 1));
    for (const cand of [FAMILY_BASE_ALIASES[b], b, b + "s", b.replace(/_brick$/, "_bricks"), b + "_block"].filter(Boolean)) {
      const n = vanillaNameJa(cand, depth + 1);
      if (n) return n + FAMILY[f];
    }
  }
  return null;
}
function woodLogName(s) { // oak_log / oak_wood / crimson_stem / crimson_hyphae / bamboo_block
  const m = /^(.+)_(log|wood|stem|hyphae|block)$/.exec(s); if (!m || !WOODS[m[1]]) return null;
  return m[2] === "block" ? WOODS[m[1]] + "ブロック" : WOODS[m[1]] + (m[2] === "log" ? "の原木" : m[2] === "wood" ? "の木" : m[2] === "stem" ? "の幹" : "の菌糸");
}
function woodFamily(w, b, depth) { // bamboo_mosaic_slab など(木 + 部品 + 階段/ハーフ)
  for (const f of FAMILY_KEYS) if (b.endsWith("_" + f)) {
    const p = b.slice(0, -(f.length + 1));
    if (WOOD_BASES[p]) return woodName(w, p) + FAMILY[f];
    if (p === "mosaic") return WOODS[w] + "のモザイク" + FAMILY[f];
  }
  return null;
}

// ---------- レシピ ----------
const TOOL_QTY = { sword: [2, 1], pickaxe: [3, 2], axe: [3, 2], shovel: [1, 2], hoe: [2, 2], spear: [2, 1] };
const ARMOR_QTY = { helmet: 5, chestplate: 8, leggings: 7, boots: 4 };
const MAT_ITEM = { wooden: "oak_planks", stone: "cobblestone", golden: "gold_ingot", iron: "iron_ingot", diamond: "diamond", copper: "copper_ingot", leather: "leather" };
const DYE_SOURCE = {
  white: () => craft([["bone", 1]], 3), black: () => g("ink_sac"), blue: () => it("lapis_lazuli"), brown: () => it("cocoa_beans"), red: () => it("poppy"), green: () => smelt("furnace", "cactus"),
  yellow: () => it("dandelion"), orange: () => craft([["red_dye", 1], ["yellow_dye", 1]], 2), lime: () => craft([["green_dye", 1], ["white_dye", 1]], 2), pink: () => craft([["red_dye", 1], ["white_dye", 1]], 2),
  gray: () => craft([["black_dye", 1], ["white_dye", 1]], 2), light_gray: () => craft([["gray_dye", 1], ["white_dye", 1]], 2), cyan: () => craft([["green_dye", 1], ["blue_dye", 1]], 2),
  purple: () => craft([["red_dye", 1], ["blue_dye", 1]], 2), magenta: () => craft([["purple_dye", 1], ["pink_dye", 1]], 2), light_blue: () => craft([["blue_dye", 1], ["white_dye", 1]], 2)
};
const COLORED = {
  wool: (c) => (c === "white" ? g("white_wool") : craft([["white_wool", 1], [c + "_dye", 1]])),
  carpet: (c) => craft([[c + "_wool", 2]], 3),
  concrete_powder: (c) => craft([["sand", 4], ["gravel", 4], [c + "_dye", 1]], 8),
  concrete: (c) => it(c + "_concrete_powder"),
  terracotta: (c) => craft([["hardened_clay", 8], [c + "_dye", 1]], 8),
  glazed_terracotta: (c) => smelt("furnace", c + "_terracotta"),
  stained_glass: (c) => craft([["glass", 8], [c + "_dye", 1]], 8),
  stained_glass_pane: (c) => craft([[c + "_stained_glass", 6]], 16),
  shulker_box: (c) => craft([["undyed_shulker_box", 1], [c + "_dye", 1]]),
  candle: (c) => craft([["candle", 1], [c + "_dye", 1]]),
  bed: (c) => craft([[c + "_wool", 3], ["oak_planks", 3]]),
  banner: (c) => craft([[c + "_wool", 6], ["stick", 1]]),
  bundle: (c) => craft([["string", 1], ["leather", 1], [c + "_dye", 1]]),
  dye: (c) => DYE_SOURCE[c](),
  harness: (c) => craft([["leather", 3], ["glass", 2], [c + "_wool", 1]]),
  cushion: (c) => craft([[c + "_wool", 2], ["string", 1]]),
  wool_slab: (c) => craft([[c + "_wool", 3]], 6), wool_stairs: (c) => craft([[c + "_wool", 6]], 4),
  concrete_slab: (c) => craft([[c + "_concrete", 3]], 6), concrete_stairs: (c) => craft([[c + "_concrete", 6]], 4),
  egg: () => it("egg")
};
const COPPER_BASE = { // 風化・ワックスを外した、銅の建材の元のレシピ
  copper_block: () => craft([["copper_ingot", 9]]), cut_copper: () => craft([["copper_block", 4]], 4), cut_copper_slab: () => craft([["cut_copper", 3]], 6), cut_copper_stairs: () => craft([["cut_copper", 6]], 4),
  chiseled_copper: () => craft([["cut_copper_slab", 2]]), copper_grate: () => craft([["copper_block", 4]], 4), copper_bulb: () => craft([["copper_block", 3], ["blaze_rod", 1], ["redstone", 1]], 4),
  copper_door: () => craft([["copper_ingot", 6]], 3), copper_trapdoor: () => craft([["copper_ingot", 4]]), lightning_rod: () => craft([["copper_ingot", 3]]),
  copper_bars: () => craft([["copper_ingot", 6]], 16), copper_chain: () => craft([["copper_ingot", 1], ["copper_nugget", 2]]), copper_lantern: () => craft([["copper_nugget", 8], ["torch", 1]]),
  copper_chest: () => craft([["copper_ingot", 4], ["chest", 1]]), copper_golem_statue: () => craft([["copper_block", 1], ["carved_pumpkin", 1]])
};
const BLOCKS_OF = { coal_block: ["coal", 9], emerald_block: ["emerald", 9], lapis_block: ["lapis_lazuli", 9], redstone_block: ["redstone", 9], diamond_block: ["diamond", 9], gold_block: ["gold_ingot", 9],
  netherite_block: ["netherite_ingot", 9], raw_copper_block: ["raw_copper", 9], raw_gold_block: ["raw_gold", 9], raw_iron_block: ["raw_iron", 9], dried_kelp_block: ["dried_kelp", 9],
  nether_wart_block: ["nether_wart", 9], honeycomb_block: ["honeycomb", 4], bone_block: ["bone_meal", 9], amethyst_block: ["amethyst_shard", 4], clay: ["clay_ball", 4] };
const ORE_DROP = { coal_ore: "coal", copper_ore: "raw_copper", iron_ore: "raw_iron", gold_ore: "raw_gold", diamond_ore: "diamond", emerald_ore: "emerald", lapis_ore: "lapis_lazuli", redstone_ore: "redstone", nether_gold_ore: "gold_nugget", quartz_ore: "quartz" };
const EXPLICIT = { // 個別のレシピ(クラフトは c、採集は g、他の品と同じ値段は i)
  emerald: () => g("emerald"), netherite_ingot: () => craft([["netherite_scrap", 4], ["gold_ingot", 4]]), netherite_scrap: () => craft([["ancient_debris", 1]]),
  hardened_clay: () => smelt("furnace", "clay"), coarse_dirt: () => craft([["dirt", 2], ["gravel", 2]], 4), dripstone_block: () => craft([["pointed_dripstone", 4]]), packed_ice: () => craft([["ice", 9]]),
  packed_mud: () => craft([["mud", 1], ["wheat", 1]]), wet_sponge: () => it("sponge"), snow_layer: () => it("snow"), minecart: () => craft([["iron_ingot", 5]]),
  chest_minecart: () => craft([["minecart", 1], ["chest", 1]]), hopper_minecart: () => craft([["minecart", 1], ["hopper", 1]]), tnt_minecart: () => craft([["minecart", 1], ["tnt", 1]]),
  bowl: () => craft([["oak_planks", 3]], 4), beehive: () => craft([["oak_planks", 6], ["honeycomb", 3]]), armor_stand: () => craft([["stick", 6], ["normal_stone_slab", 1]]),
  carrot_on_a_stick: () => craft([["fishing_rod", 1], ["carrot", 1]]), carved_pumpkin: () => it("pumpkin"), enchanting_table: () => craft([["book", 1], ["diamond", 2], ["obsidian", 4]]),
  blaze_powder: () => craft([["blaze_rod", 1]], 2), fire_charge: () => craft([["blaze_powder", 1], ["coal", 1], ["gunpowder", 1]], 3), end_rod: () => craft([["blaze_rod", 1], ["popped_chorus_fruit", 1]], 4),
  popped_chorus_fruit: () => smelt("furnace", "chorus_fruit"), fermented_spider_eye: () => craft([["spider_eye", 1], ["sugar", 1], ["brown_mushroom", 1]]),
  glistering_melon_slice: () => craft([["melon_slice", 1], ["gold_nugget", 8]]), magma_cream: () => craft([["blaze_powder", 1], ["slime_ball", 1]]), ender_eye: () => craft([["ender_pearl", 1], ["blaze_powder", 1]]),
  lodestone: () => craft([["stone_bricks", 8], ["netherite_ingot", 1]]), lodestone_compass: () => craft([["compass", 1], ["lodestone", 1]]), recovery_compass: () => craft([["echo_shard", 8], ["compass", 1]]),
  respawn_anchor: () => craft([["crying_obsidian", 6], ["glowstone", 3]]), sea_lantern: () => craft([["prismarine_shard", 5], ["prismarine_crystals", 4]]), conduit: () => craft([["nautilus_shell", 8], ["heart_of_the_sea", 1]]),
  crafter: () => craft([["iron_ingot", 5], ["crafting_table", 1], ["redstone", 3], ["dropper", 1]]), target: () => craft([["redstone", 4], ["wheat", 9]]), calibrated_sculk_sensor: () => craft([["sculk_sensor", 1], ["amethyst_shard", 3]]),
  heavy_weighted_pressure_plate: () => craft([["iron_ingot", 2]]), light_weighted_pressure_plate: () => craft([["gold_ingot", 2]]), iron_door: () => craft([["iron_ingot", 6]], 3), iron_trapdoor: () => craft([["iron_ingot", 4]]),
  stone_button: () => craft([["stone", 1]]), stone_pressure_plate: () => craft([["stone", 2]]), polished_blackstone_button: () => craft([["polished_blackstone", 1]]), polished_blackstone_pressure_plate: () => craft([["polished_blackstone", 2]]),
  normal_stone_slab: () => craft([["stone", 3]], 6), normal_stone_stairs: () => craft([["stone", 6]], 4), smooth_stone: () => smelt("furnace", "stone"), smooth_stone_slab: () => craft([["smooth_stone", 3]], 6),
  sandstone: () => craft([["sand", 4]]), cut_sandstone: () => craft([["sandstone", 4]], 4), chiseled_sandstone: () => craft([["sandstone_slab", 2]]), smooth_sandstone: () => smelt("furnace", "sandstone"),
  red_sandstone: () => craft([["red_sand", 4]]), cut_red_sandstone: () => craft([["red_sandstone", 4]], 4), chiseled_red_sandstone: () => craft([["red_sandstone_slab", 2]]), smooth_red_sandstone: () => smelt("furnace", "red_sandstone"),
  quartz_block: () => craft([["quartz", 4]]), quartz_bricks: () => craft([["quartz_block", 4]], 4), quartz_pillar: () => craft([["quartz_block", 2]], 2), chiseled_quartz_block: () => craft([["quartz_slab", 2]]), smooth_quartz: () => smelt("furnace", "quartz_block"),
  purpur_block: () => craft([["popped_chorus_fruit", 4]], 4), purpur_pillar: () => craft([["purpur_slab", 2]]), prismarine: () => craft([["prismarine_shard", 4]]), prismarine_bricks: () => craft([["prismarine_shard", 9]]), dark_prismarine: () => craft([["prismarine_shard", 8], ["ink_sac", 1]]),
  nether_brick: () => craft([["netherbrick", 4]]), netherbrick: () => smelt("furnace", "netherrack"), nether_brick_fence: () => craft([["nether_brick", 6]], 6), cracked_nether_bricks: () => smelt("furnace", "nether_brick"),
  chiseled_nether_bricks: () => craft([["nether_brick_slab", 2]]), end_bricks: () => craft([["end_stone", 4]], 4), cobbled_deepslate: () => g("cobbled_deepslate"),
  chiseled_deepslate: () => craft([["cobbled_deepslate_slab", 2]]), cracked_deepslate_tiles: () => smelt("furnace", "deepslate_tiles"), cracked_polished_blackstone_bricks: () => smelt("furnace", "polished_blackstone_bricks"),
  chiseled_polished_blackstone: () => craft([["polished_blackstone_slab", 2]]), gilded_blackstone: () => craft([["blackstone", 1], ["gold_nugget", 8]]), polished_tuff: () => craft([["tuff", 4]], 4), tuff_bricks: () => craft([["polished_tuff", 4]], 4),
  chiseled_tuff: () => craft([["tuff_slab", 2]]), chiseled_tuff_bricks: () => craft([["tuff_brick_slab", 2]]), polished_basalt: () => craft([["basalt", 4]], 4), smooth_basalt: () => g("smooth_basalt"),
  resin_block: () => craft([["resin_brick", 9]]), resin_bricks: () => craft([["resin_brick", 4]]), chiseled_resin_bricks: () => craft([["resin_brick_slab", 2]]), resin_brick: () => smelt("furnace", "resin_clump"),
  trapdoor: () => craft([["oak_planks", 6]], 2), wooden_door: () => craft([["oak_planks", 6]], 3), fence_gate: () => craft([["stick", 4], ["oak_planks", 2]]), wooden_pressure_plate: () => craft([["oak_planks", 2]]),
  petrified_oak_slab: () => craft([["oak_slab", 1]]), writable_book: () => craft([["book", 1], ["ink_sac", 1], ["feather", 1]]), painting: () => craft([["stick", 8], ["white_wool", 1]]),
  cod_bucket: () => craft([["bucket", 1], ["cod", 1]]), salmon_bucket: () => craft([["bucket", 1], ["salmon", 1]]), pufferfish_bucket: () => craft([["bucket", 1], ["pufferfish", 1]]), tropical_fish_bucket: () => craft([["bucket", 1], ["tropical_fish", 1]]),
  water_bucket: () => craft([["bucket", 1]]), powder_snow_bucket: () => craft([["bucket", 1], ["snow", 1]]), lava_bucket: () => g("lava_bucket", 16), axolotl_bucket: () => g("axolotl_bucket", 8), tadpole_bucket: () => g("tadpole_bucket", 16), sulfur_cube_bucket: () => g("sulfur_cube_bucket", 8),
  poisonous_potato: () => it("potato"), suspicious_stew: () => craft([["red_mushroom", 1], ["brown_mushroom", 1], ["bowl", 1], ["dandelion", 1]]), enchanted_golden_apple: () => craft([["gold_block", 8], ["apple", 1]]),
  glowstone_dust: () => g("glowstone_dust"), snowball: () => g("snowball"), brown_mushroom_block: () => g("brown_mushroom_block"), red_mushroom_block: () => g("red_mushroom_block"), mushroom_stem: () => g("mushroom_stem"),
  sculk: () => g("sculk", 32), sculk_vein: () => g("sculk_vein", 32), sculk_sensor: () => g("sculk_sensor", 8), sculk_catalyst: () => g("sculk_catalyst", 4), sculk_shrieker: () => g("sculk_shrieker", 4),
  dragon_egg: () => g("dragon_egg", 1), dragon_head: () => g("dragon_head", 1), dragon_breath: () => g("dragon_breath", 8), creeper_head: () => g("creeper_head", 2), zombie_head: () => g("zombie_head", 2), piglin_head: () => g("piglin_head", 2),
  skeleton_skull: () => g("skeleton_skull", 2), wither_skeleton_skull: () => g("wither_skeleton_skull", 2), experience_bottle: () => g("experience_bottle", 8), goat_horn: () => g("goat_horn", 4), totem_of_undying: () => g("totem_of_undying", 2),
  trident: () => g("trident", 4), elytra: () => g("elytra", 1), nautilus_shell: () => g("nautilus_shell", 3), heart_of_the_sea: () => g("heart_of_the_sea", 1), shulker_shell: () => g("shulker_shell", 4), trial_key: () => g("trial_key", 4), ominous_trial_key: () => g("ominous_trial_key", 2), ominous_bottle: () => g("ominous_bottle", 4),
  nether_star: () => g("nether_star", 1), wither_rose: () => g("wither_rose", 4), creaking_heart: () => g("creaking_heart", 4), suspicious_sand: () => g("suspicious_sand", 16), suspicious_gravel: () => g("suspicious_gravel", 16),
  golden_dandelion: () => g("golden_dandelion", 8), potent_sulfur: () => g("potent_sulfur", 16), sulfur: () => g("sulfur"), cinnabar: () => g("cinnabar")
};

const NATURAL = new Set(("amethyst_cluster azalea azalea_leaves flowering_azalea bush cactus_flower calcite basalt budding_amethyst chorus_plant closed_eyeblossom open_eyeblossom deadbush deepslate dried_ghast fern large_fern frog_spawn " +
  "frosted_ice glow_lichen grass_path hanging_roots ice icicle small_amethyst_bud medium_amethyst_bud large_amethyst_bud leaf_litter magma melon_block muddy_mangrove_roots nether_sprouts pale_hanging_moss pale_moss_block " +
  "pale_moss_carpet pitcher_plant pitcher_pod podzol red_shrub seagrass shelf_mushroom short_dry_grass tall_dry_grass tall_grass shroomlight snow soul_soil sponge torchflower torchflower_seeds turtle_egg twisting_vines " +
  "weeping_vines vine waterlily wind_charge warped_wart_block crimson_stem warped_stem bamboo_block stripped_crimson_stem stripped_warped_stem stripped_bamboo_block").split(" "));
const EXTRA = {
  tinted_glass: () => craft([["glass", 2], ["amethyst_shard", 1]], 2), soul_torch: () => craft([["coal", 1], ["stick", 1], ["soul_soil", 1]], 4), soul_lantern: () => craft([["soul_torch", 1], ["iron_nugget", 8]]),
  soul_campfire: () => craft([["stick", 3], ["soul_soil", 1], ["oak_log", 3]]), silver_glazed_terracotta: () => smelt("furnace", "light_gray_terracotta"), chipped_anvil: () => it("anvil"), damaged_anvil: () => it("anvil"),
  warped_fungus_on_a_stick: () => craft([["fishing_rod", 1], ["warped_fungus", 1]]), red_nether_brick: () => craft([["nether_wart", 2], ["nether_brick", 2]]), sniffer_egg: () => g("sniffer_egg", 2),
  polished_cinnabar: () => craft([["cinnabar", 4]], 4), cinnabar_bricks: () => craft([["polished_cinnabar", 4]], 4), chiseled_cinnabar: () => craft([["cinnabar_slab", 2]]),
  polished_sulfur: () => craft([["sulfur", 4]], 4), sulfur_bricks: () => craft([["polished_sulfur", 4]], 4), chiseled_sulfur: () => craft([["sulfur_slab", 2]])
};
function parentExists(s, depth) { return !!PRICING_RECIPES[M(s)] || !!autoRecipe(M(s), depth + 1) || /^(stone|cobblestone|sand|dirt|gravel|netherrack|end_stone|blackstone|deepslate|tuff|mud)$/.test(s); }

export function autoRecipe(id, depth = 0) {
  const s = short(id);
  if (depth > 5 || isAutoExcluded(s)) return null;
  if (EXPLICIT[s]) return EXPLICIT[s]();
  if (EXTRA[s]) return EXTRA[s]();
  if (NATURAL.has(s) || /^(orange|red|yellow)_.+_leaves$/.test(s)) return g(s);
  if (BLOCKS_OF[s]) return craft([[BLOCKS_OF[s][0], BLOCKS_OF[s][1]]]);
  if (ORE_DROP[s]) return it(ORE_DROP[s]);
  const deep = /^deepslate_(.+_ore)$/.exec(s); if (deep && ORE_DROP[deep[1]]) return it(ORE_DROP[deep[1]]);
  // 銅の風化・ワックス
  const st = /^(waxed|exposed|weathered|oxidized)_(.+)$/.exec(s);
  if (st) {
    const base = st[2] === "copper" ? "copper_block" : st[2];
    if (st[1] === "waxed") return craft([[base, 1], ["honeycomb", 1]]);
    return it(base);
  }
  if (COPPER_BASE[s]) return COPPER_BASE[s]();
  // 色
  for (const c of COLOR_KEYS) if (s.startsWith(c + "_")) { const b = s.slice(c.length + 1); if (COLORED[b] && (b !== "dye" || DYE_SOURCE[c])) return COLORED[b](c); }
  // 道具・防具
  const gear = /^(wooden|stone|golden|iron|diamond|netherite|copper|chainmail|leather|turtle)_(sword|pickaxe|axe|shovel|hoe|spear|helmet|chestplate|leggings|boots|horse_armor|nautilus_armor)$/.exec(s);
  if (gear) {
    const [, mat, kind] = gear;
    if (kind === "nautilus_armor") return g(s, 2);
    if (kind === "horse_armor") return craft([["leather", 7]]);
    if (mat === "chainmail") return it("iron_" + kind);
    if (mat === "netherite") return craft([["diamond_" + kind, 1], ["netherite_ingot", 1]]);
    if (mat === "turtle") return craft([["turtle_scute", ARMOR_QTY[kind]]]);
    const m = MAT_ITEM[mat];
    if (TOOL_QTY[kind]) return craft([[m, TOOL_QTY[kind][0]], ["stick", TOOL_QTY[kind][1]]]);
    if (ARMOR_QTY[kind]) return craft([[m, ARMOR_QTY[kind]]]);
  }
  // サンゴ
  const coral = /^(dead_)?(tube|brain|bubble|fire|horn)_coral(_block|_fan)?$/.exec(s);
  if (coral) { if (coral[1]) return it(s.replace(/^dead_/, "")); return coral[3] === "_block" ? craft([[`${coral[2]}_coral`, 4]]) : g(s, 16); }
  if (/_pottery_sherd$/.test(s)) return g(s, 4);
  if (/_armor_trim_smithing_template$/.test(s)) return g(s, 2);
  if (/_banner_pattern$/.test(s)) return g(s, 8);
  if (/^music_disc_/.test(s)) return g(s, 1);
  // 木
  const stripped = /^stripped_(.+)$/.exec(s);
  for (const w of WOOD_KEYS) {
    const log = w === "crimson" || w === "warped" ? w + "_stem" : w === "bamboo" ? "bamboo_block" : w + "_log";
    const slog = "stripped_" + log;
    const planks = w + "_planks";
    if (stripped && (stripped[1] === w + "_wood" || stripped[1] === w + "_hyphae")) return craft([[slog, 4]], 3);
    if (!s.startsWith(w + "_")) continue;
    const b = s.slice(w.length + 1);
    switch (b) {
      case "button": return craft([[planks, 1]]);
      case "pressure_plate": return craft([[planks, 2]]);
      case "sign": return craft([[planks, 6], ["stick", 1]], 3);
      case "hanging_sign": return craft([[slog, 6], ["iron_ingot", 1]], 6);
      case "chest_boat": return craft([[w + "_boat", 1], ["chest", 1]]);
      case "chest_raft": return craft([["bamboo_raft", 1], ["chest", 1]]);
      case "wood": case "hyphae": return craft([[log, 4]], 3);
      case "leaves": case "sapling": case "nylium": case "roots": return g(s);
      case "door": return craft([[planks, 6]], 3);
      case "trapdoor": return craft([[planks, 6]], 2);
      case "fence": return craft([[planks, 4], ["stick", 2]], 3);
      case "fence_gate": return craft([[planks, 2], ["stick", 4]]);
      case "slab": return craft([[planks, 3]], 6);
      case "stairs": return craft([[planks, 6]], 4);
      case "planks": return craft([[log, 1]], 4);
      case "mosaic": return craft([[w + "_slab", 2]]);
      case "shelf": return craft([[slog, 6]], 2);
      default: break;
    }
  }
  // 階段・ハーフブロック・壁(親の品の値段から)
  for (const f of ["slab", "stairs", "wall"]) if (s.endsWith("_" + f)) {
    const b = s.slice(0, -(f.length + 1));
    const cands = [FAMILY_BASE_ALIASES[b], b, b + "s", b.replace(/_brick$/, "_bricks"), b + "_block"].filter(Boolean);
    const p = cands.find((c) => parentExists(c, depth));
    if (p) return f === "slab" ? craft([[p, 3]], 6) : f === "stairs" ? craft([[p, 6]], 4) : craft([[p, 6]], 6);
  }
  return null;
}

// ---------- 小分類 ----------
export const VANILLA_GROUPS = [
  { key: "vdyed", ja: "染色品・色違い", en: "Dyed Goods" },
  { key: "vcopper", ja: "銅の建材", en: "Copper Building" },
  { key: "vcoral", ja: "サンゴ", en: "Coral" },
  { key: "vwood", ja: "木の建材・原木", en: "Wood Building" },
  { key: "vstone", ja: "石材・鉱石・ブロック", en: "Stone, Ore & Blocks" },
  { key: "vgear", ja: "道具・武器・防具", en: "Tools, Weapons & Armor" },
  { key: "vcontainer", ja: "バケツ・トロッコ・頭", en: "Buckets, Minecarts & Heads" },
  { key: "vcollect", ja: "陶片・型・ディスク", en: "Sherds, Templates & Discs" },
  { key: "vnature", ja: "植物・自然物", en: "Plants & Nature" },
  { key: "vother", ja: "その他の品", en: "Other Items" }
];
export function vanillaGroup(id) {
  const s = short(id);
  if (/(^|_)copper|lightning_rod/.test(s)) return "vcopper";
  if (COLOR_KEYS.some((c) => s.startsWith(c + "_")) && /_(wool|carpet|concrete|concrete_powder|terracotta|glazed_terracotta|stained_glass|stained_glass_pane|shulker_box|candle|bed|banner|bundle|dye|harness|cushion|wool_slab|wool_stairs|concrete_slab|concrete_stairs|egg)$/.test(s)) return "vdyed";
  if (/coral/.test(s)) return "vcoral";
  if (/_(sword|pickaxe|axe|shovel|hoe|spear|helmet|chestplate|leggings|boots|horse_armor|nautilus_armor)$/.test(s)) return "vgear";
  if (/_(bucket|minecart)$|_head$|_skull$/.test(s)) return "vcontainer";
  if (/_pottery_sherd$|_smithing_template$|_banner_pattern$|^music_disc_|^disc_fragment/.test(s)) return "vcollect";
  if (WOOD_KEYS.some((w) => s.startsWith(w + "_") || s.startsWith("stripped_" + w + "_"))) return "vwood";
  if (/(_ore|_slab|_stairs|_wall|_bricks?|_block|stone|tuff|deepslate|sandstone|quartz|prismarine|purpur|basalt|obsidian|ice|snow|cinnabar|sulfur|resin|amethyst|calcite|dripstone)/.test(s)) return "vstone";
  if (/leaves|vine|fern|grass|flower|moss|lichen|root|seed|sapling|mushroom|azalea|bush|plant|pod|kelp|seagrass|egg|sprout|spore|lily|cactus|dandelion|rose|torchflower|eyeblossom/.test(s)) return "vnature";
  return "vother";
}

// 取引リストに足す小分類を作る。ids = 公式のID一覧(minecraft:つき)、listed = すでに取引リストにあるID(Set)、nameOf = ID→日本語名
export function buildVanillaGroups(ids, listed, nameOf = (id) => vanillaNameJa(id)) {
  const by = new Map(VANILLA_GROUPS.map((g0) => [g0.key, []]));
  for (const raw of ids) {
    const id = raw.startsWith("minecraft:") ? raw : M(raw);
    if (listed.has(id) || id.includes("#") || isAutoExcluded(id)) continue;
    const s = short(id);
    by.get(vanillaGroup(id)).push([s, nameOf(id) ?? s.split("_").map((w) => w[0].toUpperCase() + w.slice(1)).join(" ")]);
  }
  return VANILLA_GROUPS.map((g0) => ({ ...g0, items: by.get(g0.key).sort((a, b) => (a[0] < b[0] ? -1 : 1)) })).filter((g0) => g0.items.length);
}
