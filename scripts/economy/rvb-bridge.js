// 村・不動産との橋。
// 村・不動産は同じパックの中にあるので、ハンドシェイクも版数確認も動的プロパティの受け渡しもない。
// 村・不動産は「不動産(scripts/estates/)」と「村(scripts/villages/)」の2つに分かれていて、scripts/common/start.js が起動時に
// setRvbProvider で次の2組を渡す。BMH 全体はこれを見に来る。
//   villages.list()                村の一覧(id, dim, bell, bells, placed, stock, stockDay, ...)
//   villages.take(村ID, {品: 数})   村の倉庫から引き出す → { ok, taken, reason }
//   estates.list()                 不動産の一覧(customId, tag, buildFailed, status, ...)
//   estates.catalog()              会社用建物の素材表({ cv, buildings })
//   estates.buildCompany(req, cb)  会社施設の建築(素材は取らない)。req: { id, at:[x,y,z], dim?, rot?, tag? }。結果は cb({ ok, reason?, estate?, id, core?, tag })
// 検算(Node)では、偽の provider を渡して本物の代わりにする。渡されていなければ「提供元なし」として何もしない。
let provider = null;
export const setRvbProvider = (p) => { provider = p; };
export const rvbApi = () => provider;
export const rvbPresent = () => provider !== null;

// 鐘のコアに対応する村(同じ次元で、鐘が近い村)。無ければ undefined。
export function matchVillage(core, villages) {
  return (villages ?? []).find((v) => v.placed && v.dim === core.dimId && (v.bells ?? [v.bell]).some((b) => b && Math.abs(b[0] - core.x) <= 8 && Math.abs(b[2] - core.z) <= 8 && Math.abs(b[1] - core.y) <= 16));
}
// この村の生産は 村側(村人が倉庫に納める)が担当しているか。提供元があって、倉庫が建っている村だけ true。
// true の村では、BMH の職業ブロックによる加工と、その原料の買い付け・クエストは止める(二重計上しない)。
export function rvbProduces(core) {
  if (!provider || core?.kind !== "village") return false;
  try { return !!matchVillage(core, provider.villages.list()); } catch { return false; }
}
