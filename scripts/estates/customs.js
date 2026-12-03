// 制作物の回転と素材の集計 (純関数。サーバ API には触らない)。
// 建物のデータ本体は scripts/data/customs/ (1建物=1ファイル、一覧は index.js)。
// 配置と素材の支払いは estates/estates.js と economy/ 側。
function rotPoint(x, z, w, d, rot) {
    switch (rot & 3) {
        case 1: return [d - 1 - z, x];
        case 2: return [w - 1 - x, d - 1 - z];
        case 3: return [z, w - 1 - x];
        default: return [x, z];
    }
}
const rotDims = (w, d, rot) => (rot % 2 === 1 ? [d, w] : [w, d]);
function rotVec(x, z, rot) {
    switch (rot & 3) {
        case 1: return [-z, x];
        case 2: return [-x, -z];
        case 3: return [z, -x];
        default: return [x, z];
    }
}
const CARDINALS = ["north", "east", "south", "west"];
function rotCardinal(c, rot) {
    const i = CARDINALS.indexOf(c);
    return i < 0 ? c : CARDINALS[(i + (rot & 3)) % 4];
}
// 制作物のブロックステートを時計回りに 90 度ずつ回す。回転で変わらないものはそのまま。
const WEIRDO_CW = [2, 3, 1, 0]; // 階段 weirdo_direction: 0=東 1=西 2=南 3=北 → 東→南→西→北
const FACING_CW = [0, 1, 5, 4, 2, 3]; // facing_direction: 0=下 1=上 2=北 3=南 4=西 5=東 → 北→東→南→西→北 (v041 で表の誤りを修正)
function rotStatesOnce(states, name) {
    const s = { ...states };
    const isTrapdoor = typeof name === "string" && name.endsWith("_trapdoor");
    if (typeof s.weirdo_direction === "number") s.weirdo_direction = WEIRDO_CW[s.weirdo_direction] ?? s.weirdo_direction;
    if (typeof s.facing_direction === "number") s.facing_direction = FACING_CW[s.facing_direction] ?? s.facing_direction;
    if (typeof s["minecraft:facing_direction"] === "string") s["minecraft:facing_direction"] = rotCardinal(s["minecraft:facing_direction"], 1); // オブザーバー等 (v041)
    if (s.pillar_axis === "x") s.pillar_axis = "z"; else if (s.pillar_axis === "z") s.pillar_axis = "x"; // 原木の軸 (v041)
    if (typeof s.direction === "number") {
        // トラップドアだけ並びが違う: 0=東 1=西 2=南 3=北 (階段と同じ)。それ以外 (ドア・ベッド等) は 0=南 1=西 2=北 3=東 の時計回り順 (v044)
        if (isTrapdoor) s.direction = WEIRDO_CW[s.direction] ?? s.direction;
        else s.direction = (s.direction + 1) % 4;
    }
    if (typeof s["minecraft:cardinal_direction"] === "string") s["minecraft:cardinal_direction"] = rotCardinal(s["minecraft:cardinal_direction"], 1);
    if (typeof s.torch_facing_direction === "string") s.torch_facing_direction = rotCardinal(s.torch_facing_direction, 1);
    if (typeof s.ground_sign_direction === "number") s.ground_sign_direction = (s.ground_sign_direction + 4) % 16;
    const conn = (prefix) => {
        const n = s[prefix + "north"], e = s[prefix + "east"], so = s[prefix + "south"], w = s[prefix + "west"];
        if (n === undefined && e === undefined && so === undefined && w === undefined) return;
        if (n !== undefined) s[prefix + "east"] = n;
        if (e !== undefined) s[prefix + "south"] = e;
        if (so !== undefined) s[prefix + "west"] = so;
        if (w !== undefined) s[prefix + "north"] = w;
    };
    conn("minecraft:connection_");
    conn("wall_connection_type_");
    return s;
}
function rotStates(states, rot, name) {
    let s = states || {};
    for (let i = 0; i < (rot & 3); i++) s = rotStatesOnce(s, name);
    return s;
}
// 制作物エントリの回転コピーを作る (層・パレット・extras のアンカーを回す)。rot=0 なら元のまま。
function rotateCustomEntry(c, rot) {
    rot &= 3;
    if (!rot) return c;
    const [w2, d2] = rotDims(c.w, c.d, rot);
    const palette = {};
    for (const [sym, [name, states]] of Object.entries(c.palette)) palette[sym] = [name, rotStates(states, rot, name)];
    const layers = c.layers.map((rows) => {
        const out = Array.from({ length: d2 }, () => new Array(w2).fill("."));
        for (let z = 0; z < rows.length; z++) for (let x = 0; x < rows[z].length; x++) {
            const ch = rows[z][x];
            if (ch === ".") continue;
            const [nx, nz] = rotPoint(x, z, c.w, c.d, rot);
            out[nz][nx] = ch;
        }
        return out.map((r) => r.join(""));
    });
    const extras = (c.extras || []).map(([name, x, y, z, ew, ed]) => {
        if (!ew || !ed) return [name, x, y, z, ew, ed, rot];
        const corners = [[x, z], [x + ew - 1, z], [x, z + ed - 1], [x + ew - 1, z + ed - 1]].map(([cx, cz]) => rotPoint(cx, cz, c.w, c.d, rot));
        const nx = Math.min(...corners.map((p) => p[0])), nz = Math.min(...corners.map((p) => p[1]));
        return [name, nx, y, nz, ew, ed, rot];
    });
    const dry = (c.dry || []).map(([x, y, z]) => { const [nx, nz] = rotPoint(x, z, c.w, c.d, rot); return [nx, y, nz]; });
    const wet = c.wet ? c.wet.map(([x, y, z]) => { const [nx, nz] = rotPoint(x, z, c.w, c.d, rot); return [nx, y, nz]; }) : undefined; // v047
    return { ...c, w: w2, d: d2, palette, layers, extras, dry, ...(wet ? { wet } : {}) };
}


import { CUSTOMS } from "../data/customs/index.js";
export { CUSTOMS };

// 必要素材 = 建物を構成するブロックの集計 (extras の中身は含まない)
export function materialsOf(entry) {
    const tally = {};
    for (const rows of entry.layers) for (const row of rows) for (const ch of row) {
        if (ch === '.') continue;
        const p = entry.palette[ch];
        if (p) tally[p[0]] = (tally[p[0]] || 0) + 1;
    }
    return tally;
}
export { rotateCustomEntry, rotPoint, rotVec, rotCardinal, rotDims };
