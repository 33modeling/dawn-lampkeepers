// 판 셋의 땅. 여기서는 숫자만 만든다(그리기는 art.js, 규칙은 logic.js).
// 한 칸은 16점, 한 판은 72×72칸이다. 길·물·다리·갈대·나무·바위·석등·장치의 자리를 그리듯 놓는다.
export const T = 16;
export const N = 72;
export const SIZE = N * T;

// 땅 재료. 번호가 클수록 위에 덮인다
export const G = { GRASS: 0, DEEP: 1, FIELD: 2, SOIL: 3, SAND: 4, STONE: 5, MOSS: 6, WATER: 7, PLANK: 8 };
// 막힘: 0 걸을 수 있음, 1 나무·바위·집(모두 막고 적의 탄도 막는다), 2 물(걷는 것만 막는다)
export const FREE = 0, WALL = 1, WET = 2;

export function hash(a, b, c = 0) { let h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) + Math.imul(c | 0, 1274126177)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
// 부드러운 잡음(0~1)
export function noise(x, y, s = 0) {
  const X = Math.floor(x), Y = Math.floor(y), u = x - X, v = y - Y, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
  return (hash(X, Y, s) * (1 - a) + hash(X + 1, Y, s) * a) * (1 - b) + (hash(X, Y + 1, s) * (1 - a) + hash(X + 1, Y + 1, s) * a) * b;
}

// 물건: [가로 칸, 세로 칸]. 그림이 차지하는 칸을 모두 막아 뒤에 숨는 적이 없다
export const PROP = {
  tree: [2, 2], trees: [4, 3], pine: [2, 2], pines: [4, 3], dead: [2, 2], deads: [4, 3], rock: [2, 2], rocks: [4, 3], boulder: [2, 2], boulder2: [2, 2],
  house: [4, 3], house2: [4, 3], hall: [4, 3], hut: [3, 2], cart: [2, 2], cart2: [2, 2], boat: [2, 1], bigstump: [2, 2], stump: [1, 1], stone1: [1, 1], stone2: [1, 1], bush: [1, 1], fern: [1, 1], bloom: [2, 2],
  buddha: [2, 2], bear: [2, 3], toad: [2, 2], golem: [2, 2], barrel: [1, 2], boxes: [2, 1], jar: [1, 1], pillar: [1, 3], sign: [3, 1], fenceH: [1, 1], fenceL: [1, 1], fenceR: [1, 1], belfry: [5, 4], gate: [3, 2],
};

