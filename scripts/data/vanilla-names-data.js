// ==========================================
// バニラ品の名前の部品 / Vanilla Item Name Parts
// ------------------------------------------
// data/vanilla-auto.js が、取引リストにない minecraft: の品に日本語名を付けるときの辞書。
//   VANILLA_NAMES … ID(minecraft: なし) → 日本語名。個別に決めた名前
//   COLORS / WOODS / ... … 「白色の羊毛」「オークのボタン」のように、部品を組み合わせる材料
// 辞書にない品は、組み合わせでも名前が付かない。その場合は IDから整えた英語名で出る(検算 check_vanilla_auto が一覧を出す)。
// ==========================================
export const COLORS = {
  white: "白色", orange: "橙色", magenta: "赤紫色", light_blue: "空色", yellow: "黄色", lime: "黄緑色", pink: "桃色", gray: "灰色",
  light_gray: "薄灰色", cyan: "青緑色", purple: "紫色", blue: "青色", brown: "茶色", green: "緑色", red: "赤色", black: "黒色"
};
export const COLOR_BASES = {
  wool: "羊毛", carpet: "カーペット", concrete: "コンクリート", concrete_powder: "コンクリートパウダー", terracotta: "テラコッタ",
  glazed_terracotta: "彩釉テラコッタ", stained_glass: "色付きガラス", stained_glass_pane: "色付きガラス板", shulker_box: "シュルカーボックス",
  candle: "キャンドル", bed: "ベッド", banner: "旗", bundle: "バンドル", dye: "染料", harness: "ハーネス", cushion: "クッション",
  wool_slab: "羊毛のハーフブロック", wool_stairs: "羊毛の階段", concrete_slab: "コンクリートのハーフブロック", concrete_stairs: "コンクリートの階段",
  egg: "卵"
};
export const WOODS = {
  oak: "オーク", spruce: "トウヒ", birch: "シラカバ", jungle: "ジャングル", acacia: "アカシア", dark_oak: "ダークオーク", mangrove: "マングローブ",
  cherry: "サクラ", pale_oak: "ペールオーク", bamboo: "竹", crimson: "クリムゾン", warped: "歪んだ", poplar: "ポプラ"
};
export const WOOD_BASES = {
  button: "ボタン", pressure_plate: "感圧板", hanging_sign: "吊り下げ看板", sign: "看板", chest_boat: "チェスト付きボート", chest_raft: "チェスト付きいかだ",
  boat: "ボート", raft: "いかだ", wood: "木", leaves: "の葉", planks: "の板材", log: "の原木", slab: "のハーフブロック", stairs: "の階段",
  fence: "のフェンス", fence_gate: "のフェンスゲート", door: "のドア", trapdoor: "のトラップドア", shelf: "の棚", sapling: "の苗木",
  stem: "の幹", hyphae: "の菌糸", nylium: "のナイリウム", roots: "の根", fungus: "のキノコ", wart_block: "のウォートブロック",
  mosaic: "のモザイク", block: "ブロック"
};
export const STATES = { waxed: "ワックス掛けされた", exposed: "風化した", weathered: "錆びた", oxidized: "酸化した" };
export const FAMILY = { slab: "のハーフブロック", stairs: "の階段", wall: "の壁", fence: "のフェンス", button: "のボタン", pressure_plate: "の感圧板" };
export const MATERIALS = { wooden: "木の", stone: "石の", golden: "金の", iron: "鉄の", diamond: "ダイヤモンドの", netherite: "ネザライトの", copper: "銅の", chainmail: "チェーンの", leather: "革の", turtle: "カメの甲羅の" };
export const GEAR = { sword: "剣", pickaxe: "つるはし", axe: "斧", shovel: "シャベル", hoe: "クワ", spear: "槍", helmet: "ヘルメット", chestplate: "チェストプレート", leggings: "レギンス", boots: "ブーツ", horse_armor: "馬鎧", nautilus_armor: "オウムガイの鎧" };
export const CORALS = { tube: "チューブサンゴ", brain: "ブレインサンゴ", bubble: "バブルサンゴ", fire: "ファイアサンゴ", horn: "ホーンサンゴ" };
export const SHERDS = { angler: "釣り人", archer: "射手", arms_up: "手を挙げた", blade: "刃", brewer: "醸造家", burn: "炎", danger: "危険", explorer: "探検家", flow: "流れ", friend: "友", guster: "突風", heart: "ハート", heartbreak: "失恋", howl: "遠吠え", miner: "鉱夫", mourner: "嘆き", plenty: "豊穣", prize: "賞品", scrape: "削り", sheaf: "束", shelter: "避難所", skull: "頭蓋骨", snort: "いびき" };
export const TRIMS = { coast: "コースト", dune: "砂丘", eye: "アイ", host: "ホスト", raiser: "レイザー", rib: "リブ", sentry: "センチュリー", shaper: "シェイパー", silence: "サイレンス", snout: "スナウト", spire: "スパイア", tide: "タイド", vex: "ヴェックス", ward: "ウォード", wayfinder: "ウェイファインダー", wild: "ワイルド", flow: "フロー", bolt: "ボルト" };
export const PATTERNS = { creeper: "クリーパー", flower: "花", globe: "地球", mojang: "Mojang", piglin: "ピグリン", skull: "頭蓋骨", flow: "流れ", guster: "突風", field_masoned: "レンガ模様", bordure_indented: "波形の縁" };
export const DISCS = { "13": "13", cat: "cat", blocks: "blocks", chirp: "chirp", far: "far", mall: "mall", mellohi: "mellohi", stal: "stal", strad: "strad", ward: "ward", "11": "11", wait: "wait", otherside: "otherside", bounce: "Bounce", "5": "5", relic: "Relic", pigstep: "Pigstep", creator: "Creator", creator_music_box: "Creator (Music Box)", precipice: "Precipice", tears: "Tears", lava_chicken: "Lava Chicken" };

