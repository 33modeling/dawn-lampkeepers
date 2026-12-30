// 남는 기록: 옛 기록을 그대로 읽는지, 엽전·강화·등불지기·판·별·깊은 밤·오늘의 밤·하던 판
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadSave, writeSave, fixSave, buyUpgrade, refundAll, unlockChar, stageOpen, applyRun, defaultSave, dailyOf, dayKey, cheerOf, SAVE_KEY } from '../web/src/meta.js';
import { STAGES, META_UPGRADES, metaCost, CHARACTERS, DEPTHS, TWISTS } from '../web/src/data.js';

const memStore = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), m }; };
const run = (o) => ({ stageId: 'reeds', won: false, time: 100, kills: 50, reward: 10, level: 5, ...o });
// 2026-11 첫 판이 남기던 모양 그대로
const OLD = { coins: 431, upgrades: { might: 3, revive: 1 }, chars: ['sodam', 'haesol', 'mir', 'darae'], cleared: ['reeds'], best: { reeds: { time: 300, kills: 912, level: 31 }, marsh: { time: 144, kills: 210, level: 14 } }, runs: 17, kills: 6120, settings: { sound: false, shake: true }, lastChar: 'darae', lastStage: 'marsh' };

test('주소와 이름: 저장 칸 이름이 옛날과 같다', () => assert.equal(SAVE_KEY, 'dawn-lampkeepers-v1'));
test('옛 기록을 하나도 잃지 않고 새 칸을 채운다', () => {
  const st = memStore(); st.setItem(SAVE_KEY, JSON.stringify(OLD)); const s = loadSave(st); for (const k of ['coins', 'upgrades', 'chars', 'cleared', 'runs', 'kills', 'lastChar', 'lastStage']) assert.deepEqual(s[k], OLD[k], k);
  assert.deepEqual({ ...s.best.reeds, score: undefined }, { ...OLD.best.reeds, score: undefined }); assert.equal(s.best.marsh.kills, 210); assert.equal(s.settings.sound, false); assert.equal(s.settings.music, true);
  assert.deepEqual(s.stars.reeds, [1, 0, 0], '깬 판은 새벽 별 하나'); assert.equal(s.depth.reeds, 1, '깊은 밤 1이 열린다'); assert.equal(s.depth.marsh, 0); assert.ok(stageOpen(s, STAGES[1]) && !stageOpen(s, STAGES[2])); writeSave(s, st); assert.deepEqual(loadSave(st), s, '다시 읽어도 같다');
});
test('저장이 없거나 깨지거나 막혀 있으면 처음 상태로 논다', () => {
  assert.deepEqual(loadSave(memStore()), fixSave({})); const s = memStore(); s.setItem(SAVE_KEY, '{망가짐'); assert.deepEqual(loadSave(s), fixSave({})); const bad = { getItem() { throw new Error('막힘'); }, setItem() { throw new Error('막힘'); } }; assert.deepEqual(loadSave(bad), fixSave({})); assert.equal(writeSave(defaultSave(), bad), false);
  const odd = fixSave({ coins: -5, upgrades: { might: 99, nope: 3 }, chars: ['ghost', 'dol'], cleared: 'reeds', best: { reeds: null, moon: {} }, lastStage: 'belfry', stars: 3, run: { v: 1, stage: 'reeds' }, daily: { '그날': { score: 9 } } }); assert.equal(odd.coins, 0); assert.equal(odd.upgrades.might, 5); assert.deepEqual(odd.chars, ['sodam', 'haesol', 'mir', 'dol']); assert.equal(odd.lastStage, 'reeds'); assert.equal(odd.run, null); assert.deepEqual(odd.daily, {});
});
test('강화: 살수록 비싸지고, 되돌리면 쓴 엽전이 단계마다 정확히 돌아온다', () => {
  for (const up of META_UPGRADES) { const s = defaultSave(); let spent = 0; s.coins = 99999; for (let i = 0; i < up.max; i++) { spent += metaCost(up, i); assert.ok(buyUpgrade(s, up.id)); assert.equal(s.coins, 99999 - spent); } assert.ok(!buyUpgrade(s, up.id), up.name); assert.equal(refundAll(s), spent); assert.equal(s.coins, 99999); assert.deepEqual(s.upgrades, {}); } assert.ok(!buyUpgrade(defaultSave(), 'might')); assert.ok(!buyUpgrade({ ...defaultSave(), coins: 999 }, 'nope'));
});
test('등불지기 데려오기와 판 열림', () => {
  const s = defaultSave(); assert.ok(!unlockChar(s, 'darae')); s.coins = 500; for (const c of CHARACTERS.filter((x) => x.cost)) assert.ok(unlockChar(s, c.id)); assert.equal(s.coins, 500 - 120 - 250); assert.ok(!unlockChar(s, 'dol'), '두 번 사지 않는다'); assert.deepEqual(STAGES.map((x) => stageOpen(s, x)), [true, false, false]);
  const got = applyRun(s, run({ won: true, time: 300, kills: 900, reward: 120, level: 30, score: 9000, stars: [1, 1, 0] })); assert.equal(got.stage, 'marsh'); assert.deepEqual(got.stars, [0, 1]); assert.equal(got.depth, 1); assert.ok(stageOpen(s, STAGES[1]) && !stageOpen(s, STAGES[2])); assert.equal(s.best.reeds.score, 9000);
  const more = applyRun(s, run({ won: true, stars: [1, 0, 1], score: 100 })); assert.deepEqual(more.stars, [2], '새로 얻은 별만'); assert.deepEqual(s.stars.reeds, [1, 1, 1]); assert.equal(s.best.reeds.score, 9000); assert.ok(!more.record);
});
test('깊은 밤은 한 단계씩 열리고 끝 단계에서 멈춘다', () => { const s = defaultSave(); applyRun(s, run({ won: true })); for (let d = 1; d < DEPTHS.length + 2; d++) applyRun(s, run({ won: true, depth: Math.min(d, s.depth.reeds) })); assert.equal(s.depth.reeds, DEPTHS.length - 1); applyRun(s, run({ won: true, depth: 0 })); assert.equal(s.depth.reeds, DEPTHS.length - 1); });
test('거듭 지면 응원이 한 단계씩 붙고 이기면 사라진다', () => { const s = defaultSave(), seen = []; for (let i = 0; i < 7; i++) { seen.push(cheerOf(s, 'reeds')); applyRun(s, run()); } assert.deepEqual(seen, [0, 0, 1, 2, 3, 4, 4]); assert.equal(cheerOf(s, 'reeds', 1), 0, '깊은 밤에는 없다'); applyRun(s, run({ won: true })); assert.equal(cheerOf(s, 'reeds'), 0); });
test('오늘의 밤: 같은 날은 같은 판, 안 열린 판은 안 나오고, 높은 점수만 남는다', () => {
  const s = defaultSave(), a = dailyOf(s, '2026-12-30'); assert.deepEqual(a, dailyOf(s, '2026-12-30')); const kinds = new Set(); for (let d = 1; d < 29; d++) { const q = dailyOf(s, `2027-02-${String(d).padStart(2, '0')}`); assert.equal(q.stage, 'reeds'); assert.ok(TWISTS[q.twist]); kinds.add(q.twist); } assert.equal(kinds.size, Object.keys(TWISTS).length); s.cleared = ['reeds', 'marsh']; assert.ok(new Set(Array.from({ length: 28 }, (_, d) => dailyOf(s, `2027-03-${String(d + 1).padStart(2, '0')}`).stage)).size === 3);
  assert.ok(applyRun(s, run({ score: 500, daily: '2026-12-30' })).record); assert.ok(!applyRun(s, run({ score: 300, daily: '2026-12-30' })).record); assert.equal(dailyOf(s, '2026-12-30').best, 500); assert.equal(s.lost.reeds || 0, 0, '오늘의 밤은 판 기록과 따로'); assert.match(dayKey(new Date(2027, 0, 5)), /^2027-01-05$/); for (let d = 0; d < 50; d++) applyRun(s, run({ daily: `2028-${String(1 + (d / 28 | 0)).padStart(2, '0')}-${String(1 + (d % 28)).padStart(2, '0')}` })); assert.ok(Object.keys(s.daily).length <= 30);
});
test('하던 판과 도감이 저장을 오간다', () => { const st = memStore(), s = fixSave({}); s.run = { v: 1, stage: 'reeds', char: 'sodam', t: 61.5, weapons: [['lamp', 2]] }; writeSave(s, st); assert.deepEqual(loadSave(st).run, s.run); applyRun(s, run({ met: ['soot', 'mouse', 'ghost'], evolved: ['halo', 'lamp'] })); assert.equal(s.run, null, '끝난 판은 지운다'); assert.deepEqual(s.met, ['soot', 'mouse']); assert.deepEqual(s.evolved, ['halo']); });