function builder(id, seed, base) {
  const ground = new Uint8Array(N * N).fill(base), solid = new Uint8Array(N * N), keep = new Uint8Array(N * N), props = [], decals = [], reeds = [], lamps = [], devices = [];
  const at = (c, r) => r * N + c, ok = (c, r) => c >= 0 && r >= 0 && c < N && r < N;
  const m = {
    id, seed, ground, solid, props, decals, reeds, lamps, devices, start: null,
    set(c, r, g) { if (ok(c, r)) { ground[at(c, r)] = g; solid[at(c, r)] = g === G.WATER ? WET : FREE; } },
    // 울퉁불퉁한 덩어리
    blob(cx, cy, rx, ry, g, rough = 0.28) { for (let r = Math.floor(cy - ry * 1.4); r <= cy + ry * 1.4; r++) for (let c = Math.floor(cx - rx * 1.4); c <= cx + rx * 1.4; c++) { const d = Math.hypot((c - cx) / rx, (r - cy) / ry); if (d + (noise(c / 3.2, r / 3.2, seed) - 0.5) * 2 * rough < 1) m.set(c, r, g); } },
    // 꺾인 선을 따라 폭 w 칸
    line(pts, w, g, only) { for (let i = 0; i + 1 < pts.length; i++) { const [ax, ay] = pts[i], [bx, by] = pts[i + 1], n = Math.ceil(Math.hypot(bx - ax, by - ay) * 3); for (let k = 0; k <= n; k++) { const x = ax + ((bx - ax) * k) / n, y = ay + ((by - ay) * k) / n; for (let r = Math.floor(y - w / 2 + 0.5); r < y + w / 2; r++) for (let c = Math.floor(x - w / 2 + 0.5); c < x + w / 2; c++) if (ok(c, r) && (only == null || only(ground[at(c, r)]))) { m.set(c, r, g); keep[at(c, r)] = 1; } } } },
    rect(c, r, w, h, g) { for (let y = r; y < r + h; y++) for (let x = c; x < c + w; x++) { m.set(x, y, g); if (ok(x, y)) keep[at(x, y)] = 1; } },
    guard(c, r, d) { for (let y = r - d; y <= r + d; y++) for (let x = c - d; x <= c + d; x++) if (ok(x, y)) keep[at(x, y)] = 1; },
    fits(k, c, r, pad = 0) { const [w, h] = PROP[k]; for (let y = r - pad; y < r + h + pad; y++) for (let x = c - pad; x < c + w + pad; x++) if (!ok(x, y) || solid[at(x, y)] || (keep[at(x, y)] && y >= r && x >= c && y < r + h && x < c + w)) return false; return true; },
    // 왼쪽 위 칸(c, r)에 물건을 놓는다
    put(k, c, r, soft) { const [w, h] = PROP[k]; if (soft && !m.fits(k, c, r)) return false; props.push({ k, c, r, w, h }); for (let y = r; y < r + h; y++) for (let x = c; x < c + w; x++) if (ok(x, y)) solid[at(x, y)] = WALL; return true; },
    lamp(c, r) { lamps.push({ x: c * T + 8, y: r * T + 12 }); m.guard(c, r, 2); solid[at(c, r)] = WALL; },
    device(kind, c, r) { devices.push({ kind, x: (c + PROP[kind][0] / 2) * T, y: (r + PROP[kind][1]) * T - 4, c, r }); m.guard(c + 1, r + 1, 3); m.put(kind, c, r); },
    // 잡음이 짙은 곳에 갈대를 심는다
    field(cx, cy, rx, ry) { for (let r = Math.floor(cy - ry); r <= cy + ry; r++) for (let c = Math.floor(cx - rx); c <= cx + rx; c++) { if (!ok(c, r) || solid[at(c, r)] || keep[at(c, r)] || ground[at(c, r)] >= G.SOIL) continue; if (Math.hypot((c - cx) / rx, (r - cy) / ry) + (noise(c / 2.4, r / 2.4, seed + 5) - 0.5) * 0.7 < 1) { ground[at(c, r)] = G.FIELD; keep[at(c, r)] = 1; reeds.push({ x: c * T + 8 + Math.round((hash(c, r, seed + 1) - 0.5) * 7), y: r * T + 14 + Math.round((hash(c, r, seed + 2) - 0.5) * 4), c, r, s: Math.floor(hash(c, r, seed + 3) * 4) }); } } },
    // 가장자리 숲: 안으로 들어갈수록 성기다
    rim(big, small, deep = 4) {
      for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) { const d = Math.min(c, r, N - 1 - c, N - 1 - r); if (d < 2 && ground[at(c, r)] !== G.WATER) solid[at(c, r)] = WALL; }
      const list = []; for (let r = -1; r < N; r++) for (let c = -1; c < N; c++) { const d = Math.min(c, r, N - 2 - c, N - 2 - r); if (d < deep + noise(c / 5, r / 5, seed + 9) * 5) list.push([hash(c, r, seed + 11), c, r]); }
      list.sort((a, b) => a[0] - b[0]); const used = new Uint8Array(N * N);
      const room = (k, c, r) => { const [w, h] = PROP[k]; for (let y = r; y < r + h; y++) for (let x = c; x < c + w; x++) { if (!ok(x, y)) continue; const i = at(x, y); if (used[i] || keep[i] || ground[i] >= G.SOIL || (solid[i] && Math.min(x, y, N - 1 - x, N - 1 - y) >= 2)) return false; } return true; };
      for (const set of [big, small]) for (const [q, c, r] of list) { const k = set[Math.floor(hash(c, r, seed + 13) * set.length)]; if (!room(k, c, r)) continue; const [w, h] = PROP[k]; props.push({ k, c, r, w, h }); for (let y = r; y < r + h; y++) for (let x = c; x < c + w; x++) if (ok(x, y)) { used[at(x, y)] = 1; solid[at(x, y)] = WALL; } if (q < 0) break; }
      // 화면이 끝을 조금 넘어 보여 주므로 바깥에도 숲을 채운다(왼쪽·오른쪽·위 6칸, 아래 10칸)
      const W = N + 24, far = new Uint8Array(W * (N + 24)), key = (x, y) => (y + 10) * W + x + 10, edge = (v) => Math.max(0, Math.min(N - 1, v)), out = [];
      for (const p of props) for (let y = p.r; y < p.r + p.h; y++) for (let x = p.c; x < p.c + p.w; x++) if (x > -10 && y > -10) far[key(x, y)] = 1;
      for (let r = -6; r < N + 10; r++) for (let c = -6; c < N + 6; c++) if (c < 0 || r < 0 || c >= N - 1 || r >= N - 1) out.push([hash(c, r, seed + 15), c, r]); out.sort((a, b) => a[0] - b[0]);
      const clear = (k, c, r) => { const [w, h] = PROP[k]; for (let y = r; y < r + h; y++) for (let x = c; x < c + w; x++) if (far[key(x, y)] || ground[at(edge(x), edge(y))] >= G.SOIL || (ok(x, y) && (keep[at(x, y)] || !solid[at(x, y)]))) return false; return true; };
      for (const set of [big, small]) for (const [, c, r] of out) { const k = set[Math.floor(hash(c, r, seed + 17) * set.length)]; if (!clear(k, c, r)) continue; const [w, h] = PROP[k]; props.push({ k, c, r, w, h }); for (let y = r; y < r + h; y++) for (let x = c; x < c + w; x++) far[key(x, y)] = 1; }
    },
    // 안쪽에 드문드문 놓기. 서로 pad 칸 띄워 길이 막히지 않는다
    scatter(kinds, n, pad = 2) { let left = n; for (let i = 0; i < n * 40 && left; i++) { const k = kinds[Math.floor(hash(i, n, seed + 21) * kinds.length)], c = 4 + Math.floor(hash(i, 1, seed + 22 + n) * (N - 10)), r = 4 + Math.floor(hash(i, 2, seed + 23 + n) * (N - 10)); if (ground[at(c, r)] < G.SOIL && m.fits(k, c, r, pad)) { m.put(k, c, r); left--; } } },
    // 바닥에 박히는 작은 장식(막지 않는다)
    sprinkle(table, rate) { for (let r = 1; r < N - 1; r++) for (let c = 1; c < N - 1; c++) { const list = table[ground[at(c, r)]]; if (!list || solid[at(c, r)] || hash(c, r, seed + 31) > rate) continue; decals.push({ k: list[Math.floor(hash(c, r, seed + 32) * list.length)], x: c * T + 2 + Math.floor(hash(c, r, seed + 33) * 12), y: r * T + 4 + Math.floor(hash(c, r, seed + 34) * 11) }); } },
  };
  return m;
}

