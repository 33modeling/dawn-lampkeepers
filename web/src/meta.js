// 이 기기에 남는 기록(엽전·강화·등불지기·깬 판·별·깊은 밤·도감·오늘의 밤·하던 판).
// localStorage 는 막혀 있을 수 있어 늘 try/catch 로 다룬다. 2026-11 첫 판의 칸은 이름과 뜻을 그대로 두고 새 칸만 더했다.
import { META_UPGRADES, CHARACTERS, STAGES, FOES, WEAPONS, TWISTS, DEPTHS, metaCost } from './data.js';

export const SAVE_KEY = 'dawn-lampkeepers-v1';
const num = (v, lo = 0, hi = 1e9) => (Number.isFinite(+v) ? Math.max(lo, Math.min(hi, Math.floor(+v))) : lo), obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {}), arr = (v, ok) => (Array.isArray(v) ? [...new Set(v)].filter(ok) : []);
const stageIds = STAGES.map((s) => s.id);

export function defaultSave() {
  return { coins: 0, upgrades: {}, chars: CHARACTERS.filter((c) => !c.cost).map((c) => c.id), cleared: [], best: {}, runs: 0, kills: 0, settings: { sound: true, music: true, shake: true }, lastChar: 'sodam', lastStage: 'reeds', stars: {}, depth: {}, lastDepth: {}, lost: {}, met: [], evolved: [], taught: [], daily: {}, run: null };
}
// 무엇이 들어 있든 쓸 수 있는 모양으로 고친다
export function fixSave(d) {
  d = obj(d); const s = defaultSave(); s.coins = num(d.coins); s.runs = num(d.runs); s.kills = num(d.kills);
  for (const up of META_UPGRADES) { const lv = num(obj(d.upgrades)[up.id], 0, up.max); if (lv) s.upgrades[up.id] = lv; } s.chars = [...new Set([...s.chars, ...arr(d.chars, (id) => CHARACTERS.some((c) => c.id === id))])]; s.cleared = arr(d.cleared, (id) => stageIds.includes(id));
  for (const id of stageIds) {
    const b = obj(d.best)[id]; if (b) s.best[id] = { time: num(b.time), kills: num(b.kills), level: num(b.level), score: num(b.score) };
    const st = obj(d.stars)[id], won = s.cleared.includes(id); s.stars[id] = [0, 1, 2].map((i) => (Array.isArray(st) && st[i]) || (i === 0 && won) ? 1 : 0);
    s.depth[id] = won ? num(obj(d.depth)[id], 1, DEPTHS.length - 1) : 0; s.lastDepth[id] = Math.min(s.depth[id], num(obj(d.lastDepth)[id])); s.lost[id] = num(obj(d.lost)[id], 0, 9);
  }
  for (const k of ['sound', 'music', 'shake']) if (typeof obj(d.settings)[k] === 'boolean') s.settings[k] = d.settings[k];
  if (s.chars.includes(d.lastChar)) s.lastChar = d.lastChar; if (stageIds.includes(d.lastStage) && stageOpen(s, STAGES.find((x) => x.id === d.lastStage))) s.lastStage = d.lastStage;
  s.met = arr(d.met, (id) => !!FOES[id]); s.evolved = arr(d.evolved, (id) => !!WEAPONS[id]?.evolved); s.taught = arr(d.taught, (q) => typeof q === 'string').slice(0, 20); for (const k of Object.keys(obj(d.daily)).filter((q) => /^\d{4}-\d\d-\d\d$/.test(q)).sort().slice(-30)) s.daily[k] = { score: num(obj(d.daily[k]).score), won: !!obj(d.daily[k]).won };
  const r = d.run; if (r && r.v === 1 && stageIds.includes(r.stage) && CHARACTERS.some((c) => c.id === r.char) && Number.isFinite(r.t) && Array.isArray(r.weapons)) s.run = r; return s;
}
export function loadSave(storage) { try { const raw = (storage || globalThis.localStorage)?.getItem(SAVE_KEY); return raw ? fixSave(JSON.parse(raw)) : fixSave({}); } catch { return fixSave({}); } }
export function writeSave(save, storage) { try { (storage || globalThis.localStorage)?.setItem(SAVE_KEY, JSON.stringify(save)); return true; } catch { return false; } }

