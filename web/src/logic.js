// 새벽 등불지기: 놀이 규칙. 화면·소리·저장을 부르지 않는다(브라우저와 node 시험이 같은 코드를 쓴다).
// 보이는 쪽에 알릴 일은 g.events 에 쌓는다. 적과 우두머리의 움직임은 foes.js, 땅은 maps.js 에 있다.
import { WEAPONS, PASSIVES, CHARACTERS, STAGES, FOES, META_UPGRADES, BASE_WEAPON_IDS, MAX_WEAPONS, MAX_PASSIVES, WEAPON_MAX_LEVEL, PASSIVE_MAX_LEVEL, QUESTS, DEPTHS, TWISTS, xpForLevel } from './data.js';
import { SpatialGrid, circleHit } from './grid.js';
import { makeMap, slide, solidAt, Flow, T, N, SIZE, FREE, WALL, WET } from './maps.js';
import { stepFoe, stepBoss, stepHazards, stepDarts, makeBody, blast } from './foes.js';

export const ENEMY_CAP = 230, STEP = 1 / 60;
export const BASE_SPEED = 74, BASE_HP = 100, BASE_MAGNET = 34, LAMP_R = 52, LAMP_FUEL = 48, LAMP_COOL = 10, DASH_T = 0.17, DASH_V = 275, DASH_CD = 1.55;
export const MANY = 1.9, GROW = 0.45; // 적이 모이는 수, 1분마다 늘어나는 체력
const REACH = 24, clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

