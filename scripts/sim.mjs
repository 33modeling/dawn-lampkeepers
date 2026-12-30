// 화면 없이 규칙을 돌려 균형을 잰다.
//   node scripts/sim.mjs [판|all] [판 수] [idle|random|good|all] [깊은 밤] [강화 JSON]
// 가만히: 아무것도 안 함 · 아무거나: 아무 쪽으로나 걷고 아무 때나 누름 · 잘하는: input.js 의 자동 놀이
import { createGame, update, chooseOption, rollChoices, starsOf, scoreOf, mulberry32 } from '../web/src/logic.js';
import { autoPilot } from '../web/src/input.js';
import { CHARACTERS, STAGES, WEAPONS } from '../web/src/data.js';

// 잘하는 봇이 카드를 고르는 순서: 진화 짝 → 든 무기 올리기 → 같은 갈래 새 무기 → 나머지
export function pickCard(g) {
  const list = g.choices, tags = {}; for (const w of g.weapons) tags[WEAPONS[w.id].tag] = (tags[WEAPONS[w.id].tag] || 0) + 1;
  const val = (o) => { if (o.type === 'weapon') { if (o.level > 1) return 6 + o.level * 0.6; return g.weapons.length < 4 ? 7 + (tags[WEAPONS[o.id].tag] || 0) : 3; } if (o.type === 'passive') { const pair = g.weapons.some((w) => WEAPONS[w.id].evo?.passive === o.id); if (o.level === 1) return pair ? 9 : 4; return { bellows: 6, brush: 7, wick: 6, ricecake: 5, bangle: 5, brass: 5 }[o.id] || 3; } return 1; };
  let best = 0; for (let i = 1; i < list.length; i++) if (val(list[i]) > val(list[best])) best = i; return best;
}
export function play(kind, o = {}) {
  const g = createGame({ stage: o.stage, character: o.char, seed: o.seed, depth: o.depth || 0, meta: o.meta || {}, viewW: o.w || 427, viewH: o.h || 267, cheer: o.cheer || 0, twist: o.twist }), R = mulberry32((o.seed || 1) * 77 + 5); let now = { x: 0, y: 0 }, k = 0, max = 0, mob = 0, n = 0, foeT = null;
  while (!g.over && g.t < 900) {
    if (kind === 'random') { if (--k < 0) { k = 20 + R() * 70; const a = R() * 6.28; now = R() < 0.12 ? { x: 0, y: 0 } : { x: Math.cos(a), y: Math.sin(a) }; now.dash = R() < 0.4 ? 1 : 0; now.skill = R() < 0.3 ? 1 : 0; } } else if (kind === 'good') now = autoPilot(g, { random: R, slip: o.slip });
    update(g, 1 / 60, now); while (g.choices) chooseOption(g, kind === 'good' ? pickCard(g) : Math.floor(R() * g.choices.length)); o.watch?.(g); if (g.bossKilled && foeT == null) foeT = g.t - g.stage.bossAt; g.events.length = 0; max = Math.max(max, g.enemies.length); mob += g.enemies.length; n++;
  }
  return { g, won: g.won, t: g.t, kills: g.kills, level: g.player.level, boss: g.bossKilled, stars: starsOf(g), score: scoreOf(g), max, mob: mob / n, lamps: g.lamps.filter((l) => l.first).length, hurts: g.hurts, why: g.why, coins: g.coins, foeT, quests: g.questDone, evo: g.weapons.filter((w) => WEAPONS[w.id].evolved).length };
}
const avg = (l, f) => l.reduce((a, b) => a + f(b), 0) / (l.length || 1);
if (import.meta.url === `file://${process.argv[1]}`) {
  const [, , stage = 'all', n = '20', kinds = 'all', depth = '0', meta = '{}'] = process.argv;
  for (const s of STAGES) { if (stage !== 'all' && stage !== s.id) continue; for (const kind of kinds === 'all' ? ['idle', 'random', 'good'] : [kinds]) { const t0 = Date.now(), L = []; for (let i = 0; i < +n; i++) L.push(play(kind, { stage: s.id, char: CHARACTERS[i % 5].id, seed: 101 + i * 13, depth: +depth, meta: JSON.parse(meta), slip: process.env.SLIP ? +process.env.SLIP : undefined })); const why = {}; for (const r of L) if (!r.won) why[r.why] = (why[r.why] || 0) + 1;
    console.log(`${s.name} ${kind}: ${L.filter((r) => r.won).length}/${n} 새벽 · 평균 ${avg(L, (r) => r.t).toFixed(0)}초 · 우두머리 ${L.filter((r) => r.boss).length}(${avg(L.filter((r) => r.boss), (r) => r.foeT).toFixed(0)}초) · 물리침 ${avg(L, (r) => r.kills).toFixed(0)} · 레벨 ${avg(L, (r) => r.level).toFixed(1)} · 별 ${avg(L, (r) => r.stars).toFixed(2)} · 석등 ${avg(L, (r) => r.lamps).toFixed(1)} · 진화 ${avg(L, (r) => r.evo).toFixed(2)} · 부탁 ${avg(L, (r) => r.quests).toFixed(1)} · 적 ${avg(L, (r) => r.mob).toFixed(0)}/${avg(L, (r) => r.max).toFixed(0)} · 맞음 ${avg(L, (r) => r.hurts).toFixed(1)} · 엽전 ${avg(L, (r) => r.coins).toFixed(0)} (${((Date.now() - t0) / 1000).toFixed(0)}초) ${JSON.stringify(why)}`); if (kind === 'good') for (const c of CHARACTERS) { const q = L.filter((r) => r.g.char.id === c.id); if (q.length) console.log(`   ${c.name}: ${q.filter((r) => r.won).length}/${q.length} · ${avg(q, (r) => r.t).toFixed(0)}초 · 물리침 ${avg(q, (r) => r.kills).toFixed(0)}`); } } }
}
void rollChoices;
