// villages/bell-search.js — 鐘を探す順番の取り決め(外部依存なし。検算など、ゲームの外でも読み込める)
// 元の探索は「近い輪(r) → dx → dz → 高い方(y)から」の順に1ブロックずつ読み、最初に見つけた鐘を返していた。
// 範囲検索で鐘の位置を全部集めたあとも、同じ鐘を選べるようにここで決める。

// 位置の一覧から、元の探索順で一番先に見つかるはずだった鐘を返す(無ければ null)。
export function nearestBell(locs, cx, cz) {
    let best = null, bk = null;
    for (const loc of locs) {
        const dx = loc.x - cx, dz = loc.z - cz;
        const r = Math.max(Math.abs(dx), Math.abs(dz));
        if (!bk || r < bk[0] || (r === bk[0] && (dx < bk[1] || (dx === bk[1] && (dz < bk[2] || (dz === bk[2] && -loc.y < bk[3])))))) {
            bk = [r, dx, dz, -loc.y]; best = { x: loc.x, y: loc.y, z: loc.z };
        }
    }
    return best;
}

// 元の1ブロックずつの探索(予備と、検算の基準)。isBell(x, y, z) が真なら鐘。
export function scanFirstBell(isBell, cx, cy, cz, radius = 24) {
    for (let r = 0; r <= radius; r++) {
        for (let dx = -r; dx <= r; dx++) {
            for (let dz = -r; dz <= r; dz++) {
                if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue;
                const x = cx + dx, z = cz + dz;
                for (let y = cy + 10; y >= cy - 10; y--) if (isBell(x, y, z)) return { x, y, z };
            }
        }
    }
    return null;
}