export function mulberry32(seed) { let a = seed >>> 0; return function () { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export const emit = (g, type, more) => { g.events.push({ type, ...more }); };

// 무기 단계별 값: base 에 up[0..단계-2] 를 더한다
const statCache = new Map();
export function weaponStats(id, level) { const key = id + level; let s = statCache.get(key); if (s) return s; const w = WEAPONS[id]; s = { ...w.base }; for (let i = 0; i < level - 1 && i < w.up.length; i++) for (const [k, v] of Object.entries(w.up[i])) s[k] = (s[k] || 0) + v; statCache.set(key, s); return s; }
// 갈래마다 들고 있는 무기 수
export function kindCount(g) { const n = { fire: 0, wind: 0, light: 0 }; for (const w of g.weapons) n[WEAPONS[w.id].tag]++; return n; }

export function computeStats(g) {
  const s = { might: 1, area: 1, cooldown: 1, duration: 1, magnet: 1, armor: 0, speed: 1, amount: 0, projSpeed: 1, maxHp: 1, growth: 1, greed: 1, regen: 0, dash: 1 };
  const add = (k, v) => { s[k] = (s[k] ?? 0) + v; };
  for (const [k, v] of Object.entries(g.char.bonus || {})) add(k, v);
  for (const up of META_UPGRADES) { const lv = g.meta[up.id] || 0; if (lv && up.id in s) add(up.id, up.per * lv); }
  for (const p of g.passives) { const P = PASSIVES[p.id]; add(P.stat, P.per * p.level); if (p.id === 'ricecake') add('regen', 0.3 * p.level); if (p.id === 'sandals') add('dash', -0.08 * p.level); }
  s.maxHp += (g.cheer || 0) * 0.12; s.cooldown = Math.max(0.35, s.cooldown); s.kinds = kindCount(g); g.stats = s;
  const p = g.player, old = p.maxHp || BASE_HP; p.maxHp = Math.round(BASE_HP * s.maxHp); if (p.hp != null) p.hp = Math.min(p.maxHp, p.hp + Math.max(0, p.maxHp - old)); p.maxDash = s.kinds.wind >= 3 ? 2 : 1; return s;
}

export function createGame(opts = {}) {
  const stage = STAGES.find((s) => s.id === opts.stage) || STAGES[0], char = CHARACTERS.find((c) => c.id === opts.character) || CHARACTERS[0], map = makeMap(stage.id), rng = mulberry32(opts.seed ?? 1234);
  const g = {
    rng, t: 0, stage, char, map, meta: opts.meta || {}, depth: opts.depth || 0, twist: opts.twist || null, cheer: Math.min(4, opts.cheer || 0), duration: opts.duration ?? stage.duration, view: { w: opts.viewW || 427, h: opts.viewH || 267 }, over: false, won: false,
    player: { x: map.start.x, y: map.start.y, r: 5, hp: null, maxHp: BASE_HP, facing: { x: 0, y: 1 }, moving: false, stride: 0, castT: 9, inv: 1, hurtT: 0, level: 1, xp: 0, xpNext: xpForLevel(1), revives: 0, dashT: 0, dashCd: 0, dashes: 1, maxDash: 1, dx: 0, dy: 1, meter: 0, fly: 0, slow: 0, nudge: true },
    stats: null, weapons: [], passives: [], enemies: [], projectiles: [], darts: [], hazards: [], gems: [], pickups: [], zones: [], fx: [], texts: [],
    grid: new SpatialGrid(24, 50, 50, 1024), flow: new Flow(map), swim: new Flow(map, true),
    lamps: map.lamps.map((l, i) => ({ i, x: l.x, y: l.y, fuel: 0, prog: 0, cool: 0, first: false, tick: i * 0.07 })), devices: map.devices.map((d) => ({ ...d, cool: 0, prog: 0, t: 9 })), reeds: map.reeds.map(() => ({ st: 0, t: 0 })), hot: [],
    pending: 0, choices: null, rerolls: opts.meta?.reroll || 0, kills: 0, coins: 0, damageDone: 0, hurts: 0, dashed: 0, lit: 0, feast: false, taken: {},
    bossSpawned: false, boss: null, bossKilled: false, rushIdx: 0, spawnAcc: 0, quest: null, questT: 14, questDone: 0, met: new Set(), events: [], nextId: 1, noSpawn: !!opts.noSpawn, late: 0,
  };
  computeStats(g); g.player.hp = g.player.maxHp; g.player.revives = g.meta.revive ? 1 : 0; addWeapon(g, char.weapon); g.flow.aim(g.player.x, g.player.y); g.swim.aim(g.player.x, g.player.y); return g;
}

export function addWeapon(g, id) { if (g.weapons.length >= MAX_WEAPONS) return false; g.weapons.push({ id, level: 1, timer: 0.3, active: 0, angle: 0, tickT: 0, side: 1 }); if (g.stats) computeStats(g); return true; }
export function addPassive(g, id) { const have = g.passives.find((p) => p.id === id), max = PASSIVES[id].max || PASSIVE_MAX_LEVEL; if (have) { if (have.level >= max) return false; have.level++; } else { if (g.passives.length >= MAX_PASSIVES) return false; g.passives.push({ id, level: 1 }); } computeStats(g); return true; }

// ── 레벨이 오르면 카드 셋 ────────────────────────────────
export function candidateOptions(g) {
  const out = [], kinds = kindCount(g);
  for (const w of g.weapons) if (!WEAPONS[w.id].evolved && w.level < WEAPON_MAX_LEVEL) out.push({ type: 'weapon', id: w.id, level: w.level + 1, weight: 3 });
  for (const p of g.passives) if (p.level < (PASSIVES[p.id].max || PASSIVE_MAX_LEVEL)) out.push({ type: 'passive', id: p.id, level: p.level + 1, weight: 2 });
  if (g.weapons.length < MAX_WEAPONS) for (const id of BASE_WEAPON_IDS) if (!g.weapons.some((w) => w.id === id || WEAPONS[id].evo?.into === w.id)) out.push({ type: 'weapon', id, level: 1, weight: 1.4 + (kinds[WEAPONS[id].tag] ? 0.5 : 0) });
  // 이미 든 무기의 짝 장신구는 조금 더 자주 나온다
  if (g.passives.length < MAX_PASSIVES) for (const id of Object.keys(PASSIVES)) if (!g.passives.some((p) => p.id === id)) out.push({ type: 'passive', id, level: 1, weight: g.weapons.some((w) => WEAPONS[w.id].evo?.passive === id) ? 1.7 : 0.9 });
  return out;
}
export function rollChoices(g, n = 3) {
  const pool = candidateOptions(g), picked = [];
  while (picked.length < n && pool.length) { let total = 0; for (const o of pool) total += o.weight; let r = g.rng() * total, i = 0; for (; i < pool.length - 1; i++) { r -= pool[i].weight; if (r <= 0) break; } picked.push(pool.splice(i, 1)[0]); }
  if (!picked.length) picked.push({ type: 'heal', id: 'rice' }, { type: 'coins', id: 'coins' });
  return picked;
}
export function chooseOption(g, index) {
  const o = g.choices?.[index]; if (!o) return false;
  if (o.type === 'weapon') { const w = g.weapons.find((x) => x.id === o.id); if (w) w.level++; else addWeapon(g, o.id); } else if (o.type === 'passive') addPassive(g, o.id); else if (o.type === 'heal') g.player.hp = Math.min(g.player.maxHp, g.player.hp + 30); else g.coins += 15;
  g.pending--; g.choices = g.pending > 0 ? rollChoices(g) : null; if (!g.choices) g.player.inv = Math.max(g.player.inv, 0.5); return true;
}
export function rerollChoices(g) { if (!g.choices || g.rerolls <= 0) return false; g.rerolls--; g.choices = rollChoices(g); return true; }
export function addXp(g, amount) { const p = g.player; p.xp += amount * g.stats.growth; while (p.xp >= p.xpNext) { p.xp -= p.xpNext; p.level++; p.xpNext = xpForLevel(p.level); g.pending++; emit(g, 'levelup', { level: p.level }); } if (g.pending > 0 && !g.choices) g.choices = rollChoices(g); }

// ── 진화와 복주머니 ─────────────────────────────────────
export function evolvable(g) { return g.weapons.filter((w) => { const evo = WEAPONS[w.id].evo; return evo && w.level >= WEAPON_MAX_LEVEL && g.passives.some((p) => p.id === evo.passive); }); }
export function openChest(g) {
  const ev = evolvable(g); let result;
  if (ev.length) { const w = ev[Math.floor(g.rng() * ev.length)], from = w.id; w.id = WEAPONS[from].evo.into; w.level = 1; w.timer = 0.1; w.active = 0; result = { type: 'evolve', from, to: w.id }; } else {
    const up = g.weapons.filter((w) => !WEAPONS[w.id].evolved && w.level < WEAPON_MAX_LEVEL);
    if (up.length) { const w = up[Math.floor(g.rng() * up.length)]; w.level++; result = { type: 'upgrade', id: w.id, level: w.level }; } else { g.coins += 30; result = { type: 'coins', amount: 30 }; }
  }
  g.player.hp = Math.min(g.player.maxHp, g.player.hp + 12); computeStats(g); emit(g, 'chest', { result }); return result;
}

// ── 적이 나오는 자리 ────────────────────────────────────
export function currentWave(g) { const k = g.stage.duration / g.duration, ws = g.stage.waves; let w = ws[0]; for (const x of ws) if (x[0] <= g.t * k) w = x; return w; }
// 화면 바로 바깥의 걸을 수 있는 자리. ang 을 주면 그쪽에서 찾는다
export function spawnSpot(g, type, ang, extra = 0) {
  const p = g.player, go = FOES[type].go, hw = g.view.w / 2 + 14, hh = g.view.h / 2 + 18, flow = go === 'swim' ? g.swim : g.flow; let near = null;
  for (let i = 0; i < 26; i++) {
    const a = ang == null ? g.rng() * Math.PI * 2 : ang + (g.rng() - 0.5) * (0.4 + i * 0.12), c = Math.cos(a), s = Math.sin(a), k = Math.min(hw / Math.max(0.01, Math.abs(c)), hh / Math.max(0.01, Math.abs(s))) + 4 + extra + g.rng() * 26 + (i > 12 ? (i - 12) * 9 : 0), x = p.x + c * k, y = p.y + s * k;
    if (x < 34 || y < 34 || x > SIZE - 34 || y > SIZE - 34) { if (go === 'fly' && i > 8) return { x: clamp(x, 10, SIZE - 10), y: clamp(y, 10, SIZE - 10) }; continue; }
    if (go === 'fly') return { x, y }; const d = flow.far(x, y); if (d === 65535) continue; if (d < 900 + k * 2.2) return { x, y }; near ||= { x, y };
  }
  return near;
}
export function foeScale(g) { const d = g.depth; return { hp: g.stage.hpMul * (1 + (g.t / 60) * GROW) * (d >= 1 ? 1.3 : 1) * (1 + Math.max(0, d - 1) * 0.12), dmg: (1 + (g.stage.hpMul - 1) * 0.5) * (1 + g.t / g.stage.rage) * (1 + d * 0.06) * (1 - g.cheer * 0.06), sp: (d >= 3 ? 1.15 : 1) * (1 + Math.min(0.18, g.t / 2400)) }; }
export function spawnEnemy(g, type, x, y, more) {
  const E = FOES[type]; if (g.enemies.length >= ENEMY_CAP && !E.boss && !E.big && !more?.owner) return null; if (x == null) { const s = spawnSpot(g, type); if (!s) return null; x = s.x; y = s.y; }
  const k = foeScale(g), hp = E.hp * (E.boss ? Math.sqrt(g.stage.hpMul) * (g.depth >= 1 ? 1 + g.depth * 0.14 : 1) : k.hp);
  const e = { id: g.nextId++, type, x, y, r: E.r, hp, maxHp: hp, sp: E.sp * k.sp * (E.boss ? 1 : 0.9 + g.rng() * 0.2), dmg: Math.max(1, Math.round(E.dmg * k.dmg)), xp: E.xp, go: E.go || 'walk', big: !!E.big, boss: !!E.boss, kx: 0, ky: 0, stun: 0, flash: 0, dead: false, ph: g.rng() * 6.28, st: 'go', k: 0, cd: 1 + g.rng() * 2, dir: 0, step: g.rng() * 4, burn: 0, slow: 0, mark: 0, lamp: 0, open: 0, age: 0, vx: 0, vy: 0, pass: E.go === 'swim' ? WET : 0, ...more };
  g.enemies.push(e); if (!g.met.has(type) && E.tip) { g.met.add(type); emit(g, 'meet', { foe: type }); } if (E.boss) makeBody(g, e); return e;
}
function rush(g, shape, type, n) {
  const p = g.player, base = g.rng() * Math.PI * 2; if (shape === 'big') { const m = (g.depth >= 2 ? 2 : 1) * (g.twist === 'giant' ? 2 : 1) * n; for (let i = 0; i < m; i++) { const s = spawnSpot(g, type, base + i * 2); if (s) spawnEnemy(g, type, s.x, s.y); } emit(g, 'elite', { n: m }); return; }
  if (g.depth >= 5) n = Math.round(n * 1.3); emit(g, 'rush', { shape, foe: type, ang: base });
  for (let i = 0; i < n; i++) { const a = shape === 'ring' ? base + (i / n) * Math.PI * 2 : base + (g.rng() - 0.5) * 0.3, s = spawnSpot(g, type, a, shape === 'ring' ? 0 : (i % 4) * 11); if (!s) continue; const e = spawnEnemy(g, type, s.x, s.y); if (e && shape === 'line') { e.st = 'cross'; e.k = 6; e.a = Math.atan2(p.y - s.y, p.x - s.x); } }
}
function spawning(g, dt) {
  if (g.noSpawn) return; const k = g.stage.duration / g.duration, t = g.t * k, w = currentWave(g), many = (g.depth >= 5 ? 1.25 : 1) * (g.twist === 'swarm' ? 1.4 : 1) * MANY * (0.75 + Math.min(1, g.t / g.duration) * 0.75);
  g.spawnAcc += w[2] * many * dt; while (g.spawnAcc >= 1) { g.spawnAcc -= 1; let sum = 0; for (const f in w[1]) sum += w[1][f]; let r = g.rng() * sum, type = 'soot'; for (const f in w[1]) { r -= w[1][f]; if (r <= 0) { type = f; break; } } if (type === 'mouse') { const s = spawnSpot(g, type); if (s) for (let i = 0; i < 3; i++) spawnEnemy(g, type, s.x + (g.rng() - 0.5) * 10, s.y + (g.rng() - 0.5) * 10); } else spawnEnemy(g, type); }
  const R = g.stage.rush; while (g.rushIdx < R.length && t >= R[g.rushIdx][0]) { const q = R[g.rushIdx++]; rush(g, q[1], q[2], q[3]); }
  if (!g.bossSpawned && t >= g.stage.bossAt) { g.bossSpawned = true; const s = spawnSpot(g, g.stage.boss, -Math.PI / 2) || { x: g.player.x, y: g.player.y - 120 }; g.boss = spawnEnemy(g, g.stage.boss, s.x, s.y); emit(g, 'boss', { id: g.stage.boss }); }
}

// ── 다치게 하기 ────────────────────────────────────────
// opt: { tag 갈래, dot 불에 타는 피해(번쩍이지 않음), raw 힘을 곱하지 않음 }
export function damageEnemy(g, e, amount, kx = 0, ky = 0, opt = {}) {
  if (e.dead) return false; const st = g.stats, tag = opt.tag;
  if (e.owner) { const o = e.owner; if (o.dead) return false; if (g.t - (e.blink || 0) > 0.3 && (e.art === 'hand' || g.t - (o.lit || 0) > 0.06)) { e.blink = o.lit = g.t; e.flash = 0.06; } return damageEnemy(g, o, amount * (e.st === 'stuck' ? 1.4 : e.share), 0, 0, { ...opt, at: e }); }
  if (e.veil || e.under) { if (!opt.dot && g.rng() < 0.2) g.fx.push({ type: 'clink', x: e.x, y: e.y - e.r, t: 0, life: 0.2 }); return false; }
  let dmg = opt.raw ? amount : amount * st.might; if (g.twist && tag && ((g.twist === 'thin' && tag === 'wind') || (g.twist === 'dry' && tag === 'fire') || (g.twist === 'clear' && tag === 'light'))) dmg *= 1.4;
  if (e.mark > 0 && !opt.dot) { dmg *= 1.2; e.mark = 0; } if (e.open > 0) dmg *= 2; if (g.late > 0 && e.boss) dmg *= 1.6;
  // 돌 해태: 앞에서 오는 것은 거의 막는다
  if (e.type === 'haetae' && !(e.open > 0) && !opt.dot && (kx || ky)) { const l = Math.hypot(kx, ky); if ((-kx / l) * Math.cos(e.a || 0) + (-ky / l) * Math.sin(e.a || 0) > 0.35) { dmg *= 0.25; if (g.fx.length < 120) g.fx.push({ type: 'clink', x: e.x, y: e.y - 6, t: 0, life: 0.2 }); } }
  e.hp -= dmg; g.damageDone += dmg; g.taken[opt.src || tag || 'etc'] = (g.taken[opt.src || tag || 'etc'] || 0) + dmg; const at = opt.at || e;
  if (!opt.dot) { if (!e.boss) e.flash = 0.09; else if (g.t - (e.blink || 0) > 0.28) { e.blink = g.t; e.flash = 0.06; } const kb = e.boss ? 0 : e.big ? 0.25 : e.type === 'haetae' ? 0.3 : 1; e.kx += kx * kb; e.ky += ky * kb; if (tag === 'fire' && st.kinds.fire >= 2) { e.burn = 3; e.burnD = Math.max(e.burnD || 0, 2.5 + amount * 0.12); } if (tag === 'wind' && st.kinds.wind >= 2) e.slow = 1.5; if (tag === 'light' && st.kinds.light >= 2) e.mark = 3; if (e.st === 'hide') { e.st = 'tell'; e.k = 0.35; } }
  // 숫자: 지속 피해는 띄우지 않고, 우두머리에게 준 것은 0.25초씩 모아 하나로 띄운다
  if (e.boss) { e.sum = (e.sum || 0) + dmg; if (g.t - (e.sumAt || 0) > 0.25) { e.side = -(e.side || 1); g.texts.push({ x: e.x + e.side * (e.r + 4), y: e.y - e.r - 6 - (g.kills % 3) * 3, v: Math.max(1, Math.round(e.sum)), t: 0.6, big: e.open > 0 }); e.sum = 0; e.sumAt = g.t; } }
  else if (!opt.dot && g.texts.length < 36 && (dmg >= 14 || g.rng() < 0.3)) g.texts.push({ x: at.x + (g.rng() - 0.5) * (8 + at.r * 1.6), y: at.y - at.r - 4 - g.rng() * at.r, v: Math.max(1, Math.round(dmg)), t: 0.55, big: dmg >= 45 || e.open > 0 });
  if (!opt.dot) g.hitN = (g.hitN || 0) + 1; if (e.hp <= 0) { killEnemy(g, e, opt); return true; } return false;
}
function killEnemy(g, e, opt = {}) {
  e.dead = true; g.kills++; const p = g.player, st = g.stats, F = FOES[e.type]; quest(g, 'kill', 1); if (p.fly <= 0) { const before = p.meter; p.meter = Math.min(1, p.meter + ((e.big ? 6 : 1) * (st.kinds.light >= 3 ? 1.4 : 1)) / g.char.skill.need); if (before < 1 && p.meter >= 1) emit(g, 'ready'); }
  if (g.fx.length < 130) g.fx.push({ type: 'puff', x: e.x, y: e.y - 3, r: e.r, t: 0, life: 0.36, vx: clamp(e.kx * 0.2, -30, 30), vy: clamp(e.ky * 0.2, -30, 30), foe: e.type, dir: e.dir, row: e.step });
  if (e.type === 'bigmoss') for (let i = 0; i < 3; i++) { const a = (i / 3) * 6.28 + e.ph; const q = spawnEnemy(g, 'moss', e.x + Math.cos(a) * 6, e.y + Math.sin(a) * 6); if (q) { q.kx = Math.cos(a) * 90; q.ky = Math.sin(a) * 90; } }
  if (e.type === 'snuff') { let best = null, bd = 260; for (const l of g.lamps) if (l.fuel > 0) { const d = Math.hypot(l.x - e.x, l.y - e.y); if (d < bd) { bd = d; best = l; } } if (best) { best.fuel = Math.min(LAMP_FUEL, best.fuel + 16); g.fx.push({ type: 'wisp', x: e.x, y: e.y, tx: best.x, ty: best.y - 14, t: 0, life: 0.6 }); } }
  if (e.burn > 0 && st.kinds.fire >= 3 && !e.boss) { g.fx.push({ type: 'boom', x: e.x, y: e.y, r: 20, t: 0, life: 0.3 }); around(g, e.x, e.y, 20, (o) => damageEnemy(g, o, 9 + e.maxHp * 0.12, 0, 0, { tag: 'fire', raw: true, src: '타는 불' })); }
  if (e.boss) {
    g.bossKilled = true; g.boss = null; for (const o of g.enemies) if (o.owner === e) { o.dead = true; g.fx.push({ type: 'puff', x: o.x, y: o.y, r: 8, t: -0.1 * g.rng() * 4, life: 0.4 }); } g.darts.length = 0; g.hazards.length = 0; g.pickups.push({ kind: 'chest', x: e.x, y: e.y, t: 0 }); for (let i = 0; i < 14; i++) drop(g, 'coin', e.x, e.y, 3); for (let i = 0; i < 20; i++) gem(g, e.x + (g.rng() - 0.5) * 50, e.y + (g.rng() - 0.5) * 40, 4); emit(g, 'bossdown', { x: e.x, y: e.y }); return;
  }
  gem(g, e.x, e.y, F.xp * (g.twist === 'swarm' ? 1.2 : 1)); const r = g.rng(), hurt = p.hp / p.maxHp;
  if (e.big) { g.pickups.push({ kind: 'chest', x: e.x, y: e.y, t: 0 }); emit(g, 'elitedown', { x: e.x, y: e.y }); } else if (r < 0.03) drop(g, 'coin', e.x, e.y, 1); else if (r < 0.0328 + (hurt < 0.35 ? 0.0075 : 0)) drop(g, 'rice', e.x, e.y); else if (r < 0.0445) drop(g, 'magnet', e.x, e.y); else if (r < 0.0465) drop(g, 'cracker', e.x, e.y); else if (r < 0.0495) drop(g, 'oil', e.x, e.y);
}
function gem(g, x, y, v) { const G = g.gems; if (G.length > 260) { for (const o of G) if (!o.pull && Math.abs(o.x - x) < 60 && Math.abs(o.y - y) < 60) { o.v += v; return; } } G.push({ x, y, v, pull: false, sp: 0, t: 0 }); }
function drop(g, kind, x, y, v) { const a = g.rng() * 6.28, s = kind === 'coin' && v > 1 ? 60 : 24; let tx = x + Math.cos(a) * s * g.rng(), ty = y + Math.sin(a) * s * g.rng(); if (solidAt(g.map, tx, ty)) { tx = x; ty = y; } g.pickups.push({ kind, x: tx, y: ty, v, t: 0 }); }
export function around(g, x, y, r, fn) { g.grid.query(x, y, r + 18, (i) => { const e = g.enemies[i]; if (e && !e.dead && circleHit(x, y, r, e.x, e.y, e.r)) fn(e); return false; }); }

export function hurtPlayer(g, amount, why) {
  const p = g.player; if (p.inv > 0 || g.over || p.fly > 0) return false; const d = Math.max(1, Math.round(amount - g.stats.armor)); p.hp -= d; p.inv = 0.6; p.hurtT = 0.3; g.hurts++; g.why = why; if (g.quest?.kind === 'safe') g.quest.have = 0; emit(g, 'hurt', { amount: d, why });
  if (p.hp <= 0) { if (p.revives > 0) { p.revives--; p.hp = p.maxHp * 0.5; p.inv = 2.5; around(g, p.x, p.y, 90, (e) => { const l = Math.hypot(e.x - p.x, e.y - p.y) || 1; e.kx += ((e.x - p.x) / l) * 260; e.ky += ((e.y - p.y) / l) * 260; e.stun = 1; }); emit(g, 'revive'); } else { p.hp = 0; g.over = true; g.won = false; emit(g, 'dead', { why }); } }
  return true;
}
export function heal(g, n) { const p = g.player; p.hp = Math.min(p.maxHp, p.hp + n); }

// ── 부탁 ────────────────────────────────────────────
function quest(g, kind, n) { const q = g.quest; if (!q || q.kind !== kind) return; q.have += n; if (q.have >= q.n) { g.quest = null; g.questDone++; g.questT = 16; const xp = 6 + g.player.level * 1.6, coins = 4 + g.questDone; g.coins += coins; for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.28; gem(g, g.player.x + Math.cos(a) * 20, g.player.y + Math.sin(a) * 16, Math.round(xp / 6) || 1); g.gems[g.gems.length - 1].pull = true; } heal(g, 6); emit(g, 'quest', { done: true, coins }); } }
function stepQuest(g, dt) {
  if (g.noSpawn) return; const q = g.quest;
  if (!q) { g.questT -= dt; if (g.questT <= 0 && !(g.boss && g.t % 2 > 1)) { const pool = ['kill', 'gems', 'dash', 'safe']; if (g.lamps.some((l) => l.fuel <= 0)) pool.push('lamp', 'lamp'); if (g.player.meter > 0.5) pool.push('skill'); let kind = g.questN ? pool[Math.floor(g.rng() * pool.length)] : 'lamp'; if (kind === g.lastQuest) kind = 'kill'; g.lastQuest = kind; g.questN = (g.questN || 0) + 1; const Q = QUESTS[kind]; g.quest = { kind, n: Q.n(g.t), have: 0, left: Q.time, time: Q.time }; emit(g, 'quest', { kind }); } return; }
  if (q.kind === 'safe') { quest(g, 'safe', dt); if (!g.quest) return; } q.left -= dt; if (q.left <= 0) { g.quest = null; g.questT = 12; emit(g, 'quest', { fail: true }); }
}

// ── 석등·장치·갈대 ──────────────────────────────────────
export function lightLamp(g, l) { if (l.fuel > 0 || l.cool > 0) return false; l.fuel = LAMP_FUEL; l.prog = 0; g.lit++; const p = g.player, first = !l.first; l.first = true; heal(g, first ? 10 : 5); around(g, l.x, l.y, LAMP_R, (e) => { const a = Math.atan2(e.y - l.y, e.x - l.x); damageEnemy(g, e, 22 + g.t * 0.12, Math.cos(a) * 150, Math.sin(a) * 150, { raw: true, src: '석등' }); e.stun = Math.max(e.stun, e.boss ? 0 : 0.5); }); for (let i = 0; i < (first ? 8 : 3); i++) { const a = (i / 8) * 6.28; gem(g, l.x + Math.cos(a) * 16, l.y + 6 + Math.sin(a) * 9, first ? 2 + Math.floor(g.t / 90) : 1); } quest(g, 'lamp', 1); emit(g, 'lamp', { i: l.i, first, x: l.x, y: l.y }); if (g.boss?.veil) { g.boss.veil = 0; g.boss.stun = 2.4; g.boss.open = 2.4; emit(g, 'unveil'); } if (!g.feast && g.lamps.every((q) => q.fuel > 0)) { g.feast = true; g.pickups.push({ kind: 'chest', x: p.x + 14, y: p.y, t: 0 }); g.coins += 20; for (const e of g.enemies) if (!e.boss && Math.abs(e.x - p.x) < g.view.w && Math.abs(e.y - p.y) < g.view.h) damageEnemy(g, e, 150, 0, 0, { raw: true, src: '석등' }); emit(g, 'feast'); } return true; }
function stepLamps(g, dt) {
  const p = g.player;
  for (const l of g.lamps) {
    const d = Math.hypot(p.x - l.x, p.y - l.y); if (l.cool > 0) l.cool -= dt;
    if (l.fuel <= 0) { if (d < REACH && l.cool <= 0 && p.fly <= 0) { l.prog += dt / 0.9; if (l.prog >= 1 || p.dashT > 0) lightLamp(g, l); } else l.prog = Math.max(0, l.prog - dt); continue; }
    l.fuel -= dt * (g.depth >= 4 ? 2 : 1); if (l.fuel <= 0) { l.fuel = 0; l.cool = LAMP_COOL; emit(g, 'out', { i: l.i }); continue; }
    if (d < LAMP_R) heal(g, 1.1 * dt); l.tick -= dt; if (l.tick <= 0) { l.tick = 0.5; around(g, l.x, l.y, LAMP_R, (e) => { e.lamp = 0.55; damageEnemy(g, e, 2.2 + g.t * 0.018, 0, 0, { raw: true, dot: true, src: '석등' }); }); }
  }
  for (const v of g.devices) { v.t += dt; if (v.cool > 0) { v.cool -= dt; continue; } if (Math.abs(p.x - v.x) < (v.kind === 'belfry' ? 48 : 26) && Math.abs(p.y - v.y) < 24 && p.fly <= 0) { v.prog += dt / 0.55; if (v.prog >= 1 || p.dashT > 0) useDevice(g, v); } else v.prog = Math.max(0, v.prog - dt * 2); }
}
export function useDevice(g, v) {
  const p = g.player; v.prog = 0; v.t = 0; v.cool = v.kind === 'belfry' ? 42 : 30; const power = 1 + g.t / 150;
  if (v.kind === 'belfry') { for (const e of g.enemies) if (!e.owner && Math.abs(e.x - p.x) < 230 && Math.abs(e.y - p.y) < 210) { e.stun = Math.max(e.stun, e.boss ? 1 : 3.2); damageEnemy(g, e, 24 * power, 0, 0, { raw: true, src: '종' }); } g.darts.length = 0; g.fx.push({ type: 'wave', x: v.x, y: v.y - 20, r: 230, t: 0, life: 0.9, color: '#ffe9a8' }); } else {
    for (const e of g.enemies) { if (e.owner || Math.abs(e.x - p.x) > 260 || Math.abs(e.y - p.y) > 230) continue; const c = Math.floor(e.x / T), r = Math.floor(e.y / T); if (c < 0 || r < 0 || c >= N || r >= N || g.map.shore[r * N + c] > 2) continue; const a = Math.atan2(e.y - p.y, e.x - p.x); damageEnemy(g, e, 46 * power, Math.cos(a) * 170, Math.sin(a) * 170, { raw: true, src: '물결' }); e.slow = 2.5; }
    g.fx.push({ type: 'tide', x: p.x, y: p.y, t: 0, life: 1.1 });
  }
  emit(g, 'device', { kind: v.kind });
}
export function ignite(g, x, y, r = 0) { const m = g.map; for (let c = Math.floor((x - r) / T); c <= Math.floor((x + r) / T); c++) for (let q = Math.floor((y - r) / T); q <= Math.floor((y + r) / T); q++) { if (c < 0 || q < 0 || c >= N || q >= N) continue; const i = m.reedAt[q * N + c]; if (i >= 0 && g.reeds[i].st === 0) { g.reeds[i].st = 1; g.reeds[i].t = 0; g.hot.push(i); } } }
// 갈대: 0 서 있음, 1 막 붙음, 2 타는 중, 3 재. 재는 40초 뒤 다시 자란다
function stepReeds(g, dt) {
  const m = g.map, next = []; g.hotTick = (g.hotTick || 0) - dt; const tick = g.hotTick <= 0; if (tick) g.hotTick = 0.35;
  for (const i of g.hot) {
    const q = g.reeds[i], d = m.reeds[i]; q.t += dt; if (q.st === 1 && q.t > 0.3) { q.st = 2; q.t = 0; for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const c = d.c + x, r = d.r + y; if (c < 0 || r < 0 || c >= N || r >= N) continue; const k = m.reedAt[r * N + c]; if (k >= 0 && g.reeds[k].st === 0 && g.rng() < 0.82) { g.reeds[k].st = 1; g.reeds[k].t = -g.rng() * 0.35; next.push(k); } } }
    if (q.st === 2) { if (tick) around(g, d.x, d.y - 4, 10, (e) => { damageEnemy(g, e, 5 + g.t * 0.035, 0, 0, { raw: true, dot: true, src: '갈대 불' }); if (e.type === 'scare') e.burn = 2; }); if (q.t > 2.4) { q.st = 3; q.t = 0; } } if (q.st === 3 && q.t > 40) { q.st = 0; q.t = 0; continue; } next.push(i);
  }
  g.hot = next;
}

