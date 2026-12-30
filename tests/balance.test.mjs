// 균형: 가만히 있으면 곧 지고, 아무렇게나 눌러서는 잘하는 놀이를 못 따라간다. 많은 판은 `npm run sim`으로 잰다
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { play } from '../scripts/sim.mjs';
import { STAGES } from '../web/src/data.js';

test('가만히 있으면 세 판 모두 우두머리를 보기 전에 진다', () => { for (const s of STAGES) for (const seed of [1, 2, 3]) { const r = play('idle', { stage: s.id, char: 'sodam', seed }); assert.ok(!r.won && r.t < s.bossAt * 0.75, `${s.name} ${r.t.toFixed(0)}초`); } });
test('첫 판: 처음 30초는 가만히 있어도 넘긴다', () => { for (const char of ['sodam', 'haesol', 'mir']) for (const seed of [5, 6]) { const r = play('idle', { stage: 'reeds', char, seed }); assert.ok(r.t > 30, `${char} ${r.t.toFixed(0)}초`); } });
test('첫 판: 잘하는 놀이는 새벽을 보고, 아무렇게나 누른 것보다 많이 앞선다', () => { const good = [11, 12].map((seed) => play('good', { stage: 'reeds', char: 'sodam', seed })), wild = [11, 12].map((seed) => play('random', { stage: 'reeds', char: 'sodam', seed })), sum = (l, f) => l.reduce((n, r) => n + f(r), 0); assert.ok(good.some((r) => r.won)); assert.ok(sum(good, (r) => r.score) > sum(wild, (r) => r.score) * 1.5, `${good.map((r) => r.score)} / ${wild.map((r) => r.score)}`); assert.ok(sum(good, (r) => r.hurts) < sum(wild, (r) => r.hurts)); });
