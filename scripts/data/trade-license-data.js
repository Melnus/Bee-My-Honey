// ==========================================
// 職能ライセンス / Trade Licenses  (HRMHRM Partners HLD)
// ------------------------------------------
// ライセンスセンターで、職業ごとの試験(10問)を受けて、8問以上正解すると取得できる。
// 取得すると、その職業の専用クエストが毎日掲示に出て、報酬が上がる(政策 trade_license_reward_mult)。
// 問題は data/trade-quiz-data.js。ここは、職業の名前と、専用クエストの納品物。
// 専用クエストの報酬の土台 = (手間賃 TRADE_BASE_WAGE + 納品物の基準価格 × 数 × TRADE_GOODS_RATE) × 報酬倍率
// ==========================================
export const TRADE_PASS_SCORE = 8;   // 合格に必要な正解数
export const TRADE_QUIZ_SIZE = 10;   // 出題数
export const TRADE_BASE_WAGE = 10;   // 手間賃(資格なしの求人と同じ)
export const TRADE_GOODS_RATE = 0.5; // 納品物の基準価格のうち、報酬に足す割合

export const TRADE_LICENSES = [
  { key: "beekeeper", name: { ja: "養蜂家", en: "Beekeeper" }, desc: { ja: "ミツバチ・巣箱・ハチミツ", en: "Bees, hives and honey" },
    jobs: [
      { key: "honey_run", name: { ja: "ハチミツの納品", en: "Honey Delivery" }, itemId: "minecraft:honey_bottle", countMin: 6, countMax: 12 },
      { key: "comb_run", name: { ja: "ハニカムの納品", en: "Honeycomb Delivery" }, itemId: "minecraft:honeycomb", countMin: 8, countMax: 16 }
    ] },
  { key: "dairy", name: { ja: "酪農", en: "Dairy & Livestock" }, desc: { ja: "牛・豚・ニワトリ", en: "Cows, pigs and chickens" },
    jobs: [
      { key: "egg_run", name: { ja: "卵の出荷", en: "Egg Shipment" }, itemId: "minecraft:egg", countMin: 16, countMax: 32 },
      { key: "pork_run", name: { ja: "豚肉の出荷", en: "Pork Shipment" }, itemId: "minecraft:porkchop", countMin: 12, countMax: 24 },
      { key: "beef_run", name: { ja: "牛肉の出荷", en: "Beef Shipment" }, itemId: "minecraft:beef", countMin: 12, countMax: 24 }
    ] },
  { key: "farmer", name: { ja: "農家", en: "Farmer" }, desc: { ja: "作物の栽培", en: "Growing crops" },
    jobs: [
      { key: "wheat_run", name: { ja: "小麦の出荷", en: "Wheat Shipment" }, itemId: "minecraft:wheat", countMin: 24, countMax: 48 },
      { key: "carrot_run", name: { ja: "ニンジンの出荷", en: "Carrot Shipment" }, itemId: "minecraft:carrot", countMin: 24, countMax: 48 },
      { key: "potato_run", name: { ja: "ジャガイモの出荷", en: "Potato Shipment" }, itemId: "minecraft:potato", countMin: 24, countMax: 48 }
    ] },
  { key: "woodworker", name: { ja: "木工職人", en: "Woodworker" }, desc: { ja: "原木・板材・木の加工", en: "Logs, planks and carpentry" },
    jobs: [
      { key: "log_run", name: { ja: "原木の納品", en: "Log Delivery" }, itemId: "minecraft:oak_log", countMin: 24, countMax: 48 },
      { key: "plank_run", name: { ja: "板材の納品", en: "Plank Delivery" }, itemId: "minecraft:oak_planks", countMin: 48, countMax: 96 }
    ] },
  { key: "armorer", name: { ja: "鎧鍛冶", en: "Armorer" }, desc: { ja: "防具・溶鉱炉", en: "Armor and the blast furnace" },
    jobs: [
      { key: "iron_run", name: { ja: "鉄インゴットの納品", en: "Iron Ingot Delivery" }, itemId: "minecraft:iron_ingot", countMin: 12, countMax: 24 }
    ] },
  { key: "fisherman", name: { ja: "漁師", en: "Fisherman" }, desc: { ja: "釣りと魚", en: "Fishing" },
    jobs: [
      { key: "cod_run", name: { ja: "鱈の水揚げ", en: "Cod Catch" }, itemId: "minecraft:cod", countMin: 16, countMax: 32 },
      { key: "salmon_run", name: { ja: "鮭の水揚げ", en: "Salmon Catch" }, itemId: "minecraft:salmon", countMin: 16, countMax: 32 }
    ] },
  { key: "fletcher", name: { ja: "矢師", en: "Fletcher" }, desc: { ja: "矢・弓・クロスボウ", en: "Arrows, bows and crossbows" },
    jobs: [
      { key: "arrow_run", name: { ja: "矢の納品", en: "Arrow Delivery" }, itemId: "minecraft:arrow", countMin: 32, countMax: 64 },
      { key: "feather_run", name: { ja: "羽根の納品", en: "Feather Delivery" }, itemId: "minecraft:feather", countMin: 16, countMax: 32 }
    ] },
  { key: "shepherd", name: { ja: "羊飼い", en: "Shepherd" }, desc: { ja: "羊と羊毛", en: "Sheep and wool" },
    jobs: [
      { key: "wool_run", name: { ja: "羊毛の納品", en: "Wool Delivery" }, itemId: "minecraft:white_wool", countMin: 16, countMax: 32 },
      { key: "mutton_run", name: { ja: "羊肉の出荷", en: "Mutton Shipment" }, itemId: "minecraft:mutton", countMin: 12, countMax: 24 }
    ] },
  { key: "mason", name: { ja: "石工", en: "Mason" }, desc: { ja: "石・鉱石・採掘", en: "Stone, ore and mining" },
    jobs: [
      { key: "brick_run", name: { ja: "石レンガの納品", en: "Stone Brick Delivery" }, itemId: "minecraft:stone_bricks", countMin: 24, countMax: 48 },
      { key: "stone_run", name: { ja: "石の納品", en: "Stone Delivery" }, itemId: "minecraft:stone", countMin: 32, countMax: 64 }
    ] },
  { key: "cartographer", name: { ja: "製図家", en: "Cartographer" }, desc: { ja: "地図・紙・コンパス", en: "Maps, paper and compasses" },
    jobs: [
      { key: "paper_run", name: { ja: "紙の納品", en: "Paper Delivery" }, itemId: "minecraft:paper", countMin: 24, countMax: 48 }
    ] },
  { key: "librarian", name: { ja: "司書", en: "Librarian" }, desc: { ja: "本・本棚・エンチャント", en: "Books, shelves and enchanting" },
    jobs: [
      { key: "book_run", name: { ja: "本の納品", en: "Book Delivery" }, itemId: "minecraft:book", countMin: 6, countMax: 12 },
      { key: "shelf_run", name: { ja: "本棚の納品", en: "Bookshelf Delivery" }, itemId: "minecraft:bookshelf", countMin: 2, countMax: 4 }
    ] },
  { key: "cleric", name: { ja: "聖職者", en: "Cleric" }, desc: { ja: "ポーションの醸造", en: "Brewing potions" },
    jobs: [
      { key: "wart_run", name: { ja: "ネザーウォートの納品", en: "Nether Wart Delivery" }, itemId: "minecraft:nether_wart", countMin: 16, countMax: 32 },
      { key: "redstone_run", name: { ja: "レッドストーンの納品", en: "Redstone Delivery" }, itemId: "minecraft:redstone", countMin: 16, countMax: 32 }
    ] },
  { key: "leatherworker", name: { ja: "革細工師", en: "Leatherworker" }, desc: { ja: "革と革製品", en: "Leather goods" },
    jobs: [
      { key: "leather_run", name: { ja: "革の納品", en: "Leather Delivery" }, itemId: "minecraft:leather", countMin: 12, countMax: 24 },
      { key: "hide_run", name: { ja: "ウサギの皮の納品", en: "Rabbit Hide Delivery" }, itemId: "minecraft:rabbit_hide", countMin: 8, countMax: 16 }
    ] },
  { key: "weaponsmith", name: { ja: "武器鍛冶", en: "Weaponsmith" }, desc: { ja: "剣・斧・砥石", en: "Swords, axes and the grindstone" },
    jobs: [
      { key: "sword_run", name: { ja: "鉄の剣の納品", en: "Iron Sword Delivery" }, itemId: "minecraft:iron_sword", countMin: 2, countMax: 4 },
      { key: "axe_run", name: { ja: "鉄の斧の納品", en: "Iron Axe Delivery" }, itemId: "minecraft:iron_axe", countMin: 2, countMax: 4 }
    ] },
  { key: "toolsmith", name: { ja: "道具鍛冶", en: "Toolsmith" }, desc: { ja: "つるはし・シャベル・鍛冶台", en: "Pickaxes, shovels and the smithing table" },
    jobs: [
      { key: "pick_run", name: { ja: "鉄のつるはしの納品", en: "Iron Pickaxe Delivery" }, itemId: "minecraft:iron_pickaxe", countMin: 2, countMax: 4 },
      { key: "shovel_run", name: { ja: "鉄のシャベルの納品", en: "Iron Shovel Delivery" }, itemId: "minecraft:iron_shovel", countMin: 3, countMax: 6 }
    ] }
];
export const TRADE_BY_KEY = Object.fromEntries(TRADE_LICENSES.map((t) => [t.key, t]));
export const TRADE_CATEGORY_PREFIX = "trade:";
export const tradeCategory = (key) => TRADE_CATEGORY_PREFIX + key;
export const isTradeCategory = (c) => typeof c === "string" && c.startsWith(TRADE_CATEGORY_PREFIX);