// ── 무기 ────────────────────────────────────────────
function nearest(g, k, range, x = g.player.x, y = g.player.y) { const best = [], r2 = range * range; for (const e of g.enemies) { if (e.dead || e.veil || e.under || (e.owner && e.share < 0.5)) continue; const d = (e.x - x) ** 2 + (e.y - y) ** 2; if (d > r2) continue; if (best.length < k) { best.push([d, e]); best.sort((a, b) => a[0] - b[0]); } else if (d < best[k - 1][0]) { best[k - 1] = [d, e]; best.sort((a, b) => a[0] - b[0]); } } return best.map((b) => b[1]); }
const sees = (g) => Math.min(190, Math.hypot(g.view.w, g.view.h) * 0.46);
function shoot(g, W, id, s, ang, homing = false) { const st = g.stats, sp = s.speed * st.projSpeed, p = g.player; g.projectiles.push({ id, shot: W.shot, tag: W.tag, x: p.x + Math.cos(ang) * 5, y: p.y - 4 + Math.sin(ang) * 5, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, dmg: s.dmg, pierce: s.pierce, r: s.size * st.area ** 0.5, life: s.life * st.duration ** 0.5, homing, turn: s.turn || 0, target: null, hit: [], sp, t: 0 }); }
const FIRE = {
  bolt(g, w, W, s, n) { const list = nearest(g, n, sees(g)); if (!list.length) return false; for (let i = 0; i < n; i++) { const e = list[i % list.length], lead = Math.hypot(e.x - g.player.x, e.y - g.player.y) / (s.speed * g.stats.projSpeed); shoot(g, W, w.id, s, Math.atan2(e.y + e.vy * lead * 0.8 - g.player.y + 4, e.x + e.vx * lead * 0.8 - g.player.x) + (i >= list.length ? (g.rng() - 0.5) * 0.35 : 0)); } return true; },
  fan(g, w, W, s, n) { const p = g.player, full = s.spread >= 6.2, near = full ? [] : nearest(g, 1, 130); if (!full && !near.length && !g.enemies.length) return false; const aim = near.length ? Math.atan2(near[0].y - p.y + 4, near[0].x - p.x) : Math.atan2(p.facing.y, p.facing.x); for (let i = 0; i < n; i++) shoot(g, W, w.id, s, full ? g.t + (i / n) * Math.PI * 2 : aim + (n === 1 ? 0 : (i / (n - 1) - 0.5) * s.spread)); return true; },
  ring(g, w, W, s, n) { for (let i = 0; i < n; i++) shoot(g, W, w.id, s, g.t * 0.7 + (i / n) * Math.PI * 2); return true; },
  seek(g, w, W, s, n) { if (!g.enemies.length) return false; const a = Math.atan2(g.player.facing.y, g.player.facing.x); for (let i = 0; i < n; i++) shoot(g, W, w.id, s, a + (i / n) * Math.PI * 2, true); return true; },
  pulse(g, w, W, s) { const p = g.player, R = s.radius * g.stats.area; around(g, p.x, p.y, R, (e) => { const d = Math.hypot(e.x - p.x, e.y - p.y) || 1; if (s.stun) e.stun = Math.max(e.stun, s.stun * (e.boss ? 0.15 : 1)); damageEnemy(g, e, s.dmg, ((e.x - p.x) / d) * s.knock, ((e.y - p.y) / d) * s.knock, { tag: W.tag, src: w.id }); }); g.fx.push({ type: 'wave', x: p.x, y: p.y - 4, r: R, t: 0, life: 0.36, color: s.stun ? '#ffe9a8' : '#a8c8ff' }); return true; },
  orbit(g, w, W, s) { w.active = s.dur * g.stats.duration; return true; },
  lob(g, w, W, s, n) { const p = g.player, near = nearest(g, 7, 130); for (let i = 0; i < n; i++) { let x, y; if (near.length) { const e = near[Math.floor(g.rng() * near.length)]; x = e.x + e.vx * 0.4; y = e.y + e.vy * 0.4; } else { const a = g.rng() * 6.28; x = p.x + Math.cos(a) * 50; y = p.y + Math.sin(a) * 50; } g.zones.push({ kind: 'fire', id: w.id, tag: W.tag, x, y, sx: p.x, sy: p.y, r: s.radius * g.stats.area, dmg: s.dmg, tick: s.tick, tickT: 0, delay: 0.45, t: 0, dur: s.dur * g.stats.duration, follow: s.follow || 0 }); } return true; },
  sweep(g, w, W, s, n) {
    const p = g.player, len = s.length * g.stats.area, near = nearest(g, 1, len + 14); if (!near.length) return false; const aim = Math.atan2(near[0].y - p.y, near[0].x - p.x); let healed = 0; w.side = -w.side;
    for (let i = 0; i < n; i++) { const a = aim + (i % 2 ? Math.PI : 0) + (i >= 2 ? Math.PI / 2 : 0); around(g, p.x, p.y, len, (e) => { let d = Math.atan2(e.y - p.y, e.x - p.x) - a; d = Math.atan2(Math.sin(d), Math.cos(d)); const D = Math.hypot(e.x - p.x, e.y - p.y); if (Math.abs(d) > s.arc / 2 + e.r / Math.max(8, D)) return; damageEnemy(g, e, s.dmg, Math.cos(a) * 95, Math.sin(a) * 95, { tag: W.tag, src: w.id }); if (s.lifesteal && healed < 4) { healed++; heal(g, s.lifesteal); } }); if (W.evolved) ignite(g, p.x + Math.cos(a) * len * 0.7, p.y + Math.sin(a) * len * 0.7, 8); g.fx.push({ type: 'sweep', x: p.x, y: p.y - 4, a, len, arc: s.arc, side: w.side, t: i * -0.06, life: 0.2, hot: W.evolved }); } return true;
  },
  strike(g, w, W, s, n) { const p = g.player, hw = g.view.w / 2, hh = g.view.h / 2, seen = g.enemies.filter((e) => !e.dead && !e.veil && !e.under && Math.abs(e.x - p.x) < hw && Math.abs(e.y - p.y) < hh); if (!seen.length) return false; const R = s.radius * g.stats.area; for (let i = 0; i < n; i++) { const t = seen[Math.floor(g.rng() * seen.length)]; g.zones.push({ kind: 'bolt', id: w.id, tag: W.tag, x: t.x, y: t.y, r: R, dmg: s.dmg, delay: i * 0.07, t: 0, dur: 0.01, tick: 9, tickT: 0 }); } return true; },
  trail(g, w, W, s) { const p = g.player; if (!p.moving && w.last && g.t - w.last < 0.6) return true; w.last = g.t; g.zones.push({ kind: 'salt', id: w.id, tag: W.tag, x: p.x + (g.rng() - 0.5) * 8, y: p.y + (g.rng() - 0.5) * 6, r: s.radius * g.stats.area, dmg: s.dmg, tick: s.tick, tickT: 0.05, delay: 0, t: 0, dur: s.dur * g.stats.duration, follow: 0 }); return true; },
};
export function fireWeapon(g, w) { const W = WEAPONS[w.id], s = weaponStats(w.id, w.level); return FIRE[W.fire](g, w, W, s, (s.amount || 1) + g.stats.amount); }
function stepWeapons(g, dt) {
  const st = g.stats, p = g.player;
  for (const w of g.weapons) {
    const W = WEAPONS[w.id], s = weaponStats(w.id, w.level);
    if (W.fire === 'orbit') {
      const n = s.amount + st.amount; w.orbs = n; w.R = s.radius * st.area;
      if (w.active > 0) { w.active -= dt; w.angle += s.spin * dt; w.tickT -= dt; if (w.tickT <= 0) { w.tickT = 0.2; const z = s.size * st.area ** 0.5; for (let i = 0; i < n; i++) { const a = w.angle + (i / n) * Math.PI * 2, x = p.x + Math.cos(a) * w.R, y = p.y - 4 + Math.sin(a) * w.R; around(g, x, y, z, (e) => damageEnemy(g, e, s.dmg, Math.cos(a) * 60, Math.sin(a) * 60, { tag: W.tag, src: w.id })); } } continue; }
    }
    w.timer -= dt; if (w.timer <= 0) { const fired = fireWeapon(g, w); if (fired && W.fire !== 'trail') { p.castT = 0; emit(g, 'fire', { id: w.id }); } w.timer = fired ? s.cd * st.cooldown : 0.12; }
  }
}
function stepShots(g, dt) {
  const P = g.projectiles, E = g.enemies;
  for (let i = P.length - 1; i >= 0; i--) {
    const q = P[i]; q.life -= dt; q.t += dt;
    if (q.homing) { if (!q.target || q.target.dead || q.target.under) { q.target = null; let bd = 1e9; g.grid.query(q.x, q.y, 120, (j) => { const e = E[j]; if (!e || e.dead || e.veil || e.under || q.hit.includes(e.id)) return false; const d = (e.x - q.x) ** 2 + (e.y - q.y) ** 2; if (d < bd) { bd = d; q.target = e; } return false; }); } if (q.target) { let d = Math.atan2(q.target.y - q.y, q.target.x - q.x) - Math.atan2(q.vy, q.vx); d = Math.atan2(Math.sin(d), Math.cos(d)); const a = Math.atan2(q.vy, q.vx) + clamp(d, -q.turn * dt, q.turn * dt); q.vx = Math.cos(a) * q.sp; q.vy = Math.sin(a) * q.sp; } }
    q.x += q.vx * dt; q.y += q.vy * dt;
    if (q.life > 0) g.grid.query(q.x, q.y, q.r + 18, (j) => { const e = E[j]; if (!e || e.dead || e.under || q.hit.includes(e.id) || !circleHit(q.x, q.y, q.r, e.x, e.y - 3, e.r + 1)) return false; q.hit.push(e.id); damageEnemy(g, e, q.dmg, (q.vx / q.sp) * 48, (q.vy / q.sp) * 48, { tag: q.tag, src: q.id }); if (g.fx.length < 120) g.fx.push({ type: 'hit', x: q.x, y: q.y, t: 0, life: 0.14, tag: q.tag }); q.pierce--; if (q.homing) q.target = null; return q.pierce <= 0; });
    if (q.life <= 0 || q.pierce <= 0) { P[i] = P[P.length - 1]; P.pop(); }
  }
}
function stepZones(g, dt) {
  const Z = g.zones, p = g.player;
  for (let i = Z.length - 1; i >= 0; i--) {
    const z = Z[i]; if (z.delay > 0) { z.delay -= dt; if (z.delay <= 0 && z.kind === 'fire' && !z.kiln) { ignite(g, z.x, z.y, 6); emit(g, 'pop'); } continue; }
    z.t += dt; if (z.follow) { z.x += (p.x - z.x) * Math.min(1, dt * 0.9); z.y += (p.y - z.y) * Math.min(1, dt * 0.9); }
    if (z.kind === 'twister') { const near = nearest(g, 1, 90, z.x, z.y)[0]; z.a += near ? clamp(Math.atan2(Math.sin(Math.atan2(near.y - z.y, near.x - z.x) - z.a), Math.cos(Math.atan2(near.y - z.y, near.x - z.x) - z.a)), -3 * dt, 3 * dt) : dt; z.x = clamp(z.x + Math.cos(z.a) * 70 * dt, 20, SIZE - 20); z.y = clamp(z.y + Math.sin(z.a) * 70 * dt, 20, SIZE - 20); }
    z.tickT -= dt;
    if (z.tickT <= 0) {
      z.tickT = z.tick; if (z.kind === 'bolt') { g.fx.push({ type: 'bolt', x: z.x, y: z.y, r: z.r, t: 0, life: 0.24 }); emit(g, 'bolt'); }
      around(g, z.x, z.y, z.r, (e) => { let kx = 0, ky = 0; if (z.kind === 'twister') { const a = Math.atan2(e.y - z.y, e.x - z.x) + 1.9; kx = Math.cos(a) * 90; ky = Math.sin(a) * 90; } damageEnemy(g, e, z.dmg, kx, ky, { tag: z.tag, src: z.id, raw: z.raw }); if (z.kind === 'salt') e.slow = Math.max(e.slow, 0.5); });
      if (z.kiln) { g.fx.push({ type: 'boom', x: z.x, y: z.y, r: z.r, t: 0, life: 0.32 }); ignite(g, z.x, z.y, z.r * 0.7); emit(g, 'pop', { big: true }); }
    }
    if (z.t >= z.dur) { Z[i] = Z[Z.length - 1]; Z.pop(); }
  }
}