const MAKE = {
  // 마을 앞 갈대밭. 가운데를 가르는 개울에 다리 둘과 여울 하나
  reeds() {
    const m = builder('reeds', 41, G.GRASS);
    m.blob(20, 12, 12, 7, G.DEEP); m.blob(56, 60, 11, 7, G.DEEP); m.blob(62, 28, 8, 9, G.DEEP); m.blob(8, 58, 8, 8, G.DEEP);
    m.line([[-2, 28], [10, 29], [22, 34], [36, 34], [50, 37], [62, 34], [74, 37]], 3.2, G.WATER);
    m.line([[36, 60], [36, 52], [44, 46], [51, 42], [51, 30], [56, 20], [50, 12], [36, 14], [22, 13], [14, 20], [19, 28], [19, 40], [16, 50], [26, 56], [36, 60]], 2.4, G.SOIL, (g) => g !== G.WATER);
    m.line([[36, 52], [36, 38]], 2, G.SOIL, (g) => g !== G.WATER); m.line([[36, 30], [36, 14]], 2, G.SOIL, (g) => g !== G.WATER);
    m.blob(36, 58, 8, 5, G.SOIL, 0.2); m.rect(50, 34, 3, 7, G.PLANK); m.rect(18, 29, 3, 8, G.PLANK); m.rect(35, 31, 3, 6, G.SAND);
    m.start = { x: 36 * T, y: 60 * T };
    m.put('hall', 28, 51); m.put('house', 41, 52); m.put('house2', 27, 60); m.put('hut', 44, 59); m.put('cart', 32, 56, 1); m.put('barrel', 46, 53, 1); m.put('jar', 33, 53, 1); m.put('sign', 38, 63, 1);
    for (const [c, r] of [[38, 54], [53, 45], [58, 18], [38, 17], [12, 22], [14, 52]]) m.lamp(c, r);
    m.field(27, 22, 6, 5); m.field(45, 21, 6, 6); m.field(12, 11, 6, 4); m.field(62, 11, 6, 4); m.field(9, 42, 6, 6); m.field(26, 44, 6, 5); m.field(46, 52, 1, 1); m.field(61, 47, 6, 7); m.field(43, 30, 5, 3); m.field(28, 8, 5, 3);
    m.rim(['trees', 'trees', 'pines'], ['tree', 'pine', 'bush', 'fern'], 3); m.scatter(['tree', 'rock', 'tree', 'pine', 'bigstump'], 26); m.scatter(['bush', 'stump', 'stone1', 'fern', 'stone2'], 30, 1);
    m.sprinkle({ [G.GRASS]: ['tuft', 'tuft2', 'flower', 'petal', 'tuft'], [G.DEEP]: ['fern2', 'tuft', 'flower'], [G.SOIL]: ['pebble', 'pebble', 'tuft2', 'twig'] }, 0.13); return m;
  },
  // 가운데 큰 물과 섬. 섬으로 가는 다리 셋이 좁은 목이 된다
  marsh() {
    const m = builder('marsh', 77, G.DEEP);
    m.blob(14, 14, 11, 9, G.GRASS); m.blob(60, 56, 9, 10, G.GRASS); m.blob(12, 58, 9, 8, G.GRASS);
    const ring = []; for (let i = 0; i <= 28; i++) { const a = (i / 28) * Math.PI * 2 + Math.PI / 2; ring.push([36 + Math.cos(a) * 27.5, 35 + Math.sin(a) * 23.5]); } m.line(ring, 2.6, G.SOIL);
    m.blob(36, 35, 23, 18.5, G.WATER, 0.16); m.blob(9, 32, 4, 5, G.WATER, 0.3); m.blob(63, 13, 5, 4, G.WATER, 0.3); m.blob(18, 63, 6, 3, G.WATER, 0.3);
    m.line(ring, 2, G.SOIL); m.blob(36, 35, 8, 6, G.GRASS, 0.18); m.blob(36, 35, 5, 3.4, G.SOIL, 0.15);
    m.rect(10, 34, 20, 2, G.PLANK); m.rect(42, 35, 20, 2, G.PLANK); m.rect(35, 13, 2, 18, G.PLANK); for (const [c, r, w, h] of [[10, 34, 20, 2], [42, 35, 20, 2], [35, 13, 2, 18]]) for (let y = r; y < r + h; y++) for (let x = c; x < c + w; x++) { let wet = 0; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (m.ground[(y + dy) * N + x + dx] === G.WATER) wet++; if (!wet) m.set(x, y, G.SOIL); }
    m.line([[36, 58], [36, 64]], 2.4, G.SOIL); m.blob(36, 63, 7, 3.6, G.SOIL, 0.2); m.start = { x: 36 * T, y: 62 * T };
    m.put('hut', 28, 62); m.put('hut', 42, 63); m.put('boat', 41, 31, 1); m.put('barrel', 32, 64, 1); m.put('cart2', 46, 59, 1); m.put('boxes', 39, 65, 1);
    for (const [c, r] of [[38, 57], [13, 49], [8, 24], [30, 9], [57, 17], [63, 41], [38, 34]]) m.lamp(c, r);
    m.device('toad', 24, 57); m.device('toad', 49, 10);
    m.field(20, 8, 5, 3); m.field(58, 25, 3, 4); m.field(54, 60, 5, 4); m.field(8, 42, 4, 4); m.field(44, 7, 4, 2.4);
    m.rim(['pines', 'deads', 'pines'], ['pine', 'dead', 'boulder2', 'fern'], 3); m.scatter(['pine', 'dead', 'rock', 'boulder2'], 24); m.scatter(['bush', 'stump', 'fern', 'stone1'], 24, 1);
    m.sprinkle({ [G.GRASS]: ['tuft', 'tuft2', 'petal'], [G.DEEP]: ['tuft', 'tuft2', 'fern2', 'weed'], [G.SOIL]: ['pebble', 'pebble', 'tuft2', 'twig'], [G.WATER]: ['lotus'] }, 0.12); return m;
  },
  // 돌을 깐 마당 가운데 종각이 있고, 돌길이 네 모퉁이 사당으로 뻗는다
  belfry() {
    const m = builder('belfry', 113, G.DEEP);
    m.blob(36, 34, 26, 24, G.MOSS, 0.3); m.blob(12, 13, 6, 5, G.MOSS, 0.2); m.blob(60, 13, 6, 5, G.MOSS, 0.2); m.blob(11, 52, 6, 5, G.MOSS, 0.2); m.blob(61, 52, 6, 5, G.MOSS, 0.2);
    m.line([[36, 66], [36, 46]], 4, G.STONE); m.line([[24, 24], [12, 14]], 2.4, G.STONE); m.line([[48, 24], [60, 14]], 2.4, G.STONE); m.line([[24, 44], [11, 52]], 2.4, G.STONE); m.line([[48, 44], [61, 52]], 2.4, G.STONE);
    m.blob(36, 34, 15.5, 13, G.STONE, 0.08); m.start = { x: 36 * T, y: 60 * T };
    m.device('belfry', 34, 28); m.put('gate', 35, 66, 1);
    for (const [c, r] of [[33, 54], [26, 25], [46, 25], [26, 43], [46, 43], [12, 12], [60, 12], [11, 54], [61, 54]]) m.lamp(c, r);
    for (const [c, r] of [[21, 30], [21, 36], [50, 30], [50, 36], [30, 21], [41, 21]]) m.put('pillar', c, r, 1);
    m.put('buddha', 8, 10, 1); m.put('bear', 63, 8, 1); m.put('golem', 7, 50, 1); m.put('golem', 64, 50, 1); m.put('buddha', 31, 46, 1); m.put('jar', 33, 26, 1); m.put('jar', 40, 26, 1); m.put('barrel', 31, 30, 1);
    m.rim(['rocks', 'deads', 'deads'], ['boulder', 'boulder2', 'dead', 'stone1'], 3); m.scatter(['boulder', 'boulder2', 'dead', 'rock'], 26); m.scatter(['stone1', 'stone2', 'stump', 'jar'], 22, 1);
    m.sprinkle({ [G.DEEP]: ['tuft2', 'fern2', 'weed'], [G.MOSS]: ['pebble', 'weed', 'tuft'], [G.STONE]: ['pebble'] }, 0.12); return m;
  },
};

