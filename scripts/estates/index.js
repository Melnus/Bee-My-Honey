// estates/index.js — 不動産まわりの入口(BMH 全体が economy/rvb-bridge.js 経由で呼ぶ)
//   getEstates()  登録された建物の一覧(customId, tag=会社ID, status, buildFailed, ...)
//   companyBuildRequest(req, cb)  会社施設の建築(関数呼び出し。結果はコールバック)
//   getCatalog()  会社用建物の素材表({ v, cv, buildings })
export { getEstates, companyBuildRequest } from "./estates.js";
export { getCatalog } from "./catalog.js";