// ── 재주 ────────────────────────────────────────────
export function useSkill(g) {
  const p = g.player, k = g.char.skill.id, power = 1 + g.t / 110; if (p.meter < 1 || p.fly > 0 || g.over) return false; p.meter = 0; p.castT = 0; p.inv = Math.max(p.inv, 0.7); quest(g, 'skill', 1); emit(g, 'skill', { id: k });
  if (k === 'flash') { const R = 112; around(g, p.x, p.y, R, (e) => { const a = Math.atan2(e.y - p.y, e.x - p.x); damageEnemy(g, e, 58 * power, Math.cos(a) * 200, Math.sin(a) * 200, { tag: 'fire', src: '재주' }); e.stun = Math.max(e.stun, e.boss ? 0 : 0.8); e.burn = 3; e.burnD = 6 * power; }); g.darts.length = 0; for (const l of g.lamps) if (Math.hypot(l.x - p.x, l.y - p.y) < R) { l.cool = 0; if (l.fuel > 0) l.fuel = LAMP_FUEL; else lightLamp(g, l); heal(g, 6); } ignite(g, p.x, p.y, 50); g.fx.push({ type: 'flash', x: p.x, y: p.y - 6, r: R, t: 0, life: 0.6 }); }
  else if (k === 'twister') for (let i = 0; i < 3; i++) { const a = Math.atan2(p.facing.y, p.facing.x) + (i - 1) * 1.1; g.zones.push({ kind: 'twister', id: '재주', tag: 'wind', x: p.x + Math.cos(a) * 18, y: p.y + Math.sin(a) * 18, a, r: 21, dmg: 15 * power, tick: 0.25, tickT: 0, delay: 0, t: 0, dur: 5, raw: true }); }
  else if (k === 'toll') { for (const e of g.enemies) if (!e.owner && Math.abs(e.x - p.x) < g.view.w / 2 + 20 && Math.abs(e.y - p.y) < g.view.h / 2 + 20) { e.stun = Math.max(e.stun, e.boss ? 1.2 : 3); damageEnemy(g, e, 34 * power, 0, 0, { tag: 'light', src: '재주' }); } g.darts.length = 0; g.fx.push({ type: 'wave', x: p.x, y: p.y, r: 220, t: 0, life: 0.8, color: '#bcd8ff' }, { type: 'wave', x: p.x, y: p.y, r: 220, t: -0.15, life: 0.8, color: '#8fc8e8' }); }
  else if (k === 'ride') { p.fly = 4; p.power = power; } else if (k === 'kiln') g.zones.push({ kind: 'fire', kiln: 1, id: '재주', tag: 'fire', x: p.x, y: p.y + 2, r: 58, dmg: 27 * power, tick: 0.85, tickT: 0.15, delay: 0, t: 0, dur: 5.2, raw: true });
  return true;
}
// 연에서 내릴 때 막힌 칸이면 가까운 땅으로
function land(g) { const p = g.player, m = g.map; if (!solidAt(m, p.x, p.y)) return; for (let d = 1; d < 40; d++) for (let i = 0; i < d * 8; i++) { const a = (i / (d * 8)) * 6.28, x = p.x + Math.cos(a) * d * 8, y = p.y + Math.sin(a) * d * 8, c = Math.floor(x / T), r = Math.floor(y / T); if (c > 1 && r > 1 && c < N - 2 && r < N - 2 && m.solid[r * N + c] === FREE) { p.x = c * T + 8; p.y = r * T + 8; return; } } }