export const VANILLA_NAMES = {
  amethyst_block: "アメジストブロック", amethyst_cluster: "アメジストクラスター", amethyst_shard: "アメジストの欠片", ancient_debris: "古代の残骸",
  armadillo_scute: "アルマジロの鱗甲", armor_stand: "アーマースタンド", axolotl_bucket: "ウーパールーパー入りバケツ", azalea: "ツツジ", azalea_leaves: "ツツジの葉",
  flowering_azalea: "開花したツツジ", flowering_azalea_leaves: "開花したツツジの葉", basalt: "玄武岩", beacon: "ビーコン", beehive: "養蜂箱", bone_block: "骨ブロック", bowl: "ボウル",
  blaze_powder: "ブレイズパウダー", blaze_rod: "ブレイズロッド", breeze_rod: "ブリーズロッド", bush: "茂み", cactus_flower: "サボテンの花",
  calibrated_sculk_sensor: "キャリブレートされたスカルクセンサー", carrot_on_a_stick: "ニンジン付きの棒", carved_pumpkin: "くり抜かれたカボチャ",
  chest_minecart: "チェスト付きトロッコ", hopper_minecart: "ホッパー付きトロッコ", tnt_minecart: "TNT付きトロッコ", furnace_minecart: "かまど付きトロッコ", minecart: "トロッコ",
  chipped_anvil: "欠けた金床", damaged_anvil: "壊れかけた金床", chorus_flower: "コーラスフラワー", chorus_plant: "コーラスプラント", chorus_fruit: "コーラスフルーツ", popped_chorus_fruit: "焼いたコーラスフルーツ",
  clay: "粘土ブロック", clay_ball: "粘土玉", closed_eyeblossom: "閉じたアイブロッサム", open_eyeblossom: "開いたアイブロッサム",
  coal_block: "石炭ブロック", coal_ore: "石炭鉱石", coarse_dirt: "粗い土", cobbled_deepslate: "深層岩の丸石", conduit: "コンジット", crafter: "クラフター", creaking_heart: "クリーキングハート",
  cod_bucket: "タラ入りバケツ", salmon_bucket: "サケ入りバケツ", pufferfish_bucket: "フグ入りバケツ", tropical_fish_bucket: "熱帯魚入りバケツ", tadpole_bucket: "オタマジャクシ入りバケツ",
  sulfur_cube_bucket: "硫黄キューブ入りバケツ", water_bucket: "水入りバケツ", lava_bucket: "溶岩入りバケツ", powder_snow_bucket: "粉雪入りバケツ", milk_bucket: "牛乳バケツ",
  copper_block: "銅ブロック", cut_copper: "切り込み入りの銅ブロック", cut_copper_slab: "切り込み入りの銅のハーフブロック", cut_copper_stairs: "切り込み入りの銅の階段",
  chiseled_copper: "模様入りの銅ブロック", copper_bars: "銅の格子", copper_bulb: "銅の電球", copper_chain: "銅の鎖", copper_chest: "銅のチェスト", copper_door: "銅のドア",
  copper_golem_statue: "銅のゴーレム像", copper_grate: "銅の格子ブロック", copper_lantern: "銅のランタン", copper_ore: "銅鉱石", copper_trapdoor: "銅のトラップドア",
  lightning_rod: "避雷針", cracked_deepslate_tiles: "ひび割れた深層岩タイル", cracked_nether_bricks: "ひび割れたネザーレンガ", cracked_polished_blackstone_bricks: "ひび割れた磨かれたブラックストーンレンガ",
  creeper_head: "クリーパーの頭", piglin_head: "ピグリンの頭", dragon_head: "ドラゴンの頭", zombie_head: "ゾンビの頭", skeleton_skull: "スケルトンの頭蓋骨", wither_skeleton_skull: "ウィザースケルトンの頭蓋骨", player_head: "プレイヤーの頭",
  crying_obsidian: "泣く黒曜石", dark_prismarine: "ダークプリズマリン", deadbush: "枯れ木", dead_bush: "枯れ木", deepslate: "深層岩", diamond_block: "ダイヤモンドブロック", diamond_ore: "ダイヤモンド鉱石",
  deepslate_coal_ore: "深層岩の石炭鉱石", deepslate_copper_ore: "深層岩の銅鉱石", deepslate_diamond_ore: "深層岩のダイヤモンド鉱石", deepslate_emerald_ore: "深層岩のエメラルド鉱石",
  deepslate_gold_ore: "深層岩の金鉱石", deepslate_iron_ore: "深層岩の鉄鉱石", deepslate_lapis_ore: "深層岩のラピスラズリ鉱石", deepslate_redstone_ore: "深層岩のレッドストーン鉱石",
  dirt_with_roots: "根付きの土", disc_fragment_5: "ディスクの欠片", dragon_breath: "ドラゴンブレス", dragon_egg: "ドラゴンの卵", dried_ghast: "乾燥したガスト", dried_kelp_block: "乾燥した昆布ブロック",
  dripstone_block: "鍾乳石ブロック", echo_shard: "エコーの欠片", elytra: "エリトラ", emerald: "エメラルド", emerald_block: "エメラルドブロック", emerald_ore: "エメラルド鉱石",
  enchanted_golden_apple: "エンチャントされた金のリンゴ", enchanting_table: "エンチャントテーブル", end_crystal: "エンドクリスタル", end_portal_frame: "エンドポータルフレーム", end_rod: "エンドロッド",
  end_bricks: "エンドストーンレンガ", end_stone_bricks: "エンドストーンレンガ", ender_eye: "エンダーアイ", ender_pearl: "エンダーパール", experience_bottle: "エンチャントの瓶",
  fermented_spider_eye: "発酵したクモの目", fern: "シダ", large_fern: "大きなシダ", fire_charge: "ファイヤーチャージ", frog_spawn: "カエルの卵", frosted_ice: "氷霜", ghast_tear: "ガストの涙",
  gilded_blackstone: "金箔入りのブラックストーン", glistering_melon_slice: "きらめくスイカの薄切り", glow_lichen: "ヒカリゴケ", glowstone_dust: "グロウストーンダスト", goat_horn: "ヤギの角笛",
  gold_block: "金ブロック", gold_ore: "金鉱石", golden_dandelion: "黄金のタンポポ", grass_path: "土の道", hanging_roots: "垂れ下がる根", hardened_clay: "テラコッタ", heart_of_the_sea: "海のハート",
  heavy_core: "ヘビーコア", heavy_weighted_pressure_plate: "重量感圧板(重)", light_weighted_pressure_plate: "重量感圧板(軽)", honeycomb_block: "ハニカムブロック", ice: "氷", icicle: "つらら",
  iron_door: "鉄のドア", iron_trapdoor: "鉄のトラップドア", iron_ore: "鉄鉱石", lapis_block: "ラピスラズリブロック", lapis_ore: "ラピスラズリ鉱石",
  large_amethyst_bud: "大きなアメジストの芽", medium_amethyst_bud: "中くらいのアメジストの芽", small_amethyst_bud: "小さなアメジストの芽", leaf_litter: "落ち葉", leather_horse_armor: "革の馬鎧",
  lodestone: "ロードストーン", lodestone_compass: "ロードストーンコンパス", magma: "マグマブロック", magma_cream: "マグマクリーム", muddy_mangrove_roots: "泥だらけのマングローブの根", mushroom_stem: "キノコの柄",
  brown_mushroom_block: "茶色のキノコブロック", red_mushroom_block: "赤色のキノコブロック", nautilus_shell: "オウムガイの殻", nether_brick: "ネザーレンガ", netherbrick: "ネザーレンガ(アイテム)",
  nether_bricks: "ネザーレンガ", nether_brick_fence: "ネザーレンガのフェンス", nether_gold_ore: "ネザー金鉱石", nether_sprouts: "ネザースプラウト", nether_star: "ネザースター", nether_wart_block: "ネザーウォートブロック",
  netherite_block: "ネザライトブロック", netherite_ingot: "ネザライトインゴット", netherite_scrap: "ネザライトの欠片", netherite_upgrade_smithing_template: "ネザライトのアップグレードの鍛冶型",
  normal_stone_slab: "石のハーフブロック", normal_stone_stairs: "石の階段", ochre_froglight: "オーカーのフロッグライト", pearlescent_froglight: "パールのフロッグライト", verdant_froglight: "緑のフロッグライト",
  ominous_bottle: "不吉な瓶", ominous_trial_key: "不吉な試練の鍵", trial_key: "試練の鍵", packed_ice: "氷塊", packed_mud: "圧縮された泥", painting: "絵画", pale_hanging_moss: "ペールの垂れ下がる苔",
  pale_moss_block: "ペールモスブロック", pale_moss_carpet: "ペールモスカーペット", petrified_oak_slab: "石化したオークのハーフブロック", pitcher_plant: "ピッチャープラント", pitcher_pod: "ピッチャーポッド",
  podzol: "ポドゾル", poisonous_potato: "青くなったジャガイモ", polished_basalt: "磨かれた玄武岩", smooth_basalt: "滑らかな玄武岩", polished_tuff: "磨かれた凝灰岩", prismarine: "プリズマリン",
  prismarine_bricks: "プリズマリンレンガ", prismarine_crystals: "プリズマリンクリスタル", prismarine_shard: "プリズマリンの欠片", purpur_block: "プルプァブロック", purpur_pillar: "プルプァの柱", purpur_slab: "プルプァのハーフブロック", purpur_stairs: "プルプァの階段",
  quartz_block: "クォーツブロック", quartz_bricks: "クォーツレンガ", quartz_ore: "ネザークォーツ鉱石", quartz_pillar: "クォーツの柱", quartz_slab: "クォーツのハーフブロック", quartz_stairs: "クォーツの階段",
  raw_copper_block: "生の銅ブロック", raw_gold_block: "生の金ブロック", raw_iron_block: "生の鉄ブロック", recovery_compass: "回復コンパス", redstone_block: "レッドストーンブロック", redstone_ore: "レッドストーン鉱石",
  resin_block: "樹脂ブロック", resin_brick: "樹脂レンガ", resin_bricks: "樹脂レンガ(ブロック)", chiseled_resin_bricks: "模様入りの樹脂レンガ", respawn_anchor: "リスポーンアンカー",
  sandstone: "砂岩", cut_sandstone: "切り込み入りの砂岩", chiseled_sandstone: "模様入りの砂岩", smooth_sandstone: "滑らかな砂岩", red_sandstone: "赤い砂岩", cut_red_sandstone: "切り込み入りの赤い砂岩",
  chiseled_red_sandstone: "模様入りの赤い砂岩", smooth_red_sandstone: "滑らかな赤い砂岩", sculk: "スカルク", sculk_catalyst: "スカルクカタリスト", sculk_sensor: "スカルクセンサー", sculk_shrieker: "スカルクシュリーカー", sculk_vein: "スカルクの脈",
  sea_lantern: "シーランタン", seagrass: "海草", shelf_mushroom: "棚キノコ", shroomlight: "キノコライト", shulker_shell: "シュルカーの殻", silver_glazed_terracotta: "薄灰色の彩釉テラコッタ",
  smooth_quartz: "滑らかなクォーツブロック", smooth_stone: "滑らかな石", smooth_stone_slab: "滑らかな石のハーフブロック", snow: "雪ブロック", snow_layer: "雪", snowball: "雪玉",
  soul_campfire: "魂のたき火", soul_lantern: "魂のランタン", soul_soil: "ソウルソイル", soul_torch: "魂の松明", sponge: "スポンジ", wet_sponge: "濡れたスポンジ", stone_button: "石のボタン", stone_pressure_plate: "石の感圧板",
  stripped_acacia_wood: "樹皮を剥いだアカシアの木", suspicious_gravel: "怪しい砂利", suspicious_sand: "怪しい砂", suspicious_stew: "怪しげなシチュー", target: "ターゲット", tinted_glass: "遮光ガラス",
  torchflower: "トーチフラワー", torchflower_seeds: "トーチフラワーの種", totem_of_undying: "不死のトーテム", trapdoor: "オークのトラップドア", trident: "トライデント", turtle_egg: "カメの卵", sniffer_egg: "スニッファーの卵",
  turtle_scute: "カメの甲羅", twisting_vines: "ねじれたツタ", weeping_vines: "しだれツタ", vine: "ツタ", waterlily: "スイレンの葉", wind_charge: "ウィンドチャージ", wither_rose: "ウィザーローズ",
  wooden_door: "オークのドア", wooden_pressure_plate: "オークの感圧板", writable_book: "本と羽根ペン", web: "クモの巣", tall_grass: "背の高い草", short_dry_grass: "乾いた短い草", tall_dry_grass: "乾いた背の高い草",
  magma_block: "マグマブロック", infested_stone: "虫食い石", sulfur: "硫黄", potent_sulfur: "濃い硫黄", cinnabar: "辰砂", fence_gate: "オークのフェンスゲート",
  polished_blackstone_button: "磨かれたブラックストーンのボタン", polished_blackstone_pressure_plate: "磨かれたブラックストーンの感圧板", chiseled_polished_blackstone: "模様入りの磨かれたブラックストーン",
  chiseled_deepslate: "模様入りの深層岩", chiseled_nether_bricks: "模様入りのネザーレンガ", chiseled_quartz_block: "模様入りのクォーツブロック", chiseled_tuff: "模様入りの凝灰岩", chiseled_tuff_bricks: "模様入りの凝灰岩レンガ",
  chiseled_cinnabar: "模様入りの辰砂", chiseled_sulfur: "模様入りの硫黄", polished_cinnabar: "磨かれた辰砂", polished_sulfur: "磨かれた硫黄", cinnabar_bricks: "辰砂レンガ", sulfur_bricks: "硫黄レンガ",
  tuff_bricks: "凝灰岩レンガ", sunflower: "ヒマワリ", enchanted_book: "エンチャントの本", filled_map: "地図", empty_map: "空の地図", potion: "ポーション", splash_potion: "スプラッシュポーション", lingering_potion: "残留ポーション",
  blackstone: "ブラックストーン", tuff: "凝灰岩", calcite: "方解石", budding_amethyst: "芽生えのアメジスト", melon_block: "スイカ", red_nether_brick: "赤いネザーレンガ", red_shrub: "赤い低木",
  warped_fungus_on_a_stick: "歪んだキノコ付きの棒", sniffer_egg: "スニッファーの卵",
  firework_rocket: "ロケット花火", firework_star: "花火の星", banner: "旗", white_dye: "白色の染料", reeds: "サトウキビ", straw_bed: "わらのベッド"
};
// 名前の末尾の語 → 親になる品(階段・ハーフブロック・壁の名前を「親の名前+の階段」で作る)
export const FAMILY_BASE_ALIASES = { cobbled_deepslate: "cobbled_deepslate", blackstone: "blackstone", prismarine_brick: "prismarine_bricks", end_stone_brick: "end_bricks", end_brick: "end_bricks", nether_brick: "nether_brick", tuff_brick: "tuff_bricks", cinnabar_brick: "cinnabar_bricks", sulfur_brick: "sulfur_bricks", resin_brick: "resin_bricks", polished_tuff: "polished_tuff" };