const cache = {};
export function makeMap(id) {
  if (cache[id]) return cache[id];
  const m = MAKE[id] ? MAKE[id]() : MAKE.reeds();
  // 시작 자리에서 걸어갈 수 없는 빈칸은 막는다(적이 갇혀 나오지 않게)
  const seen = new Uint8Array(N * N), q = [Math.floor(m.start.y / T) * N + Math.floor(m.start.x / T)]; seen[q[0]] = 1;
  for (let i = 0; i < q.length; i++) { const c = q[i] % N, r = (q[i] / N) | 0; for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = c + dc, y = r + dr, k = y * N + x; if (x >= 0 && y >= 0 && x < N && y < N && !seen[k] && !m.solid[k]) { seen[k] = 1; q.push(k); } } }
  for (let i = 0; i < N * N; i++) if (!m.solid[i] && !seen[i]) m.solid[i] = WALL;
  m.open = q; m.reedAt = new Int16Array(N * N).fill(-1); m.reeds.forEach((d, i) => { m.reedAt[d.r * N + d.c] = i; });
  // 물가까지의 칸 수(두꺼비 석상의 물결이 닿는 곳)
  m.shore = new Uint8Array(N * N).fill(9); let edge = []; for (let i = 0; i < N * N; i++) if (m.solid[i] === WET || m.ground[i] === G.PLANK) { m.shore[i] = 0; edge.push(i); }
  for (let d = 1; d <= 4; d++) { const next = []; for (const i of edge) for (const k of [i - 1, i + 1, i - N, i + N]) if (k >= 0 && k < N * N && m.shore[k] > d) { m.shore[k] = d; next.push(k); } edge = next; }
  return (cache[id] = m);
}