// ── 한 걸음 ──────────────────────────────────────────
export function update(g, dt, input = { x: 0, y: 0 }) {
  if (g.over || g.choices) return; dt = Math.min(dt, 0.05); g.t += dt; const p = g.player, st = g.stats, m = g.map;
  let mx = input.x || 0, my = input.y || 0; const len = Math.hypot(mx, my); if (len > 1) { mx /= len; my /= len; } p.moving = len > 0.1; if (p.moving) { const k = Math.hypot(mx, my); p.facing.x = mx / k; p.facing.y = my / k; }
  for (const k of ['inv', 'hurtT', 'slow', 'dashT']) if (p[k] > 0) p[k] -= dt; p.castT += dt;
  if (p.dashes < p.maxDash) { p.dashCd -= dt; if (p.dashCd <= 0) { p.dashes++; p.dashCd = DASH_CD * st.dash; } }
  if (input.skill && useSkill(g)) input.skill = 0;
  if (input.dash && p.dashes > 0 && p.dashT <= 0.02 && p.fly <= 0) { input.dash = 0; if (p.dashes === p.maxDash) p.dashCd = DASH_CD * st.dash; p.dashes--; p.dashT = DASH_T; p.dx = input.aim?.x ?? p.facing.x; p.dy = input.aim?.y ?? p.facing.y; if (input.aim) { p.facing.x = p.dx; p.facing.y = p.dy; } p.inv = Math.max(p.inv, DASH_T + 0.12); p.through = new Set(); emit(g, 'dash'); }
  const wasFly = p.fly > 0; if (wasFly) p.fly -= dt;
  let vx, vy; if (p.dashT > 0) { vx = p.dx * DASH_V; vy = p.dy * DASH_V; } else { const sp = BASE_SPEED * st.speed * (p.slow > 0 ? 0.6 : 1) * (wasFly ? 1.7 : 1); vx = mx * sp; vy = my * sp; if (wasFly && !p.moving) { vx = p.facing.x * sp * 0.6; vy = p.facing.y * sp * 0.6; } }
  if (wasFly) { p.x = clamp(p.x + vx * dt, 40, SIZE - 40); p.y = clamp(p.y + vy * dt, 40, SIZE - 40); p.kick = (p.kick || 0) - dt; if (p.kick <= 0) { p.kick = 0.22; around(g, p.x, p.y, 30, (e) => { const a = Math.atan2(e.y - p.y, e.x - p.x); damageEnemy(g, e, 26 * p.power, Math.cos(a) * 130, Math.sin(a) * 130, { tag: 'wind', src: '재주' }); }); } if (p.fly <= 0) { p.fly = 0; p.inv = Math.max(p.inv, 0.9); land(g); around(g, p.x, p.y, 84, (e) => { const b = Math.atan2(e.y - p.y, e.x - p.x); damageEnemy(g, e, 46 * p.power, Math.cos(b) * 240, Math.sin(b) * 240, { tag: 'wind', src: '재주' }); e.stun = Math.max(e.stun, e.boss ? 0 : 1); }); g.darts.length = 0; g.fx.push({ type: 'wave', x: p.x, y: p.y, r: 90, t: 0, life: 0.6, color: '#ffc2d6' }); } } else { const ox = p.x, oy = p.y; slide(m, p, vx * dt, vy * dt, p.r - 0.5); if (p.moving && p.dashT <= 0) p.stride = (p.stride + Math.hypot(p.x - ox, p.y - oy) / 26) % 1; }
  p.vx = vx; p.vy = vy; if (st.regen > 0) heal(g, st.regen * dt);
  g.flow.aim(p.x, p.y); if (g.stage.id === 'marsh') g.swim.aim(p.x, p.y);
  spawning(g, dt); const E = g.enemies; g.grid.build(E, E.length, SIZE / 2, SIZE / 2);
  if (p.dashT > 0) around(g, p.x, p.y, p.r + 5, (e) => { if (p.through.has(e.id) || e.owner) return; p.through.add(e.id); g.dashed++; quest(g, 'dash', 1); e.stun = Math.max(e.stun, e.boss ? 0 : 0.55); damageEnemy(g, e, 7 + g.t * 0.03, -p.dy * 40, p.dx * 40, { src: '내달리기' }); });

  const far = Math.hypot(g.view.w, g.view.h) * 0.5 + 130, V = { x: 0, y: 0 };
  for (let i = 0; i < E.length; i++) {
    const e = E[i]; if (e.dead) continue; e.age += dt; for (const k of ['flash', 'slow', 'mark', 'lamp', 'open']) if (e[k] > 0) e[k] -= dt;
    if (e.burn > 0) { e.burn -= dt; e.burnT = (e.burnT || 0) - dt; if (e.burnT <= 0) { e.burnT = 0.5; if (damageEnemy(g, e, e.burnD || 3, 0, 0, { dot: true, tag: 'fire', src: '타는 불' })) continue; } }
    const dx = p.x - e.x, dy = p.y - e.y, d = Math.hypot(dx, dy) || 1;
    if (d > far && !e.boss && !e.owner) { const s = spawnSpot(g, e.type, e.st === 'cross' ? null : Math.atan2(p.facing.y, p.facing.x) + (g.rng() - 0.5) * 2); if (s) { e.x = s.x; e.y = s.y; e.kx = e.ky = 0; if (e.st !== 'hide') { e.st = 'go'; e.k = 0; } } continue; }
    V.x = 0; V.y = 0; if (e.stun > 0) e.stun -= dt; else if (e.boss || e.owner) stepBoss(g, e, dt, d, dx, dy, V); else stepFoe(g, e, dt, d, dx, dy, V); if (e.dead) continue;
    if (e.owner || e.under) { e.x += V.x * dt; e.y += V.y * dt; continue; }
    const slow = (e.slow > 0 ? 0.7 : 1) * (e.lamp > 0 && !e.boss ? 0.62 : 1); let x = V.x * slow, y = V.y * slow; e.vx = x; e.vy = y;
    if (Math.abs(x) + Math.abs(y) > 2) { e.dir = Math.abs(x) > Math.abs(y) * 1.1 ? (x < 0 ? 2 : 3) : y < 0 ? 1 : 0; e.step += Math.hypot(x, y) * dt * 0.13; } else e.step += dt * 2.4;
    let n = 0; const ex = e.x, ey = e.y, er = e.r; g.grid.query(ex, ey, er + 5, (j) => { if (j === i) return false; const o = E[j]; if (!o || o.dead || o.owner || o.under || (o.go === 'fly') !== (e.go === 'fly')) return false; const ox = ex - o.x, oy = ey - o.y, R = er + o.r, q = ox * ox + oy * oy; if (q < R * R && q > 0.001) { const D = Math.sqrt(q), f = ((R - D) / R) * 60 * (o.big || o.boss ? 2 : 1); x += (ox / D) * f; y += (oy / D) * f; if (++n >= 6) return true; } return false; });
    if (e.big || e.boss) { x -= (x - V.x * slow) * 0.8; y -= (y - V.y * slow) * 0.8; }
    x += e.kx; y += e.ky; const decay = Math.pow(0.0015, dt); e.kx *= decay; e.ky *= decay;
    if (e.go === 'fly' || e.air) { e.x = clamp(e.x + x * dt, 8, SIZE - 8); e.y = clamp(e.y + y * dt, 8, SIZE - 8); } else e.wall = slide(m, e, x * dt, y * dt, Math.min(e.r, 6), e.pass);
    if (d < p.r + e.r * 0.82 && !e.air && e.st !== 'fade' && e.st !== 'appear' && !(e.stun > 0) && !e.quiet) hurtPlayer(g, e.dmg, e.type);
  }
  for (const e of E) if (e.owner && !e.dead && !e.quiet && Math.hypot(p.x - e.x, p.y - e.y) < p.r + e.r * 0.8) hurtPlayer(g, e.dmg, e.owner.type);

  stepWeapons(g, dt); stepShots(g, dt); stepZones(g, dt); stepDarts(g, dt); stepHazards(g, dt); stepLamps(g, dt); stepReeds(g, dt); stepQuest(g, dt);
  let k = 0; for (let i = 0; i < E.length; i++) if (!E[i].dead) E[k++] = E[i]; E.length = k; if (g.boss && g.boss.dead) g.boss = null;
  stepGems(g, dt); stepPickups(g, dt);
  for (let i = g.fx.length - 1; i >= 0; i--) { const f = g.fx[i]; f.t += dt; if (f.vx) { f.x += f.vx * dt; f.y += f.vy * dt; } if (f.t >= f.life) { g.fx[i] = g.fx[g.fx.length - 1]; g.fx.pop(); } }
  for (let i = g.texts.length - 1; i >= 0; i--) { const t = g.texts[i]; t.t -= dt; t.y -= 16 * dt; if (t.t <= 0) { g.texts[i] = g.texts[g.texts.length - 1]; g.texts.pop(); } }
  // 새벽: 우두머리가 남아 있으면 햇살이 약하게 만든다. 20초 더 버티면 그대로 아침이 온다
  if (!g.over && g.t >= g.duration) { if (!g.boss) win(g); else { if (!g.late) emit(g, 'daybreak'); g.late += dt; if (g.late > 20) win(g); } }
}
function win(g) { g.over = true; g.won = true; emit(g, 'dawn'); }