export function buyUpgrade(save, id) { const up = META_UPGRADES.find((u) => u.id === id), lv = save.upgrades[id] || 0; if (!up || lv >= up.max || save.coins < metaCost(up, lv)) return false; save.coins -= metaCost(up, lv); save.upgrades[id] = lv + 1; return true; }
export function refundAll(save) { let back = 0; for (const up of META_UPGRADES) for (let i = 0; i < (save.upgrades[up.id] || 0); i++) back += metaCost(up, i); save.coins += back; save.upgrades = {}; return back; }
export function unlockChar(save, id) { const c = CHARACTERS.find((x) => x.id === id); if (!c || save.chars.includes(id) || save.coins < c.cost) return false; save.coins -= c.cost; save.chars.push(id); return true; }
export function stageOpen(save, stage) { return !stage.requires || save.cleared.includes(stage.requires); }

// 오늘의 밤: 날짜로 판·규칙·씨앗이 정해진다. 아직 안 열린 판은 나오지 않는다
export const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export function dailyOf(save, key = dayKey()) { let h = 2166136261; for (const c of key) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; const open = STAGES.filter((s) => stageOpen(save, s)), tw = Object.keys(TWISTS); return { key, stage: open[h % open.length].id, twist: tw[(h >>> 5) % tw.length], seed: h % 1000000007, best: save.daily[key]?.score || 0 }; }

// 거듭 진 판에서 붙는 응원(0~4단계)
export const cheerOf = (save, stage, depth = 0) => (depth ? 0 : Math.max(0, Math.min(4, (save.lost[stage] || 0) - 1)));

// 판 결과 반영. 새로 얻은 것을 돌려준다
export function applyRun(save, { stageId, won, time, kills, reward, level, score = 0, stars = [won ? 1 : 0, 0, 0], depth = 0, daily = null, met = [], evolved = [] }) {
  save.coins += reward; save.runs++; save.kills += kills; save.run = null; const got = { stars: [], stage: null, depth: 0, record: false }, b = save.best[stageId] || { time: 0, kills: 0, level: 0, score: 0 };
  for (const id of met) if (FOES[id] && !save.met.includes(id)) save.met.push(id); for (const id of evolved) if (WEAPONS[id]?.evolved && !save.evolved.includes(id)) save.evolved.push(id);
  if (daily) { const old = save.daily[daily]?.score || 0; got.record = score > old; save.daily[daily] = { score: Math.max(score, old), won: won || !!save.daily[daily]?.won }; const keys = Object.keys(save.daily).sort(); while (keys.length > 30) delete save.daily[keys.shift()]; return got; }
  got.record = score > (b.score || 0) && b.time > 0; save.best[stageId] = { time: Math.max(b.time, Math.floor(time)), kills: Math.max(b.kills, kills), level: Math.max(b.level, level), score: Math.max(b.score || 0, Math.round(score)) }; const mine = (save.stars[stageId] ||= [0, 0, 0]); stars.forEach((v, i) => { if (v && !mine[i]) { mine[i] = 1; got.stars.push(i); } });
  if (won) { save.lost[stageId] = 0; if (!save.cleared.includes(stageId)) { save.cleared.push(stageId); got.stage = STAGES.find((s) => s.requires === stageId)?.id || null; } const top = save.depth[stageId] || 0; if (depth >= top && top < DEPTHS.length - 1) { save.depth[stageId] = got.depth = Math.max(1, depth + 1); } } else if (!depth) save.lost[stageId] = Math.min(9, (save.lost[stageId] || 0) + 1);
  return got;
}
export { STAGES };