export const solidAt = (m, x, y) => { const c = Math.floor(x / T), r = Math.floor(y / T); return c < 0 || r < 0 || c >= N || r >= N ? WALL : m.solid[r * N + c]; };
// 원을 조금 옮긴다. 막히면 그 방향만 멈춘다. pass: 지나갈 수 있는 막힘(물 등). 부딪히면 true
export function slide(m, o, dx, dy, r, pass = 0) {
  const bad = (x, y) => { const s = solidAt(m, x, y); return s !== 0 && s !== pass; }, h = r * 0.75; let hit = false;
  if (dx) { const nx = o.x + dx, ex = nx + Math.sign(dx) * r; if (bad(ex, o.y - h) || bad(ex, o.y + h)) { hit = true; if (o.nudge) { const u = bad(ex, o.y - h), d = bad(ex, o.y + h); if (u !== d) o.y += (u ? 1 : -1) * Math.min(1, Math.abs(dx)); } } else o.x = nx; }
  if (dy) { const ny = o.y + dy, ey = ny + Math.sign(dy) * h; if (bad(o.x - r, ey) || bad(o.x + r, ey)) { hit = true; if (o.nudge) { const l = bad(o.x - r, ey), q = bad(o.x + r, ey); if (l !== q) o.x += (l ? 1 : -1) * Math.min(1, Math.abs(dy)); } } else o.y = ny; }
  return hit;
}