function stepGems(g, dt) {
  const p = g.player, G = g.gems, mag = BASE_MAGNET * g.stats.magnet;
  for (let i = G.length - 1; i >= 0; i--) { const q = G[i], dx = p.x - q.x, dy = p.y - q.y, d = Math.hypot(dx, dy) || 1; q.t += dt; if (!q.pull && d < mag) { q.pull = true; q.sp = -45; } if (q.pull) { q.sp = Math.min(330, q.sp + 520 * dt); const s = Math.min(d, q.sp * dt); q.x += (dx / d) * s; q.y += (dy / d) * s; if (d < p.r + 4) { G[i] = G[G.length - 1]; G.pop(); quest(g, 'gems', 1); emit(g, 'gem', { v: q.v }); addXp(g, q.v); } } }
}
function stepPickups(g, dt) {
  const p = g.player, U = g.pickups, mag = BASE_MAGNET * g.stats.magnet * 0.8;
  for (let i = U.length - 1; i >= 0; i--) {
    const u = U[i], d = Math.hypot(p.x - u.x, p.y - u.y) || 1; u.t += dt; if (d < mag && u.kind !== 'chest' && u.t > 0.3) { u.x += ((p.x - u.x) / d) * Math.min(d, 170 * dt); u.y += ((p.y - u.y) / d) * Math.min(d, 170 * dt); } if (d > p.r + 7 || u.t < 0.2 || (u.kind === 'rice' && p.hp >= p.maxHp)) continue; U.splice(i, 1);
    if (u.kind === 'coin') { g.coins += u.v; emit(g, 'coin'); } else if (u.kind === 'rice') { heal(g, 25); emit(g, 'heal'); } else if (u.kind === 'magnet') { for (const q of g.gems) { q.pull = true; q.sp = Math.max(q.sp, 60); } emit(g, 'magnet'); } else if (u.kind === 'chest') openChest(g);
    else if (u.kind === 'cracker') { for (const e of g.enemies) if (!e.owner && Math.abs(e.x - p.x) < g.view.w / 2 && Math.abs(e.y - p.y) < g.view.h / 2) damageEnemy(g, e, 60 + g.t * 0.6, 0, 0, { raw: true, src: '폭죽' }); g.fx.push({ type: 'fireworks', x: p.x, y: p.y, t: 0, life: 0.9 }); emit(g, 'cracker'); } else if (u.kind === 'oil') { for (const l of g.lamps) if (l.fuel > 0) l.fuel = LAMP_FUEL; else l.cool = 0; p.meter = Math.min(1, p.meter + 0.5); emit(g, 'oil'); }
  }
}

