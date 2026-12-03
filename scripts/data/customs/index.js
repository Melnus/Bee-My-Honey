// 制作物データの一覧。建物を足す時は、このフォルダに1ファイル作ってここに1行足す。
// 並びは建築メニューの並び (旧 customs.js の CUSTOMS と同じ)。
import birch_lodge from "./birch_lodge.js";
import bell from "./bell.js";
import mine from "./mine.js";
import port from "./port.js";
import warehouse from "./warehouse.js";
import woodshop from "./woodshop.js";
import greenhouse from "./greenhouse.js";
import datacenter from "./datacenter.js";

export const CUSTOMS = [
  birch_lodge,
  bell,
  mine,
  port,
  warehouse,
  woodshop,
  greenhouse,
  datacenter,
];