// ── 길 찾기: 주인공이 선 칸에서 퍼져 나간 거리. 적은 거리가 줄어드는 칸으로 간다 ──
const NEAR = [[1, 0, 10], [-1, 0, 10], [0, 1, 10], [0, -1, 10], [1, 1, 14], [1, -1, 14], [-1, 1, 14], [-1, -1, 14]];
export class Flow {
  constructor(m, swim = false) { this.m = m; this.swim = swim; this.d = new Uint16Array(N * N); this.eye = new Int8Array(N * N); this.q = new Int32Array(N * N * 2); this.at = -1; }
  blocked(i) { const s = this.m.solid[i]; return s === WALL || (s === WET && !this.swim); }
  aim(x, y) {
    const c = Math.max(1, Math.min(N - 2, Math.floor(x / T))), r = Math.max(1, Math.min(N - 2, Math.floor(y / T))), at = r * N + c; this.px = x; this.py = y; if (at === this.at) return; this.at = at;
    const d = this.d, q = this.q; d.fill(65535); this.eye.fill(-1); let a = 0, b = 0; d[at] = 0; q[b++] = at;
    while (a < b) { const i = q[a++], v = d[i], ic = i % N, ir = (i / N) | 0; for (let n = 0; n < 8; n++) { const w = NEAR[n], cc = ic + w[0], rr = ir + w[1]; if (cc < 0 || rr < 0 || cc >= N || rr >= N) continue; const k = rr * N + cc; if (d[k] <= v + w[2] || this.blocked(k) || (n > 3 && (this.blocked(ir * N + cc) || this.blocked(rr * N + ic)))) continue; d[k] = v + w[2]; if (b < q.length) q[b++] = k; } }
  }
  // 주인공까지 곧게 갈 수 있으면 곧게, 아니면 다음 칸 쪽으로
  dir(x, y, out) {
    const c = Math.floor(x / T), r = Math.floor(y / T), i = r * N + c; let tx = this.px, ty = this.py;
    if (c >= 0 && r >= 0 && c < N && r < N) {
      if (this.eye[i] < 0) this.eye[i] = this.clear(c * T + 8, r * T + 8, this.px, this.py) ? 1 : 0;
      if (!this.eye[i]) { let best = this.d[i], bc = c, br = r; for (let n = 0; n < 8; n++) { const w = NEAR[n], cc = c + w[0], rr = r + w[1]; if (cc < 0 || rr < 0 || cc >= N || rr >= N) continue; const v = this.d[rr * N + cc]; if (v < best && !(n > 3 && (this.blocked(r * N + cc) || this.blocked(rr * N + c)))) { best = v; bc = cc; br = rr; } } if (best < this.d[i] || this.d[i] === 65535) { tx = bc * T + 8; ty = br * T + 8; } }
    }
    const dx = tx - x, dy = ty - y, l = Math.hypot(dx, dy) || 1; out.x = dx / l; out.y = dy / l; return out;
  }
  far(x, y) { const c = Math.floor(x / T), r = Math.floor(y / T); return c < 0 || r < 0 || c >= N || r >= N ? 65535 : this.d[r * N + c]; }
  clear(x0, y0, x1, y1) { const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 7); for (let k = 1; k <= n; k++) { const x = x0 + ((x1 - x0) * k) / n, y = y0 + ((y1 - y0) * k) / n; for (const o of [-5, 5]) { const c = Math.floor((x + (Math.abs(y1 - y0) > Math.abs(x1 - x0) ? o : 0)) / T), r = Math.floor((y + (Math.abs(y1 - y0) > Math.abs(x1 - x0) ? 0 : o)) / T); if (c < 0 || r < 0 || c >= N || r >= N || this.blocked(r * N + c)) return false; } } return true; }
}