// ── 하던 판 남기기 ──────────────────────────────────────
// 적과 탄은 남기지 않는다. 이어 하면 그 자리에서 숨을 고르고 다시 밀려온다
export function snapshot(g) {
  if (g.over || g.noSpawn) return null; const p = g.player;
  return { v: 1, stage: g.stage.id, char: g.char.id, depth: g.depth, twist: g.twist, cheer: g.cheer, day: g.day || null, t: +g.t.toFixed(2), x: Math.round(p.x), y: Math.round(p.y), hp: Math.round(p.hp), level: p.level, xp: +p.xp.toFixed(1), meter: +p.meter.toFixed(3), revives: p.revives, weapons: g.weapons.map((w) => [w.id, w.level]), passives: g.passives.map((q) => [q.id, q.level]), kills: g.kills, coins: g.coins, rerolls: g.rerolls, lamps: g.lamps.map((l) => [Math.round(l.fuel), l.first ? 1 : 0]), lit: g.lit, feast: g.feast, boss: g.bossKilled ? 2 : g.boss ? +(g.boss.hp / g.boss.maxHp).toFixed(3) : g.bossSpawned ? 1 : 0, rush: g.rushIdx, quests: g.questDone, questN: g.questN || 0, met: [...g.met], pending: g.pending, hurts: g.hurts };
}
export function restore(s, opts = {}) {
  const g = createGame({ ...opts, stage: s.stage, character: s.char, depth: s.depth, twist: s.twist, cheer: s.cheer, seed: (Math.round(s.t * 997) + s.kills * 31 + 7) >>> 0 }), p = g.player; g.day = s.day; g.t = s.t; g.weapons = []; g.passives = [];
  for (const [id, lv] of s.weapons) if (WEAPONS[id] && g.weapons.length < MAX_WEAPONS) { addWeapon(g, id); g.weapons[g.weapons.length - 1].level = clamp(lv | 0, 1, WEAPONS[id].evolved ? 1 : WEAPON_MAX_LEVEL); } if (!g.weapons.length) addWeapon(g, g.char.weapon); for (const [id, lv] of s.passives || []) for (let i = 0; i < lv && PASSIVES[id]; i++) addPassive(g, id); computeStats(g);
  if (!solidAt(g.map, s.x, s.y)) { p.x = s.x; p.y = s.y; } p.hp = clamp(s.hp, 1, p.maxHp); p.level = Math.max(1, s.level | 0); p.xpNext = xpForLevel(p.level); p.xp = Math.min(s.xp || 0, p.xpNext - 0.1); p.meter = clamp(s.meter || 0, 0, 1); p.revives = Math.min(p.revives, s.revives | 0); p.inv = 2; g.kills = s.kills | 0; g.coins = s.coins | 0; g.rerolls = s.rerolls | 0; g.lit = s.lit | 0; g.feast = !!s.feast; g.hurts = s.hurts | 0; g.questDone = s.quests | 0; g.questN = s.questN | 0; g.questT = 8; g.rushIdx = s.rush | 0; g.met = new Set(s.met);
  (s.lamps || []).forEach((l, i) => { if (g.lamps[i]) { g.lamps[i].fuel = clamp(l[0], 0, LAMP_FUEL); g.lamps[i].first = !!l[1]; } }); g.pending = s.pending | 0; if (g.pending > 0) g.choices = rollChoices(g); if (s.boss === 2) { g.bossSpawned = true; g.bossKilled = true; } else if (s.boss > 0) { g.bossSpawned = true; const q = spawnSpot(g, g.stage.boss, -Math.PI / 2) || { x: p.x, y: p.y - 120 }; g.boss = spawnEnemy(g, g.stage.boss, q.x, q.y); g.boss.hp *= s.boss; emit(g, 'boss', { id: g.stage.boss }); }
  g.flow.at = -1; g.flow.aim(p.x, p.y); g.swim.at = -1; g.swim.aim(p.x, p.y); return g;
}

// ── 판의 결과 ─────────────────────────────────────────
// 별: 새벽까지 버팀, 우두머리 물리침, 석등을 모두 한 번씩 켬
export const starsOf = (g) => (g.won ? 1 : 0) + (g.won && g.bossKilled ? 1 : 0) + (g.won && g.lamps.every((l) => l.first) ? 1 : 0);
export const scoreOf = (g) => Math.round(g.kills * 10 + g.t * 6 + g.questDone * 150 + g.lamps.filter((l) => l.first).length * 100 + (g.bossKilled ? 2500 : 0) + (g.won ? 2000 : 0));
export function runReward(g) { const base = g.coins + Math.floor(g.kills / 25) + Math.floor(g.t / 30) + (g.bossKilled ? 40 : 0) + (g.won ? 60 : 0); return Math.round(base * g.stats.greed * (1 + g.depth * 0.25)); }
export { WALL, DEPTHS, TWISTS, blast };
